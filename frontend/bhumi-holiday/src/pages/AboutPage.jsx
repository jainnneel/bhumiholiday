import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'
import { BRAND, BUSINESS_HOURS, FULL_ADDRESS, waLink, WA_MSG_GENERAL } from '../utils/constants'

const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm'
const h2Cls   = 'text-xl sm:text-2xl font-black text-gray-900 dark:text-white mb-4'
const linkCls = 'font-semibold text-brand-600 dark:text-brand-400 underline'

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

const SERVICES = [
  { icon: 'fa-plane',    title: 'Domestic flights',      text: 'Compare fares from the main Indian airlines in one search. You do not need an account to look.' },
  { icon: 'fa-globe',    title: 'International flights', text: 'Send us your cities and dates on WhatsApp, and we reply with the options.' },
  { icon: 'fa-users',    title: 'Group bookings',        text: 'Travelling with ten or more people? Ask us for a quote for the whole group.', link: { to: '/group-booking', label: 'Get a group quote' } },
  { icon: 'fa-headset',  title: 'Help after you book',   text: 'Contact us to change or cancel a ticket, or when an airline moves your flight.' },
]

const STEPS = [
  { title: 'Search',  text: 'Choose your route and date to see live fares.' },
  { title: 'Send',    text: 'Send the flight you want to us on WhatsApp with the passenger names.' },
  { title: 'Pay',     text: 'Pay by bank transfer or UPI, using the details on our contact page.' },
  { title: 'Fly',     text: 'We verify the payment, confirm the booking and send your e-ticket.' },
]

export default function AboutPage({ darkMode, setDarkMode }) {
  usePageMeta(PAGES.about)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <PageHeader
        title={`About ${BRAND.name}`}
        intro={`We are a travel agency in Navrangpura, ${BRAND.city}. You compare live fares on this site, then our team books the ticket for you over WhatsApp.`}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 -mt-8 pb-16 space-y-10">
        <section className={`${cardCls} shadow-xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-5 gap-8`}>
          <div className="md:col-span-3">
            <h2 className={h2Cls}>Who you are dealing with</h2>
            <dl className="space-y-4">
              {BUSINESS.map(({ label, value, href }) => (
                <div key={label}>
                  <dt className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{label}</dt>
                  <dd className="font-semibold text-gray-900 dark:text-white leading-relaxed">
                    {href ? <a href={href} className="hover:text-brand-600 dark:hover:text-brand-400">{value}</a> : value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="md:col-span-2">
            <h2 className={h2Cls}>Opening hours</h2>
            <dl className="space-y-3 text-sm">
              {BUSINESS_HOURS.map(({ label, text }) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
                  <dd className="font-semibold text-gray-900 dark:text-white text-right">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section>
          <h2 className={h2Cls}>What we do</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SERVICES.map(({ icon, title, text, link }) => (
              <div key={title} className={`${cardCls} p-5`}>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2.5">
                  <i className={`fas ${icon} text-brand-500 text-sm`} />{title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{text}</p>
                {link && <Link to={link.to} className={`${linkCls} inline-block mt-2 text-sm`}>{link.label}</Link>}
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className={h2Cls}>How a booking works</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STEPS.map(({ title, text }, i) => (
              <li key={title} className={`${cardCls} p-5`}>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-brand-600 text-white text-sm font-bold mb-3" aria-hidden="true">{i + 1}</span>
                <h3 className="font-bold text-gray-900 dark:text-white mb-1">{title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-6 sm:p-8">
          <h2 className={`${h2Cls} flex items-center gap-3`}>
            <i className="fas fa-shield-alt text-amber-600 dark:text-amber-400 text-lg" />Before you pay
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
            <li>Our only official accounts are on the <Link to="/contact#bank-details" className={linkCls}>contact page</Link>, in the name BHUMI HOLIDAYS.</li>
            <li>If anyone sends you different account details, call us on <a href={BRAND.phoneTel} className={linkCls}>{BRAND.phoneIntl}</a> before you pay.</li>
            <li>Ask us for the airline&apos;s change and cancellation charges first. They differ from fare to fare.</li>
            <li>Read <Link to="/how-payment-works" className={linkCls}>how payment works</Link>, step by step.</li>
            <li>Our <Link to="/terms" className={linkCls}>terms</Link> and <Link to="/privacy" className={linkCls}>privacy policy</Link> explain the rest.</li>
          </ul>
        </section>

        <section className={`${cardCls} p-6 sm:p-8`}>
          <h2 className={h2Cls}>Talk to us</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-5 max-w-3xl">
            Ask us anything before you book, or <Link to="/search" className={linkCls}>search live fares</Link> first.
          </p>
          <a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
            <i className="fab fa-whatsapp text-lg" />Chat on WhatsApp
          </a>
        </section>
      </main>

      <Footer />
    </div>
  )
}
