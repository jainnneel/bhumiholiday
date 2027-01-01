import { arrivalDayText, stopsText } from '../utils/flightUtils'

/**
 * One flight in a list of results: a card on phones, one row on wide screens. The traveller search
 * and the agent search show different prices and buttons, so those come from outside.
 *
 * @param {React.ReactNode} price
 * @param {React.ReactNode} children  buttons
 */
export default function FlightCard({ flight, price, children, isLowestFare = false }) {
  const stopsColor =
    flight.stops === 0 ? 'text-emerald-700 dark:text-emerald-400' :
    flight.stops === 1 ? 'text-amber-700 dark:text-amber-400'     : 'text-red-700 dark:text-red-400'
  const nextDay = arrivalDayText(flight)
  const otherArrival   = flight.searchedToCode   && flight.toc   && flight.toc   !== flight.searchedToCode
  const otherDeparture = flight.searchedFromCode && flight.fromc && flight.fromc !== flight.searchedFromCode

  return (
    <article className={`flight-card grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[12rem_minmax(0,1fr)_minmax(8.5rem,auto)_auto]
      lg:items-center lg:gap-x-6 lg:px-5 lg:py-4 ${isLowestFare ? 'ring-2 ring-brand-500' : ''}`}>

      {/* Airline and date: a bar on top of the card, the first column of the row */}
      <div className="col-span-2 lg:col-span-1 flex lg:block items-center justify-between gap-3 px-4 sm:px-5 py-2.5 lg:p-0
                      bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 lg:bg-transparent lg:dark:bg-transparent lg:border-0">
        <h3 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold text-sm text-gray-800 dark:text-gray-100">
          {flight.airlineInfo}
          {isLowestFare && <span className="bg-brand-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">Lowest fare</span>}
        </h3>
        <p className="text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap lg:mt-1">
          <i className="far fa-calendar-alt mr-1" />{flight.formattedDate}
        </p>
      </div>

      {/* Times */}
      <div className="col-span-2 lg:col-span-1 px-4 sm:px-5 pt-4 sm:pt-5 lg:p-0 lg:w-full lg:max-w-md lg:mx-auto">
        <div className="flex items-start gap-2 sm:gap-4">
          <div className="text-center min-w-[52px] sm:min-w-[60px]">
            <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white leading-none">{flight.fromTime}</p>
            <p className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mt-1">{flight.fromc}</p>
          </div>

          <div className="flex-1 flex flex-col items-center px-1">
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">{flight.duration}</p>
            <div className="w-full flex items-center">
              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-600" />
              <i className="fas fa-plane text-brand-400 text-xs mx-1.5 sm:mx-2" />
              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-600" />
            </div>
            <p className={`text-xs font-semibold mt-1 ${stopsColor}`}>{stopsText(flight.stops)}</p>
          </div>

          <div className="text-center min-w-[52px] sm:min-w-[60px]">
            <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white leading-none">{flight.toTime}</p>
            <p className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mt-1">{flight.toc}</p>
            {nextDay && <p className="text-xs font-bold text-amber-700 dark:text-amber-400">{nextDay}</p>}
          </div>
        </div>

        {/* The supplier also returns nearby airports (a BOM search includes NMI). */}
        {(otherArrival || otherDeparture) && (
          <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">
            <i className="fas fa-map-marker-alt mr-1" />
            {otherArrival
              ? `Arrives at ${flight.toc}, not ${flight.searchedToCode}`
              : `Departs from ${flight.fromc}, not ${flight.searchedFromCode}`}
          </p>
        )}
      </div>

      <div className="min-w-0 pl-4 sm:pl-5 py-4 sm:pb-5 lg:p-0">{price}</div>

      <div className="flex flex-col gap-2 min-w-[114px] sm:min-w-[130px] pl-3 pr-4 sm:pr-5 py-4 sm:pb-5 lg:p-0">{children}</div>
    </article>
  )
}
