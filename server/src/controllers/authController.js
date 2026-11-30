const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getDb } = require('../config/db');
const userModel = require('../models/userModel');
const classGroupModel = require('../models/classGroupModel');
const HttpError = require('../utils/httpError');
const { logAudit } = require('../utils/auditLogger');
const { isValidEmail, requireFields } = require('../middleware/validateMiddleware');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function register(req, res, next) {
  try {
    requireFields(req.body, ['name', 'email', 'password', 'role']);
    const { name, email, password, role, classGroupId, rollNumber, department = '' } = req.body;

    if (!isValidEmail(email)) {
      throw new HttpError(400, 'Please enter a valid email address.');
    }
    if (String(password).length < 8) {
      throw new HttpError(400, 'Password must be at least 8 characters long.');
    }
    if (!['student', 'teacher'].includes(role)) {
      throw new HttpError(400, 'Self-registration is allowed only for Student or Teacher roles.');
    }

    const existing = userModel.findByEmail(email);
    if (existing) {
      throw new HttpError(409, 'An account with this email already exists.');
    }

    let resolvedGroupId = null;
    if (role === 'student') {
      if (!classGroupId) {
        throw new HttpError(400, 'Please select a class/batch when registering as a student.');
      }
      const group = classGroupModel.findById(Number(classGroupId));
      if (!group) {
        throw new HttpError(400, 'Selected class/batch does not exist.');
      }
      resolvedGroupId = group.id;
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = userModel.createUser({
      name,
      email,
      passwordHash,
      role,
      classGroupId: resolvedGroupId,
      rollNumber: rollNumber ? String(rollNumber).trim() : null,
      department: department || (role === 'teacher' ? 'Computer Science & Engineering' : ''),
    });

    const db = getDb();
    logAudit(db, {
      userId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'user',
      entityId: user.id,
      details: `Registered as ${user.role}`,
    });

    const token = signToken(user);
    res.status(201).json({
      ok: true,
      data: { token, user },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    requireFields(req.body, ['email', 'password']);
    const { email, password } = req.body;

    const rawUser = userModel.findByEmail(email);
    if (!rawUser) {
      throw new HttpError(401, 'Invalid email or password.');
    }
    if (!rawUser.is_active) {
      throw new HttpError(403, 'This account is deactivated. Contact the administrator.');
    }

    const matches = await bcrypt.compare(String(password), rawUser.password_hash);
    if (!matches) {
      throw new HttpError(401, 'Invalid email or password.');
    }

    const user = userModel.sanitizeUser(rawUser);
    const db = getDb();
    logAudit(db, {
      userId: user.id,
      action: 'USER_LOGIN',
      entityType: 'user',
      entityId: user.id,
      details: `Signed in (${user.role})`,
    });

    const token = signToken(user);
    res.json({
      ok: true,
      data: { token, user },
    });
  } catch (err) {
    next(err);
  }
}

function getMe(req, res) {
  res.json({
    ok: true,
    data: { user: req.user },
  });
}

function updateProfile(req, res, next) {
  try {
    requireFields(req.body, ['name']);
    const { name, department, bio, classGroupId, rollNumber } = req.body;

    let resolvedGroupId = req.user.class_group_id;
    if (req.user.role === 'student' && classGroupId !== undefined) {
      if (classGroupId === null || classGroupId === '') {
        resolvedGroupId = null;
      } else {
        const grp = classGroupModel.findById(Number(classGroupId));
        if (!grp) {
          throw new HttpError(400, 'Selected class/batch was not found.');
        }
        resolvedGroupId = grp.id;
      }
    }

    const updated = userModel.updateProfile(req.user.id, {
      name,
      department: department !== undefined ? department : req.user.department || '',
      bio: bio !== undefined ? bio : req.user.bio || '',
      classGroupId: resolvedGroupId,
      rollNumber:
        req.user.role === 'student'
          ? rollNumber !== undefined
            ? String(rollNumber).trim() || null
            : req.user.roll_number
          : req.user.roll_number,
    });

    res.json({
      ok: true,
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    requireFields(req.body, ['currentPassword', 'newPassword']);
    const { currentPassword, newPassword } = req.body;

    if (String(newPassword).length < 8) {
      throw new HttpError(400, 'New password must be at least 8 characters long.');
    }

    const rawUser = userModel.findRawById(req.user.id);
    const valid = await bcrypt.compare(String(currentPassword), rawUser.password_hash);
    if (!valid) {
      throw new HttpError(400, 'Current password is incorrect.');
    }

    const nextHash = await bcrypt.hash(String(newPassword), 10);
    userModel.updatePassword(req.user.id, nextHash);

    const db = getDb();
    logAudit(db, {
      userId: req.user.id,
      action: 'PASSWORD_CHANGED',
      entityType: 'user',
      entityId: req.user.id,
      details: 'User updated account password',
    });

    res.json({
      ok: true,
      data: { message: 'Password updated successfully.' },
    });
  } catch (err) {
    next(err);
  }
}

function requestPasswordReset(req, res, next) {
  try {
    requireFields(req.body, ['email']);
    const { email } = req.body;
    if (!isValidEmail(email)) {
      throw new HttpError(400, 'Please enter a valid email address.');
    }

    const rawUser = userModel.findByEmail(email);
    if (!rawUser) {
      return res.json({
        ok: true,
        data: {
          message: 'If an account matches that email, a reset token has been generated.',
        },
      });
    }

    const plainToken = crypto.randomBytes(4).toString('hex').toUpperCase();
    const tokenHash = crypto.createHash('sha256').update(plainToken).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const db = getDb();
    db.prepare(
      `INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)`
    ).run(rawUser.id, tokenHash, expiresAt);

    logAudit(db, {
      userId: rawUser.id,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'user',
      entityId: rawUser.id,
      details: 'Generated temporary password reset token',
    });

    return res.json({
      ok: true,
      data: {
        message: 'Reset token generated. Use it within 15 minutes to set a new password.',
        ...(env.nodeEnv !== 'production' ? { demoResetToken: plainToken } : {}),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    requireFields(req.body, ['email', 'token', 'newPassword']);
    const { email, token, newPassword } = req.body;

    if (String(newPassword).length < 8) {
      throw new HttpError(400, 'New password must be at least 8 characters long.');
    }

    const rawUser = userModel.findByEmail(email);
    if (!rawUser) {
      throw new HttpError(400, 'Invalid reset token or email.');
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(String(token).trim().toUpperCase())
      .digest('hex');

    const db = getDb();
    const resetRow = db
      .prepare(
        `SELECT * FROM password_resets
         WHERE user_id = ? AND token_hash = ? AND used_at IS NULL
         ORDER BY id DESC LIMIT 1`
      )
      .get(rawUser.id, tokenHash);

    if (!resetRow || Date.parse(resetRow.expires_at) < Date.now()) {
      throw new HttpError(400, 'Reset token is invalid or has expired.');
    }

    const nextHash = await bcrypt.hash(String(newPassword), 10);
    userModel.updatePassword(rawUser.id, nextHash);
    db.prepare(`UPDATE password_resets SET used_at = datetime('now') WHERE id = ?`).run(
      resetRow.id
    );

    logAudit(db, {
      userId: rawUser.id,
      action: 'PASSWORD_RESET',
      entityType: 'user',
      entityId: rawUser.id,
      details: 'Password reset via recovery token',
    });

    res.json({
      ok: true,
      data: { message: 'Password reset complete. You may now sign in.' },
    });
  } catch (err) {
    next(err);
  }
}

function getPublicClassGroups(req, res) {
  const groups = classGroupModel.listClassGroups();
  res.json({
    ok: true,
    data: { classGroups: groups },
  });
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  requestPasswordReset,
  resetPassword,
  getPublicClassGroups,
};
