import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const BORDER_MAP = {
  success: 'border-l-[#147048]',
  warning: 'border-l-amber-500',
  danger: 'border-l-red-600',
  info: 'border-l-brand-600',
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (!toasts.length) return null;

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`animate-toast pointer-events-auto bg-ink text-white px-4 py-3 rounded-xl shadow-lg border-l-4 flex items-start justify-between gap-3 ${BORDER_MAP[t.type] || BORDER_MAP.info}`}
        >
          <div className="min-w-0">
            <div className="text-sm font-semibold leading-snug">{t.title}</div>
            {t.message && <div className="text-xs text-neutral-300 mt-0.5">{t.message}</div>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-neutral-400 hover:text-white transition p-0.5"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
