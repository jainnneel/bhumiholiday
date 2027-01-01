import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'
import { BRAND, waLink, WA_MSG_PAYMENT } from '../utils/constants'

const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm'
const h2Cls   = 'text-xl sm:text-2xl font-black text-gray-900 dark:text-white mb-4'
const linkCls = 'font-semibold text-brand-600 dark:text-brand-400 underline'

// Keep in step with "Booking and payment" on the Terms page.
const STEPS = [
  {
    title: 'You send us the flight',
    text: 'Send it on WhatsApp with the passenger names. This is a request, not a booking, and you pay nothing yet.',
  },
  {
    title: 'We confirm the fare',
    text: 'Fares can change until a ticket is issued. If yours has changed, we tell you, and you can accept it or stop there.',
  },
  {
    title: 'You check our account and pay',
    text: (
      <>
        Pay by bank transfer or UPI. Compare the account with the{' '}
        <Link to="/contact#bank-details" className={linkCls}>bank details on our contact page</Link> first. The name must
        be BHUMI HOLIDAYS.
      </>
    ),
  },
  {
    title: 'You send us the payment screenshot',
    text: 'Send it on WhatsApp. Your booking is confirmed once we have verified the payment.',
  },
  {
    title: 'We send your ticket',
    text: 'Your e-ticket carries the airline’s booking code, called the PNR. A GST invoice follows by email within one business day.',
  },
  {
    title: 'You check it with the airline',
    text: 'Look up the PNR and the passenger’s last name on the airline’s own website. You should see the same flight and names.',
  },
]

const QUESTIONS = [
  {
    q: 'Can I pay on this website?',
    a: 'No. This site has no payment page and never asks for your card number. Do not share a UPI PIN or bank password with anyone, including us.',
  },
  {
    q: 'Someone sent me different account details. What do I do?',
    a: <>Do not pay. Call us on <a href={BRAND.phoneTel} className={linkCls}>{BRAND.phoneIntl}</a> and we will check with you.</>,
  },
  {
    q: 'What if I need to cancel?',
    a: (
      <>
        The airline&apos;s fare rules decide what you get back, so ask us for the charges before you pay. We tell you
        every charge, including any fee of ours, before we cancel anything. Our <Link to="/terms" className={linkCls}>terms</Link> explain
        this in full.
      </>
    ),
  },
]

export default function PaymentPage({ darkMode, setDarkMode }) {
  usePageMeta(PAGES.payment)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <PageHeader
        title="How payment works"
        intro="You pay after we confirm the fare, directly to our business account. Then you can check your ticket with the airline yourself."
      />

      <main id="content" className="max-w-4xl mx-auto px-4 sm:px-6 w-full flex-1 -mt-8 pb-16 space-y-10">
        <section className={`${cardCls} shadow-xl p-6 sm:p-8`}>
          <h2 className={h2Cls}>From request to ticket</h2>
          <ol className="space-y-6">
            {STEPS.map(({ title, text }, i) => (
              <li key={title} className="flex gap-4">
                <span className="flex-shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full bg-brand-600 text-white text-sm font-bold" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white mb-1">{title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-6 sm:p-8">
          <h2 className={`${h2Cls} flex items-center gap-3`}>
            <i className="fas fa-shield-alt text-amber-600 dark:text-amber-400 text-lg" />Three checks before you pay
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
            <li>The account is listed on our <Link to="/contact#bank-details" className={linkCls}>contact page</Link>. We have no others.</li>
            <li>Your bank or UPI app shows the name BHUMI HOLIDAYS, not a person&apos;s name.</li>
            <li>You are talking to us on {BRAND.phoneIntl}, the number on this site.</li>
          </ul>
          <Link to="/contact#bank-details" className="btn-primary mt-6 text-sm">
            <i className="fas fa-university" />See our bank details
          </Link>
        </section>

        <section>
          <h2 className={h2Cls}>Common questions</h2>
          <dl className="space-y-4">
            {QUESTIONS.map(({ q, a }) => (
              <div key={q} className={`${cardCls} p-5`}>
                <dt className="font-bold text-gray-900 dark:text-white mb-1">{q}</dt>
                <dd className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${cardCls} p-6 sm:p-8`}>
          <h2 className={h2Cls}>Not sure about something?</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-5">Ask us before you pay.</p>
          <a href={waLink(WA_MSG_PAYMENT)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
            <i className="fab fa-whatsapp text-lg" />Ask on WhatsApp
          </a>
        </section>
      </main>

      <Footer />
    </div>
  )
}
