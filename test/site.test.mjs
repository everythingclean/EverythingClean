// Runs the real server code against an in-memory database and stand-ins for Google and Cloudflare email.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import worker from '../worker/index.mjs';
import { quote, SCHEDULE } from '../src/pricing.mjs';
import { toUtc, openDates, today, isDate } from '../worker/time.mjs';

const schema = readFileSync(new URL('../worker/schema.sql', import.meta.url), 'utf8');
function d1() {
  const db = new DatabaseSync(':memory:'); db.exec(schema);
  const stmt = (sql, args = []) => ({ bind: (...a) => stmt(sql, a), first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => db.prepare(sql).run(...args), sync: () => db.prepare(sql).run(...args) });
  return { raw: db, prepare: (s) => stmt(s), batch: async (l) => { db.exec('BEGIN'); try { l.forEach((s) => s.sync()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
let env, jobs, sent, busy, googleDown;
beforeEach(() => { env = { DB: d1(), ADMIN_PASSWORD: 'correct horse battery' }; jobs = []; sent = []; busy = []; googleDown = false; });
globalThis.fetch = async (url, o = {}) => {
  sent.push({ url: String(url), method: o.method, body: o.body });
  if (googleDown) return new Response('{}', { status: 500 });
  if (String(url).includes('/token')) return Response.json({ access_token: 't' });
  if (String(url).includes('/freeBusy')) return Response.json({ calendars: { cal: { busy } } });
  if (o.method === 'DELETE') return new Response(null, { status: 204 });
  return Response.json({ id: 'evt1' });
};
const call = async (method, path, body, headers = {}) => {
  const r = await worker.fetch(new Request(`https://x.test${path}`, { method, headers: { ...(method !== 'GET' && { Origin: 'https://x.test' }), 'CF-Connecting-IP': headers.ip || '1.1.1.1', ...headers }, body: body && JSON.stringify(body) }), env, { waitUntil: (p) => jobs.push(p) });
  await Promise.all(jobs); const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; } return { status: r.status, d, h: r.headers };
};
const day = () => openDates()[3];
const lead = (x = {}) => ({ name: 'Jo Smith', phone: '817-555-0123', service: 'standard', size: 's5', baths: '2', date: day(), arrival: 'am', ...x });
const google = () => { const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }); Object.assign(env, { GOOGLE_CALENDAR_ID: 'cal', GOOGLE_SA_EMAIL: 'a@b', GOOGLE_SA_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }).replace(/\n/g, '\\n') }); };
const signIn = async () => (await call('POST', '/api/admin/login', { password: env.ADMIN_PASSWORD })).h.get('Set-Cookie').split(';')[0];

test('prices match the approved sheet', () => {
  const q = (x) => quote({ service: 'standard', size: 's5', ...x });
  const sheet = { standard: [99, 129, 149, 169, 199, 259, 319], deep: [179, 219, 249, 279, 329, 399, 499], move: [249, 299, 339, 369, 429, 529, 629] };
  for (const [service, list] of Object.entries(sheet)) list.forEach((p, i) => assert.equal(quote({ service, size: `s${i + 1}` }).price, p));
  assert.deepEqual(['weekly', 'biweekly', 'monthly'].map((frequency) => q({ frequency }).recurring), [159, 169, 179]);
  assert.equal(q({ beds: '4', baths: '2.5' }).price, 229); // extra bedroom, half bath free
  assert.equal(quote({ service: 'standard', size: 's2', beds: '3', baths: '2' }).price, 199); // never more than the size that fits
  assert.equal(q({ addons: ['fridge', 'bogus'] }).price, 244);
  assert.equal(q({ addons: ['windows:3', 'linens:2', 'linens:9999999'] }).price, 199 + 24 + 600); // counts are capped
  assert.equal(quote({ service: 'deep', size: 's5', addons: ['baseboards', 'blinds:9'] }).price, 329); // already included
  for (const x of [{ size: 's8' }, { beds: '6+' }, { service: 'turnover' }, { service: 'luxe' }, { service: 'office' }]) assert.ok(q(x).custom);
});
test('bundles apply only when they save money', () => {
  const extra = (...addons) => { const q = quote({ service: 'standard', size: 's5', addons }); return [q.price - 199, q.bundles.join()]; };
  assert.deepEqual(extra('fridge', 'oven'), [79, 'Appliance Refresh']);
  assert.deepEqual(extra('fridge', 'oven', 'microwave'), [89, 'Kitchen Refresh']);
  assert.deepEqual(extra('garage', 'patio'), [99, 'Outdoor Refresh']);
  assert.deepEqual(extra('baseboards', 'walls', 'windows:5'), [109, 'Home Refresh']);
  assert.deepEqual(extra('windows:10'), [65, 'Window Refresh']);
  assert.deepEqual(extra('windows:8'), [64, '']); assert.deepEqual(extra('baseboards', 'walls'), [90, '']);
});
test('one discount, checked by the server', () => {
  const q = (x) => quote({ service: 'standard', size: 's5', ...x });
  assert.equal(q({ discount: 'new' }).price, 179); assert.equal(q({ discount: 'service' }).price, 179); assert.equal(q({ discount: 'free' }).price, 199);
  assert.equal(quote({ service: 'standard', size: 's1', discount: 'new' }).price, 99); // under $150
  assert.equal(q({ discount: 'new', frequency: 'weekly' }).recurring, 159); // first visit only
});
test('local time survives daylight saving', () => {
  assert.equal(new Date(toUtc('2027-01-15', '08:00')).toISOString(), '2027-01-15T14:00:00.000Z');
  assert.equal(new Date(toUtc('2027-07-15', '08:00')).toISOString(), '2027-07-15T13:00:00.000Z');
  assert.equal(new Date(toUtc('2027-03-14', '08:00')).toISOString(), '2027-03-14T13:00:00.000Z');
  assert.equal(today(new Date('2027-01-16T04:00:00Z')), '2027-01-15');
  assert.ok(!isDate('2027-02-30') && !openDates().some((d) => new Date(`${d}T00:00Z`).getUTCDay() === 0));
});
test('a booking holds the time and the server sets the price', async () => {
  const r = await call('POST', '/api/leads', lead({ estimate: 1, price: 1 }));
  assert.deepEqual([r.d.ok, r.d.held, r.d.estimate], [true, true, 199]);
  const a = await call('GET', '/api/availability?service=standard&size=s3');
  assert.deepEqual(a.d.days.find((d) => d.date === day()).open, ['pm']);
});
test('two people sending the same time: one held, both saved', async () => {
  const r = await Promise.all([1, 2].map((i) => call('POST', '/api/leads', lead(), { ip: `2.2.2.${i}` })));
  assert.equal(r.filter((x) => x.d.held).length, 1); assert.equal(r.filter((x) => x.d.slotTaken).length, 1);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) n FROM leads').get().n, 2);
});
test('a full-day job takes both windows', async () => {
  await call('POST', '/api/leads', lead({ service: 'deep', size: 's7' }));
  assert.deepEqual((await call('GET', '/api/availability?service=standard&size=s1')).d.days.find((d) => d.date === day()).open, []);
});
test('bad input is refused with a useful message', async () => {
  for (const [x, f] of [[{ name: '' }, 'name'], [{ phone: '555' }, 'phone'], [{ email: 'nope' }, 'email'], [{ service: 'x' }, 'service'], [{ size: 'zz' }, 'size'], [{ date: '2027-02-30' }, 'date'], [{ zip: 'abc' }, 'zip']]) {
    const r = await call('POST', '/api/leads', lead(x), { ip: f }); assert.equal(r.status, 422); assert.equal(r.d.field, f);
  }
  const past = await call('POST', '/api/leads', lead({ date: '2020-01-06' }), { ip: 'p' }); assert.equal(past.d.held, false);
  assert.equal((await call('POST', '/api/leads', lead(), { Origin: 'https://evil.test' })).status, 403);
  assert.equal((await call('POST', '/api/leads', lead({ message: 'x'.repeat(13000) }))).status, 400);
  await call('POST', '/api/leads', lead({ website: 'spam' })); assert.equal(env.DB.raw.prepare("SELECT COUNT(*) n FROM leads WHERE message IS NULL AND date > '2021'").get().n, 0);
});
test('repeat senders are slowed down', async () => {
  let last; for (let i = 0; i < 7; i++) last = await call('POST', '/api/leads', lead({ date: '', arrival: '' })); assert.equal(last.status, 429);
});
test('dashboard is locked without the password', async () => {
  for (const c of ['', 'ec_admin=99999999999999.' + 'a'.repeat(64)]) assert.equal((await call('GET', '/api/admin/leads', undefined, { Cookie: c })).status, 401);
  assert.equal((await call('POST', '/api/admin/login', { password: 'wrong' })).status, 401);
  const cookie = await signIn(); assert.equal((await call('GET', '/api/admin/leads', undefined, { Cookie: cookie })).status, 200);
  env.ADMIN_PASSWORD = 'a different password'; assert.equal((await call('GET', '/api/admin/leads', undefined, { Cookie: cookie })).status, 401);
  env.ADMIN_PASSWORD = 'short'; assert.equal((await call('POST', '/api/admin/login', { password: 'short' })).status, 503);
});
test('password guessing is cut off', async () => { let r; for (let i = 0; i < 9; i++) r = await call('POST', '/api/admin/login', { password: 'no' }); assert.equal(r.status, 429); });
test('Google Calendar: busy time blocks, booking adds, losing the job removes', async () => {
  google(); busy = [{ start: new Date(toUtc(day(), '13:00')).toISOString(), end: new Date(toUtc(day(), '14:00')).toISOString() }];
  assert.deepEqual((await call('GET', '/api/availability?service=standard&size=s3')).d.days.find((d) => d.date === day()).open, ['am']);
  const { d } = await call('POST', '/api/leads', lead());
  const ev = JSON.parse(sent.find((s) => s.url.endsWith('/events')).body);
  assert.equal(ev.start.dateTime, `${day()}T08:00:00`); assert.equal(ev.start.timeZone, SCHEDULE.timeZone);
  const Cookie = await signIn(); await call('PATCH', `/api/admin/leads/${d.id}`, { status: 'booked' }, { Cookie });
  assert.ok(!JSON.parse(sent.findLast((s) => s.method === 'PATCH').body).summary.startsWith('To confirm'));
  await call('PATCH', `/api/admin/leads/${d.id}`, { status: 'lost' }, { Cookie });
  assert.ok(sent.some((s) => s.method === 'DELETE')); assert.equal(env.DB.raw.prepare('SELECT COUNT(*) n FROM slot_holds').get().n, 0);
});
test('if Google and email are down, the lead is still saved and flagged', async () => {
  google(); Object.assign(env, { EMAIL: { send: async () => { throw Object.assign(new Error('no'), { code: 'E_TEST' }); } }, ALERT_EMAIL: 'o@x.co' }); googleDown = true;
  const r = await call('POST', '/api/leads', lead()); assert.equal(r.d.ok, true);
  assert.match(env.DB.raw.prepare('SELECT sync_note s FROM leads').get().s, /Google.*Alert email to o@x.co: E_TEST/);
});
test('the alert email carries everything the customer sent', async () => {
  const out = []; Object.assign(env, { EMAIL: { send: async (m) => { if (m.to === 'bad@x.co') throw Object.assign(new Error('no'), { code: 'E_TEST' }); out.push(m); } }, ALERT_EMAIL: 'bad@x.co, o@x.co, p@x.co' });
  await call('POST', '/api/leads', lead({ email: 'jo@x.co', address: '1 Elm St', zip: '75067', addons: ['fridge', 'oven', 'windows:4'], discount: 'new', frequency: 'weekly', message: 'Two <b>dogs</b>\r\nBcc: x', marketing_ok: true, source: '/pricing/' }));
  const [m] = out; assert.deepEqual(out.map((x) => x.to), ['o@x.co', 'p@x.co']); assert.match(env.DB.raw.prepare('SELECT sync_note s FROM leads').get().s, /bad@x.co: E_TEST/); assert.equal(m.replyTo, 'jo@x.co');
  for (const s of ['Jo Smith', '(817) 555-0123', 'jo@x.co', '1 Elm St, 75067', 'Every week', '3 bed, 2 bath', 'Inside windows, 4 windows', 'Appliance Refresh', 'New customer', '$290', '8 to 9 AM', 'Two <b>dogs</b>', '/pricing/']) assert.ok(m.text.includes(s), s);
  assert.ok(!m.html.includes('<b>dogs') && !/[\r\n]/.test(m.subject));
});
test('days off and the spreadsheet', async () => {
  const Cookie = await signIn(); await call('POST', '/api/admin/blocks', { date: day(), reason: 'Off' }, { Cookie });
  assert.deepEqual((await call('GET', '/api/availability?service=standard&size=s3')).d.days.find((d) => d.date === day()).open, []);
  await call('POST', '/api/leads', lead({ name: '=HYPERLINK("x")', date: '', arrival: '' }));
  assert.match((await call('GET', '/api/admin/leads.csv', undefined, { Cookie })).d, /"'=HYPERLINK/);
  await call('DELETE', '/api/admin/blocks', { date: day() }, { Cookie });
  assert.equal((await call('GET', '/api/availability?service=standard&size=s3')).d.days.find((d) => d.date === day()).open.length, 2);
});
test('a due blog post publishes itself and is announced once', async () => {
  const at = Date.parse('2027-01-19T13:00:00Z'); env.DEPLOY_HOOK = 'https://hook.test/x'; env.ASSETS = { fetch: async () => new Response('<loc>https://ecleanintx.com/a/</loc>') };
  await worker.scheduled({ cron: '0 13 * * *', scheduledTime: at }, env); assert.equal(sent.length, 1); assert.equal(sent[0].url, 'https://hook.test/x');
  await worker.scheduled({ cron: '0 14 * * *', scheduledTime: at }, env); assert.deepEqual(JSON.parse(sent[1].body).urlList, ['https://ecleanintx.com/a/']);
  await worker.scheduled({ cron: '0 13 * * *', scheduledTime: at + 864e5 }, env); assert.equal(sent.length, 2);
});
