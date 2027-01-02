import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { authAPI, userAPI, TOKEN_KEY } from '../services/api'

const AuthContext = createContext(null)

/** The backend says coupenCode, older saved coupons say code. */
function normaliseCoupon(raw) {
  if (!raw) return null
  const code = raw.coupenCode || raw.code || ''
  return { ...raw, code, coupenCode: code }
}

const SESSION_KEY = 'bh_session'
const COUPON_KEY  = 'bh_coupon'
/** { own, typed } when the visitor removed their coupon or typed another one. */
const COUPON_CHOICE_KEY = 'bh_coupon_choice'
/** Last search in the agent area. Cleared on sign-out: agencies share computers. */
export const AGENT_SEARCH_KEY = 'bh_agent_search'

/**
 * @param {boolean} prerendered  the page already shows its static (signed-out) HTML, so
 *   do not start with the loading screen; the session is still restored right after.
 */
export function AuthProvider({ children, prerendered = false }) {
  const [user,          setUser]          = useState(null)   // user profile object
  const [coupon,        setCoupon]        = useState(null)   // coupon object
  const [couponApplied, setOwnApplied]    = useState(true)   // whether that coupon is active
  const [typedCode,     setTypedCode]     = useState('')     // another accepted code, used instead of it
  const [loading,       setLoading]       = useState(!prerendered)   // initial hydration
  const [sessionRestored, setSessionRestored] = useState(false) // until then `user` can be null for someone signed in

  // ── Coupon in use ────────────────────────────────────────────────────────────
  // Every search form and the coupon card read activeCode, so they always agree.
  // Empty for guests: the backend refuses coupons without a sign-in.
  const ownCode    = coupon?.coupenCode || coupon?.code || ''
  const activeCode = user ? typedCode || (couponApplied ? ownCode : '') : ''

  /** Turns the visitor's own coupon on or off. On replaces a typed code. */
  const setCouponApplied = useCallback((on) => {
    setOwnApplied(on)
    if (on) setTypedCode('')
  }, [])

  /** Uses a code the backend has accepted, whether it is the visitor's own or another. */
  const applyCode = useCallback((code) => {
    const isOwn = code.toLowerCase() === ownCode.toLowerCase()
    setOwnApplied(isOwn)
    setTypedCode(isOwn ? '' : code)
  }, [ownCode])

  const removeCode = useCallback(() => { setOwnApplied(false); setTypedCode('') }, [])

  // ── Hydrate from localStorage ────────────────────────────────────────────────
  useEffect(() => {
    try {
      const raw  = localStorage.getItem(SESSION_KEY)
      const rawC = localStorage.getItem(COUPON_KEY)
      if (raw)  setUser(JSON.parse(raw))
      if (rawC) setCoupon(JSON.parse(rawC))
      const choice = JSON.parse(localStorage.getItem(COUPON_CHOICE_KEY))
      if (choice) { setOwnApplied(choice.own === true); setTypedCode(choice.typed || '') }
    } catch { /* ignore */ }
    setLoading(false)
    setSessionRestored(true)
  }, [])

  // ── Persist user ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (user)  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
    else       localStorage.removeItem(SESSION_KEY)
  }, [user])

  // ── Persist coupon ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon))
    else        localStorage.removeItem(COUPON_KEY)
  }, [coupon])

  // ── Persist whether that coupon is applied ───────────────────────────────────
  useEffect(() => {
    if (!sessionRestored) return
    if (couponApplied && !typedCode) localStorage.removeItem(COUPON_CHOICE_KEY)
    else localStorage.setItem(COUPON_CHOICE_KEY, JSON.stringify({ own: couponApplied, typed: typedCode }))
  }, [sessionRestored, couponApplied, typedCode])

  // ── The visitor's own coupon, as the server has it now ───────────────────────
  // The browser keeps the coupon of the last sign-in, which can be weeks ago. In the meantime the team may
  // have changed it, deleted it or given it to someone else, and the search refuses it then.
  const refreshing = useRef(null)
  const refreshCoupon = useCallback(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return Promise.resolve()
    const isSamePerson = () => localStorage.getItem(TOKEN_KEY) === token
    refreshing.current ??= userAPI.getProfile()
      .then(({ data }) => { if (isSamePerson()) setCoupon(normaliseCoupon(data.coupon)) })
      .catch(() => { /* no answer: keep what we have. The server checks the coupon again in every search */ })
      .finally(() => { refreshing.current = null })
    return refreshing.current
  }, [])

  const signedIn = !!user
  useEffect(() => {
    if (sessionRestored && signedIn) refreshCoupon()
  }, [sessionRestored, signedIn, refreshCoupon])

  // ── sendOtp ──────────────────────────────────────────────────────────────────
  const sendOtp = useCallback(async (email) => {
    try {
      await authAPI.sendOtp(email)
      return { ok: true }
    } catch (err) {
      // Graceful local fallback when backend is unreachable
      if (import.meta.env.DEV) {
        const mockOtp = Math.floor(100000 + Math.random() * 900000).toString()
        sessionStorage.setItem('__mock_otp__' + email.toLowerCase(), mockOtp)
        return { ok: true }
      }
      const data = err?.response?.data
      return {
        ok: false,
        error: data?.message || (err?.response ? 'We could not send a code. Please try again.' : 'No connection. Check your internet and try again.'),
        retryAfter: data?.retryAfterSeconds || 0,
      }
    }
  }, [])

  // ── verifyOtp ────────────────────────────────────────────────────────────────
  const verifyOtp = useCallback(async (email, otp) => {
    try {
      const res = await authAPI.verifyOtp(email, otp)
      if (res.data?.token) localStorage.setItem(TOKEN_KEY, res.data.token)
      else                 localStorage.removeItem(TOKEN_KEY)
      return { ok: true }
    } catch (err) {
      // Dev fallback: compare against sessionStorage mock
      if (import.meta.env.DEV) {
        const saved = sessionStorage.getItem('__mock_otp__' + email.toLowerCase())
        if (saved === otp) return { ok: true }
      }
      return {
        ok:    false,
        error: err?.response?.data?.message || 'This code is not right. Please try again.',
      }
    }
  }, [])

  // ── signup ───────────────────────────────────────────────────────────────────
  /**
   * Calls POST /auth/signup.
   * Response shape: AuthResponse { success, userId, firstName, ... }. New accounts get no coupon.
   */
  const signup = useCallback(async (profile) => {
    try {
      const res  = await authAPI.signup(profile)
      const data = res.data  // AuthResponse

      if (!data.success && data.message) {
        return { ok: false, error: data.message }
      }

      // Build user object from response
      const userData = {
        id:        data.userId,
        firstName: data.firstName || profile.firstName,
        lastName:  data.lastName  || profile.lastName  || '',
        email:     data.email     || profile.email,
        phone:     data.phone     || profile.phone     || '',
        company:   data.company   || profile.company   || '',
        pan:       data.pan       || profile.pan       || '',
        gst:       data.gst       || profile.gst       || '',
        address:   data.address   || profile.address   || '',
      }
      setUser(userData)
      return { ok: true }
    } catch (err) {
      const msg = err?.response?.data?.message

      // Dev fallback when backend is unreachable
      if (import.meta.env.DEV) {
        setUser(profile)
        return { ok: true }
      }
      return { ok: false, error: msg || 'Signup failed. Please try again.' }
    }
  }, [])

  // ── login ────────────────────────────────────────────────────────────────────
  /**
   * After OTP verification the frontend calls login(email) to hydrate the user
   * profile and coupon from the backend.
   *
   * `notFound` in the answer: the code was right, but nobody has an account with this email yet.
   * @param {boolean} [existingOnly]  without the local stand-in account of the dev server
   */
  const login = useCallback(async (email, { existingOnly = false } = {}) => {
    try {
      // GET /user/profile returns UserProfileResponse { ..., coupon, admin } of whoever just signed in
      const res      = await userAPI.getProfile()
      const data     = res.data
      const userData = {
        id:        data.userId,
        firstName: data.firstName || email.split('@')[0],
        lastName:  data.lastName  || '',
        email:     data.email     || email,
        phone:     data.phone     || '',
        company:   data.company   || '',
        pan:       data.pan       || '',
        gst:       data.gst       || '',
        address:   data.address   || '',
        admin:     data.admin === true, // decides what is shown; the server checks every admin request
        agentStatus: data.agentStatus || null, // PENDING, APPROVED, REJECTED, BLOCKED; checked by the server too
      }
      setUser(userData)

      // Also when there is none: the one in this browser may be of whoever signed in before.
      const fetchedCoupon = normaliseCoupon(data.coupon)
      setCoupon(fetchedCoupon)
      if (fetchedCoupon) setCouponApplied(true)

      return { ok: true, user: userData }
    } catch (err) {
      const notFound = err?.response?.status === 404
      if (import.meta.env.DEV && !notFound && !existingOnly) {
        const mockUser = {
          email,
          firstName: email.split('@')[0],
          lastName:  '',
          phone:     '',
          company:   '',
        }
        setUser(mockUser)
        return { ok: true }
      }
      return {
        ok:    false,
        notFound,
        error: err?.response?.data?.message || 'Login failed. Please try again.',
      }
    }
  }, [])

  // ── logout ───────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    setUser(null)
    setCoupon(null)
    setCouponApplied(true)
    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(COUPON_KEY)
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(AGENT_SEARCH_KEY)
  }, [])

  const value = {
    user, coupon, couponApplied, loading, sessionRestored,
    ownCode, activeCode,
    setCouponApplied, applyCode, removeCode, refreshCoupon,
    sendOtp, verifyOtp, signup, login, logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
