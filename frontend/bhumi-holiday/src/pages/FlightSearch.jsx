import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../store/AuthContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import CouponCard from '../components/CouponCard'
import CouponNotice from '../components/CouponNotice'
import FlightCard from '../components/FlightCard'
import FlightSearchWidget from '../components/FlightSearchWidget'
import InternationalEnquiry from '../components/InternationalEnquiry'
import LeadResult from '../components/LeadResult'
import SkeletonCard from '../components/SkeletonCard'
import { flightAPI, isSignInExpired } from '../services/api'
import {
  normaliseFlights, applyFlightFilters, validateSearch, isInternationalSearch, clampCount, formatIsoDate, searchPath, airportCity,
  stopsText, travellersText,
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
function EnquiryDialog({ flight, search, couponCode, user, onClose }) {
  const lead = useSaveLead()
  const dialogRef = useDialog(onClose)
  const adults   = parseInt(flight.adult) || 0
  const children = parseInt(flight.child) || 0
  const total    = adults + children

  const [passengers, setPassengers] = useState(() =>
    Array.from({ length: total }, () => ({ first: '', last: '' }))
  )
  const [email,  setEmail]  = useState(user?.email || '')
  const [mobile, setMobile] = useState(user?.phone || '')
  const [error,  setError]  = useState(null) // { field, text }: the first thing to correct

  const updatePax = (i, field, val) => {
    const u = [...passengers]; u[i] = { ...u[i], [field]: val }; setPassengers(u)
    setError(null)
  }

  const buildLabel = (idx) => (idx < adults ? `Adult ${idx + 1}` : `Child ${idx - adults + 1}`)

  const findProblem = () => {
    for (let i = 0; i < total; i++) {
      for (const [part, words] of [['first', 'first name'], ['last', 'last name']]) {
        if (!hasLetter(passengers[i][part])) return { field: `enquiry-${part}-${i}`, text: `Enter the ${words} of ${buildLabel(i).toLowerCase()}, as on the photo ID` }
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return { field: 'enquiry-email', text: 'Enter a valid email address' }
    if (!phoneDigits(mobile)) return { field: 'enquiry-mobile', text: PHONE_ERROR }
    return null
  }

  const validate = () => {
    const found = findProblem()
    setError(found)
    if (found) document.getElementById(found.field)?.focus()
    return !found
  }

  const buildMessage = () => buildWhatsAppMessage({ flight, passengers, email, mobile, coupon: couponCode })

  const send = () => lead.save({
    source: 'FLIGHT',
    from: airportCity(flight.from),
    to: airportCity(flight.to),
    travelMonth: search.date.slice(0, 7),
    travellers: total,
    checkTrains: false,
    name: ([user?.firstName, user?.lastName].filter(Boolean).join(' ') || `${passengers[0].first.trim()} ${passengers[0].last.trim()}`).slice(0, 100),
    phone: mobile.trim(),
    email: email.trim(),
    details: buildFlightDetails({ flight, coupon: couponCode, passengers }),
    consent: true,
    consentText: SEND_NOTICE,
  })

  const handleSubmit = (e) => { e.preventDefault(); if (validate()) send() }

  const handleCopy = () => {
    if (!validate()) return
    const msg = buildMessage()
    if (navigator.clipboard) {
      navigator.clipboard.writeText(msg).then(() => toast.success('Message copied to clipboard!'))
    } else {
      const el = document.createElement('textarea')
      el.value = msg
      document.body.appendChild(el); el.select(); document.execCommand('copy'); document.body.removeChild(el)
      toast.success('Message copied!')
    }
  }

  const field = (id) => ({
    id,
    'aria-invalid': error?.field === id,
    'aria-describedby': error?.field === id ? 'enquiry-problem' : undefined,
    className: `input-premium text-sm py-2 dark:bg-gray-600 dark:border-gray-500 dark:text-white ${error?.field === id ? '!border-red-400' : ''}`,
  })
  const labelCls = 'block text-xs text-gray-600 dark:text-gray-300 mb-1'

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
        className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto overscroll-contain outline-none"
      >
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 id="enquiry-title" className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <i className="fab fa-whatsapp text-[#25d366] text-xl" />Send flight enquiry
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">{flight.flightName} · {flight.fromc} → {flight.toc} · {flight.formattedDate}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close enquiry form"
              className="w-9 h-9 -mr-2 -mt-1 flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
              <i className="fas fa-times text-lg" />
            </button>
          </div>

          {lead.state.status === 'saved' || lead.state.status === 'failed' ? (
            <LeadResult
              lead={{ ...lead, reset: onClose }}
              resetLabel="Back to the flights"
              onRetry={send}
              message={(number) => `${enquiryIntro(number)}\n${buildMessage()}`}
            />
          ) : (
          <form onSubmit={handleSubmit} noValidate>
          {/* Flight summary strip */}
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 mb-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5 text-brand-600 dark:text-brand-300 font-semibold">
              <i className="fas fa-plane-departure text-xs" />{flight.fromTime}
            </span>
            <span className="text-gray-500 dark:text-gray-400">→</span>
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
              <i className="fas fa-plane-arrival text-xs" />{flight.toTime}
            </span>
            <span className="text-gray-600 dark:text-gray-300"><i className="fas fa-clock mr-1 text-xs" />{flight.duration}, {stopsText(flight.stops)}</span>
          </div>

          {/* Passengers */}
          <div className="space-y-3 mb-4">
            {passengers.map((passenger, i) => (
              <fieldset key={i} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                <legend className="float-left w-full text-xs font-semibold text-brand-700 dark:text-brand-300 uppercase tracking-wide mb-3">
                  <i className="fas fa-user mr-1" />{buildLabel(i)}
                </legend>
                <div className="grid grid-cols-2 gap-2 clear-both">
                  {[['first', 'First name'], ['last', 'Last name']].map(([part, lbl]) => (
                    <div key={part}>
                      <label htmlFor={`enquiry-${part}-${i}`} className={labelCls}>{lbl}</label>
                      <input type="text" maxLength={50} autoComplete="off" value={passenger[part]}
                        onChange={(e) => updatePax(i, part, e.target.value)} {...field(`enquiry-${part}-${i}`)} />
                    </div>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>

          {/* Contact */}
          <fieldset className="bg-sky-50 dark:bg-sky-900/20 border border-sky-100 dark:border-sky-800 rounded-xl p-4 mb-4">
            <legend className="float-left w-full text-xs font-semibold text-sky-800 dark:text-sky-300 uppercase tracking-wide mb-3">
              <i className="fas fa-address-book mr-1" />Contact details
            </legend>
            <div className="grid grid-cols-2 gap-3 clear-both">
              <div>
                <label htmlFor="enquiry-email" className={labelCls}>Email</label>
                <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null) }} maxLength={150}
                  placeholder="you@email.com" autoComplete="email" {...field('enquiry-email')} />
              </div>
              <div>
                <label htmlFor="enquiry-mobile" className={labelCls}>Mobile</label>
                {/* Placeholder used to be our own WhatsApp number, which read as pre-filled. */}
                <input type="tel" value={mobile} onChange={(e) => { setMobile(e.target.value); setError(null) }} maxLength={25}
                  placeholder="10-digit mobile number" autoComplete="tel" {...field('enquiry-mobile')} />
              </div>
            </div>
          </fieldset>

          {error && (
            <p id="enquiry-problem" role="alert" className="text-red-600 dark:text-red-400 text-sm mb-3 flex items-center gap-1.5">
              <i className="fas fa-exclamation-circle" />{error.text}
            </p>
          )}

          <div className="flex gap-2 flex-wrap" data-avoid-fab>
            <button type="button" onClick={onClose} className="btn-secondary flex-1 py-3 text-sm min-w-[80px]">Cancel</button>
            <button type="button" onClick={handleCopy} className="btn-secondary flex-shrink-0 py-3 px-4 text-sm">
              <i className="far fa-copy text-sm" />Copy
            </button>
            <button type="submit" disabled={lead.state.status === 'saving'}
              className="btn-primary flex-1 !px-4 text-sm min-w-[150px]">
              {lead.state.status === 'saving' ? <><i className="fas fa-circle-notch fa-spin" />Sending</> : 'Send enquiry'}
            </button>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-300 text-center mt-3">
            {SEND_NOTICE} <Link to="/privacy" target="_blank" className="underline">Privacy policy</Link>
          </p>
          </form>
          )}
        </div>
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
      <div className={editing ? 'hidden' : 'lg:hidden flex items-center justify-between gap-3 px-4 py-1.5'}>
        <p className="min-w-0 leading-tight">
          <span className="block text-sm font-bold text-gray-900 dark:text-white truncate">
            {airportCity(search.from)} → {airportCity(search.to)}
          </span>
          <span className="block text-xs text-gray-600 dark:text-gray-300 mt-0.5">
            {formatIsoDate(search.date)}, {travellersText(search.adults, search.children)}
          </span>
        </p>
        <button type="button" onClick={() => setEditing(true)} aria-label="Edit search" className="btn-secondary !py-1.5 !px-4 text-sm flex-shrink-0">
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
      <button onClick={() => onEnquiry(flight)} className="btn-whatsapp w-full justify-center text-sm py-2">
        <i className="fab fa-whatsapp text-base" />Enquire
      </button>
      {canMakeTicket && (
        <button onClick={() => onTicket(flight)}
          className="w-full inline-flex items-center justify-center gap-1.5 bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-400 font-semibold text-sm py-2 rounded-xl border-2 border-brand-200 dark:border-brand-700 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-all duration-200">
          <i className="fas fa-ticket-alt text-xs" />Get ticket
        </button>
      )}
      <button onClick={() => onShare(flight)}
        className="w-full inline-flex items-center justify-center gap-1.5 text-gray-600 dark:text-gray-300 font-semibold text-sm py-2 rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
        <i className="fas fa-share-alt text-xs" />Share
      </button>
    </>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function FlightSearch({ darkMode, setDarkMode }) {
  usePageMeta(PAGES.search)
  const { coupon, activeCode, applyCode, removeCode, user, logout, sessionRestored } = useAuth()
  const [searchParams]      = useSearchParams()
  const navigate = useNavigate()

  const [loading,     setLoading]     = useState(false)
  const [allFlights,  setAllFlights]  = useState([])
  const [filtered,    setFiltered]    = useState([])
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
    if (allFlights.length) headingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [allFlights])

  // The WhatsApp card sits below the form, off-screen on a phone. lastSearch: also on a repeat search.
  useEffect(() => {
    if (international) internationalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [international, lastSearch])

  // Re-filter when data or filter values change
  useEffect(() => {
    if (!allFlights.length) return
    const result = applyFlightFilters(allFlights, {
      airline:  filterAirline,
      search:   filterSearch,
      stops:    filterStops,
      minPrice: filterMin ? parseInt(filterMin) : 0,
      maxPrice: filterMax ? parseInt(filterMax) : undefined,
    })
    setFiltered(result)
  }, [allFlights, filterAirline, filterSearch, filterStops, filterMin, filterMax])

  const doSearch = useCallback(async (params) => {
    const { from, to, date, adults, children, coupon: asked } = params
    // Params can come from a shared or hand-edited URL, so check them here too,
    // not only in the search form.
    const problem = validateSearch({ from, to, date })
    if (problem) {
      toast.error(problem, { id: 'search-validation' })
      return
    }

    // The backend refuses coupons from guests, so a code in a link is left out for them.
    const cp = user ? asked : null
    const abroad = isInternationalSearch({ from, to })
    setLoading(!abroad)
    setInternational(abroad)
    setAllFlights([])
    setFiltered([])
    setSearched(true)
    setSearchError(null)
    setRejectedCoupon(null)
    setLockedCoupon(null)
    setLastSearch({ ...params, coupon: cp })
    // In the address, so that a refresh or a bookmark brings the same search back. Without the coupon:
    // the browser remembers that one, and a removed coupon must not come back from an old address.
    navigate(searchPath({ from, to, date, adults, children }), { replace: true })
    // Reset filters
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

      data.sort((a, b) => parseFloat(a.perPerson) - parseFloat(b.perPerson))
      const normalised = normaliseFlights(data, from, to, adults, children)
      setAllFlights(normalised)
      setFiltered(normalised)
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

      <main className="flex-1 flex flex-col">
      {/* ── Page header ── */}
      <div className="bg-hero pt-16 sm:pt-20 pb-8 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-2">
            <h1 className="text-2xl sm:text-3xl font-black text-white">Search domestic flights</h1>
            <p className="text-white/80 mt-1 text-xs sm:text-sm">Live fares · No account needed</p>
            {/* International enquiry pill */}
            <a
              href={waLink(WA_MSG_INTERNATIONAL)}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-3 bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-semibold px-4 py-1.5 rounded-full transition-all"
            >
              <i className="fab fa-whatsapp text-[#25d366] text-sm" />
              Looking for international flights? Enquire on WhatsApp →
            </a>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 flex-1 w-full">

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

            {/* Filters bar */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 sm:p-5 mb-4 sm:mb-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                  <i className="fas fa-sliders-h text-brand-500" />Filters
                  {activeFilterCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-xs flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  )}
                </h2>
                {activeFilterCount > 0 && (
                  <button onClick={clearFilters} className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 font-semibold">
                    Clear all
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {/* Airline */}
                <div>
                  <label htmlFor="filter-airline" className="block text-xs text-gray-600 dark:text-gray-300 mb-1.5 font-medium">Airline</label>
                  <div className="relative">
                    <i className="fas fa-filter absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 text-xs" />
                    <input id="filter-airline" type="text" value={filterAirline}
                      onChange={(e) => setFilterAirline(e.target.value)}
                      placeholder="e.g. IndiGo"
                      className="input-premium pl-8 py-2 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                  </div>
                </div>

                {/* Search */}
                <div>
                  <label htmlFor="filter-search" className="block text-xs text-gray-600 dark:text-gray-300 mb-1.5 font-medium">Search</label>
                  <div className="relative">
                    <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 text-xs" />
                    <input id="filter-search" type="text" value={filterSearch}
                      onChange={(e) => setFilterSearch(e.target.value)}
                      placeholder="Search anything"
                      className="input-premium pl-8 py-2 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                  </div>
                </div>

                {/* Stops */}
                <div>
                  <label htmlFor="filter-stops" className="block text-xs text-gray-600 dark:text-gray-300 mb-1.5 font-medium">Stops</label>
                  <select id="filter-stops" value={filterStops} onChange={(e) => setFilterStops(e.target.value)}
                    className="input-premium py-2 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                    <option value="All">All stops</option>
                    <option value="0">Non-stop</option>
                    <option value="1">1 stop</option>
                    <option value="2">2 stops</option>
                    <option value="3">3+ stops</option>
                  </select>
                </div>

                {/* Price range */}
                <div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 mb-1.5 font-medium">Price per person, ₹</p>
                  <div className="flex gap-2">
                    <input type="number" value={filterMin}
                      onChange={(e) => setFilterMin(e.target.value)}
                      placeholder="Min" aria-label="Lowest price per person"
                      className="input-premium py-2 text-sm w-1/2 dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                    <input type="number" value={filterMax}
                      onChange={(e) => setFilterMax(e.target.value)}
                      placeholder="Max" aria-label="Highest price per person"
                      className="input-premium py-2 text-sm w-1/2 dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                  </div>
                </div>
              </div>
            </div>

            {/* Results header. scroll-mt = navbar (64px) + sticky search (53px, or 75px on wide
                screens, where it is the whole form) + a 16px gap. */}
            <div ref={headingRef}
              className="flex items-center justify-between mb-4 flex-wrap gap-2
                         scroll-mt-[133px] lg:scroll-mt-[155px]">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {filtered.length} {filtered.length === 1 ? 'flight' : 'flights'} found
                </h2>
                {lastSearch?.from && (
                  <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                    {airportCity(lastSearch.from)} → {airportCity(lastSearch.to)} · {formatIsoDate(lastSearch.date)} · {travellersText(lastSearch.adults, lastSearch.children)}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {lastSearch?.coupon && (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    <i className="fas fa-tag" />Coupon: {lastSearch.coupon.toUpperCase()}
                  </span>
                )}
                <span className="text-xs text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 px-3 py-1.5 rounded-full">
                  Sorted by price
                </span>
              </div>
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
              <div className="space-y-3" data-avoid-fab>
                <AnimatePresence>
                  {filtered.map((flight) => (
                    <FlightCard
                      key={`${flight.rowId}-${flight.fromTime}`}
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
                  ))}
                </AnimatePresence>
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
            className="scroll-mt-[133px] lg:scroll-mt-[155px]">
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
