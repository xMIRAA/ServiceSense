import React, { useMemo, useState } from 'react';
import { Calendar, Wrench, Wallet, ShieldCheck, ClipboardCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppShell from '../components/AppShell';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import {
  BOOKING_STATUSES,
  SERVICE_BAYS,
  TECHNICIANS,
  WEEKLY_REVENUE_BASE,
} from '../data/seedData';
import { formatLKR } from '../utils/formatters';

export default function AdminDashboard() {
  const { data, pendingQACount, updateBooking, addToast } = useApp();
  const [qaDrawerOpen, setQaDrawerOpen] = useState(false);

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

  const activeBookings = data.bookings.filter(
    (b) => b.status !== 'Completed' && b.status !== 'Cancelled'
  ).length;
  const activeBays = Math.min(8, 2 + activeBookings);
  const bayUtilPct = Math.round((activeBays / 8) * 100);
  const weeklyRevenue = 194800 + (data.extraWeeklyRevenue || 0);

  const chartData = WEEKLY_REVENUE_BASE.map((item) =>
    item.day === 'Mon'
      ? { ...item, amount: item.amount + (data.extraWeeklyRevenue || 0) }
      : item
  );
  const maxRevenue = Math.max(...chartData.map((d) => d.amount), 100000);

  const qaQueueBookings = data.bookings.filter((b) => b.status === 'QA Review');

  return (
    <AppShell
      title="Admin Dashboard"
      subtitle="Expert_Engines Fleet, Bay & Booking Operations"
    >
      {/* 4 Admin KPI Cards matching V2 Page 3 */}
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
          <div className="text-xs text-ink-muted font-medium mt-1">Current demo records</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Active Bays</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink">{activeBays} / 8</div>
          <div className="text-xs text-[#147048] font-medium mt-1">{bayUtilPct}% utilization</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Revenue (This Week)</span>
            <span className="w-9 h-9 rounded-xl bg-[#EAF7F0] text-[#147048] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink font-mono">
            {formatLKR(weeklyRevenue)}
          </div>
          <div className="text-xs text-[#147048] font-medium mt-1">+9.2% target exceeded</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-ink-muted">Pending QA Review</span>
            <span className="w-9 h-9 rounded-xl bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-2xl font-extrabold text-ink">{pendingQACount}</div>
          <div className="text-xs text-brand-600 font-medium mt-1">
            {pendingQACount > 0 ? 'Needs technician QA sign-off' : 'All queues clear'}
          </div>
        </div>
      </div>

      {/* Live Operations & Booking Control */}
      <div className="bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-base font-bold text-ink">Live Operations &amp; Booking Control</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Change status or assign technicians — updates propagate instantly across all portals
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

          <button
            type="button"
            onClick={() => setQaDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-100 hover:bg-brand-200 text-brand-700 text-xs font-semibold transition"
          >
            <ClipboardCheck className="w-4 h-4" />
            Open QA Queue ({pendingQACount})
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">Vehicle &amp; Customer</th>
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4">Assigned Technician</th>
                <th className="py-3 px-4">Status Control</th>
                <th className="py-3 px-4 text-right">Amount</th>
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
                  <td className="py-3.5 px-4 font-semibold text-ink text-[13px]">
                    {b.serviceName}
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={b.technician}
                      onChange={(e) => {
                        const tech = e.target.value;
                        updateBooking(
                          b.id,
                          { technician: tech },
                          'Technician Reassigned',
                          `${b.id} assigned to ${tech}.`
                        );
                        addToast('Technician Updated', `${b.id} assigned to ${tech}.`, 'success');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-ink focus:outline-none focus:border-brand-600"
                    >
                      {TECHNICIANS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge status={b.status} />
                      <select
                        value={b.status}
                        onChange={(e) => {
                          const st = e.target.value;
                          updateBooking(
                            b.id,
                            { status: st },
                            'Status Updated by Admin',
                            `${b.id} status changed to "${st}".`
                          );
                          addToast('Status Synced', `${b.id} updated to ${st}.`, 'success');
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
            <h3 className="text-base font-bold text-ink">Weekly Service Revenue Trend</h3>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF7F0] text-[#147048] text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              +9.2%
            </span>
          </div>
          <div className="p-6">
            <div className="h-56 flex items-end justify-between gap-3 sm:gap-4 pt-6">
              {chartData.map((d) => {
                const pct = Math.max(18, Math.round((d.amount / maxRevenue) * 100));
                return (
                  <div
                    key={d.day}
                    className="flex-1 h-full flex flex-col items-center justify-end gap-2 group"
                    title={`${d.day}: ${formatLKR(d.amount)}`}
                  >
                    <span className="text-[11px] font-mono font-bold text-ink-muted">
                      {Math.round(d.amount / 1000)}k
                    </span>
                    <div
                      className={`w-full max-w-[44px] rounded-t-lg rounded-b transition-all duration-300 group-hover:brightness-110 ${
                        d.peak ? 'bg-brand-500' : 'bg-terracotta'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                    <span className="text-xs font-semibold text-ink-muted">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Service Bay Utilization */}
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
            <h3 className="text-base font-bold text-ink">Service Bay Utilization</h3>
            <span className="text-xs font-semibold text-ink-muted">Live Bay Load</span>
          </div>
          <div className="p-6 space-y-5">
            {SERVICE_BAYS.map((bay) => {
              const activeOnBay = data.bookings.filter(
                (b) =>
                  b.bay === bay.name &&
                  b.status !== 'Completed' &&
                  b.status !== 'Cancelled'
              ).length;
              const pct = Math.min(98, bay.baseUtil + activeOnBay * 8);
              return (
                <div key={bay.name}>
                  <div className="flex items-center justify-between text-xs font-semibold mb-2">
                    <span className="text-ink">{bay.name}</span>
                    <span className="font-mono text-ink-secondary">{pct}%</span>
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

      {/* QA Queue Overview Modal (keeps Admin inside Admin Portal) */}
      <Modal
        open={qaDrawerOpen}
        onClose={() => setQaDrawerOpen(false)}
        title="Pending QA Review Queue"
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
