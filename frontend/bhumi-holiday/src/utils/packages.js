/**
 * Holiday packages. Each one gets its own page at /packages/<slug>.
 *
 * To publish one: fill in every field, set its switch below to true, and add its address to
 * public/sitemap.xml. The build stops when a published package has an empty field, or when the
 * sitemap does not match. Until then the live address answers 404 and nothing written here
 * reaches the website's files. `npm run dev` shows it at /packages/<slug> as a preview.
 *
 * Adding a package: add a switch, copy the entry and add it to ALL.
 */
const PUBLISHED = {
  vietnam: false,
}

const vietnam = {
  slug: 'vietnam',
  name: 'Vietnam',
  published: PUBLISHED.vietnam,
  description: '',          // one or two sentences for Google, 120 to 155 characters
  intro: '',                // one or two sentences under the title
  nights: '',               // e.g. '6 nights, 7 days'
  price: '',                // e.g. '₹62,500 per person'
  priceCovers: '',          // what that price covers, for how many people sharing, and until when it is valid
  itinerary: [],            // { title: 'Day 1: Hanoi', text: '…' }
  hotels: [],               // { city: 'Hanoi', name: '…', nights: '2 nights' }
  included: [],             // 'Breakfast every day'
  notIncluded: [],          // 'Lunch and dinner'
  baggage: '',
  visa: '',
  taxes: '',                // which taxes are in the price, and TCS
  cancellation: '',
  dateChange: '',
}

// Written out one by one, so that the build can leave unpublished packages out of the site's files.
export const PACKAGES = [
  ...(PUBLISHED.vietnam || import.meta.env.DEV ? [vietnam] : []),
]

export const packagePath = ({ slug }) => `/packages/${slug}`

/** Names of the fields that still have to be filled in. */
export const missingFields = (trip) =>
  Object.keys(trip).filter((key) => key !== 'published' && (Array.isArray(trip[key]) ? !trip[key].length : !trip[key]))
