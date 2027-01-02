import { useEffect } from 'react'

/** Asks before the tab is closed or reloaded while something is not saved yet. */
export default function useUnsavedWarning(unsaved) {
  useEffect(() => {
    if (!unsaved) return undefined
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])
}
