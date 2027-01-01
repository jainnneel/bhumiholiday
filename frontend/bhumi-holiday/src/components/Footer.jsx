import { Link, useNavigate } from 'react-router-dom'
import BrandLogo from './Logo'
import { BRAND, FULL_ADDRESS, waLink, WA_MSG_GENERAL, WA_MSG_INTERNATIONAL } from '../utils/constants'
import { FLIGHT_ROUTES, ORIGIN, routePath } from '../utils/flightRoutes'
import { ENQUIRY_PATH } from '../utils/services'
import useHydrated from '../utils/useHydrated'
import { useAuth } from '../store/AuthContext'

const linkCls = 'inline-block py-3 sm:py-1.5 hover:text-white transition-colors'

export default function Footer() {
  // The year is left out of the static HTML: it would be wrong from 1 January until the next deploy.
  const hydrated = useHydrated()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <footer className="bg-gray-900 dark:bg-gray-950 text-gray-400 pt-12 pb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-x-4 gap-y-8 sm:gap-8 mb-8">

          {/* Brand */}
          <div className="col-span-2 sm:col-span-1">
            <div className="mb-4">
              <BrandLogo size="md" transparent className="opacity-90 hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-sm leading-relaxed text-gray-400 mb-4">
              A travel agency in Ahmedabad for flights, hotels and holiday packages. Send us your quote before you pay.
            </p>
            <a
              href={waLink(WA_MSG_GENERAL)}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25d366]/15 text-[#25d366] border border-[#25d366]/30 text-xs font-bold px-4 py-3 sm:py-2 rounded-full hover:bg-[#25d366]/25 transition-all"
            >
              <i className="fab fa-whatsapp text-sm" />Chat with us
            </a>
          </div>

          {/* Quick links */}
          <div>
            <h2 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Quick links</h2>
            <ul className="text-sm">
              <li><Link to="/" className={linkCls}>Home</Link></li>
              <li><Link to="/about" className={linkCls}>About us</Link></li>
              <li><Link to="/how-payment-works" className={linkCls}>How payment works</Link></li>
              <li><Link to="/check-my-quote" className={linkCls}>Check my quote</Link></li>
              <li><Link to="/search" className={linkCls}>Search flights</Link></li>
              {user ? (
                <>
                  <li><Link to="/dashboard" className={linkCls}>My trips</Link></li>
                  <li><button type="button" onClick={() => { logout(); navigate('/') }} className={linkCls}>Sign out</button></li>
                </>
              ) : (
                <>
                  <li><Link to="/login" className={linkCls}>Sign in</Link></li>
                  <li><Link to="/signup" className={linkCls}>Create account</Link></li>
                </>
              )}
              <li><Link to="/contact" className={linkCls}>Contact us</Link></li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h2 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Services</h2>
            <ul className="text-sm">
              <li><Link to="/search" className={linkCls}>Domestic flights</Link></li>
              <li>
                <a href={waLink(WA_MSG_INTERNATIONAL)}
                   target="_blank" rel="noopener noreferrer"
                   className="py-3 sm:py-1.5 hover:text-white transition-colors flex flex-wrap items-center gap-x-1.5">
                  International flights <span className="text-xs text-brand-300">(WhatsApp)</span>
                </a>
              </li>
              <li><Link to={ENQUIRY_PATH} className={linkCls}>Hotels</Link></li>
              <li><Link to={ENQUIRY_PATH} className={linkCls}>Holiday packages</Link></li>
              <li><Link to="/group-booking" className={linkCls}>Group and wedding bookings</Link></li>
              <li>
                <Link to="/contact#bank-details" className={linkCls}>Bank details</Link>
              </li>
            </ul>
          </div>

          {/* Popular routes */}
          <div className="col-span-2 sm:col-span-1">
            <h2 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Popular routes</h2>
            <ul className="text-sm grid grid-cols-2 gap-x-4 sm:block">
              {FLIGHT_ROUTES.map((route) => (
                <li key={route.slug}>
                  <Link to={routePath(route)} className={linkCls}>{ORIGIN.city} to {route.city}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 sm:col-span-1">
            <h2 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Contact us</h2>
            <ul className="space-y-1 text-sm">
              <li className="flex items-center gap-2">
                <i className="fas fa-phone-alt text-brand-400 w-4 flex-shrink-0" />
                <a href={BRAND.phoneTel} className={linkCls}>{BRAND.phoneIntl}</a>
              </li>
              <li className="flex items-center gap-2">
                <i className="fab fa-whatsapp text-green-400 w-4 flex-shrink-0" />
                <a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noreferrer" className={linkCls}>
                  WhatsApp: {BRAND.phoneIntl}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <i className="fas fa-envelope text-brand-400 w-4 flex-shrink-0" />
                <a href={BRAND.emailHref} className={linkCls}>{BRAND.email}</a>
              </li>
              <li className="flex items-start gap-2">
                <i className="fas fa-map-marker-alt text-brand-400 w-4 flex-shrink-0 mt-0.5" />
                <span>{FULL_ADDRESS}</span>
              </li>
              {BRAND.reviewsUrl && (
                <li className="flex items-center gap-2">
                  <i className="fas fa-star text-amber-400 w-4 flex-shrink-0" />
                  <a href={BRAND.reviewsUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>Read our Google reviews</a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-sm text-gray-400">
            © {hydrated ? `${new Date().getFullYear()} ` : ''}{BRAND.name} – All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-gray-400">
            <Link to="/privacy" className={linkCls}>Privacy policy</Link>
            <Link to="/terms"   className={linkCls}>Terms of use</Link>
            <Link to="/login?next=/agent" className={linkCls}>Agent login</Link>
            <span>Made with <span className="text-red-400">♥</span> in India</span>
            <div className="flex gap-3">
              <i className="fas fa-shield-alt text-brand-400" title="Secure" />
              <i className="fas fa-lock text-brand-400" title="Encrypted" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
