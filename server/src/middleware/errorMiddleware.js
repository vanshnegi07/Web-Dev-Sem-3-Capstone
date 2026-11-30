const HttpError = require('../utils/httpError');

function notFoundHandler(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || 500;
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Something went wrong';

  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[EvalDesk Error]', err);
  }

  res.status(status).json({
    ok: false,
    error: {
      message,
      ...(err.details ? { details: err.details } : {}),
    },
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
