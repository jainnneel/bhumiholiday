/**
 * FlightSearchWidget: the search form of the homepage, the route pages, /search and the agent area.
 *   navigates  opens /search with the trip in the address
 *   onSearch   searches on the same page
 *
 * One row on wide screens and two on tablets. On phones one frame with a cell for each field (`cells` in index.css).
 */

import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FLIGHT_ROUTES, ORIGIN } from '../utils/flightRoutes'
import { correctAirport, localIsoDate, isoDateInDays, isValidIsoDate, validateSearch, searchPath } from '../utils/flightUtils'
import useHydrated from '../utils/useHydrated'
import useCouponEntry from '../utils/useCouponEntry'
import AirportInput from './AirportInput'
import CouponField from './CouponField'
import CustomDatePicker from './CustomDatePicker'

const ErrorText = ({ id, children }) => <p id={id} className="text-sm text-error mt-1.5">{children}</p>

const stepCls = 'w-11 self-stretch text-xl text-ink hover:bg-paper-3 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent'

/** Adults or children in the bar above the results, where the label does not fit above. */
function SmallStepper({ one, many, value, onChange, min = 0, max = 9 }) {
  return (
    <div role="group" aria-label={many} className="stepper flex items-center h-11 border border-field rounded">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer ${many}`} className={`${stepCls} lg:w-8`}>−</button>
      <span className="flex-1 text-center text-sm whitespace-nowrap"><strong className="font-semibold">{value}</strong> {value === 1 ? one : many}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More ${many}`} className={`${stepCls} lg:w-8`}>+</button>
    </div>
  )
}

/** Adults or children in the full form, with buttons a finger can hit. */
function Stepper({ label, value, onChange, min = 0, max = 9 }) {
  return (
    <div className="cell cell-half max-md:pt-2.5">
      <p className="label">{label}</p>
      <div role="group" aria-label={label} className="stepper flex items-center h-[50px] border border-field rounded">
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
  onCouponEntry,     // the visitor starts to enter a coupon code
}) {
  const navigate = useNavigate()
  const couponEntry = useCouponEntry(onCouponEntry)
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
    <button type="button" onClick={handleSwap} aria-label="Swap departure and destination" className="btn btn-secondary btn-sm !px-0 w-11 flex-shrink-0 max-md:bg-paper">
      <i className="fas fa-exchange-alt max-md:rotate-90" />
    </button>
  )

  // ── The bar above the results ────────────────────────────────────────────
  if (compact) {
    return (
      <form ref={formRef} onSubmit={handleSubmit} noValidate
        className="grid grid-cols-2 gap-2 py-3 items-start lg:grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)_10rem_8.5rem_9.5rem_auto]">
        <div className="cells col-span-2 grid grid-cols-2 md:contents">
          <div className="cell cell-place col-span-2 lg:col-span-1">
            <AirportInput id="from-c" field="from" error={errorOf('from')} label="From" value={from} onChange={changed(setFrom)} placeholder="From" compact />
            <div className="md:hidden absolute right-2.5 bottom-0 translate-y-1/2 z-10">{swapButton}</div>
          </div>
          <div className="cell cell-place col-span-2 flex gap-2 lg:contents">
            <div className="max-md:hidden order-last lg:order-none">{swapButton}</div>
            <div className="flex-1 min-w-0">
              <AirportInput id="to-c" field="to" error={errorOf('to')} label="To" value={to} onChange={changed(setTo)} placeholder="To" compact />
            </div>
          </div>
          <div className="cell col-span-2 lg:col-span-1">
            <CustomDatePicker value={date} onChange={changed(setDate)} min={today} placeholder="Date" field="date"
              invalid={!!errorOf('date')} describedBy={errorOf('date') ? 'date-c-error' : undefined} compact />
            {errorOf('date') && <ErrorText id="date-c-error">{errorOf('date')}</ErrorText>}
          </div>
          <div className="cell cell-half"><SmallStepper one="adult" many="adults" min={1} value={adults} onChange={setAdults} /></div>
          <div className="cell cell-half"><SmallStepper one="child" many="children" value={children} onChange={setChildren} /></div>
        </div>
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
        <div className="cells col-span-2 grid grid-cols-2 md:contents">
          <div className="cell cell-place max-md:pt-2.5 col-span-2 flex gap-2 md:col-span-3 xl:contents">
            <div className="flex-1 min-w-0">
              <AirportInput id="from-f-d" field="from" error={errorOf('from')} label="From" value={from} onChange={changed(setFrom)} placeholder="City or airport" />
            </div>
            {/* Level with the field, below its label. On phones it lies on the line between the two places. */}
            <div className="max-md:absolute max-md:right-2.5 max-md:bottom-0 max-md:translate-y-1/2 max-md:z-10 md:pt-[31px]">{swapButton}</div>
          </div>
          <div className="cell cell-place max-md:pt-2.5 col-span-2 md:col-span-3 xl:col-span-1 min-w-0">
            <AirportInput id="to-f-d" field="to" error={errorOf('to')} label="To" value={to} onChange={changed(setTo)} placeholder="City or airport" />
          </div>
          <div className="cell max-md:pt-2.5 col-span-2 xl:col-span-1">
            <label htmlFor="travel-date" className="label">Travel date</label>
            <CustomDatePicker id="travel-date" value={date} onChange={changed(setDate)} min={today} placeholder="Choose a date" field="date"
              invalid={!!errorOf('date')} describedBy={errorOf('date') ? 'travel-date-error' : undefined} />
            {errorOf('date') && <ErrorText id="travel-date-error">{errorOf('date')}</ErrorText>}
          </div>
          <Stepper label="Adults" min={1} max={9} value={adults} onChange={setAdults} />
          <Stepper label="Children" min={0} max={9} value={children} onChange={setChildren} />
        </div>
        <div className="col-span-2 xl:col-span-1 md:pt-[28px]">
          <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? 'Searching' : 'Search flights'}</button>
        </div>
      </div>

      {!forAgent && (
        <div className="mt-4 space-y-2 empty:hidden">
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
