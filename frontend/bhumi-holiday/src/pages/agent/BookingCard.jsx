import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { agentAPI } from '../../services/api'
import { rupeesText } from '../../utils/enquiry'
import { saveFile } from '../../utils/saveFile'
import { waLink } from '../../utils/constants'
import { BOOKING_STATUS, buildAgentMessage, momentText } from '../../utils/agentUtils'

const linkCls = 'font-semibold text-brand-600 dark:text-brand-400 underline'
/** Statuses in which there is something to write about. */
const MESSAGE_STATUSES = ['SENT', 'CONFIRMED', 'ISSUED']

/** One booking request, in the lists of the agent area. */
export default function BookingCard({ booking, agencyName, onChanged, onRefused }) {
  const [asking, setAsking] = useState(false) // waiting for "Yes, cancel it"
  const [busy, setBusy] = useState(false)
  const status = BOOKING_STATUS[booking.status]

  /** Runs one request to the server and says so when it fails. */
  const run = async (action, failed) => {
    setBusy(true)
    try {
      await action()
    } catch (err) {
      if (!onRefused(err)) toast.error((!err?.response?.data?.timestamp && err?.response?.data?.error) || failed)
    }
    setBusy(false)
  }

  const cancel = () => run(async () => {
    try {
      await agentAPI.cancel(booking.id)
      toast.success(`${booking.number} cancelled`)
    } finally {
      setAsking(false)
      onChanged() // also after a refusal: our team has answered in the meantime
    }
  }, 'Not cancelled. Please try again.')

  const download = () => run(async () => {
    const { data } = await agentAPI.ticket(booking.id)
    saveFile(data, `${booking.number}.pdf`)
  }, 'Could not download the ticket. Please try again.')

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
          {booking.passengerNames.length > 0 && <p className="text-sm text-gray-600 dark:text-gray-300 break-words">{booking.passengerNames.join(', ')}</p>}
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
      {booking.status === 'ISSUED' && (
        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-700 dark:text-gray-200">
            {booking.pnr
              ? <>{booking.service === 'FLIGHT' ? 'PNR' : 'Booking code'} <strong className="font-mono text-base text-gray-900 dark:text-white select-all">{booking.pnr}</strong></>
              : 'Ask us on WhatsApp for the booking code.'}
          </p>
          {booking.ticket && (
            <button onClick={download} disabled={busy} className="btn-secondary !py-2 !px-4 text-sm">
              <i className="fas fa-download text-xs" />{busy ? 'Downloading' : 'Download ticket'}
            </button>
          )}
        </div>
      )}
      {booking.status === 'CONFIRMED' && (
        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-200">
          <p className="font-semibold text-gray-900 dark:text-white">Our team confirmed this price. To book it:</p>
          <ol className="list-decimal pl-5 mt-1 space-y-0.5">
            <li>Pay {rupeesText(booking.finalPrice)} to one of <Link to="/contact#bank-details" className={linkCls}>our bank accounts</Link>.</li>
            <li>Send us the payment screenshot on WhatsApp. We issue the booking once we have verified it.</li>
          </ol>
        </div>
      )}
      {MESSAGE_STATUSES.includes(booking.status) && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
          {booking.status === 'SENT' && (
            <p className="text-xs text-gray-600 dark:text-gray-300 w-full">
              Not final until our team confirms it. We answer before {momentText(booking.expiresAt)}.
            </p>
          )}
          <a href={waLink(buildAgentMessage(booking, agencyName))} target="_blank" rel="noopener noreferrer"
            className="text-sm font-semibold text-[#0f7a41] dark:text-emerald-400 py-1">
            <i className="fab fa-whatsapp mr-1.5" />Open WhatsApp
          </a>
          {booking.status === 'SENT' && !asking && (
            <button onClick={() => setAsking(true)} aria-label={`Cancel ${booking.number}`}
              className="text-sm font-semibold text-red-700 dark:text-red-400 py-1">Cancel request</button>
          )}
        </div>
      )}
      {asking && (
        <div className="flex flex-wrap items-center gap-3 mt-2">
          <p className="text-sm font-semibold text-gray-900 dark:text-white flex-1 min-w-[12rem]">
            Cancel {booking.number}?{booking.couponCode && ' Its coupon becomes free again.'}
          </p>
          <button onClick={cancel} disabled={busy} className="btn-danger !py-2 text-sm">Yes, cancel it</button>
          <button onClick={() => setAsking(false)} disabled={busy} className="btn-ghost text-sm">Keep it</button>
        </div>
      )}
    </li>
  )
}
