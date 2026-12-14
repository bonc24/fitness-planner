// All date math in UTC on YYYY-MM-DD strings, so DST never shifts a day.
export const toDate = (s: string) => new Date(s + 'T00:00:00Z');
export const fmt = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => {
  const d = toDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
};
export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const dayIndex = (s: string) => (toDate(s).getUTCDay() + 6) % 7; // Mon=0 … Sun=6
export const daysBetween = (a: string, b: string) =>
  Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);

const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const shortDate = (s: string) => {
  const d = toDate(s);
  return `${M[d.getUTCMonth()]} ${d.getUTCDate()}`;
};
export const longDate = (s: string) => `${DAY_SHORT[dayIndex(s)]}, ${shortDate(s)}`;
export const weekRange = (monday: string) => {
  const sun = addDays(monday, 6);
  const a = toDate(monday), b = toDate(sun);
  const right = a.getUTCMonth() === b.getUTCMonth() ? `${b.getUTCDate()}` : shortDate(sun);
  return `${shortDate(monday)} – ${right}, ${b.getUTCFullYear()}`;
};

export const fmtTime = (sec: number) => {
  const s = Math.round(sec);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
};
// Accepts "7:45", "7.45" or plain seconds "465".
export const parseTime = (v: string): number | null => {
  const t = v.trim();
  if (!t) return null;
  const m = t.match(/^(\d+)[:.](\d{1,2})$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

/** '18:30' → '6:30 PM' */
export const clock = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
/** '6:30 – 7:15 PM', '6:30 PM', or '' */
export const timeRange = (a?: string, b?: string) => {
  if (!a && !b) return '';
  if (a && b) {
    const [x, y] = [clock(a), clock(b)];
    return x.slice(-2) === y.slice(-2) ? `${x.slice(0, -3)} – ${y}` : `${x} – ${y}`;
  }
  return a ? clock(a) : `until ${clock(b!)}`;
};
