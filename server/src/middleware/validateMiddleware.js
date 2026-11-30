const HttpError = require('../utils/httpError');

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function requireFields(body, fields) {
  const missing = [];
  for (const field of fields) {
    const val = body?.[field];
    if (val === undefined || val === null || String(val).trim() === '') {
      missing.push(field);
    }
  }
  if (missing.length > 0) {
    throw new HttpError(400, `Missing required field(s): ${missing.join(', ')}`, { missing });
  }
}

function parsePositiveInt(raw, label = 'ID') {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new HttpError(400, `Invalid ${label}.`);
  }
  return num;
}

module.exports = {
  isValidEmail,
  requireFields,
  parsePositiveInt,
};
