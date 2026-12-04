const serverless = require('serverless-http');
const { initDb } = require('./config/db');
const { seedIfEmpty } = require('./utils/seed');
const { createApp } = require('./app');

let cachedHandler = null;

function getHandler() {
  if (!cachedHandler) {
    initDb();
    seedIfEmpty();
    cachedHandler = serverless(createApp());
  }
  return cachedHandler;
}

exports.handler = async (event, context) => {
  const normalizedEvent =
    event && typeof event.path === 'string' && event.path.startsWith('/.netlify/functions/api')
      ? {
          ...event,
          path: `/api${event.path.slice('/.netlify/functions/api'.length)}` || '/api',
        }
      : event;

  const handler = getHandler();
  return handler(normalizedEvent, context);
};
