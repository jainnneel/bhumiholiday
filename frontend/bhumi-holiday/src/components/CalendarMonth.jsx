import { DAY_LABELS, dayName, sameDay } from '../utils/calendar'

export const monthButtonCls = 'w-11 h-11 rounded text-ink hover:bg-paper-2 transition-colors aria-disabled:opacity-30 aria-disabled:cursor-not-allowed'

/**
 * The days of one month, under the names of the weekdays.
 *
 * @param {Date} month            any day of the month
 * @param {Date} tabDay           the one day that Tab reaches
 * @param {Date} [min]            earlier days cannot be chosen
 * @param {Date} [max]            nor can later ones
 * @param {(date: Date) => boolean} isChosen
 * @param {(date: Date) => void} onChoose
 * @param {(date: Date) => void} [onHover]
 * @param {(date: Date) => string} [cellClass]  ground behind a day, for the days between two dates
 */
export default function CalendarMonth({ month, tabDay, min, max, isChosen, onChoose, onHover, cellClass }) {
  const year = month.getFullYear()
  const index = month.getMonth()
  const today = new Date()
  const cells = [
    ...Array(new Date(year, index, 1).getDay()).fill(null),
    ...Array.from({ length: new Date(year, index + 1, 0).getDate() }, (_, i) => new Date(year, index, i + 1)),
  ]

  return (
    <div>
      {/* Each day says its weekday itself. */}
      <div aria-hidden="true" className="grid grid-cols-7 mb-1">
        {DAY_LABELS.map((d) => <div key={d} className="text-center text-xs text-ink-2 py-1 select-none">{d}</div>)}
      </div>
      <div className={`grid grid-cols-7 ${cellClass ? 'gap-y-px' : 'gap-px'}`}>
        {cells.map((date, i) => {
          if (!date) return <div key={`e-${i}`} />
          const disabled = (!!min && date < min) || (!!max && date > max)
          const chosen = isChosen(date)
          const isToday = sameDay(date, today)
          return (
            <div key={date.getDate()} className={cellClass?.(date)}>
              <button
                type="button"
                data-day={date.getDate()}
                tabIndex={sameDay(date, tabDay) ? 0 : -1}
                aria-label={dayName(date)}
                aria-pressed={chosen}
                aria-current={isToday ? 'date' : undefined}
                onClick={() => onChoose(date)}
                onMouseEnter={onHover && (() => onHover(date))}
                disabled={disabled}
                className={`w-full aspect-square rounded text-sm font-semibold transition-colors ${
                  disabled ? 'text-ink-2 opacity-40 cursor-not-allowed'
                    : chosen ? 'bg-action text-action-on'
                      : `hover:bg-paper-3 ${isToday ? 'border border-field' : ''}`}`}
              >
                {date.getDate()}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
