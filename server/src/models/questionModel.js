const { getDb } = require('../config/db');

function parseQuestion(row) {
  if (!row) return null;
  let options = [];
  if (row.options_json) {
    try {
      options = JSON.parse(row.options_json);
    } catch {
      options = [];
    }
  }
  return {
    ...row,
    options,
  };
}

function listQuestions({ subject = '', topic = '', type = '', difficulty = '', search = '', page = 1, limit = 12 } = {}) {
  const db = getDb();
  const clauses = [];
  const params = [];

  if (subject) {
    clauses.push('lower(q.subject) = lower(?)');
    params.push(subject.trim());
  }
  if (topic) {
    clauses.push('lower(q.topic) LIKE ?');
    params.push(`%${topic.trim().toLowerCase()}%`);
  }
  if (type) {
    clauses.push('q.type = ?');
    params.push(type);
  }
  if (difficulty) {
    clauses.push('q.difficulty = ?');
    params.push(difficulty);
  }
  if (search) {
    clauses.push('(lower(q.prompt) LIKE ? OR lower(q.topic) LIKE ? OR lower(q.subject) LIKE ?)');
    const term = `%${search.trim().toLowerCase()}%`;
    params.push(term, term, term);
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const totalRow = db
    .prepare(`SELECT COUNT(*) AS total FROM questions q ${whereSql}`)
    .get(...params);

  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const rows = db
    .prepare(
      `SELECT q.*, u.name AS creator_name
       FROM questions q
       JOIN users u ON u.id = q.created_by
       ${whereSql}
       ORDER BY q.updated_at DESC, q.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, safeLimit, offset);

  const subjects = db
    .prepare(`SELECT DISTINCT subject FROM questions ORDER BY subject ASC`)
    .all()
    .map((r) => r.subject);

  return {
    items: rows.map(parseQuestion),
    total: totalRow.total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(totalRow.total / safeLimit)),
    subjects,
  };
}

function findById(id) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT q.*, u.name AS creator_name
       FROM questions q
       JOIN users u ON u.id = q.created_by
       WHERE q.id = ?`
    )
    .get(id);
  return parseQuestion(row);
}

function createQuestion({ subject, topic, type, prompt, options = [], correctAnswer = '', marks, difficulty, explanation = '', createdBy }) {
  const db = getDb();
  const normalizedOptions =
    type === 'true_false'
      ? ['True', 'False']
      : type === 'mcq'
        ? options.map((opt) => String(opt).trim()).filter(Boolean)
        : [];

  const result = db
    .prepare(
      `INSERT INTO questions (subject, topic, type, prompt, options_json, correct_answer, marks, difficulty, explanation, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      subject.trim(),
      topic.trim(),
      type,
      prompt.trim(),
      JSON.stringify(normalizedOptions),
      String(correctAnswer || '').trim(),
      Number(marks),
      difficulty,
      String(explanation || '').trim(),
      createdBy
    );

  return findById(result.lastInsertRowid);
}

function updateQuestion(id, { subject, topic, type, prompt, options = [], correctAnswer = '', marks, difficulty, explanation = '' }) {
  const db = getDb();
  const normalizedOptions =
    type === 'true_false'
      ? ['True', 'False']
      : type === 'mcq'
        ? options.map((opt) => String(opt).trim()).filter(Boolean)
        : [];

  db.prepare(
    `UPDATE questions
     SET subject = ?,
         topic = ?,
         type = ?,
         prompt = ?,
         options_json = ?,
         correct_answer = ?,
         marks = ?,
         difficulty = ?,
         explanation = ?,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    subject.trim(),
    topic.trim(),
    type,
    prompt.trim(),
    JSON.stringify(normalizedOptions),
    String(correctAnswer || '').trim(),
    Number(marks),
    difficulty,
    String(explanation || '').trim(),
    id
  );

  return findById(id);
}

function countExamUsages(questionId) {
  const db = getDb();
  const row = db
    .prepare(`SELECT COUNT(*) AS cnt FROM exam_questions WHERE question_id = ?`)
    .get(questionId);
  return row.cnt;
}

function deleteQuestion(id) {
  const db = getDb();
  return db.prepare(`DELETE FROM questions WHERE id = ?`).run(id);
}

module.exports = {
  listQuestions,
  findById,
  createQuestion,
  updateQuestion,
  countExamUsages,
  deleteQuestion,
};
