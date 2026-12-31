const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { BAYS, toSlotStart } = require('../lib/bookingRules');
const createUser = require('../lib/createUser');

const router = express.Router();

/** Runs a query and sends the rows, or a clean error. */
async function sendRows(res, what, sql, params = []) {
  try {
    const result = await pool.query(sql, params);
    return res.json(result.rows);
  } catch (error) {
    console.error(`Fetching ${what} failed:`, error);
    return res.status(500).json({ error: 'Server error' });
  }
}

router.get('/packages', (req, res) =>
  sendRows(res, 'packages', 'SELECT code AS id, name, price::int AS price FROM service_packages WHERE code IS NOT NULL ORDER BY price DESC'));

// Times that are already taken. Shows no customer details.
router.get('/slots', requireAuth, (req, res) => {
  const { date, bay } = req.query;
  if (!toSlotStart(date, '08:30 AM') || !BAYS.includes(bay)) return res.status(400).json({ error: 'Invalid date or bay' });
  return sendRows(
    res,
    'slots',
    `SELECT to_char(s.slot_start AT TIME ZONE 'Asia/Colombo', 'HH12:MI AM') AS taken
     FROM bookings b JOIN slots s ON s.id = b.slot_id
     WHERE b.bay = $1 AND b.status <> 'CANCELLED' AND (s.slot_start AT TIME ZONE 'Asia/Colombo')::date = $2::date`,
    [bay, date],
  );
});

router.get('/technicians', requireAuth, requireRole('admin'), (req, res) =>
  sendRows(res, 'technicians', `SELECT id, name, email FROM users WHERE role = 'technician' ORDER BY name`));

// Only the admin can make a technician account.
router.post('/technicians', requireAuth, requireRole('admin'), (req, res) => createUser(req, res, 'technician'));

router.get('/notifications', requireAuth, (req, res) =>
  sendRows(
    res,
    'notifications',
    `SELECT id, title, message, NOT is_read AS unread, created_at AS "createdAt"
     FROM notifications WHERE user_id = $1 ORDER BY created_at DESC, id LIMIT 20`,
    [req.user.id],
  ));

router.post('/notifications/read', requireAuth, async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = true WHERE user_id = $1 AND NOT is_read', [req.user.id]);
    return res.status(204).end();
  } catch (error) {
    console.error('Marking notifications failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
