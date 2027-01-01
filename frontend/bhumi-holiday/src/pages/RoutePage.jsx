import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import FlightSearchWidget from '../components/FlightSearchWidget'
import NotFound from './NotFound'
import usePageMeta from '../utils/usePageMeta'
import { routeMeta } from '../utils/pageMeta'
import { waLink } from '../utils/constants'
import {
  FLIGHT_ROUTES, ORIGIN, SAMPLE_CHECKED_ON, SAMPLE_TRAVEL_DAY, routeName, routePath,
} from '../utils/flightRoutes'

const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm'
const h2Cls   = 'text-xl sm:text-2xl font-black text-gray-900 dark:text-white mb-4'

/** "IndiGo, Air India and Akasa Air" */
const joinNames = (names) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

function NonStopTable({ rows }) {
  return (
    <div className={`${cardCls} overflow-hidden`}>
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 dark:bg-gray-700/40 text-xs text-gray-500 dark:text-gray-400">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Airline</th>
            <th scope="col" className="px-4 py-3 font-semibold">Lands at</th>
            <th scope="col" className="px-4 py-3 font-semibold">Departure times</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((n) => (
            <tr key={n.airline + n.to} className="border-t border-gray-100 dark:border-gray-700 align-top">
              <th scope="row" className="px-4 py-3 font-semibold text-gray-900 dark:text-white">{n.airline}</th>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{n.to}</td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-300 tabular-nums">{n.times.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** /flights/<slug>: one page per entry in flightRoutes.js. */
export default function RoutePage(props) {
  const { slug } = useParams()
  const route = FLIGHT_ROUTES.find((r) => r.slug === slug)
  // key: moving from one route page to another must reset the search form.
  return route ? <RouteDetails key={slug} route={route} {...props} /> : <NotFound {...props} />
}

function RouteDetails({ route, darkMode, setDarkMode }) {
  usePageMeta(routeMeta(route))

  const airlines  = [...new Set(route.nonStops.map((n) => n.airline))]
  const times     = route.nonStops.flatMap((n) => n.times).sort()
  const usesAirIndia = airlines.some((name) => name.startsWith('Air India'))

  const facts = [
    { label: 'Non-stop flight time', value: route.flightTime },
    { label: 'Distance by air',      value: `About ${route.distanceKm.toLocaleString('en-IN')} km` },
    { label: 'Non-stop airlines',    value: joinNames(airlines) },
    { label: 'First and last non-stop', value: `${times[0]} and ${times.at(-1)}` },
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <PageHeader title={routeName(route)} intro={route.intro} />

      <main id="content" className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 -mt-8 pb-16 space-y-10">
        <section aria-label="Search live fares" className={`${cardCls} shadow-xl p-4 sm:p-6 md:p-8`}>
          <FlightSearchWidget navigates initial={{ from: ORIGIN.airport, to: route.airport }} />
        </section>

        <section>
          <h2 className={h2Cls}>{ORIGIN.city} to {route.city} at a glance</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {facts.map(({ label, value }) => (
              <div key={label} className={`${cardCls} p-4`}>
                <dt className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</dt>
                <dd className="text-base font-bold text-gray-900 dark:text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className={h2Cls}>Non-stop departures from {ORIGIN.city}</h2>
          <NonStopTable rows={route.nonStops} />
          {route.returnNonStops && (
            <>
              <h3 className="font-bold text-gray-900 dark:text-white mt-6 mb-3">Coming back from {route.city}</h3>
              <NonStopTable rows={route.returnNonStops} />
            </>
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
            From our flight search on {SAMPLE_CHECKED_ON}, for travel on {SAMPLE_TRAVEL_DAY}. Airlines change
            timings often, so use the search above for your own date.
          </p>
        </section>

        <section>
          <h2 className={h2Cls}>Airports and planning</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              ...route.details,
              {
                icon: 'fa-plane-departure',
                title: `Leaving from ${ORIGIN.city}`,
                text: `Sardar Vallabhbhai Patel airport (${ORIGIN.code}) is about 9 km north of central ${ORIGIN.city}. ${
                  usesAirIndia
                    ? 'Air India and Air India Express moved to Terminal 2 on 29 March 2026. For other airlines, go by the terminal on your ticket.'
                    : 'It has two terminals, so check the one on your ticket before you leave.'
                }`,
              },
            ].map(({ icon, title, text }) => (
              <div key={title} className={`${cardCls} p-5`}>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2.5">
                  <i className={`fas ${icon} text-brand-500 text-sm`} />{title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={`${cardCls} p-6 sm:p-8`}>
          <h2 className={h2Cls}>Book {ORIGIN.city} to {route.city} with us</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-5 max-w-3xl">
            Search above, choose a flight and send it to us on WhatsApp. We confirm the booking once your payment
            is verified. Have a quote from someone else?{' '}
            <Link to="/check-my-quote" className="font-semibold text-brand-600 dark:text-brand-400 underline">Let us check it</Link> before you pay.
          </p>
          <a
            href={waLink(`Hi Bhumi Holidays, I want to book a flight from ${ORIGIN.city} to ${route.city}.`)}
            target="_blank" rel="noopener noreferrer"
            className="btn-whatsapp"
          >
            <i className="fab fa-whatsapp text-lg" />Ask about this route
          </a>
        </section>

        <section>
          <h2 className={h2Cls}>More flights from {ORIGIN.city}</h2>
          <ul className="flex flex-wrap gap-2.5">
            {FLIGHT_ROUTES.filter((r) => r.slug !== route.slug).map((r) => (
              <li key={r.slug}>
                <Link to={routePath(r)}
                  className={`${cardCls} inline-block px-4 py-3 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:border-brand-300 dark:hover:border-brand-600 transition-colors`}>
                  {ORIGIN.city} to {r.city}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <Footer />
    </div>
  )
}
