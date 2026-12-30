const express = require('express');
const authRouter = require('./routes/auth');
const carsRouter = require('./routes/cars');
const bookingsRouter = require('./routes/bookings');
const recommendationsRouter = require('./routes/recommendations');
const generalRouter = require('./routes/general');
const pool = require('./db');

const app = express();
const api = express.Router();

app.use(express.json());
api.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Health check failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});
api.use('/auth', authRouter);
api.use('/cars', carsRouter);
api.use('/bookings', bookingsRouter);
api.use('/recommendations', recommendationsRouter);
api.use(generalRouter);

app.use('/api', api); // used by the website
app.use(api); // the original addresses, such as /auth/login

app.use((req, res) => {
  return res.status(404).json({ error: 'Not found' });
});

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }

  console.error('Request failed:', error);
  return res.status(500).json({ error: 'Server error' });
});

if (require.main === module) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`ServiceSense API listening on port ${port}`);
  });
}

module.exports = app;
