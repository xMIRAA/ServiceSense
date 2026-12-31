const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Money from all the given bookings after discount, without cancelled ones. */
export function getTotalRevenue(bookings) {
  const counted = bookings.filter((b) => b.status !== 'Cancelled');
  const beforeVat = counted.reduce((sum, b) => sum + b.subtotal - b.discount, 0);
  const vat = counted.reduce((sum, b) => sum + b.vat, 0);
  return { beforeVat, withVat: beforeVat + vat };
}

/** Money from this week's services (Monday to Sunday, by service date). The daily amounts are without VAT. */
export function getWeeklyRevenue(bookings, today) {
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  const monday = addDays(today, -weekday);
  const amountOn = (date) => getTotalRevenue(bookings.filter((b) => b.date === date)).beforeVat;

  const days = DAYS.map((day, i) => ({ day, amount: amountOn(addDays(monday, i)) }));
  const total = days.reduce((sum, d) => sum + d.amount, 0);
  const lastWeek = DAYS.reduce((sum, _, i) => sum + amountOn(addDays(monday, i - 7)), 0);
  const change = lastWeek > 0 ? Math.round(((total - lastWeek) / lastWeek) * 1000) / 10 : null;
  const sunday = addDays(monday, 6);
  const { withVat } = getTotalRevenue(bookings.filter((b) => b.date >= monday && b.date <= sunday));
  return { days, total, totalWithVat: withVat, change };
}

/** True if the technician already has another open job at the same date and time. */
export function isBusy(bookings, technicianId, booking) {
  return bookings.some(
    (b) =>
      b.id !== booking.id &&
      b.technicianId === technicianId &&
      b.date === booking.date &&
      b.time === booking.time &&
      !['Completed', 'Cancelled'].includes(b.status)
  );
}

/** How many of a bay's times are booked on one day. */
export function getBayLoad(bookings, bay, date) {
  return bookings.filter((b) => b.bay === bay && b.date === date && b.status !== 'Cancelled').length;
}
