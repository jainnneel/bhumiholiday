import { Link, useNavigate } from 'react-router-dom'
import { BRAND, waLink, WA_MSG_GENERAL, WA_MSG_INTERNATIONAL } from '../utils/constants'
import { FLIGHT_ROUTES, ORIGIN, routePath } from '../utils/flightRoutes'
import { ENQUIRY_PATH } from '../utils/services'
import useHydrated from '../utils/useHydrated'
import { useAuth } from '../store/AuthContext'
import BrandLogo from './Logo'
import OpenNow from './OpenNow'

const linkCls = 'inline-flex items-center min-h-[44px] lg:min-h-[34px] hover:underline underline-offset-2'
const headCls = 'font-display text-lg lg:max-xl:text-base mb-1.5'
const ACCOUNT = 'Your account'
/** Short links: next to each other on phones, where a column of them would be long. */
const shortListCls = 'max-sm:flex max-sm:flex-wrap gap-x-5'

export default function Footer({ darkMode, setDarkMode }) {
  // The year is left out of the static HTML: it would be wrong from 1 January until the next deploy.
  const hydrated = useHydrated()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const groups = [
    ['Services', [
      ['/search', 'Domestic flights'],
      [waLink(WA_MSG_INTERNATIONAL), 'International flights (WhatsApp)'],
      [ENQUIRY_PATH, 'Hotels'],
      [ENQUIRY_PATH, 'Holiday packages'],
      ['/group-booking', 'Group and wedding bookings'],
      ['/#services', 'All services'],
    ]],
    ['Before you pay', [
      ['/check-my-quote', 'Check my quote'],
      ['/how-payment-works', 'How payment works'],
      ['/contact#bank-details', 'Bank details'],
      ['/#how-it-works', 'How it works'],
      ['/about', 'About us'],
      ['/contact', 'Contact us'],
    ]],
    [ACCOUNT, [
      ...(user ? [['/dashboard', 'My trips']] : [['/login', 'Sign in'], ['/signup', 'Create account']]),
      ['/search', 'Search flights'],
      ['/login?next=/agent', 'Agent login'],
    ]],
  ]

  return (
    <footer className="bg-paper-2 border-t border-line text-sm">
      <div className="wrap pt-10 pb-6 lg:pt-12">
        {/* The next step, for whoever has read this far */}
        <div className="flex flex-wrap items-center gap-x-5 sm:gap-x-8 gap-y-5 pb-8 border-b border-line">
          <Link to="/"><BrandLogo className="h-16 sm:h-20" /></Link>
          <div className="mr-auto max-sm:flex-1">
            <p className="head-3 max-sm:text-xl">Talk to a person before you pay</p>
            <OpenNow className="block text-ink-2 mt-1" />
          </div>
          <div className="flex flex-wrap gap-3 max-sm:w-full">
            <a href={BRAND.phoneTel} className="btn btn-secondary btn-sm max-sm:flex-1"><i className="fas fa-phone-alt" />{BRAND.phoneIntl}</a>
            <a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm max-sm:flex-1">
              <i className="fab fa-whatsapp text-lg" />Chat with us on WhatsApp
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-8 pt-8
          lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1.3fr)_minmax(0,1.05fr)_minmax(0,0.85fr)_minmax(0,1.25fr)] xl:gap-x-10">
          <div className="col-span-2 sm:col-span-1">
            <h2 className={headCls}>Our office</h2>
            <address className="not-italic text-ink-2 lg:max-xl:text-xs leading-relaxed pt-1">
              {BRAND.streetLines.map((line) => <span key={line} className="block">{line}</span>)}
              {BRAND.city} {BRAND.pinCode}, {BRAND.state}, India
            </address>
            <a href={BRAND.emailHref} className={`${linkCls} mt-1.5`}>{BRAND.email}</a>
            {BRAND.reviewsUrl && <a href={BRAND.reviewsUrl} target="_blank" rel="noopener noreferrer" className={`${linkCls} flex`}>Read our Google reviews</a>}
          </div>

          {groups.map(([title, links]) => (
            <div key={title} className={title === ACCOUNT ? 'max-sm:col-span-2' : ''}>
              <h2 className={headCls}>{title}</h2>
              <ul className={title === ACCOUNT ? shortListCls : ''}>
                {links.map(([to, label]) => (
                  <li key={label}>
                    {to.startsWith('http')
                      ? <a href={to} target="_blank" rel="noopener noreferrer" className={linkCls}>{label}</a>
                      : <Link to={to} className={linkCls}>{label}</Link>}
                  </li>
                ))}
                {title === ACCOUNT && user && (
                  <li><button type="button" onClick={() => { logout(); navigate('/') }} className={linkCls}>Sign out</button></li>
                )}
              </ul>
            </div>
          ))}

          <div className="col-span-2 lg:col-span-1">
            <h2 className={headCls}>Flights from {ORIGIN.city}</h2>
            <ul className={`${shortListCls} sm:grid sm:grid-cols-2`}>
              {FLIGHT_ROUTES.map((route) => (
                <li key={route.slug}>
                  <Link to={routePath(route)} className={linkCls}><span className="sr-only">{ORIGIN.city} to </span>{route.city}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-3 border-t border-line flex flex-wrap items-center gap-x-6 text-ink-2">
          <p className="mr-auto py-2">© {hydrated ? `${new Date().getFullYear()} ` : ''}{BRAND.name}</p>
          <Link to="/privacy" className={linkCls}>Privacy policy</Link>
          <Link to="/terms" className={linkCls}>Terms of use</Link>
          <button type="button" onClick={() => setDarkMode(!darkMode)} className={linkCls}>
            {darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          </button>
        </div>
      </div>
    </footer>
  )
}
