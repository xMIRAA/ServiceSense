const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set in the environment or backend/.env');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

module.exports = pool;
