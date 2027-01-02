import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import Notice from '../../components/Notice'
import Pager from '../../components/Pager'
import RecordList from '../../components/RecordList'
import { adminAPI } from '../../services/api'
import { useSiteSettings } from '../../store/SiteSettingsContext'
import { monthText, rupeesText } from '../../utils/enquiry'
import { officeMinutesBetween } from '../../utils/officeHours'
import { saveFile } from '../../utils/saveFile'
import usePageMeta from '../../utils/usePageMeta'
import useUnsavedWarning from '../../utils/useUnsavedWarning'
import { adminErrorText, showAdminError } from './adminMessages'

const STATUSES = [
  { value: 'NEW',       label: 'New',       cls: 'status-wait' },
  { value: 'CONTACTED', label: 'Contacted', cls: 'status-idle' },
  { value: 'QUOTED',    label: 'Quoted',    cls: 'status-idle' },
  { value: 'BOOKED',    label: 'Booked',    cls: 'status-done' },
  { value: 'LOST',      label: 'Lost',      cls: 'status-idle' },
]
const statusOf = (value) => STATUSES.find((status) => status.value === value)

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

/** "Ahmedabad to Goa", or where the lead came from when it has no trip. */
const tripText = ({ from, to }) => [from, to].filter(Boolean).join(' to ') || 'No trip given'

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
      <p>
        <button type="button" onClick={show} disabled={state.status === 'loading'} className="link tap">
          {state.status === 'loading' ? 'Loading' : 'Billing details'}
        </button>
        {state.status === 'failed' && <span role="alert" className="block text-sm">{state.text}</span>}
      </p>
    )
  }
  const { name, email, company, pan, gst, address } = state.data
  return (
    <div className="border-t border-line pt-3">
      <p className="text-sm">From the account of <strong className="font-semibold">{name}</strong>, {email}. Check that this is the same customer.</p>
      <Facts facts={[['Company', company || 'Not given'], ['PAN', pan || 'Not given'], ['GST number', gst || 'Not given'], ['Address', address || 'Not given']]} />
      <button type="button" onClick={() => setState({ status: 'closed' })} className="link tap">Hide</button>
    </div>
  )
}

/** Names and values in two columns. */
function Facts({ facts }) {
  return (
    <dl className="text-sm my-3">
      {facts.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 py-1">
          <dt className="text-ink-2">{label}</dt>
          <dd className="font-semibold whitespace-pre-line break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** How long a lead has waited in office time, and whether that is too long. */
function waiting(lead, now, holidays) {
  const isNew = lead.status === 'NEW'
  const minutes = officeMinutesBetween(Date.parse(lead.createdAt), isNew || !lead.contactedAt ? now : Date.parse(lead.contactedAt), holidays)
  return { isNew, late: isNew && minutes >= LATE_AFTER_MINUTES, text: durationText(minutes) }
}

/** The waiting time in the list. A late one is red and says so. */
function WaitingText({ lead, now, holidays }) {
  const { isNew, late, text } = waiting(lead, now, holidays)
  if (!isNew) return lead.contactedAt ? <span className="text-ink-2">After {text}</span> : null
  return <span className={`font-semibold ${late ? 'text-error' : ''}`}>{text}{late && ', late'}</span>
}

/** Everything about one lead, with the next step on top. */
function Lead({ lead, now, holidays, onChange, onDelete }) {
  const [draft, setDraft] = useState(null) // null: the saved notes, so a refresh does not undo typing
  const [saving, setSaving] = useState(false)
  const [asking, setAsking] = useState(false) // waiting for "Yes, delete"
  const [wrote, setWrote] = useState(false)   // WhatsApp was opened from here
  const notes = draft ?? lead.notes ?? ''
  const { isNew, late, text: waited } = waiting(lead, now, holidays)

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
  useUnsavedWarning(unsaved !== null) // closing or reloading the tab leaves no time to save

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
    <>
      <h2 className="head-3">{lead.name}</h2>
      <p className="text-sm text-ink-2">{lead.enquiryNumber}, {timeText(lead.createdAt)}</p>
      {lead.sameNumberAs && <p className="font-semibold text-wait mt-1">Same number as {lead.sameNumberAs}</p>}
      {isNew
        ? <p className={`font-semibold mt-1 ${late ? 'text-error' : ''}`}>Waiting {waited} of office time{late && ', late'}</p>
        : lead.contactedAt && <p className="text-sm text-ink-2 mt-1">Contacted {timeText(lead.contactedAt)}, after {waited} of office time</p>}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4">
        <a href={customerLink(lead)} target="_blank" rel="noopener noreferrer" onClick={() => setWrote(true)} className="btn btn-whatsapp btn-sm">
          <i className="fab fa-whatsapp text-lg" />WhatsApp
        </a>
        <a href={`tel:+${lead.phone}`} className="link tap">{phoneText(lead.phone)}</a>
      </div>
      {wrote && isNew && (
        <Notice role="status" className="!bg-paper mt-3">
          <p>Did you write to {lead.name}?</p>
          <button type="button" onClick={() => changeStatus('CONTACTED')} disabled={saving} className="btn btn-primary btn-sm mt-2">Mark as contacted</button>
        </Notice>
      )}

      <div className="mt-4">
        <label htmlFor={`status-${lead.id}`} className="label">Status<span className="sr-only"> of {lead.enquiryNumber}</span></label>
        <select id={`status-${lead.id}`} value={lead.status} disabled={saving} onChange={(e) => changeStatus(e.target.value)} className="field field-sm">
          {STATUSES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      <div className="border-t border-line mt-5 pt-4">
        {(lead.from || lead.to) && <p className="text-lg font-semibold break-words">{[lead.from, lead.to].filter(Boolean).join(' to ')}</p>}
        {lead.details && <p className="whitespace-pre-line break-words mt-1">{lead.details}</p>}
        <Facts facts={facts} />
        {lead.email && <p><a href={`mailto:${lead.email}`} className="link tap break-all">{lead.email}</a></p>}
        {lead.email && <BillingDetails lead={lead} />}
      </div>

      <label htmlFor={`notes-${lead.id}`} className="label mt-4">Notes</label>
      <textarea id={`notes-${lead.id}`} rows={3} maxLength={4000} value={notes} onChange={(e) => setDraft(e.target.value)} onBlur={saveNotes} className="field text-sm" />
      {unsaved !== null && <button type="button" onClick={saveNotes} className="btn btn-primary btn-sm mt-2">Save notes</button>}

      {asking ? (
        <Notice tone="error" role="group" aria-label="Confirm" className="mt-5" title={`Delete ${lead.enquiryNumber} for good?`}>
          <p>The name, number, trip and notes cannot be brought back.</p>
          <div className="flex flex-wrap gap-3 mt-3">
            <button type="button" onClick={remove} disabled={saving} className="btn btn-danger btn-sm">Yes, delete</button>
            <button type="button" onClick={() => setAsking(false)} disabled={saving} className="btn btn-secondary btn-sm">Keep it</button>
          </div>
        </Notice>
      ) : (
        <button type="button" onClick={() => setAsking(true)} className="tap text-sm font-semibold text-error underline underline-offset-2 mt-4">
          Delete<span className="sr-only"> {lead.enquiryNumber}</span>
        </button>
      )}
    </>
  )
}

/** Says what was saved. A changed status can be taken back: one press of an arrow key is enough to change it. */
function showSaved(text, undo) {
  toast.success((t) => (
    <span className="flex items-center gap-4">
      {text}
      {undo && <button type="button" onClick={() => { toast.dismiss(t.id); undo() }} className="font-semibold underline underline-offset-2 min-h-[44px] px-1">Undo</button>}
    </span>
  ), { duration: undo ? 8000 : 4000 })
}

export default function AdminLeads() {
  usePageMeta({ title: 'Leads', path: '/admin/leads', description: 'Leads', noindex: true })
  const { holidays } = useSiteSettings()

  const [status, setStatus] = useState('')
  const [quote, setQuote] = useState('') // '' | 'true' | 'false'
  const [typed, setTyped] = useState('')
  const [search, setSearch] = useState('')
  const [oldestFirst, setOldestFirst] = useState(false)
  const [page, setPage] = useState(0)
  const [result, setResult] = useState(null) // LeadPage
  const [arrived, setArrived] = useState(null) // LeadPage with new leads, shown after a click
  const [failed, setFailed] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const shownNow = useRef(null) // `result`, for the refresh
  useEffect(() => { shownNow.current = result }, [result])
  const latest = useRef(0) // answers to anything but the latest request are ignored

  const filters = { status: status || undefined, hasQuote: quote || undefined, search: search || undefined }

  /**
   * @param {boolean} [quiet]  the refresh every minute. New leads then wait behind a button, because
   *   they would push the list down under the mouse.
   */
  const load = useCallback(async (quiet = false) => {
    const run = ++latest.current
    const ask = (number) => adminAPI.leads({ status: status || undefined, hasQuote: quote || undefined, search: search || undefined, page: number }).then(({ data }) => data)
    try {
      let data = await ask(oldestFirst ? 0 : page)
      if (oldestFirst) {
        // The server sorts newest first only, so the oldest are on its last page.
        const last = data.totalPages - 1 - page
        if (last > 0) data = await ask(last)
        data = { ...data, leads: [...data.leads].reverse() }
      }
      if (run !== latest.current) return
      setFailed(false)
      const shown = shownNow.current
      const hasNew = quiet && page === 0 && !oldestFirst && shown && data.leads.some(({ id }) => !shown.leads.some((lead) => lead.id === id))
      setArrived(hasNew ? data : null)
      const fresh = new Map(data.leads.map((lead) => [lead.id, lead]))
      setResult(hasNew ? { ...shown, leads: shown.leads.map((lead) => fresh.get(lead.id) || lead) } : data)
    } catch {
      if (run === latest.current) setFailed(true)
    }
    setNow(Date.now())
  }, [status, quote, search, page, oldestFirst])

  useEffect(() => {
    load()
    const timer = setInterval(() => load(true), REFRESH_EVERY_MS)
    return () => clearInterval(timer)
  }, [load])

  const newCount = arrived ? arrived.leads.filter(({ id }) => !result.leads.some((lead) => lead.id === id)).length : 0

  // Searches once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => { setSearch(typed.trim()); setPage(0) }, 350)
    return () => clearTimeout(timer)
  }, [typed])

  const change = async (lead, update, canUndo = true) => {
    const { id, enquiryNumber } = lead
    try {
      const { data } = await adminAPI.updateLead(id, update)
      latest.current += 1 // a refresh already on its way would bring the old values back
      setResult((r) => ({ ...r, leads: r.leads.map((lead) => (lead.id === id ? data : lead)) }))
      if ('notes' in update) showSaved(`${enquiryNumber}: notes saved`)
      else showSaved(`${enquiryNumber}: ${statusOf(data.status).label.toLowerCase()}`, canUndo && (() => change(lead, { status: lead.status }, false)))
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
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 mb-4">
        <h1 className="head-app">Leads</h1>
        {result && <p className="text-ink-2">{result.total} {result.total === 1 ? 'lead' : 'leads'}</p>}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-[minmax(0,1fr)_10rem_10rem_11rem_auto] gap-2 mb-5">
        <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Search leads"
          placeholder="Name, phone or ENQ number" className="field field-sm col-span-2 lg:col-span-1" />
        <select value={status} onChange={pick(setStatus)} aria-label="Status" className="field field-sm">
          <option value="">Every status</option>
          {STATUSES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select value={quote} onChange={pick(setQuote)} aria-label="Quote" className="field field-sm">
          <option value="">Quote or not</option>
          <option value="true">Has a quote</option>
          <option value="false">No quote</option>
        </select>
        <select value={oldestFirst ? 'oldest' : 'newest'} onChange={(e) => { setOldestFirst(e.target.value === 'oldest'); setPage(0) }} aria-label="Order" className="field field-sm">
          <option value="newest">Newest first</option>
          <option value="oldest">Longest wait first</option>
        </select>
        <button type="button" onClick={download} className="btn btn-secondary btn-sm">Download CSV</button>
      </div>

      {failed && (
        <Notice tone="error" role="alert" className="mb-5">
          Could not load the leads. <button type="button" onClick={() => load()} className="link">Try again</button>
        </Notice>
      )}
      <div role="status">
        {newCount > 0 && (
          <button type="button" onClick={() => { setResult(arrived); setArrived(null) }} className="btn btn-mark btn-sm w-full mb-4">
            Show {newCount} new {newCount === 1 ? 'lead' : 'leads'}
          </button>
        )}
      </div>
      {!result && !failed && <p className="text-ink-2">Loading</p>}
      {result?.leads.length === 0 && (
        <p className="text-ink-2 py-6">{status || quote || search ? 'No leads match these filters.' : 'No leads yet. New enquiries from the website appear here.'}</p>
      )}

      <RecordList
        label="Leads"
        records={(result?.leads || []).map((lead) => ({ ...lead, number: lead.enquiryNumber }))}
        columns={[
          { head: 'Customer', width: 'w-[35%]', cell: (lead) => <><span className="font-semibold break-words">{lead.name}</span><span className="block text-ink-2">{lead.number}, {timeText(lead.createdAt)}</span></> },
          { head: 'Trip', width: 'w-[30%]', cell: (lead) => <><span className="break-words">{tripText(lead)}</span><span className="block text-ink-2">{SOURCES[lead.source]}</span></> },
          { head: 'Waiting', width: 'w-[17%]', cell: (lead) => <WaitingText lead={lead} now={now} holidays={holidays} /> },
          { head: 'Status', width: 'w-[18%]', cell: (lead) => <span className={`status ${statusOf(lead.status).cls}`}>{statusOf(lead.status).label}</span> },
        ]}
        summary={(lead) => (
          <>
            <span className="flex items-start justify-between gap-3">
              <span className="font-semibold break-words min-w-0">{lead.name}</span>
              <span className={`status ${statusOf(lead.status).cls}`}>{statusOf(lead.status).label}</span>
            </span>
            <span className="block break-words">{tripText(lead)}</span>
            <span className="flex justify-between gap-3 text-sm text-ink-2 mt-1">{lead.number}<WaitingText lead={lead} now={now} holidays={holidays} /></span>
          </>
        )}
        detail={(lead) => <Lead key={lead.id} lead={lead} now={now} holidays={holidays} onChange={change} onDelete={remove} />}
      />
      <Pager page={page} totalPages={result?.totalPages} onPage={setPage} />
    </>
  )
}
