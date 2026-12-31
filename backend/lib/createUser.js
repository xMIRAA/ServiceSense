const pool = require('../db');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Checks the details, saves a new account and sends the answer.
 * The role and branch come from our own code, never straight from the request, so nobody can choose their own.
 * Passwords are hashed with bcrypt inside the database (pgcrypto), because hashing here is
 * too slow for Cloudflare's free plan. Hashes made earlier with bcryptjs still work.
 */
async function createUser(req, res, role, bay = null) {
  const { name, email, password } = req.body ?? {};

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    !emailPattern.test(email.trim()) ||
    typeof password !== 'string' ||
    password.length < 8
  ) {
    return res.status(400).json({ error: 'Invalid registration details' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, bay)
       VALUES ($1, $2, crypt($3, gen_salt('bf', 10)), $4, $5)
       RETURNING id, name, email, role, bay`,
      [name.trim(), email.trim().toLowerCase(), password, role, bay],
    );

    return res.status(201).json({ user: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Email is already registered' });
    }

    console.error('Creating an account failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}

module.exports = createUser;
