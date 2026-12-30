const pool = require('../db');

const baseUrl = 'http://localhost:5000';
const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
const emailA = `smoke-${runId}-a@test.com`;
const emailB = `smoke-${runId}-b@test.com`;
const passwordA = 'SmokeTestPasswordA1';
const passwordB = 'SmokeTestPasswordB1';
const plateNumber = `SMOKE-${runId}`;
const createdEmails = [emailA, emailB];

let tokenA;
let tokenB;
let userA;
let userB;
let car;
let updatedOdometer;
let passed = 0;
const failures = [];

function safeBody(body) {
  if (Array.isArray(body)) {
    return body.map(safeBody);
  }
  if (body && typeof body === 'object') {
    return Object.fromEntries(
      Object.entries(body)
        .filter(([key]) => !['token', 'password', 'password_hash'].includes(key))
        .map(([key, value]) => [key, safeBody(value)]),
    );
  }
  return body;
}

function responseDescription(response) {
  return `HTTP ${response.status}; body: ${JSON.stringify(safeBody(response.body))}`;
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['content-type'] = 'application/json';
  }
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    throw new Error(`Request failed: ${error.message}`);
  }

  const text = await response.text();
  let parsedBody = text;
  if (text) {
    try {
      parsedBody = JSON.parse(text);
    } catch {
      parsedBody = text;
    }
  }

  return { status: response.status, body: parsedBody };
}

function expectStatus(response, expectedStatus) {
  if (response.status !== expectedStatus) {
    throw new Error(`Expected HTTP ${expectedStatus}; ${responseDescription(response)}`);
  }
}

function expect(condition, message, response) {
  if (!condition) {
    const details = response ? `; ${responseDescription(response)}` : '';
    throw new Error(`${message}${details}`);
  }
}

async function check(name, test) {
  try {
    await test();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, message: error.message });
    console.log(`FAIL ${name}: ${error.message}`);
  }
}

function carBody(overrides = {}) {
  return {
    make: 'Honda',
    model: 'Civic',
    year: 2020,
    plate_number: plateNumber,
    fuel_type: 'Petrol',
    odometer_km: 12000,
    avg_km_per_week: 250,
    driving_type: 'Mixed',
    last_service_date: '2025-01-15',
    ...overrides,
  };
}

async function runChecks() {
  console.log('AUTH');

  await check('register valid customer', async () => {
    const response = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Smoke A', email: emailA, password: passwordA },
    });
    expectStatus(response, 201);
    const body = response.body?.user;
    expect(
      body &&
        typeof body.id === 'string' &&
        body.name === 'Smoke A' &&
        body.email === emailA &&
        body.role === 'customer' &&
        !Object.hasOwn(body, 'password_hash'),
      'Registration user response did not match expectations',
      response,
    );
    userA = body;
  });

  await check('duplicate email returns 409', async () => {
    const response = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Smoke A', email: emailA, password: passwordA },
    });
    expectStatus(response, 409);
  });

  await check('short password returns 400', async () => {
    const response = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Short Password', email: `short-${runId}@test.com`, password: 'short' },
    });
    expectStatus(response, 400);
  });

  await check('invalid email returns 400', async () => {
    const response = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Invalid Email', email: 'not-an-email', password: passwordA },
    });
    expectStatus(response, 400);
  });

  await check('registration ignores requested admin role', async () => {
    const response = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Smoke B', email: emailB, password: passwordB, role: 'admin' },
    });
    expectStatus(response, 201);
    const body = response.body?.user;
    expect(
      body &&
        typeof body.id === 'string' &&
        body.email === emailB &&
        body.role === 'customer' &&
        !Object.hasOwn(body, 'password_hash'),
      'Registration did not return a customer user',
      response,
    );
    userB = body;
  });

  await check('login user B as customer for ownership checks', async () => {
    const response = await request('/auth/login', {
      method: 'POST',
      body: { email: emailB, password: passwordB },
    });
    expectStatus(response, 200);
    expect(
      response.body?.user?.role === 'customer' &&
        typeof response.body?.token === 'string',
      'User B login did not return a customer token',
      response,
    );
    tokenB = response.body.token;
  });

  await check('login with correct credentials returns token and safe user', async () => {
    const response = await request('/auth/login', {
      method: 'POST',
      body: { email: emailA, password: passwordA },
    });
    expectStatus(response, 200);
    expect(
      typeof response.body?.token === 'string' &&
        response.body.token.length > 0 &&
        response.body.user?.id === userA?.id &&
        !Object.hasOwn(response.body.user ?? {}, 'password_hash'),
      'Login response did not include a token and safe user',
      response,
    );
    tokenA = response.body.token;
  });

  await check('wrong password and unknown email return identical 401 errors', async () => {
    const wrongPassword = await request('/auth/login', {
      method: 'POST',
      body: { email: emailA, password: 'WrongSmokePassword1' },
    });
    const unknownEmail = await request('/auth/login', {
      method: 'POST',
      body: { email: `unknown-${runId}@test.com`, password: passwordA },
    });
    expectStatus(wrongPassword, 401);
    expectStatus(unknownEmail, 401);
    expect(
      wrongPassword.body?.error === unknownEmail.body?.error,
      '401 error messages differed',
      unknownEmail,
    );
  });

  await check('GET /auth/me with token returns current user', async () => {
    const response = await request('/auth/me', { token: tokenA });
    expectStatus(response, 200);
    expect(
      response.body?.id === userA?.id &&
        response.body?.email === emailA &&
        response.body?.role === 'customer',
      'Current user did not match the logged-in user',
      response,
    );
  });

  await check('GET /auth/me without token returns 401', async () => {
    const response = await request('/auth/me');
    expectStatus(response, 401);
  });

  await check('GET /auth/me with garbage token returns 401', async () => {
    const response = await request('/auth/me', { token: 'not-a-valid-token' });
    expectStatus(response, 401);
  });

  console.log('CARS (user A)');

  await check('create car and ignore body user_id', async () => {
    const response = await request('/cars', {
      method: 'POST',
      token: tokenA,
      body: carBody({ user_id: userB?.id }),
    });
    expectStatus(response, 201);
    expect(
      response.body?.user_id === userA?.id,
      'Car does not belong to user A',
      response,
    );
    car = response.body;
  });

  await check('duplicate plate number returns 409', async () => {
    const response = await request('/cars', {
      method: 'POST',
      token: tokenA,
      body: carBody(),
    });
    expectStatus(response, 409);
  });

  await check('negative odometer returns 400', async () => {
    const response = await request('/cars', {
      method: 'POST',
      token: tokenA,
      body: carBody({ plate_number: `${plateNumber}-ODO`, odometer_km: -5 }),
    });
    expectStatus(response, 400);
  });

  await check('year 1850 returns 400', async () => {
    const response = await request('/cars', {
      method: 'POST',
      token: tokenA,
      body: carBody({ plate_number: `${plateNumber}-YEAR`, year: 1850 }),
    });
    expectStatus(response, 400);
  });

  await check('invalid driving_type returns 400', async () => {
    const response = await request('/cars', {
      method: 'POST',
      token: tokenA,
      body: carBody({ plate_number: `${plateNumber}-DRIVE`, driving_type: 'Invalid' }),
    });
    expectStatus(response, 400);
  });

  await check('future last_service_date returns 400', async () => {
    const futureDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const response = await request('/cars', {
      method: 'POST',
      token: tokenA,
      body: carBody({ plate_number: `${plateNumber}-DATE`, last_service_date: futureDate }),
    });
    expectStatus(response, 400);
  });

  await check('missing make returns 400', async () => {
    const missingMake = carBody({ plate_number: `${plateNumber}-MAKE` });
    delete missingMake.make;
    const response = await request('/cars', {
      method: 'POST',
      token: tokenA,
      body: missingMake,
    });
    expectStatus(response, 400);
  });

  await check('GET /cars returns only user A cars', async () => {
    const response = await request('/cars', { token: tokenA });
    expectStatus(response, 200);
    expect(
      Array.isArray(response.body) &&
        response.body.some((item) => item.id === car?.id) &&
        response.body.every((item) => item.user_id === userA?.id),
      'Car list contains unexpected or missing cars',
      response,
    );
  });

  await check('GET /cars/:id returns user A car', async () => {
    const response = await request(`/cars/${car?.id}`, { token: tokenA });
    expectStatus(response, 200);
    expect(response.body?.id === car?.id, 'Returned a different car', response);
  });

  await check('invalid car UUID returns 400', async () => {
    const response = await request('/cars/not-a-uuid', { token: tokenA });
    expectStatus(response, 400);
  });

  await check('PUT /cars/:id updates odometer', async () => {
    updatedOdometer = carBody().odometer_km + 321;
    const response = await request(`/cars/${car?.id}`, {
      method: 'PUT',
      token: tokenA,
      body: carBody({ odometer_km: updatedOdometer }),
    });
    expectStatus(response, 200);
    expect(
      response.body?.odometer_km === updatedOdometer,
      'Odometer was not updated',
      response,
    );
  });

  await check('GET /cars without token returns 401', async () => {
    const response = await request('/cars');
    expectStatus(response, 401);
  });

  console.log('OWNERSHIP (user B on user A car)');

  await check('user B GET user A car returns 404', async () => {
    const response = await request(`/cars/${car?.id}`, { token: tokenB });
    expectStatus(response, 404);
  });

  await check('user B PUT user A car returns 404', async () => {
    const response = await request(`/cars/${car?.id}`, {
      method: 'PUT',
      token: tokenB,
      body: carBody({ plate_number: `${plateNumber}-OTHER` }),
    });
    expectStatus(response, 404);
  });

  await check('user B DELETE user A car returns 404', async () => {
    const response = await request(`/cars/${car?.id}`, {
      method: 'DELETE',
      token: tokenB,
    });
    expectStatus(response, 404);
  });

  await check('user A car remains unchanged after user B attempts', async () => {
    const response = await request(`/cars/${car?.id}`, { token: tokenA });
    expectStatus(response, 200);
    expect(
      response.body?.id === car?.id &&
        response.body?.user_id === userA?.id &&
        response.body?.odometer_km === updatedOdometer,
      'User A car changed after user B requests',
      response,
    );
  });

  console.log('ROLE');

  await check('promote user B to admin and log in again', async () => {
    if (!userB?.id) {
      throw new Error('User B registration did not provide an ID');
    }
    await pool.query('UPDATE users SET role = $1 WHERE id = $2', ['admin', userB.id]);
    const response = await request('/auth/login', {
      method: 'POST',
      body: { email: emailB, password: passwordB },
    });
    expectStatus(response, 200);
    expect(typeof response.body?.token === 'string', 'Admin login did not return a token', response);
    tokenB = response.body.token;
  });

  await check('admin user GET /cars returns 403', async () => {
    const response = await request('/cars', { token: tokenB });
    expectStatus(response, 403);
  });

  console.log('CLEANUP');

  await check('user A DELETE car returns 204', async () => {
    const response = await request(`/cars/${car?.id}`, {
      method: 'DELETE',
      token: tokenA,
    });
    expectStatus(response, 204);
  });

  await check('deleted car GET returns 404', async () => {
    const response = await request(`/cars/${car?.id}`, { token: tokenA });
    expectStatus(response, 404);
  });
}

async function main() {
  try {
    await runChecks();
  } catch (error) {
    failures.push({ name: 'Smoke test runner', message: error.message });
    console.log(`FAIL Smoke test runner: ${error.message}`);
  }

  try {
    await pool.query(
      'DELETE FROM users WHERE email = ANY($1::text[])',
      [createdEmails],
    );
    passed += 1;
    console.log('PASS cleanup created users');
  } catch (error) {
    failures.push({ name: 'cleanup created users', message: error.message });
    console.log(`FAIL cleanup created users: ${error.message}`);
  }

  try {
    await pool.end();
  } catch (error) {
    failures.push({ name: 'close database pool', message: error.message });
    console.log(`FAIL close database pool: ${error.message}`);
  }

  console.log(`\nSummary: ${passed} passed, ${failures.length} failed`);
  for (const failure of failures) {
    console.log(`- ${failure.name}: ${failure.message}`);
  }
  process.exitCode = failures.length > 0 ? 1 : 0;
}

main();
