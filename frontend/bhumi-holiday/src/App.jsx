import { Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom'
import { useAuth } from './store/AuthContext'
import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import useHydrated from './utils/useHydrated'
import openAtPart from './utils/openAtPart'
import { afterSignIn } from './utils/signIn'

import LandingPage    from './pages/LandingPage'
import Login          from './pages/Login'
import Signup         from './pages/Signup'
import Dashboard      from './pages/Dashboard'
import FlightSearch   from './pages/FlightSearch'
import CouponSuccess  from './pages/CouponSuccess'
import ContactPage      from './pages/ContactPage'
import AboutPage        from './pages/AboutPage'
import PaymentPage      from './pages/PaymentPage'
import GroupQuotePage   from './pages/GroupQuotePage'
import CheckMyQuotePage from './pages/CheckMyQuotePage'
import PackagePage      from './pages/PackagePage'
import RoutePage        from './pages/RoutePage'
import PrivacyPage      from './pages/PrivacyPage'
import TermsPage        from './pages/TermsPage'
import NotFound         from './pages/NotFound'
import LoadingScreen    from './components/LoadingScreen'
import FloatingWhatsApp from './components/FloatingWhatsApp'

// Their own files, so visitors do not download them.
const AdminArea = lazy(() => import('./pages/admin/AdminArea'))
const AgentArea = lazy(() => import('./pages/agent/AgentArea'))
const AgentApply = lazy(() => import('./pages/agent/AgentApply'))

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user)   return <Navigate to="/login" replace />
  return children
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <LoadingScreen />
  if (user)    return <Navigate to={afterSignIn(location, user)} replace />
  return children
}

/**
 * @param {boolean} ready  false while the session is restored and the page is not there yet
 *
 * Start a newly opened page at its top, with the focus on its heading, so that screen readers read the
 * new page and Tab goes on from there. Back and Forward keep the browser's position.
 */
function useStartAtTop(ready) {
  const { pathname, hash, key } = useLocation()
  const navigationType = useNavigationType()
  const justOpened = useRef(true)
  useEffect(() => {
    if (!ready) return
    const opened = justOpened.current
    justOpened.current = false
    const target = hash && document.getElementById(hash.slice(1))
    if (navigationType === 'POP') {
      if (opened && target) openAtPart(target)
      return
    }
    // 'instant': index.css turns on smooth scrolling, which would glide up the new page.
    if (target) { target.scrollIntoView({ behavior: 'instant' }); return }
    window.scrollTo({ top: 0, behavior: 'instant' })
    // Not when the page has put the focus into its first field, like the login page.
    if (!document.activeElement?.closest('main')) focusOn(document.querySelector('h1'))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // key: a second click on a link to a part of this same page scrolls there again
  }, [ready, pathname, hash, hash && key])
}

/** For a heading or a page part, which cannot have the focus by itself. */
function focusOn(element) {
  if (!element) return
  element.tabIndex = -1
  element.focus({ preventScroll: true })
}

/** First stop of the Tab key, and only visible then. */
function SkipLink() {
  const skip = (e) => {
    e.preventDefault() // keeps #content out of the address
    const main = document.getElementById('content')
    focusOn(main)
    main?.scrollIntoView()
  }
  return (
    <a href="#content" onClick={skip}
      className="sr-only focus:not-sr-only focus:fixed focus:z-[400] focus:top-3 focus:left-3 focus:px-4 focus:py-3
                 focus:rounded focus:bg-paper focus:text-ink focus:font-semibold focus:shadow-pop">
      Skip to content
    </a>
  )
}

export default function App() {
  const { loading } = useAuth()
  const hydrated = useHydrated()
  const [darkChoice, setDarkMode] = useState(null) // null until the visitor uses the switch
  const darkMode = darkChoice ?? (hydrated && localStorage.getItem('bh_dark') === 'true')

  useEffect(() => {
    if (!hydrated) return
    document.documentElement.classList.toggle('dark', darkMode)
    localStorage.setItem('bh_dark', darkMode)
  }, [hydrated, darkMode])

  useStartAtTop(!loading)

  if (loading) return <LoadingScreen />

  return (
    <>
      <SkipLink />
      <Routes>
        <Route path="/" element={
          <LandingPage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/login" element={
          <GuestRoute>
            <Login darkMode={darkMode} setDarkMode={setDarkMode} />
          </GuestRoute>
        } />

        <Route path="/signup" element={
          <GuestRoute>
            <Signup darkMode={darkMode} setDarkMode={setDarkMode} />
          </GuestRoute>
        } />

        <Route path="/coupon-success" element={
          <ProtectedRoute>
            <CouponSuccess darkMode={darkMode} setDarkMode={setDarkMode} />
          </ProtectedRoute>
        } />

        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard darkMode={darkMode} setDarkMode={setDarkMode} />
          </ProtectedRoute>
        } />

        <Route path="/search" element={
          <FlightSearch darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/contact" element={
          <ContactPage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/about" element={
          <AboutPage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/how-payment-works" element={
          <PaymentPage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/group-booking" element={
          <GroupQuotePage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/check-my-quote" element={
          <CheckMyQuotePage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/packages/:slug" element={
          <PackagePage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/agent/apply" element={
          <Suspense fallback={<LoadingScreen />}>
            <AgentApply darkMode={darkMode} setDarkMode={setDarkMode} />
          </Suspense>
        } />

        <Route path="/agent/*" element={
          <Suspense fallback={<LoadingScreen />}>
            <AgentArea darkMode={darkMode} setDarkMode={setDarkMode} />
          </Suspense>
        } />

        <Route path="/admin/*" element={
          <Suspense fallback={<LoadingScreen />}>
            <AdminArea darkMode={darkMode} setDarkMode={setDarkMode} />
          </Suspense>
        } />

        <Route path="/flights/:slug" element={
          <RoutePage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/privacy" element={
          <PrivacyPage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="/terms" element={
          <TermsPage darkMode={darkMode} setDarkMode={setDarkMode} />
        } />

        <Route path="*" element={
          <NotFound darkMode={darkMode} setDarkMode={setDarkMode} />
        } />
      </Routes>
      <FloatingWhatsApp />
    </>
  )
}
