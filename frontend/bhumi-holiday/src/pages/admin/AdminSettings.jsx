import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import FormField from '../../components/FormField'
import { adminAPI, siteSettingsAPI } from '../../services/api'
import { useUpdateSiteSettings } from '../../store/SiteSettingsContext'
import { BUSINESS_HOURS } from '../../utils/constants'
import usePageMeta from '../../utils/usePageMeta'
import { showAdminError } from './adminMessages'

const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 sm:p-6'

const dayText = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
  timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
})

export default function AdminSettings() {
  usePageMeta({ title: 'Settings', path: '/admin/settings', description: 'Settings', noindex: true })
  const updateWebsite = useUpdateSiteSettings()
  const [form, setForm] = useState(null) // { replyMinutes: '30', holidays: [...], trainsEnabled }
  const [failed, setFailed] = useState(false)
  const [day, setDay] = useState('')
  const [saving, setSaving] = useState(false)

  const show = (settings) => setForm({ ...settings, replyMinutes: String(settings.replyMinutes) })

  useEffect(() => {
    siteSettingsAPI.get().then(({ data }) => show(data)).catch(() => setFailed(true))
  }, [])

  if (failed) return <p role="alert" className="text-sm text-red-700 dark:text-red-400">Could not load the settings. Reload the page to try again.</p>
  if (!form) return <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>

  const minutes = Number(form.replyMinutes)
  const badMinutes = !/^\d+$/.test(form.replyMinutes) || minutes < 5 || minutes > 240

  const addDay = () => {
    if (!day) return
    setForm({ ...form, holidays: [...new Set([...form.holidays, day])].sort() })
    setDay('')
  }

  const save = async (e) => {
    e.preventDefault()
    if (badMinutes) return
    setSaving(true)
    try {
      const { data } = await adminAPI.saveSettings({ ...form, replyMinutes: minutes })
      show(data)
      updateWebsite(data)
      toast.success('Saved. The website shows it now.')
    } catch (err) {
      showAdminError(err, 'Not saved. Please try again.')
    }
    setSaving(false)
  }

  return (
    <form onSubmit={save} className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-black text-gray-900 dark:text-white">Settings</h1>

      <section className={cardCls}>
        <FormField id="replyMinutes" label="Reply time in minutes" error={badMinutes ? 'Enter a number from 5 to 240' : ''}
          help="What the website promises during office hours.">
          <input id="replyMinutes" inputMode="numeric" maxLength={3} value={form.replyMinutes}
            aria-invalid={badMinutes} aria-describedby={badMinutes ? 'replyMinutes-error' : 'replyMinutes-help'}
            onChange={(e) => setForm({ ...form, replyMinutes: e.target.value })} className="input-premium !w-32" />
        </FormField>
      </section>

      <section className={cardCls}>
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Holidays</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">On these days the website says we reply when the office opens next.</p>
        <div className="flex gap-2">
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} aria-label="Holiday to add"
            className="input-premium !w-auto dark:[color-scheme:dark]" />
          <button type="button" onClick={addDay} disabled={!day} className="btn-secondary !py-2 !px-4 text-sm disabled:opacity-40">Add day</button>
        </div>
        {form.holidays.length > 0 && (
          <ul className="mt-4 divide-y divide-gray-100 dark:divide-gray-700">
            {form.holidays.map((iso) => (
              <li key={iso} className="flex items-center justify-between py-2 text-sm text-gray-900 dark:text-gray-100">
                {dayText(iso)}
                <button type="button" onClick={() => setForm({ ...form, holidays: form.holidays.filter((d) => d !== iso) })}
                  aria-label={`Remove ${dayText(iso)}`} className="text-sm font-semibold text-red-700 dark:text-red-400 px-2 py-1">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={cardCls}>
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" checked={form.trainsEnabled} onChange={(e) => setForm({ ...form, trainsEnabled: e.target.checked })}
            className="w-5 h-5 flex-shrink-0 accent-brand-600" />
          <span>
            <span className="block text-sm font-semibold text-gray-900 dark:text-white">Show train messages</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              The homepage, services and enquiry form then say that we check trains too.
            </span>
          </span>
        </label>
      </section>

      <section className={cardCls}>
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Office hours</h2>
        <dl className="text-sm space-y-1">
          {BUSINESS_HOURS.map(({ label, text }) => (
            <div key={label} className="flex gap-4">
              <dt className="w-36 text-gray-600 dark:text-gray-300">{label}</dt>
              <dd className="font-medium text-gray-900 dark:text-white">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">To change these, ask your developer. Google reads them too.</p>
      </section>

      <button type="submit" disabled={saving || badMinutes} className="btn-primary w-full sm:w-auto">{saving ? 'Saving' : 'Save settings'}</button>
    </form>
  )
}
