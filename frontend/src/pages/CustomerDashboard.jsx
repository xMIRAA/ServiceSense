import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Wallet,
  Award,
  Plus,
  Car,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Clock,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { AddVehicleModal, UpdateOdometerModal } from '../components/VehicleModals';
import { formatLKR, getRelativeDaysLabel, getToday } from '../utils/formatters';
import { useRecommendations } from '../utils/aiEngine';

export default function CustomerDashboard() {
  const { data, currentUser, navigate, updateDraft, addToast } = useApp();
  const [addCarOpen, setAddCarOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [showHowWeDecide, setShowHowWeDecide] = useState(false);

  const activeBookings = data.bookings.filter(
    (b) => b.status !== 'Completed' && b.status !== 'Cancelled'
  );
  const completedBookings = data.bookings.filter((b) => b.status === 'Completed');
  const totalSpend = data.bookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (b.subtotal - b.discount), 0);

  const { loyaltyPoints, loyaltySaved } = currentUser;
  const tierLabel = loyaltyPoints >= 2000 ? 'Gold Member Tier' : 'Silver Member Tier';

  // The soonest booking from today on
  const upcomingBooking = useMemo(
    () =>
      data.bookings
        .filter((b) => ['Assigned', 'Pending'].includes(b.status) && b.date >= getToday())
        .sort((a, b) => a.date.localeCompare(b.date))[0],
    [data.bookings]
  );

  const ai = useRecommendations(data.vehicles, data.bookings);

  const handleBookRecommended = (rec) => {
    updateDraft({ vehicleId: rec.vehicleId, packageId: rec.packageId });
    addToast('AI Recommendation Applied', `${rec.packageName} pre-selected for ${rec.vehicleName}.`, 'success');
    navigate('book-service');
  };

  const firstName = currentUser.name.split(' ')[0];

  return (
    <AppShell
      title={`Welcome back, ${firstName}`}
      subtitle="Expert_Engines Customer Dashboard — Track bookings, vehicles & digital receipts"
    >
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card hover:shadow-soft transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Active Bookings</span>
            <span className="w-9 h-9 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink">{activeBookings.length}</div>
          <div className="text-xs text-[#147048] font-medium mt-1">Open right now</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card hover:shadow-soft transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Completed Services</span>
            <span className="w-9 h-9 rounded-xl bg-[#EAF7F0] text-[#147048] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink">
            {completedBookings.length}
          </div>
          <div className="text-xs text-[#147048] font-medium mt-1">Finished and released</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card hover:shadow-soft transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Total Service Spend</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink font-mono">
            {formatLKR(totalSpend)}
          </div>
          <div className="text-xs text-ink-muted font-medium mt-1">
            Saved {formatLKR(loyaltySaved)} via loyalty
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card hover:shadow-soft transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Loyalty Points</span>
            <span className="w-9 h-9 rounded-xl bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink font-mono">
            {loyaltyPoints.toLocaleString()}
          </div>
          <div className="text-xs text-ink-muted font-medium mt-1">{tierLabel}</div>
        </div>
      </div>

      {/* Main Two-Column Dashboard Grid matching V2 Page 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: My Service Bookings + AI Service Recommendations */}
        <div className="xl:col-span-8 space-y-6">
          {/* My Service Bookings */}
          <div className="bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-base font-bold text-ink">My Service Bookings</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Service status across all Expert_Engines bays
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('book-service')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-100 hover:bg-brand-200/80 text-brand-600 text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Book Service
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                    <th className="py-3 px-4">Booking ID</th>
                    <th className="py-3 px-4">Vehicle</th>
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-4">Date / Bay</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-sm">
                  {data.bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-surface-warm/60 transition">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate('booking-confirmation', b.id)}
                          className="font-mono font-bold text-xs text-brand-600 hover:underline"
                        >
                          {b.id}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-ink text-[13px]">{b.vehicleName}</div>
                        <div className="text-xs text-ink-muted font-mono">{b.plate}</div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-ink text-[13px]">
                        {b.serviceName}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-semibold text-ink whitespace-nowrap">
                          {b.date} · {b.time}
                        </div>
                        <div className="text-xs text-ink-muted">{b.bay}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate('booking-confirmation', b.id)}
                            className="px-2.5 py-1 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-xs font-semibold text-ink-secondary transition"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('payment-receipt', b.id)}
                            className="px-2.5 py-1 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-xs font-semibold text-ink-secondary transition"
                          >
                            Receipt
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.bookings.length === 0 && (
                <EmptyState title="No bookings yet" message="Your service bookings will show here." />
              )}
            </div>
          </div>

          {/* AI Service Recommendations Card matching V2 Screenshot */}
          <div className="bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">AI Service Recommendations</h2>
                  <p className="text-xs text-ink-muted">
                    {ai.source === 'gemini' && 'Powered by Google Gemini'}
                    {ai.source === 'rules' && 'Basic rules (Gemini is not available right now)'}
                    {!ai.source && 'Suggestions for your garage'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHowWeDecide((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                {showHowWeDecide ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
                How we decide
              </button>
            </div>

            {showHowWeDecide && (
              <div className="px-5 py-3.5 bg-surface-warm border-b border-brand-100 text-xs text-ink-secondary flex items-start gap-2.5">
                <Info className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Google Gemini looks at each vehicle&apos;s <strong>odometer reading</strong>,{' '}
                  <strong>driving pattern</strong>, <strong>fuel type</strong> and{' '}
                  <strong>service history</strong>, then picks from our service packages. We first
                  remove services that don&apos;t fit your car, or that you had in the last 90 days
                  or already booked. Your name, email and number plate are not sent.
                </p>
              </div>
            )}

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {ai.items.length === 0 && (
                <p className="text-sm text-ink-muted md:col-span-2">
                  {ai.status === 'loading' && 'Checking your vehicles…'}
                  {ai.status === 'error' &&
                    'Recommendations are not available right now. Please try again later.'}
                  {ai.status === 'ready' &&
                    (data.vehicles.length > 0
                      ? 'No extra services needed right now.'
                      : 'Add your car to get recommendations.')}
                </p>
              )}
              {ai.items.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 rounded-xl border border-neutral-200 bg-surface-warm/50 hover:border-brand-300 transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold text-ink-muted">
                        {rec.vehicleName} ·{' '}
                        <span className="font-mono">{rec.odometer.toLocaleString()} km</span>
                      </span>
                      <StatusBadge status={rec.priority} showDot={false} />
                    </div>
                    <h3 className="text-sm font-bold text-ink">{rec.packageName}</h3>
                    <p className="text-xs text-ink-muted mt-1 leading-relaxed">{rec.reason}</p>
                    {rec.signals.length > 0 && (
                      <ul className="mt-2 list-disc pl-4 text-xs text-ink-muted space-y-0.5">
                        {rec.signals.map((signal) => (
                          <li key={signal}>{signal}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-neutral-200/70">
                    <span className="text-xs font-mono font-bold text-ink">
                      {formatLKR(rec.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBookRecommended(rec)}
                      className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
                    >
                      Book this
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: My Garage + Upcoming Services */}
        <div className="xl:col-span-4 space-y-6">
          {/* My Garage */}
          <div className="bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-ink">My Garage</h2>
                <p className="text-xs text-ink-muted">Registered vehicles on your account</p>
              </div>
              <button
                type="button"
                onClick={() => setAddCarOpen(true)}
                className="px-3 py-1.5 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-xs font-semibold text-ink transition"
              >
                + Add Vehicle
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              {data.vehicles.length === 0 && (
                <EmptyState
                  title="No vehicles yet"
                  message="Add your car to book a service and get AI recommendations."
                  actionLabel="Add my car"
                  onAction={() => setAddCarOpen(true)}
                />
              )}
              {data.vehicles.map((v) => (
                <div
                  key={v.id}
                  className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/70 hover:bg-white hover:border-brand-300 transition"
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                        <Car className="w-4 h-4" />
                      </span>
                      <div className="font-bold text-sm text-ink">{v.name}</div>
                    </div>
                    <StatusBadge status={v.status} />
                  </div>

                  <div className="text-xs text-ink-muted space-y-0.5 pl-9 mb-3">
                    <div>
                      Plate: <strong className="font-mono text-ink">{v.plate}</strong> · {v.fuelType}
                    </div>
                    <div>
                      Odometer:{' '}
                      <strong className="font-mono text-ink">
                        {Number(v.odometer).toLocaleString()} km
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateDraft({ vehicleId: v.id });
                        navigate('book-service');
                      }}
                      className="flex-1 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
                    >
                      Book Service
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingVehicle(v)}
                      className="px-3 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-ink-secondary transition"
                    >
                      Update km
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Services Card matching V2 Screenshot */}
          {upcomingBooking && (
            <div className="bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">Upcoming Services</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-100 text-brand-600 text-xs font-semibold">
                  <Clock className="w-3 h-3" />
                  {getRelativeDaysLabel(upcomingBooking.date)}
                </span>
              </div>

              <div className="p-5 space-y-3">
                <div>
                  <div className="text-sm font-bold text-ink">
                    {upcomingBooking.serviceName} · {upcomingBooking.vehicleName}
                  </div>
                  <div className="text-xs text-ink-muted mt-1 font-mono">
                    {upcomingBooking.date} · {upcomingBooking.time} · {upcomingBooking.bay}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-surface-warm border border-brand-100 text-xs text-ink-secondary leading-relaxed">
                  <strong>Reminder:</strong> Please arrive 15 minutes early and bring your service
                  records.
                </div>

                <button
                  type="button"
                  onClick={() => navigate('booking-confirmation', upcomingBooking.id)}
                  className="w-full py-2.5 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-xs font-semibold text-ink transition"
                >
                  View booking
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <AddVehicleModal open={addCarOpen} onClose={() => setAddCarOpen(false)} />
      <UpdateOdometerModal vehicle={editingVehicle} onClose={() => setEditingVehicle(null)} />
    </AppShell>
  );
}
