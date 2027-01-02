import { arrivalDayText, stopsText } from '../utils/flightUtils'

/** Airports that the supplier returns next to the one searched for. */
const NEARBY = { NMI: 'Navi Mumbai', BOM: 'Mumbai', GOI: 'Goa Dabolim', GOX: 'Goa Mopa', DXN: 'Noida', DEL: 'Delhi' }
const placeText = (code) => (NEARBY[code] ? `${NEARBY[code]} (${code})` : code)

/**
 * One flight in a list of results. The traveller search and the agent search show different prices and
 * buttons, so those come from outside.
 *
 * Phones and tablets: times on the left, price on the right, buttons in a row below. Wide screens: one row.
 *
 * @param {React.ReactNode} price  the fare and what it is for
 * @param {React.ReactNode} [note] more about the price. Below it on wide screens, on a line of its own on phones
 * @param {React.ReactNode} children  buttons
 */
export default function FlightCard({ flight, price, note, children, isLowestFare = false }) {
  const nextDay = arrivalDayText(flight)
  const codes = /\((.*)\)$/.exec(flight.airlineInfo)?.[1]
  const otherArrival   = flight.searchedToCode   && flight.toc   && flight.toc   !== flight.searchedToCode
  const otherDeparture = flight.searchedFromCode && flight.fromc && flight.fromc !== flight.searchedFromCode

  return (
    <article className="flight-card grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 sm:gap-x-4
      lg:grid-cols-[12rem_minmax(0,1fr)_minmax(9rem,auto)_auto] lg:gap-x-10 lg:items-center">
      <h3 className="col-span-2 lg:col-span-1 flex flex-wrap lg:block items-baseline gap-x-2.5 max-lg:mb-2 font-semibold">
        {flight.flightName}
        <span className="text-sm font-normal text-ink-2 lg:block">{codes}</span>
        {isLowestFare && <span className="marked text-sm max-lg:ml-auto lg:inline-block lg:mt-1">Lowest fare</span>}
      </h3>

      {/* `contents`: on phones these lines share the rows of the grid with the price */}
      <div className="contents lg:block">
        <p className="flight-figure whitespace-nowrap">
          {flight.fromTime}<span className="font-normal text-ink-2"> to </span>{flight.toTime}
          {nextDay && <span className="text-sm text-wait ml-2 max-sm:hidden">{nextDay}</span>}
        </p>
        <p className="max-lg:col-start-1 text-sm max-sm:text-xs text-ink-2">{flight.fromc} to {flight.toc}, {flight.duration}, {stopsText(flight.stops).toLowerCase()}</p>
        {/* Phones have no room for "+1 day" between the times and the price. */}
        {nextDay && <p className="sm:hidden col-span-2 text-sm font-semibold text-wait mt-1">Arrives {nextDay.slice(1)} later</p>}
        {/* The supplier also returns nearby airports (a BOM search includes NMI). */}
        {(otherArrival || otherDeparture) && (
          <p className="col-span-2 text-sm font-semibold text-wait mt-1">
            {otherArrival
              ? `Lands at ${placeText(flight.toc)}, not ${placeText(flight.searchedToCode)}`
              : `Leaves from ${placeText(flight.fromc)}, not ${placeText(flight.searchedFromCode)}`}
          </p>
        )}
      </div>

      <div className="contents lg:block lg:text-right">
        <div className="max-lg:col-start-2 max-lg:row-start-2 max-lg:row-span-2 text-right">{price}</div>
        {note && <div className="max-lg:col-span-2 max-lg:mt-0.5">{note}</div>}
      </div>

      <div className="col-span-2 lg:col-span-1 flex lg:flex-col gap-2 max-lg:mt-4 sm:max-lg:justify-end self-center lg:min-w-[8.5rem]
        max-sm:[&>:first-child]:flex-1">{children}</div>
    </article>
  )
}
