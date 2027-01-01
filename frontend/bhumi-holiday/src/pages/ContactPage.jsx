import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import FormField from '../components/FormField'
import LeadResult from '../components/LeadResult'
import { useReplyTime, useSiteSettings } from '../store/SiteSettingsContext'
import { BRAND, BUSINESS_HOURS, FULL_ADDRESS, waLink, WA_MSG_GENERAL } from '../utils/constants'
import { PHONE_ERROR, SEND_NOTICE, hasLetter, phoneDigits } from '../utils/enquiry'
import useSaveLead from '../utils/useSaveLead'
import { buildContactMessage } from '../utils/whatsappMessage'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.5, delay },
})

// ── Bank data ──────────────────────────────────────────────────────────────────
const BANKS = [
  {
    bank:    'ICICI BANK',
    name:    'BHUMI HOLIDAYS',
    type:    'CURRENT',
    account: '654805600649',
    ifsc:    'ICIC0006548',
    branch:  'Ahmedabad Railway Pura',
    upi:     'BHUMIHOLIDAYS@ICICI',
  },
  {
    bank:    'INDUSIND BANK',
    name:    'BHUMI HOLIDAYS',
    type:    'CURRENT',
    account: '258980345600',
    ifsc:    'INDB0001031',
    branch:  'Kalupur, Ahmedabad',
    upi:     null,
  },
]

// ── FAQs ───────────────────────────────────────────────────────────────────────
const FAQS = [
  { q: 'Can I book for a group?', a: 'Yes! We specialise in group bookings. WhatsApp us with the route and dates for a custom quote.' },
  { q: 'Do you cover international flights?', a: 'Yes. Send us your cities and dates on WhatsApp, and our team replies with the options.' },
  { q: 'How do I get an invoice for my booking?', a: 'After booking via WhatsApp, our team emails a GST-compliant invoice within one business day.' },
]

// ── Copy-to-clipboard helper ───────────────────────────────────────────────────
function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false)
  const copy = useCallback(() => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true)
      toast.success(`${label} copied!`)
      setTimeout(() => setCopied(false), 2000)
    })
  }, [value, label])

  return (
    <div className="flex items-center justify-between gap-2 py-1 border-b border-gray-100 dark:border-gray-700 last:border-0">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">{label}</p>
        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{value}</p>
      </div>
      <button
        onClick={copy}
        title={`Copy ${label}`}
        aria-label={`Copy ${label}`}
        className={`flex-shrink-0 w-11 h-11 rounded-lg flex items-center justify-center transition-all text-sm
          ${copied
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
            : 'bg-gray-100 text-gray-500 hover:bg-brand-100 hover:text-brand-600 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-brand-900/30 dark:hover:text-brand-400'
          }`}
      >
        <i className={`fas ${copied ? 'fa-check' : 'fa-copy'} text-xs`} />
      </button>
    </div>
  )
}

const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm'

// ── Bank Card ─────────────────────────────────────────────────────────────────
function BankCard({ bank }) {
  return (
    <div className={`${cardCls} overflow-hidden`}>
      {/* Header */}
      <div className="bg-brand-700 text-white px-5 py-3.5 flex items-center gap-3">
        <i className="fas fa-university text-lg" />
        <div>
          <h3 className="font-bold text-base leading-tight">{bank.bank}</h3>
          <p className="text-xs">{bank.type} A/C</p>
        </div>
      </div>

      {/* Fields */}
      <div className="px-5 py-3">
        <CopyField label="Account holder"  value={bank.name}    />
        <CopyField label="Account number"  value={bank.account} />
        <CopyField label="IFSC code"       value={bank.ifsc}    />
        <CopyField label="Branch"          value={bank.branch}  />
        {bank.upi && <CopyField label="UPI ID" value={bank.upi} />}
      </div>

      {/* NEFT/RTGS hint */}
      <div className="px-5 pb-4">
        <p className="text-xs text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
          <i className="fas fa-info-circle text-brand-400" />
          {bank.upi
            ? 'NEFT · RTGS · IMPS accepted. For UPI, pay to the UPI ID above.'
            : 'NEFT · RTGS · IMPS accepted. For UPI, choose "pay to bank account" and use the account number and IFSC.'}
        </p>
      </div>
    </div>
  )
}

const contactLinkCls = 'inline-block py-3 -mt-1.5 font-semibold text-brand-600 dark:text-brand-400 hover:underline'

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function ContactPage({ darkMode, setDarkMode }) {
  usePageMeta(PAGES.contact)
  const [form, setForm]       = useState({ name: '', email: '', phone: '', subject: '', message: '' })
  const [errors, setErrors]   = useState({})
  const [openFaq, setOpenFaq] = useState(null)
  const { loaded, replyMinutes } = useSiteSettings()
  const reply = useReplyTime()
  const lead = useSaveLead()
  const { status } = lead.state

  const faqs = [
    {
      q: 'How quickly will I get a response?',
      a: loaded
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
    className: `input-premium ${errors[name] ? '!border-red-500' : ''}`,
  })
  const required = <span className="text-red-600 dark:text-red-400">*</span>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <main id="content" className="flex-1 flex flex-col">
      {/* ── Hero ── */}
      <div className="bg-hero pt-20 pb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 text-center">
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-3">Get in touch</h1>
          <p className="text-white/90 text-sm sm:text-base max-w-xl mx-auto">
            Questions about flights, bookings or payments? WhatsApp is fastest. You can also call us or write below.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 pb-20 flex-1 w-full">

        {/* ── The two fastest ways ── */}
        <div className={`${cardCls} shadow-xl p-4 sm:p-5 mb-6 max-w-2xl mx-auto grid grid-cols-2 gap-3`}>
          <a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp justify-center min-h-[48px]">
            <i className="fab fa-whatsapp text-lg" />WhatsApp us
          </a>
          <a href={BRAND.phoneTel} className="btn-secondary !px-3 !py-2.5 min-h-[48px] text-sm">
            <i className="fas fa-phone-alt text-sm" />Call us
          </a>
        </div>

        {/* ── Form + Sidebar ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-12 items-start">

          {/* Contact form */}
          <motion.div {...fadeUp(0.1)} className="lg:col-span-3 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-5 sm:p-8">
            {status === 'saved' || status === 'failed' ? (
              <LeadResult
                lead={{ ...lead, reset: () => { setForm({ name: '', email: '', phone: '', subject: '', message: '' }); lead.reset() } }}
                resetLabel="Send another message"
                onRetry={send}
                message={(number) => buildContactMessage({ ...form, number })}
              />
            ) : (
              <>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                  <i className="fas fa-paper-plane text-brand-500" />Send us a message
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">All fields except the subject are required.</p>

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <FormField id="contact-name" label={<>Full name {required}</>} error={errors.name}>
                      <input {...field('name')} placeholder="Rahul Sharma" autoComplete="name" maxLength={100} />
                    </FormField>
                    <FormField id="contact-email" label={<>Email {required}</>} error={errors.email}>
                      <input {...field('email')} type="email" placeholder="rahul@email.com" autoComplete="email" maxLength={150} />
                    </FormField>
                    <FormField id="contact-phone" label={<>Phone {required}</>} error={errors.phone}>
                      <input {...field('phone')} type="tel" placeholder="10-digit mobile number" autoComplete="tel" maxLength={25} />
                    </FormField>
                    <FormField id="contact-subject" label="Subject">
                      <select {...field('subject')}>
                        <option value="">Select a topic…</option>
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

                  <FormField id="contact-message" label={<>Message {required}</>} error={errors.message}>
                    <textarea {...field('message')} rows={5} maxLength={2500} placeholder="Tell us your travel dates, route, number of passengers…" />
                  </FormField>

                  {Object.keys(errors).length > 0 && (
                    <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-3.5 py-2.5">
                      <i className="fas fa-exclamation-triangle text-red-500 text-sm flex-shrink-0" />
                      <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                        Please fix {Object.keys(errors).length} error{Object.keys(errors).length > 1 ? 's' : ''} before sending.
                      </p>
                    </div>
                  )}

                  <button type="submit" disabled={status === 'saving'} className="btn-primary w-full py-3.5 text-sm">
                    {status === 'saving'
                      ? <><i className="fas fa-circle-notch fa-spin" />Sending</>
                      : <><i className="fas fa-paper-plane text-sm" />Send message</>
                    }
                  </button>
                  {reply && (
                    <p className="text-center text-sm font-semibold text-gray-800 dark:text-gray-100 -mt-1">We&apos;ll reply {reply.by}.</p>
                  )}
                  <p className="text-center text-xs text-gray-500 dark:text-gray-400 -mt-1">
                    {SEND_NOTICE} <Link to="/privacy" target="_blank" className="underline">Privacy policy</Link>
                  </p>
                </form>
              </>
            )}
          </motion.div>

          {/* Sidebar */}
          <div className="lg:col-span-2 flex flex-col gap-5">
            <section className={`${cardCls} p-5 sm:p-6`}>
              <h2 className="font-bold text-gray-900 dark:text-white mb-4">Business hours</h2>
              <dl className="space-y-2.5 text-sm">
                {BUSINESS_HOURS.map(({ label, text }) => (
                  <div key={label} className="flex justify-between">
                    <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
                    <dd className="font-semibold text-gray-900 dark:text-white">{text}</dd>
                  </div>
                ))}
              </dl>
              {loaded && (
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-4">
                  We reply on WhatsApp within {replyMinutes} minutes during these hours.
                </p>
              )}
            </section>

            <section className={`${cardCls} p-5 sm:p-6`}>
              <h2 className="font-bold text-gray-900 dark:text-white mb-2">Direct contact</h2>
              <dl className="text-sm">
                <dt className="text-gray-600 dark:text-gray-300 mt-2">Call or WhatsApp</dt>
                <dd><a href={BRAND.phoneTel} className={contactLinkCls}>{BRAND.phoneIntl}</a></dd>
                <dt className="text-gray-600 dark:text-gray-300">Email</dt>
                <dd><a href={BRAND.emailHref} className={contactLinkCls}>{BRAND.email}</a></dd>
                <dt className="text-gray-600 dark:text-gray-300">Office</dt>
                <dd className="font-semibold text-gray-900 dark:text-white mt-1">{FULL_ADDRESS}</dd>
              </dl>
            </section>
          </div>
        </div>

        {/* ── Bank Details ──────────────────────────────────────────────────── */}
        <motion.div {...fadeUp(0.1)} id="bank-details" className="mb-14 scroll-mt-24">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mb-2">Our bank details</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm max-w-xl mx-auto">
              Transfer payment directly to our account. Tap the copy icon to copy any detail instantly.
              New to us? <Link to="/about" className="font-semibold text-brand-600 dark:text-brand-400 underline">Read who we are</Link> and{' '}
              <Link to="/how-payment-works" className="font-semibold text-brand-600 dark:text-brand-400 underline">how payment works</Link>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {BANKS.map((b) => <BankCard key={b.bank} bank={b} />)}
          </div>

          <div className="mt-6 max-w-4xl mx-auto bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl px-5 py-4 flex items-start gap-3">
            <i className="fas fa-exclamation-triangle text-amber-500 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="font-bold text-amber-800 dark:text-amber-300 mb-1">Important</p>
              <p className="text-amber-900 dark:text-amber-200 text-sm leading-relaxed">
                Always share your payment screenshot on WhatsApp after transferring.
                Bookings are confirmed only after payment verification by our team.
                Do not transfer to any other account — this is our only official bank information.
              </p>
            </div>
          </div>
        </motion.div>

        {/* ── FAQ ── */}
        <motion.div {...fadeUp(0.1)}>
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mb-2">Frequently asked questions</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm">Can't find your answer? Just WhatsApp us.</p>
          </div>
          <div className="max-w-3xl mx-auto space-y-3">
            {faqs.map((faq, i) => (
              <motion.div key={i} {...fadeUp(i * 0.06)}
                className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden"
              >
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                  className="w-full flex items-center justify-between px-5 py-4 text-left">
                  <span className="font-semibold text-gray-900 dark:text-white text-sm pr-4">{faq.q}</span>
                  <i className={`fas fa-chevron-down text-brand-500 text-xs flex-shrink-0 transition-transform duration-200 ${openFaq === i ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-4">
                    <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed border-t border-gray-100 dark:border-gray-700 pt-3">{faq.a}</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── Bottom CTA ── */}
        <motion.div {...fadeUp(0.15)} className="mt-14 text-center">
          <div className="inline-block bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-lg px-8 py-8 max-w-lg w-full">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Ready to fly?</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">Search live fares right now — no account needed.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/search"
                className="btn-primary text-sm">
                <i className="fas fa-search" />Search flights
              </Link>
              <Link to="/check-my-quote"
                className="btn-secondary text-sm">
                Check my quote
              </Link>
            </div>
          </div>
        </motion.div>

      </div>
      </main>
      <Footer />
    </div>
  )
}
