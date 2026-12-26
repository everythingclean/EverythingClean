// Google Calendar through a service account. Off until three secrets are set:
// GOOGLE_CALENDAR_ID, GOOGLE_SA_EMAIL, GOOGLE_SA_KEY.
import { SCHEDULE } from '../src/pricing.mjs';

export const calendarOn = (env) => Boolean(env.GOOGLE_CALENDAR_ID && env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY);
const b64 = (x) => btoa(typeof x === 'string' ? x : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function token(env) {
  const pem = env.GOOGLE_SA_KEY.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/[^A-Za-z0-9+/=]/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const body = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({
    iss: env.GOOGLE_SA_EMAIL, scope: 'https://www.googleapis.com/auth/calendar', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3000 }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', signal: AbortSignal.timeout(6000),
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${body}.${b64(sig)}` }) });
  if (!r.ok) throw new Error(`Google sign-in ${r.status}`);
  return (await r.json()).access_token;
}
async function call(env, method, path, body) {
  const r = await fetch('https://www.googleapis.com/calendar/v3' + path, { method, signal: AbortSignal.timeout(6000),
    headers: { Authorization: `Bearer ${await token(env)}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  if (method === 'DELETE' && (r.status === 404 || r.status === 410)) return null;
  if (!r.ok) throw new Error(`Google Calendar ${r.status}`);
  return r.status === 204 ? null : r.json();
}
const events = (env) => `/calendars/${encodeURIComponent(env.GOOGLE_CALENDAR_ID)}/events`;

/** Busy ranges as [startMs, endMs]. */
export async function busyTimes(env, fromMs, toMs) {
  const r = await call(env, 'POST', '/freeBusy', { timeMin: new Date(fromMs).toISOString(), timeMax: new Date(toMs).toISOString(), items: [{ id: env.GOOGLE_CALENDAR_ID }] });
  const cal = r.calendars?.[env.GOOGLE_CALENDAR_ID];
  if (!cal || cal.errors) throw new Error('Google Calendar is not shared with the service account');
  return cal.busy.map((b) => [Date.parse(b.start), Date.parse(b.end)]);
}
export async function addEvent(env, { summary, description, location, date, start, end }) {
  const at = (t) => ({ dateTime: `${date}T${t}:00`, timeZone: SCHEDULE.timeZone });
  // "transparent": the database already holds the slot, so the event must not block a second crew.
  return (await call(env, 'POST', events(env), { summary, description, location, start: at(start), end: at(end), transparency: 'transparent' })).id;
}
export const renameEvent = (env, id, summary) => call(env, 'PATCH', `${events(env)}/${encodeURIComponent(id)}`, { summary });
export const removeEvent = (env, id) => call(env, 'DELETE', `${events(env)}/${encodeURIComponent(id)}`);
