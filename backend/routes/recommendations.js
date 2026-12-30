const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { STATUS_LABELS } = require('../lib/bookingRules');
const { readInput, recommend } = require('../../ai-service/recommend');

const router = express.Router();
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const DRIVING = { City: 'Mostly City Driving', Highway: 'Highway Commute', Mixed: 'Mixed Daily' };
const DAILY_LIMIT = 40; // new Gemini questions per customer per day, so one person cannot use up the quota

// AI service recommendations for one of the customer's own cars.
router.get('/:carId', requireAuth, requireRole('customer'), async (req, res) => {
  if (!UUID.test(req.params.carId)) return res.status(400).json({ error: 'Invalid car ID' });
  try {
    const found = await pool.query('SELECT * FROM cars WHERE id = $1 AND user_id = $2', [req.params.carId, req.user.id]);
    const car = found.rows[0];
    if (!car) return res.status(404).json({ error: 'Car not found' });

    const history = await pool.query(
      `SELECT p.code, b.status, to_char(s.slot_start AT TIME ZONE 'Asia/Colombo', 'YYYY-MM-DD') AS date
       FROM bookings b JOIN slots s ON s.id = b.slot_id JOIN service_packages p ON p.id = b.package_id
       WHERE b.car_id = $1 AND p.code IS NOT NULL ORDER BY s.slot_start DESC LIMIT 100`,
      [car.id],
    );
    const input = readInput({
      car: {
        name: `${car.make} ${car.model} ${car.year}`.slice(0, 80),
        fuelType: car.fuel_type,
        odometer: car.odometer_km,
        drivingHabit: DRIVING[car.driving_type] ?? '',
      },
      history: history.rows.map((h) => ({ packageId: h.code, date: h.date, status: STATUS_LABELS[h.status] })),
    });
    if (!input) return res.status(422).json({ error: 'Please add the fuel type and mileage of this car first' });

    // Same car and same history as before: use the saved answer for one day.
    const question = JSON.stringify(input);
    const saved = await pool.query(
      `SELECT result FROM ai_recommendations
       WHERE car_id = $1 AND question = $2 AND created_at > now() - interval '1 day'`,
      [car.id, question],
    );
    if (saved.rows[0]) return res.json(saved.rows[0].result);

    const usage = await pool.query(
      `INSERT INTO ai_usage (user_id, calls) VALUES ($1, 1)
       ON CONFLICT (user_id, day) DO UPDATE SET calls = ai_usage.calls + 1 RETURNING calls`,
      [req.user.id],
    );
    const overLimit = async () => {
      throw new Error('daily limit reached for this customer');
    };
    const result = await recommend(input, usage.rows[0].calls > DAILY_LIMIT ? { ask: overLimit } : {});

    if (result.source === 'gemini') {
      await pool.query(
        `INSERT INTO ai_recommendations (car_id, question, result) VALUES ($1, $2, $3)
         ON CONFLICT (car_id) DO UPDATE SET question = EXCLUDED.question, result = EXCLUDED.result, created_at = now()`,
        [car.id, question, JSON.stringify(result)],
      );
    }
    return res.json(result);
  } catch (error) {
    console.error('Recommendations failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
