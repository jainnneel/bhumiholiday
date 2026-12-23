import { Link } from 'react-router-dom'
import LegalPage from '../components/LegalPage'
import { BRAND } from '../utils/constants'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

const UPDATED = '23 December 2026'

const SECTIONS = [
  {
    title: 'What we do',
    body: (
      <p>
        We are a travel agency. We help you compare fares and book flights that are operated by airlines. Your
        journey itself is covered by the airline&apos;s own conditions of carriage.
      </p>
    ),
  },
  {
    title: 'Fares',
    body: (
      <p>
        Fares and seats on this site come live from airlines and flight suppliers. They can change at any time
        until your ticket is issued. If the fare changes before then, we will tell you, and you can accept the
        new fare or not go ahead.
      </p>
    ),
  },
  {
    title: 'Booking and payment',
    body: (
      <ul>
        <li>Sending us a flight on WhatsApp is a request, not a confirmed booking.</li>
        <li>Your booking is confirmed only after we verify your payment and send your ticket.</li>
        <li>Pay only to the accounts listed on our <Link to="/contact#bank-details">contact page</Link>. We have no other official accounts.</li>
        <li>Names must match each passenger&apos;s government photo ID exactly. Please check your ticket as soon as you receive it and tell us at once if anything is wrong.</li>
      </ul>
    ),
  },
  {
    title: 'Coupons',
    // Keep in step with the coupon AuthService creates at signup.
    body: (
      <p>
        The signup coupon gives up to 5% off domestic fares of ₹2,500 or more per person. The most it can save is
        ₹5,000. You need to be signed in to use a coupon. It has no cash value.
      </p>
    ),
  },
  {
    title: 'Changes, cancellations and refunds',
    body: (
      <>
        <p>
          The airline&apos;s fare rules decide whether a ticket can be changed, cancelled or refunded, and what
          the airline charges. The rules differ between fares, so ask us for them before you pay.
        </p>
        <p>
          To change or cancel, message us on WhatsApp or call <a href={BRAND.phoneTel}>{BRAND.phoneIntl}</a> with
          your PNR. We will tell you every charge, including any fee of ours, before we go ahead.
        </p>
      </>
    ),
  },
  {
    title: 'Delays and airline cancellations',
    body: (
      <p>
        Airlines are responsible for running their flights on time. If a flight is delayed, moved or cancelled,
        the airline&apos;s policy and India&apos;s civil aviation rules decide what you are owed. Contact us and
        we will help you deal with the airline.
      </p>
    ),
  },
  {
    title: 'Using this site',
    body: (
      <p>
        Give correct details when you sign up or book, and keep your one-time codes to yourself. Do not copy fares
        from this site automatically or try to disrupt it.
      </p>
    ),
  },
  {
    title: 'Contact',
    body: (
      <p>
        Questions about these terms: <a href={BRAND.emailHref}>{BRAND.email}</a> or our{' '}
        <Link to="/contact">contact page</Link>. Our <Link to="/privacy">privacy policy</Link> explains how we
        handle your personal details.
      </p>
    ),
  },
]

export default function TermsPage(props) {
  usePageMeta(PAGES.terms)
  return (
    <LegalPage
      {...props}
      title="Terms of Use"
      updated={UPDATED}
      intro={<p>These terms apply when you use this site or book a flight through {BRAND.name}.</p>}
      sections={SECTIONS}
    />
  )
}
