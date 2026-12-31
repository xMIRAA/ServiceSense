import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import {
  SERVICE_BAYS,
  SERVICE_PACKAGES,
  TIME_SLOTS,
  PAYMENT_METHODS,
} from '../data/seedData';
import { calculatePricing, formatLKR, getToday, toMinutes } from '../utils/formatters';
import { api } from '../utils/api';
import { useRecommendations } from '../utils/aiEngine';

export default function BookServicePage() {
  const { data, navigate } = useApp();
  if (data.vehicles.length > 0) return <BookingForm />;
  return (
    <AppShell title="Book a Vehicle Service">
      <EmptyState
        title="Add your car first"
        message="You need a car in My Garage before you can book a service."
        actionLabel="Go to My Garage"
        onAction={() => navigate('customer-dashboard')}
      />
    </AppShell>
  );
}

function BookingForm() {
  const { data, updateDraft, createBooking } = useApp();
  const draft = data.bookingDraft;

  const selectedVehicle =
    data.vehicles.find((v) => v.id === draft.vehicleId) || data.vehicles[0];
  const selectedPkg =
    SERVICE_PACKAGES.find((p) => p.id === draft.packageId) || SERVICE_PACKAGES[0];
  const pricing = calculatePricing(selectedPkg.price, true);

  const vehicleList = useMemo(() => [selectedVehicle], [selectedVehicle]);
  const ai = useRecommendations(vehicleList, data.bookings);
  const aiRec = ai.items[0] || null;
  const isGemini = ai.source === 'gemini';

  // Times when the branch is full for this service. They are checked again when the booking is saved.
  const [occupiedSlots, setOccupiedSlots] = useState([]);
  const [booking, setBooking] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setOccupiedSlots([]);
    if (!draft.date) return undefined;
    api(`/slots?date=${draft.date}&bay=${encodeURIComponent(draft.bay)}&packageId=${selectedPkg.id}`)
      .then((rows) => !cancelled && setOccupiedSlots(rows.map((row) => row.taken)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [draft.date, draft.bay, selectedPkg.id, data.bookings]);

  // A car cannot be in two places at once, so times that overlap with its own bookings are closed at every branch.
  const carBookings = data.bookings.filter(
    (b) => b.vehicleId === selectedVehicle.id && b.date === draft.date && b.status !== 'Cancelled'
  );
  const isTaken = (slot) =>
    occupiedSlots.includes(slot) ||
    carBookings.some(
      (b) =>
        toMinutes(b.time) < toMinutes(slot) + selectedPkg.minutes && toMinutes(slot) < toMinutes(b.endTime)
    );

  const canBook = Boolean(draft.date) && !isTaken(draft.time) && !booking;
  const handleConfirm = async () => {
    setBooking(true);
    if (!(await createBooking(selectedVehicle.id))) setBooking(false);
  };

  return (
    <AppShell
      title="Book a Vehicle Service"
      subtitle="Select your vehicle, service package, and certified Expert_Engines bay"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Steps */}
        <div className="xl:col-span-8 space-y-5">
          {/* Step 1 */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-card">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                1
              </span>
              <h2 className="text-[15px] font-bold text-ink">Select Vehicle &amp; Service Branch</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Vehicle</label>
                <select
                  value={selectedVehicle.id}
                  onChange={(e) => updateDraft({ vehicleId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                >
                  {data.vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.plate}) — {Number(v.odometer).toLocaleString()} km
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Service Bay Location
                </label>
                <select
                  value={draft.bay}
                  onChange={(e) => updateDraft({ bay: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                >
                  {SERVICE_BAYS.map((bay) => (
                    <option key={bay} value={bay}>
                      {bay}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {aiRec && (
              <div className="mt-4 p-3.5 rounded-xl bg-surface-warm border border-brand-200 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <Sparkles className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                      {isGemini ? 'AI Suggestion · Google Gemini' : 'Basic suggestion · Gemini not available'}
                    </div>
                    <div className="text-xs text-ink mt-0.5">
                      We recommend <strong>{aiRec.packageName}</strong> — {aiRec.reason}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => updateDraft({ packageId: aiRec.packageId })}
                  className="px-3 py-1.5 rounded-lg bg-brand-100 hover:bg-brand-200 text-brand-700 text-xs font-semibold transition shrink-0"
                >
                  {draft.packageId === aiRec.packageId ? '✓ Selected' : 'Choose this'}
                </button>
              </div>
            )}
          </div>

          {/* Step 2 */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-card">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h2 className="text-[15px] font-bold text-ink">Choose Service Package</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {SERVICE_PACKAGES.map((pkg) => {
                const isSelected = pkg.id === selectedPkg.id;
                const isAIPick = aiRec && aiRec.packageId === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => updateDraft({ packageId: pkg.id })}
                    className={`text-left p-4 rounded-xl border-2 transition flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50/50 ring-2 ring-brand-500/15'
                        : 'border-neutral-200 bg-white hover:border-brand-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        {isAIPick ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-100 text-brand-600 text-[10.5px] font-bold mb-1.5">
                            {isGemini ? '★ AI Recommended' : '★ Suggested'}
                          </span>
                        ) : (
                          <span />
                        )}
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-brand-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-sm text-ink">{pkg.name}</div>
                      <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                        {pkg.description}
                      </p>
                    </div>
                    <div className="pt-2.5 border-t border-neutral-100 flex items-center justify-between">
                      <span className="font-mono font-bold text-sm text-ink">
                        {formatLKR(pkg.price)}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-600">
                        {pkg.duration}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                3
              </span>
              <h2 className="text-[15px] font-bold text-ink">Preferred Date &amp; Time Slot</h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Service Date</label>
              <input
                type="date"
                min={getToday()}
                max={getToday(365)}
                value={draft.date}
                onChange={(e) => updateDraft({ date: e.target.value })}
                className="w-full max-w-[240px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-2">
                Available Time Slots
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {TIME_SLOTS.map((slot) => {
                  const taken = isTaken(slot);
                  const active = draft.time === slot && !taken;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={taken}
                      onClick={() => updateDraft({ time: slot })}
                      className={`py-2.5 px-2 rounded-xl border text-xs font-semibold transition ${
                        taken
                          ? 'bg-neutral-100 text-neutral-400 border-neutral-200 line-through cursor-not-allowed'
                          : active
                            ? 'bg-brand-600 border-brand-600 text-white shadow-brand'
                            : 'bg-white border-neutral-200 text-ink-secondary hover:border-brand-400'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
              {occupiedSlots.length > 0 && (
                <p className="text-xs text-ink-muted mt-2">
                  Crossed-out times are full at this branch, or your car is already booked then.
                </p>
              )}
              {carBookings.length > 0 && (
                <p className="text-xs text-ink-muted mt-2">
                  This car is already booked on this day:{' '}
                  {carBookings.map((b) => `${b.time} – ${b.endTime}`).join(', ')}.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Technician Notes (Optional)
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={draft.notes}
                onChange={(e) => updateDraft({ notes: e.target.value })}
                placeholder="Describe any sounds, dashboard warnings, or special requests..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
              />
            </div>
          </div>
        </div>

        {/* Sticky Booking Summary */}
        <aside className="xl:col-span-4 xl:sticky xl:top-[96px] bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">Booking Summary</h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF7F0] text-[#147048] text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              Instant Slot
            </span>
          </div>

          <div className="p-5 space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Vehicle</span>
              <span className="font-semibold text-ink text-right">{selectedVehicle.name}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Package</span>
              <span className="font-semibold text-ink text-right">{selectedPkg.name}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Duration</span>
              <span className="font-semibold text-ink">{selectedPkg.duration}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Schedule</span>
              <span className="font-semibold text-ink font-mono text-xs">
                {draft.date} · {draft.time}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-muted">Location</span>
              <span className="font-semibold text-ink text-right">{draft.bay}</span>
            </div>

            <div className="border-t border-neutral-200 my-3 pt-3">
              <label className="block text-xs font-semibold text-ink mb-1.5">Payment Method</label>
              <select
                value={draft.paymentMethod}
                onChange={(e) => updateDraft({ paymentMethod: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-medium bg-white focus:outline-none focus:border-brand-600"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 pt-2 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Service Subtotal</span>
                <span className="font-mono font-semibold text-ink">
                  {formatLKR(pricing.subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Loyalty Discount</span>
                <span className="font-mono font-semibold text-[#147048]">
                  {pricing.discount > 0 ? `- ${formatLKR(pricing.discount)}` : 'LKR 0'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">VAT (8%)</span>
                <span className="font-mono font-semibold text-ink">{formatLKR(pricing.vat)}</span>
              </div>
            </div>

            <div className="border-t border-neutral-200 pt-3 mt-2 flex items-center justify-between">
              <span className="font-bold text-base text-ink">Total Due</span>
              <span className="font-mono font-extrabold text-lg text-brand-600">
                {formatLKR(pricing.total)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={!canBook}
              className="w-full mt-3 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-brand transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirm &amp; Pay {formatLKR(pricing.total)}
            </button>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
