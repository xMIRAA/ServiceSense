const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { notify } = require('../lib/notify');
const {
  BAYS, PAYMENT_METHODS, STATUS_LABELS, TECH_TASKS, QA_CHECKS, QA_STATUSES, calculatePricing, toSlotStart,
} = require('../lib/bookingRules');
const { getPeriod, toClock, overlaps, lockDay, loadBranchDay, hasRoom } = require('../lib/schedule');

const router = express.Router();
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const TECHNICIAN_STATUSES = ['IN_PROGRESS', 'QA_REVIEW', 'COMPLETED'];
const CLOSED_STATUSES = ['COMPLETED', 'CANCELLED'];
const DAY_MS = 24 * 60 * 60 * 1000;

const SELECT_BOOKINGS = `
  SELECT b.ref_no, b.status, b.bay, b.payment_method, b.subtotal, b.discount, b.vat, b.total,
         b.notes, b.inspector_notes, b.tech_tasks, b.qa_checks, b.technician_id, b.user_id, b.car_id,
         to_char(b.created_at AT TIME ZONE 'Asia/Colombo', 'YYYY') AS made_year,
         to_char(s.slot_start AT TIME ZONE 'Asia/Colombo', 'YYYY-MM-DD') AS date,
         to_char(s.slot_start AT TIME ZONE 'Asia/Colombo', 'HH12:MI AM') AS time,
         c.make, c.model, c.year, c.plate_number,
         p.code AS package_code, p.name AS package_name,
         u.name AS customer_name, u.email AS customer_email,
         t.name AS technician_name, t.bay AS technician_bay
  FROM bookings b
  JOIN slots s ON s.id = b.slot_id
  JOIN cars c ON c.id = b.car_id
  JOIN service_packages p ON p.id = b.package_id
  JOIN users u ON u.id = b.user_id
  LEFT JOIN users t ON t.id = b.technician_id`;

function toBooking(row) {
  const id = `EE-${row.made_year}-${String(row.ref_no).padStart(4, '0')}`;
  return {
    id,
    invoiceId: `INV-${id}`,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    vehicleId: row.car_id,
    vehicleName: `${row.make} ${row.model} ${row.year}`,
    plate: row.plate_number,
    packageId: row.package_code,
    serviceName: row.package_name,
    date: row.date,
    time: row.time,
    endTime: toClock(getPeriod(row.time, row.package_code).end),
    bay: row.bay,
    technicianId: row.technician_id,
    technician: row.technician_name ?? 'Not assigned yet',
    status: STATUS_LABELS[row.status],
    paymentMethod: row.payment_method,
    subtotal: row.subtotal,
    discount: row.discount,
    vat: row.vat,
    total: row.total,
    notes: row.notes,
    inspectorNotes: row.inspector_notes,
    techTasks: row.tech_tasks,
    qaChecks: row.qa_checks,
  };
}

async function findByRef(refNo) {
  const result = await pool.query(`${SELECT_BOOKINGS} WHERE b.ref_no = $1`, [refNo]);
  return result.rows[0];
}

const ON_DAY = `(s.slot_start AT TIME ZONE 'Asia/Colombo')::date`;

/** The first booking that is not finished yet when the job runs. */
function findOverlap(rows, job) {
  const clash = rows.find((row) => overlaps(getPeriod(row.time, row.package_code), job));
  return clash && toBooking(clash);
}

/** Another open job of this technician that overlaps with the booking, using the real length of each service. */
async function findClash(booking, technicianId) {
  const result = await pool.query(
    `${SELECT_BOOKINGS}
     WHERE b.technician_id = $1 AND b.ref_no <> $2 AND b.status NOT IN ('COMPLETED', 'CANCELLED') AND ${ON_DAY} = $3::date
     ORDER BY s.slot_start`,
    [technicianId, booking.ref_no, booking.date],
  );
  return findOverlap(result.rows, getPeriod(booking.time, booking.package_code));
}

/** Another booking of this car that overlaps with the job, at any branch. */
async function findCarClash(db, carId, date, job, refNo = 0) {
  const result = await db.query(
    `${SELECT_BOOKINGS}
     WHERE b.car_id = $1 AND b.ref_no <> $2 AND b.status <> 'CANCELLED' AND ${ON_DAY} = $3::date ORDER BY s.slot_start`,
    [carId, refNo, date],
  );
  return findOverlap(result.rows, job);
}
const describe = (clash) => `${clash.id} on ${clash.date} from ${clash.time} to ${clash.endTime} (${clash.bay})`;
const carClashMessage = (clash) => `This car already has ${describe(clash)}.`;
const BRANCH_FULL = 'This branch is full at that time.';

/** 'EE-2026-0012' -> 12 */
function readRef(id) {
  const match = /^EE-\d{4}-(\d{4,9})$/.exec(id);
  return match ? Number(match[1]) : null;
}

const isText = (value, max) => typeof value === 'string' && value.length <= max;

router.use(requireAuth);

// Customers see only their own bookings. Staff see all of them.
router.get('/', async (req, res) => {
  try {
    const isCustomer = req.user.role === 'customer';
    const result = await pool.query(
      `${SELECT_BOOKINGS} ${isCustomer ? 'WHERE b.user_id = $1' : ''} ORDER BY b.ref_no DESC LIMIT 500`,
      isCustomer ? [req.user.id] : [],
    );
    return res.json(result.rows.map(toBooking));
  } catch (error) {
    console.error('Fetching bookings failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

router.post('/', requireRole('customer'), async (req, res) => {
  const { carId, packageId, bay, date, time, paymentMethod, notes = '' } = req.body ?? {};
  const slotStart = toSlotStart(date, time);
  if (
    !UUID.test(carId) || typeof packageId !== 'string' || !BAYS.includes(bay) || !slotStart ||
    !PAYMENT_METHODS.includes(paymentMethod) || !isText(notes, 500)
  ) {
    return res.status(400).json({ error: 'Invalid booking details' });
  }
  if (slotStart <= new Date()) {
    return res.status(400).json({ error: 'That date and time has already passed. Please choose a later one.' });
  }
  if (slotStart - new Date() > 365 * DAY_MS) {
    return res.status(400).json({ error: 'Bookings can be made up to one year ahead.' });
  }

  try {
    const found = await pool.query(
      `SELECT (SELECT id FROM cars WHERE id = $1 AND user_id = $2) AS car_id, p.id AS package_id, p.price
       FROM service_packages p WHERE p.code = $3`,
      [carId, req.user.id, packageId],
    );
    if (!found.rows[0]) return res.status(400).json({ error: 'Unknown service package' });
    if (!found.rows[0].car_id) return res.status(404).json({ error: 'Car not found' });

    const price = calculatePricing(Math.round(Number(found.rows[0].price)));
    // Every booking starts as PENDING. The admin chooses the technician, and then it becomes ASSIGNED.
    const job = getPeriod(time, packageId);
    const { problem, refNo } = await pool.transaction(async (db) => {
      await lockDay(db, date); // two bookings made at the same moment are checked one after the other
      const other = await findCarClash(db, carId, date, job);
      if (other) return { problem: carClashMessage(other) };
      if (!hasRoom(await loadBranchDay(db, bay, date), job)) return { problem: BRANCH_FULL };
      const slot = await db.query(
        `INSERT INTO slots (slot_start, capacity) VALUES ($1, $2)
         ON CONFLICT (slot_start) DO UPDATE SET slot_start = EXCLUDED.slot_start
         RETURNING id`,
        [slotStart, BAYS.length],
      );
      const created = await db.query(
        `INSERT INTO bookings (user_id, car_id, slot_id, package_id, status, bay, payment_method,
                               subtotal, discount, vat, total, notes, tech_tasks, qa_checks)
         VALUES ($1, $2, $3, $4, 'PENDING', $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING ref_no`,
        [
          req.user.id, carId, slot.rows[0].id, found.rows[0].package_id, bay, paymentMethod,
          price.subtotal, price.discount, price.vat, price.total, notes.trim(),
          JSON.stringify(TECH_TASKS.map((label) => ({ label, done: false }))),
          JSON.stringify(QA_CHECKS.map((label, i) => ({ id: i + 1, label, status: 'Pending' }))),
        ],
      );
      return { refNo: created.rows[0].ref_no };
    });
    if (problem) return res.status(409).json({ error: `${problem} Please choose another time.` });

    const booking = toBooking(await findByRef(refNo));
    const admins = await pool.query(`SELECT id FROM users WHERE role = 'admin'`);
    await notify([
      [req.user.id, 'Booking Confirmed', `${booking.id}: ${booking.serviceName} for ${booking.vehicleName} on ${date} at ${time}.`],
      ...admins.rows.map((admin) => [
        admin.id, 'New Booking', `${booking.id}: ${booking.serviceName} on ${date} at ${time}, ${bay}. Please choose a technician.`,
      ]),
    ]);
    return res.status(201).json(booking);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'That time is already booked for this bay. Please choose another one.' });
    }
    console.error('Creating booking failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

/** Checks the changes a staff member asked for. Returns the database columns to update, or an error message. */
function readChanges(body, role) {
  const changes = {};
  const adminFields = ['status', 'technicianId'];
  const technicianFields = ['status', 'techTasks', 'qaChecks', 'inspectorNotes', 'notes'];
  const allowed = role === 'admin' ? adminFields : technicianFields;
  const fields = Object.keys(body);
  if (fields.length === 0 || fields.some((f) => !allowed.includes(f))) return { error: 'Invalid changes' };

  if ('status' in body) {
    const status = Object.keys(STATUS_LABELS).find((key) => STATUS_LABELS[key] === body.status);
    if (!status || (role === 'technician' && !TECHNICIAN_STATUSES.includes(status))) return { error: 'Invalid status' };
    changes.status = status;
  }
  if ('technicianId' in body) {
    if (body.technicianId !== null && !UUID.test(body.technicianId)) return { error: 'Invalid technician' };
    changes.technician_id = body.technicianId;
  }
  if ('techTasks' in body) {
    const done = body.techTasks;
    if (!Array.isArray(done) || done.length !== TECH_TASKS.length || done.some((d) => typeof d !== 'boolean')) {
      return { error: 'Invalid checklist' };
    }
    changes.tech_tasks = JSON.stringify(TECH_TASKS.map((label, i) => ({ label, done: done[i] })));
  }
  if ('qaChecks' in body) {
    const checks = body.qaChecks;
    if (!Array.isArray(checks) || checks.length !== QA_CHECKS.length || checks.some((c) => !QA_STATUSES.includes(c))) {
      return { error: 'Invalid QA checklist' };
    }
    changes.qa_checks = JSON.stringify(QA_CHECKS.map((label, i) => ({ id: i + 1, label, status: checks[i] })));
  }
  for (const [field, column] of [['inspectorNotes', 'inspector_notes'], ['notes', 'notes']]) {
    if (field in body) {
      if (!isText(body[field], 1000)) return { error: 'Notes are too long' };
      changes[column] = body[field];
    }
  }
  return { changes };
}

router.patch('/:id', requireRole('technician', 'admin'), async (req, res) => {
  const refNo = readRef(req.params.id);
  if (!refNo) return res.status(400).json({ error: 'Invalid booking ID' });
  const { changes, error: problem } = readChanges(req.body ?? {}, req.user.role);
  if (problem) return res.status(400).json({ error: problem });

  try {
    const before = await findByRef(refNo);
    if (!before) return res.status(404).json({ error: 'Booking not found' });

    let worker = { name: before.technician_name, bay: before.technician_bay };
    if (changes.technician_id) {
      const tech = await pool.query(`SELECT name, bay FROM users WHERE id = $1 AND role = 'technician'`, [changes.technician_id]);
      if (!tech.rows[0]) return res.status(400).json({ error: 'That person is not a technician' });
      worker = tech.rows[0];
      if (before.status === 'PENDING' && !changes.status) changes.status = 'ASSIGNED';
    }
    // Keep the status and the technician in step, so both panels always show the same thing.
    if (changes.technician_id === null && !changes.status && before.status === 'ASSIGNED') changes.status = 'PENDING';
    if (changes.status === 'PENDING') changes.technician_id = null;
    if ('status' in changes || 'technician_id' in changes) {
      const after = { ...before, ...changes };
      const job = getPeriod(before.time, before.package_code);
      if (!after.technician_id && !['PENDING', 'CANCELLED'].includes(after.status)) {
        const who = req.user.role === 'admin' ? 'Choose' : 'The admin has to choose';
        return res.status(409).json({ error: `${who} a technician for this booking first.` });
      }
      if (CLOSED_STATUSES.includes(before.status) && !CLOSED_STATUSES.includes(after.status)) {
        const clash = await findCarClash(pool, before.car_id, before.date, job, refNo);
        if (clash) return res.status(409).json({ error: carClashMessage(clash) });
        if (before.status === 'CANCELLED' && !hasRoom(await loadBranchDay(pool, before.bay, before.date), job)) {
          return res.status(409).json({ error: BRANCH_FULL });
        }
      }
      const isNewJob = after.technician_id !== before.technician_id || CLOSED_STATUSES.includes(before.status);
      if (after.technician_id && isNewJob && !CLOSED_STATUSES.includes(after.status)) {
        if (worker.bay !== before.bay) {
          const reason = worker.bay ? `${worker.name} works at ${worker.bay}.` : `${worker.name} has no branch yet.`;
          return res.status(409).json({ error: `${reason} Choose a technician from ${before.bay}.` });
        }
        const clash = await findClash(before, after.technician_id);
        if (clash) {
          return res.status(409).json({ error: `${worker.name} already has ${describe(clash)}. Choose another technician.` });
        }
      }
    }
    if (changes.qa_checks && before.status !== 'QA_REVIEW') {
      return res.status(409).json({ error: 'Move the job to QA Review first.' });
    }
    // Nobody can skip the final check, not even the admin.
    if (changes.status === 'COMPLETED') {
      if (before.status !== 'QA_REVIEW') return res.status(409).json({ error: 'Move the job to QA Review first.' });
      const left = before.tech_tasks.filter((t) => !t.done).length;
      if (left > 0) return res.status(409).json({ error: `Finish all bay tasks before release (${left} left).` });
      const flagged = before.qa_checks.filter((c) => c.status === 'Flag').length;
      if (flagged > 0) return res.status(409).json({ error: `Cannot release while ${flagged} QA check(s) are flagged.` });
      const unchecked = before.qa_checks.filter((c) => c.status !== 'Pass').length;
      if (unchecked > 0) return res.status(409).json({ error: `Pass all QA checks before release (${unchecked} left).` });
    }

    const columns = Object.keys(changes); // only the fixed names set in readChanges
    await pool.query(
      `UPDATE bookings SET ${columns.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE ref_no = $1`,
      [refNo, ...columns.map((c) => changes[c])],
    );

    const after = await findByRef(refNo);
    const booking = toBooking(after);
    const messages = [];
    if (after.status !== before.status) {
      messages.push([after.user_id, `Service ${booking.status}`, `${booking.id} (${booking.vehicleName}) is now "${booking.status}".`]);
    }
    if (after.technician_id && after.technician_id !== before.technician_id) {
      messages.push([after.technician_id, 'New Job Assigned', `${booking.id}: ${booking.serviceName} on ${booking.date} at ${booking.time}.`]);
    }
    await notify(messages);
    return res.json(booking);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Another booking already uses that bay and time.' });
    }
    console.error('Updating booking failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
