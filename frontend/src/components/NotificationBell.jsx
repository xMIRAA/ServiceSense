import React, { useEffect, useRef, useState } from 'react';
import { Bell, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function NotificationBell() {
  const { data, markAllNotificationsRead, resetDemoData } = useApp();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const unreadCount = data.notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative w-10 h-10 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-600 hover:text-ink flex items-center justify-center transition"
        aria-label="Notifications"
      >
        <Bell className="w-[18px] h-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-neutral-200 rounded-2xl shadow-soft z-40 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
            <span className="text-sm font-bold text-ink">Notifications & Updates</span>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Mark all read
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
            {data.notifications.map((n) => (
              <div
                key={n.id}
                className={`px-4 py-3 flex items-start gap-2.5 ${n.unread ? 'bg-brand-50/60' : 'bg-white'}`}
              >
                <span
                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    n.unread ? 'bg-brand-600' : 'bg-neutral-300'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-ink">{n.title}</div>
                  <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">{n.message}</p>
                  <div className="text-[11px] text-neutral-400 mt-1">{n.time}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 py-2.5 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between">
            <span className="text-xs text-ink-muted">Live sync enabled</span>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setOpen(false);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
