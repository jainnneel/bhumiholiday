import { useState } from 'react'
import { Link } from 'react-router-dom'
import AirportInput from '../components/AirportInput'
import Choice from '../components/Choice'
import PageHeader from '../components/PageHeader'
import CustomDatePicker from '../components/CustomDatePicker'
import DateRangePicker from '../components/DateRangePicker'
import Field from '../components/FormField'
import LeadResult from '../components/LeadResult'
import SiteFrame from '../components/SiteFrame'
import SpokenText from '../components/SpokenText'
import StartCityInput from '../components/StartCityInput'
import { useReplyTime } from '../store/SiteSettingsContext'
import usePageMeta from '../utils/usePageMeta'
import useHydrated from '../utils/useHydrated'
import { PAGES } from '../utils/pageMeta'
import { ORIGIN } from '../utils/flightRoutes'
import { airportShort, formatIsoDate, localIsoDate } from '../utils/flightUtils'
import { PHONE_ERROR, SAME_PLACE_ERROR, SEND_NOTICE, hasLetter, phoneDigits, samePlace } from '../utils/enquiry'
import useSaveLead from '../utils/useSaveLead'
import { buildGroupMessage } from '../utils/whatsappMessage'

const OCCASIONS = ['Wedding', 'Family or friends', 'Company', 'School or college', 'Pilgrimage', 'Other']

const STEPS = [
  { title: 'Tell us the trip',  text: 'Fill in the form. We save it, so you do not have to write it twice.' },
  { title: 'Get one quote',     text: 'We look for seats for everyone and reply with the options.' },
  { title: 'Approve and pay',   text: 'You see the fare rules and charges first. Nothing is booked until you say yes.' },
  { title: 'Get the tickets',   text: 'We need each name exactly as on the traveller’s photo ID.' },
]

const TIPS = 'dates you could move by a day or two, guests who start from a different city, children and infants with their ages, and extra baggage such as wedding clothes or samples'

const EMPTY = {
  occasion: '', from: null, to: '', departDate: '', returnDate: '',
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

export default function GroupQuotePage(theme) {
  usePageMeta(PAGES.group)
  // Empty in the static HTML, which would otherwise keep the date of the last deploy.
  const today = useHydrated() ? localIsoDate() : ''

  const [form,     setForm]     = useState(EMPTY) // `from` is null while untouched
  const [isReturn, setIsReturn] = useState(true)
  const [errors,   setErrors]   = useState({})
  const lead = useSaveLead()
  const reply = useReplyTime()

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }

  const from = form.from ?? ORIGIN.airport

  const handleSubmit = (e) => {
    e.preventDefault()
    const found = validate({ ...form, from }, isReturn)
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
    from: airportShort(from).trim(), to: airportShort(form.to).trim(), // what the fields show: "Goa (GOI)", or the typed place
    travellers: form.travellers.trim(),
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
      className="field"
      {...props}
    />
  )

  return (
    <SiteFrame {...theme}>
      <PageHeader
        title="Group and wedding flights"
        intro="One quote for the whole party. Tell us the route, dates and number of travellers, and our team replies on WhatsApp."
      />

      <div className="wrap py-12 lg:py-20 grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-20">
        <section>
          <h2 className="head-2 mb-8">Get a group quote</h2>
          {status === 'saved' || status === 'failed' ? (
            <LeadResult
              lead={{ ...lead, reset: () => { setForm({ ...EMPTY, from: form.from }); lead.reset() } }}
              onRetry={send}
              message={(number) => buildGroupMessage({ ...trip, number })}
            />
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5 items-start">
                <Field id="group-occasion" label="What is the trip for?" error={errors.occasion}>
                  <select id="group-occasion" value={form.occasion} onChange={(e) => set('occasion', e.target.value)}
                    aria-invalid={!!errors.occasion} aria-describedby={errors.occasion ? 'group-occasion-error' : undefined} className="field">
                    <option value="">Choose</option>
                    {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </Field>
                <Field id="group-travellers" label="Number of travellers" error={errors.travellers}>
                  {input('travellers', { inputMode: 'numeric', placeholder: 'e.g. 25' })}
                </Field>
                <StartCityInput id="group-from" label="From" value={from} untouched={form.from === null}
                  error={errors.from} onChange={(value) => set('from', value)} />
                <AirportInput id="group-to" field="to" label="To" freeText value={form.to} error={errors.to}
                  onChange={(value) => set('to', value)} placeholder="City, in India or abroad" />
              </div>

              <Choice legend="Trip" name="group-trip" options={[[true, 'Return'], [false, 'One way']]} value={isReturn} onChange={setIsReturn} />

              {isReturn ? (
                <DateRangePicker startId="group-departDate" endId="group-returnDate" start={form.departDate} end={form.returnDate}
                  startError={errors.departDate} endError={errors.returnDate} endRequired min={today}
                  onChange={({ start, end }) => { set('departDate', start); set('returnDate', end) }} />
              ) : (
                <Field id="group-departDate" label="Departure date" error={errors.departDate}>
                  <CustomDatePicker id="group-departDate" label="Departure date" value={form.departDate} onChange={(day) => set('departDate', day)}
                    placeholder="Choose a date" min={today} invalid={!!errors.departDate}
                    describedBy={errors.departDate ? 'group-departDate-error' : undefined} />
                </Field>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5 items-start">
                <Field id="group-name" label="Your name" error={errors.name}>
                  {input('name', { autoComplete: 'name' })}
                </Field>
                <Field id="group-mobile" label="Mobile number" error={errors.mobile}>
                  {input('mobile', { type: 'tel', autoComplete: 'tel', placeholder: '10-digit mobile number' })}
                </Field>
              </div>

              <Field id="group-notes" label="Anything else? (optional)" help={`Worth adding: ${TIPS}.`}>
                <SpokenText id="group-notes" rows={3} maxLength={1500} value={form.notes} onChange={(text) => set('notes', text)}
                  aria-describedby="group-notes-help" placeholder="e.g. 5 guests join from Mumbai" />
              </Field>

              <div>
                <button type="submit" disabled={status === 'saving'} className="btn btn-primary w-full">
                  {status === 'saving' ? <><i className="fas fa-circle-notch fa-spin" />Sending</> : 'Get my group quote'}
                </button>
                {reply && <p className="font-semibold mt-3">We&apos;ll reply {reply.by}.</p>}
                <p className="help mt-2">
                  {SEND_NOTICE} <Link to="/privacy" target="_blank" className="underline">Privacy policy</Link>
                </p>
              </div>
            </form>
          )}
        </section>

        <section>
          <h2 className="head-3 mb-5">How it works</h2>
          <ol className="rows">
            {STEPS.map(({ title, text }, i) => (
              <li key={title} className="py-5">
                <h3 className="text-lg font-semibold">{i + 1}. {title}</h3>
                <p className="text-ink-2 mt-1">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </SiteFrame>
  )
}
