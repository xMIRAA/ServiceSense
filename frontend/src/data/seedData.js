// Fixed lists shown on the website. The backend has the same ones (backend/lib/bookingRules.js).
export const SERVICE_PACKAGES = [
  {
    id: 'pkg-full-service',
    name: 'Full Service & Tune-Up',
    description: 'Complete 45-point inspection, oil, filters, fluids & engine tune.',
    price: 24500,
    duration: '3.5 hrs',
    minutes: 210,
  },
  {
    id: 'pkg-diagnostics',
    name: 'Engine Diagnostics',
    description: 'OBD-II live telemetry scan, cylinder compression & ECU health report.',
    price: 8500,
    duration: '1.5 hrs',
    minutes: 90,
  },
  {
    id: 'pkg-brakes',
    name: 'Brake Inspection',
    description: 'Pad thickness measurement, rotor check, brake fluid flush & caliper test.',
    price: 12500,
    duration: '1.5 hrs',
    minutes: 90,
  },
  {
    id: 'pkg-oil',
    name: 'Oil & Filter Change',
    description: 'Premium 5W-30 full synthetic oil, OEM filter & safety walk-around.',
    price: 11800,
    duration: '1 hr',
    minutes: 60,
  },
  {
    id: 'pkg-tires',
    name: 'Tire Rotation',
    description: '4-wheel cross rotation, tread depth inspection & precision wheel balancing.',
    price: 3800,
    duration: '45 mins',
    minutes: 45,
  },
  {
    id: 'pkg-ac',
    name: 'A/C & Electrical Service',
    description: 'Refrigerant recharge, cabin filter, alternator & battery load test.',
    price: 14200,
    duration: '2.5 hrs',
    minutes: 150,
  },
];

export const SERVICE_BAYS = [
  'Colombo Flagship - Bay 01',
  'Colombo Flagship - Bay 02',
  'Kandy Hub - Bay 01',
  'Galle Express - Bay 03',
];

export const TIME_SLOTS = [
  '08:30 AM',
  '10:00 AM',
  '11:30 AM',
  '01:30 PM',
  '03:00 PM',
  '04:30 PM',
  '06:00 PM',
  '07:30 PM',
];

export const PAYMENT_METHODS = [
  'Visa •••• 4242',
  'Mastercard •••• 8819',
  'LankaQR / Pay at Bay',
];

export const BOOKING_STATUSES = [
  'Pending',
  'Assigned',
  'In Progress',
  'QA Review',
  'Completed',
  'Cancelled',
];
