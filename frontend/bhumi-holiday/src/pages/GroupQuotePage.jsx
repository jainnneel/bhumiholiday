import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import CustomDatePicker from '../components/CustomDatePicker'
import Field from '../components/FormField'
import LeadResult from '../components/LeadResult'
import usePageMeta from '../utils/usePageMeta'
import useHydrated from '../utils/useHydrated'
import { PAGES } from '../utils/pageMeta'
import { formatIsoDate, localIsoDate } from '../utils/flightUtils'
import { PHONE_ERROR, SAME_PLACE_ERROR, SEND_NOTICE, hasLetter, phoneDigits, samePlace } from '../utils/enquiry'
import useSaveLead from '../utils/useSaveLead'
import { buildGroupMessage } from '../utils/whatsappMessage'

const cardCls  = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm'
const h2Cls    = 'text-xl sm:text-2xl font-black text-gray-900 dark:text-white mb-4'
const labelCls = 'block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5'

const OCCASIONS = ['Wedding', 'Family or friends', 'Company', 'School or college', 'Pilgrimage', 'Other']

const STEPS = [
  { title: 'Tell us the trip',  text: 'Fill in the form. We save it, so you do not have to write it twice.' },
  { title: 'Get one quote',     text: 'We look for seats for everyone and reply with the options.' },
  { title: 'Approve and pay',   text: 'You see the fare rules and charges first. Nothing is booked until you say yes.' },
  { title: 'Get the tickets',   text: 'We need each name exactly as on the traveller’s photo ID.' },
]

const TIPS = [
  'Dates you could move by a day or two',
  'Guests who start from a different city',
  'Children and infants, with their ages',
  'Extra baggage, such as wedding clothes or samples',
]

const EMPTY = {
  occasion: '', from: 'Ahmedabad', to: '', departDate: '', returnDate: '',
  travellers: '', name: '', mobile: '', notes: '',
}

/** In the order of the fields on the page, because the focus goes to the first one that is wrong. */
function validate(form, isReturn) {
  const errors = {}
  if (!form.occasion) errors.occasion = 'Choose what the trip is for'
  if (!/^\d{1,3}$/.test(form.travellers.trim()) || Number(form.travellers) < 2) {
    errors.travellers = 'Enter the number of travellers, from 2 to 999'
  }
  if (!hasLetter(form.from)) errors.from = 'Enter the city you leave from'
  if (!hasLetter(form.to))   errors.to   = 'Enter the city you fly to'
  else if (samePlace(form.from, form.to)) errors.to = SAME_PLACE_ERROR
  if (!form.departDate)  errors.departDate = 'Choose a departure date'
  if (isReturn && !form.returnDate) errors.returnDate = 'Choose a return date, or pick One way'
  else if (isReturn && form.departDate && form.returnDate < form.departDate) {
    errors.returnDate = 'The return date is before the departure date'
  }
  if (!hasLetter(form.name)) errors.name = 'Enter your name'
  if (!phoneDigits(form.mobile)) errors.mobile = PHONE_ERROR
  return errors
}

export default function GroupQuotePage({ darkMode, setDarkMode }) {
  usePageMeta(PAGES.group)
  // Empty in the static HTML, which would otherwise keep the date of the last deploy.
  const today = useHydrated() ? localIsoDate() : ''

  const [form,     setForm]     = useState(EMPTY)
  const [isReturn, setIsReturn] = useState(true)
  const [errors,   setErrors]   = useState({})
  const lead = useSaveLead()

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const found = validate(form, isReturn)
    setErrors(found)
    const firstWrong = Object.keys(found)[0]
    if (firstWrong) {
      const field = document.getElementById(`group-${firstWrong}`)
      field?.focus({ preventScroll: true })
      field?.scrollIntoView({ block: 'center' })
      return
    }
    send()
  }

  const trip = {
    ...form,
    from: form.from.trim(), to: form.to.trim(), travellers: form.travellers.trim(),
    name: form.name.trim(), mobile: form.mobile.trim(), notes: form.notes.trim(),
    returnDate: isReturn ? form.returnDate : '',
  }

  const send = () => lead.save({
    source: 'GROUP_BOOKING',
    from: trip.from,
    to: trip.to,
    travelMonth: trip.departDate.slice(0, 7),
    travellers: Number(trip.travellers),
    checkTrains: false,
    name: trip.name,
    phone: trip.mobile,
    details: [
      `Occasion: ${trip.occasion}`,
      `Departure: ${formatIsoDate(trip.departDate)}`,
      `Return: ${trip.returnDate ? formatIsoDate(trip.returnDate) : 'One way'}`,
      ...(trip.notes ? [`Notes: ${trip.notes}`] : []),
    ].join('\n'),
    consent: true,
    consentText: SEND_NOTICE,
  })

  const { status } = lead.state

  const input = (key, props = {}) => (
    <input
      id={`group-${key}`}
      value={form[key]}
      onChange={(e) => set(key, e.target.value)}
      aria-invalid={!!errors[key]}
      aria-describedby={errors[key] ? `group-${key}-error` : undefined}
      maxLength={120}
      className={`input-premium ${errors[key] ? '!border-red-500' : ''}`}
      {...props}
    />
  )

  const date = (key, label) => ({
    id: `group-${key}`,
    label,
    value: form[key],
    onChange: (day) => set(key, day),
    placeholder: 'Choose a date',
    invalid: !!errors[key],
    describedBy: errors[key] ? `group-${key}-error` : undefined,
  })

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <PageHeader
        title="Group and wedding flights"
        intro="One quote for the whole party. Tell us the route, dates and number of travellers, and our team replies on WhatsApp."
      />

      <main id="content" className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 -mt-8 pb-16 space-y-10">
        <section className={`${cardCls} shadow-xl p-6 sm:p-8`}>
          <h2 className={h2Cls}>Get a group quote</h2>
          {status === 'saved' || status === 'failed' ? (
            <LeadResult
              lead={{ ...lead, reset: () => { setForm(EMPTY); lead.reset() } }}
              onRetry={send}
              message={(number) => buildGroupMessage({ ...trip, number })}
            />
          ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field id="group-occasion" label="What is the trip for?" error={errors.occasion}>
                <select id="group-occasion" value={form.occasion} onChange={(e) => set('occasion', e.target.value)}
                  aria-invalid={!!errors.occasion} aria-describedby={errors.occasion ? 'group-occasion-error' : undefined}
                  className={`input-premium ${errors.occasion ? '!border-red-500' : ''}`}>
                  <option value="">Choose</option>
                  {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field id="group-travellers" label="Number of travellers" error={errors.travellers}>
                {input('travellers', { inputMode: 'numeric', placeholder: 'e.g. 25' })}
              </Field>
              <Field id="group-from" label="From" error={errors.from}>
                {input('from', { placeholder: 'City' })}
              </Field>
              <Field id="group-to" label="To" error={errors.to}>
                {input('to', { placeholder: 'City, in India or abroad' })}
              </Field>
            </div>

            <fieldset>
              <legend className={labelCls}>Trip</legend>
              <div className="flex gap-6">
                {[[true, 'Return'], [false, 'One way']].map(([value, text]) => (
                  <label key={text} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer py-3 -my-2">
                    <input type="radio" name="group-trip" checked={isReturn === value} onChange={() => setIsReturn(value)} className="w-4 h-4 accent-brand-600" />
                    {text}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field id="group-departDate" label="Departure date" error={errors.departDate}>
                <CustomDatePicker {...date('departDate', 'Departure date')} min={today} />
              </Field>
              {isReturn && (
                <Field id="group-returnDate" label="Return date" error={errors.returnDate}>
                  <CustomDatePicker {...date('returnDate', 'Return date')} min={form.departDate || today} />
                </Field>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field id="group-name" label="Your name" error={errors.name}>
                {input('name', { autoComplete: 'name' })}
              </Field>
              <Field id="group-mobile" label="Mobile number" error={errors.mobile}>
                {input('mobile', { type: 'tel', autoComplete: 'tel', placeholder: '10-digit mobile number' })}
              </Field>
            </div>

            <Field id="group-notes" label="Anything else? (optional)">
              <textarea id="group-notes" rows={3} maxLength={1500} value={form.notes} onChange={(e) => set('notes', e.target.value)}
                placeholder="e.g. 5 guests join from Mumbai" className="input-premium" />
            </Field>

            <button type="submit" disabled={status === 'saving'} className="btn-primary w-full py-3.5 text-base">
              {status === 'saving' ? <><i className="fas fa-circle-notch fa-spin" />Sending</> : 'Get my group quote'}
            </button>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              {SEND_NOTICE} <Link to="/privacy" target="_blank" className="underline">Privacy policy</Link>
            </p>
          </form>
          )}
        </section>

        <section>
          <h2 className={h2Cls}>How it works</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STEPS.map(({ title, text }, i) => (
              <li key={title} className={`${cardCls} p-5`}>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-brand-600 text-white text-sm font-bold mb-3" aria-hidden="true">{i + 1}</span>
                <h3 className="font-bold text-gray-900 dark:text-white mb-1">{title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={`${cardCls} p-6 sm:p-8`}>
          <h2 className={h2Cls}>Worth adding to your message</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {TIPS.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
        </section>
      </main>

      <Footer />
    </div>
  )
}
