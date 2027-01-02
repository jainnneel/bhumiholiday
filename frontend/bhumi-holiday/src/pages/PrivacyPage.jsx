import { Link } from 'react-router-dom'
import LegalPage from '../components/LegalPage'
import { BRAND } from '../utils/constants'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

const UPDATED = '2 January 2027'

// Describes what the site and its server do today. Change it whenever a form asks for
// something new, or a new service (analytics, payments, chat) starts receiving data.
// The 12 months under "How long we keep it" are carried out by OldDataCleaner on the server.
const SECTIONS = [
  {
    title: 'What we collect',
    body: (
      <ul>
        <li><strong>When you search:</strong> the cities, travel date and number of passengers, and your coupon code if you have one.</li>
        <li><strong>When you send an enquiry:</strong> your name, phone number, where and when you want to travel, and anything else you fill in, such as your email, number of travellers, budget, the price you were quoted, or a message. We also save the flight and fare you asked about, the time, the words you agreed to, and the reply time we showed you. This applies to the enquiry form, group booking form, contact form and flight enquiry.</li>
        <li><strong>When you tap "Use my location":</strong> your browser asks you first, and then this page picks the nearest city with an airport. If you allowed it before, this happens when the page opens. Your position is not sent to us. Only the name of the city is, when you send the form.</li>
        <li><strong>When you press "Speak":</strong> your browser asks for the microphone and turns your words into text. Depending on your browser, the recording goes to a service of its maker, such as Google or Apple, under their own privacy policy. It does not come to us. We receive only the text in the form, when you send it. If you type instead, nothing is recorded.</li>
        <li><strong>When you sign up:</strong> your name, email, phone number, company name, PAN, billing address and, if you give it, your GST number. If we gave you a coupon in the past, we keep it with your account.</li>
        <li><strong>When you sign in:</strong> your email and a one-time code. The code stops working after 10 minutes. We do not use passwords.</li>
        <li><strong>When you ask us to book on WhatsApp:</strong> passenger names, contact and billing details and the flight you chose.</li>
        <li><strong>When we issue a ticket:</strong> the airline, route, PNR, your email and a copy of the e-ticket.</li>
        <li><strong>When you message us on WhatsApp:</strong> your number, the messages and the travel details in them.</li>
        <li><strong>When you apply for a travel agent account:</strong> your agency name, contact person, email, mobile number, city, and your GST number or PAN. We also save when you applied and what we decided.</li>
        <li><strong>When you use an agent account:</strong> the fares we showed you, your booking requests, the prices and coupons used, and the changes our team made to them. For agent bookings we also keep the passenger names, the booking code and the ticket.</li>
        <li><strong>To stop misuse:</strong> we use your internet address for a short time to limit repeated requests. It is not saved with your enquiry.</li>
      </ul>
    ),
  },
  {
    title: 'Why we use it',
    body: (
      <ul>
        <li>To show fares, make bookings and send tickets.</li>
        <li>To reply to your enquiry on WhatsApp or by phone, and to keep track of whether we have answered it.</li>
        <li>To create your account and to sign you in.</li>
        <li>To prepare GST invoices. This is the only reason we ask travellers for their PAN and GST number.</li>
        <li>To decide on agent applications, show agent prices, handle booking requests and prepare invoices. We use the GST number and PAN of an agency only for this.</li>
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
          <li>the members of our team who answer enquiries and decide on agent applications. They get an email with the details of each new one. A PAN in it shows only its last four characters;</li>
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
        analytics cookies. In the agent area we also save your last search in your browser. Signing out removes it.
      </p>
    ),
  },
  {
    title: 'How long we keep it',
    body: (
      <ul>
        <li>We keep your account details while you have an account with us. We keep booking and invoice records for as long as tax and accounting law requires.</li>
        <li>We keep enquiries that did not become a booking for 12 months, then delete them.</li>
        <li>We keep an agent&apos;s details and booking requests while the account is open, and after that for as long as tax and accounting law requires.</li>
        <li>We delete agent applications we did not approve after 12 months. If we blocked an agent, we keep the details so that the block stays in place.</li>
      </ul>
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
        <p>You can take back your permission to be contacted at any time. Message us on WhatsApp or email us, and we will stop contacting you and delete your enquiry.</p>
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
      title="Privacy policy"
      updated={UPDATED}
      intro={<p>{BRAND.name} is a travel agency in {BRAND.city}, {BRAND.state}. This page explains what personal details we collect, why, and who receives them.</p>}
      sections={SECTIONS}
    />
  )
}
