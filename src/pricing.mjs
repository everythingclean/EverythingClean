// One price book. The website, the quote builder and the server all read this file,
// so a change here changes the price everywhere at once.
// DRAFT PRICES: La'Neacca must approve every number before launch.

export const SIZES = [
  { id: 's1', label: 'Under 1,000 sq ft' },
  { id: 's2', label: '1,000 to 1,499 sq ft' },
  { id: 's3', label: '1,500 to 1,999 sq ft' },
  { id: 's4', label: '2,000 to 2,499 sq ft' },
  { id: 's5', label: '2,500 to 2,999 sq ft' },
  { id: 's6', label: '3,000 to 3,499 sq ft' },
  { id: 's7', label: '3,500 to 3,999 sq ft' },
  { id: 's8', label: '4,000 sq ft or more' }, // always a custom quote
];
export const BATHS = ['1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5+'];

// base: price by size. hours: cleaner-hours by size (labor, not clock time).
// The base price covers up to 2 bathrooms.
export const RATES = {
  standard: { base: [165, 195, 229, 259, 289, 329, 375], hours: [2.5, 3, 3.5, 4, 4.5, 5, 6], bath: 20 },
  deep: { base: [269, 325, 385, 435, 485, 555, 629], hours: [4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 11], bath: 30 },
  move: { base: [309, 375, 445, 505, 559, 625, 709], hours: [5, 6, 7, 8, 9, 10.5, 12], bath: 30 },
  turnover: { base: [139, 165, 195, 225, 255, 295, 339], hours: [2.5, 3, 3.5, 4, 4.5, 5, 6], bath: 20 },
  event: { base: [179, 209, 245, 279, 309, 349, 399], hours: [3, 3.5, 4, 4.5, 5, 6, 7], bath: 20 },
};
// Discounts apply to standard cleans from the second visit on.
export const FREQUENCIES = [
  { id: 'once', label: 'Just once', off: 0 },
  { id: 'monthly', label: 'Every 4 weeks', off: 0.1 },
  { id: 'biweekly', label: 'Every 2 weeks', off: 0.15 },
  { id: 'weekly', label: 'Every week', off: 0.2 },
];
export const ADDONS = [
  { id: 'fridge', label: 'Inside the fridge', price: 30, hours: 0.5, note: 'Shelves and drawers out, washed, dried and put back.' },
  { id: 'oven', label: 'Inside the oven', price: 30, hours: 0.75, note: 'Racks, door glass and the baked-on spots.' },
  { id: 'cabinets', label: 'Inside empty cabinets', price: 40, hours: 0.75, note: 'Kitchen cabinets and drawers, wiped out once they are empty.' },
  { id: 'windows', label: 'Inside windows', price: 35, hours: 0.75, note: 'Glass, sills and tracks you can reach from indoors.' },
  { id: 'laundry', label: 'Laundry, washed and folded', price: 35, hours: 0.5, note: 'Up to two loads, run while we clean and folded before we go.' },
  { id: 'linens', label: 'Fresh bed linens', price: 15, hours: 0.25, note: 'Leave clean sheets out and we will change up to two beds.' },
  { id: 'dishes', label: 'Dishes done', price: 20, hours: 0.5, note: 'Loaded, hand-washed where needed, sink left empty.' },
  { id: 'baseboards', label: 'Baseboards by hand', price: 35, hours: 0.75, note: 'Hand-wiped, every room. Already part of a deep clean.' },
  { id: 'pets', label: 'Heavy pet hair', price: 25, hours: 0.5, note: 'Extra passes on sofas, stairs and pet beds.' },
  { id: 'patio', label: 'Patio or balcony reset', price: 30, hours: 0.5, note: 'Swept, cobwebs down, table and chairs wiped.' },
];
const INCLUDED = { deep: ['baseboards'], move: ['baseboards', 'cabinets', 'oven', 'fridge', 'linens', 'laundry', 'dishes', 'pets'] };
export const addonIncluded = (service, id) => (INCLUDED[service] || []).includes(id);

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

const five = (n) => Math.round(n / 5) * 5;

/** Returns { price, recurring, hours, onsite, fullDay } or { custom: true }. */
export function quote({ service, size, baths = '2', frequency = 'once', addons = [] }) {
  const rate = RATES[service];
  const i = SIZES.findIndex((s) => s.id === size);
  if (!rate || i < 0 || i >= rate.base.length) return { custom: true };
  const extraBaths = Math.max(0, parseFloat(baths) - 2);
  const picked = ADDONS.filter((a) => addons.includes(a.id) && !addonIncluded(service, a.id));
  const extras = picked.reduce((t, a) => t + a.price, 0);
  const base = rate.base[i] + extraBaths * rate.bath;
  const off = service === 'standard' ? FREQUENCIES.find((f) => f.id === frequency)?.off || 0 : 0;
  const hours = rate.hours[i] + extraBaths * 0.5 + picked.reduce((t, a) => t + a.hours, 0);
  const onsite = hours / SCHEDULE.cleanersPerCrew;
  return {
    price: Math.round(base + extras),
    recurring: off ? five(base * (1 - off)) + extras : null,
    hours, onsite, fullDay: onsite > SCHEDULE.halfDayHours,
  };
}
export const fromPrice = (service) => (RATES[service] ? RATES[service].base[0] : null);
