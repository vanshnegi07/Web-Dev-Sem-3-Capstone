const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userModel = require('../models/userModel');
const HttpError = require('../utils/httpError');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Authentication required. Please sign in.'));
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = userModel.findById(payload.sub);
    if (!user) {
      return next(new HttpError(401, 'Session user no longer exists.'));
    }
    if (!user.is_active) {
      return next(new HttpError(403, 'Account is deactivated. Contact the administrator.'));
    }
    req.user = user;
    return next();
  } catch {
    return next(new HttpError(401, 'Invalid or expired session token. Please sign in again.'));
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new HttpError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new HttpError(
          403,
          `Access denied. This action requires ${allowedRoles.join(' or ')} privileges.`
        )
      );
    }
    return next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
};
