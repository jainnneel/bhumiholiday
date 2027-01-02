import { Link } from 'react-router-dom'
import FactRows from '../components/FactRows'
import OpenNow from '../components/OpenNow'
import PageHeader from '../components/PageHeader'
import ServiceRows from '../components/ServiceRows'
import SiteFrame from '../components/SiteFrame'
import SplitSection from '../components/SplitSection'
import Steps from '../components/Steps'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'
import { useSiteSettings } from '../store/SiteSettingsContext'
import { BRAND, BUSINESS_HOURS, FULL_ADDRESS, waLink, WA_MSG_GENERAL } from '../utils/constants'
import { BOOKING_STEPS, SERVICES, TRAIN_SERVICE } from '../utils/services'

// Rows without a value are left out, so nothing shows until it is filled in constants.js.
const BUSINESS = [
  { label: 'Business name',   value: BRAND.name },
  { label: 'Owner',           value: BRAND.ownerName },
  { label: 'In business since', value: BRAND.foundedYear },
  { label: 'GST number',      value: BRAND.gstNumber },
  { label: 'Registrations',   value: BRAND.registrations },
  { label: 'Office',          value: FULL_ADDRESS },
  { label: 'Phone and WhatsApp', value: BRAND.phoneIntl, href: BRAND.phoneTel },
  { label: 'Email',           value: BRAND.email,     href: BRAND.emailHref },
].filter(({ value }) => value)

/** On top of what the homepage lists. */
const HELP_AFTER =
  { icon: 'fa-headset', title: 'Help after you book', text: 'Contact us to change or cancel a ticket, or when an airline moves your flight.' }

export default function AboutPage(theme) {
  usePageMeta(PAGES.about)
  const { trainsEnabled } = useSiteSettings()
  const services = [...SERVICES, ...(trainsEnabled ? [TRAIN_SERVICE] : []), HELP_AFTER]

  return (
    <SiteFrame {...theme}>
      <PageHeader
        title={`About ${BRAND.name}`}
        intro={`We are a travel agency in Navrangpura, ${BRAND.city}. We help with flights, hotels, holiday packages and group trips, and you deal with a real person on WhatsApp or by phone.`}
      />

      <div className="wrap py-12 lg:py-20 grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-20">
        <section>
          <h2 className="head-2 mb-8">Who you are dealing with</h2>
          <FactRows rows={BUSINESS.map(({ label, value, href }) => ({
            term: label,
            text: href ? <a href={href} className="link tap">{value}</a> : <span className="text-ink">{value}</span>,
          }))} />
        </section>
        <section>
          <h2 className="head-3 mb-2">Opening hours</h2>
          <OpenNow className="block font-semibold mb-4" />
          <dl className="rows">
            {BUSINESS_HOURS.map(({ label, text }) => (
              <div key={label} className="flex justify-between gap-4 py-3">
                <dt className="text-ink-2">{label}</dt>
                <dd className="font-semibold text-right">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <SplitSection title="What we do">
        <ServiceRows services={services} />
      </SplitSection>

      <section className="wrap pb-16 lg:pb-28">
        <h2 className="head-2 mb-10">How a booking works</h2>
        <Steps steps={BOOKING_STEPS} />
      </section>

      <section className="on-dark">
        <div className="wrap band grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <h2 className="head-page">Before you pay</h2>
          <ul className="space-y-4 text-umber-on-2 list-disc pl-5">
            <li>Our only official accounts are on the <Link to="/contact#bank-details" className="link">contact page</Link>, in the name BHUMI HOLIDAYS.</li>
            <li>If anyone sends you different account details, call us on <a href={BRAND.phoneTel} className="link whitespace-nowrap">{BRAND.phoneIntl}</a> before you pay.</li>
            <li>Ask us for the airline&apos;s change and cancellation charges first. They differ from fare to fare.</li>
            <li>Read <Link to="/how-payment-works" className="link">how payment works</Link>, step by step.</li>
            <li>Our <Link to="/terms" className="link">terms</Link> and <Link to="/privacy" className="link">privacy policy</Link> explain the rest.</li>
          </ul>
        </div>
      </section>

      <section className="wrap band">
        <h2 className="head-2">Talk to us</h2>
        <p className="text-lg text-ink-2 mt-4 mb-6 max-w-2xl">
          Ask us anything before you book, or <Link to="/search" className="link">search live fares</Link> first.
        </p>
        <a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
          <i className="fab fa-whatsapp text-xl" />Chat on WhatsApp
        </a>
      </section>
    </SiteFrame>
  )
}
