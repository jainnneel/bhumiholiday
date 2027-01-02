import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../store/AuthContext'
import { useReplyTime } from '../store/SiteSettingsContext'
import CouponNotice from '../components/CouponNotice'
import Dialog from '../components/Dialog'
import FlightCard from '../components/FlightCard'
import FlightLoading from '../components/FlightLoading'
import FlightSearchWidget from '../components/FlightSearchWidget'
import FormField from '../components/FormField'
import InternationalEnquiry from '../components/InternationalEnquiry'
import LeadResult from '../components/LeadResult'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import SearchStart from '../components/SearchStart'
import SiteFrame from '../components/SiteFrame'
import { flightAPI, isSignInExpired } from '../services/api'
import {
  normaliseFlights, applyFlightFilters, validateSearch, isInternationalSearch, clampCount, formatIsoDate, localIsoDate, searchPath, airportCity,
  arrivalText, travellersText, sortFlights, FLIGHT_SORTS,
} from '../utils/flightUtils'
import { shareFlight } from '../utils/shareFlight'
import { PHONE_ERROR, SEND_NOTICE, hasLetter, phoneDigits, rupeesText } from '../utils/enquiry'
import useSaveLead from '../utils/useSaveLead'
import { buildFlightDetails, buildTripMessage, buildWhatsAppMessage, enquiryIntro } from '../utils/whatsappMessage'
import { waLink, WA_MSG_INTERNATIONAL } from '../utils/constants'
import TicketModal from '../components/TicketModal'
import useHydrated from '../utils/useHydrated'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

// ── Enquiry dialog ───────────────────────────────────────────────────────────
/**
 * Asks for one name and one number. The travellers' names are only needed once the fare is agreed.
 * Without a flight it asks the team to find one for the trip that was searched.
 */
function EnquiryDialog({ flight, search, couponCode, user, onClose }) {
  const lead = useSaveLead()
  const reply = useReplyTime()
  const adults   = flight ? parseInt(flight.adult) || 0 : search.adults
  const children = flight ? parseInt(flight.child) || 0 : search.children
  const from = airportCity(search.from)
  const to   = airportCity(search.to)
  const { status } = lead.state

  const [form, setForm] = useState({
    name: [user?.firstName, user?.lastName].filter(Boolean).join(' '),
    mobile: user?.phone || '',
  })
  const [errors, setErrors] = useState({})

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }

  const validate = () => {
    const found = {}
    if (!hasLetter(form.name))     found.name = 'Enter your name'
    if (!phoneDigits(form.mobile)) found.mobile = PHONE_ERROR
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) document.getElementById(`enquiry-${first}`)?.focus()
    return !first
  }

  const contact = { name: form.name.trim(), mobile: form.mobile.trim() }
  /** Without a number: the text to copy, before the enquiry is saved. */
  const buildMessage = (number) => {
    if (!flight) return buildTripMessage({ number, from, to, date: search.date, adults, children, ...contact })
    const text = buildWhatsAppMessage({ flight, ...contact, coupon: couponCode })
    return number === undefined ? text : `${enquiryIntro(number)}\n${text}`
  }

  const send = () => lead.save({
    source: 'FLIGHT',
    from,
    to,
    travelMonth: search.date.slice(0, 7),
    travellers: adults + children,
    checkTrains: false,
    name: form.name.trim(),
    phone: form.mobile.trim(),
    email: user?.email || null, // finds the billing details of a customer with an account
    details: flight
      ? buildFlightDetails({ flight, coupon: couponCode })
      : `The live search showed no flight.\nDate: ${formatIsoDate(search.date)}\nTravellers: ${travellersText(adults, children)}`,
    consent: true,
    consentText: SEND_NOTICE,
  })

  const handleSubmit = (e) => { e.preventDefault(); if (validate()) send() }

  /** Saves the enquiry too: whoever gives us a name and a number expects an answer. */
  const handleCopy = async () => {
    if (!validate()) return
    try {
      await navigator.clipboard.writeText(buildMessage())
      toast.success('Message copied. Paste it into any chat.')
    } catch {
      toast.error('Could not copy the message. Please try again.')
      return
    }
    send()
  }

  const field = (key) => ({
    id: `enquiry-${key}`,
    value: form[key],
    onChange: (e) => set(key, e.target.value),
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `enquiry-${key}-error` : undefined,
    className: 'field',
  })

  return (
    <Dialog title={flight ? 'Send flight enquiry' : 'Ask us to find a flight'} onClose={onClose} closeLabel="Close enquiry form" busy={status === 'saving'}>
      {status === 'saved' || status === 'failed' ? (
        <LeadResult
          lead={{ ...lead, reset: onClose }}
          resetLabel={flight ? 'Back to the flights' : 'Back to the search'}
          onRetry={send}
          message={buildMessage}
        />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="border-y border-line py-4">
            <p className="font-semibold">{flight ? flight.airlineInfo : `${from} to ${to}`}</p>
            {flight ? (
              <>
                <p className="text-sm">{flight.formattedDate}, {flight.fromc} {flight.fromTime} to {flight.toc} {arrivalText(flight)}</p>
                <p className="mt-2">
                  <span className="text-2xl font-semibold">{rupeesText(flight.dicPrice)}</span>{' '}
                  for {travellersText(adults, children)}
                </p>
                {adults + children > 1 && <p className="help">{rupeesText(flight.dicPerPerson)} per person. Each person gets a separate booking code (PNR).</p>}
              </>
            ) : <p className="text-sm">{formatIsoDate(search.date)}, {travellersText(adults, children)}</p>}
          </div>

          <FormField id="enquiry-name" label="Your name" error={errors.name}>
            <input {...field('name')} autoComplete="name" maxLength={100} />
          </FormField>
          <FormField id="enquiry-mobile" label="WhatsApp number" error={errors.mobile}>
            <input {...field('mobile')} type="tel" autoComplete="tel" maxLength={25} placeholder="10-digit mobile number" />
          </FormField>

          <div>
            <button type="submit" disabled={status === 'saving'} className="btn btn-primary w-full">
              {status === 'saving' ? <><i className="fas fa-circle-notch fa-spin" />Sending</> : 'Send enquiry'}
            </button>
            {reply && <p className="font-semibold mt-3">We&apos;ll reply {reply.by}.</p>}
            <p className="text-sm text-ink-2 mt-1">
              {flight ? <>Nothing is booked yet. We ask for the travellers&apos; names after you agree to the fare.</> : 'Free. No payment. No account needed.'}
            </p>
            {flight && (
              <button type="button" onClick={handleCopy} disabled={status === 'saving'} className="link tap mt-2">Send, and copy the message</button>
            )}
          </div>
          <p className="help">
            {SEND_NOTICE} <Link to="/privacy" target="_blank" className="underline">Privacy policy</Link>
          </p>
        </form>
      )}
    </Dialog>
  )
}

/**
 * The search, kept in view while the results scroll. Phones and tablets show the trip on two short
 * lines, with the whole form behind Edit; wide screens have room for the form itself.
 */
function StickySearch({ search, onSearch, loading }) {
  const [editing, setEditing] = useState(false)

  return (
    <div className="wrap">
      <div className={editing ? 'hidden' : 'lg:hidden flex items-center justify-between gap-3 py-1'}>
        <p className="min-w-0 leading-tight">
          <span className="block font-semibold truncate">{airportCity(search.from)} to {airportCity(search.to)}</span>
          <span className="block text-sm text-ink-2">{formatIsoDate(search.date)}, {travellersText(search.adults, search.children)}</span>
        </p>
        <button type="button" onClick={() => setEditing(true)} aria-label="Edit search" className="btn btn-secondary btn-sm flex-shrink-0">Edit</button>
      </div>
      <div className={editing ? '' : 'hidden lg:block'}>
        <FlightSearchWidget compact loading={loading} initial={search}
          onSearch={(params) => { setEditing(false); onSearch(params) }} />
        <button type="button" onClick={() => setEditing(false)} className="btn btn-ghost btn-sm w-full mb-2 lg:hidden">Keep this search</button>
      </div>
    </div>
  )
}

// ── Price and buttons of a result ─────────────────────────────────────────────
function FarePrice({ flight }) {
  return (
    <>
      <p className="flight-figure leading-tight">{rupeesText(flight.dicPerPerson)}</p>
      <p className="text-sm text-ink-2">per person</p>
    </>
  )
}

/** The coupon's saving when there is one, and the total when it differs from the fare. Null without either. */
function fareNote(flight) {
  const total = Number(flight.adult) + Number(flight.child) > 1
  if (!flight.hasPersonDiscount && !total) return null
  const savings = flight.hasPersonDiscount
    ? Math.round(parseFloat(flight.perPerson) - parseFloat(flight.dicPerPerson))
    : 0

  return (
    <div className="flex flex-wrap justify-between gap-x-4 lg:block text-sm">
      {flight.hasPersonDiscount && (
        <p className="text-ink-2">
          <s><span className="sr-only">Before the coupon </span>{rupeesText(flight.perPerson)}</s>
          {savings > 0 && <strong className="font-semibold text-done ml-2">Save {rupeesText(savings)}</strong>}
        </p>
      )}
      {total && <p className="max-lg:ml-auto">Total {rupeesText(flight.dicPrice)}</p>}
    </div>
  )
}

function FlightActions({ flight, onEnquiry, onTicket, onShare, canMakeTicket }) {
  return (
    <>
      <button type="button" onClick={() => onEnquiry(flight)} className="btn btn-primary btn-sm">Enquire</button>
      {canMakeTicket && <button type="button" onClick={() => onTicket(flight)} className="btn btn-secondary btn-sm">Get ticket</button>}
      <button type="button" onClick={() => onShare(flight)} className="btn btn-ghost btn-sm">Share</button>
    </>
  )
}

/** Said after this many seconds of searching. The supplier may need 20. */
const SLOW_AFTER = 8

/** What is happening while the airlines are asked, with a way out when it takes long. */
function Searching({ search, onAsk }) {
  const ref = useRef(null)
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER * 1000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <FlightLoading from={search?.from} to={search?.to} innerRef={ref}>
      {slow && <p className="fade-in mt-4">Still looking. <button type="button" onClick={onAsk} className="link tap">Ask us to find a flight</button></p>}
    </FlightLoading>
  )
}

/** "2027-01-20" moved by a number of days. */
function moveDate(date, days) {
  const [year, month, day] = date.split('-').map(Number)
  return localIsoDate(new Date(year, month - 1, day + days))
}

/** Flights on the page at first, and added by each "Show more". */
const PAGE_SIZE = 20

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function FlightSearch(theme) {
  usePageMeta(PAGES.search)
  const { activeCode, applyCode, removeCode, refreshCoupon, user, logout, sessionRestored } = useAuth()
  const [searchParams]      = useSearchParams()
  const navigate = useNavigate()

  const [loading,     setLoading]     = useState(false)
  const [allFlights,  setAllFlights]  = useState([])
  const [searched,    setSearched]    = useState(false)
  const [searchError, setSearchError] = useState(null) // message when the last search failed
  const [rejectedCoupon, setRejectedCoupon] = useState(null) // code left out because the server refused it
  const [lockedCoupon,   setLockedCoupon]   = useState(null) // code left out because the sign-in ran out
  const [international,  setInternational]  = useState(false) // the last search left India: no live fares
  const [lastSearch,  setLastSearch]  = useState(null) // {from, to, date, adults, children, coupon}
  const [modalFlight,  setModalFlight]  = useState(null)
  const [asking,       setAsking]       = useState(false) // the enquiry without a flight
  const [ticketFlight, setTicketFlight] = useState(null)
  const [stickySearch, setStickySearch] = useState(false)

  // Filters
  const [filterAirline, setFilterAirline] = useState('')
  const [filterSearch,  setFilterSearch]  = useState('')
  const [filterStops,   setFilterStops]   = useState('All')
  const [filterMin,     setFilterMin]     = useState('')
  const [filterMax,     setFilterMax]     = useState('')
  const [filtersOpen,   setFiltersOpen]   = useState(false) // phones and tablets. Wide screens always show them.
  const [sort,          setSort]          = useState('price')
  const [limit,         setLimit]         = useState(PAGE_SIZE)

  const filtered = useMemo(() => sortFlights(applyFlightFilters(allFlights, {
    airline:  filterAirline,
    search:   filterSearch,
    stops:    filterStops,
    minPrice: filterMin ? parseInt(filterMin) : 0,
    maxPrice: filterMax ? parseInt(filterMax) : undefined,
  }), sort), [allFlights, filterAirline, filterSearch, filterStops, filterMin, filterMax, sort])

  const listRef = useRef(null)
  const firstNew = useRef(null) // position of the first flight that "Show more" adds
  useEffect(() => { setLimit(PAGE_SIZE) }, [filtered])
  useEffect(() => {
    if (firstNew.current === null) return
    listRef.current?.children[firstNew.current]?.focus({ preventScroll: true })
    firstNew.current = null
  }, [limit])
  const showMore = () => { firstNew.current = limit; setLimit(limit + PAGE_SIZE) }

  const formRef = useRef(null)
  const headingRef = useRef(null)
  const hydrated = useHydrated() // the static HTML is the same for every search
  const internationalRef = useRef(null)

  // Auto-search from URL params (coming from landing page), once we know who is signed in
  useEffect(() => {
    if (!sessionRestored) return
    const from     = searchParams.get('from')
    const to       = searchParams.get('to')
    const date     = searchParams.get('date')
    const adults   = clampCount(searchParams.get('adults'),   1, 9, 1)
    const children = clampCount(searchParams.get('children'), 0, 9, 0)
    const couponParam = searchParams.get('coupon') || ''

    if (from || to || date) {
      doSearch({ from, to, date, adults, children, coupon: couponParam || activeCode || null })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionRestored])

  // The bar with the search comes when the form has gone. 134 and 165 are where the results stop below it
  // (scroll-mt-* of their heading), so that it is there when they arrive.
  useEffect(() => {
    const fn = () => setStickySearch(formRef.current?.getBoundingClientRect().bottom < (window.innerWidth < 1024 ? 134 : 165))
    window.addEventListener('scroll', fn, { passive: true })
    return () => window.removeEventListener('scroll', fn)
  }, [])

  // New results: stop at the "flights found" heading, with the cheapest flight right below it.
  // Runs after the loading placeholders have left the page; measuring earlier overshoots by
  // their height. The heading's scroll-mt-* keeps it clear of the fixed bars.
  useEffect(() => {
    if (allFlights.length) headingRef.current?.scrollIntoView({ block: 'start' })
  }, [allFlights])

  // The WhatsApp card sits below the form, off-screen on a phone. lastSearch: also on a repeat search.
  useEffect(() => {
    if (international) internationalRef.current?.scrollIntoView({ block: 'start' })
  }, [international, lastSearch])

  const doSearch = useCallback(async (params) => {
    const { from, to, date, adults, children, coupon: asked } = params
    // Params can come from a shared or hand-edited URL, so check them here too,
    // not only in the search form.
    const problem = validateSearch({ from, to, date })
    if (problem) {
      toast.error(problem.text, { id: 'search-validation' })
      return
    }

    // The backend refuses coupons from guests, so a code in a link is left out for them.
    const cp = user ? asked : null
    const abroad = isInternationalSearch({ from, to })
    setLoading(!abroad)
    setInternational(abroad)
    setAllFlights([])
    setSearched(true)
    setSearchError(null)
    setRejectedCoupon(null)
    setLockedCoupon(null)
    setLastSearch({ ...params, coupon: cp })
    // In the address, so that a refresh or a bookmark brings the same search back. Without the coupon:
    // the browser remembers that one, and a removed coupon must not come back from an old address.
    navigate(searchPath({ from, to, date, adults, children }), { replace: true })
    setSort('price'); setFiltersOpen(false)
    setFilterAirline(''); setFilterSearch(''); setFilterStops('All'); setFilterMin(''); setFilterMax('')
    if (abroad) return // the supplier has no flights outside India, so InternationalEnquiry takes over

    try {
      const res  = await flightAPI.search(from, to, date, adults, children, 0, cp || null)
      const data = Array.isArray(res.data) ? res.data : []
      if (cp) applyCode(cp) // from a link: the search has just accepted it, so show it in the form

      if (data.length === 0) {
        setLoading(false)
        return
      }

      setAllFlights(normaliseFlights(data, from, to, adults, children))
      setLoading(false)
    } catch (err) {
      if (cp && isSignInExpired(err)) {
        logout()
        doSearch({ ...params, coupon: null })
        setLockedCoupon(cp)
        return
      }
      setLoading(false)
      const status = err?.response?.status
      const data   = err?.response?.data
      // Spring's default error body ({ timestamp, status, error: "Bad Request", path })
      // has no visitor-safe text. The search validation handler returns { error: "<reason>" }.
      // 5xx, timeouts and network errors get a plain message — never axios's
      // "Request failed with status code 500".
      const isSpringDefault = !!(data && data.timestamp && data.path)
      const reason = status >= 400 && status < 500
        ? (data?.message || (isSpringDefault ? null : data?.error))
        : null
      // The API rejects an unknown coupon with a bare 400 and no message.
      const couponRejected = reason === 'Coupon code is not valid.'
        || (status === 400 && isSpringDefault && !!cp)
      if (couponRejected) {
        // The form checks typed codes first, so this is a code from a link, or one that has ended since.
        // The fares are still of use, so they come without it, and a note says so.
        removeCode()
        refreshCoupon()
        doSearch({ ...params, coupon: null })
        setRejectedCoupon(cp)
        return
      }
      const msg = reason || "We couldn't load flights right now. Please try again in a moment."
      setSearchError(msg)
    }
  }, [applyCode, removeCode, refreshCoupon, user, logout, navigate])

  const clearFilters = () => {
    setFilterAirline(''); setFilterSearch(''); setFilterStops('All'); setFilterMin(''); setFilterMax('')
  }

  // Among all results, not just the filtered ones: the label has to be true for the whole search.
  const lowestFareId = allFlights.reduce(
    (lowest, flight) => (!lowest || Number(flight.dicPerPerson) < Number(lowest.dicPerPerson) ? flight : lowest), null,
  )?.rowId

  const airlines = [...new Set(allFlights.map((flight) => flight.flightName))].filter(Boolean).sort()
  const activeFilterCount = [filterAirline.trim(), filterSearch.trim(), filterStops !== 'All' ? 'x' : '', filterMin, filterMax].filter(Boolean).length

  const initialParams = {
    from:     searchParams.get('from')     || '',
    to:       searchParams.get('to')       || '',
    date:     searchParams.get('date')     || '',
    adults:   clampCount(searchParams.get('adults'),   1, 9, 1),
    children: clampCount(searchParams.get('children'), 0, 9, 0),
  }

  const noResults = !loading && searched && !international && allFlights.length === 0
  const statusText = loading ? 'Searching flights'
    : allFlights.length ? `${filtered.length} ${filtered.length === 1 ? 'flight' : 'flights'} found. ${FLIGHT_SORTS[sort].label} first.`
      : noResults ? searchError || 'No flights found' : ''

  const couponNote = rejectedCoupon && (
    <div className="max-w-xl mb-5">
      <CouponNotice code={rejectedCoupon}>It may have ended, or belong to another customer. These fares are without it.</CouponNotice>
    </div>
  )

  return (
    <SiteFrame {...theme}>
      {/* ── The search, once the form has scrolled away ──
          z-40 keeps it under the header (z-50), whose menus open over it. */}
      {stickySearch && lastSearch && (
        <div role="search" aria-label="Change your search" className="fixed top-16 lg:top-20 inset-x-0 z-40 bg-paper border-b border-line">
          <StickySearch search={lastSearch} onSearch={doSearch} loading={loading} />
        </div>
      )}

      {/* For screen readers: the results come below the form, which keeps the focus. */}
      <p role="status" className="sr-only">{statusText}</p>

      <PageHeader
        title="Search domestic flights"
        crumb={null}
        intro={(
          <>
            Live fares. No account needed. Flying abroad?{' '}
            <a href={waLink(WA_MSG_INTERNATIONAL)} target="_blank" rel="noopener noreferrer" className="link">Ask us on WhatsApp</a>
          </>
        )}
      />

      {/* min-h: keeps the footer below the screen until the flights are there. It would jump down with them. */}
      <div className={`wrap py-8 lg:py-12 ${loading || (!searched && searchParams.get('from')) ? 'min-h-screen' : ''}`}>
        <div ref={formRef}><FlightSearchWidget onSearch={doSearch} loading={loading} initial={initialParams} onCouponEntry={() => setRejectedCoupon(null)} /></div>

        <div className="pt-6 lg:pt-8 empty:hidden">
          {loading && <Searching search={lastSearch} onAsk={() => setAsking(true)} />}

          {/* ── Results ── */}
          {!loading && searched && allFlights.length > 0 && (
            <div>
              {/* With the filters right below it, so that both are in view after a search.
                  scroll-mt = header (64 px, 80 on wide screens) + the bar with the search + a gap. */}
              <div ref={headingRef} className="scroll-mt-[134px] lg:scroll-mt-[165px]">
                <div className="flex items-end justify-between gap-x-4 gap-y-3 flex-wrap">
                  <div>
                    <h2 className="head-app">{filtered.length} {filtered.length === 1 ? 'flight' : 'flights'} found</h2>
                    {lastSearch?.from && (
                      <p className={`text-ink-2 ${lastSearch.coupon ? '' : 'max-lg:hidden'}`}> {/* the bar above says it on phones */}
                        {airportCity(lastSearch.from)} to {airportCity(lastSearch.to)}, {formatIsoDate(lastSearch.date)}, {travellersText(lastSearch.adults, lastSearch.children)}
                        {lastSearch.coupon && <>, with coupon <span className="font-semibold text-ink">{lastSearch.coupon.toUpperCase()}</span></>}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort flights" className="field field-sm flex-1 sm:w-56">
                      {Object.entries(FLIGHT_SORTS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                    <button type="button" onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls="flight-filters"
                      className="btn btn-secondary btn-sm lg:hidden">
                      Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
                    </button>
                  </div>
                </div>

                <div id="flight-filters" className={`${filtersOpen ? '' : 'hidden'} lg:block mt-4`}>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                    <div>
                      <label htmlFor="filter-airline" className="label">Airline</label>
                      <input id="filter-airline" type="text" list="airline-names" value={filterAirline} onChange={(e) => setFilterAirline(e.target.value)}
                        placeholder="e.g. IndiGo" autoComplete="off" className="field field-sm" />
                      <datalist id="airline-names">{airlines.map((name) => <option key={name} value={name} />)}</datalist>
                    </div>
                    <div>
                      <label htmlFor="filter-search" className="label">Flight number or time</label>
                      <input id="filter-search" type="text" value={filterSearch} onChange={(e) => setFilterSearch(e.target.value)}
                        placeholder="e.g. 6E-983" autoComplete="off" className="field field-sm" />
                    </div>
                    <div>
                      <label htmlFor="filter-stops" className="label">Stops</label>
                      <select id="filter-stops" value={filterStops} onChange={(e) => setFilterStops(e.target.value)} className="field field-sm">
                        <option value="All">All stops</option>
                        <option value="0">Non-stop</option>
                        <option value="1">1 stop</option>
                        <option value="2">2 stops</option>
                        <option value="3">3+ stops</option>
                      </select>
                    </div>
                    <div>
                      <p className="label">Price per person, ₹</p>
                      <div className="flex gap-2">
                        <input type="number" inputMode="numeric" value={filterMin} onChange={(e) => setFilterMin(e.target.value)}
                          placeholder="Min" aria-label="Lowest price per person" className="field field-sm min-w-0" />
                        <input type="number" inputMode="numeric" value={filterMax} onChange={(e) => setFilterMax(e.target.value)}
                          placeholder="Max" aria-label="Highest price per person" className="field field-sm min-w-0" />
                      </div>
                    </div>
                  </div>
                  {activeFilterCount > 0 && <button type="button" onClick={clearFilters} className="link tap mt-3">Clear filters</button>}
                </div>

  <p className="mt-4 mb-5 max-lg:text-sm max-lg:text-ink-2">
                  We confirm the fare before you pay.
                  {lastSearch.adults + lastSearch.children > 1 && ' Each person gets a separate booking code (PNR) at these fares.'}{' '}
                  Ask us for baggage and cancellation charges: they differ from fare to fare.
                </p>
              </div>

              {couponNote}

              {lockedCoupon && (
                <Notice tone="wait" role="status" className="mb-5 flex items-center justify-between gap-3 flex-wrap">
                  <p>
                    <strong className="font-semibold">Sign in to use coupon <span className="break-all">{lockedCoupon.toUpperCase()}</span>.</strong>{' '}
                    These fares are without it.
                  </p>
                  <Link to="/login" state={{ returnTo: searchPath({ ...lastSearch, coupon: lockedCoupon }) }} className="btn btn-primary btn-sm">Sign in</Link>
                </Notice>
              )}

              {filtered.length === 0 ? (
                <div className="border-t border-line py-14">
                  <p className="head-3">No flights match your filters</p>
                  <p className="text-ink-2 mt-2 mb-5">Change a filter, or clear them to see all {allFlights.length} flights.</p>
                  <button type="button" onClick={clearFilters} className="btn btn-primary">Clear filters</button>
                </div>
              ) : (
                <>
                  <ul ref={listRef} className="flight-list">
                    {filtered.slice(0, limit).map((flight) => (
                      <li key={flight.rowId} tabIndex={-1}>
                        <FlightCard
                          flight={flight}
                          isLowestFare={flight.rowId === lowestFareId}
                          price={<FarePrice flight={flight} />}
                          note={fareNote(flight)}
                        >
                          <FlightActions
                            flight={flight}
                            onEnquiry={setModalFlight}
                            onTicket={setTicketFlight}
                            onShare={(f) => shareFlight(f, lastSearch)}
                            canMakeTicket={!!user?.admin}
                          />
                        </FlightCard>
                      </li>
                    ))}
                  </ul>
                  {filtered.length > limit && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-6">
                      <button type="button" onClick={showMore} className="btn btn-secondary w-full sm:w-auto">
                        Show {Math.min(PAGE_SIZE, filtered.length - limit)} more
                      </button>
                      <p className="text-ink-2">Showing {limit} of {filtered.length} flights</p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* An airport outside India */}
          {international && (
            <div ref={internationalRef} className="scroll-mt-[134px] lg:scroll-mt-[165px]">
              <InternationalEnquiry search={lastSearch} />
            </div>
          )}

          {/* Nothing found, or the search failed: another try, another day, or a person */}
          {noResults && couponNote}
          {noResults && (
            <section className="border-t border-ink pt-8 max-w-2xl">
              <h2 className="head-2">{searchError ? 'The search did not work' : 'No flights found'}</h2>
              <p className="text-ink-2 mt-3">
                {searchError || 'No flights available for this route and date. Try another day, or let us look for you.'}
              </p>
              <div className="flex flex-wrap gap-3 mt-6">
                <button type="button" onClick={() => setAsking(true)} className="btn btn-primary">Ask us to find a flight</button>
                {searchError ? (
                  <button type="button" onClick={() => doSearch(lastSearch)} className="btn btn-secondary">Try again</button>
                ) : (
                  [[-1, 'day before'], [1, 'day after']].map(([days, text]) => {
                    const date = moveDate(lastSearch.date, days)
                    return date >= localIsoDate() && (
                      <button key={days} type="button" onClick={() => doSearch({ ...lastSearch, date })} className="btn btn-secondary">
                        Try {formatIsoDate(date)}<span className="sr-only">, the {text}</span>
                      </button>
                    )
                  })
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {!searched && !(hydrated && searchParams.get('from')) && <SearchStart />}

      {(modalFlight || asking) && lastSearch && (
        <EnquiryDialog
          flight={modalFlight}
          search={lastSearch}
          couponCode={lastSearch.coupon || ''}
          user={user}
          onClose={() => { setModalFlight(null); setAsking(false) }}
        />
      )}

      {ticketFlight && user?.admin && (
        <TicketModal flight={ticketFlight} onClose={() => setTicketFlight(null)} />
      )}
    </SiteFrame>
  )
}
