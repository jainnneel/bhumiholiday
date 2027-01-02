import { Link } from 'react-router-dom'
import { useReplyTime, useSiteSettings } from '../store/SiteSettingsContext'
import SiteFrame from '../components/SiteFrame'
import EnquiryForm from '../components/EnquiryForm'
import ExampleQuote from '../components/ExampleQuote'
import FlightSearchWidget from '../components/FlightSearchWidget'
import ServiceRows from '../components/ServiceRows'
import SplitSection from '../components/SplitSection'
import Steps from '../components/Steps'
import TrustSection from '../components/TrustSection'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'
import { FLIGHT_ROUTES, ORIGIN, routePath } from '../utils/flightRoutes'
import { BOOKING_STEPS, SERVICES, TRAIN_SERVICE } from '../utils/services'

// Carriers flying today. Vistara (UK) merged into Air India in Nov 2024 and
// AirAsia India (I5) into Air India Express in Oct 2024, so neither is listed.
const AIRLINES = 'IndiGo, Air India, Air India Express, SpiceJet, Akasa Air and Star Air'

/** What follows an enquiry, beside the form. The reply time is the one that holds right now. */
function afterSending(reply, trainsEnabled) {
  return [
    { title: 'You get an enquiry number', text: 'Use it when you write to us on WhatsApp.' },
    { title: reply ? `We reply ${reply.by}` : 'We reply on WhatsApp', text: reply?.fast ? 'That is our first answer. The full price may take longer.' : 'During office hours. The full price may take longer.' },
    { title: "We'll try to beat your quote", text: "If we can't, we'll tell you honestly." },
    ...(trainsEnabled ? [{ title: "Flight too costly? We'll check trains too", text: '15 years of railway booking experience' }] : []),
  ]
}

export default function LandingPage(theme) {
  usePageMeta(PAGES.home)
  const { trainsEnabled } = useSiteSettings()
  const reply = useReplyTime()
  const services = trainsEnabled ? [...SERVICES, TRAIN_SERVICE] : SERVICES

  return (
    <SiteFrame {...theme}>
      {/* What we do, shown on a real kind of quote */}
      <section className="wrap grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 items-center py-10 lg:py-16 lg:min-h-[calc(100svh-5rem)] lg:max-h-[56rem]">
        <div>
          <h1 className="head-hero">Send us your quote before you pay</h1>
          <p className="text-xl mt-6 max-w-md">We show you what&apos;s missing and try to get you a better deal.</p>
          <div className="flex flex-wrap gap-3 mt-8">
            <a href="#enquiry" className="btn btn-primary">Check my quote</a>
            <a href="#flights" className="btn btn-secondary">Find a flight</a>
          </div>
          <p className="text-ink-2 mt-6 max-w-md">
            No quote yet? <a href="#enquiry" className="link">Tell us the trip</a>, and we look for flights, hotels and a price.
          </p>
        </div>
        <ExampleQuote />
      </section>

      <section id="enquiry" aria-label="Send us your trip" className="bg-paper-2 scroll-mt-16 lg:scroll-mt-20">
        <div className="wrap band grid gap-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
          <div>
            <h2 className="head-2 mb-8">Tell us about the trip</h2>
            <EnquiryForm source="HOMEPAGE" />
          </div>
          <ol className="self-end rows border-field divide-field">
            {afterSending(reply, trainsEnabled).map(({ title, text }) => (
              <li key={title} className="py-6">
                <h3 className="head-3">{title}</h3>
                <p className="text-ink-2 mt-1.5">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="flights" className="wrap band scroll-mt-16 lg:scroll-mt-20">
        <h2 className="head-2">Search flights within India</h2>
        <p className="text-ink-2 mt-3 mb-8">See live fares now. You do not need an account.</p>
        <FlightSearchWidget navigates />
        <p className="help mt-5">Shows {AIRLINES} when they fly your route.</p>

        <h3 className="head-3 mt-16 mb-4">Flights from {ORIGIN.city}</h3>
        <ul className="grid sm:grid-cols-2 gap-x-10 lg:gap-x-16 border-t border-line">
          {FLIGHT_ROUTES.map((route) => (
            <li key={route.slug} className="border-b border-line">
              <Link to={routePath(route)} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3.5 hover:bg-paper-2 transition-colors">
                <span className="text-lg font-semibold"><span className="sr-only">{ORIGIN.city} to </span>{route.city}</span>
                <span className="text-sm text-ink-2">Non-stop in {route.flightTime}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <SplitSection id="services" title="What we help with" className="scroll-mt-20 lg:scroll-mt-24">
        <ServiceRows services={services} />
      </SplitSection>

      <section id="how-it-works" className="wrap band scroll-mt-16 lg:scroll-mt-20">
        <h2 className="head-2 mb-10">How it works</h2>
        <Steps steps={BOOKING_STEPS} />
      </section>

      <TrustSection />

      <section className="on-dark">
        <div className="wrap band grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
          <h2 className="head-page">Pay only when your bank app shows BHUMI HOLIDAYS</h2>
          <div>
            <ul className="text-umber-on-2 space-y-4">
              <li>You pay after we confirm the fare, never before.</li>
              <li>You pay by bank transfer or UPI. This site never asks for your card number.</li>
              <li>You check the booking code on the airline&apos;s own website.</li>
            </ul>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-8">
              <Link to="/contact#bank-details" className="btn btn-mark">See our bank details</Link>
              <Link to="/how-payment-works" className="link tap">How payment works</Link>
            </div>
          </div>
        </div>
      </section>
    </SiteFrame>
  )
}
