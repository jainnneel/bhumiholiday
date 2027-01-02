import { useState } from 'react'
import { Link } from 'react-router-dom'
import AirportInput from './AirportInput'
import DateRangePicker from './DateRangePicker'
import FormField from './FormField'
import LeadResult from './LeadResult'
import QuoteTabs from './QuoteTabs'
import StartCityInput from './StartCityInput'
import { useAuth } from '../store/AuthContext'
import { useReplyTime, useSiteSettings } from '../store/SiteSettingsContext'
import { ORIGIN } from '../utils/flightRoutes'
import { airportShort, isoDateInDays, localIsoDate } from '../utils/flightUtils'
import useBackToClose from '../utils/useBackToClose'
import useHydrated from '../utils/useHydrated'
import useSaveLead from '../utils/useSaveLead'
import { CONSENT_TEXT, PHONE_ERROR, SAME_PLACE_ERROR, datesText, hasLetter, phoneDigits, rupees, samePlace } from '../utils/enquiry'
import { buildEnquiryMessage } from '../utils/whatsappMessage'

const AMOUNT_ERROR = 'Enter an amount in rupees, such as 45000'

/** How far ahead a trip can start. Airlines sell about a year ahead. */
const DAYS_AHEAD = 365

const EMPTY = {
  from: null, to: null, startDate: '', endDate: '', datesOpen: false, quotedPrice: '', travellers: '', budget: '',
  checkTrains: false, name: null, phone: null, consent: false, tripReference: '',
}

function tripErrors({ hasQuote, from, to, startDate, datesOpen, quotedPrice, travellers, budget }) {
  const errors = {}
  if (!hasLetter(from))   errors.from = 'Enter the city you leave from'
  if (!hasLetter(to))     errors.to = 'Enter where you want to go'
  else if (samePlace(from, to)) errors.to = SAME_PLACE_ERROR
  if (!datesOpen && !startDate) errors.startDate = 'Choose a departure date, or tick the box below'
  else if (!datesOpen && startDate < localIsoDate()) errors.startDate = 'Choose today or a later date'
  if (hasQuote && Number.isNaN(rupees(quotedPrice)))  errors.quotedPrice = AMOUNT_ERROR
  if (!hasQuote && Number.isNaN(rupees(budget)))      errors.budget = AMOUNT_ERROR
  if (!hasQuote && travellers.trim() && !/^[1-9]\d{0,2}$/.test(travellers.trim())) {
    errors.travellers = 'Enter a number from 1 to 999'
  }
  return errors
}

function contactErrors({ name, phone, consent }) {
  const errors = {}
  if (!hasLetter(name))     errors.name = 'Enter your name'
  if (!phoneDigits(phone))  errors.phone = PHONE_ERROR
  if (!consent)             errors.consent = 'Tick this so that we can reply to you'
  return errors
}

/** "12 Jan 2027 to 18 Jan 2027, quote of ₹1,85,000": the trip of step 1 in one line, above step 2. */
function tripSummary({ hasQuote, quotedPrice, travellers, budget }, { startDate, endDate }) {
  const money = (amount) => `₹${amount.toLocaleString('en-IN')}`
  return [
    startDate ? datesText(startDate, endDate) : 'Dates not sure yet',
    hasQuote && (quotedPrice ? `quote of ${money(quotedPrice)}` : 'you have a quote'),
    travellers && `${travellers} ${travellers === 1 ? 'traveller' : 'travellers'}`,
    budget && `budget ${money(budget)}`,
  ].filter(Boolean).join(', ')
}

/**
 * The enquiry form of the homepage and /check-my-quote. Two short steps: the trip, then who to
 * reply to. The lead is saved before WhatsApp is offered.
 *
 * @param {string}  source         HOMEPAGE, CHECK_MY_QUOTE or PACKAGE
 * @param {string}  [packageSlug]  the package page the visitor came from
 * @param {string}  [destination]  filled in to start with
 * @param {boolean} hasQuote       the chosen tab. The page keeps it, because what stands beside the form depends on it
 * @param {(hasQuote: boolean) => void} onHasQuoteChange
 */
export default function EnquiryForm({ source, packageSlug, destination = '', hasQuote, onHasQuoteChange }) {
  const { user } = useAuth()
  const { trainsEnabled } = useSiteSettings()
  const reply = useReplyTime()
  const lead = useSaveLead()
  const hydrated = useHydrated() // no dates in the static HTML: they would be those of the last deploy

  const [form, setForm] = useState(EMPTY)
  const [step, setStep] = useState(1)
  const [errors, setErrors] = useState({})

  // Null means untouched, so a link or an account can still fill these in after the page loads.
  const values = {
    ...form,
    hasQuote,
    from:  form.from  ?? ORIGIN.airport,
    to:    form.to    ?? destination,
    name:  form.name  ?? [user?.firstName, user?.lastName].filter(Boolean).join(' '),
    phone: form.phone ?? user?.phone ?? '',
  }

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }

  const stopAt = (found) => {
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) document.getElementById(`enquiry-${first}`)?.focus()
    return !!first
  }

  const trip = {
    hasQuote,
    from:        airportShort(values.from).trim(), // what the field shows: "Surat (STV)", or the typed place
    to:          airportShort(values.to).trim(),
    quotedPrice: hasQuote ? rupees(values.quotedPrice) : null,
    travellers:  !hasQuote && values.travellers.trim() ? Number(values.travellers) : null,
    budget:      hasQuote ? null : rupees(values.budget),
    checkTrains: trainsEnabled && values.checkTrains,
  }
  const dates = values.datesOpen ? { startDate: '', endDate: '' } : { startDate: values.startDate, endDate: values.endDate }

  const send = () => lead.save({
    ...trip,
    travelMonth: dates.startDate.slice(0, 7) || null,
    details: dates.startDate ? `Travel dates: ${datesText(dates.startDate, dates.endDate)}` : null, // the lead itself has only a month
    source,
    packageSlug: packageSlug || null,
    name: values.name.trim(),
    phone: values.phone.trim(),
    consent: values.consent,
    consentText: CONSENT_TEXT,
    tripReference: values.tripReference,
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (step === 1) {
      if (!stopAt(tripErrors(values))) setStep(2)
    } else if (!stopAt(contactErrors(values))) {
      send()
    }
  }

  const { status } = lead.state
  const sent = status === 'saved' || status === 'failed'
  const backToTrip = () => { setErrors({}); setStep(1) }
  useBackToClose(step === 2 && !sent, backToTrip)

  if (sent) {
    return (
      <div className="form-body">
        <LeadResult
          lead={{
            ...lead,
            reset: () => { setForm({ ...EMPTY, from: form.from, name: form.name, phone: form.phone }); setStep(1); lead.reset() },
          }}
          hasQuote={hasQuote}
          onRetry={send}
          message={(number) => buildEnquiryMessage({ ...trip, ...dates, number, name: values.name.trim() })}
        />
      </div>
    )
  }

  const helpFor = ['quotedPrice', 'travellers', 'budget', 'phone'] // the fields with a line of help below them
  const field = (key, props) => ({
    id: `enquiry-${key}`,
    value: values[key],
    onChange: (e) => set(key, e.target.value),
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `enquiry-${key}-error` : helpFor.includes(key) ? `enquiry-${key}-help` : undefined,
    className: 'field',
    ...props,
  })

  if (step === 1) {
    return (
      <form onSubmit={handleSubmit} noValidate>
        <QuoteTabs value={hasQuote} onChange={onHasQuoteChange} />

        <div className="form-body space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5 items-start">
            <StartCityInput id="enquiry-from" label="Travelling from" plain value={values.from} untouched={form.from === null}
              error={errors.from} onChange={(value) => set('from', value)} />
            <AirportInput id="enquiry-to" field="to" label="Destination" freeText plain value={values.to} error={errors.to}
              onChange={(value) => set('to', value)} placeholder="City or country, e.g. Goa" />
          </div>

          <div className="space-y-2">
            {!values.datesOpen && (
              <DateRangePicker startId="enquiry-startDate" endId="enquiry-endDate" start={values.startDate} end={values.endDate} startError={errors.startDate}
                min={hydrated ? localIsoDate() : ''} max={hydrated ? isoDateInDays(DAYS_AHEAD) : ''}
                onChange={({ start, end }) => { set('startDate', start); set('endDate', end) }} />
            )}
            <label className="flex items-center gap-3 cursor-pointer min-h-[44px] -mb-2">
              <input id="enquiry-datesOpen" type="checkbox" checked={values.datesOpen} className="check !mt-0"
                onChange={(e) => { set('datesOpen', e.target.checked); setErrors(({ startDate: _, ...rest }) => rest) }} />
              I do not know my dates yet
            </label>
          </div>

          {/* The one row that differs. Equally high for both tabs, so that the button stays where it is. */}
          <div key={hasQuote} className="fade-in">
            {hasQuote ? (
              <FormField id="enquiry-quotedPrice" label="Quoted price, ₹ (optional)" error={errors.quotedPrice}
                help="Next, send us the quote on WhatsApp.">
                <input {...field('quotedPrice', { inputMode: 'decimal', maxLength: 15, placeholder: 'e.g. 1,85,000' })} />
              </FormField>
            ) : (
              <div className="grid grid-cols-2 gap-4 items-start">
                <FormField id="enquiry-travellers" label="Travellers (optional)" error={errors.travellers} help="Adults and children">
                  <input {...field('travellers', { inputMode: 'numeric', maxLength: 3, placeholder: 'e.g. 4' })} />
                </FormField>
                <FormField id="enquiry-budget" label="Budget, ₹ (optional)" error={errors.budget} help="For everyone">
                  <input {...field('budget', { inputMode: 'decimal', maxLength: 15, placeholder: 'e.g. 60,000' })} />
                </FormField>
              </div>
            )}
          </div>

          {trainsEnabled && (
            <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
              <input type="checkbox" checked={values.checkTrains} onChange={(e) => set('checkTrains', e.target.checked)} className="check !mt-0" />
              Check train options too (trips within India)
            </label>
          )}

          <div>
            <button type="submit" className="btn btn-primary w-full">Continue</button>
            <p className="help mt-2">Step 1 of 2. Next: where we reply to you.</p>
          </div>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* In the place of the tabs, and as high as they are */}
      <div className="form-strip flex items-center justify-between gap-4">
        <p className="min-w-0">
          <span className="block text-lg font-semibold break-words">{trip.from} to {trip.to}</span>
          <span className="block text-sm text-ink-2">{tripSummary(trip, dates)}</span>
        </p>
        <button type="button" onClick={backToTrip} className="link tap flex-shrink-0">Change</button>
      </div>

      <div className="form-body space-y-5">
        <FormField id="enquiry-name" label="Your name" error={errors.name}>
          <input {...field('name', { autoComplete: 'name', maxLength: 100, autoFocus: true })} />
        </FormField>

        <FormField id="enquiry-phone" label="WhatsApp number" error={errors.phone} help="We'll use this only to reply about your trip.">
          <input {...field('phone', { type: 'tel', autoComplete: 'tel', maxLength: 25, placeholder: '10-digit mobile number' })} />
        </FormField>

        <div>
          <label className="flex items-start gap-3 cursor-pointer">
            <input id="enquiry-consent" type="checkbox" checked={values.consent} onChange={(e) => set('consent', e.target.checked)}
              aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'enquiry-consent-error' : undefined} className="check" />
            <span>{CONSENT_TEXT}</span>
          </label>
          {errors.consent && <p id="enquiry-consent-error" className="text-sm text-error mt-1.5">{errors.consent}</p>}
          <p className="help mt-2">
            See our <Link to="/privacy" target="_blank" className="underline">privacy policy</Link>.
          </p>
        </div>

        {/* Only programs see and fill this one. */}
        <div aria-hidden="true" className="absolute w-px h-px overflow-hidden opacity-0 pointer-events-none">
          <label htmlFor="enquiry-tripReference">Leave this empty</label>
          <input id="enquiry-tripReference" tabIndex={-1} autoComplete="off" value={values.tripReference}
            onChange={(e) => set('tripReference', e.target.value)} />
        </div>

        <div>
          <button type="submit" disabled={status === 'saving'} className="btn btn-primary w-full">
            {status === 'saving'
              ? <><i className="fas fa-circle-notch fa-spin" />Sending</>
              : reply?.fast ? `Get a reply ${reply.by.replace('within', 'in')}` : 'Send my trip details'}
          </button>
          {reply && !reply.fast && <p className="font-semibold mt-3">We&apos;ll reply {reply.by}.</p>}
          <p className="help mt-2">Step 2 of 2. Free, and no payment now.</p>
        </div>
      </div>
    </form>
  )
}
