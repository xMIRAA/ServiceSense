export function formatLKR(amount) {
  const num = Number(amount) || 0;
  const prefix = num < 0 ? '- LKR ' : 'LKR ';
  return prefix + Math.abs(Math.round(num)).toLocaleString('en-LK');
}

export function getInitials(name = 'EE') {
  const parts = String(name).trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase();
}

export function calculatePricing(subtotal, applyLoyalty = true) {
  const discount = applyLoyalty && subtotal >= 12000 ? 1500 : 0;
  const net = Math.max(0, subtotal - discount);
  const vat = Math.round(net * 0.08);
  const total = net + vat;
  return { subtotal, discount, net, vat, total };
}

/** Today's date in Sri Lanka as YYYY-MM-DD, plus an optional number of days. */
export function getToday(addDays = 0) {
  const date = new Date(Date.now() + addDays * 24 * 60 * 60 * 1000);
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' });
}

/** '2027-01-01' -> '1 Jan' */
export function formatShortDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

/** '01:30 PM' -> 810 (minutes after midnight) */
export function toMinutes(clock) {
  const [, hours, minutes, half] = /^(\d+):(\d+) (AM|PM)$/.exec(clock);
  return (Number(hours) % 12) * 60 + Number(minutes) + (half === 'PM' ? 720 : 0);
}

export function getRelativeDaysLabel(dateStr) {
  const today = new Date(`${getToday()}T00:00:00`);
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 'Upcoming';
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return `In ${diffDays} days`;
}
