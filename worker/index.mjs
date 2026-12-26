import { SIZES, BATHS, FREQUENCIES, SCHEDULE, quote, BEDS, DISCOUNTS, readAddons, writeAddons, addonText } from '../src/pricing.mjs';
import { SERVICES } from '../data/content.mjs';
import { BIZ } from '../data/business.mjs';
import { POSTS } from '../data/posts.mjs';
import { today, addDays, isDate, toUtc, openDates } from './time.mjs';
import { calendarOn, busyTimes, addEvent, renameEvent, removeEvent } from './google.mjs';

const CRON_PUBLISH = '0 13 * * *'; // must match the first cron in wrangler.jsonc
const STATUSES = ['new', 'contacted', 'booked', 'done', 'lost'];
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: {
  'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
const fail = (status, error, field) => json({ ok: false, error, field }, status);
const log = (event, data = {}) => console.log(JSON.stringify({ event, ...data }));
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const labelOf = (list, id) => list.find((x) => x.id === id)?.label || id || '';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), key = `${request.method} ${url.pathname}`;
    try {
      if (key === 'GET /api/config') return json({ turnstile: env.TURNSTILE_SITE_KEY || '' });
      if (key === 'GET /api/availability') return await availability(url, env);
      if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) return fail(403, 'This request did not come from our website.');
      if (key === 'POST /api/leads') return await createLead(request, env, ctx);
      if (key === 'POST /api/admin/login') return await login(request, env);
      if (key === 'POST /api/admin/logout') return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
      if (url.pathname.startsWith('/api/admin/')) {
        if (!(await signedIn(request, env))) return fail(401, 'Sign in to continue.');
        return await admin(request, env, ctx, url);
      }
      return fail(404, 'Not found.');
    } catch (e) {
      console.error(JSON.stringify({ event: 'error', path: url.pathname, message: String(e?.message || e) }));
      return fail(500, `Something went wrong on our side. Please call or text ${BIZ.phone}.`);
    }
  },
  /** On a day a blog post is due: the first run rebuilds the site, the second tells Bing and others about the new pages. */
  async scheduled(event, env) {
    if (!POSTS.some((p) => p.date === today(new Date(event.scheduledTime)))) return;
    if (event.cron === CRON_PUBLISH) {
      if (!env.DEPLOY_HOOK) return log('publish_skipped', { reason: 'DEPLOY_HOOK is not set' });
      const r = await fetch(env.DEPLOY_HOOK, { method: 'POST', signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error(`Deploy hook ${r.status}`);
      return log('publish_started');
    }
    const map = await (await env.ASSETS.fetch(`${BIZ.site}/sitemap.xml`)).text();
    const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host: new URL(BIZ.site).host, key: BIZ.indexNow, urlList: [...map.matchAll(/<loc>([^<]+)/g)].map((m) => m[1]) }) });
    if (!r.ok) throw new Error(`IndexNow ${r.status}`);
    log('indexnow_sent');
  },
};

/* ---------- shared helpers ---------- */
async function readJson(request, max = 12000) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > max) return null;
  const text = await request.text();
  if (text.length > max) return null;
  try { const v = JSON.parse(text); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}
/** Counts one hit; true when the caller is over the limit. Visitor addresses are stored only as a daily hash. */
async function limited(env, request, name, max, seconds) {
  const now = Math.floor(Date.now() / 1000);
  const id = `${name}:${(await sha(`${request.headers.get('CF-Connecting-IP') || 'local'}|${today()}`)).slice(0, 24)}`;
  const row = await env.DB.prepare(`INSERT INTO rate_limits (key, count, expires) VALUES (?1, 1, ?2)
    ON CONFLICT(key) DO UPDATE SET count = CASE WHEN expires < ?3 THEN 1 ELSE count + 1 END, expires = CASE WHEN expires < ?3 THEN ?2 ELSE expires END
    RETURNING count`).bind(id, now + seconds, now).first();
  return row.count > max;
}

/* ---------- availability ---------- */
async function openSlots(env, fullDay) {
  const dates = openDates();
  const { results } = await env.DB.prepare('SELECT date, arrival, COUNT(*) AS n FROM slot_holds WHERE date >= ? GROUP BY date, arrival').bind(dates[0]).all();
  const held = new Map(results.map((r) => [`${r.date}|${r.arrival}`, r.n]));
  let busy = [];
  if (calendarOn(env)) {
    try { busy = await busyTimes(env, toUtc(dates[0], '00:00'), toUtc(addDays(dates.at(-1), 1), '00:00')); }
    catch (e) { console.error(JSON.stringify({ event: 'calendar_read_failed', message: e.message })); } // the owner still confirms every booking
  }
  const free = (d, a) => (held.get(`${d}|${a.id}`) || 0) < SCHEDULE.crews && !busy.some(([s, e]) => s < toUtc(d, a.end) && e > toUtc(d, a.start));
  return dates.map((date) => {
    const all = SCHEDULE.arrivals.filter((a) => free(date, a)).map((a) => a.id);
    // A full-day job needs every window and starts in the first one.
    return { date, open: fullDay ? (all.length === SCHEDULE.arrivals.length ? [SCHEDULE.arrivals[0].id] : []) : all };
  });
}
async function availability(url, env) {
  const q = Object.fromEntries(url.searchParams);
  const r = quote({ ...q, addons: (q.addons || '').split(',') });
  return json({ ok: true, fullDay: !!r.fullDay, days: await openSlots(env, !!r.fullDay) });
}

/* ---------- new lead or booking ---------- */
function readLead(b) {
  const s = (k, max) => (typeof b[k] === 'string' ? b[k].replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, max) : '');
  const l = { name: s('name', 80), phone: s('phone', 30), email: s('email', 120).toLowerCase(), contact_pref: s('contact_pref', 10), address: s('address', 160),
    city: s('city', 60), zip: s('zip', 10), service: s('service', 20), frequency: s('frequency', 12), size: s('size', 4), beds: s('beds', 4), baths: s('baths', 4), discount: s('discount', 10),
    message: s('message', 1500), date: s('date', 10), arrival: s('arrival', 4), source: s('source', 300), marketing_ok: b.marketing_ok === true ? 1 : 0,
    addons: writeAddons(b.addons) };
  const service = SERVICES.find((x) => x.id === l.service);
  if (l.name.length < 2) return ['Enter your name.', 'name'];
  const digits = l.phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (!/^[2-9]\d{9}$/.test(digits)) return ['Enter a 10-digit phone number.', 'phone'];
  l.phone = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  if (l.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(l.email)) return ['Check the email address.', 'email'];
  if (!service) return ['Choose a service.', 'service'];
  if (l.zip && !/^\d{5}$/.test(l.zip)) return ['Enter a 5-digit ZIP code.', 'zip'];
  if (!['text', 'call', 'email'].includes(l.contact_pref)) l.contact_pref = 'text';
  if (l.contact_pref === 'email' && !l.email) return ['Add an email address, or choose text or call.', 'email'];
  if (service.group === 'home') {
    if (!SIZES.some((x) => x.id === l.size)) return ['Choose your home size.', 'size'];
    const z = SIZES.find((x) => x.id === l.size);
    if (!BEDS.some((x) => (x.id ?? x) === l.beds)) l.beds = String(z.beds);
    if (!BATHS.includes(l.baths)) l.baths = String(z.baths);
    if (!DISCOUNTS.some((x) => x.id === l.discount)) l.discount = 'none';
    if (!FREQUENCIES.some((x) => x.id === l.frequency) || l.service !== 'standard') l.frequency = 'once';
    if ((l.date || l.arrival) && !(isDate(l.date) && SCHEDULE.arrivals.some((a) => a.id === l.arrival))) return ['Choose a day and an arrival time.', 'date'];
  } else Object.assign(l, { size: '', beds: '', baths: '', discount: '', frequency: '', addons: [], date: '', arrival: '' });
  return l;
}
async function createLead(request, env, ctx) {
  const b = await readJson(request);
  if (!b) return fail(400, 'We could not read that form. Reload the page and try again.');
  if (b.website) return json({ ok: true, id: 'ok' }); // hidden field that only bots fill in
  if (await limited(env, request, 'lead', 6, 3600)) return fail(429, `That is a lot of requests in a short time. Please call or text ${BIZ.phone}.`);
  const l = readLead(b);
  if (Array.isArray(l)) return fail(422, l[0], l[1]);
  if (env.TURNSTILE_SECRET && !(await human(request, env, b.token))) return fail(403, 'Please complete the check that shows you are human, then send again.', 'turnstile');

  const q = quote(l), service = SERVICES.find((x) => x.id === l.service);
  const lead = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...l, estimate: q.price ?? null, slot_conflict: 0 };
  const windows = q.fullDay ? SCHEDULE.arrivals.map((a) => a.id) : [l.arrival];
  if (l.date) {
    const day = (await openSlots(env, !!q.fullDay)).find((d) => d.date === l.date);
    if (!day?.open.includes(l.arrival)) lead.slot_conflict = 1;
  }
  const cols = ['id', 'created_at', 'name', 'phone', 'email', 'contact_pref', 'address', 'city', 'zip', 'service', 'frequency', 'size', 'beds', 'baths', 'addons', 'discount', 'message', 'estimate', 'date', 'arrival', 'slot_conflict', 'marketing_ok', 'source'];
  const insert = () => env.DB.prepare(`INSERT INTO leads (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
    .bind(...cols.map((c) => (c === 'addons' ? l.addons.join(',') : lead[c] === '' || lead[c] === undefined ? null : lead[c])));
  let saved = false;
  if (l.date && !lead.slot_conflict) {
    // The primary key on (date, arrival, crew) makes a double booking impossible, even if two people press send together.
    for (let crew = 1; crew <= SCHEDULE.crews && !saved; crew++) {
      try {
        await env.DB.batch([insert(), ...windows.map((w) => env.DB.prepare('INSERT INTO slot_holds (date, arrival, crew, lead_id) VALUES (?,?,?,?)').bind(l.date, w, crew, lead.id))]);
        saved = true;
      } catch (e) { if (!/UNIQUE|constraint/i.test(e.message)) throw e; }
    }
    if (!saved) lead.slot_conflict = 1;
  }
  if (!saved) await insert().run(); // never lose a lead because a time was taken
  log('lead_saved', { id: lead.id, service: l.service, conflict: lead.slot_conflict });
  ctx.waitUntil(afterLead(env, lead, service, q, saved));
  return json({ ok: true, id: lead.id, estimate: lead.estimate, slotTaken: !!lead.slot_conflict, held: saved });
}
async function human(request, env, token) {
  if (typeof token !== 'string' || !token) return false;
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', signal: AbortSignal.timeout(6000),
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: request.headers.get('CF-Connecting-IP') || '' }) });
  return (await r.json()).success === true;
}
/** Everything the customer sent, as [label, value] rows. Used in the alert email and the calendar event. */
function describe(l, service, q) {
  const arrival = SCHEDULE.arrivals.find((a) => a.id === l.arrival), home = service.group === 'home';
  const day = l.date && new Date(`${l.date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  return [
    ['Name', l.name], ['Phone', l.phone], ['Email', l.email], ['Best way to reach them', l.contact_pref],
    ['Address', [l.address, l.city, l.zip].filter(Boolean).join(', ')],
    ['Service', service.name], ['How often', home && labelOf(FREQUENCIES, l.frequency)],
    ['Home', home && `${labelOf(SIZES, l.size)}, ${l.beds === '0' ? 'studio' : `${l.beds} bed`}, ${l.baths} bath`],
    ['Add-ons', readAddons(l.addons).map(addonText).join('; ')],
    ['Bundles', q.bundles?.length && `${q.bundles.join(', ')} (saves $${q.saved})`],
    ['Discount to check', l.discount && l.discount !== 'none' && `${labelOf(DISCOUNTS, l.discount)}${q.discount ? `, $${q.discount} off this visit` : ', not applied (under the minimum or needs a quote)'}`],
    ['Price before tax', l.estimate ? `$${l.estimate}${q.recurring ? `, then $${q.recurring} per visit` : ''}` : 'Needs a custom quote'],
    ['Requested time', l.date ? `${day}, arrive ${arrival?.label}${q.fullDay ? ', full day' : ''}${l.slot_conflict ? ' (ALREADY TAKEN, offer another time)' : ''}` : 'None picked, agree one with them'],
    ['Notes', l.message], ['Wants offers by text', l.marketing_ok ? 'Yes' : 'No'], ['Came from', l.source],
    ['Sent', new Date(l.created_at).toLocaleString('en-US', { timeZone: SCHEDULE.timeZone, dateStyle: 'medium', timeStyle: 'short' })],
  ].filter(([, v]) => v);
}
const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const alertsOn = (env) => !!(env.EMAIL && env.ALERT_EMAIL);
function alertEmail(env, to, l, service, rows, text) {
  const tel = `+1${l.phone.replace(/\D/g, '')}`, button = (href, label) => `<a href="${href}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 20px;border-radius:24px;background:#0B3F43;color:#fff;text-decoration:none;font-weight:bold">${label}</a>`;
  return env.EMAIL.send({
    from: { email: 'leads@ecleanintx.com', name: BIZ.name }, to, ...(l.email && { replyTo: l.email }),
    subject: `New lead: ${l.name}, ${service.name}${l.estimate ? `, $${l.estimate}` : ''}`.replace(/[\r\n]/g, ' '),
    text: `${text}\n\nOpen the dashboard: ${BIZ.site}/admin/`,
    html: `<div style="font-family:Arial,sans-serif;color:#0B3F43;max-width:600px"><h1 style="font-size:22px">New lead from ${escHtml(l.name)}</h1><p>${button(`tel:${tel}`, 'Call')}${button(`sms:${tel}`, 'Text')}${button(`${BIZ.site}/admin/`, 'Open dashboard')}</p><table style="border-collapse:collapse;width:100%;font-size:16px">${rows.map(([k, v]) => `<tr><th align="left" valign="top" style="padding:10px 14px 10px 0;border-bottom:1px solid #CFE6E3;white-space:nowrap">${k}</th><td style="padding:10px 0;border-bottom:1px solid #CFE6E3">${escHtml(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table></div>`,
  });
}
async function afterLead(env, l, service, q, held) {
  const problems = [], rows = describe(l, service, q), text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  if (held && calendarOn(env)) {
    const a = SCHEDULE.arrivals.find((x) => x.id === l.arrival);
    try {
      const id = await addEvent(env, { summary: `To confirm: ${l.name}, ${service.name}`, description: text, location: [l.address, l.city, l.zip].filter(Boolean).join(', '),
        date: l.date, start: a.start, end: q.fullDay ? SCHEDULE.arrivals.at(-1).end : a.end });
      await env.DB.prepare('UPDATE leads SET event_id = ? WHERE id = ?').bind(id, l.id).run();
    } catch (e) { problems.push(e.message); }
  }
  if (alertsOn(env)) {
    // One email each: Cloudflare refuses the whole message if any address on it is not verified.
    for (const to of env.ALERT_EMAIL.split(',').map((x) => x.trim()).filter(Boolean)) {
      try { await alertEmail(env, to, l, service, rows, text); } catch (e) { problems.push(`Alert email to ${to}: ${e.code || e.message}`); }
    }
  }
  if (problems.length) {
    console.error(JSON.stringify({ event: 'follow_up_failed', id: l.id, problems }));
    await env.DB.prepare('UPDATE leads SET sync_note = ? WHERE id = ?').bind(problems.join('; ').slice(0, 300), l.id).run();
  }
  // Housekeeping: drop expired counters now and then.
  await env.DB.prepare('DELETE FROM rate_limits WHERE expires < ?').bind(Math.floor(Date.now() / 1000)).run();
}

/* ---------- owner dashboard ---------- */
const cookie = (v, age) => `ec_admin=${v}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
const hmacKey = (secret) => crypto.subtle.importKey('raw', enc.encode(`ec-session|${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const ready = (env) => typeof env.ADMIN_PASSWORD === 'string' && env.ADMIN_PASSWORD.length >= 12;
async function login(request, env) {
  if (!ready(env)) return fail(503, 'Set ADMIN_PASSWORD (12 characters or more) in Cloudflare first.');
  if (await limited(env, request, 'login', 8, 900)) return fail(429, 'Too many tries. Wait 15 minutes.');
  const b = await readJson(request, 1000), key = await hmacKey(env.ADMIN_PASSWORD);
  // Comparing signatures instead of text keeps the check constant-time.
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(String(b?.password ?? '')));
  if (!(await crypto.subtle.verify('HMAC', key, sig, enc.encode(env.ADMIN_PASSWORD)))) return fail(401, 'That password is not right.');
  const exp = String(Date.now() + 7 * 864e5);
  return json({ ok: true }, 200, { 'Set-Cookie': cookie(`${exp}.${hex(await crypto.subtle.sign('HMAC', key, enc.encode(exp)))}`, 7 * 86400) });
}
async function signedIn(request, env) {
  if (!ready(env)) return false;
  const m = /(?:^|;\s*)ec_admin=(\d+)\.([0-9a-f]{64})(?:;|$)/.exec(request.headers.get('Cookie') || '');
  if (!m || Number(m[1]) < Date.now()) return false;
  return crypto.subtle.verify('HMAC', await hmacKey(env.ADMIN_PASSWORD), Uint8Array.from(m[2].match(/../g), (x) => parseInt(x, 16)), enc.encode(m[1]));
}
async function admin(request, env, ctx, url) {
  const path = url.pathname.slice('/api/admin'.length), m = request.method;
  if (m === 'GET' && path === '/leads') {
    const { results } = await env.DB.prepare('SELECT * FROM leads ORDER BY created_at DESC LIMIT 500').all();
    return json({ ok: true, leads: results, calendar: calendarOn(env), email: alertsOn(env) });
  }
  if (m === 'GET' && path === '/leads.csv') {
    const { results } = await env.DB.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
    const cols = ['created_at', 'status', 'name', 'phone', 'email', 'service', 'frequency', 'size', 'beds', 'baths', 'addons', 'discount', 'estimate', 'date', 'arrival', 'address', 'city', 'zip', 'message', 'notes', 'marketing_ok', 'source'];
    // A leading apostrophe stops a spreadsheet from running text that starts like a formula.
    const cell = (v) => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`; return `"${v.replace(/"/g, '""')}"`; };
    return new Response([cols.join(','), ...results.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n'), { headers: {
      'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="leads-${today()}.csv"`, 'Cache-Control': 'no-store' } });
  }
  const id = /^\/leads\/([0-9a-f-]{36})$/.exec(path)?.[1];
  if (id && m === 'PATCH') return updateLead(request, env, ctx, id);
  if (path === '/blocks' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT date, reason FROM slot_holds WHERE lead_id IS NULL AND date >= ? GROUP BY date ORDER BY date').bind(today()).all();
    return json({ ok: true, blocks: results });
  }
  if (path === '/blocks' && (m === 'POST' || m === 'DELETE')) {
    const b = await readJson(request);
    if (!isDate(b?.date)) return fail(422, 'Choose a date.');
    if (m === 'DELETE') { await env.DB.prepare('DELETE FROM slot_holds WHERE date = ? AND lead_id IS NULL').bind(b.date).run(); return json({ ok: true }); }
    const reason = String(b.reason || 'Day off').slice(0, 80), rows = [];
    for (const a of SCHEDULE.arrivals) for (let c = 1; c <= SCHEDULE.crews; c++) rows.push(env.DB.prepare('INSERT OR IGNORE INTO slot_holds (date, arrival, crew, reason) VALUES (?,?,?,?)').bind(b.date, a.id, c, reason));
    await env.DB.batch(rows);
    const kept = await env.DB.prepare('SELECT COUNT(DISTINCT lead_id) AS n FROM slot_holds WHERE date = ? AND lead_id IS NOT NULL').bind(b.date).first();
    return json({ ok: true, existing: kept.n });
  }
  return fail(404, 'Not found.');
}
async function updateLead(request, env, ctx, id) {
  const b = await readJson(request), lead = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(id).first();
  if (!lead) return fail(404, 'That lead no longer exists.');
  const status = b?.status ?? lead.status, notes = typeof b?.notes === 'string' ? b.notes.slice(0, 4000) : lead.notes;
  if (!STATUSES.includes(status)) return fail(422, 'Choose a status from the list.');
  const release = status === 'lost' && lead.status !== 'lost';
  await env.DB.batch([
    env.DB.prepare('UPDATE leads SET status = ?, notes = ?, event_id = CASE WHEN ? THEN NULL ELSE event_id END WHERE id = ?').bind(status, notes, release ? 1 : 0, id),
    ...(release ? [env.DB.prepare('DELETE FROM slot_holds WHERE lead_id = ?').bind(id)] : []),
  ]);
  if (lead.event_id && calendarOn(env) && status !== lead.status) {
    const name = SERVICES.find((s) => s.id === lead.service)?.name || lead.service;
    ctx.waitUntil((release ? removeEvent(env, lead.event_id) : renameEvent(env, lead.event_id, `${['booked', 'done'].includes(status) ? '' : 'To confirm: '}${lead.name}, ${name}`))
      .catch((e) => env.DB.prepare('UPDATE leads SET sync_note = ? WHERE id = ?').bind(e.message.slice(0, 300), id).run()));
  }
  return json({ ok: true, released: release && !!lead.date });
}
