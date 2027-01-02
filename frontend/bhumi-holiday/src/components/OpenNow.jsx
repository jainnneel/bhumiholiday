import { useOfficeStatus } from '../store/SiteSettingsContext'

/** "Open now, until 8:00 pm". Nothing until the holidays are known, so that it is never wrong. */
export default function OpenNow({ className = '' }) {
  const status = useOfficeStatus()
  return status && <span className={className}>{status.text}</span>
}
