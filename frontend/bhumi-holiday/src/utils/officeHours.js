import { BUSINESS_HOURS } from './constants'

/**
 * When we reply. Everything is worked out in India time, wherever the visitor's phone thinks it
 * is. The opening hours come from BUSINESS_HOURS; reply minutes and holidays from the admin.
 */

const MINUTE = 60_000
const DAY_MINUTES = 24 * 60
const INDIA_OFFSET_MINUTES = 330 // India has one time zone and no summer time
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Longest closed stretch looked through before giving up on naming a day. */
const LOOK_AHEAD_DAYS = 30

const toMinutes = (clock) => {
  const [hours, minutes] = clock.split(':').map(Number)
  return hours * 60 + minutes
}

/** Whole days since 1970 and minutes since midnight, both in India. */
function indiaTime(ms) {
  const total = Math.floor(ms / MINUTE) + INDIA_OFFSET_MINUTES
  const day = Math.floor(total / DAY_MINUTES)
  return { day, minute: total - day * DAY_MINUTES }
}

const dateOf = (day) => new Date(day * DAY_MINUTES * MINUTE) // midnight UTC of that calendar day
const isoOf = (day) => dateOf(day).toISOString().slice(0, 10)
const weekdayOf = (day) => WEEKDAYS[dateOf(day).getUTCDay()]

/** { opens, closes } in minutes since midnight, or null when closed all day. */
function openingOn(day, holidays) {
  if (holidays.includes(isoOf(day))) return null
  const hours = BUSINESS_HOURS.find(({ days }) => days.includes(weekdayOf(day)))
  return hours ? { opens: toMinutes(hours.opens), closes: toMinutes(hours.closes) } : null
}

/** "9:30 am" */
function clockText(minute) {
  const hours = Math.floor(minute / 60)
  return `${hours % 12 || 12}:${String(minute % 60).padStart(2, '0')} ${hours < 12 ? 'am' : 'pm'}`
}

/** "today", "tomorrow", "on Sunday", or with the date when it is a week or more away. */
function dayText(day, today) {
  if (day === today) return 'today'
  if (day === today + 1) return 'tomorrow'
  if (day < today + 7) return `on ${weekdayOf(day)}`
  const date = dateOf(day)
  return `on ${weekdayOf(day)}, ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`
}

/** "on Thursday, 14 January": the next day we are closed that the admin entered, within the next 30 days. Or null. */
export function nextHoliday(now, holidays) {
  const { day: today } = indiaTime(now)
  for (let day = today; day <= today + LOOK_AHEAD_DAYS; day += 1) {
    if (holidays.includes(isoOf(day))) return dayText(day, today)
  }
  return null
}

/**
 * What we can promise someone who writes at `now` (milliseconds).
 *
 * `fast` is true while the office is open and at least `replyMinutes` are left before closing.
 * Otherwise the reply comes `replyMinutes` after the next opening.
 *
 * @returns {{fast: boolean, by: string, at: number|null}} by: "within 30 minutes", "by 9:30 am tomorrow".
 *   at: the same moment in milliseconds, because "tomorrow" means something else the day after
 */
export function replyTime(now, { replyMinutes, holidays }) {
  const { day: today, minute } = indiaTime(now)
  const open = openingOn(today, holidays)
  if (open && minute >= open.opens && open.closes - minute >= replyMinutes) {
    return { fast: true, by: `within ${replyMinutes} minutes`, at: now + replyMinutes * MINUTE }
  }
  for (let day = today; day <= today + LOOK_AHEAD_DAYS; day += 1) {
    const hours = openingOn(day, holidays)
    if (hours && (day > today || minute < hours.opens)) {
      const minuteOfDay = hours.opens + replyMinutes
      return {
        fast: false,
        by: `by ${clockText(minuteOfDay)} ${dayText(day, today)}`,
        at: (day * DAY_MINUTES + minuteOfDay - INDIA_OFFSET_MINUTES) * MINUTE,
      }
    }
  }
  return { fast: false, by: 'when our office opens again', at: null }
}

/**
 * Whether someone is at the office right now.
 *
 * @returns {{open: boolean, text: string}} "Open now, until 8:00 pm" or "Closed now. Opens 9:00 am tomorrow"
 */
export function officeStatus(now, holidays) {
  const { day: today, minute } = indiaTime(now)
  const open = openingOn(today, holidays)
  if (open && minute >= open.opens && minute < open.closes) {
    return { open: true, text: `Open now, until ${clockText(open.closes)}` }
  }
  for (let day = today; day <= today + LOOK_AHEAD_DAYS; day += 1) {
    const hours = openingOn(day, holidays)
    if (hours && (day > today || minute < hours.opens)) {
      return { open: false, text: `Closed now. Opens ${clockText(hours.opens)} ${dayText(day, today)}` }
    }
  }
  return { open: false, text: 'Closed now' }
}

/** Minutes the office was open between two moments. Used for how long a lead has waited. */
export function officeMinutesBetween(start, end, holidays) {
  if (end <= start) return 0
  const from = indiaTime(start)
  const to = indiaTime(end)
  let total = 0
  for (let day = from.day; day <= to.day; day += 1) {
    const hours = openingOn(day, holidays)
    if (!hours) continue
    const begins = Math.max(hours.opens, day === from.day ? from.minute : 0)
    const ends = Math.min(hours.closes, day === to.day ? to.minute : DAY_MINUTES)
    total += Math.max(0, ends - begins)
  }
  return total
}
