import { Link } from 'react-router-dom'
import FactRows from '../components/FactRows'
import PageHeader from '../components/PageHeader'
import SiteFrame from '../components/SiteFrame'
import SplitSection from '../components/SplitSection'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'
import { BRAND, waLink, WA_MSG_PAYMENT } from '../utils/constants'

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
        <Link to="/contact#bank-details" className="link">bank details on our contact page</Link> first. The name must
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
    term: 'Can I pay on this website?',
    text: 'No. This site has no payment page and never asks for your card number. Do not share a UPI PIN or bank password with anyone, including us.',
  },
  {
    term: 'Someone sent me different account details. What do I do?',
    text: <>Do not pay. Call us on <a href={BRAND.phoneTel} className="link whitespace-nowrap">{BRAND.phoneIntl}</a> and we will check with you.</>,
  },
  {
    term: 'What if I need to cancel?',
    text: (
      <>
        The airline&apos;s fare rules decide what you get back, so ask us for the charges before you pay. We tell you
        every charge, including any fee of ours, before we cancel anything. Our <Link to="/terms" className="link">terms</Link> explain
        this in full.
      </>
    ),
  },
]

export default function PaymentPage(theme) {
  usePageMeta(PAGES.payment)

  return (
    <SiteFrame {...theme}>
      <PageHeader
        title="How payment works"
        intro="You pay after we confirm the fare, directly to our business account. Then you can check your ticket with the airline yourself."
      />

      <div className="wrap py-12 lg:py-20 grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20 items-start">
        <section>
          <h2 className="head-2 mb-8">From request to ticket</h2>
          <ol className="divide-y divide-line">
            {STEPS.map(({ title, text }, i) => (
              <li key={title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] py-6 first:pt-0">
                <span className="head-3" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3 className="head-3">{title}</h3>
                  <p className="text-ink-2 mt-1.5">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="on-dark rounded p-6 sm:p-8 lg:sticky lg:top-28">
          <h2 className="head-2">Three checks before you pay</h2>
          <ol className="list-decimal pl-5 space-y-4 mt-6 text-umber-on-2">
            <li>The account is listed on our <Link to="/contact#bank-details" className="link">contact page</Link>. We have no others.</li>
            <li>Your bank or UPI app shows the name BHUMI HOLIDAYS, not a person&apos;s name.</li>
            <li>You are talking to us on {BRAND.phoneIntl}, the number on this site.</li>
          </ol>
          <Link to="/contact#bank-details" className="btn btn-mark mt-8">See our bank details</Link>
        </section>
      </div>

      <SplitSection title="Common questions">
        <FactRows rows={QUESTIONS} />
        <h3 className="head-3 mt-14">Not sure about something?</h3>
        <p className="text-ink-2 mt-2 mb-5">Ask us before you pay.</p>
        <a href={waLink(WA_MSG_PAYMENT)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
          <i className="fab fa-whatsapp text-xl" />Ask on WhatsApp
        </a>
      </SplitSection>
    </SiteFrame>
  )
}
