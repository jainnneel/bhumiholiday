import { arrivalDayText, stopsText } from '../utils/flightUtils'

/** Airports that the supplier returns next to the one searched for. */
const NEARBY = { NMI: 'Navi Mumbai', BOM: 'Mumbai', GOI: 'Goa Dabolim', GOX: 'Goa Mopa', DXN: 'Noida', DEL: 'Delhi' }
const placeText = (code) => (NEARBY[code] ? `${NEARBY[code]} (${code})` : code)

/**
 * One flight in a list of results. The traveller search and the agent search show different prices and
 * buttons, so those come from outside.
 *
 * @param {React.ReactNode} price
 * @param {React.ReactNode} children  buttons
 */
export default function FlightCard({ flight, price, children, isLowestFare = false }) {
  const nextDay = arrivalDayText(flight)
  const codes = /\((.*)\)$/.exec(flight.airlineInfo)?.[1]
  const otherArrival   = flight.searchedToCode   && flight.toc   && flight.toc   !== flight.searchedToCode
  const otherDeparture = flight.searchedFromCode && flight.fromc && flight.fromc !== flight.searchedFromCode

  return (
    <article className="flight-card grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-3 py-5
      lg:grid-cols-[12rem_minmax(0,1fr)_minmax(9rem,auto)_auto] lg:gap-x-10 lg:items-center">
      <h3 className="col-span-2 lg:col-span-1 flex flex-wrap lg:block items-baseline gap-x-2.5 font-semibold">
        {flight.flightName}
        <span className="text-sm font-normal text-ink-2 lg:block">{codes}</span>
        {isLowestFare && <span className="marked text-sm lg:inline-block lg:mt-1">Lowest fare</span>}
      </h3>

      <div className="col-span-2 lg:col-span-1">
        <p className="text-2xl font-semibold whitespace-nowrap">
          {flight.fromTime}<span className="font-normal text-ink-2"> to </span>{flight.toTime}
          {nextDay && <span className="text-sm text-wait ml-2">{nextDay}</span>}
        </p>
        <p className="text-sm text-ink-2">{flight.fromc} to {flight.toc}, {flight.duration}, {stopsText(flight.stops).toLowerCase()}</p>
        {/* The supplier also returns nearby airports (a BOM search includes NMI). */}
        {(otherArrival || otherDeparture) && (
          <p className="text-sm font-semibold text-wait mt-1">
            {otherArrival
              ? `Lands at ${placeText(flight.toc)}, not ${placeText(flight.searchedToCode)}`
              : `Leaves from ${placeText(flight.fromc)}, not ${placeText(flight.searchedFromCode)}`}
          </p>
        )}
      </div>

      <div className="min-w-0 lg:text-right">{price}</div>
      <div className="flex flex-col gap-2 self-center min-w-[8.5rem]">{children}</div>
    </article>
  )
}
