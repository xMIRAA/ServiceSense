// Fixed lists and rules for bookings.
// The website shows the same bays, times, service lengths and payment methods (frontend/src/data/seedData.js). A test checks this.

const BAYS = [
  'Colombo Flagship - Bay 01',
  'Colombo Flagship - Bay 02',
  'Kandy Hub - Bay 01',
  'Galle Express - Bay 03',
];

// What the customer sees -> 24-hour time in Sri Lanka
const TIMES = {
  '08:30 AM': '08:30',
  '10:00 AM': '10:00',
  '11:30 AM': '11:30',
  '01:30 PM': '13:30',
  '03:00 PM': '15:00',
  '04:30 PM': '16:30',
  '06:00 PM': '18:00',
  '07:30 PM': '19:30',
};

// How long each service takes, in minutes
const DURATIONS = {
  'pkg-full-service': 210,
  'pkg-diagnostics': 90,
  'pkg-brakes': 90,
  'pkg-oil': 60,
  'pkg-tires': 45,
  'pkg-ac': 150,
};

const PAYMENT_METHODS = ['Visa •••• 4242', 'Mastercard •••• 8819', 'LankaQR / Pay at Bay'];

// Database value -> what the website shows
const STATUS_LABELS = {
  PENDING: 'Pending',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  QA_REVIEW: 'QA Review',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

const TECH_TASKS = [
  'Engine Oil & Filter',
  'Brake Pads & Fluid',
  'Battery Health',
  'Coolant Level',
  'Tire Pressure & Tread',
  'Air / Cabin Filter',
];

const QA_CHECKS = [
  'Engine Oil Level & Leak Check',
  'Brake Pad Thickness & Pedal Feel',
  'Battery Voltage & Charging System',
  'Coolant Hoses & Radiator Pressure',
  'Tire Tread Depth & Wheel Torque',
  'OBD-II Zero Active Fault Codes',
  'Exterior Lights, Signals & Wipers',
  'A/C Cooling Output & Cabin Air',
  'Road Test & Suspension Noise Check',
  'Interior Cleanliness & Protective Cover Removal',
];
const QA_STATUSES = ['Pass', 'Pending', 'Flag'];

function calculatePricing(subtotal) {
  const discount = subtotal >= 12000 ? 1500 : 0;
  const net = subtotal - discount;
  const vat = Math.round(net * 0.08);
  return { subtotal, discount, vat, total: net + vat };
}

/** Turns a date and time into a moment in Sri Lanka time. Returns null if they are not valid. */
function toSlotStart(date, time) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Object.hasOwn(TIMES, time)) return null;
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return null;
  return new Date(`${date}T${TIMES[time]}:00+05:30`);
}

module.exports = {
  BAYS, TIMES, DURATIONS, PAYMENT_METHODS, STATUS_LABELS, TECH_TASKS, QA_CHECKS, QA_STATUSES, calculatePricing, toSlotStart,
};
