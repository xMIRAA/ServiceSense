import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, getToken, saveToken } from '../utils/api';
import { getToday } from '../utils/formatters';

const REFRESH_MS = 15000;
const NOTES_SAVE_DELAY_MS = 700;

// Older versions kept everything, including passwords, in the browser. Remove that.
['expert_engines_react_data_v3', 'expert_engines_react_session_v3'].forEach((key) => {
  localStorage.removeItem(key);
  sessionStorage.removeItem(key);
});

const DRIVING_LABELS = {
  City: 'Mostly City Driving',
  Highway: 'Highway Commute',
  Mixed: 'Mixed Daily',
};

const AppContext = createContext(null);

function createEmptyData() {
  return {
    vehicles: [],
    bookings: [],
    notifications: [],
    technicians: [],
    bookingDraft: {
      vehicleId: '',
      bay: 'Colombo Flagship - Bay 01',
      packageId: 'pkg-full-service',
      date: getToday(1),
      time: '10:00 AM',
      paymentMethod: 'LankaQR / Pay at Bay',
      notes: '',
    },
  };
}

function toVehicle(car) {
  return {
    id: car.id,
    name: `${car.make} ${car.model} ${car.year}`,
    plate: car.plate_number,
    fuelType: car.fuel_type || 'Fuel type not set',
    odometer: car.odometer_km,
    drivingHabit: DRIVING_LABELS[car.driving_type] || '',
    status: car.odometer_km >= 45000 ? 'Service Due' : 'Healthy',
    car,
  };
}

function toNotification(n) {
  return {
    ...n,
    time: new Date(n.createdAt).toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' }),
  };
}

function getDefaultRouteForRole(role) {
  if (role === 'admin') return 'admin-dashboard';
  if (role === 'technician') return 'technician-dashboard';
  return 'customer-dashboard';
}

/** Loads everything the signed-in person is allowed to see. */
async function loadAll(role) {
  const [bookings, notifications, cars, technicians] = await Promise.all([
    api('/bookings'),
    api('/notifications'),
    role === 'customer' ? api('/cars') : [],
    role === 'admin' ? api('/technicians') : [],
  ]);
  return {
    bookings,
    notifications: notifications.map(toNotification),
    vehicles: cars.map(toVehicle),
    technicians,
  };
}

export function AppProvider({ children }) {
  const [data, setData] = useState(createEmptyData);
  const [account, setAccount] = useState(null);
  const [starting, setStarting] = useState(() => Boolean(getToken()));
  const [activeRoute, setActiveRoute] = useState('login');
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [toasts, setToasts] = useState([]);
  const pendingSaves = useRef(0); // while saving, a refresh must not put old values back
  const saveQueue = useRef(Promise.resolve()); // saves go one by one, so quick clicks stay in order
  const notesTimer = useRef(null);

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

  const signOut = useCallback(() => {
    clearTimeout(notesTimer.current);
    notesTimer.current = null;
    saveToken(null);
    setAccount(null);
    setData(createEmptyData());
    setSelectedBookingId(null);
    setActiveRoute('login');
  }, []);

  /** Shows a clear message for a failed action. An expired login goes back to the login page. */
  const handleError = useCallback(
    (title, error) => {
      if (error.status === 401 && getToken()) {
        signOut();
        addToast('Please log in again', 'Your login has expired.', 'warning');
      } else {
        addToast(title, error.message, 'warning');
      }
    },
    [addToast, signOut]
  );

  const openAccount = useCallback(async (user) => {
    const loaded = await loadAll(user.role);
    setData((prev) => ({ ...prev, ...loaded }));
    setAccount(user);
    setActiveRoute(getDefaultRouteForRole(user.role));
  }, []);

  // After a page refresh, continue with the saved login.
  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then(openAccount)
      .catch((error) => handleError('Could not load your account', error))
      .finally(() => setStarting(false));
  }, [openAccount, handleError]);

  const refresh = useCallback(async () => {
    if (!account || pendingSaves.current > 0 || notesTimer.current) return;
    const token = getToken();
    const loaded = await loadAll(account.role);
    if (pendingSaves.current > 0 || notesTimer.current || getToken() !== token) return;
    setData((prev) => ({ ...prev, ...loaded }));
  }, [account]);

  // Bring in changes made by other people.
  useEffect(() => {
    if (!account) return undefined;
    const update = () => {
      if (document.hidden) return;
      refresh().catch((error) => {
        if (error.status === 401) handleError('', error);
      });
    };
    const timer = setInterval(update, REFRESH_MS);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('focus', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('focus', update);
    };
  }, [account, refresh, handleError]);

  const login = useCallback(
    async ({ email, password, rememberMe = true }) => {
      try {
        const res = await api('/auth/login', { method: 'POST', body: { email, password } });
        saveToken(res.token, rememberMe);
        await openAccount(res.user);
        addToast(`Welcome, ${res.user.name}`, 'You are signed in.', 'success');
        return {};
      } catch (error) {
        saveToken(null);
        return { error: error.message };
      }
    },
    [openAccount, addToast]
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      try {
        await api('/auth/register', { method: 'POST', body: { name, email, password } });
      } catch (error) {
        return { error: error.message };
      }
      return login({ email, password });
    },
    [login]
  );

  const logout = useCallback(() => {
    signOut();
    addToast('Signed Out', 'You have been signed out of Expert_Engines.', 'info');
  }, [signOut, addToast]);

  const navigate = useCallback((route, bookingId) => {
    if (bookingId) setSelectedBookingId(bookingId);
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updateDraft = useCallback((patch) => {
    setData((prev) => ({ ...prev, bookingDraft: { ...prev.bookingDraft, ...patch } }));
  }, []);

  const addVehicle = useCallback(
    async (form) => {
      try {
        const car = await api('/cars', {
          method: 'POST',
          body: {
            make: form.make,
            model: form.model,
            year: Number(form.year),
            plate_number: form.plate.trim().toUpperCase(),
            fuel_type: form.fuelType,
            odometer_km: Math.round(Number(form.odometer)),
            driving_type: form.drivingType,
          },
        });
        const vehicle = toVehicle(car);
        setData((prev) => ({ ...prev, vehicles: [vehicle, ...prev.vehicles] }));
        addToast('Vehicle Added', `${vehicle.name} registered in My Garage.`, 'success');
        return true;
      } catch (error) {
        handleError('Could not add the vehicle', error);
        return false;
      }
    },
    [addToast, handleError]
  );

  const updateVehicleOdometer = useCallback(
    async (vehicle, odometer) => {
      try {
        const { id, user_id: owner, created_at: created, ...details } = vehicle.car;
        const car = await api(`/cars/${id}`, {
          method: 'PUT',
          body: { ...details, odometer_km: Math.round(Number(odometer)) },
        });
        setData((prev) => ({
          ...prev,
          vehicles: prev.vehicles.map((v) => (v.id === id ? toVehicle(car) : v)),
        }));
        addToast('Mileage Updated', 'Your recommendations are being checked again.', 'success');
        return true;
      } catch (error) {
        handleError('Could not update the mileage', error);
        return false;
      }
    },
    [addToast, handleError]
  );

  const createBooking = useCallback(
    async (carId) => {
      const { packageId, bay, date, time, paymentMethod, notes } = data.bookingDraft;
      try {
        const booking = await api('/bookings', {
          method: 'POST',
          body: { carId, packageId, bay, date, time, paymentMethod, notes },
        });
        setData((prev) => ({
          ...prev,
          bookings: [booking, ...prev.bookings],
          bookingDraft: { ...prev.bookingDraft, notes: '' },
        }));
        navigate('booking-confirmation', booking.id);
        addToast('Booking Confirmed', `Reference ${booking.id} created.`, 'success');
        refresh().catch(() => {}); // brings in the new notification
        return true;
      } catch (error) {
        handleError('Booking not made', error);
        return false;
      }
    },
    [data.bookingDraft, navigate, addToast, handleError, refresh]
  );

  const showBooking = useCallback((booking) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === booking.id ? booking : b)),
    }));
  }, []);

  /** Saves a staff change. Returns the saved booking, or null if it failed. */
  const updateBooking = useCallback(
    async (bookingId, changes) => {
      pendingSaves.current += 1;
      let saved = null;
      let failure = null;
      const save = saveQueue.current.then(() =>
        api(`/bookings/${bookingId}`, { method: 'PATCH', body: changes })
      );
      saveQueue.current = save.catch(() => {});
      try {
        saved = await save;
      } catch (error) {
        failure = error;
      }
      pendingSaves.current -= 1;
      if (failure) {
        handleError('Change not saved', failure);
        refresh().catch(() => {}); // show what is really saved
      }
      return saved;
    },
    [handleError, refresh]
  );

  /** Like updateBooking, but also shows the saved result and a message. */
  const changeBooking = useCallback(
    async (bookingId, changes, title, message) => {
      const saved = await updateBooking(bookingId, changes);
      if (!saved) return false;
      showBooking(saved);
      addToast(title, message, 'success');
      return true;
    },
    [updateBooking, showBooking, addToast]
  );

  /** Admin only: makes a login for a new technician. */
  const addTechnician = useCallback(
    async ({ name, email, password, bay }) => {
      try {
        const { user } = await api('/technicians', { method: 'POST', body: { name, email, password, bay } });
        setData((prev) => ({
          ...prev,
          technicians: [...prev.technicians, user].sort((a, b) => a.name.localeCompare(b.name)),
        }));
        addToast('Technician Added', `${user.name} can log in now.`, 'success');
        return {};
      } catch (error) {
        if (error.status === 401) handleError('', error);
        return { error: error.message };
      }
    },
    [addToast, handleError]
  );

  /** Admin only: moves a technician to another branch. */
  const moveTechnician = useCallback(
    async (technician, bay) => {
      try {
        const saved = await api(`/technicians/${technician.id}`, { method: 'PATCH', body: { bay } });
        setData((prev) => ({
          ...prev,
          technicians: prev.technicians.map((t) => (t.id === saved.id ? saved : t)),
        }));
        addToast('Branch Saved', `${saved.name} works at ${saved.bay}.`, 'success');
      } catch (error) {
        handleError('Branch not saved', error);
      }
    },
    [addToast, handleError]
  );

  const toggleTechTask = useCallback(
    (booking, taskIndex) => {
      const techTasks = booking.techTasks.map((t, i) => (i === taskIndex ? { ...t, done: !t.done } : t));
      showBooking({ ...booking, techTasks });
      updateBooking(booking.id, { techTasks: techTasks.map((t) => t.done) });
    },
    [showBooking, updateBooking]
  );

  const updateQACheckpoint = useCallback(
    (booking, checkpointId, status) => {
      const qaChecks = booking.qaChecks.map((c) => (c.id === checkpointId ? { ...c, status } : c));
      showBooking({ ...booking, qaChecks });
      updateBooking(booking.id, { qaChecks: qaChecks.map((c) => c.status) });
    },
    [showBooking, updateBooking]
  );

  /** Shows the typed notes at once, and saves them when typing pauses. */
  const updateQANotes = useCallback(
    (booking, inspectorNotes) => {
      showBooking({ ...booking, inspectorNotes });
      clearTimeout(notesTimer.current);
      notesTimer.current = setTimeout(() => {
        notesTimer.current = null;
        updateBooking(booking.id, { inspectorNotes });
      }, NOTES_SAVE_DELAY_MS);
    },
    [showBooking, updateBooking]
  );

  const moveBookingToInProgress = useCallback(
    (id) => changeBooking(id, { status: 'In Progress' }, 'Job Started', `${id} is now In Progress.`),
    [changeBooking]
  );

  const moveBookingToQA = useCallback(
    (booking) => {
      setSelectedBookingId(booking.id);
      return changeBooking(
        booking.id,
        { status: 'QA Review' },
        'Moved to QA Review',
        `${booking.id} is ready for the 10-point QA inspection.`
      );
    },
    [changeBooking]
  );

  const approveAndReleaseQA = useCallback(
    (id) => changeBooking(id, { status: 'Completed' }, 'Vehicle Released', `${id} is completed.`),
    [changeBooking]
  );

  const returnQAForRework = useCallback(
    (booking) =>
      changeBooking(
        booking.id,
        {
          status: 'In Progress',
          notes: booking.inspectorNotes
            ? `Rework Note: ${booking.inspectorNotes}`.slice(0, 1000)
            : 'Returned to bay for corrective rework.',
        },
        'Returned to Service Queue',
        `${booking.id} reopened as In Progress.`
      ),
    [changeBooking]
  );

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await api('/notifications/read', { method: 'POST' });
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
      }));
    } catch (error) {
      handleError('Could not update notifications', error);
    }
  }, [handleError]);

  // Points: 500 to start, plus 1 for every LKR 100 of bookings that were not cancelled.
  const currentUser = useMemo(() => {
    if (!account) return null;
    const counted = data.bookings.filter((b) => b.status !== 'Cancelled');
    return {
      ...account,
      loyaltyPoints: 500 + counted.reduce((sum, b) => sum + Math.round(b.total / 100), 0),
      loyaltySaved: counted.reduce((sum, b) => sum + b.discount, 0),
    };
  }, [account, data.bookings]);

  const selectedBooking = useMemo(
    () =>
      data.bookings.find((b) => b.id === selectedBookingId) ||
      data.bookings.find((b) => b.status === 'QA Review') ||
      data.bookings[0],
    [data.bookings, selectedBookingId]
  );

  const pendingQACount = useMemo(
    () => data.bookings.filter((b) => b.status === 'QA Review').length,
    [data.bookings]
  );

  const value = {
    data,
    currentUser,
    starting,
    activeRoute,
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
    changeBooking,
    addTechnician,
    moveTechnician,
    toggleTechTask,
    moveBookingToInProgress,
    moveBookingToQA,
    updateQACheckpoint,
    updateQANotes,
    approveAndReleaseQA,
    returnQAForRework,
    markAllNotificationsRead,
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
