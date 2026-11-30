const { getDb } = require('../config/db');

function listClassGroups() {
  const db = getDb();
  return db
    .prepare(
      `SELECT cg.*,
              (SELECT COUNT(*) FROM users u WHERE u.class_group_id = cg.id AND u.role = 'student') AS student_count,
              (SELECT COUNT(*) FROM exam_assignments ea WHERE ea.group_id = cg.id) AS assigned_exam_count
       FROM class_groups cg
       ORDER BY cg.semester ASC, cg.code ASC`
    )
    .all();
}

function findById(id) {
  const db = getDb();
  return db.prepare(`SELECT * FROM class_groups WHERE id = ?`).get(id);
}

function findByCode(code) {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM class_groups WHERE upper(code) = upper(?)`)
    .get(code.trim());
}

function createClassGroup({ code, name, department, semester }) {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO class_groups (code, name, department, semester)
       VALUES (?, ?, ?, ?)`
    )
    .run(code.trim().toUpperCase(), name.trim(), department.trim(), Number(semester));

  return findById(result.lastInsertRowid);
}

function deleteClassGroup(id) {
  const db = getDb();
  return db.prepare(`DELETE FROM class_groups WHERE id = ?`).run(id);
}

module.exports = {
  listClassGroups,
  findById,
  findByCode,
  createClassGroup,
  deleteClassGroup,
};
