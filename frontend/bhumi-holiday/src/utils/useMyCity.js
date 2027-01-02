import { useCallback, useEffect, useRef, useState } from 'react'
import { nearestCity } from './nearestCity'

/** A rough position is enough for a city, comes faster, and may be up to an hour old. */
const OPTIONS = { enableHighAccuracy: false, timeout: 10_000, maximumAge: 3_600_000 }

/**
 * Finds the city the visitor is in, or the nearest one with an airport.
 *
 * Asks the browser only after a tap, because a question on arrival gets refused, and browsers remember
 * that. Someone who has allowed it before gets their city as soon as the page opens.
 *
 * @param {(airport: string, asked: boolean) => void} onFound  `asked` is false when nobody tapped
 * @returns {{state: 'idle'|'finding'|'found'|'refused'|'unknown', find: () => void}}
 */
export default function useMyCity(onFound) {
  const [state, setState] = useState('idle')
  const found = useRef(onFound)
  useEffect(() => { found.current = onFound })

  const locate = useCallback((asked) => {
    const fail = (next) => setState(asked ? next : 'idle')
    if (!navigator.geolocation) { fail('unknown'); return }
    if (asked) setState('finding')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const airport = nearestCity(coords.latitude, coords.longitude)
        if (!airport) { fail('unknown'); return }
        setState('found')
        found.current(airport, asked)
      },
      (error) => fail(error.code === error.PERMISSION_DENIED ? 'refused' : 'unknown'),
      OPTIONS,
    )
  }, [])

  useEffect(() => {
    let current = true
    navigator.permissions?.query({ name: 'geolocation' })
      .then((permission) => { if (current && permission.state === 'granted') locate(false) })
      .catch(() => {}) // an older browser that cannot say: then the button is there
    return () => { current = false }
  }, [locate])

  return { state, find: () => locate(true) }
}
