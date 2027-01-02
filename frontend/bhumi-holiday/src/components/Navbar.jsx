import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../store/AuthContext'
import { BRAND } from '../utils/constants'
import BrandLogo from './Logo'
import OpenNow from './OpenNow'

/** The same list on every screen size. */
const PAGES = [
  ['/search', 'Search flights'],
  ['/group-booking', 'Group bookings'],
  ['/how-payment-works', 'How payment works'],
  ['/about', 'About us'],
  ['/contact', 'Contact'],
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate  = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen,  setMenuOpen]  = useState(false)
  const [dropOpen,  setDropOpen]  = useState(false)
  const menuButton = useRef(null)
  const dropButton = useRef(null)
  const dropArea   = useRef(null)
  const navArea    = useRef(null)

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

  const close = () => { setMenuOpen(false); setDropOpen(false) }
  const signOut = () => { logout(); navigate('/'); close() }

  /** Marks the link of the page that is open. */
  const current = (path) => (pathname === path ? 'page' : undefined)

  const account = user && [
    ['/dashboard', 'My trips'],
    ...(user.agentStatus ? [['/agent', 'Agent area']] : []),
    ...(user.admin ? [['/admin/leads', 'Leads']] : []),
  ]

  const barCls = `inline-flex items-center min-h-[44px] text-sm font-semibold whitespace-nowrap border-b-2 border-transparent
    hover:border-field aria-[current]:border-action transition-colors`
  const menuCls = 'flex items-center min-h-[48px] text-base font-semibold aria-[current]:underline aria-[current]:underline-offset-4'

  return (
    <nav ref={navArea} aria-label="Main" className="fixed top-0 inset-x-0 z-50 bg-paper border-b border-line">
      <div className="wrap flex items-center gap-5 xl:gap-7 h-16 lg:h-20">
        <Link to="/" className="flex-shrink-0" onClick={close}><BrandLogo /></Link>

        <div className="hidden lg:flex items-center gap-4 xl:gap-6 mr-auto">
          {PAGES.map(([path, label]) => <Link key={path} to={path} aria-current={current(path)} className={barCls}>{label}</Link>)}
        </div>

        {/* Speaking to a person is what we sell, so the number has the place of honour. */}
        <a href={BRAND.phoneTel} className="hidden xl:block text-right leading-tight hover:text-link transition-colors">
          <span className="block font-semibold whitespace-nowrap">{BRAND.phoneIntl}</span>
          <OpenNow className="block text-xs text-ink-2 whitespace-nowrap" />
        </a>
        <a href={BRAND.phoneTel} aria-label={`Call ${BRAND.phoneIntl}`}
          className="btn btn-secondary btn-sm !px-0 w-11 xl:hidden ml-auto lg:ml-0">
          <i className="fas fa-phone-alt" />
        </a>

        {user ? (
          <div className="relative hidden lg:block" ref={dropArea}>
            <button ref={dropButton} type="button" onClick={() => setDropOpen(!dropOpen)} aria-expanded={dropOpen}
              className="btn btn-ghost btn-sm !px-2 max-w-[9rem]">
              <span className="truncate">{user.firstName || user.email}</span>
              <i className="fas fa-chevron-down text-xs" /><span className="sr-only">account menu</span>
            </button>
            {dropOpen && (
              <div className="pop absolute right-0 mt-1 w-60">
                <p className="px-4 pt-3 pb-2 text-sm text-ink-2 border-b border-line">
                  Signed in as <span className="block font-semibold text-ink truncate">{user.email || user.firstName}</span>
                </p>
                <div className="py-1">
                  {account.map(([path, label]) => (
                    <Link key={path} to={path} onClick={close} className="flex items-center min-h-[44px] px-4 text-sm font-semibold hover:bg-paper-2">{label}</Link>
                  ))}
                  <button type="button" onClick={signOut} className="w-full text-left min-h-[44px] px-4 text-sm font-semibold text-error hover:bg-paper-2">Sign out</button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <Link to="/login" aria-current={current('/login')} className={`${barCls} !hidden lg:!inline-flex`}>Sign in</Link>
        )}

        {/* The one thing we want visitors to do */}
        <Link to="/check-my-quote" aria-current={current('/check-my-quote')} className="btn btn-primary btn-sm !hidden lg:!inline-flex">Check my quote</Link>

        <button ref={menuButton} type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'} className="btn btn-secondary btn-sm lg:hidden">
          {menuOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      {menuOpen && (
        <div className="lg:hidden bg-paper border-t border-line max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <div className="wrap py-4">
            {user && <p className="text-sm text-ink-2 pb-2">Signed in as <span className="font-semibold text-ink break-all">{user.email || user.firstName}</span></p>}
            <Link to="/check-my-quote" onClick={close} aria-current={current('/check-my-quote')} className="btn btn-primary w-full">Check my quote</Link>
            <ul className="divide-y divide-line mt-3">
              {[...(account || []), ...PAGES, ...(user ? [] : [['/login', 'Sign in']])].map(([path, label]) => (
                <li key={path}><Link to={path} onClick={close} aria-current={current(path)} className={menuCls}>{label}</Link></li>
              ))}
              {user && <li><button type="button" onClick={signOut} className={`${menuCls} w-full text-error`}>Sign out</button></li>}
            </ul>
            <p className="text-sm text-ink-2 pt-3 border-t border-line">
              <a href={BRAND.phoneTel} className="link tap">{BRAND.phoneIntl}</a><br /><OpenNow />
            </p>
          </div>
        </div>
      )}
    </nav>
  )
}
