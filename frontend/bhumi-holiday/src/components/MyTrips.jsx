import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../store/AuthContext'
import { ticketAPI, isSignInExpired } from '../services/api'
import { waLink } from '../utils/constants'
import {
  splitTrips, countdown, formatDay, formatMoment, checkIn, ticketAirline, checkInReminderIcs,
} from '../utils/tripUtils'

const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700'

function saveFile(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

/** What the traveller can do about check-in right now. */
function CheckInReminder({ trip, now }) {
  const { state, opensAt, closesAt } = checkIn(trip.departure, now)
  const airline = ticketAirline(trip)

  if (state === 'later') {
    const saveReminder = () =>
      saveFile(new Blob([checkInReminderIcs(trip, now)], { type: 'text/calendar' }), `check-in-${trip.pnr}.ics`)
    return (
      <div className="rounded-xl bg-brand-50 dark:bg-brand-900/20 p-4">
        <p className="text-sm font-bold text-gray-900 dark:text-white">Web check-in opens {formatMoment(opensAt)}</p>
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5 mb-3">
          Save a reminder and your phone will alert you when it opens.
        </p>
        <button onClick={saveReminder} className="btn-secondary !py-2 !px-4 text-sm">
          <i className="fas fa-bell text-xs" />Add reminder to calendar
        </button>
      </div>
    )
  }

  if (state === 'open') {
    return (
      <div className="rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-4">
        <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Time to check in</p>
        <p className="text-sm text-gray-700 dark:text-gray-200 mt-0.5">
          Most airlines close web check-in an hour before departure, at {formatMoment(closesAt)}. Have your PNR ready.
        </p>
        {airline ? (
          <a href={airline.url} target="_blank" rel="noopener noreferrer" className="btn-primary !py-2 !px-4 text-sm mt-3">
            Check in with {airline.name}<i className="fas fa-external-link-alt text-xs" />
          </a>
        ) : (
          <p className="text-sm text-gray-700 dark:text-gray-200 mt-1">Check in on the airline&apos;s own website.</p>
        )}
      </div>
    )
  }

  return (
    <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4">
      <p className="text-sm font-bold text-amber-800 dark:text-amber-300">Web check-in has probably closed</p>
      <p className="text-sm text-gray-700 dark:text-gray-200 mt-0.5">Go to the airline&apos;s counter at the airport now.</p>
    </div>
  )
}

function DownloadButton({ ticket, onDownload, downloading, className }) {
  const busy = downloading === ticket.id
  return (
    <button onClick={() => onDownload(ticket)} disabled={busy} className={className}>
      <i className={`fas ${busy ? 'fa-circle-notch fa-spin' : 'fa-download'}`} />
      {busy ? 'Downloading…' : 'Download'}<span className="sr-only"> ticket {ticket.pnr}</span>
    </button>
  )
}

function NextTrip({ trip, now, onDownload, downloading }) {
  const helpMessage = `Hi Bhumi Holidays, I need help with my trip: ${trip.route}, ${formatDay(trip.departure)}, PNR ${trip.pnr}.`

  return (
    <article className={`${cardCls} overflow-hidden`}>
      <div className="bg-gradient-to-r from-brand-700 to-brand-500 text-white px-5 sm:px-6 py-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-white/85">Your next trip</p>
          <h3 className="text-2xl font-black truncate">{trip.toCity || trip.route}</h3>
        </div>
        <span className="flex-shrink-0 bg-white/20 rounded-full px-3 py-1 text-sm font-bold">{countdown(trip.departure, now)}</span>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          {[
            ['Date',    formatDay(trip.departure)],
            ['Time',    trip.arrivalTime ? `${trip.departureTime} – ${trip.arrivalTime}` : trip.departureTime],
            ['Flight',  trip.flightLabel || trip.flightName],
            ['PNR',     trip.pnr],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{label}</dt>
              <dd className="font-bold text-gray-900 dark:text-white break-words">{value}</dd>
            </div>
          ))}
        </dl>

        <CheckInReminder trip={trip} now={now} />

        <div className="flex flex-wrap gap-3">
          <DownloadButton ticket={trip} onDownload={onDownload} downloading={downloading} className="btn-primary !py-2.5 text-sm" />
          <a href={waLink(helpMessage)} target="_blank" rel="noopener noreferrer" className="btn-secondary !py-2.5 text-sm">
            <i className="fab fa-whatsapp text-base" />Get help with this trip
          </a>
        </div>
      </div>
    </article>
  )
}

function TripList({ title, trips, onDownload, downloading }) {
  if (trips.length === 0) return null
  return (
    <section>
      <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">{title}</h3>
      <ul className={`${cardCls} px-5 divide-y divide-gray-100 dark:divide-gray-700`}>
        {trips.map((trip) => (
          <li key={trip.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                {trip.toCity ? `${trip.fromCity || ''} to ${trip.toCity}` : trip.route || 'Flight ticket'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {trip.departure ? `${formatDay(trip.departure)}, ${trip.departureTime}` : 'Travel date is on the ticket'}
                {' · '}{trip.flightName}{' · '}PNR {trip.pnr}
              </p>
            </div>
            <DownloadButton ticket={trip} onDownload={onDownload} downloading={downloading}
              className="flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-brand-300 dark:border-brand-600 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors disabled:opacity-50" />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Message({ children, action }) {
  return (
    <div className={`${cardCls} p-6 text-center`}>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{children}</p>
      {action}
    </div>
  )
}

/** The signed-in customer's next trip, check-in reminder and every ticket. */
export default function MyTrips() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [tickets,     setTickets]     = useState([])
  const [status,      setStatus]      = useState('loading') // loading | ready | failed | signed-out
  const [downloading, setDownloading] = useState(null)      // ticket id
  const [now,         setNow]         = useState(() => new Date())

  const load = useCallback(() => {
    if (!user?.email) return
    setStatus('loading')
    ticketAPI.getUserTickets(user.email)
      .then((res) => { setTickets(Array.isArray(res.data) ? res.data : []); setStatus('ready') })
      .catch((err) => setStatus(isSignInExpired(err) ? 'signed-out' : 'failed'))
  }, [user?.email])

  useEffect(load, [load])

  // Keeps the countdown and the check-in state right on a page left open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  const handleDownload = async ({ id, pnr }) => {
    setDownloading(id)
    try {
      const res = await ticketAPI.downloadById(id)
      saveFile(new Blob([res.data], { type: 'application/pdf' }), `E-Ticket_${pnr}.pdf`)
      toast.success('Ticket downloaded!')
    } catch (err) {
      if (isSignInExpired(err)) setStatus('signed-out')
      else toast.error('Failed to download ticket.')
    } finally {
      setDownloading(null)
    }
  }

  const signInAgain = () => { logout(); navigate('/login') }

  const { upcoming, past, undated } = splitTrips(tickets, now)
  const [next, ...later] = upcoming
  const listProps = { onDownload: handleDownload, downloading }

  return (
    <section aria-labelledby="my-trips-title">
      <h2 id="my-trips-title" className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
        <i className="fas fa-suitcase-rolling text-brand-500" />My Trips
      </h2>

      {status === 'loading' && (
        <div className={`${cardCls} p-6 space-y-3`} aria-label="Loading your trips">
          <div className="h-5 w-48 rounded shimmer dark:bg-gray-700" />
          <div className="h-4 w-64 max-w-full rounded shimmer dark:bg-gray-700" />
          <div className="h-4 w-40 rounded shimmer dark:bg-gray-700" />
        </div>
      )}

      {status === 'signed-out' && (
        <Message action={<button onClick={signInAgain} className="btn-primary text-sm">Sign in again</button>}>
          Your sign-in has expired. Sign in again to see your trips and tickets.
        </Message>
      )}

      {status === 'failed' && (
        <Message action={<button onClick={load} className="btn-secondary text-sm">Try again</button>}>
          We couldn&apos;t load your trips.
        </Message>
      )}

      {status === 'ready' && tickets.length === 0 && (
        <Message action={<Link to="/search" className="btn-primary text-sm"><i className="fas fa-search" />Search flights</Link>}>
          No trips yet. Tickets made for {user?.email} show up here, with a check-in reminder.
        </Message>
      )}

      {status === 'ready' && tickets.length > 0 && (
        <div className="space-y-5">
          {next
            ? <NextTrip trip={next} now={now} {...listProps} />
            : <Message action={<Link to="/search" className="btn-primary text-sm"><i className="fas fa-search" />Search flights</Link>}>No upcoming trip.</Message>}
          <TripList title="After that"    trips={later}   {...listProps} />
          <TripList title="Older tickets" trips={undated} {...listProps} />
          <TripList title="Past trips"    trips={past}    {...listProps} />
        </div>
      )}
    </section>
  )
}
