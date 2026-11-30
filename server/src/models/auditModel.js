const { getDb } = require('../config/db');

function listAuditLogs({ action = '', entityType = '', limit = 50, page = 1 } = {}) {
  const db = getDb();
  const clauses = [];
  const params = [];

  if (action) {
    clauses.push('al.action = ?');
    params.push(action);
  }
  if (entityType) {
    clauses.push('al.entity_type = ?');
    params.push(entityType);
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const totalRow = db
    .prepare(`SELECT COUNT(*) AS total FROM audit_logs al ${whereSql}`)
    .get(...params);

  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const items = db
    .prepare(
      `SELECT al.*, u.name AS actor_name, u.email AS actor_email, u.role AS actor_role
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ${whereSql}
       ORDER BY al.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, safeLimit, offset);

  return {
    items,
    total: totalRow.total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(totalRow.total / safeLimit)),
  };
}

module.exports = {
  listAuditLogs,
};
