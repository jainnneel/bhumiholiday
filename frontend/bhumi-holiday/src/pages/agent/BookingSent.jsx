import Dialog from '../../components/Dialog'
import Notice from '../../components/Notice'
import { rupeesText } from '../../utils/enquiry'
import { waLink } from '../../utils/constants'
import { buildAgentMessage, momentText } from '../../utils/agentUtils'

/** Shown over the page once a request is saved. WhatsApp opens from a tap, so browsers do not block it. */
export default function BookingSent({ booking, agencyName, onClose }) {
  return (
    <Dialog title="Request saved" onClose={onClose}>
      <p className="text-3xl font-semibold">{booking.number}</p>
      <p className="font-semibold mt-4">{booking.trip}</p>
      <p className="text-ink-2 whitespace-pre-line">{booking.details}</p>
      {booking.passengerNames.length > 0 && <p className="text-ink-2">{booking.passengerNames.join(', ')}</p>}

      {booking.finalPrice !== null && (
        <p className="mt-4">
          <span className="text-2xl font-semibold">{rupeesText(booking.finalPrice)}</span>
          {booking.discount > 0 && (
            <span className="block text-sm text-ink-2">{rupeesText(booking.originalPrice)} less {rupeesText(booking.discount)} ({booking.couponCode})</span>
          )}
        </p>
      )}
      <Notice tone="wait" className="mt-4">
        {booking.finalPrice === null ? 'Our team looks up the price and replies' : 'The price is not final until our team confirms it. We answer'}{' '}
        before {momentText(booking.expiresAt)}. You find the answer under My requests.
      </Notice>

      <a href={waLink(buildAgentMessage(booking, agencyName))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp w-full mt-5">
        <i className="fab fa-whatsapp text-xl" />Open WhatsApp
      </a>
      <button type="button" onClick={onClose} className="btn btn-ghost w-full mt-2">Back to the search</button>
    </Dialog>
  )
}
