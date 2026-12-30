import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  SERVICE_BAYS,
  SERVICE_PACKAGES,
  TECH_CHECKLIST_TEMPLATE,
  QA_CHECKLIST_TEMPLATE,
  createInitialState,
} from '../data/seedData';
import { calculatePricing } from '../utils/formatters';

const DATA_STORAGE_KEY = 'expert_engines_react_data_v3';
const SESSION_KEY = 'expert_engines_react_session_v3';

const AppContext = createContext(null);

function loadPersistedData() {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...createInitialState(), ...parsed };
    }
  } catch (err) {
    console.warn('Could not read persisted data:', err);
  }
  return createInitialState();
}

function loadPersistedSession() {
  try {
    const localSession = localStorage.getItem(SESSION_KEY);
    if (localSession) return JSON.parse(localSession);
    const tabSession = sessionStorage.getItem(SESSION_KEY);
    if (tabSession) return JSON.parse(tabSession);
  } catch (err) {
    console.warn('Could not read persisted session:', err);
  }
  return null;
}

function getDefaultRouteForRole(role) {
  if (role === 'admin') return 'admin-dashboard';
  if (role === 'technician') return 'technician-dashboard';
  return 'customer-dashboard';
}

export function AppProvider({ children }) {
  const [data, setData] = useState(loadPersistedData);
  const [currentUser, setCurrentUser] = useState(loadPersistedSession);
  const [activeRoute, setActiveRoute] = useState(() =>
    currentUser ? getDefaultRouteForRole(currentUser.role) : 'login'
  );
  const [selectedBookingId, setSelectedBookingId] = useState('EE-2026-0481');
  const [toasts, setToasts] = useState([]);

  // Persist domain data
  useEffect(() => {
    try {
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.warn('Could not save data:', err);
    }
  }, [data]);

  const addToast = useCallback((title, message = '', type = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushNotification = useCallback((title, message) => {
    setData((prev) => ({
      ...prev,
      notifications: [
        {
          id: `ntf-${Date.now()}`,
          title,
          message,
          time: 'Just now',
          unread: true,
        },
        ...prev.notifications,
      ].slice(0, 20),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));
  }, []);

  const persistSession = (user, rememberMe) => {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      if (user) {
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem(SESSION_KEY, JSON.stringify(user));
      }
    } catch (err) {
      console.warn('Session storage error:', err);
    }
  };

  /**
   * Unified authentication: resolves user & role strictly from the user's account record.
   * No role input is accepted from the login form.
   */
  const login = useCallback(
    ({ identifier, password, rememberMe = true }) => {
      const cleanId = (identifier || '').trim().toLowerCase();
      const matched = data.users.find(
        (u) =>
          u.email.toLowerCase() === cleanId ||
          u.username.toLowerCase() === cleanId ||
          (u.aliases || []).some((a) => a.toLowerCase() === cleanId)
      );

      if (!matched) {
        return {
          error:
            'Account not found. Try customer@example.com, admin@example.com, or technician@example.com.',
        };
      }

      if (password !== matched.password) {
        return { error: 'Incorrect password. Demo password is "demo1234".' };
      }

      const sessionUser = {
        id: matched.id,
        name: matched.name,
        email: matched.email,
        role: matched.role,
        loyaltyPoints: matched.loyaltyPoints,
        loyaltySaved: matched.loyaltySaved,
      };

      setCurrentUser(sessionUser);
      persistSession(sessionUser, rememberMe);
      setActiveRoute(getDefaultRouteForRole(sessionUser.role));

      const roleLabel =
        sessionUser.role === 'admin'
          ? 'Admin Portal'
          : sessionUser.role === 'technician'
            ? 'Technician & QA Portal'
            : 'Customer Portal';
      addToast(`Welcome back, ${sessionUser.name}`, `Signed into ${roleLabel}.`, 'success');
      return { user: sessionUser };
    },
    [data.users, addToast]
  );

  /**
   * Registration always creates a standard Customer account (never exposes role selection).
   */
  const register = useCallback(
    ({ name, email, password }) => {
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanName = (name || '').trim();
      if (!cleanName || !cleanEmail || !password) {
        return { error: 'Please complete all required fields.' };
      }
      const exists = data.users.some((u) => u.email.toLowerCase() === cleanEmail);
      if (exists) {
        return { error: 'An account with this email already exists. Please log in.' };
      }

      const newUser = {
        id: `usr-${Date.now()}`,
        name: cleanName,
        username: cleanEmail.split('@')[0],
        email: cleanEmail,
        aliases: [],
        password,
        role: 'customer',
        loyaltyPoints: 500,
        loyaltySaved: 0,
      };

      setData((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        notifications: [
          {
            id: `ntf-${Date.now()}`,
            title: 'Welcome to Expert_Engines!',
            message: `Account created for ${newUser.name}. 500 starter loyalty points added.`,
            time: 'Just now',
            unread: true,
          },
          ...prev.notifications,
        ],
      }));

      const sessionUser = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: 'customer',
        loyaltyPoints: 500,
        loyaltySaved: 0,
      };
      setCurrentUser(sessionUser);
      persistSession(sessionUser, true);
      setActiveRoute('customer-dashboard');
      addToast('Account Created', `Welcome to Expert_Engines, ${newUser.name}!`, 'success');
      return { user: sessionUser };
    },
    [data.users, addToast]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    persistSession(null, true);
    setActiveRoute('login');
    addToast('Signed Out', 'You have been signed out of Expert_Engines.', 'info');
  }, [addToast]);

  const navigate = useCallback((route, bookingId) => {
    if (bookingId) setSelectedBookingId(bookingId);
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updateDraft = useCallback((patch) => {
    setData((prev) => ({
      ...prev,
      bookingDraft: { ...prev.bookingDraft, ...patch },
    }));
  }, []);

  const addVehicle = useCallback(
    (vehicleInput) => {
      const newVehicle = {
        id: `veh-${Date.now()}`,
        name: vehicleInput.name.trim(),
        plate: vehicleInput.plate.trim().toUpperCase(),
        fuelType: vehicleInput.fuelType,
        odometer: Number(vehicleInput.odometer) || 0,
        drivingHabit: vehicleInput.drivingHabit,
        status: Number(vehicleInput.odometer) >= 45000 ? 'Service Due' : 'Healthy',
      };
      setData((prev) => ({
        ...prev,
        vehicles: [...prev.vehicles, newVehicle],
      }));
      pushNotification(
        'Vehicle Added to Garage',
        `${newVehicle.name} (${newVehicle.plate}) is now tracked by AI Service Recommendations.`
      );
      addToast('Vehicle Added', `${newVehicle.name} registered in My Garage.`, 'success');
      return newVehicle;
    },
    [pushNotification, addToast]
  );

  const updateVehicleOdometer = useCallback(
    (vehicleId, odometer) => {
      const km = Number(odometer);
      setData((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === vehicleId
            ? { ...v, odometer: km, status: km >= 45000 ? 'Service Due' : 'Healthy' }
            : v
        ),
      }));
      pushNotification(
        'Odometer Updated',
        `Vehicle mileage updated to ${km.toLocaleString()} km. AI recommendations refreshed.`
      );
      addToast('Mileage Updated', 'AI recommendations recalculated automatically.', 'success');
    },
    [pushNotification, addToast]
  );

  const createBooking = useCallback(() => {
    const draft = data.bookingDraft;
    const vehicle = data.vehicles.find((v) => v.id === draft.vehicleId) || data.vehicles[0];
    const pkg = SERVICE_PACKAGES.find((p) => p.id === draft.packageId) || SERVICE_PACKAGES[0];
    const bayObj = SERVICE_BAYS.find((b) => b.name === draft.bay) || SERVICE_BAYS[0];

    const hasConflict = data.bookings.some(
      (b) =>
        b.bay === draft.bay &&
        b.date === draft.date &&
        b.time === draft.time &&
        b.status !== 'Completed' &&
        b.status !== 'Cancelled'
    );
    if (hasConflict) {
      return {
        error: 'That time slot is already reserved for the selected bay. Please choose another slot.',
      };
    }

    const nextSeq = 486 + Math.max(0, data.bookings.length - 4);
    const id = `EE-2026-0${nextSeq}`;
    const pricing = calculatePricing(pkg.price, true);

    const newBooking = {
      id,
      invoiceId: `INV-${id}`,
      customerName: currentUser?.name || 'Lumini Peiris',
      customerEmail: currentUser?.email || 'customer@example.com',
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      plate: vehicle.plate,
      packageId: pkg.id,
      serviceName: pkg.name,
      date: draft.date,
      time: draft.time,
      bay: draft.bay,
      technician: bayObj.defaultTech,
      status: 'Assigned',
      paymentMethod: draft.paymentMethod,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      vat: pricing.vat,
      total: pricing.total,
      notes: (draft.notes || '').trim() || 'Standard customer booking — full walk-around check.',
      techTasks: TECH_CHECKLIST_TEMPLATE.map((label) => ({ label, done: false })),
      qaChecks: QA_CHECKLIST_TEMPLATE.map((label, idx) => ({
        id: idx + 1,
        label,
        status: 'Pending',
      })),
      inspectorNotes: 'Scheduled for bay service & 10-point QA sign-off.',
    };

    const earnedPoints = Math.round(pricing.total / 100);

    setData((prev) => ({
      ...prev,
      bookings: [newBooking, ...prev.bookings],
      extraWeeklyRevenue: (prev.extraWeeklyRevenue || 0) + pricing.net,
      bookingDraft: { ...prev.bookingDraft, notes: '' },
      users: prev.users.map((u) =>
        u.id === currentUser?.id
          ? {
              ...u,
              loyaltyPoints: (u.loyaltyPoints || 0) + earnedPoints,
              loyaltySaved: (u.loyaltySaved || 0) + pricing.discount,
            }
          : u
      ),
    }));

    if (currentUser) {
      const updatedUser = {
        ...currentUser,
        loyaltyPoints: (currentUser.loyaltyPoints || 0) + earnedPoints,
        loyaltySaved: (currentUser.loyaltySaved || 0) + pricing.discount,
      };
      setCurrentUser(updatedUser);
      persistSession(updatedUser, Boolean(localStorage.getItem(SESSION_KEY)));
    }

    setSelectedBookingId(newBooking.id);
    setActiveRoute('booking-confirmation');
    pushNotification(
      'Booking Confirmed!',
      `${newBooking.id} (${pkg.name}) reserved for ${vehicle.name} on ${draft.date} at ${draft.time}.`
    );
    addToast('Booking Confirmed', `Reference ${newBooking.id} created.`, 'success');
    return { booking: newBooking };
  }, [data, currentUser, pushNotification, addToast]);

  const updateBooking = useCallback(
    (bookingId, patch, notifTitle, notifMessage) => {
      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === bookingId ? { ...b, ...patch } : b)),
      }));
      if (notifTitle && notifMessage) {
        pushNotification(notifTitle, notifMessage);
      }
    },
    [pushNotification]
  );

  const toggleTechTask = useCallback((bookingId, taskIndex) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        const techTasks = b.techTasks.map((t, idx) =>
          idx === taskIndex ? { ...t, done: !t.done } : t
        );
        return { ...b, techTasks };
      }),
    }));
  }, []);

  const moveBookingToInProgress = useCallback(
    (bookingId) => {
      updateBooking(
        bookingId,
        { status: 'In Progress' },
        'Service Started',
        `${bookingId} moved to In Progress in the service bay.`
      );
      addToast('Job Started', `${bookingId} is now In Progress.`, 'success');
    },
    [updateBooking, addToast]
  );

  const moveBookingToQA = useCallback(
    (bookingId) => {
      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: 'QA Review',
                techTasks: b.techTasks.map((t) => ({ ...t, done: true })),
              }
            : b
        ),
      }));
      setSelectedBookingId(bookingId);
      pushNotification(
        'Moved to QA Review',
        `${bookingId} completed bay tasks and entered 10-point QA sign-off.`
      );
      addToast('Moved to QA Review', `${bookingId} ready for 10-point QA inspection.`, 'success');
    },
    [pushNotification, addToast]
  );

  const updateQACheckpoint = useCallback((bookingId, checkpointId, status) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        const qaChecks = b.qaChecks.map((cp) =>
          cp.id === checkpointId ? { ...cp, status } : cp
        );
        return { ...b, qaChecks };
      }),
    }));
  }, []);

  const updateQANotes = useCallback((bookingId, inspectorNotes) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, inspectorNotes } : b
      ),
    }));
  }, []);

  const approveAndReleaseQA = useCallback(
    (bookingId) => {
      const booking = data.bookings.find((b) => b.id === bookingId);
      if (!booking) return { error: 'Booking not found.' };

      const incompleteTasks = booking.techTasks.filter((t) => !t.done).length;
      if (incompleteTasks > 0) {
        return {
          error: `Complete all ${booking.techTasks.length} bay service tasks before release (${incompleteTasks} remaining).`,
        };
      }

      const flagged = booking.qaChecks.filter((c) => c.status === 'Flag').length;
      if (flagged > 0) {
        return {
          error: `Cannot release vehicle while ${flagged} QA checkpoint(s) are flagged.`,
        };
      }

      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: 'Completed',
                qaChecks: b.qaChecks.map((c) => ({ ...c, status: 'Pass' })),
              }
            : b
        ),
      }));

      pushNotification(
        'QA Approved & Vehicle Released',
        `${booking.id} (${booking.vehicleName}) passed 10/10 QA inspection and is ready for pickup.`
      );
      addToast('Vehicle Released', `${booking.id} marked Completed across all portals.`, 'success');
      return { booking };
    },
    [data.bookings, pushNotification, addToast]
  );

  const returnQAForRework = useCallback(
    (bookingId) => {
      const booking = data.bookings.find((b) => b.id === bookingId);
      if (!booking) return;
      const reworkNote = booking.inspectorNotes
        ? `Rework Note: ${booking.inspectorNotes}`
        : 'Returned to bay for corrective rework.';
      updateBooking(
        bookingId,
        { status: 'In Progress', notes: reworkNote },
        'Returned for Rework',
        `${booking.id} moved back to In Progress for technician rework.`
      );
      addToast('Returned to Service Queue', `${booking.id} reopened as In Progress.`, 'warning');
    },
    [data.bookings, updateBooking, addToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialState();
    setData(fresh);
    setSelectedBookingId('EE-2026-0481');
    addToast('Demo Data Reset', 'All bookings, vehicles, and checklists restored.', 'info');
  }, [addToast]);

  const selectedBooking = useMemo(
    () => data.bookings.find((b) => b.id === selectedBookingId) || data.bookings[0],
    [data.bookings, selectedBookingId]
  );

  const pendingQACount = useMemo(
    () => data.bookings.filter((b) => b.status === 'QA Review').length,
    [data.bookings]
  );

  const value = {
    data,
    currentUser,
    activeRoute,
    selectedBookingId,
    selectedBooking,
    pendingQACount,
    toasts,
    setSelectedBookingId,
    login,
    register,
    logout,
    navigate,
    updateDraft,
    addVehicle,
    updateVehicleOdometer,
    createBooking,
    updateBooking,
    toggleTechTask,
    moveBookingToInProgress,
    moveBookingToQA,
    updateQACheckpoint,
    updateQANotes,
    approveAndReleaseQA,
    returnQAForRework,
    markAllNotificationsRead,
    resetDemoData,
    addToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
