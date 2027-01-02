import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/AuthContext'
import BrandLogo from './Logo'

const actionCls = 'inline-flex items-center min-h-[44px] px-2.5 text-sm font-semibold text-ink-2 hover:text-ink whitespace-nowrap transition-colors'

/**
 * Frame of the agent and the admin area: one slim bar that stays in view, and the page.
 *
 * @param {string} home   where the logo leads
 * @param {string} name   agency name, or "Admin"
 * @param {{to, label, end?, count?}[]} tabs   `count`: how many wait there
 */
export default function WorkArea({ home, name, navLabel, tabs, website = false, darkMode, setDarkMode, children }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const tabsRef = useRef(null)

  // On a phone the tabs scroll sideways, and the open one can lie outside. Moves only the row, not the page.
  useEffect(() => {
    const row = tabsRef.current
    const tab = row?.querySelector('[aria-current]')
    if (tab) row.scrollLeft = tab.offsetLeft - row.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2
  }, [pathname, tabs.length])

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-paper border-b border-line">
        <div className="wrap flex flex-wrap items-center gap-x-6 xl:h-16">
          <Link to={home} className="flex items-center gap-3 min-w-0 h-14 mr-auto xl:mr-0">
            <BrandLogo className="h-10" />
            <span className="font-semibold truncate max-w-[9rem] sm:max-w-xs xl:max-w-[14rem]">{name}</span>
          </Link>
          <nav ref={tabsRef} aria-label={navLabel} className="tabs order-last w-full xl:order-none xl:w-auto xl:mr-auto">
            {tabs.map(({ to, label, end, count }) => (
              <NavLink key={to} to={to} end={end} className="tab xl:min-h-[64px]">
                {label}
                {count > 0 && <span className="marked text-sm">{count}<span className="sr-only"> waiting</span></span>}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center -mr-2.5">
            {website && <Link to="/" className={`${actionCls} hidden sm:inline-flex`}>Website</Link>}
            <button type="button" onClick={() => setDarkMode(!darkMode)} className={actionCls} aria-label={darkMode ? 'Light mode' : 'Dark mode'}>
              {darkMode ? 'Light' : 'Dark'}<span className="hidden sm:inline">&nbsp;mode</span>
            </button>
            <button type="button" onClick={() => { logout(); navigate('/') }} className={actionCls}>Sign out</button>
          </div>
        </div>
      </header>
      <main id="content" className="wrap py-6 lg:py-8">{children}</main>
    </div>
  )
}

/** One message instead of the area: not approved yet, signed out, no answer from the server. */
export function AreaMessage({ title, text, children }) {
  return (
    <main id="content" className="wrap min-h-dvh flex flex-col justify-center py-16">
      <BrandLogo className="h-20 self-start mb-8" />
      <h1 className="head-page">{title}</h1>
      {text && <p className="text-lg text-ink-2 mt-4 max-w-xl">{text}</p>}
      <div className="flex flex-wrap items-center gap-3 mt-8">{children}</div>
    </main>
  )
}
