const pool = require('../db');

/**
 * Saves messages: [[userId, title, message], ...]. Entries without a user are skipped.
 * A failed message must never undo the real action, so it only logs.
 */
async function notify(messages) {
  const list = messages.filter(([userId]) => userId);
  if (list.length === 0) return;
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, title, message)
       SELECT * FROM unnest($1::uuid[], $2::text[], $3::text[])`,
      [0, 1, 2].map((column) => list.map((row) => row[column])),
    );
  } catch (error) {
    console.error('Saving notification failed:', error);
  }
}

module.exports = { notify };
