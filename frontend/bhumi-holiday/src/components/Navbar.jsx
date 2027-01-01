import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../store/AuthContext'
import BrandLogo from './Logo'

export default function Navbar({ darkMode, setDarkMode }) {
  const { user, logout } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const [scrolled,  setScrolled]  = useState(false)
  const [menuOpen,  setMenuOpen]  = useState(false)
  const [dropOpen,  setDropOpen]  = useState(false)
  const menuButton = useRef(null)
  const dropButton = useRef(null)
  const dropArea   = useRef(null)
  const navArea    = useRef(null)

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  // Escape closes whichever menu is open and gives the focus back to its button.
  useEffect(() => {
    if (!menuOpen && !dropOpen) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setMenuOpen(false); setDropOpen(false)
      ;(menuOpen ? menuButton : dropButton).current?.focus()
    }
    const onPointerDown = (e) => {
      if (!dropArea.current?.contains(e.target)) setDropOpen(false)
      if (!navArea.current?.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onPointerDown) }
  }, [menuOpen, dropOpen])

  const handleLogout = () => {
    logout(); navigate('/'); setDropOpen(false)
  }

  /** Props of a link to a page: marked when that page is open. */
  const page = (path) => {
    const active = location.pathname === path
    return { to: path, 'aria-current': active ? 'page' : undefined, active }
  }

  const navCls = 'bg-white shadow-sm dark:bg-gray-900'

  const isLight = true

  const linkBase = 'px-2.5 xl:px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap'
  const linkIdle = 'text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-800'
  const linkActive = 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'

  const barLink = (path, label) => {
    const { active, ...link } = page(path)
    return <Link {...link} className={`${linkBase} ${active ? linkActive : linkIdle}`}>{label}</Link>
  }

  const menuLink = (path, label, icon) => {
    const { active, ...link } = page(path)
    return (
      <Link key={path} {...link} onClick={() => setMenuOpen(false)}
        className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium
          ${active ? linkActive : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
        <i className={`fas ${icon} text-brand-500 w-4`} />{label}
      </Link>
    )
  }

  const quoteLink = (
    <Link to="/check-my-quote" onClick={() => setMenuOpen(false)} aria-current={location.pathname === '/check-my-quote' ? 'page' : undefined}
      className="flex items-center justify-center gap-2 px-3 py-3 mb-2 rounded-xl text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700">
      <i className="fas fa-clipboard-check" />Check my quote
    </Link>
  )
  const commonLinks = [
    menuLink('/search', 'Search flights', 'fa-search'),
    menuLink('/group-booking', 'Group bookings', 'fa-users'),
    menuLink('/how-payment-works', 'How payment works', 'fa-shield-alt'),
    menuLink('/about', 'About us', 'fa-info-circle'),
    menuLink('/contact', 'Contact us', 'fa-headset'),
  ]

  return (
    <nav ref={navArea} aria-label="Main" className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${navCls}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo ── */}
          <Link to="/" className="flex-shrink-0">
            <BrandLogo size="md" showText transparent={false} />
          </Link>

          {/* ── Desktop Nav ── */}
          <div className="hidden lg:flex items-center gap-0.5">
            {barLink('/search', 'Search flights')}
            {user && barLink('/dashboard', 'My trips')}
            {barLink('/group-booking', 'Group bookings')}
            {!user && (
              <>
                <a href="/#services" className={`${linkBase} ${linkIdle}`}>Services</a>
                <a href="/#how-it-works" className={`${linkBase} ${linkIdle}`}>How it works</a>
              </>
            )}
            {barLink('/contact', 'Contact')}
          </div>

          {/* ── Right side ── */}
          <div className="flex items-center gap-1 sm:gap-2">

            {/* Dark mode toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={!!darkMode}
              className={`p-2 min-w-[44px] min-h-[44px] rounded-lg transition-colors
                ${isLight
                  ? 'text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              title={darkMode ? 'Light mode' : 'Dark mode'}
            >
              <i className={`fas ${darkMode ? 'fa-sun' : 'fa-moon'} text-sm`} />
            </button>

            {/* User menu / Sign-in buttons */}
            {user ? (
              <div className="relative" ref={dropArea}>
                <button
                  ref={dropButton}
                  onClick={() => setDropOpen(!dropOpen)}
                  aria-expanded={dropOpen}
                  aria-label={`Account menu of ${user.firstName || user.email}`}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium transition-all
                    ${isLight
                      ? 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-300'
                      : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                >
                  <div className="w-7 h-7 rounded-lg bg-brand-600 text-white flex items-center justify-center text-xs font-bold">
                    {(user.firstName?.[0] || user.email?.[0] || 'U').toUpperCase()}
                  </div>
                  <span className="hidden sm:block">{user.firstName || user.email}</span>
                  <i className="fas fa-chevron-down text-xs opacity-60" />
                </button>

                <AnimatePresence>
                  {dropOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0,  scale: 1    }}
                      exit={{    opacity: 0, y: -8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-52 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                        <p className="text-xs text-gray-600 dark:text-gray-300">Signed in as</p>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user.email || user.firstName}</p>
                      </div>
                      <div className="py-1">
                        <Link to="/dashboard" onClick={() => setDropOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700">
                          <i className="fas fa-suitcase-rolling w-4 text-brand-500" />My trips
                        </Link>
                        <Link to="/search" onClick={() => setDropOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700">
                          <i className="fas fa-search w-4 text-brand-500" />Search flights
                        </Link>
                        <Link to="/contact" onClick={() => setDropOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700">
                          <i className="fas fa-headset w-4 text-brand-500" />Contact us
                        </Link>
                        {user.agentStatus && (
                          <Link to="/agent" onClick={() => setDropOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700">
                            <i className="fas fa-briefcase w-4 text-brand-500" />Agent area
                          </Link>
                        )}
                        {user.admin && (
                          <Link to="/admin/leads" onClick={() => setDropOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700">
                            <i className="fas fa-inbox w-4 text-brand-500" />Leads
                          </Link>
                        )}
                      </div>
                      <div className="border-t border-gray-100 dark:border-gray-700 py-1">
                        <button onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">
                          <i className="fas fa-sign-out-alt w-4" />Sign out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden lg:block">{barLink('/login', 'Sign in')}</div>
            )}

            {/* The one thing we want visitors to do */}
            <Link to="/check-my-quote" aria-current={location.pathname === '/check-my-quote' ? 'page' : undefined}
              className="hidden lg:inline-flex items-center h-10 px-4 rounded-xl bg-brand-600 text-white text-sm font-semibold
                         whitespace-nowrap shadow-sm hover:bg-brand-700 transition-colors">
              Check my quote
            </Link>

            {/* Mobile hamburger */}
            <button
              ref={menuButton}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className={`lg:hidden p-2 min-w-[44px] min-h-[44px] rounded-lg transition-colors
                ${isLight
                  ? 'text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
                  : 'text-white hover:bg-white/10'
                }`}
            >
              <i className={`fas ${menuOpen ? 'fa-times' : 'fa-bars'}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile menu ── */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{    opacity: 0, height: 0      }}
            className="lg:hidden bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800"
          >
            <div className="px-4 py-4 space-y-1">
              {user ? (
                <>
                  {/* User chip */}
                  <div className="flex items-center gap-3 p-3 bg-brand-50 dark:bg-brand-900/20 rounded-xl mb-3">
                    <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center text-sm font-bold">
                      {(user.firstName?.[0] || 'U').toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{user.firstName}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-300 break-all">{user.email}</p>
                    </div>
                  </div>
                  {quoteLink}
                  {menuLink('/dashboard', 'My trips', 'fa-suitcase-rolling')}
                  {commonLinks}
                  {user.agentStatus && menuLink('/agent', 'Agent area', 'fa-briefcase')}
                  {user.admin && menuLink('/admin/leads', 'Leads', 'fa-inbox')}
                  <button onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">
                    <i className="fas fa-sign-out-alt w-4" />Sign out
                  </button>
                </>
              ) : (
                <>
                  {quoteLink}
                  {commonLinks}
                  {menuLink('/login', 'Sign in', 'fa-user')}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
