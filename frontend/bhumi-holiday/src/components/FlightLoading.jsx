import SkeletonCard from './SkeletonCard'
import { airportCity, airportCode } from '../utils/flightUtils'

function Place({ airport, className = '' }) {
  const code = airportCode(airport)
  return (
    <p className={className}>
      <span className="block text-2xl font-semibold leading-tight">{code || airportCity(airport)}</span>
      {code && <span className="block text-sm text-ink-2 truncate max-w-[6.5rem] sm:max-w-[14rem]">{airportCity(airport)}</span>}
    </p>
  )
}

/**
 * While the airlines are asked: a plane on its way between the two cities of the search, above the outlines
 * of the flights to come. The heading stands where "57 flights found" will be, so that nothing jumps.
 *
 * @param {React.RefObject} [innerRef]  the part to scroll to
 * @param {React.ReactNode} [children]  a line below the plane
 */
export default function FlightLoading({ from, to, cards = 4, innerRef, children }) {
  return (
    <div>
      <div ref={innerRef} className="scroll-mb-24 scroll-mt-40 pb-5">
        <h2 className="head-app">Looking for flights</h2>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 sm:gap-x-6 bg-paper-2 rounded px-4 sm:px-8 py-4 sm:py-5 mt-4">
          <Place airport={from} />
          <div aria-hidden="true" className="flight-path">
            <span className="flight-trail" />
            <span className="flight-plane"><i className="fas fa-plane" /></span>
          </div>
          <Place airport={to} className="text-right" />
        </div>
        {children}
      </div>
      <div className="flight-list">{Array.from({ length: cards }, (_, i) => <SkeletonCard key={i} />)}</div>
    </div>
  )
}
