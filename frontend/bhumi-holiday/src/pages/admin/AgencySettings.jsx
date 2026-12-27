import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import FormField from '../../components/FormField'
import { adminAPI } from '../../services/api'
import { showAdminError } from './adminMessages'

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

  useEffect(() => { adminAPI.agencySettings().then(({ data }) => setForm(toForm(data))).catch(() => setFailed(true)) }, [])

  if (failed) return <p role="alert" className="text-sm text-red-700 dark:text-red-400">Could not load the agent settings.</p>
  if (!form) return null

  const bad = FIELDS.filter((field) => isBad(field, form))

  const save = async (e) => {
    e.preventDefault()
    if (bad.length) return
    setSaving(true)
    try {
      const { data } = await adminAPI.saveAgencySettings(
        Object.fromEntries(FIELDS.map(({ key }) => [key, form[key].trim() ? Number(form[key]) : null])))
      setForm(toForm(data))
      toast.success('Agent settings saved')
    } catch (err) {
      showAdminError(err, 'Not saved. Please try again.')
    }
    setSaving(false)
  }

  return (
    <form onSubmit={save} noValidate className="max-w-2xl mt-8 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 sm:p-6">
      <h2 className="font-bold text-gray-900 dark:text-white">Travel agents</h2>
      <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 mb-4">
        No agent coupon can take more off than these percentages. 0 switches discounts off. You get a warning when a booking with a known cost earns less than the least profit.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {FIELDS.map((field) => (
          <FormField key={field.key} id={`agency-${field.key}`} label={field.label} error={isBad(field, form) ? `From ${field.min} to ${field.max}` : ''}>
            <input id={`agency-${field.key}`} inputMode="decimal" maxLength={10} value={form[field.key]} placeholder={field.optional ? 'No warning' : ''}
              onChange={(e) => setForm({ ...form, [field.key]: e.target.value })} className="input-premium" />
          </FormField>
        ))}
      </div>
      <button type="submit" disabled={saving || bad.length > 0} className="btn-primary !py-2.5 text-sm mt-5">{saving ? 'Saving' : 'Save agent settings'}</button>
    </form>
  )
}
