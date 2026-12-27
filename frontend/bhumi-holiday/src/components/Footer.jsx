import { Link } from 'react-router-dom'
import BrandLogo from './Logo'
import { BRAND, FULL_ADDRESS, waLink, WA_MSG_GENERAL } from '../utils/constants'
import { FLIGHT_ROUTES, ORIGIN, routePath } from '../utils/flightRoutes'
import useHydrated from '../utils/useHydrated'

const linkCls = 'inline-block py-1.5 hover:text-white transition-colors'

export default function Footer() {
  // The year is left out of the static HTML: it would be wrong from 1 January until the next deploy.
  const hydrated = useHydrated()

  return (
    <footer className="bg-gray-900 dark:bg-gray-950 text-gray-400 pt-12 pb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 mb-8">

          {/* Brand */}
          <div>
            <div className="mb-4">
              <BrandLogo size="md" transparent className="opacity-90 hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-sm leading-relaxed text-gray-400 mb-4">
              A travel agency in Ahmedabad for flights, hotels and holiday packages. Send us your quote before you pay.
            </p>
            <a
              href={waLink(WA_MSG_GENERAL)}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25d366]/15 text-[#25d366] border border-[#25d366]/30 text-xs font-bold px-4 py-2 rounded-full hover:bg-[#25d366]/25 transition-all"
            >
              <i className="fab fa-whatsapp text-sm" />Chat with us
            </a>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Quick Links</h4>
            <ul className="text-sm">
              <li><Link to="/"        className="inline-block py-1.5 hover:text-white transition-colors">Home</Link></li>
              <li><Link to="/about"   className="inline-block py-1.5 hover:text-white transition-colors">About Us</Link></li>
              <li><Link to="/how-payment-works" className={linkCls}>How Payment Works</Link></li>
              <li><Link to="/check-my-quote" className={linkCls}>Check My Quote</Link></li>
              <li><Link to="/search"  className="inline-block py-1.5 hover:text-white transition-colors">Search Flights</Link></li>
              <li><Link to="/login"   className="inline-block py-1.5 hover:text-white transition-colors">Sign In</Link></li>
              <li><Link to="/signup"  className="inline-block py-1.5 hover:text-white transition-colors">Create Account</Link></li>
              <li><Link to="/contact" className="inline-block py-1.5 hover:text-white transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Services</h4>
            <ul className="text-sm">
              <li className="text-gray-400 py-1.5">Domestic Flights</li>
              <li>
                <a href={waLink('Hi, I want to inquire about international flights')}
                   target="_blank" rel="noopener noreferrer"
                   className="py-1.5 hover:text-white transition-colors flex items-center gap-1.5">
                  International Flights <span className="text-[10px] text-brand-400 font-bold">(WhatsApp)</span>
                </a>
              </li>
              <li className="text-gray-400 py-1.5">Hotels</li>
              <li className="text-gray-400 py-1.5">Holiday Packages</li>
              <li><Link to="/group-booking" className={linkCls}>Group and Wedding Bookings</Link></li>
              <li>
                <Link to="/contact#bank-details" className="inline-block py-1.5 hover:text-white transition-colors">Bank Details</Link>
              </li>
            </ul>
          </div>

          {/* Popular routes */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Popular Routes</h4>
            <ul className="text-sm">
              {FLIGHT_ROUTES.map((route) => (
                <li key={route.slug}>
                  <Link to={routePath(route)} className={linkCls}>{ORIGIN.city} to {route.city}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Contact Us</h4>
            <ul className="space-y-1 text-sm">
              <li className="flex items-center gap-2">
                <i className="fas fa-phone-alt text-brand-400 w-4 flex-shrink-0" />
                <a href={BRAND.phoneTel} className="inline-block py-1.5 hover:text-white transition-colors">{BRAND.phoneIntl}</a>
              </li>
              <li className="flex items-center gap-2">
                <i className="fab fa-whatsapp text-green-400 w-4 flex-shrink-0" />
                <a href={waLink(WA_MSG_GENERAL)} target="_blank" rel="noreferrer" className="inline-block py-1.5 hover:text-white transition-colors">
                  WhatsApp: {BRAND.phoneIntl}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <i className="fas fa-envelope text-brand-400 w-4 flex-shrink-0" />
                <a href={BRAND.emailHref} className="inline-block py-1.5 hover:text-white transition-colors">{BRAND.email}</a>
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
          <p className="text-sm text-gray-500">
            © {hydrated ? `${new Date().getFullYear()} ` : ''}{BRAND.name} – All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-gray-500">
            <Link to="/privacy" className="py-1.5 hover:text-white transition-colors">Privacy Policy</Link>
            <Link to="/terms"   className="py-1.5 hover:text-white transition-colors">Terms of Use</Link>
            <Link to="/login?next=/agent" className="py-1.5 hover:text-white transition-colors">Agent login</Link>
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
