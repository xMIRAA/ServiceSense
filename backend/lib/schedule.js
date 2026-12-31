// Works out who and what is busy, using the real length of each service.
// All times are minutes after midnight in Sri Lanka. Every service ends on the day it starts.
const { TIMES, DURATIONS } = require('./bookingRules');

/** '08:30 AM' and a package -> { start: 510, end: 720 } */
function getPeriod(time, packageId) {
  const [hours, minutes] = TIMES[time].split(':').map(Number);
  const start = hours * 60 + minutes;
  return { start, end: start + (DURATIONS[packageId] ?? 90) };
}

/** 720 -> '12:00 PM' */
function toClock(total) {
  const hours = Math.floor(total / 60);
  const text = (n) => String(n).padStart(2, '0');
  return `${text(hours % 12 || 12)}:${text(total % 60)} ${hours < 12 ? 'AM' : 'PM'}`;
}

const overlaps = (a, b) => a.start < b.end && b.start < a.end;

/** Bookings for one day are checked one after the other. Lasts until the end of the transaction. */
const lockDay = (db, date) => db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`bookings ${date}`]);

/** The jobs of one branch on one day, and how many technicians work there. */
async function loadBranchDay(db, bay, date) {
  const result = await db.query(
    `SELECT to_char(s.slot_start AT TIME ZONE 'Asia/Colombo', 'HH12:MI AM') AS time, p.code,
            (SELECT count(*)::int FROM users u WHERE u.role = 'technician' AND u.bay = $1) AS technicians
     FROM (SELECT 1) one
     LEFT JOIN (bookings b JOIN slots s ON s.id = b.slot_id JOIN service_packages p ON p.id = b.package_id)
       ON b.bay = $1 AND b.status <> 'CANCELLED' AND (s.slot_start AT TIME ZONE 'Asia/Colombo')::date = $2::date`,
    [bay, date],
  );
  return {
    // A branch without technicians can still take one car at a time. The admin then adds a technician.
    technicians: Math.max(1, result.rows[0].technicians),
    jobs: result.rows.filter((row) => row.time).map((row) => getPeriod(row.time, row.code)),
  };
}

/** True if a technician of the branch is free for the whole new job. Two cars cannot start at the same time. */
function hasRoom({ technicians, jobs }, job) {
  if (jobs.some((other) => other.start === job.start)) return false;
  // The number of cars only goes up when one starts, so these are the only moments to check.
  const moments = [job.start, ...jobs.map((other) => other.start).filter((start) => start > job.start && start < job.end)];
  return moments.every((now) => jobs.filter((other) => other.start <= now && now < other.end).length < technicians);
}

module.exports = { getPeriod, toClock, overlaps, lockDay, loadBranchDay, hasRoom };
