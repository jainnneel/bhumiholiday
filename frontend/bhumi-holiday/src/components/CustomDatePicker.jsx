import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import CalendarMonth, { monthButtonCls } from './CalendarMonth'
import { KEY_MOVES, MONTH_NAMES, addMonths, formatDisplay, sameDay, toDateString, toLocalDate } from '../utils/calendar'
import usePopover, { trapTab } from '../utils/usePopover'

/** As wide as its button, within limits. The longest month has six rows of square days, plus the month bar, day names and Today. */
function sizeFor(button) {
  const width = Math.min(Math.max(button.width, 280), 340)
  return { width, height: ((width - 24) / 7) * 6 + 130 }
}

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

  const triggerRef = useRef(null)
  const dropRef    = useRef(null)
  const moveFocus  = useRef(false) // the next change of `day` takes the focus with it

  const style = usePopover({ open, trigger: triggerRef, pop: dropRef, sizeFor, onOutside: () => setOpen(false) })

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
      trapTab(e, dropRef.current)
    } else if (KEY_MOVES[e.key] && e.target.dataset.day) {
      e.preventDefault()
      moveFocus.current = true
      setDay(notBeforeMin(KEY_MOVES[e.key](day)))
    }
  }

  const today = new Date(); today.setHours(0, 0, 0, 0)
  const noEarlierMonth = !!minDate && new Date(day.getFullYear(), day.getMonth(), 1) <= minDate

  const calendar = (
    <div
      ref={dropRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Choose: ${label.toLowerCase()}`}
      onKeyDown={handleKeyDown}
      style={style}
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
          {MONTH_NAMES[day.getMonth()]} {day.getFullYear()}
        </span>
        <button type="button" aria-label="Next month"
          onClick={() => setDay(addMonths(day, 1))} className={monthButtonCls}>
          <i className="fas fa-chevron-right text-xs" />
        </button>
      </div>

      <CalendarMonth month={day} tabDay={day} min={minDate} isChosen={(date) => sameDay(date, selected)} onChoose={choose} />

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
