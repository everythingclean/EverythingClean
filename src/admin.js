import { SIZES, FREQUENCIES, DISCOUNTS, SCHEDULE, readAddons, addonText } from './pricing.js';
const $ = (s) => document.querySelector(s);
// Everything a customer typed is added as text, never as HTML.
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== '' && k !== false)); return n; };
const name = (l, id) => l.find((x) => x.id === id)?.label || id;
const STATUS = { new: 'New', contacted: 'Contacted', booked: 'Booked', done: 'Done', lost: 'Lost' };
let leads = [], filter = 'open';
async function api(path, method = 'GET', body) {
  const r = await fetch(`/api/admin${path}`, { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({ ok: false, error: 'The server did not answer. Try again.' }));
  if (r.status === 401 && path !== '/login') show(false);
  return d;
}
function show(on) { $('#login').hidden = on; $('#board').hidden = $('#out').hidden = !on; }
async function load() {
  const d = await api('/leads'); if (!d.ok) { show(false); return; }
  leads = d.leads; show(true);
  $('#health').textContent = [d.calendar ? 'Google Calendar is connected.' : 'Google Calendar is not connected yet.', d.email ? 'Email alerts are on.' : 'Email alerts are off, so check this page for new leads.'].join(' ');
  draw(); drawBlocks();
}
function draw() {
  const tests = { open: (l) => l.status === 'new' || l.status === 'contacted', ...Object.fromEntries(Object.keys(STATUS).map((k) => [k, (l) => l.status === k])), all: () => true };
  $('#filters').replaceChildren(...Object.entries({ open: 'Needs a reply', booked: 'Booked', done: 'Done', lost: 'Lost', all: 'All' }).map(([k, t]) => { const b = el('button', { type: 'button', textContent: `${t} (${leads.filter(tests[k]).length})`, onclick: () => { filter = k; draw(); } }); b.setAttribute('aria-pressed', k === filter); return b; }));
  const list = leads.filter(tests[filter]);
  $('#leads').replaceChildren(...(list.length ? list.map(card) : [el('p', { textContent: filter === 'open' ? 'Nobody is waiting on you. New requests show up here.' : 'Nothing here yet.' })]));
}
function card(l) {
  const when = l.date && `${new Date(`${l.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}, ${name(SCHEDULE.arrivals, l.arrival)}`;
  const status = el('select', { id: `s-${l.id}` }, ...Object.entries(STATUS).map(([v, t]) => el('option', { value: v, textContent: t, selected: v === l.status })));
  const notes = el('textarea', { id: `n-${l.id}`, value: l.notes || '', maxLength: 4000 }), msg = el('p', { className: 'note' }); msg.setAttribute('role', 'status');
  const save = el('button', { className: 'btn small', textContent: 'Save', onclick: async () => {
    if (status.value === 'lost' && l.status !== 'lost' && l.date && !save.dataset.sure) { save.dataset.sure = 1; save.textContent = 'Save and free up the time'; msg.textContent = 'This opens the time slot to other customers.'; return; }
    save.disabled = true; const d = await api(`/leads/${l.id}`, 'PATCH', { status: status.value, notes: notes.value }); save.disabled = false;
    if (!d.ok) { msg.textContent = d.error; return; }
    const reopened = l.status === 'lost' && status.value !== 'lost' && l.date;
    l.status = status.value; l.notes = notes.value; draw(); if (reopened) alert('This lead’s old time was released. Agree a new time with the customer and block it in your calendar.');
  } });
  return el('article', { className: 'lead-card' },
    el('div', {}, el('h2', { textContent: l.name }), el('p', {}, el('a', { href: `tel:${l.phone.replace(/\D/g, '')}`, textContent: l.phone }), ' ', el('a', { href: `sms:${l.phone.replace(/\D/g, '')}`, textContent: 'Text' }), l.email ? ' ' : '', l.email && el('a', { href: `mailto:${l.email}`, textContent: l.email }), ` (prefers ${l.contact_pref})`),
      el('p', { textContent: [l.service, l.size && name(SIZES, l.size), l.beds && (l.beds === '0' ? 'studio' : `${l.beds} bed`), l.baths && `${l.baths} bath`, l.frequency && l.frequency !== 'once' && name(FREQUENCIES, l.frequency), l.estimate ? `$${l.estimate} plus tax` : 'needs a quote'].filter(Boolean).join(', ') }),
      l.addons && el('p', { textContent: `Add-ons: ${readAddons(l.addons.split(',')).map(addonText).join('; ')}` }), l.discount && l.discount !== 'none' && el('p', { textContent: `Discount to check: ${name(DISCOUNTS, l.discount)}` }), when && el('p', {}, el('strong', { textContent: when })),
      l.slot_conflict ? el('p', { className: 'warn', textContent: 'That time was already taken. Offer another one.' }) : null, l.sync_note && el('p', { className: 'warn', textContent: `Alert or calendar problem: ${l.sync_note}` }),
      (l.address || l.zip) && el('p', { textContent: [l.address, l.city, l.zip].filter(Boolean).join(', ') }), l.message && el('p', { className: 'msg', textContent: l.message }), el('p', { className: 'hint', textContent: `Sent ${new Date(l.created_at).toLocaleString()}${l.source ? `, ${l.source}` : ''}` })),
    el('div', {}, el('label', { htmlFor: status.id, textContent: 'Status' }), status, el('label', { htmlFor: notes.id, textContent: 'Your notes' }), notes, el('div', { className: 'row' }, save), msg));
}
async function drawBlocks() {
  const d = await api('/blocks'); if (!d.ok) return;
  $('#blocks').replaceChildren(...d.blocks.map((b) => el('li', {}, el('span', { textContent: `${b.date} ${b.reason || ''}` }), el('button', { className: 'link', type: 'button', textContent: 'Open this day', onclick: async () => { await api('/blocks', 'DELETE', { date: b.date }); drawBlocks(); } }))));
}
$('#login').onsubmit = async (e) => { e.preventDefault(); const d = await api('/login', 'POST', { password: $('#password').value }), err = $('#login-err'); err.hidden = d.ok; err.textContent = d.error || ''; if (d.ok) { $('#password').value = ''; load(); } };
$('#out').onclick = async () => { await api('/logout', 'POST'); show(false); };
$('#block').onsubmit = async (e) => { e.preventDefault(); const d = await api('/blocks', 'POST', { date: $('#block-date').value, reason: $('#block-why').value }); $('#block-msg').textContent = d.ok ? (d.existing ? `Blocked. ${d.existing} customer already has a time that day, so contact them.` : 'Blocked.') : d.error; drawBlocks(); };
load();
