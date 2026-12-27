import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { siteSettingsAPI } from '../services/api'
import { replyTime } from '../utils/officeHours'

/** Until the settings arrive, and when they cannot: no time promise and nothing about trains. */
const NOT_LOADED = { loaded: false, replyMinutes: null, holidays: [], trainsEnabled: false }

const SiteSettingsContext = createContext(NOT_LOADED)
const UpdateContext = createContext(() => {})

/** What the admin can change without a deploy. See /admin/settings. */
export function SiteSettingsProvider({ children }) {
  const [settings, setSettings] = useState(NOT_LOADED)

  const update = useCallback((data) => {
    if (!(data?.replyMinutes > 0) || !Array.isArray(data.holidays)) return
    setSettings({
      loaded: true,
      replyMinutes: data.replyMinutes,
      holidays: data.holidays,
      trainsEnabled: data.trainsEnabled === true,
    })
  }, [])

  useEffect(() => {
    siteSettingsAPI.get()
      .then(({ data }) => update(data))
      .catch(() => { /* stays as NOT_LOADED, which promises nothing */ })
  }, [update])

  return (
    <UpdateContext.Provider value={update}>
      <SiteSettingsContext.Provider value={settings}>{children}</SiteSettingsContext.Provider>
    </UpdateContext.Provider>
  )
}

export const useSiteSettings = () => useContext(SiteSettingsContext)

/** For the admin page: shows saved settings without a reload. */
export const useUpdateSiteSettings = () => useContext(UpdateContext)

/** The reply time to show right now, or null when we cannot promise one. Moves on with the clock. */
export function useReplyTime() {
  const { loaded, replyMinutes, holidays } = useSiteSettings()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!loaded) return undefined
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 20_000)
    // Phones pause timers in the background, so an old tab would still show this morning's promise.
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick) }
  }, [loaded])

  return useMemo(
    () => (loaded ? replyTime(now, { replyMinutes, holidays }) : null),
    [loaded, now, replyMinutes, holidays],
  )
}
