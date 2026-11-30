function logAudit(db, { userId = null, action, entityType, entityId = null, details = '' }) {
  const stmt = db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run(userId, action, entityType, entityId, details);
}

module.exports = { logAudit };
