import { useState } from 'react'
import FormField from '../../components/FormField'
import { hasLetter, rupeesText } from '../../utils/enquiry'
import { airportCity, arrivalText, stopsText, travellersText } from '../../utils/flightUtils'
import useDialog from '../../utils/useDialog'

/** Last look at a flight before it is requested, with the names we need for the ticket. */
export default function ReviewBooking({ flight, fare, search, sending, onSend, onClose }) {
  const dialogRef = useDialog(onClose)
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
    <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="review-title" onSubmit={submit} noValidate
        className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain p-6 outline-none">
        <h2 id="review-title" className="text-xl font-bold text-gray-900 dark:text-white">Check your request</h2>
        <p className="font-semibold text-gray-900 dark:text-white mt-3">{airportCity(search.from)} to {airportCity(search.to)}</p>
        <p className="text-sm text-gray-700 dark:text-gray-200">
          {flight.airlineInfo}<br />
          {flight.formattedDate}, {flight.fromc} {flight.fromTime} to {flight.toc} {arrivalText(flight)}<br />
          {flight.duration}, {stopsText(flight.stops).toLowerCase()}. {travellersText(adults, children)}
        </p>
        <p className="text-2xl font-black text-gray-900 dark:text-white mt-3">{rupeesText(fare.agentPrice)}</p>
        {fare.discount > 0 && (
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {rupeesText(fare.price)} less {rupeesText(fare.discount)}. This reserves one use of your coupon {fare.couponCode}.
          </p>
        )}

        <h3 className="text-sm font-bold text-gray-900 dark:text-white mt-5">Passenger names</h3>
        <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 mb-3">Full names, exactly as on the photo ID.</p>
        <div className="space-y-3">
          {names.map((name, i) => (
            <FormField key={i} id={`passenger-${i}`} label={labelOf(i)} error={errors[i]}>
              <input id={`passenger-${i}`} value={name} onChange={(e) => change(i, e.target.value)} maxLength={100} autoComplete="off"
                aria-invalid={!!errors[i]} aria-describedby={errors[i] ? `passenger-${i}-error` : undefined}
                className={`input-premium !py-2.5 ${errors[i] ? '!border-red-500' : ''}`} />
            </FormField>
          ))}
        </div>

        <div className="flex gap-3 mt-6">
          <button type="button" onClick={onClose} className="btn-secondary !px-5 text-sm">Back</button>
          <button type="submit" disabled={sending} className="btn-primary flex-1 !px-4 text-sm">{sending ? 'Sending' : 'Send booking request'}</button>
        </div>
      </form>
    </div>
  )
}
