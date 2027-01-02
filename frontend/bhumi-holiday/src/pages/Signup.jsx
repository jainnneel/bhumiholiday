import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../store/AuthContext'
import AuthFrame from '../components/AuthFrame'
import CodeInput from '../components/CodeInput'
import FormField from '../components/FormField'
import Notice from '../components/Notice'
import ResendCode from '../components/ResendCode'
import { hasLetter } from '../utils/enquiry'
import { afterSignIn } from '../utils/signIn'
import useSignInCode from '../utils/useSignInCode'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

// ── Regex validators ───────────────────────────────────────────────────────────
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

const STEPS = ['Your email', 'The code', 'Your details', 'Billing details']

export default function Signup(theme) {
  usePageMeta(PAGES.signup)
  const { verifyOtp, login, signup } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Comes from the sign-in page, where this email has just been confirmed with a code.
  const verifiedEmail = location.state?.verifiedEmail || ''
  const code = useSignInCode()

  const [step, setStep]       = useState(verifiedEmail ? 3 : 1)
  const [email, setEmail]     = useState(verifiedEmail)
  const [otp, setOtp]         = useState('')
  const [profile, setProfile] = useState({ firstName: '', lastName: '', phone: '', company: '' })
  const [billing, setBilling] = useState({ pan: '', gst: '', address: '' })
  const [errors, setErrors]   = useState({}) // by field name
  const [loading, setLoading] = useState(false)
  const [refused, setRefused] = useState('') // why the account was not created

  /** Shows what is wrong and moves the focus to the first field. True when nothing is. */
  const passes = (found) => {
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) document.getElementById(`signup-${first}`)?.focus()
    return !first
  }

  const goTo = (next) => { setErrors({}); setStep(next) }

  /* ─ Step 1: Send OTP ─ */
  const handleSendOtp = async (e) => {
    e.preventDefault()
    if (!passes(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? {} : { email: 'Enter a valid email address' })) return
    if (!await code.send(email)) { document.getElementById('signup-email')?.focus(); return }
    setOtp('')
    goTo(2)
  }

  /* ─ Step 2: Verify OTP ─ */
  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (!passes(otp.length === 6 ? {} : { otp: 'Enter the 6-digit code' })) return

    setLoading(true)
    const res = await verifyOtp(email.trim(), otp)
    // Someone with an account finds out now, and not after filling in everything.
    const existing = res.ok ? await login(email.trim(), { existingOnly: true }) : null
    setLoading(false)

    if (!res.ok) { passes({ otp: res.error }); return }
    if (existing.ok) {
      toast.success('You already have an account. We signed you in.')
      navigate(afterSignIn(location, existing.user), { replace: true })
      return
    }
    goTo(3)
  }

  const handleResend = async () => {
    setErrors({})
    if (!await code.send(email)) return
    setOtp('')
    document.getElementById('signup-otp')?.focus()
  }

  /* ─ Step 3: Profile → advance to billing ─ */
  const handleProfile = (e) => {
    e.preventDefault()
    const found = {}
    if (!hasLetter(profile.firstName)) found.firstName = 'Enter your first name'
    if (profile.phone.replace(/\D/g, '').length < 10) found.phone = 'Enter a valid 10-digit phone number'
    if (!profile.company.trim()) found.company = 'Enter your company or your full name'
    if (passes(found)) goTo(4)
  }

  const changeProfile = (e) => {
    const { name, value } = e.target
    setProfile((p) => ({ ...p, [name]: value }))
    setErrors(({ [name]: _, ...rest }) => rest)
  }

  /* ─ Billing real-time validation helper ─ */
  const validateBillingField = (name, value) => {
    if (name === 'pan') {
      if (!value.trim())                        return 'PAN card is required'
      if (!PAN_RE.test(value.trim().toUpperCase())) return 'Invalid PAN. The format is ABCDE1234F'
    }
    if (name === 'gst') {
      // GST is optional — only validate format when a value is provided
      if (value.trim() && !GST_RE.test(value.trim().toUpperCase()))
        return 'Invalid GST number. It has 15 characters, such as 27ABCDE1234F1Z5'
    }
    if (name === 'address') {
      if (!value.trim()) return 'Billing address is required'
    }
    return ''
  }

  const handleBillingChange = (e) => {
    const { name, value } = e.target
    const upper = (name === 'pan' || name === 'gst') ? value.toUpperCase() : value
    setBilling((b) => ({ ...b, [name]: upper }))
    // Real-time error update
    const err = validateBillingField(name, upper)
    setErrors(({ [name]: _, ...rest }) => (err ? { ...rest, [name]: err } : rest))
  }

  /* ─ Step 4: Submit signup ─ */
  const handleSignup = async (e) => {
    e.preventDefault()
    const found = {}
    for (const name of ['pan', 'gst', 'address']) {
      const err = validateBillingField(name, billing[name])
      if (err) found[name] = err
    }
    if (!passes(found)) return

    setLoading(true)
    setRefused('')
    const res = await signup({
      ...profile,
      email:   email.trim(),
      pan:     billing.pan.trim().toUpperCase(),
      gst:     billing.gst.trim().toUpperCase(),
      address: billing.address.trim(),
    })
    setLoading(false)

    if (res.ok) {
      toast.success('Your account is ready')
      navigate(location.state?.returnTo || '/dashboard')
    } else {
      setRefused(res.error || 'Your account was not created. Please try again.')
    }
  }

  /** Everything an input needs besides its value. */
  const field = (name) => ({
    id: `signup-${name}`,
    name,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `signup-${name}-error` : undefined,
    className: 'field',
  })
  const looksRight = (name, length) => !errors[name] && billing[name].length === length && (
    <p className="text-sm text-done mt-1.5">The format is right</p>
  )

  return (
    <AuthFrame {...theme} title="Create your account" intro="See your trips, tickets and check-in times in one place.">
      <p className="help">Step {step} of {STEPS.length}</p>
      <h2 className="head-3 mb-5">{STEPS[step - 1]}</h2>

      {step === 1 && (
        <form onSubmit={handleSendOtp} noValidate className="space-y-5">
          <FormField id="signup-email" label="Email address" error={errors.email || code.error} help="We email you a 6-digit code (OTP). You do not need a password.">
            <input type="email" autoComplete="email" value={email} placeholder="you@example.com" autoFocus
              onChange={(e) => { setEmail(e.target.value); setErrors({}); code.reset() }}
              {...field('email')}
              aria-invalid={!!(errors.email || code.error)}
              aria-describedby={errors.email || code.error ? 'signup-email-error' : 'signup-email-help'} />
          </FormField>
          <button type="submit" disabled={code.sending || code.secondsLeft > 0} className="btn btn-primary w-full">
            {code.sending ? 'Sending the code' : 'Send code'}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerifyOtp} noValidate className="space-y-5">
          <p role="status">We sent a code to <strong className="font-semibold break-all">{email}</strong></p>
          <FormField id="signup-otp" label="6-digit code" error={errors.otp}>
            <CodeInput id="signup-otp" value={otp} onChange={(digits) => { setOtp(digits); setErrors({}) }} invalid={!!errors.otp} />
          </FormField>
          <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? 'Checking the code' : 'Verify email'}</button>
          {code.error && <p role="alert" className="text-sm text-error">{code.error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <button type="button" onClick={() => { code.reset(); goTo(1) }} className="link tap">Change email</button>
            <ResendCode code={code} onResend={handleResend} />
          </div>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleProfile} noValidate className="space-y-5">
          <Notice role="status" tone="done">
            Your email <strong className="font-semibold break-all">{email.trim()}</strong> is confirmed. There is no account for it yet, so we need a few details.
          </Notice>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5 items-start">
            <FormField id="signup-firstName" label="First name" error={errors.firstName}>
              <input type="text" autoComplete="given-name" maxLength={50} value={profile.firstName} onChange={changeProfile} autoFocus {...field('firstName')} />
            </FormField>
            <FormField id="signup-lastName" label="Last name (optional)">
              <input type="text" autoComplete="family-name" maxLength={50} value={profile.lastName} onChange={changeProfile} {...field('lastName')} />
            </FormField>
          </div>
          <FormField id="signup-phone" label="Phone number" error={errors.phone}>
            <input type="tel" autoComplete="tel" value={profile.phone} onChange={changeProfile} placeholder="10-digit mobile number" {...field('phone')} />
          </FormField>
          <FormField id="signup-company" label="Company or full name" error={errors.company}>
            <input type="text" autoComplete="organization" value={profile.company} onChange={changeProfile} {...field('company')} />
          </FormField>
          <button type="submit" disabled={loading} className="btn btn-primary w-full">Continue to billing details</button>
        </form>
      )}

      {step === 4 && (
        <form onSubmit={handleSignup} noValidate className="space-y-5">
          <p>
            We need these for your GST invoice and use them only for that. We never sell your data. See our{' '}
            <a href="/privacy" target="_blank" rel="noopener" className="link">privacy policy</a>.
          </p>
          <FormField id="signup-pan" label="PAN card number" error={errors.pan}>
            <input type="text" autoComplete="off" value={billing.pan} onChange={handleBillingChange} maxLength={10} placeholder="ABCDE1234F" {...field('pan')} />
            {looksRight('pan', 10)}
          </FormField>
          <FormField id="signup-gst" label="GST number (optional)" error={errors.gst}>
            <input type="text" autoComplete="off" value={billing.gst} onChange={handleBillingChange} maxLength={15} placeholder="27ABCDE1234F1Z5" {...field('gst')} />
            {looksRight('gst', 15)}
          </FormField>
          <FormField id="signup-address" label="Billing address" error={errors.address}>
            <textarea autoComplete="street-address" value={billing.address} onChange={handleBillingChange} rows={3} placeholder="Street, city, state, PIN code" {...field('address')} />
          </FormField>

          {refused && <Notice role="alert" tone="error">{refused}</Notice>}
          <div className="flex gap-3">
            <button type="button" onClick={() => goTo(3)} className="btn btn-secondary">Back</button>
            <button type="submit" disabled={loading} className="btn btn-primary flex-1">{loading ? 'Creating' : 'Create account'}</button>
          </div>
        </form>
      )}

      <p className="mt-6 pt-5 border-t border-line">
        Already have an account? <Link to="/login" className="link tap">Sign in</Link>
      </p>
    </AuthFrame>
  )
}
