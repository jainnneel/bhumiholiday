import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import FlightCard from '../../components/FlightCard'
import FlightSearchWidget from '../../components/FlightSearchWidget'
import SkeletonCard from '../../components/SkeletonCard'
import { agentAPI } from '../../services/api'
import { AGENT_SEARCH_KEY } from '../../store/AuthContext'
import { clockText, dayText, discountText, SERVICE_NAMES, usesText } from '../../utils/agentUtils'
import { newRequestId, rupeesText } from '../../utils/enquiry'
import { airportCity, applyFlightFilters, formatIsoDate, isInternationalSearch, normaliseFlights, travellersText } from '../../utils/flightUtils'
import BookingCard from './BookingCard'
import BookingSent from './BookingSent'
import RateRequestForm from './RateRequestForm'
import ReviewBooking from './ReviewBooking'

const h2Cls = 'text-lg font-bold text-gray-900 dark:text-white'
const linkCls = 'text-sm font-semibold text-brand-600 dark:text-brand-400 underline'

function lastSearch() {
  try { return JSON.parse(localStorage.getItem(AGENT_SEARCH_KEY)) || {} } catch { return {} }
}

const serverMessage = (err, fallback) => {
  const data = err?.response?.data
  return (!data?.timestamp && data?.error) || fallback
}

const Loading = () => <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>

/** Normal price, discount and agent price of the whole booking, or why there is no discount. */
function AgentPrice({ fare, travellers }) {
  return (
    <>
      <p className="text-xs text-gray-600 dark:text-gray-300">{fare.discount > 0 ? 'Agent price' : 'Normal price'}, {travellers}</p>
      <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 leading-tight">{rupeesText(fare.agentPrice)}</p>
      {fare.discount > 0 ? (
        <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
          Normal {rupeesText(fare.price)}, less <strong>{rupeesText(fare.discount)}</strong> ({fare.couponCode})
        </p>
      ) : (
        <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">{fare.reason}</p>
      )}
    </>
  )
}

export default function AgentHome({ agent, onRefused }) {
  const [search, setSearch] = useState(null)     // the search the results belong to
  const [result, setResult] = useState(null)     // { expiresAt, flights }
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')     // why there are no results
  const [airline, setAirline] = useState('')
  const [stops, setStops] = useState('All')
  const [coupons, setCoupons] = useState(null)   // null while loading
  const [bookings, setBookings] = useState(null)
  const [rateForm, setRateForm] = useState(null) // what the rate form starts with, null while closed
  const [sending, setSending] = useState(null)   // fare reference or 'rate' while a request is saved
  const [review, setReview] = useState(null)     // { flight, fare } on its way to a request
  const [sent, setSent] = useState(null)         // the saved request
  const [initial] = useState(lastSearch)
  const requestIds = useRef({})                  // the same for a retry, so one request is saved once
  const resultsRef = useRef(null)

  const loadLists = useCallback(() => {
    agentAPI.coupons().then(({ data }) => setCoupons(data)).catch(onRefused)
    agentAPI.enquiries({ size: 5 }).then(({ data }) => setBookings(data.items)).catch(onRefused)
  // onRefused only sets state in AgentArea; it is a new function on each render there
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { loadLists() }, [loadLists])

  const runSearch = async ({ from, to, date, adults, children }) => {
    const wanted = { from, to, date, adults, children }
    localStorage.setItem(AGENT_SEARCH_KEY, JSON.stringify(wanted))
    setSearch(wanted); setResult(null); setMessage(''); setAirline(''); setStops('All')
    if (isInternationalSearch(wanted)) {
      setMessage('Live fares are for flights within India. Send us this trip and we look up the fare.')
      setRateForm({
        service: 'FLIGHT',
        trip: `${airportCity(from)} to ${airportCity(to)}`,
        details: formatIsoDate(date),
        travellers: String(adults + children),
      })
      return
    }
    setRateForm(null)
    setLoading(true)
    try {
      const { data } = await agentAPI.search(wanted)
      const flights = normaliseFlights(data.fares.map(({ flight }) => flight), from, to, adults, children)
        .map((flight, i) => ({ flight, fare: data.fares[i] }))
        .sort((a, b) => a.fare.agentPrice - b.fare.agentPrice)
      setResult({ expiresAt: data.expiresAt, flights })
      if (!flights.length) setMessage('No flights for this route and date.')
    } catch (err) {
      if (!onRefused(err)) setMessage(serverMessage(err, 'We could not load flights right now. Please try again in a moment.'))
    }
    setLoading(false)
  }

  useEffect(() => {
    if (result?.flights.length) resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [result])

  const book = async (key, request) => {
    if (sending) return
    setSending(key)
    requestIds.current[key] ??= newRequestId()
    try {
      const { data } = await agentAPI.book({ ...request, requestId: requestIds.current[key] })
      delete requestIds.current[key]
      setReview(null)
      setSent(data)
      setRateForm(null)
      loadLists()
    } catch (err) {
      if (err?.response?.data?.code === 'SEARCH_AGAIN') {
        setReview(null)
        toast.error('The fare or its discount changed. Here are the prices now.')
        runSearch(search)
      } else if (!onRefused(err)) {
        toast.error(serverMessage(err, 'Not sent. Please try again.'))
      }
    }
    setSending(null)
  }

  const shown = useMemo(() => {
    if (!result) return []
    const keep = new Set(applyFlightFilters(result.flights.map(({ flight }) => flight), { airline, search: '', stops }))
    return result.flights.filter(({ flight }) => keep.has(flight))
  }, [result, airline, stops])

  const travellers = search ? travellersText(search.adults, search.children) : ''
  const showLists = !loading && !result?.flights.length
  // One that still works, before one that is used up.
  const coupon = coupons?.find(({ usesLeft }) => usesLeft !== 0) ?? coupons?.[0]

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Search flights</h1>
      <section aria-label="Flight search" className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 sm:p-5">
        <FlightSearchWidget forAgent onSearch={runSearch} loading={loading} initial={initial} />
      </section>

      {message && <p role="status" className="text-sm font-semibold text-gray-800 dark:text-gray-100">{message}</p>}
      {loading && <div className="space-y-3">{[1, 2, 3].map((i) => <SkeletonCard key={i} />)}</div>}

      {result?.flights.length > 0 && (
        <section ref={resultsRef} className="scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
            <div>
              <h2 className={h2Cls}>{shown.length} {shown.length === 1 ? 'flight' : 'flights'}</h2>
              <p className="text-xs text-gray-600 dark:text-gray-300">
                {airportCity(search.from)} to {airportCity(search.to)}, {formatIsoDate(search.date)}. Prices hold until {clockText(result.expiresAt)}.
              </p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <input value={airline} onChange={(e) => setAirline(e.target.value)} placeholder="Airline" aria-label="Airline"
                className="input-premium !py-2 min-w-0 sm:!w-36" />
              <select value={stops} onChange={(e) => setStops(e.target.value)} aria-label="Stops" className="input-premium !py-2 !w-auto">
                <option value="All">All stops</option>
                <option value="0">Non-stop</option>
                <option value="1">1 stop</option>
                <option value="2">2 stops</option>
              </select>
              <button onClick={() => setResult(null)} className="btn-ghost !px-2 text-sm whitespace-nowrap">Close</button>
            </div>
          </div>
          {shown.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">No flights match these filters.</p>}
          <div className="space-y-3">
            {shown.map(({ flight, fare }) => (
              <FlightCard key={fare.ref} flight={flight} price={<AgentPrice fare={fare} travellers={travellers} />}>
                <button onClick={() => setReview({ flight, fare })} className="btn-primary !px-4 !py-2.5 text-sm">Book this flight</button>
              </FlightCard>
            ))}
          </div>
        </section>
      )}

      {showLists && (
        <>
          <section>
            <div className="flex items-baseline justify-between mb-2">
              <h2 className={h2Cls}>{coupon?.usesLeft === 0 ? 'Your coupon' : 'Active coupon'}</h2>
              {coupons?.length > 1 && <Link to="/agent/coupons" className={linkCls}>All {coupons.length}</Link>}
            </div>
            {!coupons ? <Loading /> : coupon ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 flex flex-wrap items-center justify-between gap-2">
                <p>
                  <span className="font-bold text-gray-900 dark:text-white">{discountText(coupon)}</span>{' '}
                  <span className="text-sm text-gray-600 dark:text-gray-300">{SERVICE_NAMES[coupon.service].toLowerCase()}, {coupon.code}</span>
                </p>
                {coupon.usesLeft === 0 ? (
                  <p className="text-sm text-gray-600 dark:text-gray-300"><strong className="text-gray-900 dark:text-white">Used up.</strong> You see normal prices now.</p>
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {[`Until ${dayText(coupon.endDate)}`, usesText(coupon.usesLeft), 'Applied by itself'].filter(Boolean).join('. ')}.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-300">You have no active coupon. You see normal prices until we add one.</p>
            )}
          </section>

          <section>
            <div className="flex items-baseline justify-between mb-2">
              <h2 className={h2Cls}>Last enquiries</h2>
              {bookings?.length > 0 && <Link to="/agent/enquiries" className={linkCls}>All enquiries</Link>}
            </div>
            {!bookings ? <Loading /> : bookings.length
              ? <ul className="space-y-2">{bookings.map((b) => <BookingCard key={b.id} booking={b} agencyName={agent.agencyName} onChanged={loadLists} onRefused={onRefused} />)}</ul>
              : <p className="text-sm text-gray-600 dark:text-gray-300">Nothing yet. Requests you send appear here with their status.</p>}
          </section>
        </>
      )}

      {rateForm
        ? <RateRequestForm key={rateForm.trip || 'empty'} initial={rateForm} saving={sending === 'rate'} onSend={(form) => book('rate', form)} onClose={() => setRateForm(null)} />
        : <button onClick={() => setRateForm({})} className={linkCls}>Need a hotel or package rate?</button>}

      {review && (
        <ReviewBooking {...review} search={search} sending={!!sending} onClose={() => setReview(null)}
          onSend={(passengerNames) => book(review.fare.ref, { fareRef: review.fare.ref, passengerNames })} />
      )}
      {sent && <BookingSent booking={sent} agencyName={agent.agencyName} onClose={() => setSent(null)} />}
    </div>
  )
}
