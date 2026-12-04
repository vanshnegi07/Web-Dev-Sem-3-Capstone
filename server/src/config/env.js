const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isServerless = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);

const defaultDbPath = isServerless
  ? '/tmp/evaldesk.db'
  : path.resolve(__dirname, '../../data/evaldesk.db');

const env = {
  port: Number(process.env.PORT) || 5050,
  nodeEnv: process.env.NODE_ENV || (isServerless ? 'production' : 'development'),
  isServerless,
  jwtSecret: process.env.JWT_SECRET || 'evaldesk-local-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  clientOrigin:
    process.env.CLIENT_ORIGIN ||
    process.env.URL ||
    process.env.DEPLOY_PRIME_URL ||
    'http://localhost:5173',
  dbPath: process.env.DB_PATH
    ? path.resolve(__dirname, '../..', process.env.DB_PATH)
    : defaultDbPath,
};

module.exports = env;
