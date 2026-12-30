// The service packages Gemini may choose from.
// `usual` is our own general estimate of how often it is due, not a manufacturer schedule.
// Keep the ids the same as SERVICE_PACKAGES in frontend/src/data/seedData.js (a test checks this).
const PACKAGES = [
  { id: 'pkg-full-service', name: 'Full Service & Tune-Up', about: '45-point inspection, oil, filters, fluids and engine tune', usual: 'every 12 months or 15,000 km', engineOnly: true },
  { id: 'pkg-diagnostics', name: 'Engine Diagnostics', about: 'OBD-II scan, cylinder compression and ECU health report', usual: 'only for very high mileage (over 200,000 km) with no recent full service', engineOnly: true },
  { id: 'pkg-brakes', name: 'Brake Inspection', about: 'pad thickness, rotor check, brake fluid flush and caliper test', usual: 'every 12 months or 20,000 km, sooner with city driving' },
  { id: 'pkg-oil', name: 'Oil & Filter Change', about: 'full synthetic oil and filter', usual: 'every 6 months or 8,000 km', engineOnly: true },
  { id: 'pkg-tires', name: 'Tire Rotation', about: 'rotation, tread depth check and wheel balancing', usual: 'every 6 to 12 months or 10,000 km' },
  { id: 'pkg-ac', name: 'A/C & Electrical Service', about: 'refrigerant, cabin filter, alternator and battery test', usual: 'every 24 months or 40,000 km' },
];

module.exports = { PACKAGES };
