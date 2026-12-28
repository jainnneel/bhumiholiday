/**
 * FlightSearchWidget – mobile-first shared search form
 *   • LandingPage hero  (navigates=true → /search with URL params)
 *   • FlightSearch page (onSearch prop  → inline search)
 *
 * Mobile layout:
 *   FROM  (full-width)
 *    ⇌   (centered swap button)
 *   TO    (full-width)
 *   DATE  (full-width)
 *   [ADULTS −n+]  [CHILDREN −n+]   (2 equal cols)
 *   coupon row
 *   [Search Flights] (full-width)
 */

import { useState, useRef, useCallback, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { flightAPI } from '../services/api'
import { FLIGHT_ROUTES, ORIGIN } from '../utils/flightRoutes'
import { airportCity, correctAirport, localIsoDate, isoDateInDays, isValidIsoDate, validateSearch, searchPath } from '../utils/flightUtils'
import useHydrated from '../utils/useHydrated'
import useCouponEntry from '../utils/useCouponEntry'
import CouponField from './CouponField'
import CustomDatePicker from './CustomDatePicker'

// ─────────────────────────────────────────────────────────────────────────────
// Airport autocomplete
// ─────────────────────────────────────────────────────────────────────────────
/** Text field with suggestions. Works with the mouse, touch, and the arrow keys and Enter. */
function AirportInput({ label, icon, value, onChange, placeholder, id, compact = false }) {
  const [query,   setQuery]   = useState(value || '')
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
    setQuery(value || '')
  }, [value])
  useEffect(() => () => clearTimeout(debRef.current), [])
  useEffect(() => { listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [active])

  const close = () => { clearTimeout(debRef.current); latest.current += 1; setOpen(false); setResults([]); setBusy(false) }

  const doSearch = useCallback((q) => {
    const run = ++latest.current
    if (!q || q.length < 2) { setResults([]); setOpen(false); return }
    setBusy(true)
    flightAPI.searchAirport(q)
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
      })
      .catch(() => { if (run === latest.current) setResults([]) })
      .finally(() => { if (run === latest.current) setBusy(false) })
  }, [])

  const handleInput = (e) => {
    const v = e.target.value
    setQuery(v)
    if (value) { typing.current = true; onChange('') }
    clearTimeout(debRef.current)
    debRef.current = setTimeout(() => doSearch(v.trim()), 280)
  }

  const handleSelect = (item) => { setQuery(item.label); onChange(item.label); close() }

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
  const handleBlur = () => { close(); if (!query) setQuery(value || '') }

  return (
    <div className="relative w-full">
      {!compact && label && (
        <label htmlFor={id} className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}
      <div className="relative group">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-400 group-focus-within:text-brand-600 transition-colors pointer-events-none z-10">
          <i className={`fas ${icon} text-sm`} />
        </span>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-label={compact ? label : undefined}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? `${id}-list` : undefined}
          aria-activedescendant={open ? `${id}-option-${active}` : undefined}
          value={query}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={() => setQuery('')}
          onBlur={handleBlur}
          placeholder={value ? airportCity(value) : placeholder}
          autoComplete="off"
          className="w-full pl-10 pr-10 py-3.5 rounded-xl border border-gray-200 dark:border-gray-600
                     bg-gray-50 dark:bg-gray-700/60 text-sm font-medium
                     text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400
                     focus:outline-none focus:border-brand-400 dark:focus:border-brand-500
                     focus:bg-white dark:focus:bg-gray-700
                     focus:ring-4 focus:ring-brand-500/10
                     hover:border-gray-300 dark:hover:border-gray-500
                     transition-all duration-200 truncate"
        />
        {busy && (
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2">
            <i className="fas fa-circle-notch fa-spin text-gray-300 text-xs" />
          </span>
        )}
      </div>

      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1,  y:  0 }}
            exit={{    opacity: 0,  y: -6 }}
            transition={{ duration: 0.13 }}
            className="absolute z-[200] w-full mt-1.5 bg-white dark:bg-gray-800 rounded-2xl
                       shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden"
          >
            {/* The field keeps the focus, so a click here is not a blur that closes the list first. */}
            <ul ref={listRef} id={`${id}-list`} role="listbox" aria-label={label} tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              className="max-h-52 overflow-y-auto scrollbar-hide py-1.5">
              {results.map((item, i) => (
                <li key={i} id={`${id}-option-${i}`} role="option" aria-selected={i === active}
                  onClick={() => handleSelect(item)}
                  className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer
                             hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors
                             ${i === active ? 'bg-brand-50 dark:bg-brand-900/30' : ''}`}>
                  <div className="w-7 h-7 bg-brand-50 dark:bg-brand-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                    <i className="fas fa-map-marker-alt text-brand-500 text-xs" />
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-200 font-medium truncate">{item.label}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Adults or children in the bar above the results, where the full stepper does not fit. */
function SmallStepper({ one, many, value, onChange, min = 0, max = 9 }) {
  const cls = 'w-7 h-7 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all font-bold text-base flex items-center justify-center disabled:opacity-30'
  return (
    <div role="group" aria-label={many}
      className="flex items-center gap-1 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-1.5 h-10 flex-shrink-0">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer ${many}`} className={cls}>−</button>
      <span className="text-sm text-gray-700 dark:text-gray-200 whitespace-nowrap"><strong className="tabular-nums text-gray-900 dark:text-white">{value}</strong> {value === 1 ? one : many}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More ${many}`} className={cls}>+</button>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Passenger stepper — mobile-friendly tap targets
// ─────────────────────────────────────────────────────────────────────────────
function Stepper({ label, sublabel, value, onChange, min = 0, max = 9 }) {
  return (
    <div>
      <p className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1.5">
        {label}
      </p>
      <div role="group" aria-label={label} className="flex items-center bg-gray-50 dark:bg-gray-700/60 border border-gray-200 dark:border-gray-600
                      rounded-xl overflow-hidden hover:border-gray-300 dark:hover:border-gray-500 transition-colors">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="flex-shrink-0 w-11 h-12 flex items-center justify-center text-xl font-light
                     text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600
                     active:bg-gray-300 dark:active:bg-gray-500
                     disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          aria-label={`Decrease ${label}`}
        >−</button>
        <div className="flex-1 text-center">
          <span className="text-base font-bold text-gray-900 dark:text-white tabular-nums">{value}</span>
          <p className="text-xs text-gray-600 dark:text-gray-300 leading-none mt-0.5">{sublabel(value)}</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="flex-shrink-0 w-11 h-12 flex items-center justify-center text-xl font-light
                     text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600
                     active:bg-gray-300 dark:active:bg-gray-500
                     disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          aria-label={`Increase ${label}`}
        >+</button>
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

  const handleSwap = () => { setFrom(to); setTo(from) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const problem = validateSearch({ from: from.trim(), to: to.trim(), date })
    if (problem) {
      toast.error(problem, { id: 'search-validation' })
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

  // ── Compact sticky bar ───────────────────────────────────────────────────
  if (compact) {
    return (
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2 p-3">
        <div className="flex-1 min-w-[120px]">
          <AirportInput id="from-c" label="From" icon="fa-plane-departure" value={from} onChange={setFrom} placeholder="From" compact />
        </div>
        <button type="button" onClick={handleSwap} aria-label="Swap departure and destination"
          className="w-8 h-10 flex items-center justify-center text-brand-400 hover:text-brand-600 transition-colors flex-shrink-0">
          <i className="fas fa-exchange-alt text-sm" />
        </button>
        <div className="flex-1 min-w-[120px]">
          <AirportInput id="to-c" label="To" icon="fa-plane-arrival" value={to} onChange={setTo} placeholder="To" compact />
        </div>
        <div className="min-w-[130px]">
          <CustomDatePicker
            value={date}
            onChange={setDate}
            min={today}
            placeholder="Date"
            compact
          />
        </div>
        <SmallStepper one="adult" many="adults" min={1} value={adults} onChange={setAdults} />
        <SmallStepper one="child" many="children" value={children} onChange={setChildren} />
        <button type="submit" disabled={loading}
          className="btn-primary px-5 py-2.5 text-sm whitespace-nowrap flex-shrink-0">
          {loading ? <i className="fas fa-circle-notch fa-spin" /> : <><i className="fas fa-search mr-1" />Search</>}
        </button>
      </form>
    )
  }

  // ── Full layout (mobile-first) ────────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit} className="space-y-3">

      {/* ── FROM / SWAP / TO
            Mobile:  full-width stack with centered swap button
            Desktop: single horizontal row
      ── */}
      <div>
        {/* Desktop row */}
        <div className="hidden md:grid md:grid-cols-[1fr_40px_1fr] md:items-end md:gap-2">
          <AirportInput id="from-f-d" label="From" icon="fa-plane-departure" value={from} onChange={setFrom} placeholder="City or airport" />
          <div className="flex items-center justify-center mb-0.5">
            <button type="button" onClick={handleSwap} aria-label="Swap departure and destination"
              className="w-10 h-10 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600
                         rounded-full shadow-sm flex items-center justify-center text-brand-500
                         hover:bg-brand-50 dark:hover:bg-brand-900/20 hover:border-brand-300
                         hover:rotate-180 hover:shadow-md transition-all duration-300">
              <i className="fas fa-exchange-alt text-sm" />
            </button>
          </div>
          <AirportInput id="to-f-d" label="To" icon="fa-plane-arrival" value={to} onChange={setTo} placeholder="City or airport" />
        </div>

        {/* Mobile stack */}
        <div className="md:hidden space-y-2">
          <AirportInput id="from-f-m" label="From" icon="fa-plane-departure" value={from} onChange={setFrom} placeholder="Departure city or airport" />
          {/* Centered swap divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-gray-100 dark:bg-gray-700" />
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap departure and destination"
              className="w-9 h-9 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600
                         rounded-full shadow-sm flex items-center justify-center text-brand-500
                         hover:bg-brand-50 hover:border-brand-300 hover:shadow-md
                         active:scale-95 transition-all duration-200 flex-shrink-0"
            >
              <i className="fas fa-exchange-alt text-sm" />
            </button>
            <div className="flex-1 h-px bg-gray-100 dark:bg-gray-700" />
          </div>
          <AirportInput id="to-f-m" label="To" icon="fa-plane-arrival" value={to} onChange={setTo} placeholder="Destination city or airport" />
        </div>
      </div>

      {/* ── DATE / ADULTS / CHILDREN
            Mobile:  DATE full-width, then ADULTS + CHILDREN side-by-side (2 cols)
            Desktop: 3 equal columns
      ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 items-start">
        {/* Date — spans full width on mobile */}
        <div className="col-span-2 md:col-span-1">
          <label htmlFor="travel-date" className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1.5">
            Travel date
          </label>
          <CustomDatePicker
            id="travel-date"
            value={date}
            onChange={setDate}
            min={today}
            placeholder="Select travel date"
          />
        </div>

        {/* Adults */}
        <Stepper
          label="Adults" min={1} max={9}
          value={adults} onChange={setAdults}
          sublabel={(n) => n === 1 ? '1 Adult' : `${n} Adults`}
        />

        {/* Children */}
        <Stepper
          label="Children" min={0} max={9}
          value={children} onChange={setChildren}
          sublabel={(n) => n === 0 ? 'None' : n === 1 ? '1 Child' : `${n} Children`}
        />
      </div>

      {!forAgent && adults + children >= GROUP_HINT_FROM && (
        <p className="text-sm text-gray-600 dark:text-gray-300">
          <i className="fas fa-users text-brand-500 text-xs mr-1.5" />
          Travelling as a group or for a wedding?{' '}
          <Link to="/group-booking" className="font-semibold text-brand-600 dark:text-brand-400 underline">Get one quote for everyone</Link>
        </p>
      )}

      {!forAgent && <CouponField entry={couponEntry} />}

      {/* ── Search CTA — full width on all screen sizes ── */}
      <div className="pt-1">
        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-gradient-to-r from-brand-600 to-brand-500
                     hover:from-brand-700 hover:to-brand-600
                     text-white font-bold text-base rounded-2xl
                     shadow-lg shadow-brand-500/25
                     hover:shadow-xl hover:shadow-brand-500/30
                     hover:-translate-y-0.5 active:translate-y-0 active:shadow-md
                     flex items-center justify-center gap-2.5
                     transition-all duration-200
                     disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
        >
          {loading
            ? <><i className="fas fa-circle-notch fa-spin" />Searching...</>
            : <><i className="fas fa-search text-sm" />Search flights</>}
        </button>
      </div>
    </form>
  )
}
