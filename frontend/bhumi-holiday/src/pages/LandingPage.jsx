import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSiteSettings } from '../store/SiteSettingsContext'
import SiteFrame from '../components/SiteFrame'
import EnquiryForm from '../components/EnquiryForm'
import ExampleQuote from '../components/ExampleQuote'
import FlightSearchWidget from '../components/FlightSearchWidget'
import ServiceRows from '../components/ServiceRows'
import SplitSection from '../components/SplitSection'
import Steps from '../components/Steps'
import TripPromise from '../components/TripPromise'
import TrustSection from '../components/TrustSection'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'
import { FLIGHT_ROUTES, ORIGIN, routePath } from '../utils/flightRoutes'
import { BOOKING_STEPS, SERVICES, TRAIN_SERVICE } from '../utils/services'

// Carriers flying today. Vistara (UK) merged into Air India in Nov 2024 and
// AirAsia India (I5) into Air India Express in Oct 2024, so neither is listed.
const AIRLINES = 'IndiGo, Air India, Air India Express, SpiceJet, Akasa Air and Star Air'

export default function LandingPage(theme) {
  usePageMeta(PAGES.home)
  const { trainsEnabled } = useSiteSettings()
  const [hasQuote, setHasQuote] = useState(true) // the chosen tab of the trip form. The links in the first screen choose it too
  const services = trainsEnabled ? [...SERVICES, TRAIN_SERVICE] : SERVICES

  return (
    <SiteFrame {...theme}>
      {/* What we do, shown on a real kind of quote */}
      <section className="wrap grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 items-center py-10 lg:py-16 lg:min-h-[calc(100svh-5rem)] lg:max-h-[56rem]">
        <div>
          <h1 className="head-hero">Send us your quote before you pay</h1>
          <p className="text-xl mt-6 max-w-md">We show you what&apos;s missing and try to get you a better deal.</p>
          <div className="flex flex-wrap gap-3 mt-8">
            <a href="#enquiry" onClick={() => setHasQuote(true)} className="btn btn-primary">Check my quote</a>
            <a href="#flights" className="btn btn-secondary">Find a flight</a>
          </div>
          <p className="text-ink-2 mt-6 max-w-md">
            No quote yet? <a href="#enquiry" onClick={() => setHasQuote(false)} className="link">Tell us the trip</a>, and we look for flights, hotels and a price.
          </p>
        </div>
        <ExampleQuote />
      </section>

      <section id="enquiry" aria-label="Send us your trip" className="bg-paper-2 scroll-mt-16 lg:scroll-mt-20">
        <div className="wrap pt-12 lg:pt-10 pb-16 lg:pb-20">
          <div className="lg:flex items-baseline justify-between gap-8">
            <h2 className="head-2">Tell us about the trip</h2>
            <p className="text-ink-2 max-lg:mt-3">Two short steps. Free, no account needed.</p>
          </div>

          <div className="form-frame grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] mt-6">
            <EnquiryForm source="HOMEPAGE" hasQuote={hasQuote} onHasQuoteChange={setHasQuote} />
            <TripPromise hasQuote={hasQuote} />
          </div>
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
              <Link to={routePath(route)} className="flex flex-wrap items-baseline justify-between gap-x-4 px-2.5 py-3.5 hover:bg-paper-2 transition-colors">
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
