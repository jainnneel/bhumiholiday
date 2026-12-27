import { motion } from 'framer-motion'
import { stopsText } from '../utils/flightUtils'

/**
 * One flight in a list of results. The traveller search and the agent search show different prices
 * and buttons, so those come from outside.
 *
 * @param {React.ReactNode} price
 * @param {React.ReactNode} children  buttons
 */
export default function FlightCard({ flight, price, children, isLowestFare = false }) {
  const stopsColor =
    flight.stops === 0 ? 'text-emerald-700 dark:text-emerald-400' :
    flight.stops === 1 ? 'text-amber-700 dark:text-amber-400'     : 'text-red-700 dark:text-red-400'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className={`flight-card relative ${isLowestFare ? 'ring-2 ring-brand-400 dark:ring-brand-500' : ''}`}
    >
      {/* Top bar */}
      <div className="bg-gray-50 dark:bg-gray-700/50 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-700">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold text-sm text-gray-800 dark:text-gray-100">
          {flight.airlineInfo}
          {isLowestFare && <span className="bg-brand-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">Lowest fare</span>}
        </span>
        <span className="text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
          <i className="far fa-calendar-alt mr-1" />{flight.formattedDate}
        </span>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-5">
        {/* Route row */}
        <div className="flex items-center gap-2 sm:gap-4 mb-4">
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
            <p className={`text-xs font-semibold mt-1 ${stopsColor}`}>
              {stopsText(flight.stops)}
            </p>
          </div>

          <div className="text-center min-w-[52px] sm:min-w-[60px]">
            <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white leading-none">{flight.toTime}</p>
            <p className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase mt-1">{flight.toc}</p>
          </div>
        </div>

        {/* The supplier also returns nearby airports (a BOM search includes NMI). */}
        {((flight.searchedToCode && flight.toc && flight.toc !== flight.searchedToCode) ||
          (flight.searchedFromCode && flight.fromc && flight.fromc !== flight.searchedFromCode)) && (
          <p className="-mt-2 mb-3 text-xs font-medium text-amber-700 dark:text-amber-400">
            <i className="fas fa-map-marker-alt mr-1" />
            {flight.toc !== flight.searchedToCode
              ? `Arrives at ${flight.toc}, not ${flight.searchedToCode}`
              : `Departs from ${flight.fromc}, not ${flight.searchedFromCode}`}
          </p>
        )}

        {/* Price + Actions row */}
        <div className="flex items-start justify-between gap-3">
          {/* Price */}
          <div className="min-w-0">
            {price}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-1.5 flex-shrink-0 min-w-[108px] sm:min-w-[130px]">
            {children}
            {flight.seatLeft && parseInt(flight.seatLeft) > 0 && parseInt(flight.seatLeft) <= 9 && (
              <p className="text-xs text-amber-700 dark:text-amber-400 font-medium text-center">
                <i className="fas fa-exclamation-triangle mr-1" />
                {flight.seatLeft} {parseInt(flight.seatLeft) === 1 ? 'seat' : 'seats'} left
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
