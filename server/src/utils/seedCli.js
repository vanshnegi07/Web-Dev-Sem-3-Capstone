const { initDb, closeDb } = require('../config/db');
const { seedIfEmpty } = require('./seed');

const forceReset = process.argv.includes('--reset');

initDb();
const result = seedIfEmpty({ forceReset });
console.log(
  result.seeded
    ? forceReset
      ? 'Database reset and seeded with EvalDesk demo data.'
      : 'Database seeded with EvalDesk demo data.'
    : 'Database already contains data. Pass --reset to wipe and re-seed.'
);
closeDb();
