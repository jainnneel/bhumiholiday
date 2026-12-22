import { Link } from 'react-router-dom'
import LegalPage from '../components/LegalPage'
import { BRAND } from '../utils/constants'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

const UPDATED = '23 December 2026'

// Describes what the site and its server do today. Change it whenever a form asks for
// something new, or a new service (analytics, payments, chat) starts receiving data.
const SECTIONS = [
  {
    title: 'What we collect',
    body: (
      <ul>
        <li><strong>When you search:</strong> the cities, travel date, number of passengers and any coupon code.</li>
        <li><strong>When you sign up:</strong> your name, email, phone number, company name, PAN, billing address and, if you give it, your GST number. We also store the coupon we create for you.</li>
        <li><strong>When you sign in:</strong> your email and a one-time code. The code stops working after 10 minutes. We do not use passwords.</li>
        <li><strong>When you ask us to book:</strong> passenger names, contact details and the flight you chose. These are sent to us on WhatsApp.</li>
        <li><strong>When we issue a ticket:</strong> the airline, route, PNR, your email and a copy of the e-ticket.</li>
        <li><strong>When you message us on WhatsApp:</strong> your number, the messages and the travel details in them.</li>
      </ul>
    ),
  },
  {
    title: 'Why we use it',
    body: (
      <ul>
        <li>To show fares, make bookings and send tickets.</li>
        <li>To create your account and coupon, and to sign you in.</li>
        <li>To prepare GST invoices. This is the only reason we ask for your PAN and GST number.</li>
        <li>To answer your questions and tell you about changes to your booking.</li>
      </ul>
    ),
  },
  {
    title: 'Who receives it',
    body: (
      <>
        <p>We do not sell your personal details. We share only what is needed with:</p>
        <ul>
          <li>airlines and flight suppliers, to show fares and issue your ticket;</li>
          <li>WhatsApp (Meta), which carries the messages between us;</li>
          <li>OpenAI, whose software helps us answer some WhatsApp messages automatically;</li>
          <li>our hosting and email providers, which run the site and deliver our emails;</li>
          <li>government authorities, when the law requires it.</li>
        </ul>
        <p>Fonts and icons on this site load from Google Fonts and Cloudflare, so those companies see your IP address when you open a page.</p>
      </>
    ),
  },
  {
    title: 'What is saved in your browser',
    body: (
      <p>
        If you sign in, your profile and coupon are saved in your browser so that you stay signed in. Your dark
        mode choice is saved too. Signing out removes your profile and coupon. We do not use advertising or
        analytics cookies.
      </p>
    ),
  },
  {
    title: 'How long we keep it',
    body: (
      <p>
        We keep your account details while you have an account with us. We keep booking and invoice records for
        as long as tax and accounting law requires.
      </p>
    ),
  },
  {
    title: 'Your choices',
    body: (
      <>
        <p>
          You can ask us for a copy of your details, or ask us to correct or delete them. Email{' '}
          <a href={BRAND.emailHref}>{BRAND.email}</a> from the address on your account. We may have to keep some
          booking and tax records after you ask us to delete the rest.
        </p>
        <p>You can search fares without an account.</p>
      </>
    ),
  },
  {
    title: 'Contact and complaints',
    body: (
      <p>
        For any question or complaint about your personal details, email{' '}
        <a href={BRAND.emailHref}>{BRAND.email}</a>, call <a href={BRAND.phoneTel}>{BRAND.phoneIntl}</a> or use
        our <Link to="/contact">contact page</Link>. If we change this policy, we will update the date at the top.
      </p>
    ),
  },
]

export default function PrivacyPage(props) {
  usePageMeta(PAGES.privacy)
  return (
    <LegalPage
      {...props}
      title="Privacy Policy"
      updated={UPDATED}
      intro={<p>{BRAND.name} is a travel agency in {BRAND.city}, {BRAND.state}. This page explains what personal details we collect, why, and who receives them.</p>}
      sections={SECTIONS}
    />
  )
}
