import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../store/AuthContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BrandLogo from '../components/Logo'
import CodeInput from '../components/CodeInput'
import FormField from '../components/FormField'
import ResendCode from '../components/ResendCode'
import { hasLetter } from '../utils/enquiry'
import useSignInCode from '../utils/useSignInCode'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

// ── Regex validators ───────────────────────────────────────────────────────────
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

// ── Steps config ───────────────────────────────────────────────────────────────
const STEPS = [
  { id: 1, label: 'Email',   icon: 'fa-envelope'   },
  { id: 2, label: 'Verify',  icon: 'fa-shield-alt' },
  { id: 3, label: 'Profile', icon: 'fa-user'        },
  { id: 4, label: 'Billing', icon: 'fa-building'    },
]

export default function Signup({ darkMode, setDarkMode }) {
  usePageMeta(PAGES.signup)
  const { verifyOtp, signup } = useAuth()
  const navigate = useNavigate()
  const code = useSignInCode()

  const [step, setStep]       = useState(1)
  const [email, setEmail]     = useState('')
  const [otp, setOtp]         = useState('')
  const [profile, setProfile] = useState({ firstName: '', lastName: '', phone: '', company: '' })
  const [billing, setBilling] = useState({ pan: '', gst: '', address: '' })
  const [errors, setErrors]   = useState({}) // by field name
  const [loading, setLoading] = useState(false)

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
    toast.success('OTP sent!')
    setOtp('')
    goTo(2)
  }

  /* ─ Step 2: Verify OTP ─ */
  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (!passes(otp.length === 6 ? {} : { otp: 'Enter the 6-digit code' })) return

    setLoading(true)
    const res = await verifyOtp(email.trim(), otp)
    setLoading(false)

    if (res.ok) { toast.success('Email verified!'); goTo(3) }
    else        passes({ otp: res.error || 'Invalid OTP' })
  }

  const handleResend = async () => {
    setErrors({})
    if (!await code.send(email)) return
    toast.success('OTP sent again!')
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
    const res = await signup({
      ...profile,
      email:   email.trim(),
      pan:     billing.pan.trim().toUpperCase(),
      gst:     billing.gst.trim().toUpperCase(),
      address: billing.address.trim(),
    })
    setLoading(false)

    if (res.ok) {
      toast.success('Account created successfully!')
      navigate('/dashboard')
    } else {
      toast.error(res.error || 'Signup failed')
    }
  }

  const slideVariants = {
    enter:  { x: 40,  opacity: 0 },
    center: { x: 0,   opacity: 1 },
    exit:   { x: -40, opacity: 0 },
  }

  /** Everything an input needs besides its value. */
  const field = (name, icon = false) => ({
    id: `signup-${name}`,
    name,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `signup-${name}-error` : undefined,
    className: `input-premium ${icon ? 'pl-10' : ''} ${errors[name] ? '!border-red-500' : ''}`,
  })
  const iconCls = 'absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 text-sm'
  const required = <span className="text-red-600 dark:text-red-400">*</span>
  const optional = <span className="text-gray-600 dark:text-gray-300 font-normal">(optional)</span>
  const looksRight = (name, length, text) => !errors[name] && billing[name].length === length && (
    <p className="text-xs text-green-700 dark:text-green-400 mt-1 flex items-center gap-1">
      <i className="fas fa-check-circle text-xs" />{text}
    </p>
  )

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <main id="content" className="flex-1 flex items-center justify-center px-4 py-24">
        <div className="w-full max-w-md">

          {/* Header */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <BrandLogo size="lg" showText={false} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create your account</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">See your trips and tickets in one place</p>
          </motion.div>

          {/* Steps indicator */}
          <div className="flex items-center justify-center gap-1 mb-8">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center gap-1">
                <motion.div
                  animate={step === s.id ? { scale: 1.1 } : { scale: 1 }}
                  className={`flex items-center justify-center w-8 h-8 rounded-full border-2 text-xs font-bold transition-all
                    ${step > s.id
                      ? 'step-done'
                      : step === s.id
                        ? 'step-active'
                        : 'step-pending'
                    }`}
                >
                  {step > s.id ? <i className="fas fa-check text-xs" /> : s.id}
                </motion.div>
                <span className={`text-xs font-medium hidden sm:block
                  ${step === s.id ? 'text-brand-700 dark:text-brand-300' : 'text-gray-600 dark:text-gray-300'}`}>
                  {s.label}
                </span>
                {i < STEPS.length - 1 && (
                  <div className={`w-5 h-0.5 rounded-full mx-0.5 transition-all
                    ${step > s.id ? 'bg-emerald-400' : 'bg-gray-200 dark:bg-gray-700'}`} />
                )}
              </div>
            ))}
          </div>

          {/* Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 p-8 overflow-hidden"
          >
            <AnimatePresence mode="wait" initial={false}>

              {/* ── Step 1: Email ── */}
              {step === 1 && (
                <motion.form key="step1" variants={slideVariants} initial="enter" animate="center" exit="exit"
                  transition={{ duration: 0.25 }} onSubmit={handleSendOtp} noValidate className="space-y-5">
                  <div className="text-center mb-2">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Enter your email</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">We'll send you a verification code</p>
                  </div>
                  <FormField id="signup-email" label="Email address" error={errors.email || code.error}>
                    <div className="relative">
                      <span className={iconCls}><i className="fas fa-envelope" /></span>
                      <input type="email" autoComplete="email" value={email} placeholder="you@example.com" autoFocus
                        onChange={(e) => { setEmail(e.target.value); setErrors({}); code.reset() }}
                        {...field('email', true)}
                        aria-invalid={!!(errors.email || code.error)}
                        aria-describedby={errors.email || code.error ? 'signup-email-error' : undefined} />
                    </div>
                  </FormField>
                  <button type="submit" disabled={code.sending || code.secondsLeft > 0} className="btn-primary w-full py-3.5">
                    {code.sending ? <><i className="fas fa-circle-notch fa-spin" /> Sending...</> : <><i className="fas fa-paper-plane" /> Send OTP</>}
                  </button>
                </motion.form>
              )}

              {/* ── Step 2: OTP ── */}
              {step === 2 && (
                <motion.form key="step2" variants={slideVariants} initial="enter" animate="center" exit="exit"
                  transition={{ duration: 0.25 }} onSubmit={handleVerifyOtp} noValidate className="space-y-5">
                  <div className="text-center mb-2">
                    <div className="w-12 h-12 bg-brand-50 dark:bg-brand-900/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <i className="fas fa-shield-alt text-brand-600 text-xl" />
                    </div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Verify your email</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Code sent to <strong className="text-gray-700 dark:text-gray-300">{email}</strong>
                    </p>
                  </div>
                  <FormField id="signup-otp" label="One-time password" error={errors.otp}>
                    <CodeInput id="signup-otp" value={otp} onChange={(digits) => { setOtp(digits); setErrors({}) }} invalid={!!errors.otp} />
                  </FormField>
                  <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
                    {loading ? <><i className="fas fa-circle-notch fa-spin" /> Verifying...</> : <><i className="fas fa-check-circle" /> Verify email</>}
                  </button>
                  {code.error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{code.error}</p>}
                  <div className="flex justify-between items-center text-sm">
                    <button type="button" onClick={() => { code.reset(); goTo(1) }} className="text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100 font-medium">
                      <i className="fas fa-arrow-left mr-1" />Back
                    </button>
                    <ResendCode code={code} onResend={handleResend} />
                  </div>
                </motion.form>
              )}

              {/* ── Step 3: Personal Profile ── */}
              {step === 3 && (
                <motion.form key="step3" variants={slideVariants} initial="enter" animate="center" exit="exit"
                  transition={{ duration: 0.25 }} onSubmit={handleProfile} noValidate className="space-y-4">
                  <div className="text-center mb-2">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Personal details</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Tell us about yourself</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 items-start">
                    <FormField id="signup-firstName" label={<>First name {required}</>} error={errors.firstName}>
                      <input type="text" autoComplete="given-name" maxLength={50} value={profile.firstName} onChange={changeProfile}
                        placeholder="John" {...field('firstName')} />
                    </FormField>
                    <FormField id="signup-lastName" label="Last name">
                      <input type="text" autoComplete="family-name" maxLength={50} value={profile.lastName} onChange={changeProfile}
                        placeholder="Doe" {...field('lastName')} />
                    </FormField>
                  </div>

                  <FormField id="signup-phone" label={<>Phone number {required}</>} error={errors.phone}>
                    <div className="relative">
                      <span className={iconCls}><i className="fas fa-phone" /></span>
                      <input type="tel" autoComplete="tel" value={profile.phone} onChange={changeProfile}
                        placeholder="10-digit mobile number" {...field('phone', true)} />
                    </div>
                  </FormField>

                  <FormField id="signup-company" label={<>Company or full name {required}</>} error={errors.company}>
                    <div className="relative">
                      <span className={iconCls}><i className="fas fa-building" /></span>
                      <input type="text" autoComplete="organization" value={profile.company} onChange={changeProfile}
                        placeholder="Company name or your full name" {...field('company', true)} />
                    </div>
                  </FormField>

                  <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 mt-2">
                    <i className="fas fa-arrow-right" /> Continue to billing details
                  </button>
                </motion.form>
              )}

              {/* ── Step 4: Billing Details ── */}
              {step === 4 && (
                <motion.form key="step4" variants={slideVariants} initial="enter" animate="center" exit="exit"
                  transition={{ duration: 0.25 }} onSubmit={handleSignup} noValidate className="space-y-4">
                  <div className="text-center mb-2">
                    <div className="w-12 h-12 bg-amber-50 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <i className="fas fa-building text-amber-600 dark:text-amber-400 text-xl" />
                    </div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Billing details</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Required for invoicing &amp; GST compliance</p>
                  </div>

                  <FormField id="signup-pan" label={<>PAN card number {required}</>} error={errors.pan}>
                    <div className="relative">
                      <span className={iconCls}><i className="fas fa-id-card" /></span>
                      <input type="text" autoComplete="off" value={billing.pan} onChange={handleBillingChange}
                        maxLength={10} placeholder="ABCDE1234F" {...field('pan', true)} />
                    </div>
                    {looksRight('pan', 10, 'Valid PAN format')}
                  </FormField>

                  <FormField id="signup-gst" label={<>GST number {optional}</>} error={errors.gst}>
                    <div className="relative">
                      <span className={iconCls}><i className="fas fa-receipt" /></span>
                      <input type="text" autoComplete="off" value={billing.gst} onChange={handleBillingChange}
                        maxLength={15} placeholder="27ABCDE1234F1Z5" {...field('gst', true)} />
                    </div>
                    {looksRight('gst', 15, 'Valid GST format')}
                  </FormField>

                  <FormField id="signup-address" label={<>Billing address {required}</>} error={errors.address}>
                    <textarea autoComplete="street-address" value={billing.address} onChange={handleBillingChange}
                      rows={3} placeholder="Street, city, state, PIN code" {...field('address')} />
                  </FormField>

                  {/* Info note */}
                  <div className="flex items-start gap-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl px-3.5 py-2.5">
                    <i className="fas fa-info-circle text-blue-500 mt-0.5 flex-shrink-0 text-sm" />
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      Your PAN &amp; GST are used only for GST-compliant invoicing. We never sell your data: see our{' '}
                      <a href="/privacy" target="_blank" rel="noopener" className="font-semibold underline">privacy policy</a>.
                    </p>
                  </div>

                  <div className="flex gap-3 mt-2">
                    <button type="button" onClick={() => goTo(3)}
                      className="btn-secondary flex-1 py-3 text-sm">
                      <i className="fas fa-arrow-left mr-1" />Back
                    </button>
                    <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
                      {loading
                        ? <><i className="fas fa-circle-notch fa-spin" /> Creating…</>
                        : <><i className="fas fa-rocket" /> Create account</>
                      }
                    </button>
                  </div>
                </motion.form>
              )}

            </AnimatePresence>

            {/* Sign in link */}
            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700 text-center text-sm text-gray-600 dark:text-gray-300">
              Already have an account?{' '}
              <Link to="/login" className="text-brand-600 dark:text-brand-400 font-semibold hover:text-brand-700">Sign in</Link>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
