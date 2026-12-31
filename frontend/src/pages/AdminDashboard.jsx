import React, { useMemo, useState } from 'react';
import { Calendar, Wrench, Wallet, ShieldCheck, ClipboardCheck, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppShell from '../components/AppShell';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import TechniciansModal from '../components/TechniciansModal';
import { BOOKING_STATUSES, SERVICE_BAYS, TIME_SLOTS } from '../data/seedData';
import { formatLKR, formatShortDate, getToday } from '../utils/formatters';
import { findBusyJob, getBayLoad, getTotalRevenue, getWeeklyRevenue } from '../utils/adminStats';

export default function AdminDashboard() {
  const { data, pendingQACount, changeBooking } = useApp();
  const [qaDrawerOpen, setQaDrawerOpen] = useState(false);
  const [techniciansOpen, setTechniciansOpen] = useState(false);

  const statusCounts = useMemo(() => {
    const counts = {
      Pending: 0,
      Assigned: 0,
      'In Progress': 0,
      'QA Review': 0,
      Completed: 0,
      Cancelled: 0,
    };
    data.bookings.forEach((b) => {
      if (counts[b.status] !== undefined) counts[b.status] += 1;
    });
    return counts;
  }, [data.bookings]);

  const today = getToday();
  const busyBays = new Set(
    data.bookings.filter((b) => ['In Progress', 'QA Review'].includes(b.status)).map((b) => b.bay)
  ).size;
  const revenue = getWeeklyRevenue(data.bookings, today);
  const maxRevenue = Math.max(...revenue.days.map((d) => d.amount), 1);
  const totalRevenue = getTotalRevenue(data.bookings);
  const changeLabel =
    revenue.change === null
      ? ''
      : ` (${revenue.change >= 0 ? '+' : ''}${revenue.change}% compared with last week)`;

  const qaQueueBookings = data.bookings.filter((b) => b.status === 'QA Review');

  return (
    <AppShell
      title="Admin Dashboard"
      subtitle="Expert_Engines Fleet, Bay & Booking Operations"
    >
      {/* Admin KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Total Bookings</span>
            <span className="w-9 h-9 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink">
            {data.bookings.length}
          </div>
          <div
            className={`text-xs font-medium mt-1 ${statusCounts.Pending > 0 ? 'text-brand-600' : 'text-ink-muted'}`}
          >
            {statusCounts.Pending > 0
              ? `${statusCounts.Pending} pending: choose a technician`
              : 'No booking is pending'}
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Active Bays</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink">{busyBays} / {SERVICE_BAYS.length}</div>
          <div className="text-xs text-[#147048] font-medium mt-1">Working on a car right now</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Total Revenue</span>
            <span className="w-9 h-9 rounded-xl bg-[#EAF7F0] text-[#147048] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink font-mono">
            {formatLKR(totalRevenue)}
          </div>
          <div className="text-xs text-ink-muted font-medium mt-1">This week: {formatLKR(revenue.total)}</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Vehicles in QA Review</span>
            <span className="w-9 h-9 rounded-xl bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink">{pendingQACount}</div>
          <div
            className={`text-xs font-medium mt-1 ${pendingQACount > 0 ? 'text-brand-600' : 'text-ink-muted'}`}
          >
            {pendingQACount > 0 ? 'Needs technician QA sign-off' : 'No vehicle is at the QA step now'}
          </div>
        </div>
      </div>

      {/* Live Operations & Booking Control */}
      <div className="bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-base font-bold text-ink">Live Operations &amp; Booking Control</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Change status or assign technicians — everyone sees the change
            </p>
            {/* Status Count Summary Strip matching V2 Page 3 */}
            <div className="flex items-center gap-2 flex-wrap mt-3">
              {Object.entries(statusCounts).map(([label, count]) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-700 text-[11px] font-semibold"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                  {label}: <strong className="font-mono text-ink">{count}</strong>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setTechniciansOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
            >
              <UserPlus className="w-4 h-4" />
              Add Technician
            </button>
            <button
              type="button"
              onClick={() => setQaDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-100 hover:bg-brand-200 text-brand-700 text-xs font-semibold transition"
            >
              <ClipboardCheck className="w-4 h-4" />
              Open QA Queue ({pendingQACount})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">Vehicle &amp; Customer</th>
                <th className="py-3 px-4">Service, Time &amp; Place</th>
                <th className="py-3 px-4">Assigned Technician</th>
                <th className="py-3 px-4">Status Control</th>
                <th className="py-3 px-4 text-right">Amount without VAT</th>
                <th className="py-3 px-4 text-right">Amount with VAT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {data.bookings.map((b) => (
                <tr key={b.id} className="hover:bg-surface-warm/50 transition">
                  <td className="py-3.5 px-4 font-mono font-bold text-xs text-brand-600 whitespace-nowrap">
                    {b.id}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-ink text-[13px]">
                      {b.vehicleName} ({b.plate})
                    </div>
                    <div className="text-xs text-ink-muted">{b.customerName}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-ink text-[13px]">{b.serviceName}</div>
                    <div className="text-xs text-ink-muted whitespace-nowrap">
                      {b.date}
                      <br />
                      {b.time} – {b.endTime}
                    </div>
                    <div className="text-xs text-ink-muted">{b.bay}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={b.technicianId || ''}
                      onChange={(e) => {
                        const tech = data.technicians.find((t) => t.id === e.target.value);
                        changeBooking(
                          b.id,
                          { technicianId: tech.id },
                          'Technician Updated',
                          `${b.id} is now with ${tech.name}.`
                        );
                      }}
                      className="w-40 px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-ink focus:outline-none focus:border-brand-600"
                    >
                      <option value="" disabled>
                        Choose a technician
                      </option>
                      {data.technicians
                        .filter((t) => t.bay === b.bay || t.id === b.technicianId)
                        .map((t) => {
                          const job = t.id !== b.technicianId && findBusyJob(data.bookings, t.id, b);
                          return (
                            <option key={t.id} value={t.id} disabled={Boolean(job)}>
                              {t.name}
                              {job ? ` (busy ${job.time} – ${job.endTime})` : ''}
                            </option>
                          );
                        })}
                    </select>
                    {!data.technicians.some((t) => t.bay === b.bay) && (
                      <div className="text-xs text-ink-muted mt-1 w-40">No technician at this branch yet</div>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge status={b.status} />
                      <select
                        value={b.status}
                        onChange={(e) => {
                          const st = e.target.value;
                          changeBooking(b.id, { status: st }, 'Status Updated', `${b.id} is now ${st}.`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-ink focus:outline-none focus:border-brand-600"
                      >
                        {BOOKING_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-ink text-[13px] whitespace-nowrap">
                    {formatLKR(b.subtotal - b.discount)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-ink text-[13px] whitespace-nowrap">
                    {formatLKR(b.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Charts matching V2 Terracotta & Vermilion Aesthetic */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Weekly Service Revenue Trend */}
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-ink">Weekly Service Revenue Trend</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                By the date of the service, not the day it was booked · Without VAT
              </p>
            </div>
            <span className="text-xs font-semibold text-ink-muted whitespace-nowrap">
              {formatShortDate(revenue.days[0].date)} – {formatShortDate(revenue.days[6].date)}
            </span>
          </div>
          <div className="p-6">
            <div className="h-56 flex items-end justify-between gap-3 sm:gap-4 pt-6">
              {revenue.days.map((d) => {
                const pct = Math.max(2, Math.round((d.amount / maxRevenue) * 75));
                const isToday = d.date === today;
                return (
                  <div
                    key={d.day}
                    className="flex-1 h-full flex flex-col items-center justify-end gap-2 group"
                    title={`${d.day} ${formatShortDate(d.date)}: ${formatLKR(d.amount)}`}
                  >
                    <span className="text-[11px] font-mono font-bold text-ink-muted">
                      {d.amount > 0 ? `${(d.amount / 1000).toFixed(1).replace('.0', '')}k` : '0'}
                    </span>
                    <div
                      className={`w-full max-w-[44px] rounded-t-lg rounded-b transition-all duration-300 group-hover:brightness-110 ${
                        d.amount === 0
                          ? 'bg-neutral-200'
                          : d.amount === maxRevenue
                            ? 'bg-brand-500'
                            : 'bg-terracotta'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                    <span
                      className={`text-xs text-center leading-tight ${
                        isToday ? 'font-bold text-brand-600' : 'font-semibold text-ink-muted'
                      }`}
                    >
                      {isToday ? 'Today' : d.day}
                      <span className="block text-[11px] font-medium whitespace-nowrap">
                        {formatShortDate(d.date)}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-ink-muted mt-5 pt-4 border-t border-neutral-100">
              This week: <strong className="text-ink">{formatLKR(revenue.total)}</strong>
              {changeLabel} + other weeks:{' '}
              <strong className="text-ink">{formatLKR(totalRevenue - revenue.total)}</strong> = Total
              Revenue: <strong className="text-ink">{formatLKR(totalRevenue)}</strong>
            </p>
          </div>
        </div>

        {/* Service Bay Utilization */}
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
            <h3 className="text-base font-bold text-ink">Service Bay Utilization</h3>
            <span className="text-xs font-semibold text-ink-muted">Times booked today</span>
          </div>
          <div className="p-6 space-y-5">
            {SERVICE_BAYS.map((bay) => {
              const booked = getBayLoad(data.bookings, bay, today);
              const pct = Math.round((booked / TIME_SLOTS.length) * 100);
              return (
                <div key={bay}>
                  <div className="flex items-center justify-between text-xs font-semibold mb-2">
                    <span className="text-ink">{bay}</span>
                    <span className="font-mono text-ink-secondary">
                      {booked} of {TIME_SLOTS.length} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        pct >= 88 ? 'bg-brand-500' : 'bg-brand-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <TechniciansModal open={techniciansOpen} onClose={() => setTechniciansOpen(false)} />

      {/* QA Queue Overview Modal (keeps Admin inside Admin Portal) */}
      <Modal
        open={qaDrawerOpen}
        onClose={() => setQaDrawerOpen(false)}
        title="QA Review Queue"
        subtitle="Vehicles awaiting final 10-point inspection sign-off by the assigned Technician"
      >
        {qaQueueBookings.length === 0 ? (
          <div className="text-center py-6 text-sm text-ink-muted">
            No vehicles are currently waiting in the QA Review queue.
          </div>
        ) : (
          <div className="space-y-3">
            {qaQueueBookings.map((b) => {
              const passed = b.qaChecks.filter((c) => c.status === 'Pass').length;
              return (
                <div
                  key={b.id}
                  className="p-4 rounded-xl border border-neutral-200 bg-surface-warm/60 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-brand-600">{b.id}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className="font-bold text-sm text-ink">
                    {b.vehicleName} ({b.plate}) — {b.serviceName}
                  </div>
                  <div className="text-xs text-ink-muted">
                    Assigned Technician: <strong className="text-ink">{b.technician}</strong> · QA
                    Readiness:{' '}
                    <strong className="font-mono text-ink">
                      {passed}/{b.qaChecks.length} passed
                    </strong>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
