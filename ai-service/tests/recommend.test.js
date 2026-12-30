const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PACKAGES } = require('../packages');
const { readInput, allowedPackages, buildRequest, recommend } = require('../recommend');
const { askGemini } = require('../gemini');

const now = new Date('2026-12-30T00:00:00Z');
const prius = { name: 'Toyota Prius 2021', fuelType: 'Hybrid', odometer: 42600, drivingHabit: 'Mostly City Driving' };
const ids = (list) => list.map((p) => p.id ?? p.packageId);
const brakes = { packageId: 'pkg-brakes', priority: 'Recommended', reason: 'City driving wears brakes.', signals: ['42,600 km'] };
const reply = (recommendations) => async () => ({ recommendations });

test('package ids match the website', () => {
  const seed = fs.readFileSync(path.join(__dirname, '../../frontend/src/data/seedData.js'), 'utf8');
  const list = seed.slice(seed.indexOf('SERVICE_PACKAGES'), seed.indexOf('SERVICE_BAYS'));
  assert.deepEqual([...list.matchAll(/id: '(pkg-[^']+)'/g)].map((m) => m[1]).sort(), ids(PACKAGES).sort());
});

test('electric cars are never offered engine or oil work', () => {
  assert.deepEqual(ids(allowedPackages({ ...prius, fuelType: 'Electric' }, [], now)), ['pkg-brakes', 'pkg-tires', 'pkg-ac']);
});

test('recent or already booked services are not offered again, old and cancelled ones are', () => {
  const h = (packageId, date, status) => ({ packageId, date, status });
  const left = ids(allowedPackages(prius, [
    h('pkg-brakes', '2026-12-29', 'Completed'),
    h('pkg-tires', '2027-01-01', 'Assigned'),
    h('pkg-ac', '2026-01-01', 'Completed'),
    h('pkg-diagnostics', '2026-12-29', 'Cancelled'),
  ], now));
  assert.deepEqual(left, ['pkg-full-service', 'pkg-diagnostics', 'pkg-oil', 'pkg-ac']);
});

test('a recent full service also covers oil', () => {
  assert.ok(!ids(allowedPackages(prius, [{ packageId: 'pkg-full-service', date: '2026-12-20', status: 'Completed' }], now)).includes('pkg-oil'));
});

test('bad input is rejected', () => {
  for (const car of [null, {}, { ...prius, odometer: -1 }, { ...prius, odometer: '42600' }, { ...prius, fuelType: 'Water' }, { ...prius, name: ' ' }]) {
    assert.equal(readInput({ car }), null);
  }
  assert.equal(readInput({ car: prius, history: [{ packageId: 'pkg-x', date: '2026-01-01', status: 'Completed' }] }), null);
});

test('customer name, email and plate are never sent to Gemini', () => {
  const clean = readInput({ car: { ...prius, plate: 'CAB-4821', customerEmail: 'a@b.c' }, history: [] });
  assert.doesNotMatch(JSON.stringify(buildRequest(clean.car, clean.history, PACKAGES)), /CAB-4821|a@b\.c/);
});

test('Gemini is told the date, how long ago services were done, and when they are due', () => {
  const sent = JSON.parse(buildRequest(prius, [{ packageId: 'pkg-oil', date: '2025-12-30', status: 'Completed' }], PACKAGES, now).input);
  assert.equal(sent.today, '2026-12-30');
  assert.equal(sent.serviceHistory[0].daysAgo, 365);
  assert.ok(sent.availablePackages.every((p) => p.usual));
  const last = Object.fromEntries(sent.availablePackages.map((p) => [p.id, p.lastDone]));
  assert.equal(last['pkg-oil'], '365 days ago');
  assert.equal(last['pkg-brakes'], 'no record');
});

test('a good Gemini answer is used', async () => {
  const result = await recommend({ car: prius, history: [] }, { ask: reply([brakes]), now });
  assert.deepEqual(result, { source: 'gemini', recommendations: [brakes] });
});

test('Gemini may say nothing is needed', async () => {
  assert.deepEqual(await recommend({ car: prius, history: [] }, { ask: reply([]), now }), { source: 'gemini', recommendations: [] });
});

test('unknown, blocked and repeated packages from Gemini are removed', async () => {
  const ask = reply([{ ...brakes, packageId: 'pkg-oil' }, { ...brakes, packageId: 'pkg-made-up' }, brakes, brakes]);
  const result = await recommend({ car: { ...prius, fuelType: 'Electric' }, history: [] }, { ask, now });
  assert.deepEqual(ids(result.recommendations), ['pkg-brakes']);
});

test('full service and oil are never suggested together', async () => {
  const highway = { ...prius, drivingHabit: 'Highway Commute' };
  const both = reply([{ ...brakes, packageId: 'pkg-oil' }, { ...brakes, packageId: 'pkg-full-service' }]);
  const fromGemini = await recommend({ car: highway, history: [] }, { ask: both, now });
  assert.deepEqual(ids(fromGemini.recommendations), ['pkg-full-service']);
  const fromRules = await recommend({ car: highway, history: [] }, { ask: async () => { throw new Error('off'); }, now });
  assert.deepEqual(ids(fromRules.recommendations), ['pkg-full-service', 'pkg-tires']);
});

test('if Gemini fails, backup rules are used and labelled', async () => {
  for (const ask of [async () => { throw new Error('quota'); }, async () => ({ wrong: true })]) {
    const result = await recommend({ car: prius, history: [] }, { ask, now });
    assert.equal(result.source, 'rules');
    assert.deepEqual(ids(result.recommendations), ['pkg-brakes', 'pkg-full-service']);
  }
});

test('the Gemini request and reply use the documented format', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  let sent;
  const fetchFn = async (url, options) => {
    sent = { url, headers: options.headers, body: JSON.parse(options.body) };
    return Response.json({ status: 'completed', steps: [
      { type: 'thought' },
      { type: 'model_output', content: [{ type: 'text', text: '{"recommendations":' }, { type: 'text', text: '[]}' }] },
    ] });
  };
  assert.deepEqual(await askGemini({ system: 's', input: 'i', schema: {} }, { fetchFn }), { recommendations: [] });
  assert.equal(sent.headers['x-goog-api-key'], 'test-key');
  assert.ok(!sent.url.includes('test-key'));
  assert.equal(sent.body.response_format.mime_type, 'application/json');
  assert.equal(sent.body.store, false);
  const error = { error: { message: 'bad key' } };
  for (const body of [error, [error]]) {
    await assert.rejects(askGemini({}, { fetchFn: async () => Response.json(body, { status: 400 }) }), /400: bad key/);
  }

  let tries = 0;
  const busyOnce = async (...args) => {
    tries += 1;
    return tries === 1 ? Response.json([{ error: { message: 'busy' } }], { status: 503 }) : fetchFn(...args);
  };
  assert.deepEqual(await askGemini({}, { fetchFn: busyOnce, retryWaitMs: 0 }), { recommendations: [] });
  assert.equal(tries, 2);
  delete process.env.GEMINI_API_KEY;
});
