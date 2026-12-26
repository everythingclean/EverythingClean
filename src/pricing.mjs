// One price book. The website, the quote builder and the server all read this file,
// so a change here changes the price everywhere at once.
// Source: La'Neacca Brown's approved price sheet, December 2026. Prices do not include sales tax.

// Each size covers the bedrooms and bathrooms listed. More rooms than that cost extra.
export const SIZES = [
  { id: 's1', label: 'Up to 600 sq ft', rooms: 'Studio, 1 bath', beds: 0, baths: 1 },
  { id: 's2', label: '601 to 900 sq ft', rooms: '1 bed, 1 bath', beds: 1, baths: 1 },
  { id: 's3', label: '901 to 1,200 sq ft', rooms: '2 bed, 1 bath', beds: 2, baths: 1 },
  { id: 's4', label: '1,201 to 1,500 sq ft', rooms: '2 bed, 2 bath', beds: 2, baths: 2 },
  { id: 's5', label: '1,501 to 2,000 sq ft', rooms: '3 bed, 2 bath', beds: 3, baths: 2 },
  { id: 's6', label: '2,001 to 3,000 sq ft', rooms: '4 bed, 3 bath', beds: 4, baths: 3 },
  { id: 's7', label: '3,001 to 3,500 sq ft', rooms: '5 bed, 3 bath', beds: 5, baths: 3 },
  { id: 's8', label: 'Over 3,500 sq ft', rooms: '6 or more bedrooms', beds: 5, baths: 3 }, // always a custom quote
];
export const TYPICAL = 's5'; // the home used in examples
export const BEDS = [{ id: '0', label: 'Studio' }, '1', '2', '3', '4', '5', '6+']; // 6+ is always a custom quote
export const BATHS = ['1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5+'];
export const EXTRA_BATH = 35; // per full bathroom past the size's own. A half bath is free.
export const EXTRA_BED = 30;

// Price by size. A home service that is not listed here is always quoted by hand.
export const RATES = {
  standard: { base: [99, 129, 149, 169, 199, 259, 319] },
  deep: { base: [179, 219, 249, 279, 329, 399, 499] },
  move: { base: [249, 299, 339, 369, 429, 529, 629] },
};
// Starting prices for work that is quoted.
const FROM = { luxe: 299, office: 150, construction: 300 };
// Our estimate of cleaner-hours by size (labor, not clock time). Used only to hold enough time.
export const HOURS = {
  standard: [2, 2.5, 3, 3, 4, 4.5, 5.5, 7],
  deep: [3.5, 4.5, 5, 6, 7, 8.5, 10, 12],
  luxe: [5, 6, 6.5, 7.5, 8.5, 10, 11.5, 13.5],
  move: [4, 5, 5.5, 6.5, 7.5, 9, 10.5, 13],
  turnover: [2, 2.5, 3, 3.5, 4, 5, 6, 7],
  event: [2.5, 3, 3.5, 4, 4.5, 5.5, 6.5, 8],
};
// Discounts apply to standard cleans from the second visit on.
export const FREQUENCIES = [
  { id: 'once', label: 'Just once', off: 0 },
  { id: 'monthly', label: 'Every 4 weeks', off: 0.1 },
  { id: 'biweekly', label: 'Every 2 weeks', off: 0.15 },
  { id: 'weekly', label: 'Every week', off: 0.2 },
];
// One per visit, first visit only. The owner checks eligibility when she confirms.
export const DISCOUNTS = [
  { id: 'none', label: 'None' },
  { id: 'new', label: 'New customer', off: 20, min: 150 },
  { id: 'friend', label: 'A friend sent me', off: 20, min: 150 },
  { id: 'service', label: 'Military, senior or first responder', pct: 0.1 },
];
// unit: priced per item, so the customer picks how many.
export const ADDONS = [
  { id: 'fridge', label: 'Inside the fridge', price: 45, hours: 0.5, note: 'Shelves and drawers out, washed, dried and put back.' },
  { id: 'oven', label: 'Inside the oven', price: 45, hours: 0.75, note: 'Racks, door glass and the baked-on spots.' },
  { id: 'microwave', label: 'Inside the microwave', price: 15, hours: 0.25, note: 'Plate out, walls, roof and door wiped clean.' },
  { id: 'cabinets', label: 'Inside empty cabinets', price: 60, hours: 1, note: 'Kitchen cabinets and drawers, wiped out once they are empty.' },
  { id: 'windows', label: 'Inside windows', price: 8, unit: 'window', hours: 0.15, note: 'The glass, from indoors.' },
  { id: 'blinds', label: 'Detailed blinds', price: 10, unit: 'window', hours: 0.2, note: 'Slat by slat. Already part of a deep clean.' },
  { id: 'baseboards', label: 'Baseboards by hand', price: 45, hours: 0.75, note: 'Hand-wiped, every room. Already part of a deep clean.' },
  { id: 'bathroom', label: 'Bathroom Refresh', price: 59, unit: 'bathroom', hours: 0.75, note: 'Detailed shower, tub, tile and fixtures. Already part of a deep clean.' },
  { id: 'walls', label: 'Wall spot cleaning', price: 45, hours: 0.75, note: 'Fingerprints, scuffs and splashes you can point to.' },
  { id: 'linens', label: 'Bed linens changed', price: 15, unit: 'bed', hours: 0.2, note: 'Leave clean sheets out and we will make the bed with them.' },
  { id: 'garage', label: 'Garage cleaning', price: 65, hours: 1, note: 'Swept out, cobwebs down, clear surfaces wiped.' },
  { id: 'patio', label: 'Patio cleaning', price: 50, hours: 0.75, note: 'Swept, cobwebs down, table and chairs wiped.' },
  { id: 'eco', label: 'Eco-friendly products', price: 20, hours: 0, note: 'We use eco-friendly products for the whole visit.' },
];
export const MAX_UNITS = 40;
// Applied automatically whenever they cost less than the same add-ons one by one.
export const BUNDLES = [
  { id: 'kitchen', label: 'Kitchen Refresh', price: 89, covers: { fridge: 1, oven: 1, microwave: 1 }, note: 'Inside the fridge, oven and microwave' },
  { id: 'home', label: 'Home Refresh', price: 109, covers: { baseboards: 1, walls: 1, windows: 5 }, note: 'Baseboards, wall spots and 5 inside windows' },
  { id: 'outdoor', label: 'Outdoor Refresh', price: 99, covers: { garage: 1, patio: 1 }, note: 'Garage and patio' },
  { id: 'appliance', label: 'Appliance Refresh', price: 79, covers: { fridge: 1, oven: 1 }, note: 'Inside the fridge and oven' },
  { id: 'window', label: 'Window Refresh', price: 65, covers: { windows: 10 }, note: 'Up to 10 inside windows' },
];
// Quoted after a look at the space, but the rates are public.
export const OFFICE = { routine: 0.12, deep: 0.25, min: 150, areas: [500, 1000, 1500, 2000, 2500, 3000, 4000, 5000] };
export const BUILD = { min: 300, areas: [1000, 2000, 3000, 4000], phases: [
  { label: 'Rough clean', rate: 0.45, note: 'First dust, floors and agreed debris' }, { label: 'Detailed clean', rate: 0.5, note: 'Fixtures, cabinets, rooms and floors' },
  { label: 'Final clean', rate: 0.35, note: 'Ready to show' }, { label: 'Touch-up', rate: 0.25, note: 'A light follow-up' },
  { label: 'Rough and final', rate: 0.75, note: 'Both visits' }, { label: 'Three-phase', rate: 1.15, note: 'Rough, detailed and touch-up' } ] };
export const byArea = (rate, area, min) => Math.max(min, Math.round(rate * area));

const DEEP = ['baseboards', 'blinds', 'bathroom'];
const INCLUDED = { deep: DEEP, luxe: [...DEEP, 'fridge', 'oven'], move: [...DEEP, 'cabinets', 'oven', 'fridge', 'microwave'] };
export const addonIncluded = (service, id) => (INCLUDED[service] || []).includes(id);
export const addonHidden = (service, id) => service === 'move' && id === 'linens'; // the home is empty
export const money = (a) => `$${a.price}${a.unit ? ` a ${a.unit}` : ''}`;

// Scheduling. DRAFT: confirm working days, crew size and arrival times.
export const SCHEDULE = {
  timeZone: 'America/Chicago',
  closedWeekdays: [0], // 0 = Sunday
  crews: 1, // jobs that can run at the same time
  cleanersPerCrew: 2,
  leadDays: 1, // earliest booking: tomorrow
  horizonDays: 45,
  halfDayHours: 4, // on-site hours that fit in one arrival window
  arrivals: [
    { id: 'am', label: '8 to 9 AM', start: '08:00', end: '12:00' },
    { id: 'pm', label: '12:30 to 1:30 PM', start: '12:30', end: '17:00' },
  ],
};

/** Add-ons travel as text: "fridge", or "windows:6" when there is a count. Returns clean [{ addon, n }], one per add-on. */
export function readAddons(list) {
  const want = new Map((Array.isArray(list) ? list : []).filter((x) => typeof x === 'string').map((x) => x.split(':')));
  return ADDONS.filter((a) => want.has(a.id)).map((addon) => ({ addon, n: addon.unit ? Math.min(MAX_UNITS, Math.max(1, parseInt(want.get(addon.id), 10) || 1)) : 1 }));
}
export const writeAddons = (list) => readAddons(list).map(({ addon, n }) => (addon.unit ? `${addon.id}:${n}` : addon.id));
export const addonText = ({ addon, n }) => (addon.unit ? `${addon.label}, ${n} ${addon.unit}${n > 1 ? 's' : ''}` : addon.label);

function cheapest(picked) {
  let best = null;
  for (let mask = 0; mask < 1 << BUNDLES.length; mask++) {
    const used = BUNDLES.filter((_, i) => mask & (1 << i)), left = new Map(picked.map(({ addon, n }) => [addon.id, n]));
    let cost = 0;
    for (const b of used) { cost += b.price; for (const [id, n] of Object.entries(b.covers)) if (left.has(id)) left.set(id, Math.max(0, left.get(id) - n)); }
    for (const { addon } of picked) cost += addon.price * left.get(addon.id);
    if (!best || cost < best.cost) best = { cost, bundles: used.map((b) => b.label) };
  }
  return best;
}

/** Returns { price, recurring, bundles, saved, discount, hours, fullDay } or { custom: true, hours, fullDay }. Before tax. */
export function quote({ service, size, beds, baths, frequency = 'once', addons = [], discount = 'none' }) {
  const i = SIZES.findIndex((s) => s.id === size), rate = RATES[service];
  if (i < 0 || !HOURS[service]) return { custom: true, fullDay: false };
  const wantBeds = beds === undefined || beds === '' ? SIZES[i].beds : parseInt(beds, 10), wantBaths = Math.floor(baths === undefined || baths === '' ? SIZES[i].baths : parseFloat(baths));
  const more = (z) => ({ beds: Math.max(0, wantBeds - z.beds), baths: Math.max(0, wantBaths - z.baths) });
  const picked = readAddons(addons).filter(({ addon: a }) => !addonIncluded(service, a.id) && !addonHidden(service, a.id));
  const x = more(SIZES[i]);
  const hours = HOURS[service][i] + x.baths * 0.5 + x.beds * 0.5 + picked.reduce((t, { addon, n }) => t + addon.hours * n, 0);
  const time = { hours: Math.round(hours * 2) / 2, fullDay: hours / SCHEDULE.cleanersPerCrew > SCHEDULE.halfDayHours };
  if (!rate || i >= rate.base.length || beds === '6+') return { custom: true, ...time };
  // Extra rooms never cost more than the next size that already has them.
  const base = Math.min(...rate.base.slice(i).map((p, k) => { const m = more(SIZES[i + k]); return p + m.beds * EXTRA_BED + m.baths * EXTRA_BATH; }));
  const { cost: extras, bundles } = cheapest(picked), listed = picked.reduce((t, { addon, n }) => t + addon.price * n, 0);
  const off = service === 'standard' ? FREQUENCIES.find((f) => f.id === frequency)?.off || 0 : 0;
  const d = DISCOUNTS.find((y) => y.id === discount) || DISCOUNTS[0], total = base + extras;
  const less = d.pct ? Math.round(total * d.pct) : d.off && total >= d.min ? d.off : 0;
  return { price: total - less, base, recurring: off ? Math.round(base * (1 - off)) + extras : null, bundles, saved: listed - extras, discount: less, ...time };
}
export const fromPrice = (service) => RATES[service]?.base[0] ?? FROM[service] ?? null;
