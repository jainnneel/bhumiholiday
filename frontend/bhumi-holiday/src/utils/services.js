/** What we do and how it works, shown on the homepage and the About page. */

/** The enquiry form at the top of the homepage. */
export const ENQUIRY_PATH = '/#enquiry'
const SEND_TRIP = { to: ENQUIRY_PATH, label: 'Send your trip' }

export const SERVICES = [
  { icon: 'fa-plane',          title: 'Domestic flights',      text: 'Search live fares within India here, then our team books your ticket.', link: { to: '/search', label: 'Search flights' } },
  { icon: 'fa-globe',          title: 'International flights', text: 'Tell us your cities and dates, and we reply with the options.', link: SEND_TRIP },
  { icon: 'fa-hotel',          title: 'Hotels',                text: 'Send us the city, dates and the kind of hotel you like. We check rates and what they include.', link: SEND_TRIP },
  { icon: 'fa-umbrella-beach', title: 'Holiday packages',      text: 'Have a package quote already? We go through it with you and look for a better price.', link: { to: '/check-my-quote', label: 'Check my quote' } },
  { icon: 'fa-users',          title: 'Group bookings',        text: 'Travelling with family, friends or wedding guests? Ask us for one quote for everyone.', link: { to: '/group-booking', label: 'Get a group quote' } },
]

/** Only while the train switch in /admin/settings is on. */
export const TRAIN_SERVICE =
  { icon: 'fa-train', title: 'Trains', text: 'Flight too costly? We check train options for trips within India too.', link: SEND_TRIP }

export const BOOKING_STEPS = [
  { icon: 'fa-paper-plane',        title: 'Send your trip',  text: 'Fill in the short form. Add your quote if you already have one.' },
  { icon: 'fa-clipboard-check',    title: 'We check it',     text: 'We show you what is missing, explain the policies and look for a better price.' },
  { icon: 'fa-comments',           title: 'You decide',      text: 'Ask us anything on WhatsApp. Nothing is booked until you say yes.' },
  { icon: 'fa-suitcase-rolling',   title: 'Pay and travel',  text: 'Pay into our official account. We confirm the booking and send your tickets.' },
]
