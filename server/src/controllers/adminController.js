const { getDb } = require('../config/db');
const userModel = require('../models/userModel');
const classGroupModel = require('../models/classGroupModel');
const auditModel = require('../models/auditModel');
const HttpError = require('../utils/httpError');
const { logAudit } = require('../utils/auditLogger');
const { parsePositiveInt, requireFields } = require('../middleware/validateMiddleware');

function getAdminSummary(req, res, next) {
  try {
    const db = getDb();
    const userCounts = db
      .prepare(
        `SELECT role, COUNT(*) AS count, SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS active_count
         FROM users GROUP BY role`
      )
      .all();

    const examCounts = db
      .prepare(`SELECT status, COUNT(*) AS count FROM exams GROUP BY status`)
      .all();

    const questionTotal = db.prepare(`SELECT COUNT(*) AS count FROM questions`).get().count;
    const groupTotal = db.prepare(`SELECT COUNT(*) AS count FROM class_groups`).get().count;
    const attemptStats = db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) AS pending_eval,
                SUM(CASE WHEN status = 'evaluated' THEN 1 ELSE 0 END) AS evaluated
         FROM exam_attempts`
      )
      .get();

    const recentLogs = auditModel.listAuditLogs({ limit: 8, page: 1 }).items;

    res.json({
      ok: true,
      data: {
        userCounts,
        examCounts,
        questionTotal,
        groupTotal,
        attemptStats,
        recentLogs,
      },
    });
  } catch (err) {
    next(err);
  }
}

function listUsers(req, res, next) {
  try {
    const { role, search, groupId } = req.query;
    const users = userModel.listUsers({ role, search, groupId });
    res.json({ ok: true, data: { users } });
  } catch (err) {
    next(err);
  }
}

function updateUser(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'user ID');
    const target = userModel.findById(id);
    if (!target) {
      throw new HttpError(404, 'User not found.');
    }

    const { role, isActive, classGroupId } = req.body;

    if (id === req.user.id && isActive === false) {
      throw new HttpError(400, 'You cannot deactivate your own admin account.');
    }
    if (id === req.user.id && role && role !== 'admin') {
      throw new HttpError(400, 'You cannot demote your own admin account.');
    }
    if (role && !['admin', 'teacher', 'student'].includes(role)) {
      throw new HttpError(400, 'Invalid role.');
    }
    if (classGroupId !== undefined && classGroupId !== null && classGroupId !== '') {
      if (!classGroupModel.findById(Number(classGroupId))) {
        throw new HttpError(400, 'Selected class group does not exist.');
      }
    }

    const updated = userModel.updateUserAdmin(id, {
      role,
      isActive,
      classGroupId:
        classGroupId === undefined
          ? undefined
          : classGroupId === null || classGroupId === ''
            ? null
            : Number(classGroupId),
    });

    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: 'USER_UPDATED_BY_ADMIN',
      entityType: 'user',
      entityId: id,
      details: `Role: ${updated.role}, Active: ${updated.is_active}`,
    });

    res.json({ ok: true, data: { user: updated } });
  } catch (err) {
    next(err);
  }
}

function listClassGroups(req, res, next) {
  try {
    const classGroups = classGroupModel.listClassGroups();
    res.json({ ok: true, data: { classGroups } });
  } catch (err) {
    next(err);
  }
}

function createClassGroup(req, res, next) {
  try {
    requireFields(req.body, ['code', 'name', 'department', 'semester']);
    const { code, name, department, semester } = req.body;

    const sem = Number(semester);
    if (!Number.isInteger(sem) || sem < 1 || sem > 10) {
      throw new HttpError(400, 'Semester must be an integer between 1 and 10.');
    }

    const existing = classGroupModel.findByCode(code);
    if (existing) {
      throw new HttpError(409, `Class code "${code.toUpperCase()}" already exists.`);
    }

    const group = classGroupModel.createClassGroup({ code, name, department, semester: sem });
    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: 'CLASS_GROUP_CREATED',
      entityType: 'class_group',
      entityId: group.id,
      details: `${group.code} — ${group.name}`,
    });

    res.status(201).json({ ok: true, data: { classGroup: group } });
  } catch (err) {
    next(err);
  }
}

function deleteClassGroup(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'class group ID');
    const existing = classGroupModel.findById(id);
    if (!existing) {
      throw new HttpError(404, 'Class group not found.');
    }

    classGroupModel.deleteClassGroup(id);
    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: 'CLASS_GROUP_DELETED',
      entityType: 'class_group',
      entityId: id,
      details: `Deleted class ${existing.code}`,
    });

    res.json({ ok: true, data: { message: 'Class group deleted.' } });
  } catch (err) {
    next(err);
  }
}

function listAuditLogs(req, res, next) {
  try {
    const { action, entityType, limit, page } = req.query;
    const result = auditModel.listAuditLogs({ action, entityType, limit, page });
    res.json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminSummary,
  listUsers,
  updateUser,
  listClassGroups,
  createClassGroup,
  deleteClassGroup,
  listAuditLogs,
};
