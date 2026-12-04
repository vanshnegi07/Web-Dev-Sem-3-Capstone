const fs = require('fs');
const path = require('path');
const env = require('./env');

function loadDatabaseSync() {
  if (typeof process.getBuiltinModule === 'function') {
    const mod = process.getBuiltinModule('node:sqlite');
    if (mod && mod.DatabaseSync) {
      return mod.DatabaseSync;
    }
  }
  const spec = 'node' + ':sqlite';
  // eslint-disable-next-line global-require, import/no-dynamic-require
  const mod = require(spec);
  return mod.DatabaseSync;
}

const DatabaseSync = loadDatabaseSync();

let activeDb = null;

function readSchemaSql() {
  const candidates = [
    path.join(__dirname, 'schema.sql'),
    path.resolve(process.cwd(), 'server/src/config/schema.sql'),
    path.resolve(process.cwd(), 'src/config/schema.sql'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf8');
    }
  }
  throw new Error(`Unable to locate schema.sql. Checked: ${candidates.join(', ')}`);
}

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

  const schemaSql = readSchemaSql();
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
