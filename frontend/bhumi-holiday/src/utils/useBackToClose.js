import { useEffect, useRef } from 'react'

/** Waits to take the extra entry away. Shared, because one dialog can take the place of another at once. */
let leaving = 0

/**
 * Lets the phone's Back close something that is open on the page (a dialog, the second step of a form)
 * instead of leaving the page. It adds one entry to the browser history while `open` is true.
 *
 * @param {boolean} open
 * @param {() => void} onBack  closes it
 */
export default function useBackToClose(open, onBack) {
  const back = useRef(onBack)
  useEffect(() => { back.current = onBack })

  useEffect(() => {
    if (!open) return undefined
    clearTimeout(leaving) // the next dialog uses the entry of the one that has just closed
    // Everything the router keeps in the entry stays, so that it sees the same page.
    if (!window.history.state?.overlay) window.history.pushState({ ...window.history.state, overlay: true }, '')
    const onPop = () => back.current()
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      // Closed by a button: take the extra entry away again. Not when a link has already left the page.
      leaving = setTimeout(() => { if (window.history.state?.overlay) window.history.back() }, 0)
    }
  }, [open])
}
