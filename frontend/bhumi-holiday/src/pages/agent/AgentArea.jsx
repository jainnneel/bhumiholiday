import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import BrandLogo from '../../components/Logo'
import LoadingScreen from '../../components/LoadingScreen'
import { agentAPI, isSignInExpired } from '../../services/api'
import { useAuth } from '../../store/AuthContext'
import usePageMeta from '../../utils/usePageMeta'
import AgentBookings from './AgentBookings'
import AgentCoupons from './AgentCoupons'
import AgentHome from './AgentHome'
import AgentProfile from './AgentProfile'

const TABS = [
  { to: '/agent',           label: 'Search', title: 'Search flights', end: true },
  { to: '/agent/enquiries', label: 'My enquiries' },
  { to: '/agent/coupons',   label: 'My coupons' },
  { to: '/agent/profile',   label: 'Profile' },
]

const MESSAGES = {
  PENDING:  { title: 'We are checking your application', text: 'We email you as soon as it is decided. You can use the normal website in the meantime.' },
  REJECTED: { title: 'We could not open an agent account', text: 'If something in your application was wrong, you can apply again. If you have a question, please contact us.' },
  BLOCKED:  { title: 'Your agent account is blocked', text: 'Please contact us if you think this is a mistake.' },
  FAILED:   { title: 'The server did not answer', text: 'Check your connection and reload the page.' },
}

/**
 * Everything under /agent. Kept apart from the traveller website: no quote form, packages or reviews.
 * The server checks on every request that the agent is still approved; this only picks what to show.
 */
export default function AgentArea({ darkMode, setDarkMode }) {
  const { user, logout, sessionRestored } = useAuth()
  const navigate = useNavigate()
  const [agent, setAgent] = useState(null)
  const [state, setState] = useState('LOADING') // or SIGN_IN, APPLY, FAILED, or an agent status
  const { pathname } = useLocation()
  const tab = state === 'APPROVED' && TABS.find(({ to }) => to === pathname)
  usePageMeta({
    title: tab ? `${tab.title || tab.label} | Agent area` : 'Agent area', path: '/agent', description: 'For travel agents', noindex: true,
  })

  useEffect(() => {
    if (!sessionRestored) return undefined
    let current = true
    agentAPI.me()
      .then(({ data }) => { if (current) { setAgent(data); setState(data.status) } })
      .catch((err) => {
        if (!current) return
        if (isSignInExpired(err)) setState('SIGN_IN')
        else setState(err?.response?.status === 404 ? 'APPLY' : 'FAILED')
      })
    return () => { current = false }
  }, [sessionRestored, user?.email])

  // An old sign-in would send the login page straight back here.
  useEffect(() => {
    if (state !== 'SIGN_IN') return
    if (user) logout()
    navigate('/login?next=/agent', { replace: true })
  }, [state, user, logout, navigate])

  if (state === 'LOADING' || state === 'SIGN_IN') return <LoadingScreen />
  if (state === 'APPLY') return <Navigate to="/agent/apply" replace />

  const signOut = () => { logout(); navigate('/') }

  if (state !== 'APPROVED') {
    const { title, text } = MESSAGES[state]
    return (
      <main id="content" className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center px-6 text-center">
        <div className="max-w-md">
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-3">{title}</h1>
          <p className="text-gray-600 dark:text-gray-300 leading-relaxed mb-6">{text}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {state === 'REJECTED' && <Link to="/agent/apply" className="btn-primary">Apply again</Link>}
            {state !== 'FAILED' && <Link to="/contact" className="btn-secondary">Contact us</Link>}
            <Link to="/" className="btn-ghost">Normal website</Link>
            <button onClick={signOut} className="btn-ghost">Sign out</button>
          </div>
        </div>
      </main>
    )
  }

  /** The server said no in the middle of something: show the current status instead. */
  const onRefused = (err) => {
    if (isSignInExpired(err)) { setState('SIGN_IN'); return true }
    if (err?.response?.status !== 403) return false
    agentAPI.me().then(({ data }) => { setAgent(data); setState(data.status) }).catch(() => setState('FAILED'))
    return true
  }

  const tabCls = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${isActive
      ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'}`

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <header className="sticky top-0 z-40 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <Link to="/agent" className="flex items-center gap-2 min-w-0">
              <BrandLogo size="sm" showText={false} />
              <span className="text-sm font-bold text-gray-900 dark:text-white truncate">{agent.agencyName}</span>
            </Link>
            <div className="flex items-center flex-shrink-0">
              <button onClick={() => setDarkMode(!darkMode)} aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="w-10 h-10 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800">
                <i className={`fas ${darkMode ? 'fa-sun' : 'fa-moon'}`} />
              </button>
              <button onClick={signOut} className="px-3 py-2 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
                Sign out
              </button>
            </div>
          </div>
          <nav aria-label="Agent area" className="flex gap-1 pb-2 -mx-1 px-1 overflow-x-auto scrollbar-hide">
            {TABS.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} className={tabCls}>{label}</NavLink>)}
          </nav>
        </div>
      </header>

      <main id="content" className="max-w-5xl mx-auto px-3 sm:px-6 py-5">
        <Routes>
          <Route path="/" element={<AgentHome agent={agent} onRefused={onRefused} />} />
          <Route path="enquiries" element={<AgentBookings agent={agent} onRefused={onRefused} />} />
          <Route path="coupons" element={<AgentCoupons onRefused={onRefused} />} />
          <Route path="profile" element={<AgentProfile agent={agent} />} />
          <Route path="*" element={<Navigate to="/agent" replace />} />
        </Routes>
      </main>
    </div>
  )
}
