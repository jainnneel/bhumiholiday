import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import FormField from '../../components/FormField'
import Notice from '../../components/Notice'
import { adminAPI } from '../../services/api'
import useUnsavedWarning from '../../utils/useUnsavedWarning'
import { showAdminError } from './adminMessages'
import SaveRow from './SaveRow'

const FIELDS = [
  { key: 'maxFlightPercent',  label: 'Flights, most % off',  min: 0, max: 100 },
  { key: 'maxHotelPercent',   label: 'Hotels, most % off',   min: 0, max: 100 },
  { key: 'maxPackagePercent', label: 'Packages, most % off', min: 0, max: 100 },
  { key: 'minProfit',         label: 'Least profit, ₹',      min: 0, max: 9999999, optional: true },
  { key: 'fareMinutes',       label: 'Fare holds, minutes',  min: 5, max: 240, whole: true },
  { key: 'enquiryHours',      label: 'We answer in, hours',  min: 1, max: 168, whole: true },
]

const isBad = ({ key, min, max, optional, whole }, form) => {
  const text = form[key].trim()
  if (!text) return !optional
  return !(whole ? /^\d+$/ : /^\d+(\.\d{1,2})?$/).test(text) || Number(text) < min || Number(text) > max
}

const toForm = (settings) => Object.fromEntries(FIELDS.map(({ key }) => [key, settings[key] === null ? '' : String(Number(settings[key]))]))

/** Limits for agent discounts. A form of its own, saved apart from the website settings. */
export default function AgencySettings() {
  const [form, setForm] = useState(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState('') // the form as the server has it, for noticing changes
  const unsaved = !!form && JSON.stringify(form) !== saved
  useUnsavedWarning(unsaved)

  const show = (settings) => { const shown = toForm(settings); setForm(shown); setSaved(JSON.stringify(shown)) }
  useEffect(() => { adminAPI.agencySettings().then(({ data }) => show(data)).catch(() => setFailed(true)) }, [])

  if (failed) return <Notice tone="error" role="alert">Could not load the agent settings. Reload the page to try again.</Notice>
  if (!form) return null

  const bad = FIELDS.filter((field) => isBad(field, form))

  const save = async (e) => {
    e.preventDefault()
    if (bad.length) return
    setSaving(true)
    try {
      const { data } = await adminAPI.saveAgencySettings(
        Object.fromEntries(FIELDS.map(({ key }) => [key, form[key].trim() ? Number(form[key]) : null])))
      show(data)
      toast.success('Agent settings saved')
    } catch (err) {
      showAdminError(err, 'Not saved. Please try again.')
    }
    setSaving(false)
  }

  return (
    <form onSubmit={save} noValidate>
      <h2 className="head-3">Travel agents</h2>
      <p className="text-ink-2 mt-2 mb-5">
        No agent coupon can take more off than these percentages. 0 switches discounts off. You get a warning when a booking with a known cost earns less than the least profit.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5 items-start">
        {FIELDS.map((field) => {
          const wrong = isBad(field, form)
          return (
            <FormField key={field.key} id={`agency-${field.key}`} label={field.label} error={wrong ? `From ${field.min} to ${field.max}` : ''}>
              <input id={`agency-${field.key}`} inputMode="decimal" maxLength={10} value={form[field.key]} placeholder={field.optional ? 'No warning' : ''}
                aria-invalid={wrong} aria-describedby={wrong ? `agency-${field.key}-error` : undefined}
                onChange={(e) => setForm({ ...form, [field.key]: e.target.value })} className="field field-sm" />
            </FormField>
          )
        })}
      </div>
      <SaveRow saving={saving} disabled={saving || bad.length > 0} unsaved={unsaved} label="Save agent settings" />
    </form>
  )
}
