const express = require('express');
const authRouter = require('./routes/auth');
const carsRouter = require('./routes/cars');
const pool = require('./db');

const app = express();

app.use(express.json());
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Health check failed:', error);
    return res.status(500).json({ error: 'Server error' });
  }
});
app.use('/auth', authRouter);
app.use('/cars', carsRouter);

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
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`ServiceSense API listening on port ${port}`);
  });
}

module.exports = app;
