const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const carFields = [
  'make',
  'model',
  'year',
  'plate_number',
  'fuel_type',
  'odometer_km',
  'avg_km_per_week',
  'driving_type',
  'last_service_date',
];
const drivingTypes = ['City', 'Highway', 'Mixed'];

function isValidUuid(id) {
  return typeof id === 'string' &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);
}

function validateCar(body) {
  const car = {};
  for (const field of carFields) {
    car[field] = body[field] === undefined ? null : body[field];
  }

  if (
    typeof car.make !== 'string' ||
    !car.make.trim() ||
    typeof car.model !== 'string' ||
    !car.model.trim() ||
    !Number.isInteger(car.year) ||
    car.year < 1980 ||
    car.year > new Date().getFullYear() + 1 ||
    typeof car.plate_number !== 'string' ||
    !car.plate_number.trim() ||
    !Number.isInteger(car.odometer_km) ||
    car.odometer_km < 0
  ) {
    return null;
  }

  if (
    car.fuel_type !== null &&
    typeof car.fuel_type !== 'string'
  ) {
    return null;
  }

  if (
    car.avg_km_per_week !== null &&
    (!Number.isInteger(car.avg_km_per_week) || car.avg_km_per_week < 0)
  ) {
    return null;
  }

  if (
    car.driving_type !== null &&
    !drivingTypes.includes(car.driving_type)
  ) {
    return null;
  }

  if (car.last_service_date !== null) {
    if (
      typeof car.last_service_date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(car.last_service_date)
    ) {
      return null;
    }

    const date = new Date(`${car.last_service_date}T00:00:00.000Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== car.last_service_date ||
      car.last_service_date > new Date().toISOString().slice(0, 10)
    ) {
      return null;
    }
  }

  car.make = car.make.trim();
  car.model = car.model.trim();
  car.plate_number = car.plate_number.trim();
  return car;
}

function sendDatabaseError(res, error, message) {
  if (error.code === '23505') {
    return res.status(409).json({ error: 'Plate number is already registered' });
  }

  console.error(message, error);
  return res.status(500).json({ error: 'Server error' });
}

router.use(requireAuth, requireRole('customer'));

router.post('/', async (req, res) => {
  const car = validateCar(req.body ?? {});
  if (!car) {
    return res.status(400).json({ error: 'Invalid car details' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO cars (
         user_id, make, model, year, plate_number, fuel_type,
         odometer_km, avg_km_per_week, driving_type, last_service_date
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        req.user.id,
        car.make,
        car.model,
        car.year,
        car.plate_number,
        car.fuel_type,
        car.odometer_km,
        car.avg_km_per_week,
        car.driving_type,
        car.last_service_date,
      ],
    );

    return res.status(201).json(result.rows[0]);
  } catch (error) {
    return sendDatabaseError(res, error, 'Creating car failed:');
  }
});

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
       FROM cars
       WHERE user_id = $1
       ORDER BY created_at DESC, id DESC`,
      [req.user.id],
    );

    return res.json(result.rows);
  } catch (error) {
    console.error('Fetching cars failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:id', async (req, res) => {
  if (!isValidUuid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid car ID' });
  }

  try {
    const result = await pool.query(
      `SELECT *
       FROM cars
       WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Car not found' });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error('Fetching car failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

router.put('/:id', async (req, res) => {
  if (!isValidUuid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid car ID' });
  }

  const car = validateCar(req.body ?? {});
  if (!car) {
    return res.status(400).json({ error: 'Invalid car details' });
  }

  try {
    const result = await pool.query(
      `UPDATE cars
       SET make = $1,
           model = $2,
           year = $3,
           plate_number = $4,
           fuel_type = $5,
           odometer_km = $6,
           avg_km_per_week = $7,
           driving_type = $8,
           last_service_date = $9
       WHERE id = $10 AND user_id = $11
       RETURNING *`,
      [
        car.make,
        car.model,
        car.year,
        car.plate_number,
        car.fuel_type,
        car.odometer_km,
        car.avg_km_per_week,
        car.driving_type,
        car.last_service_date,
        req.params.id,
        req.user.id,
      ],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Car not found' });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    return sendDatabaseError(res, error, 'Updating car failed:');
  }
});

router.delete('/:id', async (req, res) => {
  if (!isValidUuid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid car ID' });
  }

  try {
    const result = await pool.query(
      `DELETE FROM cars
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [req.params.id, req.user.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Car not found' });
    }

    return res.status(204).end();
  } catch (error) {
    if (error.code === '23503') {
      return res.status(409).json({ error: 'This car has bookings, so it cannot be deleted' });
    }
    console.error('Deleting car failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
