import React from 'react';
import { Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import BrandLogo from '../components/BrandLogo';
import { formatLKR } from '../utils/formatters';

export default function PaymentReceiptPage() {
  const { selectedBooking: b, navigate } = useApp();

  if (!b) {
    return (
      <AppShell title="Official Payment Receipt">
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
      title="Official Payment Receipt"
      subtitle={`Invoice ${b.invoiceId} — Expert_Engines Digital Billing`}
    >
      <div className="print-full max-w-3xl mx-auto bg-white border border-neutral-200 rounded-3xl p-6 sm:p-10 shadow-soft">
        <div className="flex items-start justify-between gap-6 pb-6 border-b-2 border-neutral-100 flex-wrap">
          <div className="space-y-1">
            <div className="mb-3">
              <BrandLogo />
            </div>
            <div className="text-sm font-semibold text-ink">
              Expert Engines Automotive Systems (Pvt) Ltd.
            </div>
            <div className="text-xs text-ink-muted">
              No. 45, Havelock Road, Colombo 05, Sri Lanka
            </div>
            <div className="text-xs text-ink-muted">
              billing@expert-engines.lk · +94 11 255 8900
            </div>
          </div>

          <div className="sm:text-right">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF7F0] text-[#147048] text-xs font-bold mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              DEMO PAYMENT
            </span>
            <h2 className="text-xl font-extrabold text-ink">Payment Receipt</h2>
            <div className="text-xs text-ink-muted font-mono mt-1">
              Receipt #: <strong className="text-ink">{b.invoiceId}</strong>
            </div>
            <div className="text-xs text-ink-muted mt-0.5">
              Date Issued: <strong className="text-ink">{b.date}</strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-neutral-100">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
              Billed To
            </div>
            <div className="font-bold text-ink">{b.customerName}</div>
            <div className="text-xs text-ink-muted">{b.customerEmail}</div>
            <div className="text-xs text-ink mt-1.5">
              Vehicle:{' '}
              <strong>
                {b.vehicleName} ({b.plate})
              </strong>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
              Service Details
            </div>
            <div className="text-xs text-ink">
              Booking Ref: <strong className="font-mono">{b.id}</strong>
            </div>
            <div className="text-xs text-ink mt-0.5">{b.bay}</div>
            <div className="text-xs text-ink-muted mt-0.5">
              Payment: <strong className="text-ink">{b.paymentMethod}</strong>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto mt-5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-4">Item Description</th>
                <th className="py-3 px-4">Tech / QA Specialist</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              <tr>
                <td className="py-4 px-4">
                  <div className="font-bold text-ink">{b.serviceName}</div>
                  <div className="text-xs text-ink-muted">
                    Certified labor, diagnostics &amp; 10-point QA check
                  </div>
                </td>
                <td className="py-4 px-4 text-ink-secondary">{b.technician}</td>
                <td className="py-4 px-4 text-right font-mono font-semibold text-ink">
                  {formatLKR(b.subtotal)}
                </td>
              </tr>
              {b.discount > 0 && (
                <tr>
                  <td className="py-3.5 px-4 text-ink-secondary">
                    Expert_Engines Loyalty Discount
                  </td>
                  <td className="py-3.5 px-4 text-ink-muted text-xs">Member Tier</td>
                  <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#147048]">
                    - {formatLKR(b.discount)}
                  </td>
                </tr>
              )}
              <tr>
                <td className="py-3.5 px-4 text-ink-secondary">VAT (8%)</td>
                <td className="py-3.5 px-4 text-ink-muted text-xs">Tax</td>
                <td className="py-3.5 px-4 text-right font-mono font-semibold text-ink">
                  {formatLKR(b.vat)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-5 px-5 py-4 rounded-2xl bg-ink text-white flex items-center justify-between">
          <span className="font-bold text-base">Total</span>
          <span className="font-mono font-extrabold text-xl">{formatLKR(b.total)}</span>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 flex-wrap">
          <span className="text-xs text-ink-muted">Thank you for choosing Expert_Engines.</span>
          <div className="no-print flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('customer-dashboard')}
              className="px-4 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-xs font-semibold text-ink transition"
            >
              Back to Dashboard
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-brand transition"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
