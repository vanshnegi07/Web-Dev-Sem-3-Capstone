const { getDb } = require('../config/db');
const { roundTwo } = require('../utils/scoring');

function computeScheduleState(exam, nowMs = Date.now()) {
  if (exam.status === 'draft') return 'draft';
  if (exam.status === 'archived') return 'archived';

  const startMs = Date.parse(exam.starts_at);
  const endMs = Date.parse(exam.ends_at);
  if (Number.isFinite(startMs) && nowMs < startMs) return 'upcoming';
  if (Number.isFinite(endMs) && nowMs > endMs) return 'closed';
  return 'active';
}

function hydrateExam(db, examRow, { includeQuestions = true, hideCorrectAnswers = false } = {}) {
  if (!examRow) return null;

  const assignments = db
    .prepare(
      `SELECT cg.id, cg.code, cg.name, cg.semester
       FROM exam_assignments ea
       JOIN class_groups cg ON cg.id = ea.group_id
       WHERE ea.exam_id = ?
       ORDER BY cg.code ASC`
    )
    .all(examRow.id);

  const attemptStats = db
    .prepare(
      `SELECT COUNT(*) AS attempt_count,
              SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) AS pending_evaluation_count,
              SUM(CASE WHEN status = 'evaluated' THEN 1 ELSE 0 END) AS evaluated_count
       FROM exam_attempts
       WHERE exam_id = ?`
    )
    .get(examRow.id);

  const questionCountRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM exam_questions WHERE exam_id = ?`)
    .get(examRow.id);

  let questions = undefined;
  if (includeQuestions) {
    const qRows = db
      .prepare(
        `SELECT eq.id AS exam_question_id, eq.sort_order, eq.marks AS exam_marks,
                q.id, q.subject, q.topic, q.type, q.prompt, q.options_json,
                q.correct_answer, q.difficulty, q.explanation
         FROM exam_questions eq
         JOIN questions q ON q.id = eq.question_id
         WHERE eq.exam_id = ?
         ORDER BY eq.sort_order ASC`
      )
      .all(examRow.id);

    questions = qRows.map((q) => {
      let options = [];
      if (q.options_json) {
        try {
          options = JSON.parse(q.options_json);
        } catch {
          options = [];
        }
      }
      const base = {
        id: q.id,
        exam_question_id: q.exam_question_id,
        sort_order: q.sort_order,
        marks: q.exam_marks,
        subject: q.subject,
        topic: q.topic,
        type: q.type,
        prompt: q.prompt,
        options,
        difficulty: q.difficulty,
      };
      if (!hideCorrectAnswers) {
        base.correct_answer = q.correct_answer;
        base.explanation = q.explanation;
      }
      return base;
    });
  }

  return {
    ...examRow,
    negative_marking_enabled: Boolean(examRow.negative_marking_enabled),
    schedule_state: computeScheduleState(examRow),
    question_count: questionCountRow.cnt,
    assigned_groups: assignments,
    attempt_count: attemptStats.attempt_count || 0,
    pending_evaluation_count: attemptStats.pending_evaluation_count || 0,
    evaluated_count: attemptStats.evaluated_count || 0,
    ...(questions !== undefined ? { questions } : {}),
  };
}

function listPublicExams() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT e.*, u.name AS creator_name
       FROM exams e
       JOIN users u ON u.id = e.created_by
       WHERE e.status = 'published'
       ORDER BY e.starts_at DESC, e.id DESC`
    )
    .all();

  return rows.map((row) => hydrateExam(db, row, { includeQuestions: false }));
}

function listExamsForStaff({ role, userId, status = '', subject = '', search = '' } = {}) {
  const db = getDb();
  const clauses = [];
  const params = [];

  if (status) {
    clauses.push('e.status = ?');
    params.push(status);
  }
  if (subject) {
    clauses.push('lower(e.subject) = lower(?)');
    params.push(subject.trim());
  }
  if (search) {
    clauses.push('(lower(e.title) LIKE ? OR lower(e.subject) LIKE ?)');
    const q = `%${search.trim().toLowerCase()}%`;
    params.push(q, q);
  }
  // Teachers see their own exams + published exams in the system; admins see all
  if (role === 'teacher') {
    clauses.push('(e.created_by = ? OR e.status = \'published\')');
    params.push(userId);
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT e.*, u.name AS creator_name
       FROM exams e
       JOIN users u ON u.id = e.created_by
       ${whereSql}
       ORDER BY e.updated_at DESC, e.id DESC`
    )
    .all(...params);

  return rows.map((row) => hydrateExam(db, row, { includeQuestions: false }));
}

function listExamsForStudent(studentId, groupId) {
  const db = getDb();
  if (!groupId) return [];

  const rows = db
    .prepare(
      `SELECT e.*, u.name AS creator_name,
              a.id AS attempt_id, a.status AS attempt_status,
              a.started_at AS attempt_started_at, a.submitted_at AS attempt_submitted_at,
              a.total_score AS attempt_score, a.percentage AS attempt_percentage
       FROM exams e
       JOIN exam_assignments ea ON ea.exam_id = e.id AND ea.group_id = ?
       JOIN users u ON u.id = e.created_by
       LEFT JOIN exam_attempts a ON a.exam_id = e.id AND a.student_id = ?
       WHERE e.status = 'published'
       ORDER BY e.starts_at ASC, e.id DESC`
    )
    .all(groupId, studentId);

  return rows.map((row) => {
    const hydrated = hydrateExam(db, row, { includeQuestions: false });
    return {
      ...hydrated,
      my_attempt: row.attempt_id
        ? {
            id: row.attempt_id,
            status: row.attempt_status,
            started_at: row.attempt_started_at,
            submitted_at: row.attempt_submitted_at,
            total_score: row.attempt_score,
            percentage: row.attempt_percentage,
          }
        : null,
    };
  });
}

function findExamById(examId, options = {}) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT e.*, u.name AS creator_name
       FROM exams e
       JOIN users u ON u.id = e.created_by
       WHERE e.id = ?`
    )
    .get(examId);
  return hydrateExam(db, row, options);
}

function isStudentEligible(examId, groupId) {
  if (!groupId) return false;
  const db = getDb();
  const match = db
    .prepare(`SELECT id FROM exam_assignments WHERE exam_id = ? AND group_id = ?`)
    .get(examId, groupId);
  return Boolean(match);
}

function createExam({
  title,
  subject,
  description = '',
  instructions,
  durationMinutes,
  startsAt,
  endsAt,
  passingMarks = 0,
  negativeMarkingEnabled = false,
  negativeMarkPerWrong = 0,
  status = 'draft',
  questions = [],
  groupIds = [],
  createdBy,
}) {
  const db = getDb();
  let createdExamId = null;

  db.exec('BEGIN');
  try {
    const totalMarks = roundTwo(
      questions.reduce((acc, item) => acc + Number(item.marks || 0), 0)
    );

    const insertRes = db
      .prepare(
        `INSERT INTO exams (
           title, subject, description, instructions, duration_minutes,
           starts_at, ends_at, total_marks, passing_marks,
           negative_marking_enabled, negative_mark_per_wrong, status, created_by
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        title.trim(),
        subject.trim(),
        description.trim(),
        instructions.trim(),
        Number(durationMinutes),
        startsAt,
        endsAt,
        totalMarks,
        roundTwo(passingMarks),
        negativeMarkingEnabled ? 1 : 0,
        negativeMarkingEnabled ? roundTwo(negativeMarkPerWrong) : 0,
        status,
        createdBy
      );

    createdExamId = insertRes.lastInsertRowid;

    const insertEq = db.prepare(
      `INSERT INTO exam_questions (exam_id, question_id, sort_order, marks) VALUES (?, ?, ?, ?)`
    );
    questions.forEach((item, index) => {
      insertEq.run(createdExamId, Number(item.questionId), index + 1, Number(item.marks));
    });

    const insertAssign = db.prepare(
      `INSERT INTO exam_assignments (exam_id, group_id) VALUES (?, ?)`
    );
    const uniqueGroups = [...new Set(groupIds.map(Number))];
    for (const gid of uniqueGroups) {
      insertAssign.run(createdExamId, gid);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return findExamById(createdExamId);
}

function updateExam(
  examId,
  {
    title,
    subject,
    description = '',
    instructions,
    durationMinutes,
    startsAt,
    endsAt,
    passingMarks = 0,
    negativeMarkingEnabled = false,
    negativeMarkPerWrong = 0,
    status,
    questions = [],
    groupIds = [],
  }
) {
  const db = getDb();

  db.exec('BEGIN');
  try {
    const totalMarks = roundTwo(
      questions.reduce((acc, item) => acc + Number(item.marks || 0), 0)
    );

    db.prepare(
      `UPDATE exams
       SET title = ?,
           subject = ?,
           description = ?,
           instructions = ?,
           duration_minutes = ?,
           starts_at = ?,
           ends_at = ?,
           total_marks = ?,
           passing_marks = ?,
           negative_marking_enabled = ?,
           negative_mark_per_wrong = ?,
           status = COALESCE(?, status),
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      title.trim(),
      subject.trim(),
      description.trim(),
      instructions.trim(),
      Number(durationMinutes),
      startsAt,
      endsAt,
      totalMarks,
      roundTwo(passingMarks),
      negativeMarkingEnabled ? 1 : 0,
      negativeMarkingEnabled ? roundTwo(negativeMarkPerWrong) : 0,
      status || null,
      examId
    );

    db.prepare(`DELETE FROM exam_questions WHERE exam_id = ?`).run(examId);
    const insertEq = db.prepare(
      `INSERT INTO exam_questions (exam_id, question_id, sort_order, marks) VALUES (?, ?, ?, ?)`
    );
    questions.forEach((item, index) => {
      insertEq.run(examId, Number(item.questionId), index + 1, Number(item.marks));
    });

    db.prepare(`DELETE FROM exam_assignments WHERE exam_id = ?`).run(examId);
    const insertAssign = db.prepare(
      `INSERT INTO exam_assignments (exam_id, group_id) VALUES (?, ?)`
    );
    const uniqueGroups = [...new Set(groupIds.map(Number))];
    for (const gid of uniqueGroups) {
      insertAssign.run(examId, gid);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return findExamById(examId);
}

function updateExamStatus(examId, status) {
  const db = getDb();
  db.prepare(`UPDATE exams SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
    status,
    examId
  );
  return findExamById(examId);
}

function deleteExam(examId) {
  const db = getDb();
  return db.prepare(`DELETE FROM exams WHERE id = ?`).run(examId);
}

module.exports = {
  computeScheduleState,
  listPublicExams,
  listExamsForStaff,
  listExamsForStudent,
  findExamById,
  isStudentEligible,
  createExam,
  updateExam,
  updateExamStatus,
  deleteExam,
};
