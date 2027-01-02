import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import LoadingScreen from '../../components/LoadingScreen'
import WorkArea, { AreaMessage } from '../../components/WorkArea'
import NotFound from '../NotFound'
import AdminAgentBookings from './AdminAgentBookings'
import AdminAgentCoupons from './AdminAgentCoupons'
import { AdminAgent, AdminAgents } from './AdminAgents'
import AdminCoupons from './AdminCoupons'
import AdminLeads from './AdminLeads'
import AdminSettings from './AdminSettings'
import { adminAPI, isSignInExpired } from '../../services/api'
import { useAuth } from '../../store/AuthContext'

/** `count` names the number of useWaiting() shown beside the tab. */
const TABS = [
  { to: '/admin/leads',          label: 'Leads',          count: 'leads' },
  { to: '/admin/agents',         label: 'Agents',         count: 'agents' },
  { to: '/admin/agent-bookings', label: 'Agent bookings', count: 'bookings' },
  { to: '/admin/agent-coupons',  label: 'Agent coupons' },
  { to: '/admin/coupons',        label: 'Traveller coupons' },
  { to: '/admin/settings',       label: 'Settings' },
]
const COUNT_EVERY_MS = 60_000

/** How many new leads, applications and agent requests wait for an answer. Left out when it cannot be read. */
function useWaiting(active) {
  const [waiting, setWaiting] = useState({})
  const { pathname } = useLocation() // also after working on another tab

  useEffect(() => {
    if (!active) return undefined
    let current = true
    const keep = (key) => (number) => { if (current) setWaiting((now) => ({ ...now, [key]: number })) }
    const count = () => {
      adminAPI.leads({ status: 'NEW', page: 0 }).then(({ data }) => data.total).then(keep('leads')).catch(() => {})
      adminAPI.agents().then(({ data }) => data.filter(({ status }) => status === 'PENDING').length).then(keep('agents')).catch(() => {})
      adminAPI.agentBookings({ status: 'SENT', page: 0 }).then(({ data }) => data.total).then(keep('bookings')).catch(() => {})
    }
    count()
    const timer = setInterval(count, COUNT_EVERY_MS)
    return () => { current = false; clearInterval(timer) }
  }, [active, pathname])

  return waiting
}

/**
 * Everything under /admin. This file is public like the rest of the website, so it holds no
 * private data: the server checks the admin list again on every request the tabs make.
 */
export default function AdminArea(theme) {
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

  const waiting = useWaiting(access === 'allowed')

  if (access === 'checking') return <LoadingScreen />

  // Someone who was signed in as an admin gets told what to do. Everyone else sees "Page not found".
  if (access !== 'allowed' && access !== 'refused' && user?.admin) {
    const signInAgain = () => { logout(); navigate('/login?next=/admin/leads') }
    return access === 'expired' ? (
      <AreaMessage title="Please sign in again" text="Your sign-in has run out.">
        <button type="button" onClick={signInAgain} className="btn btn-primary">Sign in</button>
      </AreaMessage>
    ) : (
      <AreaMessage title="The server did not answer" text="Check your connection and try again.">
        <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">Try again</button>
      </AreaMessage>
    )
  }
  if (access !== 'allowed') return <NotFound {...theme} />

  return (
    <WorkArea {...theme} home="/admin/leads" name="Admin" navLabel="Admin" website
      tabs={TABS.map((tab) => ({ ...tab, count: waiting[tab.count] }))}>
      <Routes>
        <Route path="/" element={<Navigate to="/admin/leads" replace />} />
        <Route path="leads" element={<AdminLeads />} />
        <Route path="agents" element={<AdminAgents />} />
        <Route path="agents/:id" element={<AdminAgent />} />
        <Route path="agent-bookings" element={<AdminAgentBookings />} />
        <Route path="agent-coupons" element={<AdminAgentCoupons />} />
        <Route path="coupons" element={<AdminCoupons />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="*" element={<Navigate to="/admin/leads" replace />} />
      </Routes>
    </WorkArea>
  )
}
