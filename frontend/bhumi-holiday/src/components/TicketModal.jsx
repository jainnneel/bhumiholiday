import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../store/AuthContext'
import { ticketAPI, isSignInExpired } from '../services/api'
import { stopsText } from '../utils/flightUtils'
import { rupeesText } from '../utils/enquiry'
import Dialog from './Dialog'
import FormField from './FormField'
import Notice from './Notice'

/**
 * Makes an e-ticket for a flight, as an admin. Downloading and emailing both save it to the account of
 * the email address, so the name and the address start empty: they belong to the customer, not to us.
 */
export default function TicketModal({ flight, onClose }) {
  const { logout } = useAuth()
  const navigate   = useNavigate()

  const adults   = parseInt(flight.adult)    || 0
  const children = parseInt(flight.child)    || 0
  const infants  = parseInt(flight.infrants) || 0
  const totalPassengers = Math.max(1, adults + children + infants)

  // The ticket (here and in the PDF) charges price − discount. The search card's fare
  // (dicPerPerson) already has the coupon taken off, so the price must start from the fare
  // before the coupon (perPerson), or the discount is taken off twice.
  const grossPerPerson = Math.round(parseFloat(flight.perPerson) || parseFloat(flight.dicPerPerson) || 0)
  const netPerPerson   = Math.round(parseFloat(flight.dicPerPerson) || grossPerPerson)
  const discountPerPerson = flight.hasPersonDiscount
    ? Math.max(0, grossPerPerson - netPerPerson)
    : 0

  const [passengerNames,         setPassengerNames]         = useState(() => Array(totalPassengers).fill(''))
  const [email,                  setEmail]                  = useState('')
  const [pnr,                    setPnr]                    = useState('')
  const [pricePerPerson,         setPricePerPerson]         = useState(String(grossPerPerson))
  const [showPricingInformation, setShowPricingInformation] = useState(true)
  const [discountAmount,         setDiscountAmount]         = useState(discountPerPerson.toFixed(2))
  const [loadingDownload,        setLoadingDownload]        = useState(false)
  const [loadingEmail,           setLoadingEmail]           = useState(false)
  const [errors,                 setErrors]                 = useState({})

  const isbusy = loadingDownload || loadingEmail

  const paxLabel = (idx) => {
    if (idx < adults)            return `Adult ${idx + 1}`
    if (idx < adults + children) return `Child ${idx - adults + 1}`
    return `Infant ${idx - adults - children + 1}`
  }

  const updateName = (idx, val) =>
    setPassengerNames(prev => prev.map((n, i) => i === idx ? val : n))

  const buildDto = () => ({
    flightName:            flight.flightName,
    flightLabel:           flight.airlineInfo,
    route:                 `${flight.fromc} \u2192 ${flight.toc}`,
    date:                  flight.ticketDate,
    time:                  flight.fromTime,
    arrivalTime:           flight.toTime || '',
    duration:              `${flight.duration}, ${stopsText(flight.stops).toLowerCase()}`,
    fromCity:              flight.from  || '',
    toCity:                flight.to    || '',
    fromIata:              flight.fromc || '',
    toIata:                flight.toc   || '',
    pricePerPerson:        parseFloat(pricePerPerson) || 0,
    passengerNames:        passengerNames.map(n => n.trim()),
    adults,
    children,
    infants,
    email:                 email.trim(),
    pnr:                   pnr.trim().toUpperCase(),
    includeCompanyDetails: true,
    showPricingInformation,
    discountAmount:        parseFloat(discountAmount) || 0,
    totalPassengers,
    logoUrl:               window.location.origin + '/logo.jpeg',
  })

  const validate = () => {
    const found = {}
    if (!email.trim()) found.email = 'Enter the email of the customer'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = 'Enter a valid email address'
    if (!pnr.trim()) found.pnr = 'Enter the PNR from the airline'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) document.getElementById(`ticket-${first}`)?.focus()
    return !first
  }

  const handleFailure = (err, message) => {
    if (!isSignInExpired(err)) { toast.error(message); return }
    toast.error('Please sign in again to get your ticket.')
    logout()
    navigate('/login')
  }

  const handleDownload = async () => {
    if (!validate()) return
    setLoadingDownload(true)
    try {
      const res = await ticketAPI.downloadTicket(buildDto())
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `E-Ticket_${flight.fromc}-${flight.toc}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Ticket created and downloaded')
      onClose()
    } catch (err) {
      handleFailure(err, 'The ticket was not created. Please try again.')
    } finally {
      setLoadingDownload(false)
    }
  }

  const handleEmail = async () => {
    if (!validate()) return
    setLoadingEmail(true)
    try {
      await ticketAPI.emailTicket(buildDto())
      toast.success(`Ticket created and emailed to ${email.trim()}`)
      onClose()
    } catch (err) {
      handleFailure(err, 'The ticket was not sent. Please try again.')
    } finally {
      setLoadingEmail(false)
    }
  }

  const field = (key) => ({
    id: `ticket-${key}`,
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `ticket-${key}-error` : undefined,
    className: 'field field-sm',
  })
  const clear = (key) => setErrors(({ [key]: _, ...rest }) => rest)
  const price    = parseFloat(pricePerPerson) || 0
  const discount = parseFloat(discountAmount) || 0
  const unnamed  = passengerNames.flatMap((name, i) => (name.trim() ? [] : [i + 1]))
  const started  = unnamed.length < totalPassengers || pnr.trim() || email.trim() // no warning on an untouched form

  return (
    <Dialog title="Create e-ticket" onClose={onClose} closeLabel="Close ticket form" busy={isbusy}
      footer={(
        <div className="flex flex-col sm:flex-row gap-3">
          <button type="button" onClick={handleEmail} disabled={isbusy} className="btn btn-primary btn-sm flex-1">
            {loadingEmail ? 'Sending' : 'Create and email'}
          </button>
          <button type="button" onClick={handleDownload} disabled={isbusy} className="btn btn-secondary btn-sm flex-1">
            {loadingDownload ? 'Creating' : 'Create and download'}
          </button>
        </div>
      )}>
      <p className="font-semibold">{flight.airlineInfo}</p>
      <p className="text-sm text-ink-2">
        {flight.formattedDate}, {flight.fromc} {flight.fromTime} to {flight.toc} {flight.toTime}, {flight.duration}.{' '}
        {totalPassengers} {totalPassengers === 1 ? 'passenger' : 'passengers'}
      </p>

      <div className="space-y-5 mt-6">
        <fieldset>
          <legend className="label">Passenger names, as on the photo ID</legend>
          <div className="space-y-2">
            {passengerNames.map((name, idx) => (
              <div key={idx} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2">
                <span className="text-sm text-ink-2">{paxLabel(idx)}</span>
                <input type="text" aria-label={`Name of ${paxLabel(idx).toLowerCase()}`} value={name} autoComplete="off"
                  onChange={(e) => updateName(idx, e.target.value)} className="field field-sm" />
              </div>
            ))}
          </div>
          {unnamed.length > 0 && started && (
            <Notice tone="wait" role="status" className="mt-3">
              The ticket prints {unnamed.map((n) => `"Passenger ${n}"`).join(', ')} where the name is empty.
            </Notice>
          )}
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5 items-start">
          <FormField id="ticket-email" label="Customer's email" error={errors.email} help="The ticket appears in their account.">
            <input {...field('email')} type="email" autoComplete="off" value={email} onChange={(e) => { setEmail(e.target.value); clear('email') }} />
          </FormField>
          <FormField id="ticket-pnr" label="PNR" error={errors.pnr}>
            <input {...field('pnr')} type="text" autoComplete="off" value={pnr} maxLength={12}
              onChange={(e) => { setPnr(e.target.value.toUpperCase()); clear('pnr') }} />
          </FormField>
          <FormField id="ticket-price" label="Price per person, ₹">
            <input {...field('price')} type="number" min="0" value={pricePerPerson} onChange={(e) => setPricePerPerson(e.target.value)} />
          </FormField>
          <FormField id="ticket-discount" label="Discount per person, ₹">
            <input {...field('discount')} type="number" min="0" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} />
          </FormField>
        </div>

        <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
          <input id="ticket-pricing" type="checkbox" checked={showPricingInformation} onChange={(e) => setShowPricingInformation(e.target.checked)} className="check !mt-0" />
          Show the price on the ticket
        </label>

        {showPricingInformation && (
          <dl className="rows text-sm">
            <div className="flex justify-between py-2"><dt>Price per person</dt><dd>{rupeesText(price)}</dd></div>
            {discount > 0 && <div className="flex justify-between py-2"><dt>Discount per person</dt><dd>less {rupeesText(discount)}</dd></div>}
            <div className="flex justify-between py-2 text-base font-semibold"><dt>Total for {totalPassengers}</dt><dd>{rupeesText((price - discount) * totalPassengers)}</dd></div>
          </dl>
        )}
      </div>
    </Dialog>
  )
}
