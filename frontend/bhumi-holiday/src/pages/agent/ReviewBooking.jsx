import { useState } from 'react'
import Dialog from '../../components/Dialog'
import FormField from '../../components/FormField'
import { hasLetter, rupeesText } from '../../utils/enquiry'
import { airportCity, arrivalText, stopsText, travellersText } from '../../utils/flightUtils'

/** Last look at a flight before it is requested, with the names we need for the ticket. */
export default function ReviewBooking({ flight, fare, search, sending, onSend, onClose }) {
  const { adults, children } = search
  const [names, setNames] = useState(() => Array(adults + children).fill(''))
  const [errors, setErrors] = useState({}) // by position

  const labelOf = (i) => (i < adults ? `Adult ${i + 1}` : `Child ${i - adults + 1}`)

  const change = (i, text) => {
    setNames(names.map((name, j) => (i === j ? text : name)))
    setErrors(({ [i]: _, ...rest }) => rest)
  }

  const submit = (e) => {
    e.preventDefault()
    const found = Object.fromEntries(names.flatMap((name, i) => (hasLetter(name) ? [] : [[i, 'Enter the full name']])))
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) document.getElementById(`passenger-${first}`)?.focus()
    else onSend(names.map((name) => name.trim()))
  }

  return (
    <Dialog title="Check your request" onClose={onClose} busy={sending}
      footer={(
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={sending} className="btn btn-secondary btn-sm">Back</button>
          <button type="submit" form="review-form" disabled={sending} className="btn btn-primary btn-sm flex-1">{sending ? 'Sending' : 'Send request'}</button>
        </div>
      )}>
      <p className="font-semibold">{airportCity(search.from)} to {airportCity(search.to)}</p>
      <p className="text-sm text-ink-2">
        {flight.airlineInfo}<br />
        {flight.formattedDate}, {flight.fromc} {flight.fromTime} to {flight.toc} {arrivalText(flight)}<br />
        {flight.duration}, {stopsText(flight.stops).toLowerCase()}. {travellersText(adults, children)}
      </p>
      <p className="text-3xl font-semibold mt-3">{rupeesText(fare.agentPrice)}</p>
      {fare.discount > 0 && (
        <p className="text-sm text-ink-2">
          {rupeesText(fare.price)} less {rupeesText(fare.discount)}. This reserves one use of your coupon {fare.couponCode}.
        </p>
      )}

      <form id="review-form" onSubmit={submit} noValidate className="mt-6">
        <h3 className="font-semibold">Passenger names</h3>
        <p className="help mb-3">Full names, exactly as on the photo ID.</p>
        <div className="space-y-3">
          {names.map((name, i) => (
            <FormField key={i} id={`passenger-${i}`} label={labelOf(i)} error={errors[i]}>
              <input id={`passenger-${i}`} value={name} onChange={(e) => change(i, e.target.value)} maxLength={100} autoComplete="off"
                aria-invalid={!!errors[i]} aria-describedby={errors[i] ? `passenger-${i}-error` : undefined} className="field field-sm" />
            </FormField>
          ))}
        </div>
      </form>
    </Dialog>
  )
}
