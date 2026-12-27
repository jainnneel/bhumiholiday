import { Link } from 'react-router-dom'
import LegalPage from '../components/LegalPage'
import { BRAND } from '../utils/constants'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

const UPDATED = '27 December 2026'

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
    title: 'Enquiries and quotes',
    body: (
      <p>
        Sending us an enquiry or a quote is free, and it is not a booking. The reply time we show is for our first
        reply during office hours. Finding the full price can take longer. We will try to beat a quote you already
        have, but we cannot promise it. Prices can change until your booking is confirmed.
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
    body: (
      <p>
        We no longer give out coupons when you sign up. A coupon you already have still works after you sign in, under
        the discount, lowest fare and maximum saving shown on your dashboard. It has no cash value.
      </p>
    ),
  },
  {
    title: 'Travel agent accounts',
    body: (
      <ul>
        <li>Agent accounts are for travel agencies. We decide who gets one and may block an account at any time.</li>
        <li>Agent prices and coupons are for the agency we gave them to. Do not share your login, prices or coupons.</li>
        <li>A booking request reserves the coupon shown with it. It does not hold a seat or a fare. The fare is final only when our team confirms it.</li>
        <li>If the airline or hotel changes its price before we confirm, we work out your price again and show you the change.</li>
        <li>A coupon counts as used when we issue the booking. It becomes free again when a request is cancelled, or when we do not answer it within the time shown.</li>
        <li>The details saved in our system count, not the text of a WhatsApp message.</li>
        <li>Our normal terms on payment, changes, cancellations and refunds also apply to agent bookings.</li>
      </ul>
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
