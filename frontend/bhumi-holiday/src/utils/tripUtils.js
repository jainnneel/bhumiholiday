/**
 * Works out what My Trips shows from the tickets the backend returns.
 *
 * Ticket times are local to the airport. The site sells flights within India only,
 * so they are always Indian time, whatever the visitor's own time zone is.
 */
const INDIA = 'Asia/Kolkata'
const HOUR  = 60 * 60 * 1000
const DAY   = 24 * HOUR

const CHECK_IN_OPENS_BEFORE  = 48 * HOUR
const CHECK_IN_CLOSES_BEFORE = 1 * HOUR

/** A trip stays on top this long after its planned departure: a late flight is when people need it most. */
const KEPT_AFTER_DEPARTURE = 6 * HOUR

/**
 * Where each airline checks passengers in, by carrier code. Checked 23 December 2026.
 * IndiGo, Air India and Akasa publish the 48-hour and 60-minute limits above. SpiceJet opens
 * earlier and closes at the same time. Star Air and Air India Express closing times are unclear.
 */
const AIRLINES = {
  '6E': { name: 'IndiGo',            url: 'https://www.goindigo.in/web-check-in.html' },
  AI:   { name: 'Air India',         url: 'https://www.airindia.com/in/en/manage/web-checkin.html' },
  IX:   { name: 'Air India Express', url: 'https://www.airindiaexpress.com/checkin-home' },
  SG:   { name: 'SpiceJet',          url: 'https://www.spicejet.com/' },
  QP:   { name: 'Akasa Air',         url: 'https://www.akasaair.com/check-in/web-check-in' },
  S5:   { name: 'Star Air',          url: 'https://starair.in/' },
}

/** Airline of the first flight, from a label such as "IndiGo (6E-123 → 6E-456)". Null when unknown. */
export function ticketAirline(ticket) {
  const code = /\(([A-Z0-9]{2})-/.exec(ticket.flightLabel || '')?.[1]
  return AIRLINES[code] || null
}

/** Departure as a Date, or null when the ticket was saved without a date or time. */
export function departureAt(ticket) {
  if (!ticket.travelDate || !/^\d{1,2}:\d{2}$/.test(ticket.departureTime || '')) return null
  const date = new Date(`${ticket.travelDate}T${ticket.departureTime.padStart(5, '0')}:00+05:30`)
  return Number.isNaN(date.getTime()) ? null : date
}

const indiaDay = (date) => date.toLocaleDateString('en-CA', { timeZone: INDIA }) // YYYY-MM-DD

/** "Ahmedabad (AMD) to Mumbai (BOM)". Older tickets have only the route, or nothing. */
export function tripTitle({ fromCity, toCity, route }) {
  if (!toCity) return route || 'Flight ticket'
  const codes = /^([A-Z0-9]{3})\b.*\b([A-Z0-9]{3})$/.exec(route || '')
  const place = (city, code) => [city, code && `(${code})`].filter(Boolean).join(' ')
  return fromCity ? `${place(fromCity, codes?.[1])} to ${place(toCity, codes?.[2])}` : place(toCity, codes?.[2])
}

/** "Today", "Tomorrow" or "In 5 days", by Indian calendar days. "Departed" once the planned time is over. */
export function countdown(departure, now) {
  if (now >= departure) return 'Departed'
  const days = Math.round((Date.parse(indiaDay(departure)) - Date.parse(indiaDay(now))) / DAY)
  if (days <= 0) return 'Today'
  return days === 1 ? 'Tomorrow' : `In ${days} days`
}

/** "Thu, 24 Dec, 2026" */
export const formatDay = (date) =>
  date.toLocaleDateString('en-IN', { timeZone: INDIA, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

/** "Tue, 22 Dec, 07:40", like the times on the ticket */
export const formatMoment = (date) =>
  date.toLocaleString('en-IN', { timeZone: INDIA, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** state: 'later', 'open', 'closed', or 'left' after the planned departure. */
export function checkIn(departure, now) {
  const opensAt  = new Date(departure.getTime() - CHECK_IN_OPENS_BEFORE)
  const closesAt = new Date(departure.getTime() - CHECK_IN_CLOSES_BEFORE)
  const state = now < opensAt ? 'later' : now < closesAt ? 'open' : now < departure ? 'closed' : 'left'
  return { state, opensAt, closesAt }
}

/**
 * Splits tickets into upcoming trips (soonest first), past trips (latest first) and
 * tickets saved without a travel date.
 *
 * @param {Array} tickets  newest first, as the backend sends them
 */
export function splitTrips(tickets, now) {
  const upcoming = []
  const past     = []
  const undated  = []
  const seen     = new Set()

  for (const ticket of tickets) {
    const departure = departureAt(ticket)
    if (!departure) { undated.push(ticket); continue }
    // Downloading and then emailing a ticket saves it twice. Keep the newest copy.
    const key = [ticket.pnr, ticket.route, ticket.travelDate, ticket.departureTime].join('|')
    if (seen.has(key)) continue
    seen.add(key)
    ;(departure.getTime() + KEPT_AFTER_DEPARTURE > now ? upcoming : past).push({ ...ticket, departure })
  }
  upcoming.sort((a, b) => a.departure - b.departure)
  past.sort((a, b) => b.departure - a.departure)
  return { upcoming, past, undated }
}

// ── Calendar reminder ────────────────────────────────────────────────────────
const icsTime   = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')
const icsEscape = (text) => text.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n')
/** Calendar files allow 75 bytes per line; a longer line continues after a line break and a space. */
const icsFold   = (line) => line.replace(/(.{60})(?=.)/gu, '$1\r\n ')

/** Calendar file with one event, which alerts at the moment web check-in opens. */
export function checkInReminderIcs(trip, now) {
  const { opensAt } = checkIn(trip.departure, now)
  const airline = ticketAirline(trip)
  const place   = trip.toCity || trip.route
  const details = [
    `${trip.flightLabel || trip.flightName}, ${trip.route}`,
    `Departs ${formatMoment(trip.departure)}`,
    `PNR: ${trip.pnr}`,
    airline && `Check in: ${airline.url}`,
  ].filter(Boolean).join('\n')

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bhumi Holidays//My Trips//EN',
    'BEGIN:VEVENT',
    `UID:check-in-${trip.id}@bhumiholidays.in`,
    `DTSTAMP:${icsTime(now)}`,
    `DTSTART:${icsTime(opensAt)}`,
    `DTEND:${icsTime(new Date(opensAt.getTime() + HOUR / 2))}`,
    `SUMMARY:${icsEscape(`Web check-in opens: flight to ${place}`)}`,
    `DESCRIPTION:${icsEscape(details)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(`Check in for your flight to ${place}`)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(icsFold).join('\r\n')
}
