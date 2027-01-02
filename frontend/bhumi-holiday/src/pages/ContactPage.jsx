import { useState } from 'react'
import { Link } from 'react-router-dom'
import BankAccount from '../components/BankAccount'
import FactRows from '../components/FactRows'
import FormField from '../components/FormField'
import LeadResult from '../components/LeadResult'
import PageHeader from '../components/PageHeader'
import SiteFrame from '../components/SiteFrame'
import SplitSection from '../components/SplitSection'
import { useOfficeStatus, useReplyTime, useSiteSettings } from '../store/SiteSettingsContext'
import { BANK_ACCOUNTS } from '../utils/bankAccounts'
import { BRAND, BUSINESS_HOURS, FULL_ADDRESS, waLink, WA_MSG_GENERAL } from '../utils/constants'
import { PHONE_ERROR, SEND_NOTICE, hasLetter, phoneDigits } from '../utils/enquiry'
import useSaveLead from '../utils/useSaveLead'
import { buildContactMessage } from '../utils/whatsappMessage'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

// ── FAQs ───────────────────────────────────────────────────────────────────────
const FAQS = [
  { term: 'Can I book for a group?', text: 'Yes! We specialise in group bookings. WhatsApp us with the route and dates for a custom quote.' },
  { term: 'Do you cover international flights?', text: 'Yes. Send us your cities and dates on WhatsApp, and our team replies with the options.' },
  { term: 'How do I get an invoice for my booking?', text: 'After booking via WhatsApp, our team emails a GST-compliant invoice within one business day.' },
]

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function ContactPage(theme) {
  usePageMeta(PAGES.contact)
  const [form, setForm]       = useState({ name: '', email: '', phone: '', subject: '', message: '' })
  const [errors, setErrors]   = useState({})
  const { loaded, replyMinutes } = useSiteSettings()
  const office = useOfficeStatus()
  const reply = useReplyTime()
  const lead = useSaveLead()
  const { status } = lead.state

  const faqs = [
    {
      term: 'How quickly will I get a response?',
      text: loaded
        ? `On WhatsApp, within ${replyMinutes} minutes during office hours. Outside office hours, soon after we open again.`
        : 'WhatsApp is the fastest way. We reply during our office hours, which are on this page.',
    },
    ...FAQS,
  ]

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    setErrors((er) => { const c = { ...er }; delete c[name]; return c })
  }

  const validateForm = () => {
    const e = {}
    if (!hasLetter(form.name)) e.name   = 'Enter your name'
    if (!form.email.trim())   e.email   = 'Enter your email'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email'
    if (!phoneDigits(form.phone)) e.phone = PHONE_ERROR
    if (!form.message.trim()) e.message = 'Write a message'
    return e
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = validateForm()
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) document.getElementById(`contact-${first}`)?.focus()
    else send()
  }

  const send = () => lead.save({
    source: 'CONTACT',
    checkTrains: false,
    name: form.name.trim(),
    phone: form.phone.trim(),
    email: form.email.trim(),
    details: `Subject: ${form.subject || 'General'}\n\n${form.message.trim()}`,
    consent: true,
    consentText: SEND_NOTICE,
  })

  const field = (name) => ({
    id: `contact-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `contact-${name}-error` : undefined,
    className: 'field',
  })

  return (
    <SiteFrame {...theme}>
      <PageHeader
        title="Get in touch"
        crumb="Contact"
        intro="Questions about flights, bookings or payments? WhatsApp is fastest. You can also call us or write below."
      >
        <div className="flex flex-wrap gap-3 mt-8">
          <a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <i className="fab fa-whatsapp text-xl" />WhatsApp us
          </a>
          <a href={BRAND.phoneTel} className="btn btn-mark">Call us</a>
        </div>
      </PageHeader>

      <div className="wrap py-12 lg:py-20 grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-20">
        <section>
          {status === 'saved' || status === 'failed' ? (
            <LeadResult
              lead={{ ...lead, reset: () => { setForm({ name: '', email: '', phone: '', subject: '', message: '' }); lead.reset() } }}
              resetLabel="Send another message"
              onRetry={send}
              message={(number) => buildContactMessage({ ...form, number })}
            />
          ) : (
            <>
              <h2 className="head-2 mb-8">Send us a message</h2>
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5 items-start">
                  <FormField id="contact-name" label="Full name" error={errors.name}>
                    <input {...field('name')} autoComplete="name" maxLength={100} />
                  </FormField>
                  <FormField id="contact-email" label="Email" error={errors.email}>
                    <input {...field('email')} type="email" autoComplete="email" maxLength={150} />
                  </FormField>
                  <FormField id="contact-phone" label="Phone" error={errors.phone}>
                    <input {...field('phone')} type="tel" placeholder="10-digit mobile number" autoComplete="tel" maxLength={25} />
                  </FormField>
                  <FormField id="contact-subject" label="Subject (optional)">
                    <select {...field('subject')}>
                      <option value="">Choose a topic</option>
                      <option>Flight booking</option>
                      <option>International flights</option>
                      <option>Price question</option>
                      <option>Cancellation or refund</option>
                      <option>Group booking</option>
                      <option>Payment or bank transfer</option>
                      <option>Other</option>
                    </select>
                  </FormField>
                </div>

                <FormField id="contact-message" label="Message" error={errors.message}>
                  <textarea {...field('message')} rows={5} maxLength={2500} placeholder="Travel dates, route and number of passengers, if you know them" />
                </FormField>

                <div>
                  {Object.keys(errors).length > 0 && (
                    <p className="text-error mb-3">
                      Please correct {Object.keys(errors).length} {Object.keys(errors).length > 1 ? 'fields' : 'field'} before sending.
                    </p>
                  )}
                  <button type="submit" disabled={status === 'saving'} className="btn btn-primary w-full">
                    {status === 'saving' ? <><i className="fas fa-circle-notch fa-spin" />Sending</> : 'Send message'}
                  </button>
                  {reply && <p className="font-semibold mt-3">We&apos;ll reply {reply.by}.</p>}
                  <p className="help mt-2">
                    {SEND_NOTICE} <Link to="/privacy" target="_blank" className="underline">Privacy policy</Link>
                  </p>
                </div>
              </form>
            </>
          )}
        </section>

        <div className="space-y-12">
          <section>
            <h2 className="head-3 mb-2">Business hours</h2>
            {office && <p className="font-semibold mb-4">{office.text}</p>}
            <dl className="rows">
              {BUSINESS_HOURS.map(({ label, text }) => (
                <div key={label} className="flex justify-between gap-4 py-3">
                  <dt className="text-ink-2">{label}</dt>
                  <dd className="font-semibold text-right">{text}</dd>
                </div>
              ))}
            </dl>
            {office?.holiday && <p className="mt-4">We are closed {office.holiday}.</p>}
            {loaded && <p className="text-ink-2 mt-2">We reply on WhatsApp within {replyMinutes} minutes during these hours.</p>}
          </section>

          <section>
            <h2 className="head-3 mb-4">Direct contact</h2>
            <dl className="rows">
              <div className="py-3"><dt className="text-sm text-ink-2">Call</dt><dd><a href={BRAND.phoneTel} className="link tap">{BRAND.phoneIntl}</a></dd></div>
              <div className="py-3"><dt className="text-sm text-ink-2">WhatsApp</dt><dd><a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noopener noreferrer" className="link tap">{BRAND.phoneIntl}</a></dd></div>
              <div className="py-3"><dt className="text-sm text-ink-2">Email</dt><dd><a href={BRAND.emailHref} className="link tap">{BRAND.email}</a></dd></div>
              <div className="py-3"><dt className="text-sm text-ink-2">Office</dt><dd className="mt-1">{FULL_ADDRESS}</dd></div>
            </dl>
          </section>
        </div>
      </div>

      <section id="bank-details" className="bg-paper-2 scroll-mt-16 lg:scroll-mt-20">
        <div className="wrap band">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
            <h2 className="head-2">Our bank details</h2>
            <div className="space-y-3">
              <p className="text-lg"><span className="marked">Your bank or UPI app must show the name BHUMI HOLIDAYS.</span></p>
              <p>
                These are our only accounts. If anyone sends you other details, do not pay. Call us on{' '}
                <a href={BRAND.phoneTel} className="link whitespace-nowrap">{BRAND.phoneIntl}</a>.
              </p>
              <p className="text-ink-2">
                New to us? <Link to="/about" className="link">Read who we are</Link> and{' '}
                <Link to="/how-payment-works" className="link">how payment works</Link>.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-10">
            {BANK_ACCOUNTS.map((b) => <BankAccount key={b.bank} bank={b} />)}
          </div>
          <p className="mt-6">
            Send us your payment screenshot on WhatsApp after the transfer. Your booking is confirmed once our team has verified the payment.
          </p>
        </div>
      </section>

      <SplitSection title="Questions people ask" intro="Can't find your answer? Just WhatsApp us." className="band">
        <FactRows rows={faqs} />
        <div className="flex flex-wrap gap-3 mt-10">
          <Link to="/search" className="btn btn-primary">Search flights</Link>
          <Link to="/check-my-quote" className="btn btn-secondary">Check my quote</Link>
        </div>
      </SplitSection>
    </SiteFrame>
  )
}
