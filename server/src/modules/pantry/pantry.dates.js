const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isValidExpiryDate(value) {
  if (value === null) return true;
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** The calendar day in India. Using UTC would be a day behind until 5:30 am. */
export function kolkataDate(value = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function expiryStatus(expiryDate, now = new Date()) {
  if (expiryDate === null) return 'fine';
  const today = kolkataDate(now);
  if (expiryDate < today) return 'expired';
  const [year, month, day] = today.split('-').map(Number);
  const todayUtc = new Date(0);
  todayUtc.setUTCHours(0, 0, 0, 0);
  todayUtc.setUTCFullYear(year, month - 1, day);
  const [expiryYear, expiryMonth, expiryDay] = expiryDate.split('-').map(Number);
  const expiryUtc = new Date(0);
  expiryUtc.setUTCHours(0, 0, 0, 0);
  expiryUtc.setUTCFullYear(expiryYear, expiryMonth - 1, expiryDay);
  return expiryUtc.getTime() - todayUtc.getTime() <= 3 * DAY_MS ? 'expiring-soon' : 'fine';
}

/** Weeks are identified by their Monday. */
export function isMonday(value) {
  return value !== null && isValidExpiryDate(value) && new Date(`${value}T00:00:00Z`).getUTCDay() === 1;
}
