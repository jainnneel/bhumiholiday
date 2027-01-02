import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../../components/ConfirmDialog'
import Dialog from '../../components/Dialog'
import FormField from '../../components/FormField'
import Notice from '../../components/Notice'
import Pager from '../../components/Pager'
import RecordList from '../../components/RecordList'
import { adminAPI } from '../../services/api'
import { BOOKING_STATUS, momentText } from '../../utils/agentUtils'
import { rupees, rupeesText } from '../../utils/enquiry'
import usePageMeta from '../../utils/usePageMeta'
import { saveFile } from '../../utils/saveFile'
import { adminErrorText, showAdminError } from './adminMessages'

const REFRESH_EVERY_MS = 60_000
const MAX_TICKET_BYTES = 5 * 1024 * 1024 // the server has the same limit

const Status = ({ status }) => <span className={`status ${BOOKING_STATUS[status].cls}`}>{BOOKING_STATUS[status].label}</span>

/** One request: what the agent wants, the money, and the next step as the filled button. */
function Booking({ item, onChanged }) {
  const { enquiry: b, agencyName, contactPerson, mobile, email, cost, profit } = item
  const codeName = b.service === 'FLIGHT' ? 'PNR' : 'Booking code'
  const [step, setStep] = useState('')      // '', 'confirm', 'issue' or 'cancel': the open form
  const [amount, setAmount] = useState('')
  const [pnr, setPnr] = useState('')
  const [file, setFile] = useState(null)    // the ticket as a PDF
  const [warning, setWarning] = useState(null) // { text, body }: the server wants a second yes
  const [busy, setBusy] = useState(false)
  const open = ['SENT', 'CONFIRMED', 'EXPIRED'].includes(b.status)
  const typed = rupees(amount)

  const start = (next) => {
    setStep(next)
    setAmount(next === 'confirm' && b.originalPrice !== null ? String(Number(b.originalPrice)) : next === 'issue' && cost !== null ? String(Number(cost)) : '')
    setPnr(b.pnr || '')
    setFile(null)
    setWarning(null)
  }

  /** The booking first, then its file: a booking can do without a file, but not the other way round. */
  const apply = async (chosen, body) => {
    const { data } = await adminAPI.changeAgentBooking(b.id, chosen, body)
    onChanged(data)
    if (chosen === 'issue' && file) {
      try {
        onChanged((await adminAPI.saveAgentTicket(b.id, file)).data)
      } catch (err) {
        setStep('issue'); setWarning(null)
        toast.error(`${b.number} is issued, but the ticket was not added. ${err?.response?.status === 413 ? 'The file is too large.' : adminErrorText(err, 'Please choose it again.')}`)
        return
      }
    }
    setStep(''); setWarning(null)
    toast.success(b.status === 'ISSUED' ? `${b.number}: saved` : `${b.number}: ${BOOKING_STATUS[data.enquiry.status].label.toLowerCase()}`)
  }

  const send = async (body) => {
    setBusy(true)
    try {
      await apply(step, body)
    } catch (err) {
      const { code, error } = err?.response?.data || {}
      if (code === 'LOW_PROFIT') setWarning({ text: error, label: 'Issue it anyway', body: { ...body, acceptLowProfit: true } })
      else if (code === 'COUPON_GONE') setWarning({ text: error, label: 'Confirm without the discount', body: { fare: body.fare, dropCoupon: true }, step: 'confirm' })
      else showAdminError(err, 'Not saved. Please try again.')
    }
    setBusy(false)
  }

  const sendAnyway = async () => {
    setBusy(true)
    try {
      await apply(warning.step || step, warning.body)
    } catch (err) {
      showAdminError(err, 'Not saved. Please try again.')
    }
    setBusy(false)
  }

  const submit = (e) => {
    e.preventDefault()
    if (Number.isNaN(typed)) { toast.error('Enter an amount in rupees'); return }
    if (step === 'confirm') {
      if (typed === null) { toast.error('Enter the price'); return }
      send({ fare: typed })
    } else {
      if (b.service === 'FLIGHT' && !pnr.trim()) { toast.error('Enter the PNR'); document.getElementById(`pnr-${b.id}`)?.focus(); return }
      if (file && file.size > MAX_TICKET_BYTES) { toast.error('The ticket is larger than 5 MB'); return }
      send({ pnr: pnr.trim() || null, cost: typed })
    }
  }

  const openTicket = async () => {
    try {
      const { data } = await adminAPI.agentTicket(b.id)
      saveFile(data, `${b.number}.pdf`)
    } catch (err) {
      showAdminError(err, 'Could not download the ticket. Please try again.')
    }
  }

  const money = [
    ['Normal price', b.originalPrice === null ? 'Not entered' : rupeesText(b.originalPrice)],
    b.discount > 0 && [`Discount (${b.couponCode})`, `less ${rupeesText(b.discount)}`],
    b.finalPrice !== null && ['Agent pays', rupeesText(b.finalPrice)],
    cost !== null && ['Our cost', rupeesText(cost)],
    profit !== null && ['Profit', rupeesText(profit)],
  ].filter(Boolean)
  /** Before the fare is confirmed, confirming is the next step. After that, issuing is. */
  const nextIsIssue = b.status === 'CONFIRMED'

  return (
    <>
      <h2 className="head-3">{b.trip}</h2>
      <p className="text-sm text-ink-2 mt-1 mb-2">{b.number}, {momentText(b.createdAt)}</p>
      <Status status={b.status} />
      {b.status === 'SENT' && <p className="font-semibold text-wait mt-2">Answer before {momentText(b.expiresAt)}, or it expires{b.couponCode ? ' and frees the coupon' : ''}.</p>}
      {b.status === 'EXPIRED' && <p className="text-ink-2 mt-2">Nobody answered in time. You can still confirm or issue it.</p>}

      <p className="whitespace-pre-line break-words mt-4">{b.details}</p>
      {b.passengerNames.length > 0 && (
        <ol aria-label="Passengers" className="font-semibold list-decimal pl-5 mt-1">
          {b.passengerNames.map((name, i) => <li key={i} className="break-words">{name}</li>)}
        </ol>
      )}
      <p className="text-sm text-ink-2">{b.passengers} {b.passengers === 1 ? 'passenger' : 'passengers'} counted for discounts</p>

      <dl className="rows mt-4">
        {money.map(([label, value]) => (
          <div key={label} className={`flex justify-between gap-3 py-2 ${label === 'Agent pays' ? 'text-lg font-semibold' : 'text-sm'}`}>
            <dt>{label}</dt><dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {b.earlier.length > 0 && (
        <p className="text-sm text-ink-2 mt-2">
          Earlier prices: {b.earlier.map((p) => `${rupeesText(p.finalPrice)} until ${momentText(p.changedAt)}`).join(', ')}
        </p>
      )}
      {b.pnr && <p className="mt-3">{codeName} <strong className="font-semibold text-lg select-all break-all">{b.pnr}</strong></p>}
      {b.ticket && <button type="button" onClick={openTicket} className="link tap">Download ticket</button>}

      <div className="mt-4">
        <p className="font-semibold">{agencyName}</p>
        <p className="text-sm break-words"><a href={`mailto:${email}`} className="link tap">{email}</a></p>
        <a href={`https://wa.me/${mobile}?text=${encodeURIComponent(`Hi ${contactPerson}, this is Bhumi Holidays about your request ${b.number}.`)}`}
          target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm mt-2">
          <i className="fab fa-whatsapp text-lg" />{contactPerson}
        </a>
      </div>

      {(open || b.status === 'ISSUED') && (
        <div className="flex flex-wrap gap-2 mt-5 pt-5 border-t border-line">
          {open && (
            <button type="button" onClick={() => start('confirm')} aria-haspopup="dialog" className={`btn btn-sm ${nextIsIssue ? 'btn-secondary' : 'btn-primary'}`}>
              {b.originalPrice === null ? 'Enter price' : 'Confirm fare'}
            </button>
          )}
          {open && b.finalPrice !== null && (
            <button type="button" onClick={() => start('issue')} aria-haspopup="dialog" className={`btn btn-sm ${nextIsIssue ? 'btn-primary' : 'btn-secondary'}`}>Mark issued</button>
          )}
          {b.status === 'ISSUED' && <button type="button" onClick={() => start('issue')} aria-haspopup="dialog" className="btn btn-secondary btn-sm">{`${codeName}, ticket and cost`}</button>}
          {open && <button type="button" onClick={() => start('cancel')} aria-haspopup="dialog" className="btn btn-ghost btn-sm">Cancel request</button>}
        </div>
      )}

      {(step === 'confirm' || step === 'issue') && (
        <Dialog title={step === 'issue' ? (b.status === 'ISSUED' ? `${codeName}, ticket and cost` : 'Mark issued') : b.originalPrice === null ? 'Enter price' : 'Confirm fare'}
          onClose={() => { setStep(''); setWarning(null) }} busy={busy}>
          <p className="text-ink-2 mb-4">{b.number}, {b.trip}</p>
          {warning ? (
            <Notice tone="wait" role="alert">
              <p className="font-semibold">{warning.text}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <button type="button" onClick={sendAnyway} disabled={busy} className="btn btn-secondary btn-sm">{warning.label}</button>
                <button type="button" onClick={() => { setWarning(null); setStep('') }} disabled={busy} className="btn btn-ghost btn-sm">Go back</button>
              </div>
            </Notice>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {step === 'issue' && (
                <>
                  <FormField id={`pnr-${b.id}`} label={b.service === 'FLIGHT' ? 'PNR (several: put commas between)' : 'Booking code (optional)'}>
                    <input id={`pnr-${b.id}`} maxLength={120} autoFocus autoComplete="off" value={pnr} onChange={(e) => setPnr(e.target.value.toUpperCase())} className="field field-sm font-semibold" />
                  </FormField>
                  <FormField id={`file-${b.id}`} label={`${b.ticket ? 'New ticket' : 'Ticket'}, PDF up to 5 MB (optional)`}>
                    <input id={`file-${b.id}`} type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files[0] || null)}
                      className="block w-full text-sm file:mr-3 file:min-h-[44px] file:px-4 file:rounded file:border file:border-solid file:border-field file:bg-paper file:text-ink file:font-semibold file:cursor-pointer" />
                  </FormField>
                </>
              )}
              <FormField id={`amount-${b.id}`} label={step === 'confirm' ? 'Price now, before the discount, ₹' : 'What we pay the supplier, ₹ (optional)'}>
                <input id={`amount-${b.id}`} inputMode="decimal" maxLength={12} autoFocus={step === 'confirm'} value={amount} onChange={(e) => setAmount(e.target.value)} className="field field-sm" />
              </FormField>
              {step === 'issue' && b.status !== 'ISSUED' && (
                <p className="help">
                  Do this once the ticket or voucher is out. The agent then sees the {codeName === 'PNR' ? 'PNR' : 'booking code'} and can download the ticket. The coupon counts as used, and the request can no longer be cancelled here.
                </p>
              )}
              <button type="submit" disabled={busy} className="btn btn-primary btn-sm w-full">{step === 'confirm' ? 'Confirm' : b.status === 'ISSUED' ? 'Save' : 'Mark issued'}</button>
            </form>
          )}
        </Dialog>
      )}
      {step === 'cancel' && (
        <ConfirmDialog title={`Cancel ${b.number}?`} yes="Yes, cancel it" busy={busy} onYes={() => send({})} onClose={() => setStep('')}>
          <p>Its coupon becomes free again.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

const bookingPrice = ({ finalPrice }) => (finalPrice === null ? 'No price yet' : rupeesText(finalPrice))

export default function AdminAgentBookings() {
  usePageMeta({ title: 'Agent bookings', path: '/admin/agent-bookings', description: 'Agent bookings', noindex: true })
  const [status, setStatus] = useState('')
  const [number, setNumber] = useState('')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState(null)
  const [failed, setFailed] = useState(false)
  const latest = useRef(0) // answers to anything but the latest request are ignored

  const load = useCallback(async () => {
    const run = ++latest.current
    try {
      const { data } = await adminAPI.agentBookings({ status: status || undefined, number: number.trim() || undefined, page })
      if (run === latest.current) { setResult(data); setFailed(false) }
    } catch {
      if (run === latest.current) setFailed(true)
    }
  }, [status, number, page])

  useEffect(() => {
    const first = setTimeout(load, 250) // once typing pauses
    const timer = setInterval(load, REFRESH_EVERY_MS)
    return () => { clearTimeout(first); clearInterval(timer) }
  }, [load])

  const changed = (data) => {
    latest.current += 1 // a refresh already on its way would bring the old values back
    setResult((r) => ({ ...r, items: r.items.map((item) => (item.enquiry.id === data.enquiry.id ? data : item)) }))
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-5">
        <h1 className="head-app">Agent bookings</h1>
        <div className="flex gap-2 w-full sm:w-auto">
          <input type="search" value={number} onChange={(e) => { setNumber(e.target.value); setPage(0) }} aria-label="Search by number" placeholder="AGT number" className="field field-sm flex-1 min-w-0 sm:w-44" />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} aria-label="Status" className="field field-sm w-44">
            <option value="">Every status</option>
            {Object.entries(BOOKING_STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>
      {failed && (
        <Notice tone="error" role="alert" className="mb-5">
          Could not load the bookings. <button type="button" onClick={load} className="link">Try again</button>
        </Notice>
      )}
      {!result && !failed && <p className="text-ink-2">Loading</p>}
      {result?.items.length === 0 && <p className="text-ink-2">{status || number ? 'Nothing matches.' : 'No requests from agents yet.'}</p>}
      <RecordList
        label="Agent bookings"
        records={(result?.items || []).map((item) => ({ ...item, number: item.enquiry.number }))}
        columns={[
          { head: 'Request', width: 'w-[30%]', cell: ({ enquiry: b, agencyName }) => <><span className="font-semibold break-words">{agencyName}</span><span className="block text-ink-2">{b.number}, {momentText(b.createdAt)}</span></> },
          { head: 'Trip', width: 'w-[29%]', cell: ({ enquiry: b }) => <><span className="break-words">{b.trip}</span><span className="block text-ink-2 break-words">{b.passengerNames.join(', ')}</span></> },
          { head: 'Agent pays', width: 'w-[16%]', cell: ({ enquiry: b }) => bookingPrice(b), className: 'font-semibold' },
          { head: 'Status', width: 'w-[25%]', cell: ({ enquiry: b }) => <><Status status={b.status} />{b.status === 'SENT' && <span className="block text-ink-2 mt-1">before {momentText(b.expiresAt)}</span>}</> },
        ]}
        summary={({ enquiry: b, agencyName }) => (
          <>
            <span className="flex items-start justify-between gap-3"><span className="font-semibold min-w-0 break-words">{agencyName}</span><Status status={b.status} /></span>
            <span className="flex justify-between gap-3"><span className="min-w-0 break-words">{b.trip}</span><span className="font-semibold text-right">{bookingPrice(b)}</span></span>
            <span className="block text-sm text-ink-2 mt-1">{b.number}, {momentText(b.createdAt)}</span>
          </>
        )}
        detail={(item) => <Booking key={item.enquiry.id} item={item} onChanged={changed} />}
      />
      <Pager page={page} totalPages={result?.totalPages} onPage={setPage} />
    </>
  )
}
