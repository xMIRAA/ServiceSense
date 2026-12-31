// Tests bookings, permissions and recommendations. Gemini is replaced by a fake, so no quota is used.
// Needs an empty TEST database with both SQL files applied. Never use the real one:
//   TEST_DATABASE_URL=postgres://... node --test tests/live.test.js
// To test an already running copy (such as "wrangler dev"), also set TEST_BASE_URL=http://localhost:8787/api
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL to an empty test database');
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-secret';
process.env.GEMINI_API_KEY = 'test-key';

let geminiCalls = 0;
let geminiWorks = true;
let lastQuestion;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) return realFetch(url, options);
  geminiCalls += 1;
  lastQuestion = options.body;
  if (!geminiWorks) return Response.json([{ error: { message: 'quota' } }], { status: 429 });
  const text = JSON.stringify({ recommendations: [{ packageId: 'pkg-brakes', priority: 'Recommended', reason: 'Test reason', signals: ['42,600 km'] }] });
  return Response.json({ status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text }] }] });
};

const pool = require('../db');
const app = require('../server');
const rules = require('../lib/bookingRules');

let base;
let server;
const id = Date.now();
const people = {};
const cars = {};
const fakeGemini = { skip: process.env.TEST_BASE_URL && 'needs the fake Gemini' };
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

async function call(who, method, url, body) {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(who && { authorization: `Bearer ${people[who].token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}
const carDetails = (name) => ({
  make: 'Toyota', model: 'Prius', year: 2021, plate_number: `${name}-${id}`, fuel_type: 'Hybrid', odometer_km: 42600, driving_type: 'City',
});
const order = (extra) => ({
  carId: cars.ann, packageId: 'pkg-full-service', bay: 'Kandy Hub - Bay 01', date: inDays(5), time: '10:00 AM',
  paymentMethod: 'LankaQR / Pay at Bay', notes: 'Squeaky brakes', ...extra,
});

test.before(async () => {
  server = app.listen(0);
  base = process.env.TEST_BASE_URL || `http://localhost:${server.address().port}/api`;
  for (const name of ['ann', 'ben', 'tina', 'adam']) {
    const login = { email: `${name}-${id}@example.com`, password: `pass-${name}-word` };
    people[name] = {};
    assert.equal((await call(null, 'POST', '/auth/register', { name, ...login })).status, 201);
    const role = { tina: 'technician', adam: 'admin' }[name];
    if (role) await pool.query('UPDATE users SET role = $1 WHERE email = $2', [role, login.email]);
    people[name] = (await call(null, 'POST', '/auth/login', login)).body;
  }
  for (const name of ['ann', 'ben']) {
    cars[name] = (await call(name, 'POST', '/cars', carDetails(name))).body.id;
  }
});
test.after(async () => {
  server.close();
  await pool.end();
});

test('passwords are stored as bcrypt hashes and wrong ones are refused', async () => {
  const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [people.ann.user.id]);
  assert.match(rows[0].password_hash, /^\$2a\$10\$/);
  const wrong = await call(null, 'POST', '/auth/login', { email: `ann-${id}@example.com`, password: 'wrong-password' });
  assert.equal(wrong.status, 401);
});

test('a hash made earlier with bcryptjs still works', async () => {
  const oldHash = '$2a$10$gzNVWFXQB5Qktb5UxqkS0OSIONyqP5zzJl7zgCMuPUd6QcV8HdD52'; // bcryptjs hash of "old-password-1"
  await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [oldHash, people.ben.user.id]);
  const res = await call(null, 'POST', '/auth/login', { email: `ben-${id}@example.com`, password: 'old-password-1' });
  assert.equal(res.status, 200);
});

test('a new customer starts with nothing', async () => {
  assert.deepEqual((await call('ben', 'GET', '/bookings')).body, []);
});

let booking;
test('a new booking has the right price and time, and waits for the admin', async () => {
  const res = await call('ann', 'POST', '/bookings', order());
  assert.equal(res.status, 201);
  booking = res.body;
  assert.match(booking.id, /^EE-\d{4}-\d{4}$/);
  assert.deepEqual([booking.subtotal, booking.discount, booking.vat, booking.total], [24500, 1500, 1840, 24840]);
  assert.deepEqual([booking.date, booking.time, booking.status, booking.technician], [inDays(5), '10:00 AM', 'Pending', 'Not assigned yet']);
  assert.equal(booking.vehicleName, 'Toyota Prius 2021');
  assert.ok((await call('adam', 'GET', '/notifications')).body.some((n) => n.title === 'New Booking' && n.message.startsWith(booking.id)));
});

test('customers see only their own bookings, staff see all', async () => {
  assert.equal((await call('ann', 'GET', '/bookings')).body.length, 1);
  assert.equal((await call('ben', 'GET', '/bookings')).body.length, 0);
  assert.ok((await call('tina', 'GET', '/bookings')).body.length >= 1);
});

test('the same bay and time cannot be booked twice, even at the same moment', async () => {
  assert.equal((await call('ben', 'POST', '/bookings', order({ carId: cars.ben }))).status, 409);
  const both = await Promise.all(['ann', 'ben'].map((who) => call(who, 'POST', '/bookings', order({ carId: cars[who], time: '03:00 PM', packageId: 'pkg-tires' }))));
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await call('ben', 'POST', '/bookings', order({ carId: cars.ben, bay: 'Galle Express - Bay 03' }))).status, 201);
  const taken = await call('ben', 'GET', `/slots?date=${inDays(5)}&bay=${encodeURIComponent('Kandy Hub - Bay 01')}`);
  assert.deepEqual(taken.body.map((s) => s.taken).sort(), ['03:00 PM', '10:00 AM']);
});

test('bad bookings are refused', async () => {
  assert.equal((await call('ann', 'POST', '/bookings', order({ date: '2020-01-01' }))).status, 400);
  assert.equal((await call('ann', 'POST', '/bookings', order({ date: '2027-02-31' }))).status, 400);
  assert.equal((await call('ann', 'POST', '/bookings', order({ time: '09:15 AM' }))).status, 400);
  assert.equal((await call('ann', 'POST', '/bookings', order({ packageId: 'pkg-none' }))).status, 400);
  assert.equal((await call('ann', 'POST', '/bookings', order({ carId: cars.ben }))).status, 404);
  assert.equal((await call('tina', 'POST', '/bookings', order())).status, 403);
  assert.equal((await fetch(`${base}/bookings`)).status, 401);
});

test('only staff can change a booking, and only the parts of their job', async () => {
  const url = `/bookings/${booking.id}`;
  assert.equal((await call('ann', 'PATCH', url, { status: 'Completed' })).status, 403);
  assert.equal((await call('tina', 'PATCH', url, { technicianId: null })).status, 400);
  assert.equal((await call('tina', 'PATCH', url, { status: 'Cancelled' })).status, 400);
  assert.equal((await call('adam', 'PATCH', url, { total: 1 })).status, 400);
  assert.equal((await call('adam', 'PATCH', url, { technicianId: people.ann.user.id })).status, 400);
  assert.equal((await call('adam', 'PATCH', '/bookings/EE-2026-999999', { status: 'Assigned' })).status, 404);
  assert.equal((await call('adam', 'GET', '/technicians')).body.some((t) => t.name === 'tina'), true);
  assert.equal((await call('ann', 'GET', '/technicians')).status, 403);
});

test('only the admin can add a technician, and nobody can choose their own role', async () => {
  const login = { email: `new-tech-${id}@example.com`, password: 'first-password' };
  const details = { name: 'New Tech', ...login };
  assert.equal((await call(null, 'POST', '/technicians', details)).status, 401);
  assert.equal((await call('ann', 'POST', '/technicians', details)).status, 403);
  assert.equal((await call('tina', 'POST', '/technicians', details)).status, 403);
  assert.equal((await call('adam', 'POST', '/technicians', { ...details, password: 'short' })).status, 400);

  const added = await call('adam', 'POST', '/technicians', { ...details, role: 'admin' });
  assert.equal(added.status, 201);
  assert.equal(added.body.user.role, 'technician');
  assert.equal(added.body.user.password_hash, undefined);
  assert.equal((await call('adam', 'POST', '/technicians', details)).status, 409);
  assert.equal((await call(null, 'POST', '/auth/login', login)).body.user.role, 'technician');
  assert.ok((await call('adam', 'GET', '/technicians')).body.some((t) => t.email === login.email));

  for (const role of ['technician', 'admin']) {
    const signup = await call(null, 'POST', '/auth/register', { name: 'Sneaky', email: `sneaky-${role}-${id}@example.com`, password: 'long-password', role });
    assert.equal(signup.body.user.role, 'customer');
  }
  await pool.query('DELETE FROM users WHERE email = $1', [login.email]); // keeps the staff list the same for later tests
});

test('the admin and the technician see the same status, from Pending to Assigned and back', async () => {
  const change = (who, body) => call(who, 'PATCH', `/bookings/${booking.id}`, body);
  const seenBy = async (who) => {
    const b = (await call(who, 'GET', '/bookings')).body.find((x) => x.id === booking.id);
    return [b.status, b.technician];
  };
  const bothSee = async (expected) => {
    for (const who of ['adam', 'tina', 'ann']) assert.deepEqual(await seenBy(who), expected);
  };

  await bothSee(['Pending', 'Not assigned yet']);
  assert.equal((await change('tina', { status: 'In Progress' })).status, 409);
  for (const status of ['Assigned', 'In Progress', 'QA Review', 'Completed']) {
    assert.equal((await change('adam', { status })).status, 409);
  }
  await bothSee(['Pending', 'Not assigned yet']);

  await change('adam', { technicianId: people.tina.user.id });
  await bothSee(['Assigned', 'tina']);
  await change('adam', { status: 'Pending' });
  await bothSee(['Pending', 'Not assigned yet']);
  await change('adam', { technicianId: people.tina.user.id });
  await change('adam', { technicianId: null });
  await bothSee(['Pending', 'Not assigned yet']);
  await change('adam', { technicianId: people.tina.user.id });
  await bothSee(['Assigned', 'tina']);
});

test('a technician can have many jobs, but not two at the same time', async () => {
  const change = (b, body) => call('adam', 'PATCH', `/bookings/${b.id}`, body);
  const tina = { technicianId: people.tina.user.id };
  const secondCar = (await call('ben', 'POST', '/cars', carDetails('ben2'))).body.id;
  const book = async (time, bay, carId = cars.ben) => (await call('ben', 'POST', '/bookings', order({ carId, date: inDays(6), time, bay }))).body;
  const first = await book('10:00 AM', 'Kandy Hub - Bay 01');
  const sameTime = await book('10:00 AM', 'Colombo Flagship - Bay 01', secondCar);
  const later = await book('11:30 AM', 'Kandy Hub - Bay 01');

  assert.equal((await change(first, tina)).status, 200);
  assert.equal((await change(later, tina)).status, 200); // another time is fine
  const refused = await change(sameTime, tina);
  assert.equal(refused.status, 409);
  assert.match(refused.body.error, new RegExp(`tina already has ${first.id}`));
  const list = (await call('adam', 'GET', '/bookings')).body;
  assert.equal(list.find((b) => b.id === sameTime.id).status, 'Pending');

  await change(first, { status: 'Cancelled' });
  assert.equal((await change(sameTime, tina)).status, 200); // free again after the first is cancelled
  assert.equal((await change(first, { status: 'Assigned' })).status, 409); // and it cannot come back on top
  assert.equal((await change(sameTime, { status: 'In Progress' })).status, 200);
});

test('one car cannot be in two places at the same time', async () => {
  const book = (bay, time) => call('ben', 'POST', '/bookings', order({ carId: cars.ben, date: inDays(8), time, bay }));
  const results = await Promise.all(rules.BAYS.map((bay) => book(bay, '10:00 AM'))); // all at once
  assert.deepEqual(results.map((r) => r.status).sort(), [201, ...Array(rules.BAYS.length - 1).fill(409)]);
  const first = results.find((r) => r.status === 201).body;
  assert.match(results.find((r) => r.status === 409).body.error, new RegExp(`already has ${first.id}`));
  assert.equal((await book('Kandy Hub - Bay 01', '11:30 AM')).status, 201); // another time is fine

  const change = (b, status) => call('adam', 'PATCH', `/bookings/${b.id}`, { status });
  await change(first, 'Cancelled');
  const otherBay = rules.BAYS.find((bay) => bay !== first.bay);
  assert.equal((await book(otherBay, '10:00 AM')).status, 201); // free again after cancelling
  assert.equal((await change(first, 'Pending')).status, 409); // and the old one cannot come back on top
});

test('a job goes from start to release, with its checks', async () => {
  const change = (body) => call('tina', 'PATCH', `/bookings/${booking.id}`, body);
  assert.equal((await change({ status: 'In Progress' })).body.status, 'In Progress');
  assert.equal((await change({ status: 'Completed' })).status, 409);
  assert.equal((await change({ qaChecks: Array(10).fill('Pass') })).status, 409); // not before QA Review
  await change({ status: 'QA Review' });
  assert.match((await change({ status: 'Completed' })).body.error, /6 left/);
  const done = await change({ techTasks: Array(6).fill(true), qaChecks: ['Flag', ...Array(9).fill('Pass')], inspectorNotes: 'ok' });
  assert.equal(done.body.techTasks.every((t) => t.done), true);
  assert.match((await change({ status: 'Completed' })).body.error, /flagged/);
  await change({ qaChecks: ['Pending', ...Array(9).fill('Pass')] });
  assert.match((await change({ status: 'Completed' })).body.error, /1 left/); // checks are not passed by themselves
  assert.match((await call('adam', 'PATCH', `/bookings/${booking.id}`, { status: 'Completed' })).body.error, /1 left/);
  await change({ qaChecks: Array(10).fill('Pass') });
  assert.equal((await change({ status: 'Completed' })).body.status, 'Completed');
});

test('messages go to the right person', async () => {
  const mine = (await call('ann', 'GET', '/notifications')).body;
  assert.ok(mine.some((n) => n.title === 'Booking Confirmed' && n.unread) && mine.some((n) => n.title === 'Service Completed'));
  assert.ok((await call('tina', 'GET', '/notifications')).body.every((n) => n.title === 'New Job Assigned'));
  await call('ann', 'POST', '/notifications/read');
  assert.ok((await call('ann', 'GET', '/notifications')).body.every((n) => !n.unread));
});

test('recommendations use Gemini once, are saved, and stay private', fakeGemini, async () => {
  const url = `/recommendations/${cars.ben}`;
  const first = await call('ben', 'GET', url);
  assert.equal(first.body.source, 'gemini');
  assert.deepEqual((await call('ben', 'GET', url)).body, first.body);
  assert.equal(geminiCalls, 1);
  assert.doesNotMatch(lastQuestion, new RegExp(`ben-${id}|example.com`)); // no plate, no email
  assert.equal((await call('ann', 'GET', url)).status, 404);
  assert.equal((await call('tina', 'GET', url)).status, 403);
});

test('if Gemini fails or the daily limit is reached, the backup rules answer and are not saved', fakeGemini, async () => {
  geminiWorks = false;
  assert.equal((await call('ann', 'GET', `/recommendations/${cars.ann}`)).body.source, 'rules');
  geminiWorks = true;
  await pool.query('UPDATE ai_usage SET calls = 40 WHERE user_id = $1', [people.ann.user.id]);
  const before = geminiCalls;
  assert.equal((await call('ann', 'GET', `/recommendations/${cars.ann}`)).body.source, 'rules');
  assert.equal(geminiCalls, before);
});

test('a car with bookings cannot be deleted', async () => {
  assert.equal((await call('ann', 'DELETE', `/cars/${cars.ann}`)).status, 409);
});

test('the website shows the same prices, bays, times and payment methods', async () => {
  const seed = await import('../../frontend/src/data/seedData.js');
  const { body } = await call(null, 'GET', '/packages');
  assert.deepEqual(body.map((p) => [p.id, p.name, p.price]), seed.SERVICE_PACKAGES.map((p) => [p.id, p.name, p.price]).sort((a, b) => b[2] - a[2]));
  assert.deepEqual(seed.SERVICE_BAYS, rules.BAYS);
  assert.deepEqual(seed.TIME_SLOTS, Object.keys(rules.TIMES));
  assert.deepEqual(seed.PAYMENT_METHODS, rules.PAYMENT_METHODS);
  const site = fs.readFileSync(path.join(__dirname, '../../frontend/src/utils/formatters.js'), 'utf8');
  assert.match(site, /subtotal >= 12000 \? 1500 : 0/);
});
