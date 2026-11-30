const { getDb } = require('../config/db');
const { gradeObjectiveAndSummarize, finalizeSubjectiveEvaluation, roundTwo } = require('../utils/scoring');
const { logAudit } = require('../utils/auditLogger');

function parseOptions(optionsJson) {
  if (!optionsJson) return [];
  try {
    return JSON.parse(optionsJson);
  } catch {
    return [];
  }
}

function findAttemptByExamAndStudent(examId, studentId) {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM exam_attempts WHERE exam_id = ? AND student_id = ?`)
    .get(examId, studentId);
}

function findAttemptById(attemptId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT a.*, e.title AS exam_title, e.subject AS exam_subject,
              e.duration_minutes, e.total_marks, e.passing_marks,
              e.negative_marking_enabled, e.negative_mark_per_wrong,
              e.starts_at, e.ends_at, e.created_by AS exam_created_by,
              u.name AS student_name, u.email AS student_email, u.roll_number AS student_roll_number,
              cg.code AS class_group_code, cg.name AS class_group_name
       FROM exam_attempts a
       JOIN exams e ON e.id = a.exam_id
       JOIN users u ON u.id = a.student_id
       LEFT JOIN class_groups cg ON cg.id = u.class_group_id
       WHERE a.id = ?`
    )
    .get(attemptId);
}

function computeRemainingSeconds(attempt, exam) {
  const startedMs = Date.parse(attempt.started_at);
  const durationEndMs = startedMs + Number(exam.duration_minutes) * 60 * 1000;
  const windowEndMs = Date.parse(exam.ends_at);
  const effectiveEndMs = Number.isFinite(windowEndMs)
    ? Math.min(durationEndMs, windowEndMs)
    : durationEndMs;
  return Math.max(0, Math.floor((effectiveEndMs - Date.now()) / 1000));
}

function createOrResumeAttempt(examId, studentId) {
  const db = getDb();
  let attempt = findAttemptByExamAndStudent(examId, studentId);
  let isNew = false;

  if (!attempt) {
    const nowIso = new Date().toISOString();
    const res = db
      .prepare(
        `INSERT INTO exam_attempts (exam_id, student_id, started_at, status)
         VALUES (?, ?, ?, 'in_progress')`
      )
      .run(examId, studentId, nowIso);
    attempt = db.prepare(`SELECT * FROM exam_attempts WHERE id = ?`).get(res.lastInsertRowid);
    isNew = true;
  }

  return { attempt, isNew };
}

function getAttemptWorkspace(attemptId, { includeSolutions = false } = {}) {
  const db = getDb();
  const attempt = findAttemptById(attemptId);
  if (!attempt) return null;

  const rows = db
    .prepare(
      `SELECT eq.sort_order, eq.marks AS max_marks,
              q.id AS question_id, q.subject, q.topic, q.type, q.prompt,
              q.options_json, q.correct_answer, q.difficulty, q.explanation,
              ans.response, ans.is_marked_for_review, ans.is_correct,
              ans.marks_awarded, ans.evaluator_remarks
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       LEFT JOIN answers ans ON ans.attempt_id = ? AND ans.question_id = q.id
       WHERE eq.exam_id = ?
       ORDER BY eq.sort_order ASC`
    )
    .all(attemptId, attempt.exam_id);

  const items = rows.map((row) => {
    const item = {
      question_id: row.question_id,
      sort_order: row.sort_order,
      max_marks: row.max_marks,
      subject: row.subject,
      topic: row.topic,
      type: row.type,
      prompt: row.prompt,
      options: parseOptions(row.options_json),
      difficulty: row.difficulty,
      response: row.response || '',
      is_marked_for_review: Boolean(row.is_marked_for_review),
    };
    if (includeSolutions) {
      item.correct_answer = row.correct_answer;
      item.explanation = row.explanation;
      item.is_correct = row.is_correct === null ? null : Boolean(row.is_correct);
      item.marks_awarded = row.marks_awarded ?? 0;
      item.evaluator_remarks = row.evaluator_remarks || '';
    }
    return item;
  });

  const remainingSeconds =
    attempt.status === 'in_progress'
      ? computeRemainingSeconds(attempt, {
          duration_minutes: attempt.duration_minutes,
          ends_at: attempt.ends_at,
        })
      : 0;

  return {
    attempt: {
      ...attempt,
      negative_marking_enabled: Boolean(attempt.negative_marking_enabled),
      auto_submitted: Boolean(attempt.auto_submitted),
      remaining_seconds: remainingSeconds,
      passed: attempt.total_score >= attempt.passing_marks,
    },
    items,
  };
}

function saveAnswer(attemptId, { questionId, response = '', isMarkedForReview = false }) {
  const db = getDb();
  db.prepare(
    `INSERT INTO answers (attempt_id, question_id, response, is_marked_for_review, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(attempt_id, question_id) DO UPDATE SET
       response = excluded.response,
       is_marked_for_review = excluded.is_marked_for_review,
       updated_at = datetime('now')`
  ).run(attemptId, Number(questionId), String(response), isMarkedForReview ? 1 : 0);

  return db
    .prepare(`SELECT * FROM answers WHERE attempt_id = ? AND question_id = ?`)
    .get(attemptId, Number(questionId));
}

function submitAttempt(attemptId, { autoSubmitted = false, actorUserId = null } = {}) {
  const db = getDb();
  const submittedAt = new Date().toISOString();

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE exam_attempts
       SET submitted_at = COALESCE(submitted_at, ?),
           auto_submitted = CASE WHEN auto_submitted = 1 THEN 1 ELSE ? END
       WHERE id = ?`
    ).run(submittedAt, autoSubmitted ? 1 : 0, attemptId);

    const updated = gradeObjectiveAndSummarize(db, attemptId);

    logAudit(db, {
      userId: actorUserId,
      action: autoSubmitted ? 'EXAM_AUTO_SUBMITTED' : 'EXAM_SUBMITTED',
      entityType: 'exam_attempt',
      entityId: attemptId,
      details: `Score: ${updated.total_score}, Status: ${updated.status}`,
    });

    db.exec('COMMIT');
    return updated;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function saveSubjectiveGrades(attemptId, grades, evaluatorId) {
  const db = getDb();

  db.exec('BEGIN');
  try {
    const updateAns = db.prepare(
      `INSERT INTO answers (attempt_id, question_id, response, is_marked_for_review, is_correct, marks_awarded, evaluator_remarks, updated_at)
       VALUES (?, ?, '', 0, ?, ?, ?, datetime('now'))
       ON CONFLICT(attempt_id, question_id) DO UPDATE SET
         is_correct = excluded.is_correct,
         marks_awarded = excluded.marks_awarded,
         evaluator_remarks = excluded.evaluator_remarks,
         updated_at = datetime('now')`
    );

    for (const entry of grades) {
      const marks = roundTwo(entry.marksAwarded);
      const isCorrect = marks > 0 ? 1 : 0;
      updateAns.run(
        attemptId,
        Number(entry.questionId),
        isCorrect,
        marks,
        String(entry.remarks || '').trim()
      );
    }

    const updated = finalizeSubjectiveEvaluation(db, attemptId);

    logAudit(db, {
      userId: evaluatorId,
      action: 'ATTEMPT_EVALUATED',
      entityType: 'exam_attempt',
      entityId: attemptId,
      details: `Final score: ${updated.total_score} (${updated.percentage}%)`,
    });

    db.exec('COMMIT');
    return updated;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function listStudentHistory(studentId) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT a.*, e.title AS exam_title, e.subject AS exam_subject,
              e.total_marks, e.passing_marks, e.duration_minutes
       FROM exam_attempts a
       JOIN exams e ON e.id = a.exam_id
       WHERE a.student_id = ? AND a.status IN ('submitted', 'evaluated')
       ORDER BY a.submitted_at DESC, a.id DESC`
    )
    .all(studentId);

  return rows.map((row) => ({
    ...row,
    auto_submitted: Boolean(row.auto_submitted),
    passed: row.total_score >= row.passing_marks,
  }));
}

function listAttemptsForEvaluation({ examId = '', status = '' } = {}) {
  const db = getDb();
  const clauses = [`a.status IN ('submitted', 'evaluated')`];
  const params = [];

  if (examId) {
    clauses.push('a.exam_id = ?');
    params.push(Number(examId));
  }
  if (status) {
    clauses.push('a.status = ?');
    params.push(status);
  }

  return db
    .prepare(
      `SELECT a.*, e.title AS exam_title, e.subject AS exam_subject, e.total_marks, e.passing_marks,
              u.name AS student_name, u.email AS student_email, u.roll_number AS student_roll_number,
              cg.code AS class_group_code
       FROM exam_attempts a
       JOIN exams e ON e.id = a.exam_id
       JOIN users u ON u.id = a.student_id
       LEFT JOIN class_groups cg ON cg.id = u.class_group_id
       WHERE ${clauses.join(' AND ')}
       ORDER BY CASE WHEN a.status = 'submitted' THEN 0 ELSE 1 END, a.submitted_at DESC`
    )
    .all(...params);
}

function getExamAnalytics(examId) {
  const db = getDb();
  const exam = db.prepare(`SELECT * FROM exams WHERE id = ?`).get(examId);
  if (!exam) return null;

  const attempts = db
    .prepare(
      `SELECT a.*, u.name AS student_name, u.roll_number, cg.code AS class_group_code
       FROM exam_attempts a
       JOIN users u ON u.id = a.student_id
       LEFT JOIN class_groups cg ON cg.id = u.class_group_id
       WHERE a.exam_id = ? AND a.status IN ('submitted', 'evaluated')
       ORDER BY a.total_score DESC, a.submitted_at ASC`
    )
    .all(examId);

  const totalAttempts = attempts.length;
  const evaluated = attempts.filter((a) => a.status === 'evaluated');
  const avgScore = totalAttempts
    ? roundTwo(attempts.reduce((s, a) => s + a.total_score, 0) / totalAttempts)
    : 0;
  const avgPercentage = totalAttempts
    ? roundTwo(attempts.reduce((s, a) => s + a.percentage, 0) / totalAttempts)
    : 0;
  const highestScore = totalAttempts ? Math.max(...attempts.map((a) => a.total_score)) : 0;
  const lowestScore = totalAttempts ? Math.min(...attempts.map((a) => a.total_score)) : 0;
  const passCount = attempts.filter((a) => a.total_score >= exam.passing_marks).length;

  const questionStats = db
    .prepare(
      `SELECT eq.sort_order, eq.marks AS max_marks,
              q.id AS question_id, q.prompt, q.type, q.topic, q.difficulty,
              COUNT(ans.id) AS answered_count,
              SUM(CASE WHEN ans.is_correct = 1 THEN 1 ELSE 0 END) AS correct_count,
              AVG(COALESCE(ans.marks_awarded, 0)) AS avg_marks
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       LEFT JOIN exam_attempts a ON a.exam_id = eq.exam_id AND a.status IN ('submitted', 'evaluated')
       LEFT JOIN answers ans ON ans.attempt_id = a.id AND ans.question_id = eq.question_id
       WHERE eq.exam_id = ?
       GROUP BY eq.id
       ORDER BY eq.sort_order ASC`
    )
    .all(examId)
    .map((q) => ({
      ...q,
      avg_marks: roundTwo(q.avg_marks || 0),
      accuracy_pct: totalAttempts ? roundTwo(((q.correct_count || 0) / totalAttempts) * 100) : 0,
    }));

  return {
    exam,
    summary: {
      total_attempts: totalAttempts,
      evaluated_count: evaluated.length,
      pending_count: totalAttempts - evaluated.length,
      avg_score: avgScore,
      avg_percentage: avgPercentage,
      highest_score: highestScore,
      lowest_score: lowestScore,
      pass_count: passCount,
      pass_rate_pct: totalAttempts ? roundTwo((passCount / totalAttempts) * 100) : 0,
    },
    question_analysis: questionStats,
    attempts,
  };
}

module.exports = {
  findAttemptByExamAndStudent,
  findAttemptById,
  computeRemainingSeconds,
  createOrResumeAttempt,
  getAttemptWorkspace,
  saveAnswer,
  submitAttempt,
  saveSubjectiveGrades,
  listStudentHistory,
  listAttemptsForEvaluation,
  getExamAnalytics,
};
