import { useEffect, useState } from 'react';
import { SERVICE_PACKAGES } from '../data/seedData';
import { api } from './api';

/**
 * Gets recommendations from the backend, which asks Google Gemini.
 * The backend reads the car and its service history from the database.
 * status: 'loading' | 'ready' | 'error'
 * source: 'gemini', or 'rules' if Gemini could not answer for at least one car
 */
export function useRecommendations(vehicles, bookings) {
  const [state, setState] = useState({ key: null, status: 'loading', results: [] });

  // Changes when a car, its mileage or its service history changes, so we ask again.
  const key = JSON.stringify(
    vehicles.map((v) => [
      v.id,
      v.odometer,
      bookings.filter((b) => b.vehicleId === v.id).map((b) => [b.id, b.status]),
    ])
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all(vehicles.map((v) => api(`/recommendations/${v.id}`)))
      .then((results) => !cancelled && setState({ key, status: 'ready', results }))
      .catch(() => !cancelled && setState({ key, status: 'error', results: [] }));
    return () => {
      cancelled = true;
    };
    // `key` covers every change that matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (state.key !== key) return { status: 'loading', source: null, items: [] };

  const items = state.results.flatMap((result, i) =>
    result.recommendations.map((rec) => {
      const vehicle = vehicles[i];
      const pkg = SERVICE_PACKAGES.find((p) => p.id === rec.packageId);
      return {
        ...rec,
        id: `rec-${vehicle.id}-${rec.packageId}`,
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        odometer: vehicle.odometer,
        packageName: pkg.name,
        price: pkg.price,
      };
    })
  );
  let source = null;
  if (state.results.length > 0) {
    source = state.results.every((r) => r.source === 'gemini') ? 'gemini' : 'rules';
  }
  return { status: state.status, source, items };
}
