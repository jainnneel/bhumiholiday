import { rupeesText } from '../../utils/enquiry'
import { waLink } from '../../utils/constants'
import { BOOKING_STATUS, buildAgentMessage, momentText } from '../../utils/agentUtils'

/** One booking request, in the lists of the agent area. */
export default function BookingCard({ booking, agencyName }) {
  const status = BOOKING_STATUS[booking.status]
  const open = booking.status === 'SENT' || booking.status === 'CONFIRMED'

  return (
    <li className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          <span className="font-mono font-bold text-gray-900 dark:text-white">{booking.number}</span> · {momentText(booking.createdAt)}
        </p>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${status.cls}`}>{status.label}</span>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3 mt-2">
        <div className="min-w-0">
          <p className="font-bold text-gray-900 dark:text-white break-words">{booking.trip}</p>
          <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line break-words">{booking.details}</p>
        </div>
        <div className="text-right">
          {booking.finalPrice === null ? (
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">We will send the price</p>
          ) : (
            <>
              <p className="text-xl font-black text-gray-900 dark:text-white">{rupeesText(booking.finalPrice)}</p>
              {booking.discount > 0 && (
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  {rupeesText(booking.originalPrice)} less {rupeesText(booking.discount)} ({booking.couponCode})
                </p>
              )}
            </>
          )}
        </div>
      </div>
      {booking.earlier.length > 0 && (
        <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 mt-2">
          Price changed. It was {booking.earlier.map(({ finalPrice }) => rupeesText(finalPrice)).join(', then ')}.
        </p>
      )}
      {open && (
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
          <p className="text-xs text-gray-600 dark:text-gray-300">
            {booking.status === 'SENT'
              ? `Not final until our team confirms it. We answer before ${momentText(booking.expiresAt)}.`
              : 'Our team confirmed this price.'}
          </p>
          <a href={waLink(buildAgentMessage(booking, agencyName))} target="_blank" rel="noopener noreferrer"
            className="text-sm font-semibold text-[#0f7a41] dark:text-emerald-400 py-1">
            <i className="fab fa-whatsapp mr-1.5" />Open WhatsApp
          </a>
        </div>
      )}
    </li>
  )
}
