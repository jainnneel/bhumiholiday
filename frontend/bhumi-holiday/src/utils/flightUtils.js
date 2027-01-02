/**
 * Utilities that mirror the logic from index.html
 */

/**
 * Null-safe uppercase. The API returns null for some fields — flightName is
 * null on codeshare/charter rows — so never call .toUpperCase() directly.
 */
const up = (value) => (value == null ? '' : String(value).toUpperCase())

// ── Search input helpers ─────────────────────────────────────────────────────

/**
 * "YYYY-MM-DD" for a date in the visitor's local time zone.
 * Never use toISOString() for this: it is UTC, so between midnight and 05:30 IST
 * it still returns yesterday and the date picker allowed a past travel date.
 */
export function localIsoDate(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Local "YYYY-MM-DD" n days from today. */
export function isoDateInDays(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return localIsoDate(d)
}

/** True only for a real calendar date written exactly as "YYYY-MM-DD". */
export function isValidIsoDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false
  const [y, m, d] = str.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}

/** "DD Mon YYYY" for a valid "YYYY-MM-DD", otherwise the input unchanged. */
export function formatIsoDate(str) {
  if (!isValidIsoDate(str)) return str || ''
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Official names of airports that our supplier's list spells wrongly. */
const AIRPORT_NAMES = {
  AMD: 'Sardar Vallabhbhai Patel International Airport',
  BOM: 'Chhatrapati Shivaji Maharaj International Airport',
}

/** The airport label with the right name. The server reads only the city and the code. */
export function correctAirport(label) {
  const name = AIRPORT_NAMES[airportCode(label)]
  return name ? label.replace(/ - .*(?=\s\([A-Z]{3}\)\s*$)/i, () => ` - ${name}`) : label
}

/** IATA code from an airport label such as "Mumbai, IN - Chhatrapati Shivaji Maharaj International Airport (BOM)". */
export function airportCode(label) {
  const match = typeof label === 'string' ? label.match(/\(([A-Z0-9]{3})\)\s*$/i) : null
  return match ? match[1].toUpperCase() : ''
}

/** Country code from an airport label: "AE" from "Dubai, AE - Dubai International Airport (DXB)". */
function airportCountry(label) {
  const match = typeof label === 'string' ? label.match(/,\s*([A-Z]{2})\s+-\s/) : null
  return match ? match[1] : ''
}

/** True when either airport is outside India. The live search covers flights within India only. */
export function isInternationalSearch({ from, to }) {
  return [from, to].map(airportCountry).some((country) => country && country !== 'IN')
}

/** "Mumbai" from "Mumbai, IN - Chhatrapati Shivaji Maharaj International Airport (BOM)". */
export function airportCity(label) {
  return typeof label === 'string' ? label.split(',')[0].trim() : ''
}

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' })

/** "Dubai, United Arab Emirates" from an airport label, and "Goa" for a city in India. Typed text stays as it is. */
export function cityAndCountry(label) {
  const country = airportCountry(label)
  if (!country) return String(label).trim()
  return country === 'IN' ? airportCity(label) : `${airportCity(label)}, ${countryNames.of(country)}`
}

/** True for a label from the airport list, and false for a place that someone typed, such as "Bali, Indonesia". */
export const isAirportLabel = (text) => /,\s*[A-Z]{2}\s+-\s/.test(text || '')

/** "Mumbai (BOM)" from the same label. Some airports abroad have no code. Typed text stays as it is. */
export function airportShort(label) {
  if (!isAirportLabel(label)) return label || ''
  const code = airportCode(label)
  return code ? `${airportCity(label)} (${code})` : airportCity(label)
}

/** "Chhatrapati Shivaji Maharaj International Airport" from the same label, or ''. */
export const airportName = (label) => /,\s*[A-Z]{2}\s+-\s+(.*?)\s*(?:\([A-Z0-9]{3}\))?\s*$/i.exec(label || '')?.[1] || ''

/** Address of the search page that runs this search straight away. */
export function searchPath({ from, to, date, adults, children, coupon }) {
  const q = new URLSearchParams({
    from, to, date,
    adults: String(adults), children: String(children),
    ...(coupon ? { coupon } : {}),
  })
  return `/search?${q}`
}

/** "2 adults, 1 child" */
export function travellersText(adults, children) {
  return [
    `${adults} ${adults === 1 ? 'adult' : 'adults'}`,
    children > 0 && `${children} ${children === 1 ? 'child' : 'children'}`,
  ].filter(Boolean).join(', ')
}

/** Clamp a passenger count read from a URL or input; NaN falls back to `fallback`. */
export function clampCount(value, min, max, fallback) {
  const n = parseInt(value, 10)
  if (Number.isNaN(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

/**
 * Checks a search before it is sent. Returns { field: 'from' | 'to' | 'date', text } for the first
 * thing to correct, or null when the search is valid. Mirrors the backend's checks so the visitor
 * gets a clear message instead of a server error.
 */
export function validateSearch({ from, to, date }) {
  // Some airports abroad have no code in their label. Those trips go to WhatsApp, which does not need it.
  const abroad = !!from && !!to && isInternationalSearch({ from, to })
  const fromCode = airportCode(from)
  const toCode   = airportCode(to)
  if (!fromCode && !abroad) return { field: 'from', text: 'Choose the airport you leave from in the list' }
  if (!toCode && !abroad)   return { field: 'to', text: 'Choose the airport you fly to in the list' }
  if (from === to || (fromCode && fromCode === toCode)) return { field: 'to', text: 'Choose a different destination' }
  if (!isValidIsoDate(date)) return { field: 'date', text: 'Choose a travel date' }
  if (date < localIsoDate()) return { field: 'date', text: 'Choose today or a later date' }
  return null
}

/** Carrier code carried in the sector key, e.g. "S5" from "S5-424-AMD-DIU-...". */
export function getCarrierCode(sectorKeys) {
  if (!sectorKeys || sectorKeys.length === 0) return ''
  return sectorKeys[0].split('|')[0].split('-')[0] || ''
}

export function getAirlineInfo(flightName, sectorKeys) {
  if (!sectorKeys || sectorKeys.length === 0) return flightName || ''

  const segments  = sectorKeys[0].split('|')
  const flightCodes = segments.map((seg) => {
    const parts = seg.split('-')
    return parts.length >= 2 ? `${parts[0]}-${parts[1]}` : null
  }).filter(Boolean)

  if (flightCodes.length === 0) return flightName || ''
  // Without this guard a null name renders literally as "null (S5-424 → ...)".
  const name = flightName || getCarrierCode(sectorKeys)
  const codes = flightCodes.join(' → ')
  return name ? `${name} (${codes})` : `(${codes})`
}

export function getRoutePath(sectorKeys) {
  if (!sectorKeys || sectorKeys.length === 0) return []

  const segments = sectorKeys[0].split('|')
  const codes = []
  segments.forEach((seg, i) => {
    const parts = seg.split('-')
    if (parts.length >= 4) {
      if (i === 0) codes.push(parts[2])
      codes.push(parts[3])
    }
  })
  return codes
}

/**
 * Actual origin / destination airports for a flight, read from the sector key.
 *
 * The API echoes the *searched* airport back in obj.from / obj.to, so a search
 * for Goa (GOX) labels every result GOX even when the flight really lands at
 * GOI — the two Goa airports are ~35 km apart. The sector key carries the true
 * per-segment airports ("6E-6345-AMD-GOI-1788691500"), so derive the endpoints
 * from it, falling back to the API's own values when it is missing or malformed.
 */
export function getActualEndpoints(sectorKeys, fallbackFrom, fallbackTo) {
  const path = getRoutePath(sectorKeys)
  return {
    from: path[0] || fallbackFrom,
    to:   path[path.length - 1] || fallbackTo,
  }
}

/** "1 hr 40 min" */
const hoursText = (hours, minutes) =>
  [hours > 0 && `${hours} hr`, (minutes > 0 || !hours) && `${minutes} min`].filter(Boolean).join(' ')

/** "1 hr 40 min" from the server's "01:40 hrs (Non stop)". The stops are shown on their own. */
function flightTime(supplied) {
  const match = /^(\d{1,2}):(\d{2})/.exec(supplied)
  return match ? hoursText(Number(match[1]), Number(match[2])) : supplied
}

export const stopsText = (stops) => (stops === 0 ? 'Non-stop' : `${stops} ${stops === 1 ? 'stop' : 'stops'}`)

export function calculateDuration(fromTime, toTime) {
  if (!fromTime || !toTime) return 'N/A'
  const [fh, fm] = fromTime.split(':').map(Number)
  const [th, tm] = toTime.split(':').map(Number)
  if (isNaN(fh) || isNaN(th)) return 'N/A'

  let from = new Date()
  from.setHours(fh, fm, 0)
  let to = new Date()
  to.setHours(th, tm, 0)
  if (to < from) to.setDate(to.getDate() + 1)

  const diffMs   = to - from
  const diffHrs  = Math.floor(diffMs / 3600000)
  const diffMins = Math.round((diffMs % 3600000) / 60000)
  return hoursText(diffHrs, diffMins)
}

/** Minutes in "1 hr 40 min". Infinity when the duration is not known, so that it sorts last. */
function minutesIn(duration) {
  const [, hours = 0] = /(\d+) hr/.exec(duration) || []
  const [, minutes = 0] = /(\d+) min/.exec(duration) || []
  return Number(hours) * 60 + Number(minutes) || Infinity
}

/** 1 when the flight lands on the day after it leaves. All airports are in one time zone. */
function daysLater(fromTime, duration) {
  const [hours, minutes] = String(fromTime || '').split(':').map(Number)
  const landing = hours * 60 + minutes + minutesIn(duration)
  return Number.isFinite(landing) ? Math.floor(landing / 1440) : 0
}

/** "+1 day", or '' for a flight that lands on the same day. */
export const arrivalDayText = ({ arrivalDays }) =>
  (arrivalDays > 0 ? `+${arrivalDays} ${arrivalDays === 1 ? 'day' : 'days'}` : '')

/** "00:05 (+1 day)" */
export const arrivalText = (flight) =>
  (flight.arrivalDays > 0 ? `${flight.toTime} (${arrivalDayText(flight)})` : flight.toTime)

const fareOf = (flight) => Number(flight.dicPerPerson)

/** Ways to sort the results. Equal flights go by fare. */
export const FLIGHT_SORTS = {
  price:     { label: 'Lowest fare',        by: () => 0 },
  departure: { label: 'Earliest departure', by: (flight) => flight.fromTime },
  duration:  { label: 'Shortest flight',    by: (flight) => minutesIn(flight.duration) },
}

export function sortFlights(flights, sort) {
  const { by } = FLIGHT_SORTS[sort]
  return [...flights].sort((a, b) => {
    const [x, y] = [by(a), by(b)]
    return x < y ? -1 : x > y ? 1 : fareOf(a) - fareOf(b)
  })
}

/** "28 Dec 2026" from the backend's "28/12/2026". */
export function formatDisplayDate(dateStr) {
  return formatIsoDate((dateStr || '').split('/').reverse().join('-')) || dateStr || ''
}

export function normaliseFlights(apiResults, from, to, adults, children) {
  return apiResults.map((obj, index) => {
    // Real airports for this itinerary — not the ones that were searched for.
    const actual = getActualEndpoints(obj.sectorKeys, obj.from, obj.to)
    // Some rows arrive with flightName null; fall back to the carrier code so
    // the card, the WhatsApp message and the e-ticket never print "null".
    const flightName = obj.flightName || getCarrierCode(obj.sectorKeys)
    const duration = obj.duration
      ? flightTime(String(obj.duration))
      : calculateDuration(obj.fromTime, obj.toTime)

    return {
    rowId:           index,
    flightName,
    from,
    to,
    fromc:           actual.from,
    toc:             actual.to,
    // Searched codes, so a card can flag a nearby airport (BOM search → NMI).
    searchedFromCode: airportCode(from),
    searchedToCode:   airportCode(to),
    date:            obj.date,
    formattedDate:   formatDisplayDate(obj.fromDate),
    ticketDate:      obj.fromDate, // "28/12/2026", the only form the ticket service reads
    time:            obj.fTime,
    duration,
    arrivalDays:     daysLater(obj.fromTime, duration),
    adult:           adults,
    child:           children,
    infrants:        0,
    price:           obj.price,
    totalPrice:      obj.price,
    perPerson:       obj.perPerson,
    sectorKey:       obj.sectorKeys,
    stops:           obj.stops,
    fromTime:        obj.fromTime,
    toTime:          obj.toTime,
    dicPrice:        obj.discPrice,
    dicPerPerson:    obj.dicPerPerson,
    airlineInfo:     getAirlineInfo(flightName, obj.sectorKeys),
    routePath:       getRoutePath(obj.sectorKeys),
    hasPersonDiscount: obj.perPerson !== obj.dicPerPerson,
    hasTotalDiscount:  obj.price    !== obj.discPrice,
    // obj.seatLeft is left out on purpose: the supplier repeats the number of travellers
    // searched for, so "1 seat left" was not true.
    }
  })
}

/** The filter "3+ stops": this many or more. */
const MANY_STOPS = 3

export function applyFlightFilters(flights, { airline, search, stops, minPrice, maxPrice }) {
  // Phone keyboards add a space after a suggestion.
  const wantedAirline = up(airline).trim()
  const q = up(search).trim()
  return flights.filter((f) => {
    if (wantedAirline && !up(f.airlineInfo).includes(wantedAirline)) return false
    if (q) {
      const match =
        up(f.flightName).includes(q) ||
        up(f.from).includes(q) ||
        up(f.to).includes(q) ||
        up(f.airlineInfo).includes(q) ||
        up(f.fromTime).includes(q) ||
        up(f.toTime).includes(q) ||
        up(f.stops).includes(q) ||
        up(f.formattedDate).includes(q)
      if (!match) return false
    }
    if (stops !== 'All' && (Number(stops) === MANY_STOPS ? f.stops < MANY_STOPS : String(f.stops) !== String(stops))) return false
    const pp = parseFloat(f.perPerson) || 0
    if (pp < (minPrice || 0))      return false
    if (maxPrice && pp > maxPrice) return false
    return true
  })
}
