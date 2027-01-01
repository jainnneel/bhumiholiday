import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import LoadingScreen from '../../components/LoadingScreen'
import NotFound from '../NotFound'
import AdminAgentBookings from './AdminAgentBookings'
import AdminAgentCoupons from './AdminAgentCoupons'
import { AdminAgent, AdminAgents } from './AdminAgents'
import AdminCoupons from './AdminCoupons'
import AdminLeads from './AdminLeads'
import AdminSettings from './AdminSettings'
import AgencySettings from './AgencySettings'
import { adminAPI, isSignInExpired } from '../../services/api'
import { useAuth } from '../../store/AuthContext'

const TABS = [
  { to: '/admin/leads',    icon: 'fa-inbox', label: 'Leads' },
  { to: '/admin/agents',         icon: 'fa-briefcase', label: 'Agents' },
  { to: '/admin/agent-bookings', icon: 'fa-ticket',    label: 'Agent bookings' },
  { to: '/admin/agent-coupons',  icon: 'fa-tags',      label: 'Agent coupons' },
  { to: '/admin/coupons',  icon: 'fa-tag',   label: 'Traveller coupons' },
  { to: '/admin/settings', icon: 'fa-gear',  label: 'Settings' },
]

/**
 * Everything under /admin. This file is public like the rest of the website, so it holds no
 * private data: the server checks the admin list again on every request the tabs make.
 */
export default function AdminArea({ darkMode, setDarkMode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [access, setAccess] = useState('checking') // 'checking' | 'allowed' | 'refused' | 'expired' | 'failed'

  useEffect(() => {
    let current = true
    adminAPI.me()
      .then(() => 'allowed')
      .catch((err) => (isSignInExpired(err) ? 'expired' : err?.response ? 'refused' : 'failed'))
      .then((result) => { if (current) setAccess(result) })
    return () => { current = false }
  }, [user?.email])

  if (access === 'checking') return <LoadingScreen />

  // Someone who was signed in as an admin gets told what to do. Everyone else sees "Page not found".
  if (access !== 'allowed' && access !== 'refused' && user?.admin) {
    const signInAgain = () => { logout(); navigate('/login?next=/admin/leads') }
    return (
      <main id="content" className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center px-6 text-center">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            {access === 'expired' ? 'Please sign in again' : 'The server did not answer'}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-5">
            {access === 'expired' ? 'Your sign-in has run out.' : 'Check your connection and try again.'}
          </p>
          {access === 'expired'
            ? <button onClick={signInAgain} className="btn-primary">Sign in</button>
            : <button onClick={() => window.location.reload()} className="btn-primary">Try again</button>}
        </div>
      </main>
    )
  }
  if (access !== 'allowed') return <NotFound darkMode={darkMode} setDarkMode={setDarkMode} />

  const tabCls = ({ isActive }) =>
    `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${isActive
      ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'}`

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <header className="lg:sticky lg:top-0 z-40 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <nav aria-label="Admin" className="flex flex-wrap gap-1">
            {TABS.map(({ to, icon, label }) => (
              <NavLink key={to} to={to} className={tabCls}><i className={`fas ${icon} text-xs`} />{label}</NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1 text-sm">
            <Link to="/" className="px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">Website</Link>
            <button onClick={() => setDarkMode(!darkMode)} aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-10 h-10 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800">
              <i className={`fas ${darkMode ? 'fa-sun' : 'fa-moon'}`} />
            </button>
            <button onClick={() => { logout(); navigate('/') }}
              className="px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main id="content" className="max-w-6xl mx-auto px-3 sm:px-6 py-6">
        <Routes>
          <Route path="/" element={<Navigate to="/admin/leads" replace />} />
          <Route path="leads" element={<AdminLeads />} />
          <Route path="agents" element={<AdminAgents />} />
          <Route path="agents/:id" element={<AdminAgent />} />
          <Route path="agent-bookings" element={<AdminAgentBookings />} />
          <Route path="agent-coupons" element={<AdminAgentCoupons />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="settings" element={<><AdminSettings /><AgencySettings /></>} />
          <Route path="*" element={<Navigate to="/admin/leads" replace />} />
        </Routes>
      </main>
    </div>
  )
}
