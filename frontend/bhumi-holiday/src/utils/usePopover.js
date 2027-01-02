import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const GAP = 4
const EDGE = 8

/**
 * Keeps a calendar beside the button that opened it, and closes it on a click elsewhere.
 *
 * @param {boolean} open
 * @param {React.RefObject} trigger   the button
 * @param {React.RefObject} pop       the calendar
 * @param {(button: DOMRect) => {width: number, height: number}} sizeFor  how large the calendar gets
 * @param {() => void} onOutside      a click elsewhere. The focus goes where the click was
 * @returns style for the calendar, which is `position: fixed`
 */
export default function usePopover({ open, trigger, pop, sizeFor, onOutside }) {
  const [pos, setPos] = useState({ top: 200, left: 0, width: 280 })
  const latest = useRef({})
  latest.current = { sizeFor, onOutside }

  const place = () => {
    if (!trigger.current) return
    const r = trigger.current.getBoundingClientRect()
    const { width, height } = latest.current.sizeFor(r)
    const left = Math.max(EDGE, Math.min(r.left, window.innerWidth - width - EDGE))
    const fitsBelow = r.bottom + GAP + height <= window.innerHeight
    const fitsAbove = r.top - GAP - height >= 0
    // Opens upwards when the bottom of the screen would cut the calendar off. On a screen too low for
    // either, it covers the button instead of losing its last weeks.
    if (fitsBelow)      setPos({ top: r.bottom + GAP, left, width })
    else if (fitsAbove) setPos({ bottom: window.innerHeight - r.top + GAP, left, width })
    else                setPos({ top: Math.max(EDGE, window.innerHeight - height - EDGE), left, width })
  }

  // Before the calendar is painted, and while the page scrolls or changes its size
  useLayoutEffect(() => {
    if (!open) return undefined
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (!trigger.current?.contains(e.target) && !pop.current?.contains(e.target)) latest.current.onOutside()
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, trigger, pop])

  return { position: 'fixed', ...pos }
}

/** Keeps Tab inside an open calendar. */
export function trapTab(e, container) {
  const items = [...container.querySelectorAll('button:not([disabled]):not([tabindex="-1"])')]
  const edge = e.shiftKey ? items[0] : items.at(-1)
  if (document.activeElement !== edge) return
  e.preventDefault()
  ;(e.shiftKey ? items.at(-1) : items[0]).focus()
}
