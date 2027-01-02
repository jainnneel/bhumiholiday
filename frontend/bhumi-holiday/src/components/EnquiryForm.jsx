import { useState } from 'react'
import { Link } from 'react-router-dom'
import Choice from './Choice'
import FormField from './FormField'
import LeadResult from './LeadResult'
import { useAuth } from '../store/AuthContext'
import { useReplyTime, useSiteSettings } from '../store/SiteSettingsContext'
import useBackToClose from '../utils/useBackToClose'
import useHydrated from '../utils/useHydrated'
import useSaveLead from '../utils/useSaveLead'
import { CONSENT_TEXT, PHONE_ERROR, SAME_PLACE_ERROR, hasLetter, monthText, nextMonths, phoneDigits, rupees, samePlace } from '../utils/enquiry'
import { buildEnquiryMessage } from '../utils/whatsappMessage'

const NOT_SURE = 'not-sure'
const AMOUNT_ERROR = 'Enter an amount in rupees, such as 45000'

const EMPTY = {
  hasQuote: null, from: 'Ahmedabad', to: null, month: '', quotedPrice: '', travellers: '', budget: '',
  checkTrains: false, name: null, phone: null, consent: false, tripReference: '',
}

function tripErrors({ hasQuote, from, to, month, quotedPrice, travellers, budget }) {
  const errors = {}
  if (hasQuote === null)  errors.hasQuote = 'Choose Yes or No'
  if (!hasLetter(from))   errors.from = 'Enter the city you leave from'
  if (!hasLetter(to))     errors.to = 'Enter where you want to go'
  else if (samePlace(from, to)) errors.to = SAME_PLACE_ERROR
  if (!month)             errors.month = 'Choose a month, or "Not sure yet"'
  if (hasQuote === true && Number.isNaN(rupees(quotedPrice)))  errors.quotedPrice = AMOUNT_ERROR
  if (hasQuote === false && Number.isNaN(rupees(budget)))      errors.budget = AMOUNT_ERROR
  if (hasQuote === false && travellers.trim() && !/^[1-9]\d{0,2}$/.test(travellers.trim())) {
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

/**
 * The enquiry form of the homepage and /check-my-quote. Two short steps: the trip, then who to
 * reply to. The lead is saved before WhatsApp is offered.
 *
 * @param {string}  source         HOMEPAGE, CHECK_MY_QUOTE or PACKAGE
 * @param {string}  [packageSlug]  the package page the visitor came from
 * @param {string}  [destination]  filled in to start with
 * @param {boolean} [withQuote]    starts with "Yes, I have a quote"
 */
export default function EnquiryForm({ source, packageSlug, destination = '', withQuote = false }) {
  const { user } = useAuth()
  const { trainsEnabled } = useSiteSettings()
  const reply = useReplyTime()
  const lead = useSaveLead()
  const months = useHydrated() ? nextMonths() : [] // not in the static HTML, which would go out of date

  const [form, setForm] = useState({ ...EMPTY, hasQuote: withQuote ? true : null })
  const [step, setStep] = useState(1)
  const [errors, setErrors] = useState({})

  // Null means untouched, so a link or an account can still fill these in after the page loads.
  const values = {
    ...form,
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
    hasQuote:    values.hasQuote,
    from:        values.from.trim(),
    to:          values.to.trim(),
    travelMonth: values.month === NOT_SURE ? null : values.month,
    quotedPrice: values.hasQuote ? rupees(values.quotedPrice) : null,
    travellers:  !values.hasQuote && values.travellers.trim() ? Number(values.travellers) : null,
    budget:      values.hasQuote ? null : rupees(values.budget),
    checkTrains: trainsEnabled && values.checkTrains,
  }

  const send = () => lead.save({
    ...trip,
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
      <LeadResult
        lead={{
          ...lead,
          reset: () => { setForm({ ...EMPTY, name: form.name, phone: form.phone, hasQuote: withQuote ? true : null }); setStep(1); lead.reset() },
        }}
        hasQuote={trip.hasQuote}
        onRetry={send}
        message={(number) => buildEnquiryMessage({ ...trip, number, name: values.name.trim() })}
      />
    )
  }

  const helpFor = ['quotedPrice', 'phone'] // the fields with a line of help below them
  const field = (key, props) => ({
    id: `enquiry-${key}`,
    value: values[key],
    onChange: (e) => set(key, e.target.value),
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `enquiry-${key}-error` : helpFor.includes(key) ? `enquiry-${key}-help` : undefined,
    className: 'field',
    ...props,
  })

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <p className="help">Step {step} of 2</p>

      {step === 1 ? (
        <>
          <Choice legend="Do you already have a quote?" name="enquiry-hasQuote" options={[[true, 'Yes'], [false, 'No']]}
            value={values.hasQuote} onChange={(value) => set('hasQuote', value)}
            error={errors.hasQuote} errorId="enquiry-hasQuote-error" idOf={(value) => (value ? 'enquiry-hasQuote' : undefined)} />

          <div className="grid grid-cols-2 gap-4 items-start">
            <FormField id="enquiry-from" label="Travelling from" error={errors.from}>
              <input {...field('from', { maxLength: 120, autoComplete: 'off' })} />
            </FormField>
            <FormField id="enquiry-to" label="Destination" error={errors.to}>
              <input {...field('to', { maxLength: 120, autoComplete: 'off', placeholder: 'City or country' })} />
            </FormField>
          </div>

          <FormField id="enquiry-month" label="Travel month" error={errors.month}>
            <select {...field('month')}>
              <option value="">Choose a month</option>
              {months.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              <option value={NOT_SURE}>Not sure yet</option>
            </select>
          </FormField>

          {values.hasQuote === true && (
            <FormField id="enquiry-quotedPrice" label="Quoted price in ₹ (optional)" error={errors.quotedPrice}
              help="We'll try to offer a better price for the same trip.">
              <input {...field('quotedPrice', { inputMode: 'decimal', maxLength: 15, placeholder: 'e.g. 1,85,000' })} />
            </FormField>
          )}

          {values.hasQuote === false && (
            <div className="grid grid-cols-2 gap-4 items-start">
              <FormField id="enquiry-travellers" label="Travellers (optional)" error={errors.travellers}>
                <input {...field('travellers', { inputMode: 'numeric', maxLength: 3, placeholder: 'e.g. 4' })} />
              </FormField>
              <FormField id="enquiry-budget" label="Budget in ₹ (optional)" error={errors.budget}>
                <input {...field('budget', { inputMode: 'decimal', maxLength: 15, placeholder: 'e.g. 60,000' })} />
              </FormField>
            </div>
          )}

          {trainsEnabled && (
            <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
              <input type="checkbox" checked={values.checkTrains} onChange={(e) => set('checkTrains', e.target.checked)} className="check !mt-0" />
              Check train options too (trips within India)
            </label>
          )}

          <button type="submit" className="btn btn-primary w-full">Continue</button>
        </>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4 border-y border-line py-3.5">
            <p className="min-w-0">
              <span className="block font-semibold break-words">{trip.from} to {trip.to}</span>
              <span className="text-sm text-ink-2">{trip.travelMonth ? monthText(trip.travelMonth) : 'Month not sure yet'}</span>
            </p>
            <button type="button" onClick={backToTrip} className="link tap flex-shrink-0">Change</button>
          </div>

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
            <p className="help mt-2">Free. No payment. No account needed.</p>
          </div>
        </>
      )}
    </form>
  )
}
