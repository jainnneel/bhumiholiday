import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../store/AuthContext'
import { ticketAPI, isSignInExpired } from '../services/api'
import CopyButton from './CopyButton'
import Notice from './Notice'
import { waLink } from '../utils/constants'
import { saveFile } from '../utils/saveFile'
import {
  splitTrips, countdown, formatDay, formatMoment, checkIn, ticketAirline, checkInReminderIcs, tripTitle,
} from '../utils/tripUtils'

/** What the traveller can do about check-in right now. */
function CheckInReminder({ trip, now }) {
  const { state, opensAt, closesAt } = checkIn(trip.departure, now)
  const airline = ticketAirline(trip)

  if (state === 'later') {
    const saveReminder = () =>
      saveFile(new Blob([checkInReminderIcs(trip, now)], { type: 'text/calendar' }), `check-in-${trip.pnr}.ics`)
    return (
      <Notice title={`Web check-in opens ${formatMoment(opensAt)}`}>
        <p>Save a reminder and your phone will alert you when it opens.</p>
        <button type="button" onClick={saveReminder} className="btn btn-secondary btn-sm mt-3">Add reminder to calendar</button>
      </Notice>
    )
  }

  if (state === 'open') {
    return (
      <Notice tone="done" title="Time to check in">
        <p>Most airlines close web check-in an hour before departure, at {formatMoment(closesAt)}. Have your PNR ready.</p>
        {airline
          ? <a href={airline.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm mt-3">Check in with {airline.name}</a>
          : <p className="mt-1">Check in on the airline&apos;s own website.</p>}
      </Notice>
    )
  }

  if (state === 'left') {
    return (
      <Notice tone="wait" title={`Planned departure was ${formatMoment(trip.departure)}`}>
        <p>Is the flight late? The screens at the airport have the new time.</p>
      </Notice>
    )
  }

  return (
    <Notice tone="wait" title="Web check-in has probably closed">
      <p>Go to the airline&apos;s counter at the airport now.</p>
    </Notice>
  )
}

function DownloadButton({ ticket, onDownload, downloading, className }) {
  return (
    <button type="button" onClick={() => onDownload(ticket)} disabled={downloading === ticket.id} className={className}>
      {downloading === ticket.id ? 'Downloading' : 'Download ticket'}<span className="sr-only"> {ticket.pnr}</span>
    </button>
  )
}

function NextTrip({ trip, now, onDownload, downloading }) {
  const helpMessage = `Hi Bhumi Holidays, I need help with my trip: ${trip.route}, ${formatDay(trip.departure)}, PNR ${trip.pnr}.`

  return (
    <article>
      <div className="on-dark rounded p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 className="head-2">{tripTitle(trip)}</h2>
          <span className="marked font-semibold whitespace-nowrap mt-1">{countdown(trip.departure, now)}</span>
        </div>
        <p className="text-lg mt-3">
          {formatDay(trip.departure)}, {trip.arrivalTime ? `${trip.departureTime} to ${trip.arrivalTime}` : trip.departureTime}
          <span className="block text-umber-on-2">{trip.flightLabel || trip.flightName}</span>
        </p>

        {/* What the airline asks for, at the counter and on its website */}
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mt-6">
          <p>
            <span className="block text-sm text-umber-on-2">Booking code (PNR)</span>
            <strong className="block text-5xl font-semibold leading-none mt-1 select-all break-all">{trip.pnr}</strong>
          </p>
          <CopyButton value={trip.pnr} label="Copy booking code" className="btn btn-sm border-umber-on text-umber-on hover:bg-umber-on hover:text-umber" />
        </div>
      </div>

      <div className="flex flex-wrap gap-3 my-5">
        <DownloadButton ticket={trip} onDownload={onDownload} downloading={downloading} className="btn btn-primary" />
        <a href={waLink(helpMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
          <i className="fab fa-whatsapp text-xl" />Get help with this trip
        </a>
      </div>

      <CheckInReminder trip={trip} now={now} />
    </article>
  )
}

function TripList({ title, trips, onDownload, downloading }) {
  if (trips.length === 0) return null
  return (
    <section>
      <h2 className="head-3 mb-3">{title}</h2>
      <ul className="rows">
        {trips.map((trip) => (
          <li key={trip.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
            <div className="min-w-0">
              <p className="font-semibold">{tripTitle(trip)}</p>
              <p className="text-sm text-ink-2">
                {trip.departure ? `${formatDay(trip.departure)}, ${trip.departureTime}` : 'Travel date is on the ticket'}.{' '}
                {trip.flightName}. PNR <span className="font-semibold text-ink">{trip.pnr}</span>
              </p>
            </div>
            <DownloadButton ticket={trip} onDownload={onDownload} downloading={downloading} className="btn btn-secondary btn-sm" />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Message({ title, children, action }) {
  return (
    <div className="panel">
      <h2 className="head-3">{title}</h2>
      {children && <p className="text-ink-2 mt-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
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
      toast.success('Ticket downloaded')
    } catch (err) {
      if (isSignInExpired(err)) setStatus('signed-out')
      else toast.error('Could not download the ticket. Please try again.')
    } finally {
      setDownloading(null)
    }
  }

  const signInAgain = () => { logout(); navigate('/login') }

  const { upcoming, past, undated } = splitTrips(tickets, now)
  const [next, ...later] = upcoming
  const listProps = { onDownload: handleDownload, downloading }

  const searchLink = <Link to="/search" className="btn btn-primary">Search flights</Link>

  if (status === 'loading') {
    return (
      <div role="status" className="space-y-4">
        <span className="sr-only">Loading your trips</span>
        <div className="skeleton h-56" />
        <div className="skeleton h-12 w-64 max-w-full" />
      </div>
    )
  }
  if (status === 'signed-out') {
    return (
      <Message title="Your sign-in has expired" action={<button type="button" onClick={signInAgain} className="btn btn-primary">Sign in again</button>}>
        Sign in again to see your trips and tickets.
      </Message>
    )
  }
  if (status === 'failed') {
    return <Message title="We couldn't load your trips" action={<button type="button" onClick={load} className="btn btn-primary">Try again</button>} />
  }
  if (tickets.length === 0) {
    return (
      <Message title="No trips yet" action={searchLink}>
        Tickets made for {user?.email} show up here, with a check-in reminder. Sent an enquiry? We answer on WhatsApp. It does not show here.
      </Message>
    )
  }
  return (
    <div className="space-y-12">
      {next ? <NextTrip trip={next} now={now} {...listProps} /> : <Message title="No upcoming trip" action={searchLink} />}
      <TripList title="After that"    trips={later}   {...listProps} />
      <TripList title="Older tickets" trips={undated} {...listProps} />
      <TripList title="Past trips"    trips={past}    {...listProps} />
    </div>
  )
}
