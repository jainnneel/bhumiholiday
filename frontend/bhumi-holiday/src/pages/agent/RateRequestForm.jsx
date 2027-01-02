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
    const first = Object.keys(found)[0]
    if (first) { document.getElementById(`rate-${first}`)?.focus(); return }
    onSend({ service: form.service, trip: form.trip.trim(), details: form.details.trim(), travellers: Number(form.travellers) })
  }

  const field = (key) => ({
    id: `rate-${key}`,
    value: form[key],
    onChange: set(key),
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `rate-${key}-error` : undefined,
    className: 'field',
  })

  return (
    <form onSubmit={submit} noValidate className="panel space-y-5">
      <h2 className="head-3">Ask for a rate</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-5 items-start">
        <FormField id="rate-service" label="What for?">
          <select {...field('service')}>
            {SERVICES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </FormField>
        <FormField id="rate-trip" label="Where?" error={errors.trip}>
          <input {...field('trip')} maxLength={200} placeholder="City or country" />
        </FormField>
        <FormField id="rate-travellers" label="Travellers" error={errors.travellers}>
          <input {...field('travellers')} inputMode="numeric" maxLength={3} />
        </FormField>
      </div>
      <FormField id="rate-details" label="Dates and wishes" error={errors.details}>
        <textarea {...field('details')} rows={3} maxLength={2000} placeholder="e.g. 12 to 15 March, 4 star near the beach, 2 rooms, breakfast" />
      </FormField>
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Sending' : 'Send request'}</button>
        <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
      </div>
    </form>
  )
}
