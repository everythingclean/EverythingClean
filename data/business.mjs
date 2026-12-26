// Facts about the business. Everything on the site that names the company reads from here.
export const BIZ = {
  legalName: 'Everything Clean N Tx LLC',
  name: 'Everything Clean in Texas', // the "N Tx" in the legal name is said "in Texas"
  region: 'Dallas-Fort Worth',
  owner: "La'Neacca Brown",
  ownerFirst: "La'Neacca",
  phone: '682-438-3582',
  tel: '+16824383582',
  site: 'https://ecleanintx.com',
  updated: '2026-12-26', // change when page content changes; goes in the sitemap
  indexNow: '7c1e4b9a62d84f0fa3b5d90e6f217c48', // public by design: proves to Bing and others that we own the site

  // PLACEHOLDER: set the city (and street, if customers visit) to turn on address details for Google.
  address: { street: '', city: '', state: 'TX', zip: '' },
  locationText: 'Serving Dallas-Fort Worth', // placeholder until there is a business location

  email: '', // e.g. hello@ecleanintx.com once the mailbox exists
  hoursText: 'Monday to Saturday, 8 AM to 6 PM', // DRAFT: confirm
  hours: [{ days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '08:00', closes: '18:00' }],

  // Turn on only when it is true and there is paperwork to prove it. Each one adds a line across the site.
  proof: {
    insured: false,
    backgroundChecked: false,
  },
  // Real customer reviews only: { name, city, text, source, url }. The section appears once there is one.
  reviews: [],
  ga4: '', // Google Analytics ID, e.g. G-XXXXXXX
  googleVerify: '', // Search Console HTML-tag code
  // Social links appear in the footer once filled in.
  social: { instagram: '', facebook: '', tiktok: '', google: '' },
};
