/**
 * FlightSearchWidget: the search form of the homepage, the route pages, /search and the agent area.
 *   navigates  opens /search with the trip in the address
 *   onSearch   searches on the same page
 *
 * One row on wide screens, two on tablets, and a stack on phones.
 */

import { useState, useRef, useCallback, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { flightAPI } from '../services/api'
import { airportQuery } from '../utils/airportNames'
import { FLIGHT_ROUTES, ORIGIN } from '../utils/flightRoutes'
import { airportCity, airportName, airportShort, correctAirport, localIsoDate, isoDateInDays, isValidIsoDate, validateSearch, searchPath } from '../utils/flightUtils'
import useHydrated from '../utils/useHydrated'
import useCouponEntry from '../utils/useCouponEntry'
import CouponField from './CouponField'
import CustomDatePicker from './CustomDatePicker'

// ─────────────────────────────────────────────────────────────────────────────
// Airport autocomplete
// ─────────────────────────────────────────────────────────────────────────────
const NOT_FOUND = 'No airport found. Check the spelling, or try the nearest big city.'
const NOT_LOADED = 'We could not load the airports. Please try again in a moment.'

const ErrorText = ({ id, children }) => <p id={id} className="text-sm text-error mt-1.5">{children}</p>

/**
 * Text field with suggestions. Works with the mouse, touch, and the arrow keys and Enter.
 *
 * @param {string} field    'from' or 'to', for moving the focus to it
 * @param {string} [error]  what to correct, after a search with this field wrong
 */
function AirportInput({ label, value, onChange, placeholder, id, field, error, compact = false }) {
  const [query,   setQuery]   = useState(airportShort(value)) // the field shows "Mumbai (BOM)", and `value` keeps the whole label
  const [notice,  setNotice]  = useState('') // why there are no suggestions
  const [results, setResults] = useState([])
  const [open,    setOpen]    = useState(false)
  const [busy,    setBusy]    = useState(false)
  const [active,  setActive]  = useState(0) // the suggestion Enter chooses
  const debRef  = useRef(null)
  const listRef = useRef(null)
  const latest  = useRef(0) // answers to anything but the latest text are ignored

  // Typing empties the chosen airport. That change comes from this field, so it must not overwrite the typed text.
  const typing = useRef(false)
  useEffect(() => {
    if (typing.current) { typing.current = false; return }
    setQuery(airportShort(value))
  }, [value])
  useEffect(() => () => clearTimeout(debRef.current), [])
  useEffect(() => { listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [active])

  const close = () => { clearTimeout(debRef.current); latest.current += 1; setOpen(false); setResults([]); setBusy(false); setNotice('') }

  const doSearch = useCallback((q) => {
    const run = ++latest.current
    setNotice('')
    if (!q || q.length < 2) { setResults([]); setOpen(false); return }
    setBusy(true)
    flightAPI.searchAirport(airportQuery(q))
      .then((res) => {
        if (run !== latest.current) return
        let data = res.data
        if (typeof data === 'string') { try { data = JSON.parse(data) } catch { data = [] } }
        const arr    = Array.isArray(data) ? data : []
        const mapped = arr
          .map((i) => ({ label: correctAirport(i.v || i.value || i.name || i.k || ''), key: i.k || i.key || i.iata || '' }))
          .filter((x) => x.label)
        setResults(mapped)
        setActive(0)
        setOpen(mapped.length > 0)
        if (!mapped.length) setNotice(NOT_FOUND)
      })
      .catch(() => { if (run === latest.current) { setResults([]); setOpen(false); setNotice(NOT_LOADED) } })
      .finally(() => { if (run === latest.current) setBusy(false) })
  }, [])

  const handleInput = (e) => {
    const v = e.target.value
    setQuery(v)
    if (value) { typing.current = true; onChange('') }
    clearTimeout(debRef.current)
    debRef.current = setTimeout(() => doSearch(v.trim()), 280)
  }

  const handleSelect = (item) => { setQuery(airportShort(item.label)); onChange(item.label); close() }

  const handleKeyDown = (e) => {
    if (!open) return
    const steps = { ArrowDown: 1, ArrowUp: -1 }
    if (steps[e.key]) {
      e.preventDefault()
      setActive((active + steps[e.key] + results.length) % results.length)
    } else if (e.key === 'Enter') {
      e.preventDefault() // chooses the airport instead of sending the form
      handleSelect(results[active])
    } else if (e.key === 'Escape') {
      close()
    }
  }

  // The field empties when it gets the focus, ready to type. Leaving it untouched brings the airport back.
  const handleBlur = () => { close(); if (!query) setQuery(airportShort(value)) }

  return (
    <div className="relative min-w-0">
      {!compact && <label htmlFor={id} className="label">{label}</label>}
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-label={compact ? label : undefined}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? `${id}-list` : undefined}
          aria-activedescendant={open ? `${id}-option-${active}` : undefined}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          data-field={field}
          value={query}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={() => setQuery('')}
          onBlur={handleBlur}
          placeholder={value ? airportCity(value) : placeholder}
          autoComplete="off"
          className={`field truncate font-semibold placeholder:font-normal ${compact ? 'field-sm' : 'text-lg'}`}
        />
        {busy && <i className="fas fa-circle-notch fa-spin text-ink-2 text-sm absolute right-3.5 top-1/2 -mt-2" />}
      </div>
      {error
        ? <ErrorText id={`${id}-error`}>{error}</ErrorText>
        : !compact && <p className="help mt-1 truncate">{airportName(value) || 'Type a city or an airport'}</p>}

      {/* Always there, so screen readers notice when it gets its text. Lies over the page like the list. */}
      <div role="status" className={`absolute z-30 inset-x-0 ${compact ? 'top-full' : 'top-[78px]'}`}>
        {notice && <p className="pop mt-1 px-4 py-3 text-sm">{notice}</p>}
      </div>

      {open && results.length > 0 && (
        /* The field keeps the focus, so a click here is not a blur that closes the list first. */
        <ul ref={listRef} id={`${id}-list`} role="listbox" aria-label={label} tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          className={`pop absolute z-30 inset-x-0 mt-1 min-w-[17rem] max-h-64 overflow-y-auto py-1 ${compact ? 'top-full' : 'top-[78px]'}`}>
          {results.map((item, i) => (
            <li key={i} id={`${id}-option-${i}`} role="option" aria-selected={i === active}
              onClick={() => handleSelect(item)}
              className={`px-4 py-2 cursor-pointer hover:bg-paper-3 ${i === active ? 'bg-paper-3' : ''}`}>
              <span className="block font-semibold">{airportShort(item.label)}</span>
              <span className="block text-sm text-ink-2 truncate">{airportName(item.label)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const stepCls = 'w-11 self-stretch text-xl text-ink hover:bg-paper-3 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent'

/** Adults or children in the bar above the results, where the label does not fit above. */
function SmallStepper({ one, many, value, onChange, min = 0, max = 9 }) {
  return (
    <div role="group" aria-label={many} className="flex items-center h-11 border border-field rounded">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer ${many}`} className={`${stepCls} lg:w-8`}>−</button>
      <span className="flex-1 text-center text-sm whitespace-nowrap"><strong className="font-semibold">{value}</strong> {value === 1 ? one : many}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More ${many}`} className={`${stepCls} lg:w-8`}>+</button>
    </div>
  )
}

/** Adults or children in the full form, with buttons a finger can hit. */
function Stepper({ label, value, onChange, min = 0, max = 9 }) {
  return (
    <div>
      <p className="label">{label}</p>
      <div role="group" aria-label={label} className="flex items-center h-[50px] border border-field rounded">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Decrease ${label}`} className={stepCls}>−</button>
        <span aria-live="polite" className="flex-1 text-center text-lg font-semibold">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Increase ${label}`} className={stepCls}>+</button>
      </div>
    </div>
  )
}

/** Travellers at which the form also offers a group quote. */
const GROUP_HINT_FROM = 7

// ─────────────────────────────────────────────────────────────────────────────
// Main widget
// ─────────────────────────────────────────────────────────────────────────────
export default function FlightSearchWidget({
  onSearch,
  navigates = false,
  compact   = false,
  initial   = {},
  loading   = false,
  forAgent  = false, // no coupon field and no group hint: the server picks an agent's coupon
}) {
  const navigate = useNavigate()
  const couponEntry = useCouponEntry()
  const formRef = useRef(null)
  const [problem, setProblem] = useState(null) // { field, text }: the first thing to correct

  // Local dates, not toISOString() (UTC): see localIsoDate. Empty in the static HTML,
  // which would otherwise show the day after the last deploy.
  const hydrated = useHydrated()
  const tomorrow = hydrated ? isoDateInDays(1) : ''
  const today    = hydrated ? localIsoDate() : ''

  const [from,       setFrom]       = useState(correctAirport(initial.from) || ORIGIN.airport)
  const [to,         setTo]         = useState(correctAirport(initial.to)   || FLIGHT_ROUTES[0].airport)
  // A malformed or past ?date= falls back to tomorrow rather than pre-filling it.
  const usableDate = (text) => (isValidIsoDate(text) && text >= localIsoDate() ? text : null)
  const [pickedDate, setDate]       = useState(() => usableDate(initial.date))
  const date = pickedDate ?? tomorrow
  const [adults,     setAdults]     = useState(initial.adults   || 1)
  const [children,   setChildren]   = useState(initial.children || 0)

  // Follows a search made elsewhere on the page: the form and the bar above the results show the same trip.
  useEffect(() => {
    if (!initial.from || !initial.to) return
    setFrom(correctAirport(initial.from))
    setTo(correctAirport(initial.to))
    if (usableDate(initial.date)) setDate(initial.date)
    setAdults(initial.adults ?? 1)
    setChildren(initial.children ?? 0)
  }, [initial.from, initial.to, initial.date, initial.adults, initial.children])

  // Any change can be the correction, so the message goes until the next try.
  const changed = (setter) => (value) => { setProblem(null); setter(value) }
  const errorOf = (field) => (problem?.field === field ? problem.text : undefined)

  const handleSwap = () => { setProblem(null); setFrom(to); setTo(from) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = validateSearch({ from: from.trim(), to: to.trim(), date })
    setProblem(found)
    if (found) {
      formRef.current.querySelector(`[data-field="${found.field}"]`)?.focus()
      return
    }
    const { ready, code } = await couponEntry.resolve()
    if (!ready) return
    if (navigates) {
      navigate(searchPath({ from, to, date, adults, children, coupon: code }))
    } else if (onSearch) {
      onSearch({ from, to, date, adults, children, coupon: code })
    }
  }

  const swapButton = (
    <button type="button" onClick={handleSwap} aria-label="Swap departure and destination" className="btn btn-secondary btn-sm !px-0 w-11 flex-shrink-0">
      <i className="fas fa-exchange-alt" />
    </button>
  )

  // ── The bar above the results ────────────────────────────────────────────
  if (compact) {
    return (
      <form ref={formRef} onSubmit={handleSubmit} noValidate
        className="grid grid-cols-2 gap-2 py-3 items-start lg:grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)_10rem_8.5rem_9.5rem_auto]">
        <div className="col-span-2 lg:col-span-1">
          <AirportInput id="from-c" field="from" error={errorOf('from')} label="From" value={from} onChange={changed(setFrom)} placeholder="From" compact />
        </div>
        <div className="col-span-2 flex gap-2 lg:contents">
          <div className="lg:order-none order-last">{swapButton}</div>
          <div className="flex-1 min-w-0">
            <AirportInput id="to-c" field="to" error={errorOf('to')} label="To" value={to} onChange={changed(setTo)} placeholder="To" compact />
          </div>
        </div>
        <div className="col-span-2 lg:col-span-1">
          <CustomDatePicker value={date} onChange={changed(setDate)} min={today} placeholder="Date" field="date"
            invalid={!!errorOf('date')} describedBy={errorOf('date') ? 'date-c-error' : undefined} compact />
          {errorOf('date') && <ErrorText id="date-c-error">{errorOf('date')}</ErrorText>}
        </div>
        <SmallStepper one="adult" many="adults" min={1} value={adults} onChange={setAdults} />
        <SmallStepper one="child" many="children" value={children} onChange={setChildren} />
        <button type="submit" disabled={loading} className="btn btn-primary btn-sm col-span-2 lg:col-span-1">
          {loading ? 'Searching' : 'Search'}
        </button>
      </form>
    )
  }

  // ── The full form ─────────────────────────────────────────────────────────
  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <div className="grid gap-x-3 gap-y-4 items-start grid-cols-2
                      md:grid-cols-6 xl:grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)_11rem_8.5rem_8.5rem_auto]">
        <div className="col-span-2 flex gap-2 md:col-span-3 xl:contents">
          <div className="flex-1 min-w-0">
            <AirportInput id="from-f-d" field="from" error={errorOf('from')} label="From" value={from} onChange={changed(setFrom)} placeholder="City or airport" />
          </div>
          {/* Level with the field, below its label */}
          <div className="pt-[31px]">{swapButton}</div>
        </div>
        <div className="col-span-2 md:col-span-3 xl:col-span-1 min-w-0">
          <AirportInput id="to-f-d" field="to" error={errorOf('to')} label="To" value={to} onChange={changed(setTo)} placeholder="City or airport" />
        </div>
        <div className="col-span-2 xl:col-span-1">
          <label htmlFor="travel-date" className="label">Travel date</label>
          <CustomDatePicker id="travel-date" value={date} onChange={changed(setDate)} min={today} placeholder="Choose a date" field="date"
            invalid={!!errorOf('date')} describedBy={errorOf('date') ? 'travel-date-error' : undefined} />
          {errorOf('date') && <ErrorText id="travel-date-error">{errorOf('date')}</ErrorText>}
        </div>
        <Stepper label="Adults" min={1} max={9} value={adults} onChange={setAdults} />
        <Stepper label="Children" min={0} max={9} value={children} onChange={setChildren} />
        <div className="col-span-2 xl:col-span-1 md:pt-[28px]">
          <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? 'Searching' : 'Search flights'}</button>
        </div>
      </div>

      {!forAgent && (
        <div className="mt-4 space-y-2">
          {adults + children >= GROUP_HINT_FROM && (
            <p>
              Travelling as a group or for a wedding?{' '}
              <Link to="/group-booking" className="link">Get one quote for everyone</Link>
            </p>
          )}
          {children > 0 && <p className="help">Travelling with a baby? Leave the baby out here and tell us when you enquire.</p>}
          <CouponField entry={couponEntry} />
        </div>
      )}
    </form>
  )
}
