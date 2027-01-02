import { Link, useParams } from 'react-router-dom'
import FactRows from '../components/FactRows'
import PageHeader from '../components/PageHeader'
import FlightSearchWidget from '../components/FlightSearchWidget'
import SiteFrame from '../components/SiteFrame'
import SplitSection from '../components/SplitSection'
import NotFound from './NotFound'
import usePageMeta from '../utils/usePageMeta'
import { routeMeta } from '../utils/pageMeta'
import { waLink } from '../utils/constants'
import {
  FLIGHT_ROUTES, ORIGIN, SAMPLE_CHECKED_ON, SAMPLE_TRAVEL_DAY, routeName, routePath,
} from '../utils/flightRoutes'

/** "IndiGo, Air India and Akasa Air" */
const joinNames = (names) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/** Parts of the day, by the hour in which they end. */
const DAY_PARTS = [['After midnight', 5], ['Morning', 12], ['Afternoon', 17], ['Evening', 21], ['Night', 24]]
const partOf = (time) => DAY_PARTS.find(([, end]) => parseInt(time, 10) < end)[0]

function NonStopTable({ rows, caption }) {
  return (
    <table className="table !text-base">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Airline</th>
          <th scope="col">Lands at</th>
          <th scope="col">Departure times</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((n) => (
          <tr key={n.airline + n.to}>
            <th scope="row">{n.airline}</th>
            <td>{n.to}</td>
            <td>
              <ul className="flex flex-wrap gap-x-8 gap-y-2">
                {DAY_PARTS.map(([part]) => [part, n.times.filter((time) => partOf(time) === part)]).filter(([, times]) => times.length).map(([part, times]) => (
                  <li key={part}><span className="block text-sm text-ink-2">{part}</span>{times.join(', ')}</li>
                ))}
              </ul>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** /flights/<slug>: one page per entry in flightRoutes.js. */
export default function RoutePage(props) {
  const { slug } = useParams()
  const route = FLIGHT_ROUTES.find((r) => r.slug === slug)
  // key: moving from one route page to another must reset the search form.
  return route ? <RouteDetails key={slug} route={route} {...props} /> : <NotFound {...props} />
}

function RouteDetails({ route, ...theme }) {
  usePageMeta(routeMeta(route))

  const airlines  = [...new Set(route.nonStops.map((n) => n.airline))]
  const times     = route.nonStops.flatMap((n) => n.times).sort()
  const usesAirIndia = airlines.some((name) => name.startsWith('Air India'))

  const facts = [
    { label: 'Non-stop flight time', value: route.flightTime },
    { label: 'Distance by air',      value: `About ${route.distanceKm.toLocaleString('en-IN')} km` },
    { label: 'Non-stop airlines',    value: joinNames(airlines) },
    { label: 'First and last non-stop we found', value: `${times[0]} and ${times.at(-1)}` },
  ]

  const planning = [
    ...route.details,
    {
      title: `Leaving from ${ORIGIN.city}`,
      text: `Sardar Vallabhbhai Patel airport (${ORIGIN.code}) is about 9 km north of central ${ORIGIN.city}. ${
        usesAirIndia
          ? 'Air India and Air India Express moved to Terminal 2 on 29 March 2026. For other airlines, go by the terminal on your ticket.'
          : 'It has two terminals, so check the one on your ticket before you leave.'
      }`,
    },
  ]

  return (
    <SiteFrame {...theme}>
      <PageHeader title={routeName(route)} intro={route.intro} />

      <section aria-label="Search live fares" className="wrap py-8 lg:py-12">
        <FlightSearchWidget navigates initial={{ from: ORIGIN.airport, to: route.airport }} />
      </section>

      <section className="wrap pb-16 lg:pb-24">
        <h2 className="head-2 mb-8">{ORIGIN.city} to {route.city} at a glance</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
          {facts.map(({ label, value }) => (
            <div key={label} className="border-t border-ink pt-3">
              <dt className="text-sm text-ink-2">{label}</dt>
              <dd className="text-xl font-semibold mt-1">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <SplitSection
        title={`Non-stop departures from ${ORIGIN.city}`}
        intro={`We looked on ${SAMPLE_CHECKED_ON}, for travel on ${SAMPLE_TRAVEL_DAY}. Airlines change timings often, so use the search above for your own date.`}
      >
        <NonStopTable rows={route.nonStops} caption={`Non-stop flights from ${ORIGIN.city} to ${route.city}`} />
        {route.returnNonStops && (
          <>
            <h3 className="head-3 mt-12 mb-4">Coming back from {route.city}</h3>
            <NonStopTable rows={route.returnNonStops} caption={`Non-stop flights from ${route.city} to ${ORIGIN.city}`} />
          </>
        )}
      </SplitSection>

      <SplitSection title="Airports and planning">
        <FactRows rows={planning.map(({ title, text }) => ({ term: title, text }))} />
      </SplitSection>

      <SplitSection title={`Book ${ORIGIN.city} to ${route.city} with us`}>
        <p className="text-lg max-w-2xl">
          Search above, choose a flight and send it to us on WhatsApp. We confirm the booking once your payment
          is verified. Have a quote from someone else?{' '}
          <Link to="/check-my-quote" className="link">Let us check it</Link> before you pay.
        </p>
        <a
          href={waLink(`Hi Bhumi Holidays, I want to book a flight from ${ORIGIN.city} to ${route.city}.`)}
          target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp mt-6"
        >
          <i className="fab fa-whatsapp text-xl" />Ask about this route
        </a>
        <h2 className="head-3 mt-14 mb-3">More flights from {ORIGIN.city}</h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
          {FLIGHT_ROUTES.filter((r) => r.slug !== route.slug).map((r) => (
            <li key={r.slug}><Link to={routePath(r)} className="link tap my-0">{ORIGIN.city} to {r.city}</Link></li>
          ))}
        </ul>
      </SplitSection>
    </SiteFrame>
  )
}
