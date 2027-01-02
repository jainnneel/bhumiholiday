/**
 * Centralised brand constants — update here, applies everywhere.
 */

/** One line each in the footer. Elsewhere they follow each other, with commas. */
const STREET_LINES = [
  '11, 2nd Floor, Dolly Complex',
  'Near Vipul Dudhiya Sweets',
  'Stadium Circle, Commerce Six Road',
  'Hindu Colony, Navrangpura',
]

export const BRAND = {
  name:        'Bhumi Holidays',
  phoneIntl:   '+91 89803 45600',     // the one way it is written on the site
  phoneTel:    'tel:+918980345600',   // href for click-to-call
  waNumber:    '918980345600',        // wa.me format (no +)
  waBase:      'https://wa.me/918980345600',
  email:       'info@bhumiholidays.in',
  emailHref:   'mailto:info@bhumiholidays.in',
  city:        'Ahmedabad',
  state:       'Gujarat',
  // Shown in the footer, on the contact page and in the data Google reads.
  // Keep it the same as the address on the Google Business Profile.
  street:      STREET_LINES.join(', '),
  streetLines: STREET_LINES,
  pinCode:     '380009',
  // Adds a "Read our Google reviews" link to the footer. Empty on purpose: on 23 December 2026
  // Google showed the listing as "Permanently closed". Once it is marked open again, use
  // https://www.google.com/maps?cid=13628239701206894708
  reviewsUrl:  '',
  // Each of these shows on the homepage and the About page once filled in.
  ownerName:     '',                  // e.g. 'Asha Patel'
  ownerRole:     '',                  // e.g. 'Owner'
  ownerPhoto:    '',                  // a square photo in public/, e.g. '/owner.jpg'
  foundedYear:   '',                  // e.g. '2015'
  gstNumber:     '',                  // 15 characters
  registrations: '',                  // e.g. 'IATA 12345678', only if the business holds one
}

/**
 * Real reviews only, copied word for word, with the customer's permission to use their name.
 * e.g. { name: 'R. Shah', text: '…', source: 'Google review, March 2027' }
 */
export const REVIEWS = []

/** Full postal address on one line, with whatever parts are filled in. */
export const FULL_ADDRESS = [
  BRAND.street,
  [BRAND.city, BRAND.pinCode].filter(Boolean).join(' '),
  BRAND.state,
  'India',
].filter(Boolean).join(', ')

/** Shown on the contact page and sent to Google as opening hours (24-hour times). */
export const BUSINESS_HOURS = [
  { label: 'Monday to Friday', text: '9:00 am to 8:00 pm',  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '20:00' },
  { label: 'Saturday',        text: '9:00 am to 6:00 pm',  days: ['Saturday'], opens: '09:00', closes: '18:00' },
  { label: 'Sunday',          text: '10:00 am to 4:00 pm', days: ['Sunday'],   opens: '10:00', closes: '16:00' },
]

/** Build a wa.me link with a pre-filled message */
export function waLink(message = '') {
  if (!message) return `https://wa.me/${BRAND.waNumber}`
  return `https://wa.me/${BRAND.waNumber}?text=${encodeURIComponent(message)}`
}

/** Default domestic enquiry text */
export const WA_MSG_DOMESTIC = 'Hi Bhumi Holidays, I need help with a domestic flight booking.'

/** Default international enquiry text */
export const WA_MSG_INTERNATIONAL = 'Hi Bhumi Holidays, I want to enquire about *international flights*. Please share available options.'

/** Asks how to pay, or to check account details someone sent */
export const WA_MSG_PAYMENT = 'Hi Bhumi Holidays, I have a question about a payment.'

/** Default general enquiry */
export const WA_MSG_GENERAL = 'Hi Bhumi Holidays, I have a query regarding my travel.'

/** Asks the team to look at a coupon code the site did not accept */
export const waMsgCoupon = (code) =>
  `Hi Bhumi Holidays, my coupon code *${code.toUpperCase()}* shows as not valid on your website, but I think it should work. Can you please check it?`
