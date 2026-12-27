import { rupeesText } from '../../utils/enquiry'
import { waLink } from '../../utils/constants'
import { buildAgentMessage, momentText } from '../../utils/agentUtils'
import useDialog from '../../utils/useDialog'

/** Shown over the page once a request is saved. WhatsApp opens from a tap, so browsers do not block it. */
export default function BookingSent({ booking, agencyName, onClose }) {
  const dialogRef = useDialog(onClose)

  return (
    <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="booking-sent"
        className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain p-6 text-center outline-none">
        <h2 id="booking-sent" className="text-xl font-bold text-gray-900 dark:text-white">
          Request saved
        </h2>
        <p className="font-mono text-lg font-bold text-gray-900 dark:text-white mt-1">{booking.number}</p>
        <p className="font-semibold text-gray-900 dark:text-white mt-4">{booking.trip}</p>
        <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line">{booking.details}</p>
        {booking.passengerNames.length > 0 && <p className="text-sm text-gray-600 dark:text-gray-300">{booking.passengerNames.join(', ')}</p>}

        {booking.finalPrice !== null && (
          <>
            <p className="text-3xl font-black text-gray-900 dark:text-white mt-4">{rupeesText(booking.finalPrice)}</p>
            {booking.discount > 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {rupeesText(booking.originalPrice)} less {rupeesText(booking.discount)} ({booking.couponCode})
              </p>
            )}
          </>
        )}
        <p className="text-sm font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-900/20 rounded-xl px-4 py-3 mt-4">
          {booking.finalPrice === null ? 'Our team looks up the price and replies' : 'The fare is not final until our team confirms it. We answer'}{' '}
          before {momentText(booking.expiresAt)}.
        </p>

        <a href={waLink(buildAgentMessage(booking, agencyName))} target="_blank" rel="noopener noreferrer"
          className="btn-whatsapp w-full justify-center py-3.5 text-base mt-5">
          <i className="fab fa-whatsapp text-xl" />Open WhatsApp
        </a>
        <button onClick={onClose} className="text-sm font-semibold text-brand-600 dark:text-brand-400 underline py-2 mt-1">Close</button>
      </div>
    </div>
  )
}
