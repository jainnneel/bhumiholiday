import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import FormField from '../../components/FormField'
import Notice from '../../components/Notice'
import { adminAPI, siteSettingsAPI } from '../../services/api'
import { useUpdateSiteSettings } from '../../store/SiteSettingsContext'
import { BUSINESS_HOURS } from '../../utils/constants'
import usePageMeta from '../../utils/usePageMeta'
import useUnsavedWarning from '../../utils/useUnsavedWarning'
import AgencySettings from './AgencySettings'
import SaveRow from './SaveRow'
import { showAdminError } from './adminMessages'

const dayText = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
  timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
})

export default function AdminSettings() {
  usePageMeta({ title: 'Settings', path: '/admin/settings', description: 'Settings', noindex: true })
  return (
    <>
      <h1 className="head-app mb-6">Settings</h1>
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 items-start">
        <WebsiteSettings />
        <AgencySettings />
      </div>
    </>
  )
}

/** What visitors see. Saved apart from the limits for agents. */
function WebsiteSettings() {
  const updateWebsite = useUpdateSiteSettings()
  const [form, setForm] = useState(null) // { replyMinutes: '30', holidays: [...], trainsEnabled }
  const [failed, setFailed] = useState(false)
  const [day, setDay] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState('') // the form as the server has it, for noticing changes
  const unsaved = !!form && JSON.stringify(form) !== saved
  useUnsavedWarning(unsaved)

  const show = (settings) => {
    const shown = { ...settings, replyMinutes: String(settings.replyMinutes) }
    setForm(shown)
    setSaved(JSON.stringify(shown))
  }

  useEffect(() => {
    siteSettingsAPI.get().then(({ data }) => show(data)).catch(() => setFailed(true))
  }, [])

  if (failed) return <Notice tone="error" role="alert">Could not load the settings. Reload the page to try again.</Notice>
  if (!form) return <p className="text-ink-2">Loading</p>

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
    <form onSubmit={save}>
      <h2 className="head-3">Website</h2>
      <div className="rows mt-4">
        <div className="py-5">
          <FormField id="replyMinutes" label="Reply time in minutes" error={badMinutes ? 'Enter a number from 5 to 240' : ''}
            help="What the website promises during office hours.">
            <input id="replyMinutes" inputMode="numeric" maxLength={3} value={form.replyMinutes}
              aria-invalid={badMinutes} aria-describedby={badMinutes ? 'replyMinutes-error' : 'replyMinutes-help'}
              onChange={(e) => setForm({ ...form, replyMinutes: e.target.value })} className="field field-sm !w-32" />
          </FormField>
        </div>

        <section className="py-5">
          <h3 className="font-semibold">Holidays</h3>
          <p className="help mb-3">On these days the website says we reply when the office opens next.</p>
          <div className="flex flex-wrap gap-2">
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} aria-label="Holiday to add" className="field field-sm !w-auto dark:[color-scheme:dark]" />
            <button type="button" onClick={addDay} disabled={!day} className="btn btn-secondary btn-sm">Add day</button>
          </div>
          {form.holidays.length > 0 && (
            <ul className="mt-3 divide-y divide-line">
              {form.holidays.map((iso) => (
                <li key={iso} className="flex items-center justify-between gap-4 py-1">
                  {dayText(iso)}
                  <button type="button" onClick={() => setForm({ ...form, holidays: form.holidays.filter((d) => d !== iso) })}
                    className="min-h-[44px] px-2 text-sm font-semibold text-error underline underline-offset-2">
                    Remove<span className="sr-only"> {dayText(iso)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <label className="flex items-start gap-3 cursor-pointer py-5">
          <input type="checkbox" checked={form.trainsEnabled} onChange={(e) => setForm({ ...form, trainsEnabled: e.target.checked })} className="check" />
          <span>
            <span className="block font-semibold">Show train messages</span>
            <span className="block help">The homepage, services and enquiry form then say that we check trains too.</span>
          </span>
        </label>

        <section className="py-5">
          <h3 className="font-semibold mb-2">Office hours</h3>
          <dl>
            {BUSINESS_HOURS.map(({ label, text }) => (
              <div key={label} className="grid grid-cols-[9rem_minmax(0,1fr)] gap-4 py-0.5"><dt className="text-ink-2">{label}</dt><dd>{text}</dd></div>
            ))}
          </dl>
          <p className="help mt-2">To change these, ask your developer. Google reads them too.</p>
        </section>
      </div>
      <SaveRow saving={saving} disabled={saving || badMinutes} unsaved={unsaved} label="Save settings" />
    </form>
  )
}
