import { quote, SCHEDULE, SIZES, FREQUENCIES, DISCOUNTS, addonIncluded, addonHidden, readAddons, writeAddons, addonText } from './pricing.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PHONE = '682-438-3582';
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const label = (l, id) => l.find((x) => x.id === id)?.label || '';

/* remember which page or ad brought the visitor, for the lead record */
try { if (!sessionStorage.ecSource) sessionStorage.ecSource = [location.pathname + location.search, document.referrer && `from ${new URL(document.referrer).hostname}`].filter(Boolean).join(' ').slice(0, 300); } catch {}

/* Google Analytics, only when a GA4 ID is set in data/business.mjs. Calls, texts and bookings are recorded as events. */
const ga = $('meta[name=ga4]')?.content;
if (ga) { window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', ga); document.head.append(el('script', { src: `https://www.googletagmanager.com/gtag/js?id=${ga}`, async: true })); }
addEventListener('click', (e) => { const h = e.target.closest?.('a[href^="tel:"],a[href^="sms:"]')?.getAttribute('href'); if (h) window.gtag?.('event', h.startsWith('tel') ? 'call_click' : 'text_click', { page: location.pathname }); });

/* menu */
const menu = $('.menu'), nav = $('#nav');
menu?.addEventListener('click', () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav?.classList.contains('open')) { menu.click(); menu.focus(); } });

/* the list on the fridge */
const pad = $('#pad');
if (pad) {
  const run = () => {
    const f = new FormData(pad), q = quote({ service: 'standard', size: f.get('size'), addons: f.getAll('addons') });
    $('#pad-price').textContent = q.custom ? 'Custom' : `$${q.price}`;
    $('#pad-note').textContent = q.custom ? 'quote for a home this size' : 'one-time standard clean, plus tax';
  };
  pad.addEventListener('change', run); run();
}

/* booking */
const form = $('#book');
if (form) booking();
function booking() {
  const p = new URLSearchParams(location.search), service = $('#service');
  const set = (n, v) => { const s = $(`#${n}`); if (v && [...s.options].some((o) => o.value === v)) s.value = v; };
  ['service', 'size'].forEach((k) => set(k, p.get(k)));
  // Bedrooms and bathrooms follow the home size until the customer changes them.
  const fit = () => { const z = SIZES.find((x) => x.id === $('#size').value); ['beds', 'baths'].forEach((k) => { if (!$(`#${k}`).dataset.own) $(`#${k}`).value = z.id === 's8' && k === 'beds' ? '6+' : String(z[k]); }); };
  ['beds', 'baths'].forEach((k) => { if (p.get(k)) { set(k, p.get(k)); $(`#${k}`).dataset.own = 1; } }); fit();
  const extras = p.getAll('addons').flatMap((x) => x.split(','));
  $$('[name=addons]', form).forEach((i) => { const x = readAddons(extras).find((y) => y.addon.id === i.value); i.checked = !!x; if (x?.addon.unit) $(`#n-${i.value}`).value = x.n; });
  $$('[name=frequency]', form).forEach((i) => { if (i.value === p.get('frequency')) i.checked = true; });

  let days = [], shown = 14, wantFull = null, seq = 0, widget = null;
  const isHome = () => service.selectedOptions[0].hasAttribute('data-home');
  const state = () => { const f = new FormData(form); return { service: f.get('service'), size: f.get('size'), beds: f.get('beds'), baths: f.get('baths'), frequency: f.get('frequency') || 'once', discount: f.get('discount') || 'none',
    addons: writeAddons(f.getAll('addons').map((a) => ($(`#n-${a}`) ? `${a}:${$(`#n-${a}`).value}` : a))).filter((a) => { const id = a.split(':')[0]; return !addonIncluded(f.get('service'), id) && !addonHidden(f.get('service'), id); }) }; };
  const nice = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(new Date(`${d}T00:00:00Z`));

  function render() {
    const s = state(), home = isHome(), q = home ? quote(s) : { custom: true };
    $$('[data-only]', form).forEach((n) => { n.hidden = n.dataset.only === 'home' ? !home : s.service !== n.dataset.only; });
    $$('[name=addons]', form).forEach((i) => {
      const inc = addonIncluded(s.service, i.value), l = i.closest('label'), row = i.closest('.ad'), many = $('.many', row), price = $('.p', l);
      row.hidden = addonHidden(s.service, i.value); price.dataset.p ||= price.textContent;
      l.classList.toggle('in', inc); i.disabled = inc; price.textContent = inc ? 'Included' : price.dataset.p; if (many) many.hidden = inc || !i.checked;
    });
    const rows = [[service.selectedOptions[0].textContent, home && !q.custom ? `$${q.base}` : '']];
    if (home) { rows.push([label(SIZES, s.size), `${s.beds === '0' ? 'studio' : `${s.beds} bed`}, ${s.baths} bath`]); readAddons(s.addons).forEach((x) => rows.push([addonText(x), `$${x.addon.price * x.n}`]));
      if (q.saved) rows.push([`${q.bundles.join(' and ')} savings`, `-$${q.saved}`]);
      if (q.discount) rows.push([label(DISCOUNTS, s.discount), `-$${q.discount}`]); }
    const d = $('[name=date]:checked', form), a = $('[name=arrival]:checked', form);
    if (home && d) rows.push([nice(d.value, { weekday: 'short', month: 'short', day: 'numeric' }), a ? SCHEDULE.arrivals.find((x) => x.id === a.value).label : 'pick a time']);
    $('#t-list').replaceChildren(...rows.map(([x, y]) => el('li', {}, el('span', { textContent: x }), el('span', { textContent: y }))));
    $('#t-price').textContent = q.custom ? 'Custom quote' : `$${q.price}`;
    const d20 = DISCOUNTS.find((x) => x.id === s.discount);
    $('#t-note').textContent = q.custom ? (home ? 'We price this one for your home. Send your request and we will reply with one price.' : 'We will set up a short walk-through and send one written price.')
      : (q.recurring ? `First visit, plus sales tax. Then $${q.recurring} a visit, ${label(FREQUENCIES, s.frequency).toLowerCase()}. ` : 'Flat price for the visit, plus sales tax. ') + (d20?.min && !q.discount ? `The $${d20.off} discount starts at $${d20.min}. ` : '') + (q.fullDay ? 'This one needs a full day, so it starts in the morning.' : `About ${q.hours} hours of work off your plate.`);
    if (home && q.fullDay !== wantFull) { wantFull = q.fullDay; loadDays(s); }
  }
  async function loadDays(s) {
    const mine = ++seq, box = $('#days');
    box.replaceChildren(el('p', { textContent: 'Finding open days…' }));
    try {
      const r = await fetch(`/api/availability?${new URLSearchParams({ ...s, addons: s.addons.join(',') })}`);
      if (!r.ok) throw 0;
      const data = await r.json(); if (mine !== seq) return;
      days = data.days.filter((d) => d.open.length); shown = 14; drawDays();
    } catch { if (mine === seq) { days = []; $('#more').hidden = $('#arr').hidden = true; box.replaceChildren(el('p', { textContent: 'Open days did not load. Send your request anyway and we will find a time together.' })); } }
  }
  function drawDays() {
    const keep = $('[name=date]:checked', form)?.value;
    $('#days').replaceChildren(...(days.length ? days.slice(0, shown).map((d) => el('label', {}, el('input', { type: 'radio', name: 'date', value: d.date, checked: d.date === keep }),
      el('span', {}, nice(d.date, { weekday: 'short' }), el('b', { textContent: nice(d.date, { day: 'numeric' }) }), nice(d.date, { month: 'short' }))))
      : [el('p', { textContent: 'Every day is spoken for right now. Send your request and we will call you with the first opening.' })]));
    $('#more').hidden = shown >= days.length; drawArrivals();
  }
  function drawArrivals() {
    const d = days.find((x) => x.date === $('[name=date]:checked', form)?.value), box = $('#arr'), keep = $('[name=arrival]:checked', form)?.value;
    box.hidden = !d;
    box.replaceChildren(...(d ? SCHEDULE.arrivals.filter((a) => d.open.includes(a.id)).map((a) => el('label', {}, el('input', { type: 'radio', name: 'arrival', value: a.id, checked: a.id === keep || d.open.length === 1 }), el('span', { textContent: `Arrive ${a.label}` })))
      : []));
  }
  $('#more').onclick = () => { shown += 14; drawDays(); };
  form.addEventListener('change', (e) => { if (e.target.name === 'date') drawArrivals(); if (e.target.id === 'beds' || e.target.id === 'baths') e.target.dataset.own = 1; if (e.target.id === 'size') { delete $('#beds').dataset.own; delete $('#baths').dataset.own; fit(); } showError(); render(); });

  function showError(text, name) {
    $$('.err', form).forEach((n) => { n.hidden = true; }); $$('[aria-invalid]', form).forEach((n) => { n.removeAttribute('aria-invalid'); n.removeAttribute('aria-describedby'); });
    if (!text) return;
    const input = name && form.elements[name], out = (name && $(`#${name}-err`)) || $('#form-err');
    out.textContent = text; out.hidden = false;
    if (input instanceof HTMLElement && input.type !== 'hidden') { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', out.id); input.focus(); } else out.scrollIntoView({ block: 'center' });
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); showError();
    const f = new FormData(form), s = state(), v = (k) => String(f.get(k) || '').trim();
    if (v('name').length < 2) return showError('Enter your name.', 'name');
    if (!/^1?[2-9]\d{9}$/.test(v('phone').replace(/\D/g, ''))) return showError('Enter a 10-digit phone number.', 'phone');
    if (v('contact_pref') === 'email' && !v('email')) return showError('Add an email address, or choose text or call.', 'email');
    if (isHome() && f.get('date') && !f.get('arrival')) return showError('Choose an arrival time for that day.', 'date');
    let source = ''; try { source = sessionStorage.ecSource || ''; } catch {}
    const btn = $('#send'); btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const r = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...s, ...Object.fromEntries(['name', 'phone', 'email', 'zip', 'address', 'contact_pref', 'message', 'website'].map((k) => [k, v(k)])),
        date: isHome() ? v('date') : '', arrival: isHome() ? v('arrival') : '', marketing_ok: $('#marketing_ok').checked, source, token: f.get('cf-turnstile-response') || '' }) });
      const data = await r.json();
      if (!data.ok) { if (widget !== null) turnstile.reset(widget); return showError(data.error, data.field); }
      const when = v('date') && `${nice(v('date'), { weekday: 'long', month: 'long', day: 'numeric' })}, arriving ${SCHEDULE.arrivals.find((a) => a.id === v('arrival'))?.label}`;
      const how = { text: 'text', call: 'call', email: 'email' }[v('contact_pref')];
      $('#done').replaceChildren(el('h2', { textContent: `Consider it handed over, ${v('name').split(' ')[0]}.` }),
        el('p', { textContent: data.held ? `We are holding ${when}. We will ${how} you to confirm it.` : data.slotTaken ? `Someone took that time moments before you. We saved your request, and we will ${how} you with the closest opening.` : `We have your request, and we will ${how} you to set a time.` }),
        el('p', {}, 'Need us sooner? Call or text ', el('a', { href: 'tel:+16824383582', textContent: PHONE }), '.'));
      form.hidden = true; $('h1').hidden = true; $('#done').hidden = false; $('#done').focus(); scrollTo(0, 0);
      window.gtag?.('event', 'generate_lead', { service: s.service, value: data.estimate || 0, currency: 'USD' });
    } catch { showError(`That did not send. Check your connection and try again, or text ${PHONE}.`); }
    finally { btn.disabled = false; btn.textContent = 'Send my request'; }
  });
  render();
  fetch('/api/config').then((r) => r.json()).then(({ turnstile: key }) => {
    if (!key) return;
    window.ecTurnstile = () => { widget = turnstile.render('#turnstile', { sitekey: key }); };
    document.head.append(el('script', { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=ecTurnstile', async: true }));
  }).catch(() => {});
}
