import { useState } from 'react'
import FormField from '../../components/FormField'

const SERVICES = [
  { value: 'HOTEL',   label: 'Hotel' },
  { value: 'PACKAGE', label: 'Holiday package' },
  { value: 'FLIGHT',  label: 'Flight outside India' },
]

/** Asks for a rate the live search does not have. */
export default function RateRequestForm({ initial = {}, saving, onSend, onClose }) {
  const [form, setForm] = useState({ service: 'HOTEL', trip: '', details: '', travellers: '2', ...initial })
  const [errors, setErrors] = useState({})

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }

  const submit = (e) => {
    e.preventDefault()
    const found = {}
    if (!form.trip.trim())    found.trip = 'Enter the city or country'
    if (!form.details.trim()) found.details = 'Enter the dates and what you need'
    if (!/^[1-9]\d{0,2}$/.test(form.travellers.trim())) found.travellers = 'Enter a number from 1 to 999'
    setErrors(found)
    if (Object.keys(found).length) return
    onSend({ service: form.service, trip: form.trip.trim(), details: form.details.trim(), travellers: Number(form.travellers) })
  }

  const cls = (key) => `input-premium ${errors[key] ? '!border-red-500' : ''}`

  return (
    <form onSubmit={submit} noValidate className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 sm:p-5 space-y-4">
      <h2 className="font-bold text-gray-900 dark:text-white">Ask for a rate</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FormField id="rate-service" label="What for?">
          <select id="rate-service" value={form.service} onChange={set('service')} className="input-premium">
            {SERVICES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </FormField>
        <FormField id="rate-trip" label="Where?" error={errors.trip}>
          <input id="rate-trip" maxLength={200} value={form.trip} onChange={set('trip')} placeholder="City or country" className={cls('trip')} />
        </FormField>
        <FormField id="rate-travellers" label="Travellers" error={errors.travellers}>
          <input id="rate-travellers" inputMode="numeric" maxLength={3} value={form.travellers} onChange={set('travellers')} className={cls('travellers')} />
        </FormField>
      </div>
      <FormField id="rate-details" label="Dates and wishes" error={errors.details}>
        <textarea id="rate-details" rows={3} maxLength={2000} value={form.details} onChange={set('details')}
          placeholder="e.g. 12 to 15 March, 4 star near the beach, 2 rooms, breakfast" className={cls('details')} />
      </FormField>
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary !py-2.5 text-sm">{saving ? 'Sending' : 'Send request'}</button>
        <button type="button" onClick={onClose} className="btn-ghost text-sm">Cancel</button>
      </div>
    </form>
  )
}
