import { useState } from 'react'
import AirportInput from '../../components/AirportInput'
import Dialog from '../../components/Dialog'
import FormField from '../../components/FormField'
import SpokenText from '../../components/SpokenText'
import { SAME_PLACE_ERROR, hasLetter, samePlace } from '../../utils/enquiry'
import { ORIGIN } from '../../utils/flightRoutes'
import { airportCity, cityAndCountry } from '../../utils/flightUtils'

const SERVICES = [
  { value: 'HOTEL',   label: 'Hotel' },
  { value: 'PACKAGE', label: 'Holiday package' },
  { value: 'FLIGHT',  label: 'Flight outside India' },
]

/**
 * Asks for a rate the live search does not have.
 *
 * @param {object} initial      what the form starts with
 * @param {React.ReactNode} [note]  why it opened by itself
 * @param {(form: object) => void} onClose  gets what was typed, so that opening it again brings it back
 */
export default function RateRequestForm({ initial = {}, note, saving, onSend, onClose }) {
  const [form, setForm] = useState({ service: 'HOTEL', city: '', from: ORIGIN.airport, to: '', details: '', travellers: '2', ...initial })
  const [errors, setErrors] = useState({})
  const isFlight = form.service === 'FLIGHT'

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }

  const submit = (e) => {
    e.preventDefault()
    const found = {}
    if (isFlight) {
      if (!hasLetter(form.from)) found.from = 'Enter the city you leave from'
      if (!hasLetter(form.to))   found.to = 'Enter the city you fly to'
      else if (samePlace(form.from, form.to)) found.to = SAME_PLACE_ERROR
    } else if (!hasLetter(form.city)) {
      found.city = 'Enter the city'
    }
    if (!/^[1-9]\d{0,2}$/.test(form.travellers.trim())) found.travellers = 'Enter a number from 1 to 999'
    if (!form.details.trim()) found.details = 'Enter the dates and what you need'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) { document.getElementById(`rate-${first}`)?.focus(); return }
    onSend({
      service: form.service,
      trip: isFlight ? `${airportCity(form.from)} to ${airportCity(form.to)}` : cityAndCountry(form.city),
      details: form.details.trim(),
      travellers: Number(form.travellers),
    })
  }

  const city = (key, label) => (
    <AirportInput id={`rate-${key}`} field={key} label={label} freeText plain value={form[key]} error={errors[key]}
      onChange={set(key)} placeholder="e.g. Goa or Dubai" />
  )

  return (
    <Dialog title="Ask for a rate" onClose={() => onClose(form)} busy={saving}>
      {note && <p className="mb-4">{note}</p>}
      <form onSubmit={submit} noValidate className="space-y-5 pt-1">
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-4 items-start">
          <FormField id="rate-service" label="What for?">
            <select id="rate-service" value={form.service} onChange={(e) => set('service')(e.target.value)} className="field">
              {SERVICES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </FormField>
          <FormField id="rate-travellers" label="Travellers" error={errors.travellers}>
            <input id="rate-travellers" value={form.travellers} onChange={(e) => set('travellers')(e.target.value)} inputMode="numeric" maxLength={3}
              aria-invalid={!!errors.travellers} aria-describedby={errors.travellers ? 'rate-travellers-error' : undefined} className="field" />
          </FormField>
        </div>

        {isFlight
          ? <div className="grid sm:grid-cols-2 gap-x-4 gap-y-5 items-start">{city('from', 'From')}{city('to', 'To')}</div>
          : city('city', 'Which city?')}

        <FormField id="rate-details" label="Dates and wishes" error={errors.details}>
          <SpokenText id="rate-details" value={form.details} onChange={set('details')} rows={3} maxLength={2000}
            aria-invalid={!!errors.details} aria-describedby={errors.details ? 'rate-details-error' : undefined}
            placeholder="e.g. 12 to 15 March, 4 star near the beach, 2 rooms, breakfast" />
        </FormField>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Sending' : 'Send request'}</button>
          <button type="button" onClick={() => onClose(form)} disabled={saving} className="btn btn-ghost">Cancel</button>
        </div>
      </form>
    </Dialog>
  )
}
