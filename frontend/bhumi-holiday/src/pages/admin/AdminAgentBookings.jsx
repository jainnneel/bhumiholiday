import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import FormField from '../../components/FormField'
import { adminAPI } from '../../services/api'
import { BOOKING_STATUS, momentText } from '../../utils/agentUtils'
import { rupees, rupeesText } from '../../utils/enquiry'
import usePageMeta from '../../utils/usePageMeta'
import { showAdminError } from './adminMessages'

const REFRESH_EVERY_MS = 60_000

function Booking({ item, onChanged }) {
  const { enquiry: b, agencyName, contactPerson, mobile, cost, profit } = item
  const [step, setStep] = useState('')      // '', 'confirm', 'issue' or 'cancel': the open form
  const [amount, setAmount] = useState('')
  const [warning, setWarning] = useState(null) // { text, body }: the server wants a second yes
  const [busy, setBusy] = useState(false)
  const status = BOOKING_STATUS[b.status]
  const open = ['SENT', 'CONFIRMED', 'EXPIRED'].includes(b.status)
  const typed = rupees(amount)

  const start = (next) => {
    setStep(step === next ? '' : next)
    setAmount(next === 'confirm' && b.originalPrice !== null ? String(Number(b.originalPrice)) : '')
    setWarning(null)
  }

  const send = async (body) => {
    setBusy(true)
    try {
      const { data } = await adminAPI.changeAgentBooking(b.id, step, body)
      setStep(''); setWarning(null)
      toast.success(`${b.number}: ${BOOKING_STATUS[data.enquiry.status].label.toLowerCase()}`)
      onChanged(data)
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
      const { data } = await adminAPI.changeAgentBooking(b.id, warning.step || step, warning.body)
      setStep(''); setWarning(null)
      toast.success(`${b.number}: ${BOOKING_STATUS[data.enquiry.status].label.toLowerCase()}`)
      onChanged(data)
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
      send({ cost: typed })
    }
  }

  return (
    <li className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-gray-600 dark:text-gray-300"><span className="font-mono font-bold text-gray-900 dark:text-white">{b.number}</span> · {momentText(b.createdAt)}</p>
          <p className="text-lg font-bold text-gray-900 dark:text-white break-words">{agencyName}</p>
          <p className="text-sm">
            <a href={`https://wa.me/${mobile}?text=${encodeURIComponent(`Hi ${contactPerson}, this is Bhumi Holidays about your request ${b.number}.`)}`}
              target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0f7a41] dark:text-emerald-400">
              <i className="fab fa-whatsapp mr-1.5" />{contactPerson}
            </a>
          </p>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${status.cls}`}>{status.label}</span>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 mt-3">
        <div className="min-w-0">
          <p className="font-bold text-gray-900 dark:text-white break-words">{b.trip}</p>
          <p className="text-sm text-gray-700 dark:text-gray-200 whitespace-pre-line break-words">{b.details}</p>
          <p className="text-sm text-gray-600 dark:text-gray-300">{b.passengers} {b.passengers === 1 ? 'passenger' : 'passengers'} counted for discounts</p>
        </div>
        <dl className="text-sm text-right space-y-0.5">
          {[
            ['Normal price', b.originalPrice === null ? 'Not entered' : rupeesText(b.originalPrice)],
            b.discount > 0 && [`Discount (${b.couponCode})`, `− ${rupeesText(b.discount)}`],
            b.finalPrice !== null && ['Agent pays', rupeesText(b.finalPrice)],
            cost !== null && ['Our cost', rupeesText(cost)],
            profit !== null && ['Profit', rupeesText(profit)],
          ].filter(Boolean).map(([label, value]) => (
            <div key={label} className="flex justify-end gap-3">
              <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
              <dd className={`font-semibold text-gray-900 dark:text-white ${label === 'Agent pays' ? 'text-base' : ''}`}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {b.earlier.length > 0 && (
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
          Earlier prices: {b.earlier.map((p) => `${rupeesText(p.finalPrice)} until ${momentText(p.changedAt)}`).join(', ')}
        </p>
      )}
      {b.status === 'SENT' && <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 mt-2">Answer before {momentText(b.expiresAt)}, or it expires{b.couponCode ? ' and frees the coupon' : ''}.</p>}
      {b.status === 'EXPIRED' && <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">Nobody answered in time. You can still confirm or issue it.</p>}

      {(open || b.status === 'ISSUED') && (
        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
          {open && <button onClick={() => start('confirm')} className="btn-secondary !py-2 !px-4 text-sm">{b.originalPrice === null ? 'Enter price' : 'Confirm fare'}</button>}
          {open && b.finalPrice !== null && <button onClick={() => start('issue')} className="btn-primary !py-2 !px-4 text-sm">Mark issued</button>}
          {b.status === 'ISSUED' && <button onClick={() => start('issue')} className="btn-secondary !py-2 !px-4 text-sm">{cost === null ? 'Enter cost' : 'Change cost'}</button>}
          {open && <button onClick={() => start('cancel')} className="btn-ghost text-sm">Cancel request</button>}
        </div>
      )}

      {(step === 'confirm' || step === 'issue') && !warning && (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-3 mt-4">
          <FormField id={`amount-${b.id}`} label={step === 'confirm' ? 'Price now, before the discount, ₹' : 'What we pay the supplier, ₹ (optional)'}>
            <input id={`amount-${b.id}`} inputMode="decimal" maxLength={12} autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} className="input-premium !w-56" />
          </FormField>
          <button type="submit" disabled={busy} className="btn-primary !py-3 !px-5 text-sm">{step === 'confirm' ? 'Confirm' : b.status === 'ISSUED' ? 'Save cost' : 'Mark issued'}</button>
          {step === 'issue' && b.status !== 'ISSUED' && <p className="text-xs text-gray-600 dark:text-gray-300 w-full">Do this once the ticket or voucher is out. The coupon then counts as used, and the request can no longer be cancelled here.</p>}
        </form>
      )}
      {step === 'cancel' && (
        <div className="flex flex-wrap items-center gap-3 mt-4">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">Cancel this request? Its coupon becomes free again.</p>
          <button onClick={() => send({})} disabled={busy} className="btn-danger !py-2 text-sm">Yes, cancel it</button>
        </div>
      )}
      {warning && (
        <div role="alert" className="mt-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 px-4 py-3">
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-200 mb-2">{warning.text}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={sendAnyway} disabled={busy} className="btn-secondary !py-2 !px-4 text-sm">{warning.label}</button>
            <button onClick={() => { setWarning(null); setStep('') }} className="btn-ghost text-sm">Go back</button>
          </div>
        </div>
      )}
    </li>
  )
}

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
      <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-4">Agent bookings</h1>
      <div className="flex flex-wrap gap-3 mb-5">
        <input type="search" value={number} onChange={(e) => { setNumber(e.target.value); setPage(0) }} aria-label="Search by number" placeholder="AGT number" className="input-premium !w-44" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} aria-label="Status" className="input-premium !w-48">
          <option value="">Every status</option>
          {Object.entries(BOOKING_STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {failed && <p role="alert" className="text-sm text-red-700 dark:text-red-400 mb-3">Could not load the bookings. <button onClick={load} className="font-semibold underline">Try again</button></p>}
      {!result && !failed && <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>}
      {result?.items.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">{status || number ? 'Nothing matches.' : 'No requests from agents yet.'}</p>}
      <ul className="space-y-3">
        {result?.items.map((item) => <Booking key={item.enquiry.id} item={item} onChanged={changed} />)}
      </ul>
      {result?.totalPages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-center gap-4 mt-6">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-secondary !py-2 !px-4 text-sm disabled:opacity-40">Newer</button>
          <span className="text-sm text-gray-600 dark:text-gray-300">Page {page + 1} of {result.totalPages}</span>
          <button disabled={page + 1 >= result.totalPages} onClick={() => setPage(page + 1)} className="btn-secondary !py-2 !px-4 text-sm disabled:opacity-40">Older</button>
        </nav>
      )}
    </>
  )
}
