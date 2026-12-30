import { SERVICE_PACKAGES } from '../data/seedData';

/**
 * Standalone rule-based AI Service Recommendation Engine.
 * Evaluates odometer mileage, driving patterns, powertrain, and service history.
 */
export function getVehicleRecommendations(vehicles = [], bookings = []) {
  const recommendations = [];

  vehicles.forEach((vehicle) => {
    const km = Number(vehicle.odometer) || 0;
    const habit = (vehicle.drivingHabit || '').toLowerCase();
    const fuel = (vehicle.fuelType || '').toLowerCase();
    const history = bookings.filter((b) => b.vehicleId === vehicle.id);

    // Primary recommendation per vehicle
    if (km >= 38000 && habit.includes('city')) {
      const brakePkg = SERVICE_PACKAGES.find((p) => p.id === 'pkg-brakes');
      recommendations.push({
        id: `rec-${vehicle.id}-urgent`,
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        odometer: km,
        packageId: brakePkg.id,
        packageName: brakePkg.name,
        price: brakePkg.price,
        priority: 'Urgent',
        confidence: 96,
        reason: `Based on ${km.toLocaleString()} km and ${vehicle.drivingHabit.toLowerCase()}.`,
        signals: [
          `Odometer (${km.toLocaleString()} km) exceeds 40,000 km brake pad wear window`,
          `Driving pattern (${vehicle.drivingHabit}) increases low-speed braking thermal load`,
          history.length ? `Last service: ${history[0].serviceName} (${history[0].date})` : 'No recent brake check logged',
        ],
      });

      const oilPkg = SERVICE_PACKAGES.find((p) => p.id === 'pkg-oil');
      recommendations.push({
        id: `rec-${vehicle.id}-oil`,
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        odometer: km,
        packageId: oilPkg.id,
        packageName: oilPkg.name,
        price: oilPkg.price,
        priority: 'Recommended',
        confidence: 92,
        reason: `Synthetic viscosity refresh recommended every 5,000–7,500 km for ${vehicle.fuelType} engines.`,
        signals: [
          `${vehicle.fuelType} stop-start cycles accelerate oil dilution`,
          `Current mileage: ${km.toLocaleString()} km`,
        ],
      });
    } else if (fuel.includes('turbo') || habit.includes('highway')) {
      const diagPkg = SERVICE_PACKAGES.find((p) => p.id === 'pkg-diagnostics');
      recommendations.push({
        id: `rec-${vehicle.id}-diag`,
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        odometer: km,
        packageId: diagPkg.id,
        packageName: diagPkg.name,
        price: diagPkg.price,
        priority: 'Recommended',
        confidence: 94,
        reason: `Based on ${km.toLocaleString()} km and ${vehicle.fuelType} ${vehicle.drivingHabit.toLowerCase()}.`,
        signals: [
          `${vehicle.fuelType} boost & ECU telemetry verification advised near 30,000 km`,
          `Driving habit: ${vehicle.drivingHabit}`,
        ],
      });
    } else if (km >= 10000) {
      const fullPkg = SERVICE_PACKAGES.find((p) => p.id === 'pkg-full-service');
      recommendations.push({
        id: `rec-${vehicle.id}-full`,
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        odometer: km,
        packageId: fullPkg.id,
        packageName: fullPkg.name,
        price: fullPkg.price,
        priority: 'Recommended',
        confidence: 93,
        reason: `Based on ${km.toLocaleString()} km milestone and ${vehicle.drivingHabit.toLowerCase()}.`,
        signals: [
          `Scheduled 10,000 km multi-point interval reached`,
          `Powertrain profile: ${vehicle.fuelType}`,
        ],
      });
    } else {
      const oilPkg = SERVICE_PACKAGES.find((p) => p.id === 'pkg-oil');
      recommendations.push({
        id: `rec-${vehicle.id}-routine`,
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        odometer: km,
        packageId: oilPkg.id,
        packageName: oilPkg.name,
        price: oilPkg.price,
        priority: 'Recommended',
        confidence: 90,
        reason: `Routine lubrication care at ${km.toLocaleString()} km.`,
        signals: [`Low-mileage break-in protection for ${vehicle.name}`],
      });
    }
  });

  return recommendations;
}

export function analyzeSingleVehicle(vehicle, bookings = []) {
  if (!vehicle) return null;
  const list = getVehicleRecommendations([vehicle], bookings);
  return list[0] || null;
}
