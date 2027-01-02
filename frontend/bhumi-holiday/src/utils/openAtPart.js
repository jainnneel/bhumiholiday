/** What people do when they want to go elsewhere. */
const MOVES = ['wheel', 'touchstart', 'pointerdown', 'keydown']
/** Fonts, office hours and prices can still move the page this long after it has opened. */
const SETTLES_WITHIN = 3000

/** True after a reload or Back: the browser then returns to where the visitor was. */
function isReturning() {
  const [visit] = performance.getEntriesByType('navigation')
  return !!visit && visit.type !== 'navigate'
}

/**
 * For a page that is opened or reloaded with one of its parts in the address, such as /#enquiry: shows that
 * part, and keeps it in place while the page settles or until the visitor moves.
 *
 * The browser does this too, but too early: the part is not there yet or still moves, and after a reload
 * it goes back to where the visitor was, which can be the top.
 *
 * @param {HTMLElement} part
 */
export default function openAtPart(part) {
  const show = () => { if (part.isConnected) part.scrollIntoView({ behavior: 'instant' }) }

  const begin = () => {
    // The visitor was reading elsewhere on the page. At the very top they had only just arrived.
    const isNear = Math.abs(part.getBoundingClientRect().top) < 300
    if (isReturning() && window.scrollY > 10 && !isNear) return
    show()
    const observer = new ResizeObserver(show)
    observer.observe(document.body)
    const stop = () => {
      observer.disconnect()
      MOVES.forEach((name) => window.removeEventListener(name, stop))
    }
    MOVES.forEach((name) => window.addEventListener(name, stop, { passive: true }))
    setTimeout(stop, SETTLES_WITHIN)
  }

  if (document.readyState === 'complete') begin()
  else window.addEventListener('load', () => setTimeout(begin, 0), { once: true }) // after the browser has put its own place back
}
