import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'

const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/**
 * Parses a strict "YYYY-MM-DD" string into a local Date, or returns null.
 * The value can come straight from a URL (?date=abc), so anything that does not
 * round-trip exactly (e.g. "2026-13-45", which Date would roll into 2027) is
 * rejected — an Invalid Date here used to crash the whole app via Array(NaN).
 */
function toLocalDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null
  const [y, m, d] = str.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null
  return date
}

function toDateString(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDisplay(date) {
  if (!date) return ''
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** "Wednesday 20 January 2027", read out for a day of the calendar. */
const dayName = (date) =>
  `${date.toLocaleDateString('en-IN', { weekday: 'long' })} ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`

const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)

/** The same day in another month, or that month's last day: 31 January plus one is 28 February. */
function addMonths(date, n) {
  const lastDay = new Date(date.getFullYear(), date.getMonth() + n + 1, 0).getDate()
  return new Date(date.getFullYear(), date.getMonth() + n, Math.min(date.getDate(), lastDay))
}

/** Where a key moves the chosen day, or null for any other key. */
const KEY_MOVES = {
  ArrowLeft:  (day) => addDays(day, -1),
  ArrowRight: (day) => addDays(day, 1),
  ArrowUp:    (day) => addDays(day, -7),
  ArrowDown:  (day) => addDays(day, 7),
  Home:       (day) => addDays(day, -day.getDay()),
  End:        (day) => addDays(day, 6 - day.getDay()),
  PageUp:     (day) => addMonths(day, -1),
  PageDown:   (day) => addMonths(day, 1),
}

const monthButtonCls = 'w-11 h-11 rounded text-ink hover:bg-paper-2 transition-colors aria-disabled:opacity-30 aria-disabled:cursor-not-allowed'

/**
 * Button that opens a calendar. Keyboard: arrow keys move by day and week, Home and End to the ends of
 * the week, Page Up and Page Down by month, Enter chooses, Escape closes. Tab stays inside.
 *
 * @param {string} [label]  what the date is for, read out by screen readers
 * @param {string} [id]     id of the button, for its label and for moving the focus to it
 * @param {string} [field]  name for finding the button inside its form
 */
export default function CustomDatePicker({
  id,
  label = 'Travel date',
  field,
  invalid = false,
  describedBy,
  value,
  onChange,
  min,
  placeholder = 'Select date',
  className = '',
  compact = false,
}) {
  const selected = value ? toLocalDate(value) : null
  const minDate  = min   ? toLocalDate(min)   : null

  const notBeforeMin = (date) => (minDate && date < minDate ? minDate : date)

  /** The chosen date, or the first one that can be chosen. */
  const startDay = () => notBeforeMin(selected || minDate || new Date())

  const [open, setOpen] = useState(false)
  const [day, setDay] = useState(startDay) // the one day Tab reaches. Its month is the one on show.
  const [pos, setPos] = useState({ top: 200, left: 0, width: 280 })

  const triggerRef = useRef(null)
  const dropRef    = useRef(null)
  const moveFocus  = useRef(false) // the next change of `day` takes the focus with it

  const calcPos = () => {
    if (!triggerRef.current) return
    const r = triggerRef.current.getBoundingClientRect()
    const width = Math.min(Math.max(r.width, 280), 340)
    // The longest month: six rows of square days, plus the month bar, day names and Today button.
    const height = ((width - 24) / 7) * 6 + 130
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8))
    const fitsBelow = r.bottom + 4 + height <= window.innerHeight
    const fitsAbove = r.top - 4 - height >= 0
    // Opens upwards when the bottom of the screen would cut the calendar off. On a screen too low for
    // either, it covers the button instead of losing its last weeks.
    if (fitsBelow)      setPos({ top: r.bottom + 4, left, width })
    else if (fitsAbove) setPos({ bottom: window.innerHeight - r.top + 4, left, width })
    else                setPos({ top: Math.max(8, window.innerHeight - height - 8), left, width })
  }

  // Compute position synchronously before the calendar paints
  useLayoutEffect(() => {
    if (!open) return
    calcPos()
  }, [open])

  // Track scroll/resize while open
  useEffect(() => {
    if (!open) return
    window.addEventListener('scroll', calcPos, true)
    window.addEventListener('resize', calcPos)
    return () => {
      window.removeEventListener('scroll', calcPos, true)
      window.removeEventListener('resize', calcPos)
    }
  }, [open])

  // Close on outside click. The focus goes where the click was.
  useEffect(() => {
    if (!open) return
    const fn = (e) => {
      if (
        !triggerRef.current?.contains(e.target) &&
        !dropRef.current?.contains(e.target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [open])

  useEffect(() => {
    if (!open || !moveFocus.current) return
    moveFocus.current = false
    dropRef.current?.querySelector('[data-day][tabindex="0"]')?.focus({ preventScroll: true })
  }, [open, day])

  const openCalendar = () => { moveFocus.current = true; setDay(startDay()); setOpen(true) }
  const close = () => { setOpen(false); triggerRef.current?.focus({ preventScroll: true }) }
  const choose = (date) => { onChange(toDateString(date)); close() }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation() // or a dialog around this field would close too
      close()
    } else if (e.key === 'Tab') {
      const items = [...dropRef.current.querySelectorAll('button:not([disabled]):not([tabindex="-1"])')]
      const edge = e.shiftKey ? items[0] : items.at(-1)
      if (document.activeElement !== edge) return
      e.preventDefault()
      ;(e.shiftKey ? items.at(-1) : items[0]).focus()
    } else if (KEY_MOVES[e.key] && e.target.dataset.day) {
      e.preventDefault()
      moveFocus.current = true
      setDay(notBeforeMin(KEY_MOVES[e.key](day)))
    }
  }

  const year  = day.getFullYear()
  const month = day.getMonth()
  const daysInMonth  = new Date(year, month + 1, 0).getDate()
  const firstWeekDay = new Date(year, month, 1).getDay()
  const today        = new Date(); today.setHours(0, 0, 0, 0)
  const sameDay      = (a, b) => !!a && !!b && a.toDateString() === b.toDateString()
  const noEarlierMonth = !!minDate && new Date(year, month, 1) <= minDate

  const cells = [
    ...Array(firstWeekDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ]

  const calendar = (
    <div
      ref={dropRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Choose: ${label.toLowerCase()}`}
      onKeyDown={handleKeyDown}
      style={{ position: 'fixed', ...pos }}
      className="pop z-[300] p-3"
    >
      {/* Month nav */}
      <div className="flex items-center justify-between mb-2">
        {/* Not `disabled`: the button would lose the focus in the middle of going back. */}
        <button type="button" aria-label="Previous month" aria-disabled={noEarlierMonth}
          onClick={() => { if (!noEarlierMonth) setDay(notBeforeMin(addMonths(day, -1))) }} className={monthButtonCls}>
          <i className="fas fa-chevron-left text-xs" />
        </button>
        <span aria-live="polite" className="font-semibold select-none">
          {MONTH_NAMES[month]} {year}
        </span>
        <button type="button" aria-label="Next month"
          onClick={() => setDay(addMonths(day, 1))} className={monthButtonCls}>
          <i className="fas fa-chevron-right text-xs" />
        </button>
      </div>

      {/* Day headers. Each day says its weekday itself. */}
      <div aria-hidden="true" className="grid grid-cols-7 mb-1">
        {DAY_LABELS.map((d) => (
          <div key={d} className="text-center text-xs text-ink-2 py-1 select-none">{d}</div>
        ))}
      </div>

      {/* Days */}
      <div className="grid grid-cols-7 gap-px">
        {cells.map((date, i) => {
          if (!date) return <div key={`e-${i}`} />
          const disabled = !!minDate && date < minDate
          const isSelected = sameDay(date, selected)
          return (
            <button
              key={date.getDate()}
              type="button"
              data-day={date.getDate()}
              tabIndex={sameDay(date, day) ? 0 : -1}
              aria-label={dayName(date)}
              aria-pressed={isSelected}
              aria-current={sameDay(date, today) ? 'date' : undefined}
              onClick={() => choose(date)}
              disabled={disabled}
              className={`w-full aspect-square rounded text-sm font-semibold transition-colors ${
                disabled ? 'text-ink-2 opacity-40 cursor-not-allowed'
                  : isSelected ? 'bg-action text-action-on'
                    : `hover:bg-paper-3 ${sameDay(date, today) ? 'border border-field' : ''}`}`}
            >
              {date.getDate()}
            </button>
          )
        })}
      </div>

      {/* Today shortcut */}
      {(!minDate || today >= minDate) && (
        <button type="button"
          onClick={() => choose(today)}
          className="btn btn-ghost btn-sm w-full mt-2">
          Today
        </button>
      )}
    </div>
  )

  return (
    <div className={`relative w-full ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        data-field={field}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}, ${selected ? formatDisplay(selected) : placeholder}`}
        aria-describedby={describedBy}
        onClick={() => (open ? close() : openCalendar())}
        className={`field flex items-center gap-2.5 text-left ${compact ? 'field-sm' : ''} ${invalid ? '!border-error' : ''}`}
      >
        <i className="far fa-calendar-alt text-sm text-ink-2" />
        <span className={`flex-1 truncate ${selected ? '' : 'text-ink-2'}`}>{selected ? formatDisplay(selected) : placeholder}</span>
        <i className={`fas ${open ? 'fa-chevron-up' : 'fa-chevron-down'} text-xs text-ink-2`} />
      </button>

      {open && createPortal(calendar, document.body)}
    </div>
  )
}
