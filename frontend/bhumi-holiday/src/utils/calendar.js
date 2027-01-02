/** Days and months for the two calendars: CustomDatePicker for one date, DateRangePicker for two. */

export const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/**
 * Parses a strict "YYYY-MM-DD" string into a local Date, or returns null.
 * The value can come straight from a URL (?date=abc), so anything that does not
 * round-trip exactly (e.g. "2026-13-45", which Date would roll into 2027) is
 * rejected — an Invalid Date here used to crash the whole app via Array(NaN).
 */
export function toLocalDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null
  const [y, m, d] = str.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null
  return date
}

export function toDateString(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDisplay(date) {
  if (!date) return ''
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** "Wednesday 20 January 2027", read out for a day of the calendar. */
export const dayName = (date) =>
  `${date.toLocaleDateString('en-IN', { weekday: 'long' })} ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`

export const sameDay = (a, b) => !!a && !!b && a.toDateString() === b.toDateString()

export const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)

/** The same day in another month, or that month's last day: 31 January plus one is 28 February. */
export function addMonths(date, n) {
  const lastDay = new Date(date.getFullYear(), date.getMonth() + n + 1, 0).getDate()
  return new Date(date.getFullYear(), date.getMonth() + n, Math.min(date.getDate(), lastDay))
}

/** Whole nights between two days. Noon, because a day can have 23 or 25 hours in some countries. */
export const nightsBetween = (from, to) => Math.round((new Date(to).setHours(12) - new Date(from).setHours(12)) / 86_400_000)

/** Where a key moves the chosen day, or null for any other key. */
export const KEY_MOVES = {
  ArrowLeft:  (day) => addDays(day, -1),
  ArrowRight: (day) => addDays(day, 1),
  ArrowUp:    (day) => addDays(day, -7),
  ArrowDown:  (day) => addDays(day, 7),
  Home:       (day) => addDays(day, -day.getDay()),
  End:        (day) => addDays(day, 6 - day.getDay()),
  PageUp:     (day) => addMonths(day, -1),
  PageDown:   (day) => addMonths(day, 1),
}
