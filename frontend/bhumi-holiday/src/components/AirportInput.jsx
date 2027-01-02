import { useState, useRef, useCallback, useEffect } from 'react'
import { flightAPI } from '../services/api'
import { airportQuery } from '../utils/airportNames'
import { airportCity, airportName, airportShort, correctAirport, isAirportLabel } from '../utils/flightUtils'

const MESSAGES = {
  strict: {
    notFound:  'No airport found. Check the spelling, or try the nearest big city.',
    notLoaded: 'We could not load the airports. Please try again in a moment.',
  },
  // A trip can go to a country, or to a place without an airport.
  free: {
    notFound:  'No airport with this name. You can keep what you typed.',
    notLoaded: 'We could not load the list. You can keep what you typed.',
  },
}

/**
 * Text field with airport suggestions. Works with the mouse, touch, and the arrow keys and Enter.
 *
 * @param {string} value    whole label of an airport. The field shows "Mumbai (BOM)". With `freeText` also any text
 * @param {string} field    'from' or 'to', for moving the focus to it
 * @param {string} [error]  what to correct, after a search with this field wrong
 * @param {boolean} [compact]   small, and without a visible label
 * @param {boolean} [freeText]  also takes a place that is not in the list
 * @param {React.ReactNode} [action]  a small button beside the label
 * @param {string} [help]   replaces the line below the field
 * @param {boolean} [plain]  no line below the field, except `help` and errors
 */
export default function AirportInput({ label, value, onChange, placeholder, id, field, error, compact = false, freeText = false, plain = false, action, help }) {
  const [query,   setQuery]   = useState(airportShort(value))
  const [notice,  setNotice]  = useState('') // why there are no suggestions
  const [results, setResults] = useState([])
  const [open,    setOpen]    = useState(false)
  const [busy,    setBusy]    = useState(false)
  // The suggestion Enter chooses. With free text none at first, or Enter would replace what was typed.
  const first = freeText ? -1 : 0
  const [active,  setActive]  = useState(first)
  const debRef  = useRef(null)
  const listRef = useRef(null)
  const latest  = useRef(0) // answers to anything but the latest text are ignored
  const messages = freeText ? MESSAGES.free : MESSAGES.strict

  // Typing changes the value too. That change comes from this field, so it must not overwrite the typed text.
  const typing = useRef(false)
  useEffect(() => {
    if (typing.current) { typing.current = false; return }
    setQuery(airportShort(value))
  }, [value])
  useEffect(() => () => clearTimeout(debRef.current), [])
  useEffect(() => { listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [active])

  const close = () => { clearTimeout(debRef.current); latest.current += 1; setOpen(false); setResults([]); setBusy(false); setNotice('') }

  const doSearch = useCallback((q) => {
    const run = ++latest.current
    setNotice('')
    if (!q || q.length < 2) { setResults([]); setOpen(false); setBusy(false); return }
    setBusy(true)
    flightAPI.searchAirport(airportQuery(q))
      .then((res) => {
        if (run !== latest.current) return
        let data = res.data
        if (typeof data === 'string') { try { data = JSON.parse(data) } catch { data = [] } }
        const arr    = Array.isArray(data) ? data : []
        const mapped = arr
          .map((i) => ({ label: correctAirport(i.v || i.value || i.name || i.k || ''), key: i.k || i.key || i.iata || '' }))
          .filter((x) => x.label)
        setResults(mapped)
        setActive(first)
        setOpen(mapped.length > 0)
        if (!mapped.length) setNotice(messages.notFound)
      })
      .catch(() => { if (run === latest.current) { setResults([]); setOpen(false); setNotice(messages.notLoaded) } })
      .finally(() => { if (run === latest.current) setBusy(false) })
  }, [first, messages])

  const handleInput = (e) => {
    const v = e.target.value
    setQuery(v)
    const next = freeText ? v : ''
    if (next !== value) { typing.current = true; onChange(next) }
    clearTimeout(debRef.current)
    debRef.current = setTimeout(() => doSearch(v.trim()), 280)
  }

  const handleSelect = (item) => { setQuery(airportShort(item.label)); onChange(item.label); close() }

  const handleKeyDown = (e) => {
    if (!open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((active + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive(active <= 0 ? results.length - 1 : active - 1)
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault() // chooses the airport instead of sending the form
      handleSelect(results[active])
    } else if (e.key === 'Escape') {
      if (open) e.stopPropagation() // or a dialog around this field would close too
      close()
    }
  }

  // An airport makes room when the field gets the focus, ready to type. Leaving it untouched brings the
  // airport back. Typed text stays, because people may want to correct it.
  const chosen = isAirportLabel(value)
  const handleFocus = () => { if (chosen || !freeText) setQuery('') }
  const handleBlur = () => { close(); if (!query) setQuery(airportShort(value)) }

  return (
    <div className="relative min-w-0">
      {!compact && (
        <div className="label-row flex items-start justify-between gap-3 h-7">
          <label htmlFor={id} className="label">{label}</label>
          {action}
        </div>
      )}
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-label={compact ? label : undefined}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? `${id}-list` : undefined}
          aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          data-field={field}
          value={query}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          maxLength={120}
          placeholder={chosen ? airportCity(value) : placeholder}
          autoComplete="off"
          className={`field truncate ${freeText ? '' : 'font-semibold placeholder:font-normal'} ${compact ? 'field-sm' : freeText ? '' : 'text-lg'}`}
        />
        {busy && <i className="fas fa-circle-notch fa-spin text-ink-2 text-sm absolute right-3.5 top-1/2 -mt-2" />}

        {/* Always there, so screen readers notice when it gets its text. Lies over the page like the list. */}
        <div role="status" className="absolute z-30 inset-x-0 top-full">
          {notice && <p className="pop mt-1 px-4 py-3 text-sm">{notice}</p>}
        </div>

        {open && results.length > 0 && (
          /* The field keeps the focus, so a click here is not a blur that closes the list first. */
          <ul ref={listRef} id={`${id}-list`} role="listbox" aria-label={label} tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            className="pop absolute z-30 inset-x-0 top-full mt-1 min-w-[17rem] max-h-64 overflow-y-auto py-1">
            {results.map((item, i) => (
              <li key={i} id={`${id}-option-${i}`} role="option" aria-selected={i === active}
                onClick={() => handleSelect(item)}
                className={`px-4 py-2 cursor-pointer hover:bg-paper-3 ${i === active ? 'bg-paper-3' : ''}`}>
                <span className="block font-semibold">{airportShort(item.label)}</span>
                <span className="block text-sm text-ink-2 truncate">{airportName(item.label)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error
        ? <p id={`${id}-error`} className="text-sm text-error mt-1.5">{error}</p>
        : !compact && (help || !plain) && <p className="help mt-1 truncate">{help || airportName(value) || (freeText ? 'Type a city, country or airport' : 'Type a city or an airport')}</p>}
    </div>
  )
}
