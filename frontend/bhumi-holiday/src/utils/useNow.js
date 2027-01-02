import { useEffect, useState } from 'react'

/**
 * The current moment in milliseconds, renewed while the page is open.
 *
 * @param {boolean} [active]  false stops the clock
 * @param {number} [every]    milliseconds
 */
export default function useNow(active = true, every = 20_000) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!active) return undefined
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, every)
    // Phones pause timers in the background, so an old tab would still show this morning's promise.
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick) }
  }, [active, every])

  return now
}
