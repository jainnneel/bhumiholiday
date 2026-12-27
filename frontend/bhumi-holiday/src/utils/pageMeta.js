import { BRAND, BUSINESS_HOURS } from './constants'
import { FLIGHT_ROUTES, ORIGIN, routeName, routePath } from './flightRoutes'
import { PACKAGES, packagePath } from './packages'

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

const AGENCY = {
  '@type': 'TravelAgency',
  '@id': `${SITE_URL}/#agency`,
  name: BRAND.name,
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/logo.jpeg`,
  image: `${SITE_URL}/share-banner.jpg`,
  telephone: `+${BRAND.waNumber}`,
  email: BRAND.email,
  ...(BRAND.ownerName   ? { founder: { '@type': 'Person', name: BRAND.ownerName } } : {}),
  ...(BRAND.foundedYear ? { foundingDate: BRAND.foundedYear } : {}),
  ...(BRAND.gstNumber   ? { vatID: BRAND.gstNumber } : {}),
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

/** Tells Google to show "Bhumi Holidays" above results instead of the web address. Homepage only. */
const WEBSITE = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: BRAND.name,
  url: `${SITE_URL}/`,
  publisher: { '@id': AGENCY['@id'] },
}

const jsonLd = (...items) => ({ '@context': 'https://schema.org', '@graph': items })

const breadcrumb = (name, path) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
    { '@type': 'ListItem', position: 2, name, item: `${SITE_URL}${path}` },
  ],
})

export const PAGES = {
  home: {
    path: '/',
    title: 'Holiday and Flight Quotes in Ahmedabad',
    description: 'Planning a holiday? Send Bhumi Holidays, Ahmedabad, your quote before you pay. We check flights, hotels and packages and try to get you a better deal.',
    jsonLd: jsonLd(WEBSITE, AGENCY),
  },
  search: {
    path: '/search',
    title: 'Search Domestic Flights',
    description: 'Compare live domestic flight fares across major Indian airlines, filter by stops, airline and price, and send a booking inquiry on WhatsApp.',
  },
  signup: {
    path: '/signup',
    title: 'Create an Account',
    description: 'Create a free Bhumi Holidays account to see your trips, download your e-tickets again and send flight enquiries without typing your details each time.',
  },
  checkQuote: {
    path: '/check-my-quote',
    title: 'Check My Travel Quote',
    description: 'Got a quote for a flight, hotel or holiday package? Send it to Bhumi Holidays before you pay. We show you what is missing and try to get you a better deal.',
    jsonLd: jsonLd(breadcrumb('Check my quote', '/check-my-quote')),
  },
  contact: {
    path: '/contact',
    title: 'Contact Us',
    description: 'Contact Bhumi Holidays in Ahmedabad by WhatsApp, phone or email. Business hours, official bank details for payments, and answers to common questions.',
  },
  about: {
    path: '/about',
    title: 'Travel Agency in Navrangpura, Ahmedabad',
    description: 'Bhumi Holidays is a travel agency in Navrangpura, Ahmedabad. See our office address and hours, what we book, and how to check you are paying the right account.',
    jsonLd: jsonLd(AGENCY, breadcrumb('About Bhumi Holidays', '/about')),
  },
  payment: {
    path: '/how-payment-works',
    title: 'How Payment Works',
    description: 'How to pay Bhumi Holidays for a flight: when to pay, which accounts are ours, what you get after paying, and how to check your ticket on the airline website.',
    jsonLd: jsonLd(breadcrumb('How payment works', '/how-payment-works')),
  },
  group: {
    path: '/group-booking',
    title: 'Group and Wedding Flight Quotes',
    description: 'Flying with ten or more people for a wedding, family trip or company event? Send the route, dates and number of travellers and get a group quote on WhatsApp.',
    jsonLd: jsonLd(breadcrumb('Group and wedding flights', '/group-booking')),
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy',
    description: 'What personal details Bhumi Holidays collects when you search, enquire, sign up or book, why we need them, who receives them and how to have them deleted.',
  },
  terms: {
    path: '/terms',
    title: 'Terms of Use',
    description: 'How enquiries, fares, bookings, payments, coupons, agent accounts, changes and cancellations work at Bhumi Holidays.',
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
  jsonLd: jsonLd(breadcrumb(routeName(route), routePath(route))),
})

export const packageMeta = (trip) => ({
  path: packagePath(trip),
  title: `${trip.name} Holiday Package`,
  description: trip.description,
  noindex: !trip.published,
  jsonLd: jsonLd(breadcrumb(`${trip.name} holiday package`, packagePath(trip))),
})

/** Every page that gets its own static HTML and belongs in the sitemap. */
export const PUBLIC_PAGES = [
  PAGES.home, PAGES.checkQuote, PAGES.search, PAGES.signup, PAGES.contact, PAGES.about, PAGES.payment, PAGES.group,
  ...FLIGHT_ROUTES.map(routeMeta),
  ...PACKAGES.filter((trip) => trip.published).map(packageMeta),
  PAGES.privacy, PAGES.terms,
]
