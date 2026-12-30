// Run "npm run check" to see if the Gemini key works. It asks about one sample car.
const path = require('node:path');
const { recommend } = require('./recommend');

try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch {
  console.log('No ai-service/.env file found. Copy .env.example to .env first.');
}

const car = { name: 'Toyota Prius 2021', fuelType: 'Hybrid', odometer: 42600, drivingHabit: 'Mostly City Driving' };

recommend({ car, history: [] }).then((result) => {
  const works = result.source === 'gemini';
  console.log(works ? 'GEMINI WORKS. Its answer for a sample car:' : 'GEMINI IS NOT WORKING (reason above). Backup rules say:');
  console.log(JSON.stringify(result.recommendations, null, 2));
  process.exitCode = works ? 0 : 1;
});
