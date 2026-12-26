import { fromPrice } from '../src/pricing.mjs';
// Services and questions. Add an entry here and the page, menu, sitemap and links appear on the next build.

// group: home (priced online) or business (quoted after a walk-through)
export const SERVICES = [
  {
    slug: 'standard-cleaning', id: 'standard', pack: 'Lone Star Clean', group: 'home', art: 'sofa', name: 'Standard cleaning', short: 'Standard',
    title: 'House Cleaning in Dallas-Fort Worth',
    line: 'The regular reset. Kitchen, bathrooms, floors and dust, handled every week, every two weeks or just when you need it.',
    lead: 'You know the Saturday that disappears into bathrooms and floors? This is how you get it back.',
    good: ['Homes that are lived in, not neglected', 'Weekly, two-week or four-week plans', 'A quick reset before the in-laws land'],
    faqs: [
      ['Should my first visit be a deep clean?', 'If it has been more than about three months since a thorough clean, yes. A deep clean gets buildup out of the way, and standard visits keep it that way.'],
      ['Do I need to tidy up first?', 'A quick pickup of toys and clothes helps us spend the time on cleaning. We clean around what is out, so the clearer the surfaces, the more we get done.'],
    ],
  },
  {
    slug: 'deep-cleaning', id: 'deep', pack: 'Texas Touch', group: 'home', art: 'bottle', name: 'Deep cleaning', short: 'Deep',
    title: 'Deep Cleaning in DFW',
    line: 'Everything in a standard clean, plus baseboards, blinds, fans, door frames and a detailed kitchen and bathrooms.',
    lead: 'For the places you have been meaning to get to. We start at the ceiling fan and finish at the baseboards.',
    good: ['A first visit before a regular plan', 'Homes that have gone a season without one', 'Before a baby, a holiday or a listing photo'],
    faqs: [
      ['How long does a deep clean take?', 'Two cleaners usually need between two and five hours on site, depending on size and condition. Your quote shows the estimate for your home.'],
      ['Is the inside of the oven included?', 'No. The outside of every appliance is. Inside the oven and inside the fridge are add-ons, so you only pay for them when you want them.'],
    ],
  },
  {
    slug: 'southern-luxe-cleaning', id: 'luxe', pack: 'Southern Luxe', group: 'home', art: 'sparkle', name: 'Southern Luxe deep clean', short: 'Luxe',
    title: 'Southern Luxe Deep Cleaning in DFW',
    line: 'Our deep clean with the extras already in it: inside the fridge, inside the oven, up to 5 inside windows and up to 10 empty cabinets.',
    lead: 'The whole list, handed over at once. No picking add-ons.',
    good: ['A full reset once or twice a year', 'Getting ready for a big holiday or a long stay', 'A gift for someone who would never book it herself'],
    tasks: ['Everything in our deep clean', 'Inside the fridge', 'Inside the oven', 'Up to 5 inside windows', 'Up to 10 cabinets, emptied before we arrive'],
    faqs: [
      ['How is it priced?', 'It starts at $299, and we quote the rest by the size of your home. Send your home size on the booking page and we will reply with one price.'],
      ['How is it different from a deep clean?', 'A deep clean covers the rooms. Southern Luxe adds the insides: fridge, oven, windows and empty cabinets.'],
    ],
  },
  {
    slug: 'move-in-move-out-cleaning', id: 'move', pack: 'Texas Reset', group: 'home', art: 'key', name: 'Move-in and move-out cleaning', short: 'Move',
    title: 'Move-Out and Move-In Cleaning in DFW',
    line: 'An empty-home clean, inside the cabinets, oven and fridge, so you can hand over the keys or unpack into a clean kitchen.',
    lead: 'Moving already has a hundred steps. Take this one off the list.',
    good: ['Renters working toward a deposit', 'Sellers and agents before closing', 'Families who want to unpack into clean cabinets'],
    faqs: [
      ['Does the home need to be empty?', 'Yes. We price move cleans for a home with belongings out and the power and water on. If a few things are staying, tell us in the notes.'],
      ['Will this get my deposit back?', 'We clean to a thorough move-out checklist, but the decision belongs to your landlord. Send us their checklist and we will work from it.'],
    ],
  },
  {
    slug: 'airbnb-turnover-cleaning', id: 'turnover', group: 'home', art: 'bed', name: 'Airbnb and rental turnovers', short: 'Turnover',
    title: 'Airbnb Turnover Cleaning in DFW',
    line: 'Check-out to check-in: beds made, bathrooms reset, supplies restocked from your closet and photos sent when it is ready.',
    lead: 'Your guest leaves at eleven. The next one arrives at three. You do not need to be there for any of it.',
    good: ['Airbnb and Vrbo hosts', 'Furnished mid-term rentals', 'Hosts who live across town or out of state'],
    faqs: [
      ['Can you follow my calendar?', 'Send us your turnover dates and we will hold them. Same-day turns depend on that day’s schedule, so book them as early as you can.'],
      ['How much is a turnover?', 'We price it for your property. Send the size, the number of beds and how often you turn it, and you get one price per turnover.'],
      ['Who supplies linens and toiletries?', 'You do. Keep a stocked closet at the property and we will tell you when something is running low.'],
    ],
  },
  {
    slug: 'party-and-event-cleaning', id: 'event', group: 'home', art: 'glasses', name: 'Party and event cleaning', short: 'Event',
    title: 'Before and After Party Cleaning in DFW',
    line: 'Guest-ready before the doorbell, or cleaned up the morning after. Book one side of the party or both.',
    lead: 'You should be at your own party. We will take the hour before it and the morning after.',
    good: ['Birthdays, showers and graduations', 'Holiday hosting', 'Watch parties that got out of hand'],
    faqs: [
      ['Can you come during the event?', 'We clean before and after, not during. If you need help while guests are there, call and we will talk it through.'],
      ['Can I book both visits?', 'Yes. Send one request for the first visit and put the second date in the notes. We will confirm both together.'],
      ['How much does it cost?', 'It depends on the home, the guest count and which side of the party you want. Tell us those three things and we will send one price.'],
    ],
  },
  {
    slug: 'office-cleaning', id: 'office', group: 'business', art: 'desk', name: 'Office cleaning', short: 'Office',
    title: 'Office Cleaning in DFW',
    line: 'Desks, breakrooms, restrooms and floors, before you open or after you close.',
    lead: 'The office should not be one more thing you clean.',
    good: ['Small and mid-size offices', 'Studios, agencies and practices without clinical waste', 'Evening or early-morning visits'],
    tasks: ['Desks, counters and shared tables wiped', 'Restrooms cleaned and restocked from your supplies', 'Breakroom counters, sink and appliance fronts', 'Trash and recycling out, liners replaced', 'Floors vacuumed and mopped', 'Entry glass, handles and switches'],
    faqs: [['Do you need to see the space first?', 'Yes. A short walk-through lets us confirm the price based on the size, floors, restrooms and how often you want us. Regular contracts are priced for your space.']],
  },
  {
    slug: 'retail-and-salon-cleaning', id: 'retail', group: 'business', art: 'shop', name: 'Shops, salons and studios', short: 'Retail',
    title: 'Retail and Salon Cleaning in DFW',
    line: 'Front windows, floors, mirrors and fitting rooms, ready before the first customer.',
    lead: 'Customers notice the mirror before they notice the sale.',
    good: ['Boutiques and gift shops', 'Hair, nail and lash studios', 'Yoga and dance studios'],
    tasks: ['Entry doors and inside of front windows', 'Mirrors, displays and checkout counters', 'Fitting rooms and seating', 'Restrooms cleaned and restocked', 'Floors swept, vacuumed and mopped', 'Trash out'],
    faqs: [['Do you clean salon tools or implements?', 'No. State rules make disinfecting tools the job of the licensed professional. We clean the space around them.']],
  },
  {
    slug: 'church-cleaning', id: 'church', group: 'business', art: 'arch', name: 'Church cleaning', short: 'Church',
    title: 'Church Cleaning in DFW',
    line: 'Sanctuary, classrooms, restrooms and fellowship hall, reset between services.',
    lead: 'Volunteers can go back to greeting people.',
    good: ['Weekly service resets', 'Weddings, funerals and holiday services', 'Children’s wings and classrooms'],
    tasks: ['Pews and chairs dusted and straightened', 'Sanctuary floors vacuumed', 'Classroom tables, toys and surfaces wiped', 'Restrooms cleaned and restocked', 'Fellowship hall and kitchen counters', 'Entry glass and handrails'],
    faqs: [['Can you work around our service times?', 'Yes. Tell us your weekly calendar and we will set visits between services and events.']],
  },
  {
    slug: 'apartment-turnover-cleaning', id: 'units', group: 'business', art: 'door', name: 'Property manager turnovers', short: 'Units',
    title: 'Apartment Turnover Cleaning in DFW',
    line: 'Vacant units cleaned to one checklist, with photos when each one is ready to show.',
    lead: 'An empty unit costs you every day it is not ready.',
    good: ['Apartment communities', 'Single-family rental portfolios', 'Leasing offices and common areas'],
    tasks: ['Kitchen with cabinets, oven and fridge inside', 'Bathrooms descaled and polished', 'Blinds, fans and vents dusted', 'Baseboards and door frames wiped', 'Floors vacuumed and mopped', 'Ready photos sent per unit'],
    faqs: [['Can we send several units at once?', 'Yes. Send the unit list with sizes and ready-by dates, and we will price them as a group.']],
  },
  {
    slug: 'post-construction-cleaning', id: 'construction', group: 'business', art: 'ladder', name: 'Post-construction cleaning', short: 'Construction',
    title: 'Post-Construction Cleaning in DFW',
    line: 'Dust off every ledge, stickers off the glass and floors ready to walk on after a build or remodel.',
    lead: 'The contractors are done. The dust is not.',
    good: ['Kitchen and bath remodels', 'New builds before the final walk', 'Office and retail build-outs'],
    tasks: ['Fine dust from walls, ledges, trim and fixtures', 'Inside cabinets, drawers and closets', 'Window glass, tracks and sills from indoors', 'Labels, tape and light adhesive removed', 'Bathrooms and kitchen detailed', 'Floors vacuumed and mopped'],
    faqs: [['Do you haul away debris?', 'Only light debris agreed ahead of time as part of a rough clean. We do not remove hazardous materials.'], ['Do these rates cover remodels?', 'The rates on this page are for newly built homes. For a remodel or a business, we look at the space and send one price.']],
  },
];

// What each home clean covers. s = standard, d = deep, m = move. '+' means available as an add-on.
export const CHECKLIST = [
  ['Kitchen', [
    ['Counters, sink and backsplash', 1, 1, 1], ['Stovetop and outside of appliances', 1, 1, 1], ['Inside the microwave', '+', '+', 1],
    ['Cabinet fronts wiped down', 0, 1, 1], ['Inside the oven', '+', '+', 1], ['Inside the fridge', '+', '+', 1], ['Inside empty cabinets and drawers', '+', '+', 1],
  ]],
  ['Bathrooms', [
    ['Toilet, tub, shower and sink', 1, 1, 1], ['Mirrors, counters and fixtures', 1, 1, 1], ['Detailed shower, tub, tile and fixtures', '+', 1, 1], ['Exhaust fan cover', 0, 1, 1],
  ]],
  ['Bedrooms and living areas', [
    ['Reachable surfaces dusted', 1, 1, 1], ['Beds made', 1, 1, 0], ['Ceiling fans and light fixtures', 0, 1, 1], ['Window sills', 0, 1, 1], ['Blinds, slat by slat', '+', 1, 1], ['Inside of windows', '+', '+', '+'],
  ]],
  ['Everywhere', [
    ['Floors vacuumed and mopped', 1, 1, 1], ['Trash out', 1, 1, 1], ['Switches and door handles', 1, 1, 1], ['Baseboards wiped by hand', '+', 1, 1], ['Doors, door frames and vents', 0, 1, 1], ['Wall spots', '+', '+', '+'],
  ]],
];

// Cities live in data/cities.mjs.

export const FAQS = [
  ['Prices and payment', [
    ['How much does a cleaning cost?', `A standard clean starts at $${fromPrice('standard')} plus sales tax for a studio up to 600 square feet. The price goes up with the size of your home, extra rooms and anything you add. Build your list on the booking page to see your price.`],
    ['Is the price hourly?', 'No. You get one price for the visit. If your home needs more than you described, we will tell you before we start, and you decide.'],
    ['When do I pay?', 'After the clean. You do not need a card to send a booking request.'],
    ['How do plan discounts work?', 'Standard cleans every four weeks are 10% off, every two weeks 15% off and every week 20% off. The discount starts with your second visit and applies to the clean, not add-ons.'],
    ['Do you have any other discounts?', 'New customers get $20 off a first visit of $150 or more. Military, seniors and first responders get 10% off. If you send us a friend, they get $20 off, and you get $20 after their first paid visit. One discount per visit, and they do not combine with plan prices.'],
    ['Is tax included?', 'No. Prices are before Texas sales tax, which we add to your total.'],
    ['Can I get a same-day or after-hours clean?', 'Call or text us. Same-day visits are $50 more when we have an opening, and after-hours visits are 20% more.'],
  ]],
  ['Before we arrive', [
    ['Do I need to be home?', 'No. Send entry details by text after we confirm, never in the web form.'],
    ['Do you bring supplies?', 'Yes. We bring products and equipment. If you prefer yours, leave them on the counter and tell us.'],
    ['I have pets. Is that a problem?', 'Not at all. Tell us about them, and put anyone nervous or door-happy in a closed room.'],
    ['Can you use eco-friendly products?', 'Yes, for $20 a visit. Put any allergies, sensitivities or delicate surfaces in your notes either way, so we can plan around them.'],
  ]],
  ['Booking and changes', [
    ['Is my time confirmed when I send the form?', 'The time is held for you, and we text or call to confirm. It is final once you hear from us.'],
    ['Can I reschedule?', 'Yes, free up to 24 hours before your arrival window. Call or text us.'],
    ['What if something was missed?', 'Tell us within 24 hours and we will come back and fix it at no charge.'],
    ['What do you not clean?', 'Mold, biohazards, pest problems, hoarding cleanup and anything that needs a ladder taller than a step stool. We will say so up front and suggest who to call.'],
  ]],
];
