import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import LoadingScreen from '../../components/LoadingScreen'
import WorkArea, { AreaMessage } from '../../components/WorkArea'
import { agentAPI, isSignInExpired } from '../../services/api'
import { useAuth } from '../../store/AuthContext'
import { longDayText } from '../../utils/agentUtils'
import usePageMeta from '../../utils/usePageMeta'
import AgentBookings from './AgentBookings'
import AgentCoupons from './AgentCoupons'
import AgentHome from './AgentHome'
import AgentProfile from './AgentProfile'

const TABS = [
  { to: '/agent',           label: 'Search', title: 'Search flights', end: true },
  { to: '/agent/enquiries', label: 'My requests' },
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
export default function AgentArea(theme) {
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
    const sentOn = state === 'PENDING' && agent?.appliedAt ? `You applied on ${longDayText(agent.appliedAt)}. ` : ''
    return (
      <AreaMessage title={title} text={sentOn + text}>
        {state === 'REJECTED' && <Link to="/agent/apply" className="btn btn-primary">Apply again</Link>}
        {state !== 'FAILED' && <Link to="/contact" className={`btn ${state === 'REJECTED' ? 'btn-secondary' : 'btn-primary'}`}>Contact us</Link>}
        <Link to="/" className="btn btn-secondary">Normal website</Link>
        <button type="button" onClick={signOut} className="btn btn-ghost">Sign out</button>
      </AreaMessage>
    )
  }

  /** The server said no in the middle of something: show the current status instead. */
  const onRefused = (err) => {
    if (isSignInExpired(err)) { setState('SIGN_IN'); return true }
    if (err?.response?.status !== 403) return false
    agentAPI.me().then(({ data }) => { setAgent(data); setState(data.status) }).catch(() => setState('FAILED'))
    return true
  }

  return (
    <WorkArea {...theme} home="/agent" name={agent.agencyName} navLabel="Agent area" tabs={TABS}>
      <Routes>
        <Route path="/" element={<AgentHome agent={agent} onRefused={onRefused} />} />
        <Route path="enquiries" element={<AgentBookings agent={agent} onRefused={onRefused} />} />
        <Route path="coupons" element={<AgentCoupons onRefused={onRefused} />} />
        <Route path="profile" element={<AgentProfile agent={agent} />} />
        <Route path="*" element={<Navigate to="/agent" replace />} />
      </Routes>
    </WorkArea>
  )
}
