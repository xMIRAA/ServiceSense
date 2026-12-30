import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { useApp } from '../context/AppContext';

const EMPTY_FORM = {
  make: '',
  model: '',
  year: '',
  plate: '',
  fuelType: 'Hybrid',
  odometer: '',
  drivingType: 'City',
};

export function AddVehicleModal({ open, onClose }) {
  const { addVehicle } = useApp();
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const saved = await addVehicle(form);
    setSaving(false);
    if (!saved) return;
    setForm(EMPTY_FORM);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Vehicle to My Garage"
      subtitle="Register a car to receive tailored AI service recommendations"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block text-xs font-semibold text-ink">
            Make
            <input
              required
              value={form.make}
              onChange={(e) => setForm({ ...form, make: e.target.value })}
              maxLength={30}
              placeholder="Suzuki"
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
            />
          </label>
          <label className="block text-xs font-semibold text-ink">
            Model
            <input
              required
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              maxLength={30}
              placeholder="Wagon R"
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
            />
          </label>
          <label className="block text-xs font-semibold text-ink">
            Year
            <input
              required
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
              type="number"
              min="1980"
              max={new Date().getFullYear() + 1}
              placeholder="2021"
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">License Plate</label>
            <input
              type="text"
              required
              value={form.plate}
              onChange={(e) => setForm({ ...form, plate: e.target.value })}
              placeholder="e.g., CBI-2045"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Fuel / Powertrain
            </label>
            <select
              value={form.fuelType}
              onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
            >
              <option>Hybrid</option>
              <option>Petrol</option>
              <option>Turbo Petrol</option>
              <option>Diesel</option>
              <option>Electric</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Current Odometer (km)
            </label>
            <input
              type="number"
              min="0"
              step="1"
            max="2000000"
              required
              value={form.odometer}
              onChange={(e) => setForm({ ...form, odometer: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Driving Pattern</label>
            <select
              value={form.drivingType}
              onChange={(e) => setForm({ ...form, drivingType: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
            >
              <option value="City">Mostly City Driving</option>
              <option value="Highway">Highway Commute</option>
              <option value="Mixed">Mixed Daily</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-neutral-200 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-brand"
          >
            Save Vehicle
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function UpdateOdometerModal({ vehicle, onClose }) {
  const { updateVehicleOdometer } = useApp();
  const [km, setKm] = useState(vehicle?.odometer ?? 0);

  useEffect(() => {
    if (vehicle) setKm(vehicle.odometer);
  }, [vehicle]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (await updateVehicleOdometer(vehicle, km)) onClose();
  };

  return (
    <Modal
      open={Boolean(vehicle)}
      onClose={onClose}
      title="Update Vehicle Mileage"
      subtitle={vehicle ? `${vehicle.name} (${vehicle.plate})` : ''}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-ink-muted leading-relaxed">
          Updating the odometer reading automatically refreshes AI Service Recommendations for this
          vehicle.
        </p>
        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            New Odometer Reading (km)
          </label>
          <input
            type="number"
            min="0"
            step="1"
            max="2000000"
            required
            value={km}
            onChange={(e) => setKm(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
          />
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-neutral-200 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-brand"
          >
            Update &amp; Re-Analyze
          </button>
        </div>
      </form>
    </Modal>
  );
}
