import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import Notice from '../../components/Notice'
import FlightCard from '../../components/FlightCard'
import FlightLoading from '../../components/FlightLoading'
import FlightSearchWidget from '../../components/FlightSearchWidget'
import { agentAPI } from '../../services/api'
import { AGENT_SEARCH_KEY } from '../../store/AuthContext'
import { clockText, dayText, discountText, SERVICE_NAMES, usesText } from '../../utils/agentUtils'
import { newRequestId, rupeesText } from '../../utils/enquiry'
import { airportCity, applyFlightFilters, FLIGHT_SORTS, formatIsoDate, isInternationalSearch, normaliseFlights, sortFlights, travellersText } from '../../utils/flightUtils'
import useNow from '../../utils/useNow'
import BookingSent from './BookingSent'
import RateRequestForm from './RateRequestForm'
import RequestList from './RequestList'
import ReviewBooking from './ReviewBooking'

/** The lists and prices change while the page is open: our team answers in between. */
const REFRESH_EVERY_MS = 60_000

function lastSearch() {
  try { return JSON.parse(localStorage.getItem(AGENT_SEARCH_KEY)) || {} } catch { return {} }
}

const serverMessage = (err, fallback) => {
  const data = err?.response?.data
  return (!data?.timestamp && data?.error) || fallback
}

const Loading = () => <p className="text-ink-2">Loading</p>

/** Agent price of the whole booking. */
function AgentPrice({ fare, travellers }) {
  return (
    <>
      <p className="flight-figure leading-tight">{rupeesText(fare.agentPrice)}</p>
      <p className="text-sm text-ink-2">{fare.discount > 0 ? 'Agent price' : 'Normal price'}<span className="max-lg:hidden">, {travellers}</span></p>
    </>
  )
}

/** How the agent price comes about, or why there is no discount. On phones also for whom, because the price has no room for it. */
const agentNote = (fare, travellers) => (
  <p className="text-sm text-ink-2">
    <span className="lg:hidden">For {travellers}. </span>
    {fare.discount > 0
      ? <>Normal {rupeesText(fare.price)}, less <strong className="font-semibold text-done">{rupeesText(fare.discount)}</strong> ({fare.couponCode})</>
      : fare.reason}
  </p>
)

export default function AgentHome({ agent, onRefused }) {
  const [search, setSearch] = useState(null)     // the search the results belong to
  const [result, setResult] = useState(null)     // { expiresAt, flights }
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')     // why there are no results
  const [airline, setAirline] = useState('')
  const [stops, setStops] = useState('All')
  const [sort, setSort] = useState('price')
  const [coupons, setCoupons] = useState(null)   // null while loading
  const [bookings, setBookings] = useState(null)
  const [rateForm, setRateForm] = useState(null) // what the rate form starts with, null while closed
  const [sending, setSending] = useState(null)   // fare reference or 'rate' while a request is saved
  const [review, setReview] = useState(null)     // { flight, fare } on its way to a request
  const [sent, setSent] = useState(null)         // the saved request
  const [initial] = useState(lastSearch)
  const rateDraft = useRef({})                   // what was typed into the rate form before it was closed
  const requestIds = useRef({})                  // the same for a retry, so one request is saved once
  const resultsRef = useRef(null)

  const loadLists = useCallback(() => {
    agentAPI.coupons().then(({ data }) => setCoupons(data)).catch(onRefused)
    agentAPI.enquiries({ size: 5 }).then(({ data }) => setBookings(data.items)).catch(onRefused)
  // onRefused only sets state in AgentArea; it is a new function on each render there
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    loadLists()
    const timer = setInterval(loadLists, REFRESH_EVERY_MS)
    return () => clearInterval(timer)
  }, [loadLists])

  const now = useNow(!!result, 5000)
  const minutesLeft = result ? Math.ceil((Date.parse(result.expiresAt) - now) / 60_000) : 0
  const expired = !!result && minutesLeft <= 0

  const runSearch = async ({ from, to, date, adults, children }) => {
    const wanted = { from, to, date, adults, children }
    localStorage.setItem(AGENT_SEARCH_KEY, JSON.stringify(wanted))
    setSearch(wanted); setResult(null); setMessage(''); setAirline(''); setStops('All'); setSort('price')
    if (isInternationalSearch(wanted)) {
      setMessage('Live fares are for flights within India. Send us this trip and we look up the fare.')
      setRateForm({ service: 'FLIGHT', from, to, details: formatIsoDate(date), travellers: String(adults + children), isFromSearch: true })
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
    if (result?.flights.length) resultsRef.current?.scrollIntoView({ block: 'start' })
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
      if (key === 'rate') rateDraft.current = {}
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
    const keep = applyFlightFilters(result.flights.map(({ flight }) => flight), { airline, search: '', stops })
    const fares = new Map(result.flights.map(({ flight, fare }) => [flight, fare]))
    const kept = result.flights.filter(({ flight }) => keep.includes(flight))
    if (sort === 'price') return kept // by agent price already
    return sortFlights(keep, sort).map((flight) => ({ flight, fare: fares.get(flight) }))
  }, [result, airline, stops, sort])
  const airlines = [...new Set((result?.flights || []).map(({ flight }) => flight.flightName))].filter(Boolean).sort()

  const travellers = search ? travellersText(search.adults, search.children) : ''
  const showLists = !loading && !result?.flights.length
  // One that still works, before one that is used up.
  const coupon = coupons?.find(({ usesLeft }) => usesLeft !== 0) ?? coupons?.[0]

  return (
    <div className="space-y-10">
      <section aria-label="Flight search">
        <h1 className="sr-only">Search flights</h1>
        <FlightSearchWidget forAgent onSearch={runSearch} loading={loading} initial={initial} />
        <p className="mt-4">
          Hotel, package or a flight abroad?{' '}
          <button type="button" aria-haspopup="dialog" onClick={() => setRateForm(rateDraft.current)} className="link tap">Ask for a rate</button>
        </p>
      </section>

      {message && <Notice role="status">{message}</Notice>}
      {rateForm && (
        <RateRequestForm initial={rateForm} saving={sending === 'rate'} note={rateForm.isFromSearch && message}
          onSend={(form) => book('rate', form)} onClose={(typed) => { rateDraft.current = { ...typed, isFromSearch: false }; setRateForm(null) }} />
      )}
      {loading && (
        <div>
          <p role="status" className="sr-only">Searching flights</p>
          <FlightLoading from={search?.from} to={search?.to} cards={3} />
        </div>
      )}

      {result?.flights.length > 0 && (
        <section ref={resultsRef} className="scroll-mt-28 xl:scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-4">
            <div>
              <h2 className="head-app">{shown.length} {shown.length === 1 ? 'flight' : 'flights'}</h2>
              <p className="text-ink-2">
                {airportCity(search.from)} to {airportCity(search.to)}, {formatIsoDate(search.date)}.{' '}
                {!expired && <strong className={`font-semibold ${minutesLeft <= 5 ? 'text-wait' : 'text-ink'}`}>Prices hold {minutesLeft} more {minutesLeft === 1 ? 'minute' : 'minutes'}, until {clockText(result.expiresAt)}.</strong>}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
              <input value={airline} onChange={(e) => setAirline(e.target.value)} placeholder="Airline" aria-label="Airline" list="agent-airlines" autoComplete="off"
                className="field field-sm min-w-0 sm:w-40" />
              <datalist id="agent-airlines">{airlines.map((name) => <option key={name} value={name} />)}</datalist>
              <select value={stops} onChange={(e) => setStops(e.target.value)} aria-label="Stops" className="field field-sm sm:w-32">
                <option value="All">All stops</option>
                <option value="0">Non-stop</option>
                <option value="1">1 stop</option>
                <option value="2">2 stops</option>
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort flights" className="field field-sm sm:w-52">
                {Object.entries(FLIGHT_SORTS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <button type="button" onClick={() => setResult(null)} className="btn btn-ghost btn-sm">Close</button>
            </div>
          </div>
          {expired && (
            <Notice tone="wait" role="alert" title="These prices have expired" className="mb-5">
              <p>They held until {clockText(result.expiresAt)}. Search again to see the prices now.</p>
              <button type="button" onClick={() => runSearch(search)} className="btn btn-primary btn-sm mt-3">Search again</button>
            </Notice>
          )}
          {shown.length === 0 && <p className="text-ink-2">No flights match these filters.</p>}
          <div className="flight-list">
            {shown.map(({ flight, fare }) => (
              <FlightCard key={fare.ref} flight={flight} price={<AgentPrice fare={fare} travellers={travellers} />} note={agentNote(fare, travellers)}>
                <button type="button" disabled={expired} onClick={() => setReview({ flight, fare })} className="btn btn-primary btn-sm">Request this fare</button>
              </FlightCard>
            ))}
          </div>
        </section>
      )}

      {showLists && (
        <>
          <section>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="head-3">Last requests</h2>
              {bookings?.length > 0 && <Link to="/agent/enquiries" className="link tap">All requests</Link>}
            </div>
            <div className="mt-3">
              {!bookings ? <Loading /> : bookings.length
                ? <RequestList bookings={bookings} agencyName={agent.agencyName} onChanged={loadLists} onRefused={onRefused} />
                : <p className="text-ink-2">Nothing yet. Requests you send appear here with their status.</p>}
            </div>
          </section>

          <section>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="head-3">{coupon?.usesLeft === 0 ? 'Your coupon' : 'Active coupon'}</h2>
              {coupons?.length > 1 && <Link to="/agent/coupons" className="link tap">All {coupons.length}</Link>}
            </div>
            <div className="mt-2">
              {!coupons ? <Loading /> : coupon ? (
                <p>
                  <strong className="font-semibold">{discountText(coupon)}</strong>, {SERVICE_NAMES[coupon.service].toLowerCase()}, {coupon.code}.{' '}
                  <span className="text-ink-2">
                    {coupon.usesLeft === 0
                      ? 'Used up. You see normal prices now.'
                      : `${[`Until ${dayText(coupon.endDate)}`, usesText(coupon.usesLeft), 'Applied by itself'].filter(Boolean).join('. ')}.`}
                  </span>
                </p>
              ) : <p className="text-ink-2">You have no active coupon. You see normal prices until we add one.</p>}
            </div>
          </section>
        </>
      )}

      {review && (
        <ReviewBooking {...review} search={search} sending={!!sending} onClose={() => setReview(null)}
          onSend={(passengerNames) => book(review.fare.ref, { fareRef: review.fare.ref, passengerNames })} />
      )}
      {sent && <BookingSent booking={sent} agencyName={agent.agencyName} onClose={() => setSent(null)} />}
    </div>
  )
}
