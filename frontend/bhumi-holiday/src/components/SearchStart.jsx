import { useState } from 'react'
import { Link } from 'react-router-dom'
import FactRows from './FactRows'
import RouteMap from './RouteMap'
import SplitSection from './SplitSection'
import { FLIGHT_ROUTES, ORIGIN, routePath } from '../utils/flightRoutes'
import { ENQUIRY_PATH } from '../utils/services'

const GOOD_TO_KNOW = [
  { term: 'When do I pay?', text: 'After we confirm the fare, by bank transfer or UPI. This site never asks for your card number.' },
  { term: 'Is the fare final?', text: 'You see live fares, and they change. A fare is final when our team confirms it.' },
  { term: 'What about bags and cancellation?', text: 'They differ from fare to fare. Ask us before you book.' },
  { term: 'We are several people', text: 'Each person gets a separate booking code (PNR) at these fares. Leave a baby out of the search, and tell us when you enquire.' },
  { term: 'I want to fly abroad', text: <>Tell us your cities and dates, and we reply with the options. <Link to={ENQUIRY_PATH} className="link">Send your trip</Link></> },
]

/** Below the search form until someone searches: where they can fly, and what people ask first. */
export default function SearchStart() {
  const [active, setActive] = useState(FLIGHT_ROUTES[0].slug)

  return (
    <>
      <section className="on-dark">
        <div className="wrap py-12 lg:py-16 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 items-center">
          <div>
            <h2 className="head-2">Fly non-stop from {ORIGIN.city}</h2>
            <p className="text-umber-on-2 mt-3">Choose a city to see its flight times and airport tips.</p>
            <ul className="mt-7 border-t border-umber-line">
              {FLIGHT_ROUTES.map((route) => (
                <li key={route.slug} className="border-b border-umber-line">
                  <Link to={routePath(route)} onMouseEnter={() => setActive(route.slug)} onFocus={() => setActive(route.slug)}
                    className={`flex flex-wrap items-baseline justify-between gap-x-4 py-3 transition-colors ${active === route.slug ? 'lg:text-mark' : ''} hover:text-mark`}>
                    <span className="text-lg font-semibold"><span className="sr-only">{ORIGIN.city} to </span>{route.city}</span>
                    <span className="text-sm text-umber-on-2">{route.flightTime}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="w-full max-w-[36rem] mx-auto max-lg:order-first"><RouteMap active={active} /></div>
        </div>
      </section>

      <div className="pt-16 lg:pt-20">
        <SplitSection title="Good to know before you book"><FactRows rows={GOOD_TO_KNOW} /></SplitSection>
      </div>
    </>
  )
}
