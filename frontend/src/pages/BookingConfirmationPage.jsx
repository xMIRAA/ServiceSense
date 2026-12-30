import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function BookingConfirmationPage() {
  const { selectedBooking: b, navigate } = useApp();

  if (!b) {
    return (
      <AppShell title="Booking Confirmation">
        <EmptyState
          title="No bookings yet"
          message="Book your first service to see it here."
          actionLabel="Book a Service"
          onAction={() => navigate('book-service')}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Booking Confirmation"
      subtitle={`Reference ${b.id} verified in Expert_Engines schedule`}
    >
      <div className="max-w-2xl mx-auto my-3">
        <div className="bg-white border border-neutral-200 rounded-3xl p-8 sm:p-10 shadow-soft text-center">
          <div className="w-16 h-16 rounded-full bg-[#EAF7F0] border-2 border-[#C6EBD7] text-[#147048] inline-flex items-center justify-center mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="mb-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-brand-100 text-brand-600 text-xs font-semibold">
              Expert_Engines Verified Reservation
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink">Booking Confirmed!</h2>
          <p className="text-sm text-ink-muted max-w-md mx-auto mt-2">
            Your service bay is reserved at Expert_Engines. You can find these details on your
            dashboard at any time.
          </p>

          <div className="my-6 px-5 py-4 rounded-2xl bg-surface-warm border border-brand-100 flex items-center justify-between gap-4 flex-wrap text-left">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Booking Reference
              </div>
              <div className="font-mono text-xl font-extrabold text-ink mt-0.5">{b.id}</div>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1">
                Current Status
              </div>
              <StatusBadge status={b.status} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left mb-7">
            <div className="p-4 rounded-xl border border-neutral-200 bg-white">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Vehicle
              </div>
              <div className="text-sm font-bold text-ink mt-1">
                {b.vehicleName} ({b.plate})
              </div>
            </div>
            <div className="p-4 rounded-xl border border-neutral-200 bg-white">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Service Package
              </div>
              <div className="text-sm font-bold text-ink mt-1">{b.serviceName}</div>
            </div>
            <div className="p-4 rounded-xl border border-neutral-200 bg-white">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Date &amp; Time
              </div>
              <div className="text-sm font-bold text-ink mt-1 font-mono">
                {b.date} at {b.time}
              </div>
            </div>
            <div className="p-4 rounded-xl border border-neutral-200 bg-white">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Assigned Bay &amp; Tech / QA
              </div>
              <div className="text-sm font-bold text-ink mt-1">
                {b.bay} · {b.technician}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => navigate('payment-receipt', b.id)}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-brand transition"
            >
              View Payment Receipt
            </button>
            <button
              type="button"
              onClick={() => navigate('customer-dashboard')}
              className="px-5 py-2.5 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-ink text-sm font-semibold transition"
            >
              Back to Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('book-service')}
              className="px-5 py-2.5 rounded-xl bg-brand-100 hover:bg-brand-200 text-brand-700 text-sm font-semibold transition"
            >
              Book Another
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
