import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useSiteSettings } from '../store/SiteSettingsContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import EnquiryForm from '../components/EnquiryForm'
import FlightSearchWidget from '../components/FlightSearchWidget'
import TrustSection from '../components/TrustSection'
import BrandLogo from '../components/Logo'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'
import { FLIGHT_ROUTES, ORIGIN, routePath } from '../utils/flightRoutes'
import { BOOKING_STEPS, SERVICES, TRAIN_SERVICE } from '../utils/services'

// ─── Animation helpers ────────────────────────────────────────────────────────
const fadeUp = (delay = 0) => ({
  initial:     { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y:  0 },
  viewport:    { once: true, margin: '-40px' },
  transition:  { delay, duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] },
})

// ─── Static data ──────────────────────────────────────────────────────────────
// Carriers flying today. Vistara (UK) merged into Air India in Nov 2024 and
// AirAsia India (I5) into Air India Express in Oct 2024, so neither is listed.
// The airline's colour, dark enough for the white code on it.
const AIRLINES = [
  { name: 'IndiGo',           code: '6E', color: '#1E3A7B' },
  { name: 'Air India',        code: 'AI', color: '#C81E33' },
  { name: 'Air India Express',code: 'IX', color: '#C0392B' },
  { name: 'SpiceJet',         code: 'SG', color: '#B93A07' },
  { name: 'Akasa Air',        code: 'QP', color: '#B4500B' },
  { name: 'Star Air',         code: 'S5', color: '#0B3D91' },
]

/** What to expect from us, beside the enquiry form. */
function promises({ loaded, replyMinutes, trainsEnabled }) {
  return [
    { icon: 'fa-clock', title: loaded ? `Reply within ${replyMinutes} minutes` : 'We reply on WhatsApp', text: 'During office hours' },
    { icon: 'fa-tag',   title: "We'll try to beat your quote", text: "If we can't, we'll tell you honestly" },
    ...(trainsEnabled
      ? [{ icon: 'fa-train', title: "Flight too costly? We'll check trains too", text: '15 years of railway booking experience' }]
      : []),
  ]
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
export default function LandingPage({ darkMode, setDarkMode }) {
  usePageMeta(PAGES.home)
  const settings = useSiteSettings()
  const services = settings.trainsEnabled ? [...SERVICES, TRAIN_SERVICE] : SERVICES

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-950 overflow-x-hidden">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />
      <main>

      {/* ═══════════════════════════════════════════════════════════════════════
          HERO — what we offer, with the enquiry form in the first screen
      ═══════════════════════════════════════════════════════════════════════ */}
      <section className="relative flex flex-col items-center justify-start pt-16 sm:pt-20 pb-16 sm:pb-20 overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #0d1a7a 0%, #1340d8 40%, #0ea5e9 75%, #38bdf8 100%)' }}>

        {/* Background texture — subtle grid */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.04]">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path d="M 48 0 L 0 0 0 48" fill="none" stroke="white" strokeWidth="0.8"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Glow orbs */}
        <div className="absolute top-1/4 -left-32 w-[500px] h-[500px] bg-blue-400/15 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 -right-32 w-[400px] h-[400px] bg-sky-300/15 rounded-full blur-[100px] pointer-events-none" />

        {/* Floating plane decoration */}
        <motion.div
          animate={{ y: [-16, 16, -16], x: [-4, 4, -4] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute right-6 top-1/3 hidden xl:block pointer-events-none select-none"
          style={{ opacity: 0.06 }}
        >
          <i className="fas fa-plane text-[200px] text-white" style={{ transform: 'rotate(-15deg)' }} />
        </motion.div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-5 sm:gap-8 lg:gap-12 lg:items-center pt-4 sm:pt-8">

          {/* On phones this sits above the form, so it is kept short enough for the first question to
              stay on the first screen. */}
          <div>
            <p className="text-white/80 text-xs sm:text-sm font-semibold mb-1.5 sm:mb-3">Travel agency in Ahmedabad</p>
            <h1 className="text-white font-black tracking-tight text-2xl leading-8 sm:text-4xl lg:text-5xl sm:leading-tight [text-wrap:balance]">
              Planning a holiday? Send us your quote before you pay.
            </h1>
            <p className="text-white/90 text-sm sm:text-lg mt-2 sm:mt-4 max-w-2xl [text-wrap:pretty]">
              We&apos;ll show you what&apos;s missing, explain the policies in plain words, and try to get you a better deal.
            </p>

            <ul className="mt-4 sm:mt-7 space-y-2 sm:space-y-4">
              {promises(settings).map(({ icon, title, text }) => (
                <li key={icon} className="flex items-start gap-3">
                  <i className={`fas ${icon} text-amber-300 text-sm sm:text-base w-5 text-center mt-0.5 sm:mt-1`} />
                  <p className="text-white leading-tight sm:leading-snug">
                    <span className="block text-sm sm:text-base font-bold">{title}</span>
                    <span className="block text-xs sm:text-sm text-white/85">{text}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <section id="enquiry" aria-label="Send us your trip"
            className="scroll-mt-20 bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl shadow-2xl shadow-black/20
                       border border-white/60 dark:border-gray-700 p-4 sm:p-7">
            <EnquiryForm source="HOMEPAGE" />
          </section>
        </div>

        {/* Bottom wave */}
        <div className="absolute bottom-0 left-0 right-0 leading-none">
          <svg viewBox="0 0 1440 72" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full dark:hidden" preserveAspectRatio="none">
            <path d="M0 72H1440V36C1200 72 960 0 720 36C480 72 240 0 0 36V72Z" fill="white"/>
          </svg>
          <svg viewBox="0 0 1440 72" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full hidden dark:block" preserveAspectRatio="none">
            <path d="M0 72H1440V36C1200 72 960 0 720 36C480 72 240 0 0 36V72Z" fill="#030712"/>
          </svg>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          FLIGHT SEARCH
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="flights" className="pt-14 pb-4 bg-white dark:bg-gray-950 scroll-mt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-6">
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mb-2">Search flights within India</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">See live fares now. You do not need an account.</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 p-4 sm:p-6 md:p-8">
            <FlightSearchWidget navigates />
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          AIRLINES STRIP
      ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-10 bg-white dark:bg-gray-950 border-b border-gray-100 dark:border-gray-800/50">
        <div className="max-w-5xl mx-auto px-4">
          <p className="text-center text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-6">
            All major airlines, one search
          </p>
          <div className="flex flex-wrap justify-center items-center gap-3">
            {AIRLINES.map((a) => (
              <div key={a.name}
                className="flex items-center gap-2.5 px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60
                           rounded-2xl border border-gray-100 dark:border-gray-700
                           hover:border-brand-200 dark:hover:border-brand-700
                           hover:bg-brand-50/50 dark:hover:bg-brand-900/10
                           hover:shadow-sm transition-all duration-200 cursor-default">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-black flex-shrink-0"
                  style={{ backgroundColor: a.color }}>
                  {a.code}
                </div>
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{a.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          POPULAR ROUTES
      ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-16 bg-white dark:bg-gray-950">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mb-2">
              Popular flights from {ORIGIN.city}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Non-stop flight times. Open a route for departures, airport tips and live fares.
            </p>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {FLIGHT_ROUTES.map((route) => (
              <li key={route.slug}>
                <Link to={routePath(route)}
                  className="flex items-center gap-3 h-full px-4 py-3.5 rounded-2xl border border-gray-100 dark:border-gray-700
                             bg-gray-50 dark:bg-gray-800/60 hover:border-brand-300 dark:hover:border-brand-600
                             hover:bg-brand-50/50 dark:hover:bg-brand-900/10 transition-colors">
                  <i className="fas fa-plane text-brand-500 text-sm" />
                  <span>
                    <span className="block text-sm font-bold text-gray-900 dark:text-white">{ORIGIN.city} to {route.city}</span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">{route.flightTime}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          SERVICES
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="services" className="py-20 bg-gray-50/70 dark:bg-gray-900 scroll-mt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.h2 {...fadeUp()} className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white text-center mb-10">
            What we help with
          </motion.h2>
          <ul className="flex flex-wrap justify-center gap-5">
            {services.map(({ icon, title, text, link }) => (
              <li key={title}
                className="w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.834rem)] rounded-2xl p-6 bg-white dark:bg-gray-800
                           border border-gray-100 dark:border-gray-700">
                <div className="w-11 h-11 text-brand-600 bg-brand-50 dark:bg-brand-900/30 dark:text-brand-400 rounded-xl flex items-center justify-center mb-4">
                  <i className={`fas ${icon} text-lg`} />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-base">{title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{text}</p>
                {link && (
                  <Link to={link.to} className="inline-block mt-3 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                    {link.label} <span aria-hidden="true">→</span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          HOW IT WORKS
      ═══════════════════════════════════════════════════════════════════════ */}
      <section id="how-it-works" className="py-20 bg-white dark:bg-gray-950 scroll-mt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.h2 {...fadeUp()} className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white text-center mb-10">
            How it works
          </motion.h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative">
            {/* Connecting line (desktop) */}
            <div className="hidden lg:block absolute top-12 left-[12.5%] right-[12.5%] h-px
                            bg-gradient-to-r from-transparent via-brand-200 dark:via-brand-800 to-transparent pointer-events-none" />

            {BOOKING_STEPS.map((s, i) => (
              <motion.div key={i} {...fadeUp(i * 0.09)}
                className="relative bg-white dark:bg-gray-800 rounded-2xl p-6
                           border border-gray-100 dark:border-gray-700 text-center
                           hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                {/* Step number */}
                <span className="absolute top-3.5 right-4 text-xs font-bold text-gray-600 dark:text-gray-300">
                  {i + 1}
                </span>
                {/* Icon circle */}
                <div className="relative w-14 h-14 mx-auto mb-5">
                  <div className="w-14 h-14 bg-gradient-to-br from-brand-600 to-brand-500 rounded-2xl
                                  flex items-center justify-center text-white text-xl shadow-lg shadow-brand-500/30">
                    <i className={`fas ${s.icon}`} />
                  </div>
                  {/* Glow */}
                  <div className="absolute inset-0 bg-brand-500/20 rounded-2xl blur-md -z-10" />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2">{s.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{s.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <TrustSection />

      {/* ═══════════════════════════════════════════════════════════════════════
          CTA BANNER
      ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-20 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0d1a7a 0%, #1340d8 50%, #0ea5e9 100%)' }}>
        {/* Dot pattern */}
        <div className="absolute inset-0 opacity-[0.06] pointer-events-none">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs><pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.5" fill="white"/></pattern></defs>
            <rect width="100%" height="100%" fill="url(#dots)" />
          </svg>
        </div>
        {/* Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-brand-400/20 blur-[120px] pointer-events-none" />

        <div className="relative max-w-2xl mx-auto px-4 text-center">
          <motion.div {...fadeUp()}>
            <div className="flex justify-center mb-7">
              <BrandLogo size="lg" transparent showText={false} className="drop-shadow-2xl" />
            </div>

            <h2 className="text-3xl md:text-4xl font-black text-white mb-4 leading-tight [text-wrap:balance]">
              Not sure about a quote you got?
            </h2>

            <p className="text-white/85 text-lg mb-8 leading-relaxed">
              Send it to us before you pay. It&apos;s free, and you don&apos;t need an account.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/check-my-quote"
                className="inline-flex items-center justify-center gap-2.5 bg-white text-brand-700
                           hover:bg-brand-50 font-bold px-8 py-4 rounded-2xl shadow-xl
                           hover:shadow-2xl hover:-translate-y-0.5 transition-all duration-200 text-base">
                Check my quote
              </Link>
              <Link to="/search"
                className="inline-flex items-center justify-center gap-2.5 bg-white/12 hover:bg-white/20
                           border border-white/25 text-white font-semibold px-8 py-4 rounded-2xl
                           hover:-translate-y-0.5 transition-all duration-200 text-base backdrop-blur-sm">
                <i className="fas fa-search" />Search flights
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      </main>
      <Footer />
    </div>
  )
}
