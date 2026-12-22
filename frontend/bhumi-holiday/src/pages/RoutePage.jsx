import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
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

      <header className="bg-hero pt-20 pb-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 text-center">
          <nav aria-label="Breadcrumb" className="text-xs text-white/70 mb-3">
            <Link to="/" className="hover:text-white underline-offset-2 hover:underline">Home</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span aria-current="page">{routeName(route)}</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-3">{routeName(route)}</h1>
          <p className="text-white/80 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">{route.intro}</p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 -mt-8 pb-16 space-y-10">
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
                {route.nonStops.map((n) => (
                  <tr key={n.airline + n.to} className="border-t border-gray-100 dark:border-gray-700 align-top">
                    <th scope="row" className="px-4 py-3 font-semibold text-gray-900 dark:text-white">{n.airline}</th>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{n.to}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300 tabular-nums">{n.times.join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
            is verified. A <Link to="/signup" className="font-semibold text-brand-600 dark:text-brand-400 underline">free coupon</Link> takes
            up to 5% off fares of ₹2,500 or more per person, up to ₹5,000.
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
                  className={`${cardCls} inline-block px-4 py-2.5 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:border-brand-300 dark:hover:border-brand-600 transition-colors`}>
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
