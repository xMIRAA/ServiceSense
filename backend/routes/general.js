const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { BAYS, TIMES, DURATIONS, toSlotStart } = require('../lib/bookingRules');
const { getPeriod, loadBranchDay, hasRoom } = require('../lib/schedule');
const createUser = require('../lib/createUser');

const router = express.Router();
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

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

// Times when this service cannot start, because the branch is full. Shows no customer details.
router.get('/slots', requireAuth, async (req, res) => {
  const { date, bay, packageId } = req.query;
  if (!toSlotStart(date, '08:30 AM') || !BAYS.includes(bay) || !Object.hasOwn(DURATIONS, packageId)) {
    return res.status(400).json({ error: 'Invalid date, bay or service' });
  }
  try {
    const day = await loadBranchDay(pool, bay, date);
    const taken = Object.keys(TIMES).filter((time) => !hasRoom(day, getPeriod(time, packageId)));
    return res.json(taken.map((time) => ({ taken: time })));
  } catch (error) {
    console.error('Fetching slots failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

router.get('/technicians', requireAuth, requireRole('admin'), (req, res) =>
  sendRows(res, 'technicians', `SELECT id, name, email, bay FROM users WHERE role = 'technician' ORDER BY name`));

// Only the admin can make a technician account. Every technician works at one branch.
router.post('/technicians', requireAuth, requireRole('admin'), (req, res) => {
  const { bay } = req.body ?? {};
  if (!BAYS.includes(bay)) return res.status(400).json({ error: 'Choose a branch for the technician.' });
  return createUser(req, res, 'technician', bay);
});

// Moves a technician to another branch, but not while they still have jobs at the old one.
router.patch('/technicians/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const { bay } = req.body ?? {};
  if (!UUID.test(req.params.id) || !BAYS.includes(bay)) return res.status(400).json({ error: 'Invalid technician or branch' });
  try {
    const jobs = await pool.query(
      `SELECT count(*)::int AS open FROM bookings
       WHERE technician_id = $1 AND bay <> $2 AND status NOT IN ('COMPLETED', 'CANCELLED')`,
      [req.params.id, bay],
    );
    const { open } = jobs.rows[0];
    if (open > 0) {
      return res.status(409).json({
        error: `This technician still has ${open} open job(s) at another branch. Give those to someone else first.`,
      });
    }
    const result = await pool.query(
      `UPDATE users SET bay = $2 WHERE id = $1 AND role = 'technician' RETURNING id, name, email, bay`,
      [req.params.id, bay],
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Technician not found' });
    return res.json(result.rows[0]);
  } catch (error) {
    console.error('Moving a technician failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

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
