import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../store/AuthContext'
import { useReplyTime } from '../store/SiteSettingsContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import CouponCard from '../components/CouponCard'
import CouponNotice from '../components/CouponNotice'
import FlightCard from '../components/FlightCard'
import FlightSearchWidget from '../components/FlightSearchWidget'
import FormField from '../components/FormField'
import InternationalEnquiry from '../components/InternationalEnquiry'
import LeadResult from '../components/LeadResult'
import SkeletonCard from '../components/SkeletonCard'
import { flightAPI, isSignInExpired } from '../services/api'
import {
  normaliseFlights, applyFlightFilters, validateSearch, isInternationalSearch, clampCount, formatIsoDate, searchPath, airportCity,
  arrivalText, travellersText, sortFlights, FLIGHT_SORTS,
} from '../utils/flightUtils'
import { shareFlight } from '../utils/shareFlight'
import { PHONE_ERROR, SEND_NOTICE, hasLetter, phoneDigits, rupeesText } from '../utils/enquiry'
import useDialog from '../utils/useDialog'
import useSaveLead from '../utils/useSaveLead'
import { buildFlightDetails, buildWhatsAppMessage, enquiryIntro } from '../utils/whatsappMessage'
import { waLink, WA_MSG_INTERNATIONAL } from '../utils/constants'
import TicketModal from '../components/TicketModal'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

// ── Enquiry dialog ───────────────────────────────────────────────────────────
/** Asks for one name and one number. The travellers' names are only needed once the fare is agreed. */
function EnquiryDialog({ flight, search, couponCode, user, onClose }) {
  const lead = useSaveLead()
  const reply = useReplyTime()
  const dialogRef = useDialog(onClose)
  const adults   = parseInt(flight.adult) || 0
  const children = parseInt(flight.child) || 0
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

  const buildMessage = () =>
    buildWhatsAppMessage({ flight, name: form.name.trim(), mobile: form.mobile.trim(), coupon: couponCode })

  const send = () => lead.save({
    source: 'FLIGHT',
    from: airportCity(flight.from),
    to: airportCity(flight.to),
    travelMonth: search.date.slice(0, 7),
    travellers: adults + children,
    checkTrains: false,
    name: form.name.trim(),
    phone: form.mobile.trim(),
    email: user?.email || null, // finds the billing details of a customer with an account
    details: buildFlightDetails({ flight, coupon: couponCode }),
    consent: true,
    consentText: SEND_NOTICE,
  })

  const handleSubmit = (e) => { e.preventDefault(); if (validate()) send() }

  const handleCopy = async () => {
    if (!validate()) return
    try {
      await navigator.clipboard.writeText(buildMessage())
      toast.success('Message copied. Paste it into any chat.')
    } catch {
      toast.error('Could not copy the message. Please try again.')
    }
  }

  const field = (key) => ({
    id: `enquiry-${key}`,
    value: form[key],
    onChange: (e) => set(key, e.target.value),
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `enquiry-${key}-error` : undefined,
    className: `input-premium ${errors[key] ? '!border-red-500' : ''}`,
  })

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="enquiry-title"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain outline-none p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <h2 id="enquiry-title" className="text-lg font-bold text-gray-900 dark:text-white pt-1.5">Send flight enquiry</h2>
          <button type="button" onClick={onClose} aria-label="Close enquiry form"
            className="w-11 h-11 -mr-2 -mt-1 flex-shrink-0 flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
            <i className="fas fa-times text-lg" />
          </button>
        </div>

        {status === 'saved' || status === 'failed' ? (
          <LeadResult
            lead={{ ...lead, reset: onClose }}
            resetLabel="Back to the flights"
            onRetry={send}
            message={(number) => `${enquiryIntro(number)}\n${buildMessage()}`}
          />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
              <p className="font-bold text-gray-900 dark:text-white">{flight.airlineInfo}</p>
              <p>{flight.formattedDate}, {flight.fromc} {flight.fromTime} to {flight.toc} {arrivalText(flight)}</p>
              <p className="mt-2">
                <span className="text-xl font-black text-emerald-700 dark:text-emerald-400">{rupeesText(flight.dicPrice)}</span>{' '}
                for {travellersText(adults, children)}
              </p>
              {adults + children > 1 && <p className="text-xs">{rupeesText(flight.dicPerPerson)} per person</p>}
            </div>

            <FormField id="enquiry-name" label="Your name" error={errors.name}>
              <input {...field('name')} autoComplete="name" maxLength={100} />
            </FormField>
            <FormField id="enquiry-mobile" label="WhatsApp number" error={errors.mobile}>
              <input {...field('mobile')} type="tel" autoComplete="tel" maxLength={25} placeholder="10-digit mobile number" />
            </FormField>

            <div data-avoid-fab>
              <button type="submit" disabled={status === 'saving'} className="btn-primary w-full py-3.5 text-base">
                {status === 'saving' ? <><i className="fas fa-circle-notch fa-spin" />Sending</> : 'Send enquiry'}
              </button>
              {reply && <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 text-center mt-2.5">We&apos;ll reply {reply.by}.</p>}
              <p className="text-sm text-gray-600 dark:text-gray-300 text-center mt-2">
                Nothing is booked yet. We ask for the travellers&apos; names after you agree to the fare.
              </p>
              <button type="button" onClick={handleCopy} className="btn-ghost w-full justify-center mt-2 text-sm">
                <i className="far fa-copy text-sm" />Copy the message instead
              </button>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-300 text-center">
              {SEND_NOTICE} <Link to="/privacy" target="_blank" className="underline">Privacy policy</Link>
            </p>
          </form>
        )}
      </motion.div>
    </div>
  )
}

/**
 * The search, kept in view while the results scroll. Phones and tablets show the trip on two short
 * lines, with the whole form behind Edit; wide screens have room for the form itself.
 */
function StickySearch({ search, onSearch, loading }) {
  const [editing, setEditing] = useState(false)

  return (
    <div className="max-w-7xl mx-auto">
      <div className={editing ? 'hidden' : 'lg:hidden flex items-center justify-between gap-3 px-4 py-1'}>
        <p className="min-w-0 leading-tight">
          <span className="block text-sm font-bold text-gray-900 dark:text-white truncate">
            {airportCity(search.from)} → {airportCity(search.to)}
          </span>
          <span className="block text-xs text-gray-600 dark:text-gray-300 mt-0.5">
            {formatIsoDate(search.date)}, {travellersText(search.adults, search.children)}
          </span>
        </p>
        <button type="button" onClick={() => setEditing(true)} aria-label="Edit search" className="btn-secondary h-11 !py-0 !px-4 text-sm flex-shrink-0">
          <i className="fas fa-pen text-xs" />Edit
        </button>
      </div>
      <div className={editing ? '' : 'hidden lg:block'}>
        <FlightSearchWidget compact loading={loading} initial={search}
          onSearch={(params) => { setEditing(false); onSearch(params) }} />
      </div>
    </div>
  )
}

const filterLabelCls = 'block text-xs text-gray-600 dark:text-gray-300 mb-1.5 font-medium'
const filterFieldCls = 'input-premium h-11 !py-0'

// ── Price and buttons of a result ─────────────────────────────────────────────
/** Fare per person, with the coupon's saving when there is one. */
function FarePrice({ flight }) {
  const savings = flight.hasPersonDiscount
    ? Math.round(parseFloat(flight.perPerson) - parseFloat(flight.dicPerPerson))
    : 0

  return (
    <>
      <p className="text-2xl sm:text-3xl font-black text-emerald-700 dark:text-emerald-400 leading-none">
        {rupeesText(flight.dicPerPerson)}
      </p>
      <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">per person</p>
      {flight.hasPersonDiscount && (
        <p className="text-xs text-gray-600 dark:text-gray-300 line-through mt-0.5">{rupeesText(flight.perPerson)}</p>
      )}
      {savings > 0 && (
        <span className="inline-block bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 text-xs font-bold px-2 py-0.5 rounded-full mt-1">
          Save {rupeesText(savings)}
        </span>
      )}
      <p className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-300 mt-1">
        Total {rupeesText(flight.dicPrice)}
      </p>
    </>
  )
}

function FlightActions({ flight, onEnquiry, onTicket, onShare, canMakeTicket }) {
  return (
    <>
      <button onClick={() => onEnquiry(flight)} className="btn-whatsapp w-full justify-center">
        <i className="fab fa-whatsapp text-base" />Enquire
      </button>
      {canMakeTicket && (
        <button onClick={() => onTicket(flight)}
          className="w-full inline-flex items-center justify-center gap-1.5 bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-400 font-semibold text-sm py-2 rounded-xl border-2 border-brand-200 dark:border-brand-700 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-all duration-200">
          <i className="fas fa-ticket-alt text-xs" />Get ticket
        </button>
      )}
      <button onClick={() => onShare(flight)}
        className="w-full inline-flex items-center justify-center gap-1.5 text-gray-600 dark:text-gray-300 font-semibold text-sm min-h-[44px] lg:min-h-[40px] rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
        <i className="fas fa-share-alt text-xs" />Share
      </button>
    </>
  )
}

/** Flights on the page at first, and added by each "Show more". */
const PAGE_SIZE = 20

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function FlightSearch({ darkMode, setDarkMode }) {
  usePageMeta(PAGES.search)
  const { coupon, activeCode, applyCode, removeCode, user, logout, sessionRestored } = useAuth()
  const [searchParams]      = useSearchParams()
  const navigate = useNavigate()

  const [loading,     setLoading]     = useState(false)
  const [allFlights,  setAllFlights]  = useState([])
  const [searched,    setSearched]    = useState(false)
  const [searchError, setSearchError] = useState(null) // message when the last search failed
  const [rejectedCoupon, setRejectedCoupon] = useState(null) // code that made the last search fail
  const [lockedCoupon,   setLockedCoupon]   = useState(null) // code left out because the sign-in ran out
  const [international,  setInternational]  = useState(false) // the last search left India: no live fares
  const [lastSearch,  setLastSearch]  = useState(null) // {from, to, date, adults, children, coupon}
  const [modalFlight,  setModalFlight]  = useState(null)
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

  const headingRef = useRef(null)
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

  // Sticky search bar on scroll
  useEffect(() => {
    const fn = () => setStickySearch(window.scrollY > 350)
    window.addEventListener('scroll', fn)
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
        toast.error('No flights found for this route and date')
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
        // The form checks typed codes first, so this is a code from a link or one since deleted.
        removeCode()
        setRejectedCoupon(cp)
        return
      }
      const msg = reason || "We couldn't load flights right now. Please try again in a moment."
      setSearchError(msg)
      toast.error(msg)
    }
  }, [applyCode, removeCode, user, logout, navigate])

  const clearFilters = () => {
    setFilterAirline(''); setFilterSearch(''); setFilterStops('All'); setFilterMin(''); setFilterMax('')
  }

  // Among all results, not just the filtered ones: the label has to be true for the whole search.
  const lowestFareId = allFlights.reduce(
    (lowest, flight) => (!lowest || Number(flight.dicPerPerson) < Number(lowest.dicPerPerson) ? flight : lowest), null,
  )?.rowId

  const activeFilterCount = [filterAirline.trim(), filterSearch.trim(), filterStops !== 'All' ? 'x' : '', filterMin, filterMax].filter(Boolean).length

  const initialParams = {
    from:     searchParams.get('from')     || '',
    to:       searchParams.get('to')       || '',
    date:     searchParams.get('date')     || '',
    adults:   clampCount(searchParams.get('adults'),   1, 9, 1),
    children: clampCount(searchParams.get('children'), 0, 9, 0),
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      {/* ── Sticky search bar (appears after scroll) ──
          z-40 keeps it under the navbar (z-50), whose account and mobile menus drop down over it,
          and above the result cards (z-10/z-20). */}
      <AnimatePresence>
        {stickySearch && lastSearch && (
          <motion.div
            initial={{ opacity: 0, y: -60 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -60 }}
            role="search"
            aria-label="Change your search"
            className="fixed top-16 left-0 right-0 z-40 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 shadow-lg"
          >
            <StickySearch search={lastSearch} onSearch={doSearch} loading={loading} />
          </motion.div>
        )}
      </AnimatePresence>

      <main id="content" className="flex-1 flex flex-col">
      {/* For screen readers: the results come below the form, which keeps the focus. Failed searches have a toast. */}
      <p role="status" className="sr-only">
        {loading ? 'Searching flights' : allFlights.length > 0 && `${filtered.length} ${filtered.length === 1 ? 'flight' : 'flights'} found. ${FLIGHT_SORTS[sort].label} first.`}
      </p>

      {/* ── Page header ── */}
      <div className="bg-hero pt-16 sm:pt-20 pb-8 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-2">
            <h1 className="text-2xl sm:text-3xl font-black text-white">Search domestic flights</h1>
            <p className="text-white/90 mt-1 text-xs sm:text-sm">Live fares · No account needed</p>
            {/* International enquiry pill */}
            <a
              href={waLink(WA_MSG_INTERNATIONAL)}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-3 bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-semibold px-4 py-3 rounded-full transition-all"
            >
              <i className="fab fa-whatsapp text-[#25d366] text-sm" />
              Looking for international flights? Enquire on WhatsApp →
            </a>
          </motion.div>
        </div>
      </div>

      {/* min-h: keeps the footer below the screen until the flights are there. It would jump down with them. */}
      <div className={`max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 flex-1 w-full
        ${loading || (!searched && searchParams.get('from')) ? 'min-h-screen' : ''}`}>

        {/* ── Main search form card ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 p-4 sm:p-6 md:p-8 -mt-6 sm:-mt-8 mb-4 sm:mb-6"
        >
          {/* Coupon widget for logged-in users */}
          {user && coupon && (
            <div className="mb-5">
              <CouponCard compact />
            </div>
          )}

          <FlightSearchWidget onSearch={doSearch} loading={loading} initial={initialParams} />
        </motion.div>

        {/* ── Skeleton loading ──
            No exit animation: it would keep these cards above the results for a moment. */}
        {loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-5 w-40 rounded-full shimmer dark:bg-gray-700" />
              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
            </div>
            {[1,2,3,4].map((i) => <SkeletonCard key={i} />)}
          </motion.div>
        )}

        {/* ── Results ── */}
        {!loading && searched && allFlights.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>

            {/* Results header, with the filters right below it, so that both are in view after a search.
                scroll-mt = navbar (64px) + sticky search (53px, or 69px on wide screens, where it is the
                whole form) + a 16px gap. */}
            <div ref={headingRef} className="scroll-mt-[133px] lg:scroll-mt-[149px] mb-4">
              <div className="flex items-end justify-between gap-x-4 gap-y-3 flex-wrap mb-3">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    {filtered.length} {filtered.length === 1 ? 'flight' : 'flights'} found
                  </h2>
                  {lastSearch?.from && (
                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                      {airportCity(lastSearch.from)} → {airportCity(lastSearch.to)} · {formatIsoDate(lastSearch.date)} · {travellersText(lastSearch.adults, lastSearch.children)}
                    </p>
                  )}
                  {lastSearch?.coupon && (
                    <p className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                      <i className="fas fa-tag" />Coupon: {lastSearch.coupon.toUpperCase()}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort flights"
                    className="input-premium h-11 !py-0 flex-1 sm:flex-none sm:!w-52">
                    {Object.entries(FLIGHT_SORTS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                  <button type="button" onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls="flight-filters"
                    className="lg:hidden btn-secondary h-11 !py-0 !px-4 text-sm flex-shrink-0">
                    <i className="fas fa-sliders-h" />Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
                  </button>
                </div>
              </div>

              <div id="flight-filters" className={`${filtersOpen ? '' : 'hidden'} lg:block bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4`}>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="filter-airline" className={filterLabelCls}>Airline</label>
                    <input id="filter-airline" type="text" value={filterAirline} onChange={(e) => setFilterAirline(e.target.value)}
                      placeholder="e.g. IndiGo" className={filterFieldCls} />
                  </div>
                  <div>
                    <label htmlFor="filter-search" className={filterLabelCls}>Flight number or time</label>
                    <input id="filter-search" type="text" value={filterSearch} onChange={(e) => setFilterSearch(e.target.value)}
                      placeholder="e.g. 6E-983" className={filterFieldCls} />
                  </div>
                  <div>
                    <label htmlFor="filter-stops" className={filterLabelCls}>Stops</label>
                    <select id="filter-stops" value={filterStops} onChange={(e) => setFilterStops(e.target.value)} className={filterFieldCls}>
                      <option value="All">All stops</option>
                      <option value="0">Non-stop</option>
                      <option value="1">1 stop</option>
                      <option value="2">2 stops</option>
                      <option value="3">3+ stops</option>
                    </select>
                  </div>
                  <div>
                    <p className={filterLabelCls}>Price per person, ₹</p>
                    <div className="flex gap-2">
                      <input type="number" inputMode="numeric" value={filterMin} onChange={(e) => setFilterMin(e.target.value)}
                        placeholder="Min" aria-label="Lowest price per person" className={filterFieldCls} />
                      <input type="number" inputMode="numeric" value={filterMax} onChange={(e) => setFilterMax(e.target.value)}
                        placeholder="Max" aria-label="Highest price per person" className={filterFieldCls} />
                    </div>
                  </div>
                </div>
                {activeFilterCount > 0 && (
                  <button type="button" onClick={clearFilters} className="min-h-[44px] -mb-2 text-sm text-red-600 dark:text-red-400 hover:text-red-700 font-semibold">
                    Clear filters
                  </button>
                )}
              </div>

              <p className="text-sm text-gray-600 dark:text-gray-300 mt-3">
                Ask us for the baggage allowance and the cancellation charges before you pay. They differ from fare to fare.
              </p>
            </div>

            {lockedCoupon && (
              <div role="status" className="flex items-center justify-between gap-3 flex-wrap mb-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3">
                <p className="text-sm text-amber-900 dark:text-amber-200">
                  <strong>Sign in to use coupon <span className="font-mono break-all">{lockedCoupon.toUpperCase()}</span>.</strong>{' '}
                  These fares are without it.
                </p>
                <Link to="/login" state={{ returnTo: searchPath({ ...lastSearch, coupon: lockedCoupon }) }}
                  className="btn-primary !py-2 !px-4 text-sm">
                  Sign in
                </Link>
              </div>
            )}

            {/* Flight cards */}
            {filtered.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-plane text-gray-500 dark:text-gray-400 text-2xl" />
                </div>
                <p className="text-gray-600 dark:text-gray-300 font-semibold mb-1">No flights match your filters</p>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Try adjusting your filter criteria.</p>
                <button onClick={clearFilters} className="btn-primary px-6 py-2.5 text-sm">
                  <i className="fas fa-times mr-1.5" />Clear filters
                </button>
              </div>
            ) : (
              /* The round WhatsApp button would lie on top of the buttons of these cards. */
              <div data-avoid-fab>
                <ul ref={listRef} className="space-y-3">
                  {filtered.slice(0, limit).map((flight) => (
                    <li key={flight.rowId} tabIndex={-1} className="rounded-2xl">
                      <FlightCard
                        flight={flight}
                        isLowestFare={flight.rowId === lowestFareId}
                        price={<FarePrice flight={flight} />}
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
                  <div className="text-center mt-5">
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">Showing {limit} of {filtered.length} flights</p>
                    <button type="button" onClick={showMore} className="btn-secondary w-full sm:w-auto">
                      Show {Math.min(PAGE_SIZE, filtered.length - limit)} more
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Disclaimer */}
            <div className="mt-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-900 dark:text-amber-200">
              <i className="fas fa-info-circle mr-2" />
              <strong>Note:</strong> Airline fares are dynamic. Prices are valid as of search time and may change at issuance. Separate PNRs per person at quoted fare; contact us for a single PNR.
            </div>
          </motion.div>
        )}

        {/* The search was refused because of its coupon */}
        {!loading && rejectedCoupon && (
          <div className="max-w-lg mx-auto space-y-4">
            <CouponNotice code={rejectedCoupon}>
              We couldn&apos;t search with this code. You can see the flights without it, or enter another code above.
            </CouponNotice>
            <button type="button" onClick={() => doSearch({ ...lastSearch, coupon: null })}
              className="btn-primary w-full py-3 text-sm">
              <i className="fas fa-search mr-2" />Show flights without the coupon
            </button>
          </div>
        )}

        {/* An airport outside India */}
        {international && (
          <div ref={internationalRef}
            className="scroll-mt-[133px] lg:scroll-mt-[149px]">
            <InternationalEnquiry search={lastSearch} />
          </div>
        )}

        {/* Empty state after search */}
        {!loading && searched && !international && !rejectedCoupon && allFlights.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
            <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-plane-slash text-gray-500 dark:text-gray-400 text-3xl" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              {searchError ? 'The search did not work' : 'No flights found'}
            </h2>
            <p className="text-gray-500 dark:text-gray-400 max-w-xs mx-auto text-sm">
              {searchError || 'No flights available for this route and date. Try a different date or route.'}
            </p>
          </motion.div>
        )}
      </div>

      {/* Enquiry dialog */}
      <AnimatePresence>
        {modalFlight && (
          <EnquiryDialog
            flight={modalFlight}
            search={lastSearch}
            couponCode={lastSearch?.coupon || ''}
            user={user}
            onClose={() => setModalFlight(null)}
          />
        )}
      </AnimatePresence>

      {/* Ticket dialog */}
      <AnimatePresence>
        {ticketFlight && user?.admin && (
          <TicketModal
            flight={ticketFlight}
            lastSearch={lastSearch}
            userEmail={user?.email || ''}
            userName={user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : ''}
            onClose={() => setTicketFlight(null)}
          />
        )}
      </AnimatePresence>

      </main>
      <Footer />
    </div>
  )
}
