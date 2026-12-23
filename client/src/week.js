export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const SLOTS = ['breakfast', 'lunch', 'snack', 'dinner'];

const DAY_MS = 24 * 60 * 60 * 1000;
const toText = (date) => date.toISOString().slice(0, 10);
const fromText = (text) => new Date(`${text}T00:00:00Z`);

/** Today in India, matching how the server decides what has expired. */
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

export const addDays = (text, days) => toText(new Date(fromText(text).getTime() + days * DAY_MS));
export const dayIndex = (text) => (fromText(text).getUTCDay() + 6) % 7; // Monday is 0
export const mondayOf = (text) => addDays(text, -dayIndex(text));
export const shortDate = (text) =>
  fromText(text).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
