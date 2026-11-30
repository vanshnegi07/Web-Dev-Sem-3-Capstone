function normalizeAnswerText(value) {
  return String(value ?? '').trim().toLowerCase();
}

function roundTwo(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

/**
 * Evaluates objective questions (MCQ and True/False) for a submitted attempt
 * and calculates total objective/subjective scores.
 */
function gradeObjectiveAndSummarize(db, attemptId) {
  const attempt = db
    .prepare(
      `SELECT a.*, e.total_marks, e.negative_marking_enabled, e.negative_mark_per_wrong
       FROM exam_attempts a
       JOIN exams e ON e.id = a.exam_id
       WHERE a.id = ?`
    )
    .get(attemptId);

  if (!attempt) {
    throw new Error(`Attempt ${attemptId} not found`);
  }

  const examQuestions = db
    .prepare(
      `SELECT eq.question_id, eq.marks, q.type, q.correct_answer
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       WHERE eq.exam_id = ?
       ORDER BY eq.sort_order ASC`
    )
    .all(attempt.exam_id);

  const answers = db
    .prepare(`SELECT * FROM answers WHERE attempt_id = ?`)
    .all(attemptId);

  const answerMap = new Map(answers.map((ans) => [ans.question_id, ans]));

  const upsertAnswer = db.prepare(`
    INSERT INTO answers (attempt_id, question_id, response, is_marked_for_review, is_correct, marks_awarded, evaluator_remarks, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(attempt_id, question_id) DO UPDATE SET
      is_correct = excluded.is_correct,
      marks_awarded = excluded.marks_awarded,
      updated_at = datetime('now')
  `);

  let objectiveScore = 0;
  let subjectiveScore = 0;
  let hasSubjectivePending = false;

  for (const item of examQuestions) {
    const existing = answerMap.get(item.question_id);
    const response = existing ? String(existing.response || '').trim() : '';
    const marked = existing ? existing.is_marked_for_review : 0;
    const remarks = existing ? existing.evaluator_remarks || '' : '';

    if (item.type === 'mcq' || item.type === 'true_false') {
      let isCorrect = 0;
      let marksAwarded = 0;

      if (response.length === 0) {
        isCorrect = 0;
        marksAwarded = 0;
      } else if (normalizeAnswerText(response) === normalizeAnswerText(item.correct_answer)) {
        isCorrect = 1;
        marksAwarded = roundTwo(item.marks);
      } else {
        isCorrect = 0;
        marksAwarded = attempt.negative_marking_enabled
          ? roundTwo(-Math.abs(attempt.negative_mark_per_wrong))
          : 0;
      }

      objectiveScore += marksAwarded;
      upsertAnswer.run(
        attemptId,
        item.question_id,
        response,
        marked,
        isCorrect,
        marksAwarded,
        remarks
      );
    } else {
      // Short-answer question: keep any existing manual grade, or mark pending
      const alreadyGraded = existing && existing.is_correct !== null;
      if (alreadyGraded) {
        subjectiveScore += Number(existing.marks_awarded || 0);
      } else {
        hasSubjectivePending = true;
        if (!existing) {
          upsertAnswer.run(attemptId, item.question_id, '', 0, null, 0, '');
        }
      }
    }
  }

  objectiveScore = roundTwo(objectiveScore);
  subjectiveScore = roundTwo(subjectiveScore);
  const totalScore = roundTwo(Math.max(0, objectiveScore + subjectiveScore));
  const totalMarks = Number(attempt.total_marks) || 1;
  const percentage = roundTwo((totalScore / totalMarks) * 100);
  const nextStatus = hasSubjectivePending ? 'submitted' : 'evaluated';

  db.prepare(
    `UPDATE exam_attempts
     SET objective_score = ?,
         subjective_score = ?,
         total_score = ?,
         percentage = ?,
         status = ?
     WHERE id = ?`
  ).run(objectiveScore, subjectiveScore, totalScore, percentage, nextStatus, attemptId);

  return db.prepare(`SELECT * FROM exam_attempts WHERE id = ?`).get(attemptId);
}

/**
 * Recomputes attempt scores after a teacher saves manual subjective grades.
 */
function finalizeSubjectiveEvaluation(db, attemptId) {
  const attempt = db
    .prepare(
      `SELECT a.*, e.total_marks
       FROM exam_attempts a
       JOIN exams e ON e.id = a.exam_id
       WHERE a.id = ?`
    )
    .get(attemptId);

  if (!attempt) {
    throw new Error(`Attempt ${attemptId} not found`);
  }

  const rows = db
    .prepare(
      `SELECT ans.marks_awarded, q.type
       FROM answers ans
       JOIN questions q ON q.id = ans.question_id
       WHERE ans.attempt_id = ?`
    )
    .all(attemptId);

  let objectiveScore = 0;
  let subjectiveScore = 0;

  for (const row of rows) {
    if (row.type === 'short_answer') {
      subjectiveScore += Number(row.marks_awarded || 0);
    } else {
      objectiveScore += Number(row.marks_awarded || 0);
    }
  }

  objectiveScore = roundTwo(objectiveScore);
  subjectiveScore = roundTwo(subjectiveScore);
  const totalScore = roundTwo(Math.max(0, objectiveScore + subjectiveScore));
  const totalMarks = Number(attempt.total_marks) || 1;
  const percentage = roundTwo((totalScore / totalMarks) * 100);

  db.prepare(
    `UPDATE exam_attempts
     SET objective_score = ?,
         subjective_score = ?,
         total_score = ?,
         percentage = ?,
         status = 'evaluated'
     WHERE id = ?`
  ).run(objectiveScore, subjectiveScore, totalScore, percentage, attemptId);

  return db.prepare(`SELECT * FROM exam_attempts WHERE id = ?`).get(attemptId);
}

module.exports = {
  normalizeAnswerText,
  roundTwo,
  gradeObjectiveAndSummarize,
  finalizeSubjectiveEvaluation,
};
