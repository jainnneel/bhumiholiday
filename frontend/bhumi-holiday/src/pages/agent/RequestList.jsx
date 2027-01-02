import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import BankAccount from '../../components/BankAccount'
import CopyButton from '../../components/CopyButton'
import Notice from '../../components/Notice'
import RecordList from '../../components/RecordList'
import { agentAPI } from '../../services/api'
import { BANK_ACCOUNTS } from '../../utils/bankAccounts'
import { rupeesText } from '../../utils/enquiry'
import { saveFile } from '../../utils/saveFile'
import { waLink } from '../../utils/constants'
import { BOOKING_STATUS, buildAgentMessage, momentText } from '../../utils/agentUtils'

/** Statuses in which there is something to write about. */
const MESSAGE_STATUSES = ['SENT', 'CONFIRMED', 'ISSUED']

const Status = ({ status }) => {
  const { label, agentLabel, cls } = BOOKING_STATUS[status]
  return <span className={`status ${cls}`}>{agentLabel || label}</span>
}
const priceText = ({ finalPrice }) => (finalPrice === null ? 'We will send the price' : rupeesText(finalPrice))

/** The agent's requests, with everything about the open one. */
export default function RequestList({ bookings, ...rest }) {
  return (
    <RecordList
      label="Requests"
      records={bookings}
      columns={[
        { head: 'Request', width: 'w-[29%]', cell: (b) => <><span className="font-semibold">{b.number}</span><span className="block text-ink-2">{momentText(b.createdAt)}</span></> },
        { head: 'Trip', width: 'w-[30%]', cell: (b) => <><span className="font-semibold">{b.trip}</span><span className="block text-ink-2">{b.passengerNames.join(', ')}</span></> },
        { head: 'Price', width: 'w-[17%]', cell: priceText, className: 'font-semibold' },
        { head: 'Status', width: 'w-[24%]', cell: (b) => <Status status={b.status} /> },
      ]}
      summary={(b) => (
        <>
          <span className="flex items-baseline justify-between gap-3">
            <span className="font-semibold">{b.trip}</span>
            <span className="font-semibold text-right">{priceText(b)}</span>
          </span>
          <span className="flex items-center justify-between gap-3 mt-1.5 text-sm text-ink-2"><span>{b.number}, {momentText(b.createdAt)}</span><Status status={b.status} /></span>
        </>
      )}
      detail={(booking) => <Request key={booking.id} booking={booking} {...rest} />}
    />
  )
}

/** One request: price, what to do next, and the ticket once there is one. */
function Request({ booking, agencyName, onChanged, onRefused }) {
  const [asking, setAsking] = useState(false) // waiting for "Yes, cancel it"
  const [busy, setBusy] = useState(false)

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

  const over = booking.status === 'EXPIRED' || booking.status === 'CANCELLED'

  return (
    <>
      <h2 className="head-3">{booking.trip}</h2>
      <p className="text-sm text-ink-2 mt-1 mb-2">{booking.number}, sent {momentText(booking.createdAt)}</p>
      <Status status={booking.status} />
      <p className="whitespace-pre-line break-words mt-3">{booking.details}</p>
      {booking.passengerNames.length > 0 && <p className="break-words">{booking.passengerNames.join(', ')}</p>}

      <div className="border-y border-line py-4 my-4">
        {booking.finalPrice === null ? <p className="font-semibold">We will send the price</p> : (
          <>
            <p className="text-3xl font-semibold">{rupeesText(booking.finalPrice)}</p>
            {booking.discount > 0 && (
              <p className="text-sm text-ink-2">{rupeesText(booking.originalPrice)} less {rupeesText(booking.discount)} ({booking.couponCode})</p>
            )}
          </>
        )}
        {booking.earlier.length > 0 && (
          <p className="text-sm font-semibold text-wait mt-1">
            Price changed. It was {booking.earlier.map(({ finalPrice }) => rupeesText(finalPrice)).join(', then ')}.
          </p>
        )}
      </div>

      {booking.status === 'SENT' && (
        <p className="mb-4">The price is not final until our team confirms it. We answer before {momentText(booking.expiresAt)}.</p>
      )}

      {booking.status === 'CONFIRMED' && (
        <div className="mb-4">
          <p className="font-semibold">Our team confirmed this price. To book it:</p>
          <ol className="list-decimal pl-5 mt-2 space-y-2">
            <li>
              Pay {rupeesText(booking.finalPrice)} to one of our accounts and write {booking.number} as the reference.
              <span className="flex flex-wrap gap-2 mt-2">
                <CopyButton value={String(Number(booking.finalPrice))} label="Copy amount">Copy amount</CopyButton>
                <CopyButton value={booking.number} label={`Copy ${booking.number}`}>Copy {booking.number}</CopyButton>
              </span>
            </li>
            <li>Send us the payment screenshot on WhatsApp. We issue the booking once we have verified it.</li>
          </ol>
          <details className="mt-3">
            <summary className="link cursor-pointer min-h-[44px] py-2.5">Our bank accounts</summary>
            <div className="space-y-4 mt-2">{BANK_ACCOUNTS.map((bank) => <BankAccount key={bank.bank} bank={bank} />)}</div>
            <p className="help mt-3">
              The same accounts are on our <Link to="/contact#bank-details" target="_blank" className="underline">contact page</Link>. We have no others.
            </p>
          </details>
        </div>
      )}

      {booking.status === 'ISSUED' && (
        <div className="mb-4">
          {booking.pnr ? (
            <div className="flex flex-wrap items-end justify-between gap-3">
              <p>
                <span className="block text-sm text-ink-2">{booking.service === 'FLIGHT' ? 'Booking code (PNR)' : 'Booking code'}</span>
                <strong className="text-3xl font-semibold select-all break-all">{booking.pnr}</strong>
              </p>
              <CopyButton value={booking.pnr} label="Copy booking code" />
            </div>
          ) : <p>Ask us on WhatsApp for the booking code.</p>}
          {booking.ticket && (
            <button type="button" onClick={download} disabled={busy} className="btn btn-primary btn-sm w-full mt-4">{busy ? 'Downloading' : 'Download ticket'}</button>
          )}
        </div>
      )}

      {over && (
        <p className="mb-2">
          {booking.status === 'EXPIRED' ? 'Nobody confirmed this in time, so the price no longer holds.' : 'This request was cancelled.'}{' '}
          <Link to="/agent" className="link">Search again</Link>
        </p>
      )}

      {MESSAGE_STATUSES.includes(booking.status) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a href={waLink(buildAgentMessage(booking, agencyName))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">
            <i className="fab fa-whatsapp text-lg" />Open WhatsApp
          </a>
          {booking.status === 'SENT' && !asking && (
            <button type="button" onClick={() => setAsking(true)} className="tap text-sm font-semibold text-error underline underline-offset-2">
              Cancel request<span className="sr-only"> {booking.number}</span>
            </button>
          )}
        </div>
      )}
      {asking && (
        <Notice tone="error" role="group" aria-label="Confirm" className="mt-4" title={`Cancel ${booking.number}?`}>
          {booking.couponCode && <p>Its coupon becomes free again.</p>}
          <div className="flex flex-wrap gap-3 mt-3">
            <button type="button" onClick={cancel} disabled={busy} className="btn btn-danger btn-sm">Yes, cancel it</button>
            <button type="button" onClick={() => setAsking(false)} disabled={busy} className="btn btn-secondary btn-sm">Keep it</button>
          </div>
        </Notice>
      )}
    </>
  )
}
