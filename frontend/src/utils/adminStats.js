const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Money from this week's services (Monday to Sunday, by service date), without VAT and without cancelled bookings. */
export function getWeeklyRevenue(bookings, today) {
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  const monday = addDays(today, -weekday);
  const amountOn = (date) =>
    bookings
      .filter((b) => b.date === date && b.status !== 'Cancelled')
      .reduce((sum, b) => sum + b.subtotal - b.discount, 0);

  const days = DAYS.map((day, i) => ({ day, amount: amountOn(addDays(monday, i)) }));
  const total = days.reduce((sum, d) => sum + d.amount, 0);
  const lastWeek = DAYS.reduce((sum, _, i) => sum + amountOn(addDays(monday, i - 7)), 0);
  const change = lastWeek > 0 ? Math.round(((total - lastWeek) / lastWeek) * 1000) / 10 : null;
  return { days, total, change };
}

/** How many of a bay's times are booked on one day. */
export function getBayLoad(bookings, bay, date) {
  return bookings.filter((b) => b.bay === bay && b.date === date && b.status !== 'Cancelled').length;
}
