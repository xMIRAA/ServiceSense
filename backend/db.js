const { AsyncLocalStorage } = require('node:async_hooks');
const path = require('node:path');

// On Cloudflare the settings come from Cloudflare itself (see worker.mjs and wrangler.jsonc), not from .env files.
const onCloudflare = process.env.ON_CLOUDFLARE === 'yes';
if (!onCloudflare) {
  const dotenv = require('dotenv');
  dotenv.config({ path: path.join(__dirname, '.env'), quiet: true });
  dotenv.config({ path: path.join(__dirname, '../ai-service/.env'), quiet: true }); // the Gemini key
}

const { Client, Pool, types } = require('pg');

// Keep dates as plain text (2026-12-30), so time zones cannot shift them by a day.
types.setTypeParser(types.builtins.DATE, (value) => value);

if (!onCloudflare && !process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set in the environment or backend/.env');
}

// Cloudflare does not let two visits share a connection, so there each visit opens its own.
const visit = new AsyncLocalStorage();

async function connect() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  return client;
}

async function queryDuringVisit(text, values) {
  const store = visit.getStore();
  store.client ??= connect();
  return (await store.client).query(text, values);
}

/** Runs one visit, then closes its connection. Used by worker.mjs. */
async function runVisit(work) {
  const store = {};
  try {
    return await visit.run(store, work);
  } finally {
    store.client?.then((client) => client.end()).catch(() => {});
  }
}

const pool = onCloudflare
  ? { query: queryDuringVisit, runVisit }
  : new Pool({ connectionString: process.env.DATABASE_URL });

/** Runs several queries on one connection. Either all of them are saved, or none. */
pool.transaction = async (work) => {
  const client = onCloudflare ? pool : await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    if (!onCloudflare) client.release();
  }
};

module.exports = pool;
