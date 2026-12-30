import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarPlus,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Wrench,
  LogOut,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import BrandLogo from './BrandLogo';
import NotificationBell from './NotificationBell';
import { getInitials } from '../utils/formatters';

function getNavConfigForRole(role, pendingQACount) {
  if (role === 'admin') {
    return {
      sectionTitle: 'ADMIN PORTAL',
      items: [
        {
          route: 'admin-dashboard',
          label: 'Admin Dashboard',
          icon: ShieldCheck,
        },
      ],
    };
  }

  if (role === 'technician') {
    return {
      sectionTitle: 'TECHNICIAN PORTAL',
      items: [
        {
          route: 'technician-dashboard',
          label: 'Technician Dashboard',
          icon: Wrench,
          badge: pendingQACount,
        },
      ],
    };
  }

  return {
    sectionTitle: 'CUSTOMER PORTAL',
    items: [
      { route: 'customer-dashboard', label: 'Customer Dashboard', icon: LayoutDashboard },
      { route: 'book-service', label: 'Book a Service', icon: CalendarPlus },
      { route: 'booking-confirmation', label: 'Booking Confirmation', icon: CheckCircle2 },
      { route: 'payment-receipt', label: 'Payment Receipt', icon: FileText },
    ],
  };
}

export default function AppShell({ title, subtitle, headerAction, children }) {
  const { currentUser, activeRoute, pendingQACount, navigate, logout } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navConfig = getNavConfigForRole(currentUser?.role, pendingQACount);

  return (
    <div className="min-h-screen flex bg-surface-canvas">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 bg-ink/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* White Left Sidebar matching V2 Screenshots */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-[260px] bg-white border-r border-neutral-200 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-5 border-b border-neutral-100 flex items-center justify-between">
          <BrandLogo />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3.5 py-5 overflow-y-auto">
          <div className="px-3 mb-2.5 text-[10.5px] font-bold tracking-[0.12em] text-neutral-400 uppercase">
            {navConfig.sectionTitle}
          </div>
          <div className="space-y-1">
            {navConfig.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => {
                    navigate(item.route);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition ${
                    isActive
                      ? 'bg-brand-100 text-brand-600 font-semibold'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-ink font-medium'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.badge > 0 && (
                    <span className="ml-auto px-2 py-0.5 text-[11px] font-bold rounded-full bg-brand-600 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3.5 border-t border-neutral-100 bg-neutral-50/70">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-neutral-200/80 mb-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-600 font-bold text-xs flex items-center justify-center shrink-0">
              {getInitials(currentUser?.name)}
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold text-ink truncate">
                {currentUser?.name}
              </div>
              <div className="text-[11.5px] text-ink-muted truncate">Expert_Engines</div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700 text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[260px] flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 h-[76px] bg-white border-b border-neutral-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-50"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-ink truncate">{title}</h1>
              {subtitle && (
                <p className="text-xs text-ink-muted truncate mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <NotificationBell />
            {headerAction ||
              (currentUser?.role === 'customer' && (
                <button
                  type="button"
                  onClick={() => navigate('book-service')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-semibold shadow-brand transition"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">New Service Booking</span>
                  <span className="sm:hidden">Book</span>
                </button>
              ))}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
