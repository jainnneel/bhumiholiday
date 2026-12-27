import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { adminAPI } from '../../services/api'
import { useSiteSettings } from '../../store/SiteSettingsContext'
import { monthText, rupeesText } from '../../utils/enquiry'
import { officeMinutesBetween } from '../../utils/officeHours'
import { saveFile } from '../../utils/saveFile'
import usePageMeta from '../../utils/usePageMeta'
import { adminErrorText, showAdminError } from './adminMessages'

const STATUSES = [
  { value: 'NEW',       label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'QUOTED',    label: 'Quoted' },
  { value: 'BOOKED',    label: 'Booked' },
  { value: 'LOST',      label: 'Lost' },
]

const SOURCES = {
  HOMEPAGE: 'Homepage', CHECK_MY_QUOTE: 'Check my quote', PACKAGE: 'Package page',
  GROUP_BOOKING: 'Group booking', CONTACT: 'Contact page', FLIGHT: 'Flight enquiry',
}

/** Office minutes after which a new lead stands out. */
const LATE_AFTER_MINUTES = 20
const REFRESH_EVERY_MS = 60_000

const durationText = (minutes) =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`

const timeText = (iso) => new Date(iso).toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
})

/** "+91 98765 43210". Other countries group their digits differently, so those stay together. */
const phoneText = (digits) => `+${digits.replace(/^91(\d{5})(\d{5})$/, '91 $1 $2')}`

function customerLink(lead) {
  const text = `Hi ${lead.name}, this is Bhumi Holidays about your enquiry ${lead.enquiryNumber}.`
  return `https://wa.me/${lead.phone}?text=${encodeURIComponent(text)}`
}

/** When we promised to answer, with its date. Older leads have only the words the visitor saw. */
function promiseText({ replyBy, replyPromise, createdAt }) {
  if (replyBy) return `by ${timeText(replyBy)}`
  return replyPromise ? `${replyPromise}, as seen on ${timeText(createdAt)}` : 'No time shown'
}

/** For the invoice. Customers do not send these details on WhatsApp. */
function BillingDetails({ lead }) {
  const [state, setState] = useState({ status: 'closed' }) // or loading, shown, failed

  const show = async () => {
    setState({ status: 'loading' })
    try {
      const { data } = await adminAPI.leadBilling(lead.id)
      setState({ status: 'shown', data })
    } catch (err) {
      setState({ status: 'failed', text: adminErrorText(err, 'Could not load the billing details. Please try again.') })
    }
  }

  if (state.status !== 'shown') {
    return (
      <p className="text-sm mt-3">
        <button onClick={show} disabled={state.status === 'loading'} className="font-semibold text-brand-600 dark:text-brand-400 underline">
          {state.status === 'loading' ? 'Loading' : 'Billing details'}
        </button>
        {state.status === 'failed' && <span role="alert" className="ml-3 text-gray-700 dark:text-gray-200">{state.text}</span>}
      </p>
    )
  }
  const { name, email, company, pan, gst, address } = state.data
  return (
    <div className="mt-3 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3">
      <p className="text-sm text-gray-700 dark:text-gray-200 mb-2">From the account of <strong>{name}</strong>, {email}. Check that this is the same customer.</p>
      <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {[['Company', company], ['PAN', pan], ['GST number', gst], ['Address', address]].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
            <dd className="font-medium text-gray-900 dark:text-gray-100 whitespace-pre-line break-words">{value || 'Not given'}</dd>
          </div>
        ))}
      </dl>
      <button onClick={() => setState({ status: 'closed' })} className="text-sm font-semibold text-brand-600 dark:text-brand-400 underline mt-2">Hide</button>
    </div>
  )
}

function LeadCard({ lead, now, holidays, onChange, onDelete }) {
  const [draft, setDraft] = useState(null) // null: the saved notes, so a refresh does not undo typing
  const [saving, setSaving] = useState(false)
  const [asking, setAsking] = useState(false) // waiting for "Yes, delete"
  const notes = draft ?? lead.notes ?? ''
  const received = Date.parse(lead.createdAt)
  const isNew = lead.status === 'NEW'
  const waited = officeMinutesBetween(received, isNew || !lead.contactedAt ? now : Date.parse(lead.contactedAt), holidays)
  const late = isNew && waited >= LATE_AFTER_MINUTES

  const changeStatus = async (status) => {
    setSaving(true)
    await onChange(lead, { status })
    setSaving(false)
  }

  // Notes save themselves when the field is left, by a click elsewhere or because the card goes away.
  const unsaved = draft !== null && draft !== (lead.notes ?? '') ? draft : null
  const sending = useRef(null) // the text on its way to the server
  const saveNotes = async () => {
    if (unsaved === null || sending.current === unsaved) return
    sending.current = unsaved
    const saved = await onChange(lead, { notes: unsaved })
    sending.current = null
    if (saved) setDraft((now) => (now === unsaved ? null : now)) // typing may have gone on meanwhile
  }
  const saveNow = useRef(saveNotes)
  useEffect(() => { saveNow.current = saveNotes })
  useEffect(() => () => { saveNow.current() }, [])
  useEffect(() => {
    if (unsaved === null) return undefined
    const warn = (e) => e.preventDefault() // closing or reloading the tab leaves no time to save
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved === null])

  const remove = async () => {
    setSaving(true)
    if (!await onDelete(lead)) setSaving(false) // deleted: this card is gone
  }

  const facts = [
    lead.to && ['Month', monthText(lead.travelMonth)],
    lead.hasQuote !== null && ['Has a quote', lead.hasQuote ? 'Yes' : 'No'],
    lead.quotedPrice && ['Quoted price', rupeesText(lead.quotedPrice)],
    lead.travellers && ['Travellers', lead.travellers],
    lead.budget && ['Budget', rupeesText(lead.budget)],
    lead.checkTrains && ['Trains', 'Check too'],
    ['Came from', SOURCES[lead.source] + (lead.packageSlug ? ` (${lead.packageSlug})` : '')],
    ['Reply promised', promiseText(lead)],
  ].filter(Boolean)

  return (
    <li className={`bg-white dark:bg-gray-800 rounded-2xl border p-4 sm:p-5
      ${late ? 'border-red-400 dark:border-red-500 ring-1 ring-red-400 dark:ring-red-500' : 'border-gray-200 dark:border-gray-700'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-bold text-gray-900 dark:text-white break-words">{lead.name}</p>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <span className="font-mono">{lead.enquiryNumber}</span> · {timeText(lead.createdAt)}
          </p>
          {lead.sameNumberAs && (
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 mt-1">
              <i className="fas fa-clone text-xs mr-1.5" />Same number as {lead.sameNumberAs}
            </p>
          )}
          {isNew ? (
            <p className={`text-sm font-semibold mt-1 ${late ? 'text-red-700 dark:text-red-400' : 'text-gray-700 dark:text-gray-200'}`}>
              {late && <i className="fas fa-clock mr-1.5" />}Waiting {durationText(waited)} of office time
            </p>
          ) : lead.contactedAt && (
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
              Contacted {timeText(lead.contactedAt)}, after {durationText(waited)} of office time
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`status-${lead.id}`}>Status of {lead.enquiryNumber}</label>
          <select id={`status-${lead.id}`} value={lead.status} disabled={saving}
            onChange={(e) => changeStatus(e.target.value)} className="input-premium !w-auto !py-2">
            {STATUSES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          <a href={customerLink(lead)} target="_blank" rel="noopener noreferrer"
            className="btn-whatsapp !py-2">
            <i className="fab fa-whatsapp" />WhatsApp
          </a>
        </div>
      </div>

      {(lead.from || lead.to) && (
        <p className="text-base font-semibold text-gray-900 dark:text-white mt-4 break-words">
          {[lead.from, lead.to].filter(Boolean).join(' to ')}
        </p>
      )}
      <dl className="flex flex-wrap gap-x-6 gap-y-2 mt-2 text-sm">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
            <dd className="font-medium text-gray-900 dark:text-gray-100">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm mt-3 flex flex-wrap gap-x-5 gap-y-1">
        <a href={`tel:+${lead.phone}`} className="text-brand-600 dark:text-brand-400 underline">{phoneText(lead.phone)}</a>
        {lead.email && <a href={`mailto:${lead.email}`} className="text-brand-600 dark:text-brand-400 underline break-all">{lead.email}</a>}
      </p>
      {lead.details && (
        <p className="text-sm text-gray-700 dark:text-gray-200 whitespace-pre-line break-words bg-gray-50 dark:bg-gray-700/50 rounded-xl px-4 py-3 mt-3">
          {lead.details}
        </p>
      )}
      {lead.email && <BillingDetails lead={lead} />}

      <label htmlFor={`notes-${lead.id}`} className="block text-xs text-gray-500 dark:text-gray-400 mt-4 mb-1">Notes</label>
      <textarea id={`notes-${lead.id}`} rows={2} maxLength={4000} value={notes} onChange={(e) => setDraft(e.target.value)}
        onBlur={saveNotes} className="input-premium !py-2" />
      {unsaved !== null && <button onClick={saveNotes} className="btn-primary !py-2 !px-4 text-sm mt-2">Save notes</button>}

      {asking ? (
        <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
          <p className="text-sm font-semibold text-gray-900 dark:text-white flex-1 min-w-[14rem]">
            Delete {lead.enquiryNumber} for good? The name, number, trip and notes cannot be brought back.
          </p>
          <button onClick={remove} disabled={saving} className="btn-danger !py-2 text-sm">Yes, delete</button>
          <button onClick={() => setAsking(false)} disabled={saving} className="btn-ghost text-sm">Keep it</button>
        </div>
      ) : (
        <div className="text-right mt-2">
          <button onClick={() => setAsking(true)} aria-label={`Delete ${lead.enquiryNumber}`}
            className="text-sm font-semibold text-red-700 dark:text-red-400 py-1">
            Delete
          </button>
        </div>
      )}
    </li>
  )
}

export default function AdminLeads() {
  usePageMeta({ title: 'Leads', path: '/admin/leads', description: 'Leads', noindex: true })
  const { holidays } = useSiteSettings()

  const [status, setStatus] = useState('')
  const [quote, setQuote] = useState('') // '' | 'true' | 'false'
  const [typed, setTyped] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState(null) // LeadPage
  const [failed, setFailed] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const latest = useRef(0) // answers to anything but the latest request are ignored

  const filters = { status: status || undefined, hasQuote: quote || undefined, search: search || undefined }

  const load = useCallback(async () => {
    const run = ++latest.current
    try {
      const { data } = await adminAPI.leads({ status: status || undefined, hasQuote: quote || undefined, search: search || undefined, page })
      if (run !== latest.current) return
      setResult(data)
      setFailed(false)
    } catch {
      if (run === latest.current) setFailed(true)
    }
    setNow(Date.now())
  }, [status, quote, search, page])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_EVERY_MS)
    return () => clearInterval(timer)
  }, [load])

  // Searches once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => { setSearch(typed.trim()); setPage(0) }, 350)
    return () => clearTimeout(timer)
  }, [typed])

  const change = async ({ id, enquiryNumber }, update) => {
    try {
      const { data } = await adminAPI.updateLead(id, update)
      latest.current += 1 // a refresh already on its way would bring the old values back
      setResult((r) => ({ ...r, leads: r.leads.map((lead) => (lead.id === id ? data : lead)) }))
      toast.success('notes' in update ? `${enquiryNumber}: notes saved` : `${enquiryNumber}: ${STATUSES.find(({ value }) => value === data.status).label.toLowerCase()}`)
      return true
    } catch (err) {
      showAdminError(err, 'Not saved. Please try again.')
      return false
    }
  }

  const remove = async (lead) => {
    try {
      await adminAPI.deleteLead(lead.id)
      toast.success(`${lead.enquiryNumber} deleted`)
      setResult((r) => ({ ...r, total: r.total - 1, leads: r.leads.filter(({ id }) => id !== lead.id) }))
      // Fills the gap from the next page. On the last lead of a later page, goes back one.
      if (result.leads.length === 1 && page > 0) setPage(page - 1)
      else load()
      return true
    } catch (err) {
      showAdminError(err, 'Not deleted. Please try again.')
      return false
    }
  }

  const download = async () => {
    try {
      const { data } = await adminAPI.exportLeads(filters)
      saveFile(data, `leads-${new Date().toISOString().slice(0, 10)}.csv`)
    } catch (err) {
      showAdminError(err, 'Could not download the file. Please try again.')
    }
  }

  const pick = (set) => (e) => { set(e.target.value); setPage(0) }

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h1 className="text-2xl font-black text-gray-900 dark:text-white">Leads</h1>
        {result && <p className="text-sm text-gray-600 dark:text-gray-300">{result.total} {result.total === 1 ? 'lead' : 'leads'}</p>}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto] gap-3 mb-5">
        <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Search leads"
          placeholder="Name, phone or ENQ number" className="input-premium col-span-2 lg:col-span-1" />
        <select value={status} onChange={pick(setStatus)} aria-label="Status" className="input-premium lg:!w-44">
          <option value="">Every status</option>
          {STATUSES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select value={quote} onChange={pick(setQuote)} aria-label="Quote" className="input-premium lg:!w-44">
          <option value="">Quote or not</option>
          <option value="true">Has a quote</option>
          <option value="false">No quote</option>
        </select>
        <button onClick={download} className="btn-secondary !py-2.5 !px-4 text-sm col-span-2 lg:col-span-1">
          <i className="fas fa-download text-xs" />Download CSV
        </button>
      </div>

      {failed && (
        <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 text-sm px-4 py-3 mb-4">
          Could not load the leads. <button onClick={load} className="font-semibold underline">Try again</button>
        </p>
      )}
      {!result && !failed && <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>}
      {result?.leads.length === 0 && (
        <p className="text-sm text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 text-center">
          {status || quote || search ? 'No leads match these filters.' : 'No leads yet. New enquiries from the website appear here.'}
        </p>
      )}

      <ul className="space-y-3">
        {result?.leads.map((lead) => (
          <LeadCard key={lead.id} lead={lead} now={now} holidays={holidays} onChange={change} onDelete={remove} />
        ))}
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
