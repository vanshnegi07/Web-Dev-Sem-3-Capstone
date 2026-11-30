const { getDb } = require('../config/db');

function sanitizeUser(row) {
  if (!row) return null;
  const { password_hash, ...safe } = row;
  return {
    ...safe,
    is_active: Boolean(safe.is_active),
  };
}

function findByEmail(email) {
  const db = getDb();
  return db
    .prepare(
      `SELECT u.*, cg.code AS class_group_code, cg.name AS class_group_name
       FROM users u
       LEFT JOIN class_groups cg ON cg.id = u.class_group_id
       WHERE lower(u.email) = lower(?)`
    )
    .get(email.trim());
}

function findById(id) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.*, cg.code AS class_group_code, cg.name AS class_group_name
       FROM users u
       LEFT JOIN class_groups cg ON cg.id = u.class_group_id
       WHERE u.id = ?`
    )
    .get(id);
  return sanitizeUser(row);
}

function findRawById(id) {
  const db = getDb();
  return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id);
}

function createUser({ name, email, passwordHash, role, classGroupId = null, rollNumber = null, department = '' }) {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, class_group_id, roll_number, department)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(name.trim(), email.trim().toLowerCase(), passwordHash, role, classGroupId, rollNumber, department.trim());

  return findById(result.lastInsertRowid);
}

function updateProfile(userId, { name, department, bio, classGroupId, rollNumber }) {
  const db = getDb();
  db.prepare(
    `UPDATE users
     SET name = COALESCE(?, name),
         department = COALESCE(?, department),
         bio = COALESCE(?, bio),
         class_group_id = ?,
         roll_number = ?,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    name !== undefined ? name.trim() : null,
    department !== undefined ? department.trim() : null,
    bio !== undefined ? bio.trim() : null,
    classGroupId !== undefined ? classGroupId : null,
    rollNumber !== undefined ? rollNumber : null,
    userId
  );
  return findById(userId);
}

function updatePassword(userId, passwordHash) {
  const db = getDb();
  db.prepare(
    `UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(passwordHash, userId);
}

function listUsers({ role = '', search = '', groupId = '' } = {}) {
  const db = getDb();
  const clauses = [];
  const params = [];

  if (role) {
    clauses.push('u.role = ?');
    params.push(role);
  }
  if (groupId) {
    clauses.push('u.class_group_id = ?');
    params.push(Number(groupId));
  }
  if (search) {
    clauses.push('(lower(u.name) LIKE ? OR lower(u.email) LIKE ? OR lower(COALESCE(u.roll_number, \'\')) LIKE ?)');
    const q = `%${search.trim().toLowerCase()}%`;
    params.push(q, q, q);
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT u.*, cg.code AS class_group_code, cg.name AS class_group_name
       FROM users u
       LEFT JOIN class_groups cg ON cg.id = u.class_group_id
       ${whereSql}
       ORDER BY u.created_at DESC, u.id DESC`
    )
    .all(...params);

  return rows.map(sanitizeUser);
}

function updateUserAdmin(userId, { role, isActive, classGroupId }) {
  const db = getDb();
  const current = findRawById(userId);
  if (!current) return null;

  db.prepare(
    `UPDATE users
     SET role = COALESCE(?, role),
         is_active = COALESCE(?, is_active),
         class_group_id = ?,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    role || null,
    isActive === undefined ? null : isActive ? 1 : 0,
    classGroupId === undefined ? current.class_group_id : classGroupId,
    userId
  );
  return findById(userId);
}

module.exports = {
  sanitizeUser,
  findByEmail,
  findById,
  findRawById,
  createUser,
  updateProfile,
  updatePassword,
  listUsers,
  updateUserAdmin,
};
