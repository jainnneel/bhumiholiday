import { useSyncExternalStore } from 'react'

const query = () => window.matchMedia('(min-width: 1024px)')
const subscribe = (onChange) => { const q = query(); q.addEventListener('change', onChange); return () => q.removeEventListener('change', onChange) }

/** True from 1024 px on, where a list has room for the open record beside it. */
export default function useWide() {
  return useSyncExternalStore(subscribe, () => query().matches, () => false)
}
