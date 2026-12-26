// Turns the data files into a finished website in dist/. No framework and nothing to update.
import { mkdir, writeFile, rm, cp, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BIZ } from '../data/business.mjs';
import { SERVICES, CHECKLIST, FAQS } from '../data/content.mjs';
import { CITIES, REGIONS, TOP } from '../data/cities.mjs';
import { POSTS } from '../data/posts.mjs';
import { SIZES, BEDS, BATHS, TYPICAL, EXTRA_BED, EXTRA_BATH, FREQUENCIES, DISCOUNTS, ADDONS, BUNDLES, MAX_UNITS, OFFICE, BUILD, byArea, RATES, HOURS, SCHEDULE, quote, fromPrice, money, addonIncluded, addonHidden } from '../src/pricing.mjs';
import { ART, MARK } from './art.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'dist');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const map = (a, f) => a.map(f).join('');
const HOME = SERVICES.filter((s) => s.group === 'home'), WORK = SERVICES.filter((s) => s.group === 'business');
const byId = (id) => SERVICES.find((s) => s.id === id);
const url = (s) => `/services/${s.slug}/`, cityUrl = (c) => `/service-areas/${c.slug}/`;
const from = (s) => (fromPrice(s.id) ? `From $${fromPrice(s.id)}` : s.group === 'home' ? 'Priced for your home' : 'Quoted after a walk-through');
const sizeName = (z) => `${z.label} (${z.rooms})`, sized = SIZES.map((z) => ({ id: z.id, label: sizeName(z) })), priced = SIZES.slice(0, -1);
const typical = SIZES.find((z) => z.id === TYPICAL);
const tax = 'Prices do not include sales tax.', rooms = `Each size covers the rooms listed. Extra bedrooms are $${EXTRA_BED} and extra full bathrooms $${EXTRA_BATH}.`;
const sizeCell = (z) => `<th scope="row">${z.label}<small>${z.rooms}</small></th>`;
const table = (label, head, rows) => `<div class="scroll" tabindex="0" role="region" aria-label="${label}"><table class="price"><thead><tr>${map(head, (h) => `<th scope="col">${h}</th>`)}</tr></thead><tbody>${rows}</tbody></table></div>`;
const officeTable = table('Office prices', ['Cleanable area', 'Routine', 'Deep'], map(OFFICE.areas, (a) => `<tr><th scope="row">${a.toLocaleString('en-US')} sq ft</th><td>$${byArea(OFFICE.routine, a, OFFICE.min)}</td><td>$${byArea(OFFICE.deep, a, OFFICE.min).toLocaleString('en-US')}</td></tr>`));
const buildTable = table('New home construction prices', ['Phase', 'Per sq ft', ...BUILD.areas.map((a) => `${a.toLocaleString('en-US')} sq ft`)], map(BUILD.phases, (p) => `<tr><th scope="row">${p.label}<small>${p.note}</small></th><td>$${p.rate.toFixed(2)}</td>${map(BUILD.areas, (a) => `<td>$${byArea(p.rate, a, BUILD.min).toLocaleString('en-US')}</td>`)}</tr>`));
const officeNote = `$${OFFICE.routine.toFixed(2)} a square foot for routine visits and $${OFFICE.deep.toFixed(2)} for a deep clean, with a $${OFFICE.min} minimum per visit. We confirm the price after a walk-through. Regular contracts are priced for your space. ${tax}`;
const buildNote = `For newly built homes, with a $${BUILD.min} minimum. We look at the site before confirming. Remodels and business spaces get a custom price. ${tax}`;
const bundleList = `<ul class="addlist">${map(BUNDLES, (b) => { const list = Object.entries(b.covers), sep = list.reduce((t, [id, n]) => t + ADDONS.find((a) => a.id === id).price * n, 0); return `<li><div><h3>${b.label}</h3><p>${b.note}. $${sep} if you add them one by one.</p></div><b>$${b.price}</b><a class="btn quiet small" href="/book/?service=standard&amp;addons=${list.map(([id, n]) => (n > 1 ? `${id}:${n}` : id)).join(',')}">Add to my list<span class="sr">: ${b.label}</span></a></li>`; })}</ul>`;
const pages = [];
const PREVIEW = !!process.env.PREVIEW;
const now = new Intl.DateTimeFormat('en-CA', { timeZone: SCHEDULE.timeZone }).format(new Date());
const posts = POSTS.filter((p) => PREVIEW || p.date <= now).sort((a, b) => b.date.localeCompare(a.date));
const postUrl = (p) => `/blog/${p.slug}/`, subUrl = (c, x) => `${cityUrl(c)}${x.slug}/`;
const niceDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/* ---------- pieces ---------- */
const logo = await readFile(join(root, 'brand/logo/logo-horizontal.svg'), 'utf8');
const logoWhite = await readFile(join(root, 'brand/logo/logo-horizontal-white.svg'), 'utf8');
const book = (q = '', label = 'See my price') => `<a class="btn" href="/book/${q}">${label}</a>`;
const callText = `<a class="btn quiet" href="sms:${BIZ.tel}">Text ${BIZ.phone}</a>`;
const faqList = (items) => `<div class="faq">${map(items, ([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`)}</div>`;
const closing = (h = 'What is on your list?', q = '') => `<section class="closing"><div class="wrap"><h2>${h}</h2><p>Build it, see the price and hold a time. It takes about two minutes, and you do not need a card.</p><div class="row">${book(q, 'Build my list')}${callText}</div></div></section>`;
const crumbs = (trail) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${map(trail, ([n, u]) => `<li>${u ? `<a href="${u}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`}</li>`)}</ol></nav>`;
const options = (a, sel) => map(a, (o) => `<option value="${o.id ?? o}"${(o.id ?? o) === sel ? ' selected' : ''}>${esc(o.label ?? o)}</option>`);
const mark = (v) => (v === '+' ? '<span class="add">Add-on</span>' : v ? '<span class="yes"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 11l4 4 8-9"/></svg><span class="sr">Included</span></span>' : '<span class="no">Not included</span>');
const checklist = (only, diff) => {
  // diff: only the rows where the three cleans are not the same
  const list = CHECKLIST.map(([room, rows]) => [room, diff ? rows.filter((r) => new Set(r.slice(1)).size > 1) : rows]);
  const cols = [['Standard', 1], ['Deep', 2], ['Move', 3]];
  return `<div class="scroll" tabindex="0" role="region" aria-label="What each clean covers"><table class="check"><thead><tr><th scope="col">What we clean</th>${map(cols, ([n, i]) => `<th scope="col"${only === i ? ' class="on"' : ''}>${n}</th>`)}</tr></thead>${map(list, ([room, rows]) => `<tbody><tr class="room"><th colspan="4" scope="colgroup">${room}</th></tr>${map(rows, (r) => `<tr><th scope="row">${r[0]}</th>${map(cols, ([, i]) => `<td${only === i ? ' class="on"' : ''}>${mark(r[i])}</td>`)}</tr>`)}</tbody>`)}</table></div>`;
};
const proofLine = [BIZ.proof.insured && 'Insured', BIZ.proof.backgroundChecked && 'Background-checked cleaners'].filter(Boolean);

/* ---------- page shell ---------- */
const org = {
  '@type': BIZ.address.city ? 'LocalBusiness' : 'Organization', '@id': `${BIZ.site}/#business`, name: BIZ.name, legalName: BIZ.legalName, url: BIZ.site,
  telephone: BIZ.tel, logo: `${BIZ.site}/img/mark-512.png`, image: `${BIZ.site}/img/og.png`, founder: { '@type': 'Person', name: BIZ.owner },
  areaServed: CITIES.map((c) => ({ '@type': 'City', name: `${c.name}, TX` })),
  contactPoint: { '@type': 'ContactPoint', telephone: BIZ.tel, contactType: 'customer service', areaServed: 'US-TX', availableLanguage: 'English' },
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Cleaning services', itemListElement: SERVICES.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, url: BIZ.site + url(s) }, ...(fromPrice(s.id) && { priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'USD', minPrice: fromPrice(s.id) } }) })) },
  ...(BIZ.address.city && { address: { '@type': 'PostalAddress', streetAddress: BIZ.address.street || undefined, addressLocality: BIZ.address.city, addressRegion: 'TX', postalCode: BIZ.address.zip || undefined, addressCountry: 'US' }, priceRange: '$$',
    openingHoursSpecification: BIZ.hours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })) }),
  ...(Object.values(BIZ.social).some(Boolean) && { sameAs: Object.values(BIZ.social).filter(Boolean) }),
};
function add({ path, title, desc, body, trail, schema = [], cls = '', noindex = false, script = 'app' }) {
  if (title.length > 65) title = title.split(' | ')[0]; // Google cuts longer titles
  const graph = [org, ...schema];
  if (trail) graph.push({ '@type': 'BreadcrumbList', itemListElement: trail.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: BIZ.site + (u || path) })) });
  const cur = (p) => (path === p || (p !== '/' && path.startsWith(p)) ? ' aria-current="page"' : '');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${BIZ.googleVerify ? `<meta name="google-site-verification" content="${BIZ.googleVerify}">\n` : ''}${BIZ.ga4 ? `<meta name="ga4" content="${BIZ.ga4}">\n` : ''}${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${BIZ.site}${path}">`}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="${path.startsWith('/blog/') && path !== '/blog/' ? 'article' : 'website'}"><meta property="og:site_name" content="${BIZ.name}"><meta property="og:url" content="${BIZ.site}${path}"><meta property="og:image" content="${BIZ.site}/img/og.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#86DAD3">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/img/icon.svg" type="image/svg+xml"><link rel="manifest" href="/site.webmanifest">${posts.length ? `<link rel="alternate" type="application/rss+xml" title="${BIZ.name} blog" href="/blog/feed.xml">` : ''}<link rel="apple-touch-icon" href="/img/mark-512.png">
<link rel="preload" href="/fonts/young-serif.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/figtree.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
<script type="module" src="/js/${script}.js"></script>
</head>
<body class="${cls}">
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
<a class="logo" href="/" aria-label="${BIZ.name}, home">${logo.replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"')}</a>
<button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Main"><a href="/services/"${cur('/services/')}>Services</a><a href="/add-ons/"${cur('/add-ons/')}>Add-ons</a><a href="/pricing/"${cur('/pricing/')}>Pricing</a><a href="/service-areas/"${cur('/service-areas/')}>Areas</a><a href="/about/"${cur('/about/')}>About</a><a href="/faq/"${cur('/faq/')}>Questions</a><a class="tel" href="tel:${BIZ.tel}">${BIZ.phone}</a><a class="btn small" href="/book/">Book a clean</a></nav>
</div></header>
<main id="main">
${trail ? `<div class="wrap">${crumbs(trail)}</div>` : ''}${body}
</main>
<footer class="foot"><div class="wrap">
<div class="brand">${logoWhite.replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"')}<p>Home and office cleaning across ${BIZ.region}, run by ${BIZ.owner}.</p><p><a href="tel:${BIZ.tel}">${BIZ.phone}</a><br>${BIZ.email ? `<a href="mailto:${BIZ.email}">${BIZ.email}</a><br>` : ''}${BIZ.hoursText}<br>${BIZ.address.city ? `${BIZ.address.city}, TX` : esc(BIZ.locationText)}</p></div>
<div><h2>For your home</h2>${map(HOME, (s) => `<a href="${url(s)}">${s.name}</a>`)}<a href="/services/recurring-cleaning/">Recurring cleaning</a></div>
<div><h2>For your business</h2>${map(WORK, (s) => `<a href="${url(s)}">${s.name}</a>`)}</div>
<div><h2>Where we clean</h2>${map(TOP.slice(0, 8), (c) => `<a href="${cityUrl(c)}">${c.name}</a>`)}<a href="/service-areas/">All ${CITIES.length} cities</a></div>
<div><h2>Company</h2><a href="/pricing/">Pricing</a><a href="/add-ons/">Add-ons</a><a href="/about/">About</a>${posts.length ? '<a href="/blog/">Blog</a>' : ''}<a href="/faq/">Questions</a><a href="/contact/">Contact</a>${map(Object.entries(BIZ.social).filter(([, v]) => v), ([k, v]) => `<a href="${v}" rel="noopener">${k[0].toUpperCase() + k.slice(1)}</a>`)}</div>
<p class="legal">© ${new Date().getFullYear()} ${BIZ.legalName}. <a href="/privacy/">Privacy</a> <a href="/terms/">Terms</a></p>
</div></footer>
<div class="bar"><a href="sms:${BIZ.tel}">Text us</a><a class="btn" href="/book/">See my price</a></div>
</body>
</html>`;
  pages.push({ path, html, title, desc, noindex });
}
const faqSchema = (items) => ({ '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

/* ---------- home ---------- */
const heroAdd = ['fridge', 'oven', 'microwave', 'baseboards'].map((id) => ADDONS.find((a) => a.id === id));
const tile = (s, big) => `<a class="svc${big ? ' big' : ''}" href="${url(s)}"><span class="pic">${ART[s.art]}</span><span class="txt"><strong>${s.name}</strong><span>${s.line}</span><b>${from(s)}</b></span></a>`;
const planRows = FREQUENCIES.slice(1).reverse();
add({
  path: '/', cls: 'home', title: 'House Cleaning in Lewisville and DFW | Everything Clean in Texas',
  desc: `House, deep, move-out and office cleaning in Lewisville, Flower Mound and across DFW. See your flat price online and hold a time in two minutes. Call or text ${BIZ.phone}.`,
  schema: [{ '@type': 'WebSite', url: BIZ.site, name: BIZ.name, publisher: { '@id': `${BIZ.site}/#business` } }],
  body: `
<section class="hero"><div class="wrap">
<div class="say"><h1>Hand us the list. <span>House cleaning in Lewisville and across DFW</span></h1><p>You run the meetings, the school run and the group chat. We will take the bathrooms, the floors and the oven nobody has opened since spring.</p><div class="row">${book()}${callText}</div>${proofLine.length ? `<p class="where">${proofLine.join('. ')}.</p>` : ''}</div>
<div class="fridge"><span class="handle" aria-hidden="true"></span>
<form class="pad" id="pad" action="/book/" method="get"><span class="magnet">${MARK('#86DAD3', '#0B3F43')}</span>
<h2>The list</h2><input type="hidden" name="service" value="standard">
<ul><li class="done"><span class="box">${''}</span><span class="t">Kitchen, counters to floor</span></li><li class="done"><span class="box"></span><span class="t">Bathrooms scrubbed</span></li><li class="done"><span class="box"></span><span class="t">Dust, vacuum and mop</span></li>
${map(heroAdd, (a) => `<li><label><input type="checkbox" name="addons" value="${a.id}"><span class="box"></span><span class="t">${a.label}</span><span class="p">+$${a.price}</span></label></li>`)}</ul>
<p class="hint">Tap a chore to hand it over.</p>
<div class="sum"><label for="pad-size">Home size</label><select id="pad-size" name="size">${options(sized, TYPICAL)}</select>
<p aria-live="polite"><strong id="pad-price">$${quote({ service: 'standard', size: TYPICAL }).price}</strong> <span id="pad-note">one-time standard clean, plus tax</span></p><button class="btn">Book this list</button></div></form></div>
</div></section>

<section class="hours"><div class="wrap"><p class="huge">${quote({ service: 'standard', size: TYPICAL }).hours} hours.</p><p>That is the work in a standard clean of a 2,000-square-foot home, by our estimate. Two of us get it done while you are at work, at practice or on the couch with your phone face down.</p></div></section>

<section class="wrap"><div class="head"><h2>What needs doing at home?</h2><a href="/services/">See every service</a></div><div class="svcs">${map(HOME, (s) => tile(s))}</div></section>

<section class="work"><div class="wrap"><div><h2>Running a business too?</h2><p>We clean those as well. Tell us about the space, we will walk it with you, and you get one price in writing.</p>${book('?service=office', 'Ask for a walk-through')}</div><ul>${map(WORK, (s) => `<li><a href="${url(s)}"><strong>${s.name}</strong><span>${s.line}</span></a></li>`)}</ul></div></section>

<section class="wrap"><div class="head"><h2>Exactly what you are paying for</h2><p>“Deep clean” means something different at every company. This is what it means here.</p></div>${checklist(0, true)}<p class="note">Every clean also covers counters, sinks, stovetop, toilets, showers, mirrors, dusting, floors and trash. <a href="/services/">See the full checklist</a></p></section>

<section class="steps"><div class="wrap"><h2>Two minutes now, clean later</h2><ol><li><h3>Build your list</h3><p>Pick the clean, your home size and any extras. The price updates as you go.</p></li><li><h3>Hold a time</h3><p>Choose an open day and arrival window. We text or call to confirm it.</p></li><li><h3>Come home to it</h3><p>You do not have to be there. Pay after the clean. If we missed something, tell us within 24 hours and we will fix it free.</p></li></ol></div></section>

<section class="wrap"><div class="head"><h2>Put it on repeat and pay less</h2><p>Prices for a 3-bedroom, 2-bathroom home up to 2,000 square feet, before tax. Discounts start with your second visit, and you can pause or stop any time.</p></div>
<div class="plans">${map(planRows, (f) => { const q = quote({ service: 'standard', size: TYPICAL, frequency: f.id }); return `<div class="plan${f.id === 'biweekly' ? ' pick' : ''}"><h3>${f.label}</h3><p class="amt">$${q.recurring}<span> a visit</span></p><p>${{ weekly: 'For full houses: kids, pets, or both. It never gets a chance to pile up.', biweekly: 'A good place to start. Floors and bathrooms stay ahead of you.', monthly: 'You keep up day to day and want the big reset handled.' }[f.id]}</p><p class="off">${f.off * 100}% off the one-time price</p>${book(`?service=standard&size=${TYPICAL}&frequency=${f.id}`, 'Start with this plan')}</div>`; })}</div><p class="note"><a href="/pricing/">See prices for every home size</a></p></section>

<section class="extras"><div class="wrap"><div class="head"><h2>The jobs you keep skipping</h2><a href="/add-ons/">All add-ons</a></div><ul>${map(ADDONS.slice(0, 8), (a) => `<li><strong>${a.label}</strong><b>${money(a)}</b></li>`)}</ul></div></section>

${BIZ.reviews.length ? `<section class="wrap"><h2>What customers say</h2><div class="reviews">${map(BIZ.reviews, (r) => `<blockquote><p>${esc(r.text)}</p><footer>${esc(r.name)}, ${esc(r.city)} (${esc(r.source)})</footer></blockquote>`)}</div></section>` : ''}

<section class="owner"><div class="wrap"><div class="face">${MARK('#0B3F43', '#fff')}</div><div><h2>You will know who to call</h2><p>${BIZ.name} is owned and run by ${BIZ.owner}, here in ${BIZ.region}. It is a new company, so you are not customer number four thousand. You are someone whose name we will remember.</p><p><a href="/about/">Meet ${BIZ.ownerFirst}</a></p></div></div></section>

<section class="wrap"><div class="head"><h2>Where we clean</h2><a href="/service-areas/">Service areas</a></div><ul class="cities">${map(TOP, (c) => `<li><a href="${cityUrl(c)}">${c.name}</a></li>`)}<li><a href="/service-areas/">All ${CITIES.length} cities</a></li></ul></section>
<section class="wrap narrow"><h2>Before you ask</h2>${faqList([FAQS[0][1][0], FAQS[0][1][2], FAQS[1][1][0], FAQS[1][1][1], FAQS[2][1][0], FAQS[2][1][2]])}<p class="note"><a href="/faq/">More answers</a></p></section>
${closing()}` });

/* ---------- services ---------- */
add({
  path: '/services/', title: 'Cleaning Services for Homes and Businesses in DFW | Everything Clean in Texas', desc: 'Standard, deep, move-out, Airbnb and event cleaning for homes, plus offices, shops, churches, apartment turns and post-construction across DFW.',
  trail: [['Home', '/'], ['Services']],
  body: `<section class="wrap page"><h1>Tell us what needs doing</h1><p class="lead">Most home cleans are priced online. Businesses get one written price after a short walk-through.</p><h2>For your home</h2><div class="svcs">${map(HOME, (s) => tile(s))}</div><p class="note">Want it on repeat? <a href="/services/recurring-cleaning/">See weekly, two-week and four-week plans</a>.</p><h2>For your business</h2><div class="svcs">${map(WORK, (s, i) => tile(s, i > 2))}</div></section><section class="wrap"><div class="head"><h2>Standard, deep or move?</h2><p>If it has been more than three months, start deep. If the home is empty, choose move. Otherwise, standard.</p></div>${checklist()}</section>${closing()}` });
for (const s of SERVICES) {
  const home = s.group === 'home', col = { standard: 1, deep: 2, move: 3 }[s.id], extra = home ? RATES[s.id] ? ADDONS.filter((a) => !addonIncluded(s.id, a.id) && !addonHidden(s.id, a.id)).slice(0, 6) : [] : [];
  const homeTasks = { turnover: ['Beds stripped and remade with your linens', 'Bathrooms scrubbed and restocked', 'Kitchen wiped, dishes put away', 'Trash and fridge leftovers out', 'Floors vacuumed and mopped', 'Ready photos and low-supply notes sent'], event: ['Kitchen, counters and sink cleared', 'Guest bathroom made guest-ready', 'Entry, living and dining rooms dusted', 'Trash and recycling bagged and out', 'Spills and sticky floors handled', 'Furniture put back where it was'] }[s.id];
  const tasks = s.tasks || homeTasks;
  add({
    path: url(s), title: `${s.title} | ${BIZ.name}`, desc: `${s.line} ${RATES[s.id] ? `${from(s)}, priced online.` : `${from(s)}.`}`.slice(0, 160),
    trail: [['Home', '/'], ['Services', '/services/'], [s.name]],
    schema: [{ '@type': 'Service', name: s.name, serviceType: s.name, description: s.line, url: BIZ.site + url(s), provider: { '@id': `${BIZ.site}/#business` }, areaServed: org.areaServed, ...(fromPrice(s.id) && { offers: { '@type': 'Offer', priceCurrency: 'USD', priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'USD', minPrice: fromPrice(s.id) } } }) }, faqSchema(s.faqs)],
    body: `<section class="wrap split"><div><h1>${s.name} in DFW</h1><p class="lead">${s.lead}</p><p>${s.line}</p><p class="from">${from(s)}${s.pack ? `. We call it ${s.pack}.` : ''}</p><div class="row">${book(`?service=${s.id}`, RATES[s.id] ? 'See my price' : home ? 'Get my price' : 'Ask for a walk-through')}${callText}</div></div><div class="art">${ART[s.art]}</div></section>
<section class="wrap narrow"><h2>Good for</h2><ul class="ticks">${map(s.good, (g) => `<li>${g}</li>`)}</ul></section>
${col ? `<section class="wrap"><h2>What is covered</h2>${checklist(col)}</section>` : `<section class="wrap narrow"><h2>What is covered</h2><ul class="ticks">${map(tasks, (t) => `<li>${t}</li>`)}</ul></section>`}
${s.id === 'office' ? `<section class="wrap"><h2>Office prices</h2>${officeTable}<p class="note">${officeNote}</p></section>` : ''}${s.id === 'construction' ? `<section class="wrap"><h2>New home construction prices</h2>${buildTable}<p class="note">${buildNote}</p></section>` : ''}
${RATES[s.id] ? `<section class="wrap"><h2>Prices by home size</h2>${table('Prices', ['Home size', 'Price'], map(SIZES, (z, i) => `<tr>${sizeCell(z)}<td>${RATES[s.id].base[i] ? `$${RATES[s.id].base[i]}` : 'Custom quote'}</td></tr>`))}<p class="note">${rooms} ${tax}</p></section>
<section class="extras"><div class="wrap"><div class="head"><h2>Add to this clean</h2><a href="/add-ons/">All add-ons</a></div><ul>${map(extra, (a) => `<li><strong>${a.label}</strong><b>${money(a)}</b></li>`)}</ul></div></section>` : ''}
<section class="wrap narrow"><h2>Common questions</h2>${faqList(s.faqs)}</section>
${(() => { const l = CITIES.flatMap((c) => c.pages.filter((x) => x.service === s.id && !x.freq).map((x) => [c, x])); return l.length ? `<section class="wrap"><h2>${s.name} by city</h2><ul class="cities">${map(l, ([c, x]) => `<li><a href="${subUrl(c, x)}">${c.name}</a></li>`)}</ul></section>` : ''; })()}
<section class="wrap"><h2>Related services</h2><ul class="cities">${map((home ? HOME : WORK).filter((x) => x !== s).slice(0, 4), (x) => `<li><a href="${url(x)}">${x.name}</a></li>`)}</ul></section>${closing(undefined, `?service=${s.id}`)}` });
}

/* ---------- add-ons, pricing ---------- */
add({
  path: '/add-ons/', title: 'Cleaning Add-Ons and Prices | Everything Clean in Texas', desc: 'Inside the oven, fridge and cabinets, windows, blinds, garage, patio and more, plus bundles that cost less. Every add-on has a set price you can see before you book.',
  trail: [['Home', '/'], ['Add-ons']],
  body: `<section class="wrap page"><h1>The jobs you keep skipping</h1><p class="lead">Add any of these to a home clean. You see the price before you book.</p><ul class="addlist">${map(ADDONS, (a) => `<li><div><h2>${a.label}</h2><p>${a.note}</p></div><b>${money(a)}</b><a class="btn quiet small" href="/book/?service=standard&amp;addons=${a.id}">Add to my list<span class="sr">: ${a.label}</span></a></li>`)}</ul><p class="note">Deep cleans already include baseboards, blinds and bathroom detail. Move cleans include those plus the oven, fridge, microwave and empty cabinets. Add-ons go with a clean and are not booked on their own. ${tax}</p></section><section class="wrap"><h2>Cheaper together</h2><p>Pick the add-ons and the bundle price applies by itself.</p>${bundleList}</section><section class="wrap narrow"><h2>Need us today, or after hours?</h2><p>Call or text ${BIZ.phone}. Same-day visits are $50 more when we have an opening. After-hours visits are 20% more.</p></section>${closing()}` });
add({
  path: '/pricing/', title: 'House Cleaning Prices in DFW | Everything Clean in Texas', desc: 'Flat house cleaning prices by home size for standard, deep and move-out cleans in DFW, with plan discounts up to 20%. No hourly rates.',
  trail: [['Home', '/'], ['Pricing']],
  body: `<section class="wrap page"><h1>One price, before you book</h1><p class="lead">Find your home size. That number covers the visit, supplies included.</p>
${table('Prices by home size', ['Home size', 'Standard', 'Deep', 'Move'], map(SIZES, (z, i) => `<tr>${sizeCell(z)}${map(['standard', 'deep', 'move'], (k) => `<td>${RATES[k].base[i] ? `$${RATES[k].base[i]}` : 'Quote'}</td>`)}</tr>`))}<p class="note">${rooms} ${tax}</p></section>
<section class="wrap"><div class="head"><h2>The Clean-N-Tx Collection</h2><p>Four ways to hand it over, from a quick reset to everything at once.</p></div><ul class="citylist">${map(HOME.filter((s) => s.pack), (s) => `<li><a href="${url(s)}"><strong>${s.pack}, from $${fromPrice(s.id)}</strong><span>${s.line}</span></a></li>`)}</ul></section>
<section class="wrap"><div class="head"><h2>Standard cleans on a plan</h2><p>Your first visit is the one-time price. These start with the second.</p></div>${table('Plan prices', ['Home size', ...planRows.map((f) => f.label)], map(priced, (z) => `<tr>${sizeCell(z)}${map(planRows, (f) => `<td>$${quote({ service: 'standard', size: z.id, frequency: f.id }).recurring}</td>`)}</tr>`))}</section>
<section class="wrap"><div class="head"><h2>Offices</h2><a href="/services/office-cleaning/">Office cleaning</a></div>${officeTable}<p class="note">${officeNote}</p></section>
<section class="wrap"><div class="head"><h2>Newly built homes</h2><a href="/services/post-construction-cleaning/">Construction cleaning</a></div>${buildTable}<p class="note">${buildNote}</p></section>
<section class="wrap narrow"><h2>Ways to pay less</h2><ul class="ticks"><li><strong>New here:</strong> $20 off a first visit of $150 or more.</li><li><strong>Send a friend:</strong> they get $20 off a first visit of $150 or more, and you get $20 once they have paid for it.</li><li><strong>Military, seniors and first responders:</strong> 10% off.</li><li><strong>Gift cards:</strong> $50, $100, $150 or $250. Text us to buy one.</li></ul><p class="note">One discount per visit. They do not combine with each other or with plan prices.</p></section>
<section class="wrap narrow"><h2>Which clean do I need?</h2><ul class="ticks"><li>Cleaned within the last three months: standard.</li><li>Longer than that, or never professionally cleaned: deep first, then a plan.</li><li>Empty home, keys changing hands: move.</li></ul><h2>About paying</h2>${faqList(FAQS[0][1].slice(1))}</section>${closing('See the price for your home')}`, schema: [faqSchema(FAQS[0][1])] });

/* ---------- areas ---------- */
add({
  path: '/service-areas/', title: 'House Cleaning Service Areas in DFW | Everything Clean in Texas', desc: `House and office cleaning in ${CITIES.length} DFW cities, including ${TOP.slice(0, 6).map((c) => c.name).join(', ')} and Lewisville. Find yours and see your price.`,
  trail: [['Home', '/'], ['Service areas']],
  body: `<section class="wrap page"><h1>Where we clean in Dallas-Fort Worth</h1><p class="lead">We start around Lewisville Lake and work outward. Pick your city for local advice and prices.</p>${map(REGIONS, ([k, name]) => { const list = CITIES.filter((c) => c.region === k); return list.length ? `<h2>${name}</h2><ul class="citylist">${map(list, (c) => `<li><a href="${cityUrl(c)}"><strong>${c.name}</strong><span>${c.line}</span></a>${c.pages.length ? `<p class="subs">${c.pages.map((x) => `<a href="${subUrl(c, x)}">${x.name}</a>`).join(' ')}</p>` : ''}</li>`)}</ul>` : ''; })}</section>
<section class="wrap narrow"><h2>Not on the list?</h2><p>Smaller towns are on the page of the city next door. Text us your ZIP code and we will tell you straight whether we can get to you.</p><div class="row">${callText}</div></section>${closing()}` });
const words = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const pickText = (c) => { const [id, size, why] = c.pick, s = byId(id), q = size && quote({ service: id, size }); return `<section class="wrap narrow"><h2>If you book one thing in ${c.name}</h2><p><a href="${url(s)}"><strong>${s.name}</strong></a>: ${why}${q?.price ? ` For example, a home of ${SIZES.find((z) => z.id === size).label.toLowerCase()} (${SIZES.find((z) => z.id === size).rooms}) is $${q.price} plus tax.` : s.group === 'home' ? ' Send us the size and we will reply with one price.' : ' We quote it after a short walk-through.'}</p><p>We clean across the city, including ${words(c.areas)}.${c.also?.length ? ` We also cover ${words(c.also)}.` : ''}</p></section>`; };
const priceTable = (id, freq) => (!RATES[id] ? '<p>We price this one for your home. Send the size and we will reply with one price.</p>' : `${table('Prices', ['Home size', ...(freq ? planRows.map((f) => f.label) : ['Price'])], map(priced, (z, i) => `<tr>${sizeCell(z)}${freq ? map(planRows, (f) => `<td>$${quote({ service: id, size: z.id, frequency: f.id }).recurring}</td>`) : `<td>$${RATES[id].base[i]}</td>`}</tr>`))}<p class="note">${rooms} ${freq ? 'Plan prices start with your second visit. ' : ''}Over 3,500 square feet or 6 bedrooms, we send a custom quote. ${tax}</p>`);
for (const c of CITIES) {
  const local = posts.filter((p) => p.city === c.slug);
  const reading = local.length ? `<h2>Worth reading</h2><ul class="ticks">${map(local, (p) => `<li><a href="${postUrl(p)}">${p.title}</a></li>`)}</ul>` : '';
  const nearby = `<h2>Nearby</h2><ul class="cities">${map(c.near.map((n) => CITIES.find((x) => x.slug === n)), (n) => `<li><a href="${cityUrl(n)}">${n.name}</a></li>`)}</ul>`;
  const service = (name, u) => ({ '@type': 'Service', name: `${name} in ${c.name}`, serviceType: name, provider: { '@id': `${BIZ.site}/#business` }, areaServed: { '@type': 'City', name: `${c.name}, TX` }, url: BIZ.site + u });
  add({
    path: cityUrl(c), title: `${c.title || 'House Cleaning'} in ${c.name}, TX | Everything Clean in Texas`, desc: `Flat-price house cleaning and maid service in ${c.name}, TX, from $${fromPrice('standard')}. ${c.line}`.slice(0, 165),
    trail: [['Home', '/'], ['Service areas', '/service-areas/'], [c.name]], schema: [service('House cleaning', cityUrl(c)), faqSchema([c.faq])],
    body: `<section class="wrap split"><div><h1>${c.title ? c.title.replace(/ ([A-Z])/g, (m) => m.toLowerCase()) : 'House cleaning'} in ${c.name}</h1><p class="lead">${c.line}</p>${map(c.body, (p) => `<p>${p}</p>`)}<div class="row">${book()}${callText}</div></div><div class="art pattern">${MARK('#86DAD3', '#0B3F43')}</div></section>
${pickText(c)}
${c.pages.length ? `<section class="wrap"><h2>More in ${c.name}</h2><ul class="citylist">${map(c.pages, (x) => `<li><a href="${subUrl(c, x)}"><strong>${x.name}</strong><span>${x.lead}</span></a></li>`)}</ul></section>` : ''}
<section class="wrap"><h2>What a standard clean costs in ${c.name}</h2>${priceTable('standard')}<p class="note">Also available: ${SERVICES.slice(1).filter((x) => !c.pages.some((y) => y.service === x.id)).map((x) => `<a href="${url(x)}">${x.name.toLowerCase().replace('airbnb', 'Airbnb')}</a>`).join(', ')}.</p></section>
<section class="wrap narrow"><h2>Asked in ${c.name}</h2>${faqList([c.faq])}${reading}${nearby}</section>${closing()}` });
  for (const x of c.pages) {
    const u = subUrl(c, x), q = `?service=${x.service}${x.freq ? `&frequency=${x.freq}` : ''}`, svc = byId(x.service);
    add({
      path: u, title: `${x.name} in ${c.name}, TX | Everything Clean in Texas`, desc: `${x.lead} Flat prices for ${x.name.toLowerCase()} in ${c.name}, booked online.`.slice(0, 165),
      trail: [['Home', '/'], ['Service areas', '/service-areas/'], [c.name, cityUrl(c)], [x.name]], schema: [service(x.name, u), faqSchema([x.faq])],
      body: `<section class="wrap split"><div><h1>${x.name.replace(/[Mm]ove-(in|out)/g, '<span class="nb">$&</span>')} in ${c.name}</h1><p class="lead">${x.lead}</p>${map(x.body, (p) => `<p>${p}</p>`)}<div class="row">${book(q)}${callText}</div></div><div class="art">${ART[svc.art]}</div></section>
<section class="wrap narrow"><h2>Where we spend the time</h2><ul class="ticks">${map(x.list, (t) => `<li>${t}</li>`)}</ul><p class="note"><a href="${x.freq ? '/services/recurring-cleaning/' : url(svc)}">See the full checklist</a></p></section>
<section class="wrap"><h2>${x.name} prices</h2>${priceTable(x.service, x.freq)}</section>
<section class="wrap narrow"><h2>Asked in ${c.name}</h2>${faqList([x.faq])}<h2>More for ${c.name}</h2><ul class="cities"><li><a href="${cityUrl(c)}">House cleaning</a></li>${map(c.pages.filter((y) => y !== x), (y) => `<li><a href="${subUrl(c, y)}">${y.name}</a></li>`)}</ul>${nearby}</section>${closing(undefined, q)}` });
  }
}

/* ---------- recurring plans ---------- */
const planFaq = [['Is there a contract?', 'No. Change, skip or stop any time with at least 24 hours’ notice.'], ['Do I have to be home?', 'No. Most people are at work. We text when we lock up.'], ['What is the first visit like?', 'It is charged at the one-time price and takes a little longer. If the home has gone more than three months without a thorough clean, start with a deep clean.']];
add({
  path: '/services/recurring-cleaning/', title: 'Weekly and Biweekly House Cleaning in DFW | Everything Clean in Texas', desc: 'Weekly, two-week and four-week house cleaning plans in DFW with up to 20% off. No contract. See your price online.',
  trail: [['Home', '/'], ['Services', '/services/'], ['Recurring cleaning']], schema: [faqSchema(planFaq)],
  body: `<section class="wrap split"><div><h1>Recurring house cleaning in DFW</h1><p class="lead">Take it off the list once, and it stays off.</p><p>Pick a rhythm and keep the same day. Your price drops from the second visit, and there is no contract holding you to it.</p><div class="row">${book('?service=standard&frequency=biweekly')}${callText}</div></div><div class="art">${ART.sofa}</div></section>
<section class="wrap narrow"><h2>Which one fits?</h2><ul class="ticks"><li><strong>Every week, 20% off:</strong> kids, pets, or a house that is always full.</li><li><strong>Every 2 weeks, 15% off:</strong> a good place to start for most homes.</li><li><strong>Every 4 weeks, 10% off:</strong> you keep up, and want the big jobs done.</li></ul></section>
<section class="wrap"><h2>Plan prices per visit</h2>${priceTable('standard', true)}</section><section class="wrap"><h2>What is covered</h2>${checklist(1)}</section>
<section class="wrap narrow"><h2>Common questions</h2>${faqList(planFaq)}<h2>Plans by city</h2><ul class="cities">${map(CITIES.flatMap((c) => c.pages.filter((x) => x.freq).map((x) => [c, x])), ([c, x]) => `<li><a href="${subUrl(c, x)}">${c.name}</a></li>`)}</ul></section>${closing(undefined, '?service=standard&frequency=biweekly')}` });

/* ---------- blog ---------- */
if (posts.length) add({
  path: '/blog/', title: 'Cleaning Guides for DFW Homes | Everything Clean in Texas', desc: 'Practical cleaning checklists and guides for homes in Lewisville, Flower Mound and nearby cities.', trail: [['Home', '/'], ['Blog']],
  body: `<section class="wrap page"><h1>Useful, then clean</h1><p class="lead">Checklists and answers for homes around here.</p><ul class="citylist">${map(posts, (p) => `<li><a href="${postUrl(p)}"><strong>${p.title}</strong><span>${p.desc}</span></a></li>`)}</ul></section>${closing()}` });
for (const p of posts) {
  const c = CITIES.find((x) => x.slug === p.city), x = c?.pages.find((y) => y.slug === p.page), link = x ? [subUrl(c, x), `${x.name} in ${c.name}`] : c ? [cityUrl(c), `House cleaning in ${c.name}`] : ['/services/', 'See our services'];
  add({
    path: postUrl(p), title: `${p.title}`, desc: p.desc, trail: [['Home', '/'], ['Blog', '/blog/'], [p.title]],
    schema: [{ '@type': 'BlogPosting', headline: p.title, description: p.desc, datePublished: p.date, url: BIZ.site + postUrl(p), image: `${BIZ.site}/img/og.png`, author: { '@id': `${BIZ.site}/#business` }, publisher: { '@id': `${BIZ.site}/#business` } }],
    body: `<article class="wrap narrow page prose post"><h1>${p.title}</h1><p class="note"><time datetime="${p.date}">${niceDate(p.date)}</time></p>${map(p.blocks, ([t, v]) => (t === 'h' ? `<h2>${v}</h2>` : t === 'ul' ? `<ul class="ticks">${map(v, (li) => `<li>${li}</li>`)}</ul>` : `<p>${v}</p>`))}<div class="row"><a class="btn" href="${link[0]}">${link[1]}</a></div></article>${closing()}` });
}

/* ---------- about, faq, contact ---------- */
add({
  path: '/about/', title: "About La'Neacca Brown and Everything Clean in Texas", desc: `${BIZ.name} is an owner-run cleaning company in ${BIZ.region}, started by ${BIZ.owner}.`, trail: [['Home', '/'], ['About']],
  body: `<section class="wrap split"><div><h1>Run by ${BIZ.owner}</h1><p class="lead">${BIZ.name} exists because a full life should not come with a second shift.</p><p>Most of the people we clean for are carrying a list nobody else can see: the appointment, the permission slip, the birthday, the bathroom. We cannot do all of it. We can do the bathroom, and we can do it without you having to manage us.</p><p>${BIZ.ownerFirst} owns the company and answers for the work. If something is not right, she wants to hear it from you.</p><div class="row">${book()}${callText}</div></div><div class="art pattern">${MARK('#86DAD3', '#0B3F43')}</div></section>
<section class="wrap narrow"><h2>How we work</h2><ul class="ticks"><li>You see one price before you book, not a range at the door.</li><li>You get a text to confirm, and you never have to chase us.</li><li>We ask before we move, open or throw out anything you did not mention.</li><li>If we miss something, tell us within 24 hours and we come back free.</li></ul></section>${closing()}` });
add({
  path: '/faq/', title: 'House Cleaning Questions, Answered | Everything Clean in Texas', desc: 'Prices, payment, pets, supplies, rescheduling and what happens if something is missed.', trail: [['Home', '/'], ['Questions']], schema: [faqSchema(FAQS.flatMap(([, i]) => i))],
  body: `<section class="wrap narrow page"><h1>Good questions</h1>${map(FAQS, ([t, i]) => `<h2>${t}</h2>${faqList(i)}`)}</section>${closing('Still wondering?')}` });
add({
  path: '/contact/', title: 'Contact Everything Clean in Texas | Call or Text 682-438-3582', desc: `Call or text ${BIZ.phone}, or send a booking request online. ${BIZ.hoursText}.`, trail: [['Home', '/'], ['Contact']],
  body: `<section class="wrap narrow page"><h1>Call, text or book</h1><p class="lead">Texting is usually easiest. Send your home size, how many bathrooms and what is bugging you most.</p><p class="phone"><a href="tel:${BIZ.tel}">${BIZ.phone}</a></p><div class="row"><a class="btn" href="sms:${BIZ.tel}">Text us</a><a class="btn quiet" href="/book/">Book online</a></div><dl><dt>Hours</dt><dd>${BIZ.hoursText}</dd><dt>Location</dt><dd>${BIZ.address.city ? `${BIZ.address.city}, TX` : esc(BIZ.locationText)}</dd>${BIZ.email ? `<dt>Email</dt><dd><a href="mailto:${BIZ.email}">${BIZ.email}</a></dd>` : ''}</dl></section>` });

/* ---------- booking ---------- */
const field = (id, label, extra = '', opt) => `<div class="f"><label for="${id}">${label}${opt ? ' <span>(optional)</span>' : ''}</label><input id="${id}" name="${id}" ${extra}><p class="err" id="${id}-err" hidden></p></div>`;
add({
  path: '/book/', cls: 'booking', title: 'Book a Cleaning and See Your Price | Everything Clean in Texas', desc: 'Pick your clean, home size and extras, see one flat price and hold a time. No card needed.', trail: [['Home', '/'], ['Book']],
  body: `<section class="wrap page"><h1>Build your list</h1><form id="book" novalidate><div class="cols"><div class="qs">
<fieldset><legend>What needs doing?</legend><div class="f"><label for="service">Service</label><select id="service" name="service"><optgroup label="Home">${map(HOME, (s) => `<option value="${s.id}" data-home>${s.name}${s.pack && s.id !== 'luxe' ? ` (${s.pack})` : ''}</option>`)}</optgroup><optgroup label="Business">${map(WORK, (s) => `<option value="${s.id}">${s.name}</option>`)}</optgroup></select></div>
<div data-only="home"><div class="f"><label for="size">Home size</label><select id="size" name="size">${options(sized, TYPICAL)}</select></div><div class="two"><div class="f"><label for="beds">Bedrooms</label><select id="beds" name="beds">${options(BEDS, String(typical.beds))}</select></div><div class="f"><label for="baths">Bathrooms</label><select id="baths" name="baths">${options(BATHS, String(typical.baths))}</select></div></div></div>
<div data-only="standard" class="f"><span class="lab" id="freq-l">How often?</span><div class="chips" role="radiogroup" aria-labelledby="freq-l">${map(FREQUENCIES, (f, i) => `<label><input type="radio" name="frequency" value="${f.id}"${i ? '' : ' checked'}><span>${f.label}${f.off ? ` <small>${f.off * 100}% off</small>` : ''}</span></label>`)}</div></div></fieldset>
<fieldset data-only="home"><legend>Anything you have been skipping?</legend><div class="adds">${map(ADDONS, (a) => `<div class="ad"><label><input type="checkbox" name="addons" value="${a.id}"><span class="box"></span><span class="t">${a.label}</span><span class="p">+${money(a)}</span></label>${a.unit ? `<div class="many" hidden><span id="nl-${a.id}">How many ${a.unit}s?</span><input type="number" id="n-${a.id}" min="1" max="${MAX_UNITS}" value="1" inputmode="numeric" aria-labelledby="nl-${a.id}"></div>` : ''}</div>`)}</div><p class="hint">Bundle prices apply by themselves when they save you money.</p></fieldset>
<fieldset data-only="home"><legend>Does one of these fit you?</legend><div class="f"><label for="discount">Discount <span>(one per visit, first visit only)</span></label><select id="discount" name="discount">${options(DISCOUNTS.map((d) => ({ id: d.id, label: d.label + (d.pct ? `, ${d.pct * 100}% off` : d.off ? `, $${d.off} off $${d.min} or more` : '') })), 'none')}</select><p class="hint">We check it with you when we confirm.</p></div></fieldset>
<fieldset data-only="home" id="when"><legend>When works?</legend><p class="hint">Pick a day, or skip this and we will find a time together.</p><div id="days" class="days" role="radiogroup" aria-label="Day"></div><button type="button" class="link" id="more" hidden>Show more days</button><div id="arr" class="chips" role="radiogroup" aria-label="Arrival window" hidden></div><p class="err" id="date-err" hidden></p></fieldset>
<fieldset><legend>Where should we send the confirmation?</legend><div class="two">${field('name', 'Your name', 'autocomplete="name" required maxlength="80"')}${field('phone', 'Mobile phone', 'type="tel" autocomplete="tel" inputmode="tel" required maxlength="30"')}</div><div class="two">${field('email', 'Email', 'type="email" autocomplete="email" maxlength="120"', 1)}${field('zip', 'ZIP code', 'inputmode="numeric" autocomplete="postal-code" maxlength="5"', 1)}</div>${field('address', 'Street address', 'autocomplete="street-address" maxlength="160"', 1)}
<div class="f"><span class="lab" id="pref-l">Best way to reach you</span><div class="chips" role="radiogroup" aria-labelledby="pref-l">${map([['text', 'Text'], ['call', 'Call'], ['email', 'Email']], ([v, l], i) => `<label><input type="radio" name="contact_pref" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`)}</div></div>
<div class="f"><label for="message">Anything we should know? <span>(optional)</span></label><textarea id="message" name="message" rows="4" maxlength="1500" aria-describedby="msg-h"></textarea><p class="hint" id="msg-h">Pets, allergies, delicate surfaces, parking. Please do not put door or alarm codes here.</p></div>
<label class="tick"><input type="checkbox" id="marketing_ok" name="marketing_ok"><span>Send me the occasional offer by text. Not required to book. Reply STOP any time.</span></label>
<div class="hp" aria-hidden="true"><label for="website">Leave this empty</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div><div id="turnstile"></div><p class="err" id="form-err" role="alert" hidden></p></fieldset></div>
<aside class="total" aria-live="polite"><h2>Your clean</h2><ul id="t-list"></ul><p class="amt" id="t-price"></p><p id="t-note"></p><button class="btn" id="send">Send my request</button><p class="hint">No card needed. By sending this, you agree that we may text, call or email you about it. Message and data rates may apply. <a href="/privacy/">Privacy</a></p></aside></div></form>
<div id="done" class="thanks" tabindex="-1" hidden></div><noscript><p>This form needs JavaScript. Call or text ${BIZ.phone} and we will book you by phone.</p></noscript></section>` });

/* ---------- legal, 404, owner dashboard ---------- */
const doc = (path, h, desc, body) => add({ path, title: `${h} | ${BIZ.name}`, desc, trail: [['Home', '/'], [h]], body: `<section class="wrap narrow page prose"><h1>${h}</h1>${body}</section>` });
doc('/privacy/', 'Privacy', 'What we collect when you ask for a cleaning, and what we do with it.', `<p>${BIZ.legalName} runs this website. This page says what we collect and why.</p><h2>What we collect</h2><p>What you type into the booking form: your name, phone number, email, address, home details, notes and preferred time. We also record the page or ad that brought you here. To stop spam, we keep a scrambled version of your internet address for a short time.</p><h2>How we use it</h2><p>To price, schedule and carry out your cleaning, and to contact you about it. We send offers only if you ticked that box.</p><h2>Text messages</h2><p>If you give us your number, we may text you about your request or appointment. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. We do not sell or share your mobile number or text consent with third parties for their marketing.</p><h2>Who else sees it</h2><p>The services that run our website, database, calendar and email, only so they can do that job. We do not sell your information.</p><h2>Your choices</h2><p>Call or text ${BIZ.phone} to see, correct or delete what we have about you.</p>`);
doc('/terms/', 'Terms of service', 'How booking, changes, payment and fixes work.', `<h2>Booking</h2><p>Sending a request holds a time. The appointment is confirmed when we text, call or email you back.</p><h2>Prices</h2><p>Online prices are based on the size, rooms and extras you enter, for a home in ordinary condition. They do not include sales tax. Discounts are one per visit and do not combine. If the home needs much more than described, we will give you a new price before we start, and you can say no.</p><h2>Payment</h2><p>Payment is due when the clean is finished.</p><h2>Changes</h2><p>Reschedule or cancel free up to 24 hours before your arrival window.</p><h2>If something is not right</h2><p>Tell us within 24 hours and we will return to fix what was missed at no charge.</p><h2>What we do not do</h2><p>Mold, biohazards, pest problems, hoarding cleanup, hauling, and work above the reach of a step stool.</p>`);
add({ path: '/404', noindex: true, title: 'Page not found | Everything Clean in Texas', desc: 'That page is not here.', body: `<section class="wrap narrow page"><h1>That page got tidied away</h1><p class="lead">It may have moved. Try one of these.</p><div class="row"><a class="btn" href="/">Go home</a><a class="btn quiet" href="/services/">See services</a></div></section>` });
const adminHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Leads | Everything Clean</title><link rel="icon" href="/img/icon.svg"><link rel="stylesheet" href="/css/site.css"><script type="module" src="/js/admin.js"></script></head><body class="admin"><header class="top"><div class="wrap"><span class="logo">${logo}</span><button class="btn quiet small" id="out" hidden>Sign out</button></div></header><main class="wrap" id="main">
<form id="login" hidden><h1>Owner sign-in</h1><div class="f"><label for="password">Password</label><input id="password" type="password" autocomplete="current-password" required></div><p class="err" id="login-err" role="alert" hidden></p><button class="btn">Sign in</button></form>
<div id="board" hidden><div class="head"><h1>Leads</h1><a class="btn quiet small" href="/api/admin/leads.csv" download>Download spreadsheet</a></div><p id="health" class="note"></p><div class="filters" id="filters"></div><div id="leads"></div><section><h2>Days off</h2><p>Blocked days disappear from the booking page.</p><form id="block" class="row"><label for="block-date">Date</label><input type="date" id="block-date" required><label for="block-why">Reason</label><input id="block-why" maxlength="80" placeholder="Family day"><button class="btn small">Block this day</button></form><p id="block-msg" role="status"></p><ul id="blocks"></ul></section></div></main></body></html>`;

/* ---------- write files ---------- */
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(join(root, 'public'), out, { recursive: true });
const put = async (p, s) => { const f = join(out, p); await mkdir(dirname(f), { recursive: true }); await writeFile(f, s); };
for (const p of pages) await put(p.path === '/404' ? '404.html' : `${p.path}index.html`, p.html);
await put('admin/index.html', adminHtml);
await put('css/site.css', await readFile(join(root, 'src/site.css'), 'utf8'));
await put('js/pricing.js', await readFile(join(root, 'src/pricing.mjs'), 'utf8'));
for (const f of ['app', 'admin']) await put(`js/${f}.js`, await readFile(join(root, `src/${f}.js`), 'utf8'));
await put('img/icon.svg', await readFile(join(root, 'brand/logo/mark-egg.svg'), 'utf8'));
for (const n of ['egg', 'ink']) await put(`img/pattern-${n}.svg`, await readFile(join(root, `brand/pattern-${n}.svg`), 'utf8'));
const live = pages.filter((p) => !p.noindex);
await put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${map(live, (p) => `<url><loc>${BIZ.site}${p.path}</loc><lastmod>${posts.find((x) => postUrl(x) === p.path)?.date || (p.path === '/blog/' && posts[0].date) || BIZ.updated}</lastmod></url>\n`)}</urlset>\n`);
await put('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${BIZ.site}/sitemap.xml\n`);
await put(`${BIZ.indexNow}.txt`, BIZ.indexNow);
await put('site.webmanifest', JSON.stringify({ name: BIZ.name, short_name: 'Everything Clean', start_url: '/', display: 'browser', background_color: '#86DAD3', theme_color: '#86DAD3', icons: [{ src: '/img/mark-512.png', sizes: '512x512', type: 'image/png' }] }));
if (posts.length) await put('blog/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${BIZ.name}</title><link>${BIZ.site}/blog/</link><description>Cleaning guides for DFW homes</description>${map(posts, (p) => `<item><title>${esc(p.title)}</title><link>${BIZ.site}${postUrl(p)}</link><guid>${BIZ.site}${postUrl(p)}</guid><pubDate>${new Date(`${p.date}T12:00:00Z`).toUTCString()}</pubDate><description>${esc(p.desc)}</description></item>`)}</channel></rss>`);

/* Plain-text versions for AI assistants. Built from the same data as the pages, so the facts always match. */
const L = (n, u, d) => `- [${n}](${BIZ.site}${u}): ${d}\n`;
const facts = `- Business: ${BIZ.name} (legal name ${BIZ.legalName})
- Owner: ${BIZ.owner}
- Phone, call or text: ${BIZ.phone}
- Website: ${BIZ.site}
- Book online: ${BIZ.site}/book/
- Hours: ${BIZ.hoursText}
- Closest cities: ${CITIES.filter((c) => c.wave === 1).map((c) => `${c.name}, TX`).join('; ')}\n- Also serves: ${CITIES.filter((c) => c.wave > 1).map((c) => c.name).join(', ')}
- Pricing: one flat price per visit, shown before booking. Before sales tax, standard cleaning starts at $${fromPrice('standard')}, deep at $${fromPrice('deep')}, move-in or move-out at $${fromPrice('move')}, offices at $${OFFICE.min} a visit.
- Plans: ${FREQUENCIES.slice(1).map((f) => `${f.label.toLowerCase()} ${f.off * 100}% off`).join(', ')}, starting with the second visit. No contract.
- Payment: after the clean. No card is needed to request a booking.
`;
const intro = `# ${BIZ.name}\n\n> Owner-run house and office cleaning company in Dallas-Fort Worth, Texas, starting around Lewisville Lake. Customers see a flat price online and hold a time in about two minutes.\n\n${facts}\n`;
await put('llms.txt', `${intro}## Services\n\n${map(SERVICES, (s) => L(s.name, url(s), `${s.line}${` ${from(s)}.`}`))}${L('Recurring cleaning', '/services/recurring-cleaning/', 'Weekly, two-week and four-week plans.')}
## Prices and booking\n\n${L('Pricing', '/pricing/', 'Prices by home size for every home service.')}${L('Add-ons', '/add-ons/', 'Set prices for the oven, fridge, windows, blinds and more, plus bundles.')}${L('Book', '/book/', 'Price builder and calendar.')}${L('Questions', '/faq/', 'Payment, pets, supplies, changes and fixes.')}
## Service areas\n\n${map(CITIES, (c) => L(`House cleaning in ${c.name}`, cityUrl(c), c.line) + map(c.pages, (x) => L(`${x.name} in ${c.name}`, subUrl(c, x), x.lead)))}${L('All service areas', '/service-areas/', 'Every city we travel to.')}
${posts.length ? `## Guides\n\n${map(posts, (p) => L(p.title, postUrl(p), p.desc))}\n` : ''}## Optional\n\n${L('Full text', '/llms-full.txt', 'Everything above with complete prices, checklists and answers.')}${L('About', '/about/', 'Who runs the company and how it works.')}`);
const qa = (i) => map(i, ([q, a]) => `**${q}** ${a}\n\n`);
const cell = (v) => (v === '+' ? 'Add-on' : v ? 'Yes' : 'No');
await put('llms-full.txt', `${intro}## Prices by home size\n\n${rooms} ${tax}\n\n| Home size | Standard | Deep | Move |\n|---|---|---|---|\n${map(SIZES, (z, i) => `| ${sizeName(z)} | ${['standard', 'deep', 'move'].map((k) => (RATES[k].base[i] ? `$${RATES[k].base[i]}` : 'Custom quote')).join(' | ')} |\n`)}
## Offices\n\n${officeNote}\n\n## Newly built homes, per square foot\n\n${map(BUILD.phases, (p) => `- ${p.label}, $${p.rate.toFixed(2)}: ${p.note}\n`)}${buildNote}\n
## Plan prices per visit, standard cleaning\n\n| Home size | ${planRows.map((f) => f.label).join(' | ')} |\n|---|---|---|---|\n${map(priced, (z) => `| ${sizeName(z)} | ${planRows.map((f) => `$${quote({ service: 'standard', size: z.id, frequency: f.id }).recurring}`).join(' | ')} |\n`)}
## Add-ons\n\n${map(ADDONS, (a) => `- ${a.label}, ${money(a)}: ${a.note}\n`)}
## Bundles\n\n${map(BUNDLES, (b) => `- ${b.label}, $${b.price}: ${b.note}\n`)}
## What each clean covers\n\n| Task | Standard | Deep | Move |\n|---|---|---|---|\n${map(CHECKLIST, ([room, rows]) => map(rows, (r) => `| ${room}: ${r[0]} | ${r.slice(1).map(cell).join(' | ')} |\n`))}
## Services\n\n${map(SERVICES, (s) => `### ${s.name}\n${BIZ.site}${url(s)}\n\n${s.lead} ${s.line}\n\nGood for: ${s.good.join('; ')}.\n\n${qa(s.faqs)}`)}## Cities\n\n${map(CITIES, (c) => `### House cleaning in ${c.name}, TX\n${BIZ.site}${cityUrl(c)}\n\n${c.line} ${c.body.join(' ')} Areas: ${c.areas.join(', ')}.${c.also?.length ? ` Also covers ${c.also.join(', ')}.` : ''}\n\n${qa([c.faq])}${map(c.pages, (x) => `#### ${x.name} in ${c.name}\n${BIZ.site}${subUrl(c, x)}\n\n${x.lead} ${x.body.join(' ')}\n\n${qa([x.faq])}`)}`)}## Questions\n\n${map(FAQS, ([t, i]) => `### ${t}\n\n${qa(i)}`)}${map(posts, (p) => `## ${p.title}\n${BIZ.site}${postUrl(p)}\n\n${map(p.blocks, ([t, v]) => (t === 'h' ? `### ${v}\n\n` : t === 'ul' ? `${v.map((x) => `- ${x}`).join('\n')}\n\n` : `${v}\n\n`))}`)}`);
await put('_headers', `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self' https://challenges.cloudflare.com${BIZ.ga4 ? ' https://www.googletagmanager.com' : ''}; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'${BIZ.ga4 ? ' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com' : ''}; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
/llms*.txt
  Content-Type: text/plain; charset=utf-8
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
https://:project.:subdomain.workers.dev/*
  X-Robots-Tag: noindex
`);
if (PREVIEW) await writeFile(join(root, 'preview-pages.json'), JSON.stringify(pages));
console.log(`Built ${pages.length} pages.`);
