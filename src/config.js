const path = require('path');
const dotenv = require('dotenv');

const envPath = process.env.DOTENV_PATH || path.resolve(process.cwd(), '.env');
dotenv.config({ path: envPath });

function requireEnv(key, fallback) {
  const value = process.env[key] ?? fallback;
  if (value === undefined || value === null || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  jwt: {
    secret: requireEnv('JWT_SECRET', undefined),
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  passwordSaltRounds: Number(process.env.PASSWORD_SALT_ROUNDS || 10),
  db: {
    host: requireEnv('DB_HOST', undefined),
    user: requireEnv('DB_USER', undefined),
    password: requireEnv('DB_PASSWORD', undefined),
    database: requireEnv('DB_NAME', undefined),
  },
};

module.exports = config;
