// Dates are plain YYYY-MM-DD strings in the business's own time zone.
import { SCHEDULE } from '../src/pricing.mjs';

export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: SCHEDULE.timeZone }).format(now);
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const weekday = (d) => new Date(d + 'T00:00:00Z').getUTCDay();
export const isDate = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z')) && addDays(d, 0) === d;

/** Local wall-clock time to a UTC timestamp in ms, correct across daylight saving. */
export function toUtc(date, time) {
  const guess = Date.parse(`${date}T${time}:00Z`);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: SCHEDULE.timeZone, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(guess).map((x) => [x.type, x.value]));
  const shown = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
  return guess - (shown - guess);
}
export function openDates(now) {
  const t = today(now), out = [];
  for (let i = SCHEDULE.leadDays; i <= SCHEDULE.horizonDays; i++) {
    const d = addDays(t, i);
    if (!SCHEDULE.closedWeekdays.includes(weekday(d))) out.push(d);
  }
  return out;
}
