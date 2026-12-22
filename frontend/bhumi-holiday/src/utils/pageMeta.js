import { BRAND, BUSINESS_HOURS } from './constants'
import { FLIGHT_ROUTES, ORIGIN, routeName, routePath } from './flightRoutes'

/**
 * Title, description and structured data of every public page, in one place.
 * Read twice: by the build, which writes them into each page's static HTML
 * (scripts/prerender.mjs), and by usePageMeta when a visitor moves between
 * pages. Google needs both copies to agree, so do not set them anywhere else.
 */
export const SITE_URL = 'https://www.bhumiholidays.in'

/** Google shows roughly 60 characters of a title, site name included. */
export const fullTitle = ({ title }) => `${title} | ${BRAND.name}`

export const pageUrl = ({ path }) => `${SITE_URL}${path}`

const AGENCY_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'TravelAgency',
  '@id': `${SITE_URL}/#agency`,
  name: BRAND.name,
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/logo.jpeg`,
  image: `${SITE_URL}/logo.jpeg`,
  telephone: `+${BRAND.waNumber}`,
  email: BRAND.email,
  address: {
    '@type': 'PostalAddress',
    ...(BRAND.street ? { streetAddress: BRAND.street } : {}),
    addressLocality: BRAND.city,
    addressRegion: BRAND.state,
    ...(BRAND.pinCode ? { postalCode: BRAND.pinCode } : {}),
    addressCountry: 'IN',
  },
  openingHoursSpecification: BUSINESS_HOURS.map(({ days, opens, closes }) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: days,
    opens,
    closes,
  })),
}

const breadcrumb = (name, path) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
    { '@type': 'ListItem', position: 2, name, item: `${SITE_URL}${path}` },
  ],
})

export const PAGES = {
  home: {
    path: '/',
    title: 'Domestic Flight Booking in Ahmedabad',
    description: 'Compare live domestic fares on IndiGo, Air India, SpiceJet and Akasa Air. Get up to 5% off with a free coupon and book on WhatsApp with Bhumi Holidays.',
    jsonLd: AGENCY_JSON_LD,
  },
  search: {
    path: '/search',
    title: 'Search Domestic Flights',
    description: 'Compare live domestic flight fares across major Indian airlines, filter by stops, airline and price, and send a booking inquiry on WhatsApp.',
  },
  signup: {
    path: '/signup',
    title: 'Get Your Free Coupon',
    description: 'Create a free Bhumi Holidays account in under 30 seconds and get a personal coupon worth up to 5% off domestic flights.',
  },
  contact: {
    path: '/contact',
    title: 'Contact Us',
    description: 'Contact Bhumi Holidays in Ahmedabad by WhatsApp, phone or email. Business hours, official bank details for payments, and answers to common questions.',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy',
    description: 'What personal details Bhumi Holidays collects when you search, sign up or book a flight, why we need them, who receives them and how to have them deleted.',
  },
  terms: {
    path: '/terms',
    title: 'Terms of Use',
    description: 'How fares, bookings, payments, coupons, changes and cancellations work when you book a flight through Bhumi Holidays.',
  },
  notFound: {
    path: '/404',
    title: 'Page Not Found',
    description: 'This page does not exist on Bhumi Holidays.',
    noindex: true,
  },
}

export const routeMeta = (route) => ({
  path: routePath(route),
  title: `${ORIGIN.city} to ${route.city} Flights`,
  description: route.description,
  jsonLd: breadcrumb(routeName(route), routePath(route)),
})

/** Every page that gets its own static HTML and belongs in the sitemap. */
export const PUBLIC_PAGES = [
  PAGES.home, PAGES.search, PAGES.signup, PAGES.contact,
  ...FLIGHT_ROUTES.map(routeMeta),
  PAGES.privacy, PAGES.terms,
]
