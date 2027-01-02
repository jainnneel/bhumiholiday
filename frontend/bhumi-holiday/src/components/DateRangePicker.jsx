import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import CalendarMonth, { monthButtonCls } from './CalendarMonth'
import { KEY_MOVES, MONTH_NAMES, addMonths, formatDisplay, nightsBetween, sameDay, toDateString, toLocalDate } from '../utils/calendar'
import usePopover, { trapTab } from '../utils/usePopover'

/** From this width on, two months fit side by side. */
const TWO_MONTHS_FROM = 720
const monthsShown = () => (window.innerWidth >= TWO_MONTHS_FROM ? 2 : 1)

/** Six rows of square days, plus the two dates, month bar, day names and the line at the bottom. */
function sizeFor() {
  const months = monthsShown()
  const width = months === 2 ? 660 : Math.min(360, window.innerWidth - 16)
  const column = (width - 32 - (months - 1) * 28) / months
  return { width, height: (column / 7) * 6 + (months === 2 ? 260 : 285) } // on a narrow phone the last line wraps
}

const monthIndex = (date) => date.getFullYear() * 12 + date.getMonth()

/**
 * Two date fields that share one calendar: first the day of departure, then the day of return. Same keys as
 * CustomDatePicker.
 *
 * @param {string} startId, endId   ids of the two buttons, for moving the focus to them
 * @param {string} start   "YYYY-MM-DD" or ''
 * @param {string} end     the same, never before `start`
 * @param {(dates: {start: string, end: string}) => void} onChange
 * @param {string} min     first day that can be chosen
 * @param {string} [max]   last day that can be chosen
 * @param {string} [startError], [endError]   what to correct
 * @param {boolean} [endRequired]   false: the return may stay open
 */
export default function DateRangePicker({ startId, endId, start, end, onChange, min, max = '', startError, endError, endRequired = false }) {
  const from = toLocalDate(start)
  const to   = toLocalDate(end)
  const minDate = toLocalDate(min)
  const maxDate = toLocalDate(max)
  const clamp = (date) => (minDate && date < minDate ? minDate : maxDate && date > maxDate ? maxDate : date)

  const [side, setSide] = useState(null)     // 'start' or 'end': the date a click changes. Null while closed
  const [day, setDay] = useState(() => new Date()) // the one day Tab reaches
  const [left, setLeft] = useState(() => new Date()) // a day of the first month on show
  const [hover, setHover] = useState(null)   // the day under the mouse, to show the stay before the second click
  const open = side !== null

  const fieldsRef = useRef(null)
  const startRef = useRef(null)
  const endRef   = useRef(null)
  const popRef   = useRef(null)
  const openedFrom = useRef(startRef)
  const moveFocus = useRef(false)

  const close = (giveFocusBack = true) => {
    setSide(null); setHover(null)
    if (giveFocusBack) openedFrom.current.current?.focus({ preventScroll: true })
  }
  const style = usePopover({ open, trigger: fieldsRef, pop: popRef, sizeFor, onOutside: () => close(false) })

  useEffect(() => {
    if (!open || !moveFocus.current) return
    moveFocus.current = false
    popRef.current?.querySelector('[data-day][tabindex="0"]')?.focus({ preventScroll: true })
  }, [open, day, left])

  /** Moves to a day, and turns the page when its month is not on show. */
  const goTo = (date) => {
    const target = clamp(date)
    moveFocus.current = true
    setDay(target)
    setLeft((first) => {
      const ahead = monthIndex(target) - monthIndex(first)
      if (ahead < 0) return target
      return ahead >= monthsShown() ? addMonths(target, 1 - monthsShown()) : first
    })
  }

  const openAt = (which, ref) => {
    if (open && openedFrom.current === ref) { close(); return }
    openedFrom.current = ref
    // Without a departure there is nothing to return from.
    const next = which === 'end' && from ? 'end' : 'start'
    const first = clamp((next === 'end' ? to : null) || from || minDate || new Date())
    moveFocus.current = true
    setSide(next); setDay(first); setLeft(from ? clamp(from) : first)
  }

  const choose = (date) => {
    setHover(null)
    setDay(date)
    if (side === 'start' || !from || date < from) {
      // A day before the departure, chosen as the return, starts a new stay.
      onChange({ start: toDateString(date), end: side === 'start' && to && to >= date ? end : '' })
      setSide('end')
    } else {
      onChange({ start, end: toDateString(date) })
      close()
    }
  }

  const turn = (months) => {
    setLeft(addMonths(left, months))
    setDay(clamp(addMonths(day, months)))
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation() // or a dialog around this field would close too
      close()
    } else if (e.key === 'Tab') {
      trapTab(e, popRef.current)
    } else if (KEY_MOVES[e.key] && e.target.dataset.day) {
      e.preventDefault()
      goTo(KEY_MOVES[e.key](day))
    }
  }

  // The stay as it is, or as it would be with the day under the mouse
  const until = to || (side === 'end' && hover && from && hover > from ? hover : null)
  const inStay = (date) => !!from && !!until && date >= from && date <= until
  const cellClass = (date) => {
    if (!inStay(date) || sameDay(from, until)) return ''
    return `bg-paper-3 ${sameDay(date, from) ? 'rounded-l' : ''} ${sameDay(date, until) ? 'rounded-r' : ''}`
  }
  const isChosen = (date) => sameDay(date, from) || sameDay(date, to)

  const count = open ? monthsShown() : 1
  const months = Array.from({ length: count }, (_, i) => new Date(left.getFullYear(), left.getMonth() + i, 1))
  const atFirst = !!minDate && monthIndex(months[0]) <= monthIndex(minDate)
  const atLast  = !!maxDate && monthIndex(months.at(-1)) >= monthIndex(maxDate)
  const nights = from && to ? nightsBetween(from, to) : null
  const hint = !from || side === 'start' ? 'Choose the day you leave'
    : nights === null ? `Choose the return date${endRequired ? '' : '. One way? Press Done'}`
      : nights === 0 ? 'Back on the same day' : `${nights} ${nights === 1 ? 'night' : 'nights'}`

  const SIDES = [
    { key: 'start', id: startId, label: 'Departure date', date: from, ref: startRef, error: startError, empty: 'Choose' },
    { key: 'end',   id: endId,   label: 'Return date',    date: to,   ref: endRef,   error: endError,   empty: endRequired ? 'Choose' : 'Optional' },
  ]

  const calendar = (
    <div ref={popRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Choose: travel dates" onKeyDown={handleKeyDown} onMouseLeave={() => setHover(null)}
      style={style} className="pop z-[300] p-4 outline-none max-h-[calc(100dvh-16px)] overflow-y-auto">
      {/* Which of the two dates the next click changes */}
      <div className="grid grid-cols-2 gap-4 border-b border-line mb-3">
        {SIDES.map(({ key, label, date, empty }) => (
          <button key={key} type="button" aria-pressed={side === key} disabled={key === 'end' && !from}
            onClick={() => { setSide(key); setLeft(date || from || left); setDay(clamp(date || from || day)) }}
            className={`text-left pb-2 -mb-px border-b-[3px] transition-colors disabled:cursor-not-allowed ${side === key ? 'border-action' : 'border-transparent hover:border-field'}`}>
            <span className="block text-sm text-ink-2">{label}</span>
            <span className={`block text-lg ${date ? 'font-semibold' : 'text-ink-2'}`}>{date ? formatDisplay(date) : empty}</span>
          </button>
        ))}
      </div>

      <div className={`grid gap-7 ${count === 2 ? 'grid-cols-2' : ''}`}>
        {months.map((month, i) => (
          // Not the month as key: the arrows would be new buttons after each click, and lose the focus.
          <div key={i}>
            <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center mb-1">
              {/* Not `disabled`: the button would lose the focus in the middle of going back. */}
              {i === 0 ? (
                <button type="button" aria-label="Previous month" aria-disabled={atFirst} onClick={() => { if (!atFirst) turn(-1) }} className={monthButtonCls}>
                  <i className="fas fa-chevron-left text-xs" />
                </button>
              ) : <span />}
              <span aria-live="polite" className="font-semibold text-center select-none">{MONTH_NAMES[month.getMonth()]} {month.getFullYear()}</span>
              {i === count - 1 && (
                <button type="button" aria-label="Next month" aria-disabled={atLast} onClick={() => { if (!atLast) turn(1) }} className={monthButtonCls}>
                  <i className="fas fa-chevron-right text-xs" />
                </button>
              )}
            </div>
            <CalendarMonth month={month} tabDay={day} min={minDate} max={maxDate} isChosen={isChosen} onChoose={choose} onHover={setHover} cellClass={cellClass} />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line mt-3 pt-3">
        <p role="status" className="text-sm">{hint}</p>
        <div className="flex gap-1 flex-shrink-0">
          {from && <button type="button" onClick={() => { onChange({ start: '', end: '' }); setSide('start'); popRef.current.querySelector('[data-day][tabindex="0"]')?.focus() }} className="btn btn-ghost btn-sm">Clear</button>}
          <button type="button" onClick={() => close()} className="btn btn-secondary btn-sm">Done</button>
        </div>
      </div>
    </div>
  )

  return (
    <div>
      <div ref={fieldsRef} className="grid grid-cols-2 gap-4 items-start">
        {SIDES.map(({ key, id, label, date, ref, error, empty }) => (
          <div key={key} className="min-w-0">
            <label htmlFor={id} className="label">{label}</label>
            <button ref={ref} id={id} type="button" aria-haspopup="dialog" aria-expanded={open}
              aria-label={`${label}, ${date ? formatDisplay(date) : empty === 'Choose' ? 'Choose a date' : empty}`} aria-describedby={error ? `${id}-error` : undefined}
              onClick={() => openAt(key, ref)}
              className={`field flex items-center gap-2.5 text-left ${error ? '!border-error' : ''}`}>
              <i className="far fa-calendar-alt text-sm text-ink-2 max-sm:hidden" />
              <span className={`flex-1 truncate ${date ? '' : 'text-ink-2'}`}>
                {date ? formatDisplay(date) : <>{empty}{empty === 'Choose' && <span className="max-sm:hidden"> a date</span>}</>}
              </span>
            </button>
            {error && <p id={`${id}-error`} className="text-sm text-error mt-1.5">{error}</p>}
          </div>
        ))}
      </div>
      {open && createPortal(calendar, document.body)}
    </div>
  )
}
