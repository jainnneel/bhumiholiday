import { Link, useNavigate } from 'react-router-dom'
import { BRAND, waLink, WA_MSG_GENERAL, WA_MSG_INTERNATIONAL } from '../utils/constants'
import { FLIGHT_ROUTES, ORIGIN, routePath } from '../utils/flightRoutes'
import { ENQUIRY_PATH } from '../utils/services'
import useHydrated from '../utils/useHydrated'
import { useAuth } from '../store/AuthContext'
import BrandLogo from './Logo'
import OpenNow from './OpenNow'

const linkCls = 'inline-flex items-center min-h-[44px] lg:min-h-[34px] hover:underline underline-offset-2'
const headCls = 'font-semibold mb-1'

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
    ['Your account', [
      ...(user ? [['/dashboard', 'My trips']] : [['/login', 'Sign in'], ['/signup', 'Create account']]),
      ['/search', 'Search flights'],
      ['/login?next=/agent', 'Agent login'],
    ]],
  ]

  return (
    <footer className="bg-paper-2 border-t border-line text-sm">
      <div className="wrap py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div>
            <Link to="/" className="inline-block"><BrandLogo className="h-20" /></Link>
            <address className="not-italic font-display text-2xl mt-5 max-w-sm">
              {BRAND.street}<br />{BRAND.city} {BRAND.pinCode}, {BRAND.state}, India
            </address>
            <ul className="mt-5">
              <li><a href={BRAND.phoneTel} className={`${linkCls} font-semibold text-base`}>{BRAND.phoneIntl}</a> <OpenNow className="text-ink-2 ml-2" /></li>
              <li><a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noopener noreferrer" className={linkCls}>Chat with us on WhatsApp</a></li>
              <li><a href={BRAND.emailHref} className={linkCls}>{BRAND.email}</a></li>
              {BRAND.reviewsUrl && <li><a href={BRAND.reviewsUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>Read our Google reviews</a></li>}
            </ul>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-8 content-start">
            {groups.map(([title, links]) => (
              <div key={title}>
                <h2 className={headCls}>{title}</h2>
                <ul>
                  {links.map(([to, label]) => (
                    <li key={label}>
                      {to.startsWith('http')
                        ? <a href={to} target="_blank" rel="noopener noreferrer" className={linkCls}>{label}</a>
                        : <Link to={to} className={linkCls}>{label}</Link>}
                    </li>
                  ))}
                  {title === 'Your account' && user && (
                    <li><button type="button" onClick={() => { logout(); navigate('/') }} className={linkCls}>Sign out</button></li>
                  )}
                </ul>
              </div>
            ))}
            <div className="col-span-full">
              <h2 className={headCls}>Flights from {ORIGIN.city} to</h2>
              <ul className="flex flex-wrap gap-x-5">
                {FLIGHT_ROUTES.map((route) => (
                  <li key={route.slug}>
                    <Link to={routePath(route)} className={linkCls}><span className="sr-only">{ORIGIN.city} to </span>{route.city}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-4 border-t border-line flex flex-wrap items-center gap-x-6 text-ink-2">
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
