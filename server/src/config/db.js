const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const env = require('./env');

let activeDb = null;

function initDb(dbPath = env.dbPath) {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schemaSql);

  activeDb = db;
  return db;
}

function getDb() {
  if (!activeDb) {
    return initDb();
  }
  return activeDb;
}

function closeDb() {
  if (activeDb) {
    activeDb.close();
    activeDb = null;
  }
}

module.exports = {
  initDb,
  getDb,
  closeDb,
};
