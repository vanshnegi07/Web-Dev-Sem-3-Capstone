const env = require('./config/env');
const { initDb } = require('./config/db');
const { seedIfEmpty } = require('./utils/seed');
const { createApp } = require('./app');

initDb();
seedIfEmpty();

const app = createApp();
app.listen(env.port, () => {
  console.log(`EvalDesk API listening on http://localhost:${env.port}`);
});
