import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../store/AuthContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BrandLogo from '../components/Logo'
import CodeInput from '../components/CodeInput'
import FormField from '../components/FormField'
import ResendCode from '../components/ResendCode'
import { afterSignIn } from '../utils/signIn'
import usePageMeta from '../utils/usePageMeta'
import useSignInCode from '../utils/useSignInCode'

const STEP = { EMAIL: 'email', OTP: 'otp' }

export default function Login({ darkMode, setDarkMode }) {
  usePageMeta({
    title: 'Sign in',
    path: '/login',
    description: 'Sign in to Bhumi Holidays with a one-time code sent to your email.',
    noindex: true,
  })
  const { verifyOtp, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const forAgents = new URLSearchParams(location.search).get('next') === '/agent'
  const code = useSignInCode()

  const [step, setStep]       = useState(STEP.EMAIL)
  const [email, setEmail]     = useState('')
  const [otp, setOtp]         = useState('')
  const [error, setError]     = useState('') // about the field of this step
  const [loading, setLoading] = useState(false)

  const changeEmail = (text) => { setEmail(text); setError(''); code.reset() }

  /* ── Send OTP ── */
  const handleSendOtp = async (e) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address')
      document.getElementById('login-email')?.focus()
      return
    }
    if (!await code.send(email)) { document.getElementById('login-email')?.focus(); return }
    toast.success('OTP sent to your email!')
    setOtp('')
    setStep(STEP.OTP)
  }

  /* ── Verify OTP & login ── */
  const handleVerify = async (e) => {
    e.preventDefault()
    const stop = (text) => { setError(text); document.getElementById('login-otp')?.focus() }
    if (otp.length < 6) { stop('Enter the 6-digit code'); return }

    setLoading(true)
    const verified = await verifyOtp(email.trim(), otp)
    const result = verified.ok ? await login(email.trim()) : verified
    setLoading(false)

    if (!result.ok) { stop(result.error); return }
    toast.success('Welcome back!')
    navigate(afterSignIn(location, result.user), { replace: true })
  }

  const handleResend = async () => {
    setError('')
    if (!await code.send(email)) return
    toast.success('OTP sent again!')
    setOtp('')
    document.getElementById('login-otp')?.focus()
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <main id="content" className="flex-1 flex items-center justify-center px-4 py-24">
        <div className="w-full max-w-md">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="flex justify-center mb-4">
              <BrandLogo size="lg" showText={false} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Welcome back</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{forAgents ? 'Agent login' : 'Sign in to Bhumi Holidays'}</p>
          </motion.div>

          {/* Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 p-8"
          >
            {step === STEP.EMAIL ? (
              <form onSubmit={handleSendOtp} noValidate className="space-y-5">
                <FormField id="login-email" label="Email address" error={error || code.error}>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
                      <i className="fas fa-envelope" />
                    </span>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => changeEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-invalid={!!(error || code.error)}
                      aria-describedby={error || code.error ? 'login-email-error' : undefined}
                      className={`input-premium pl-10 ${error || code.error ? '!border-red-500' : ''}`}
                      autoFocus
                    />
                  </div>
                </FormField>

                <button type="submit" disabled={code.sending || code.secondsLeft > 0} className="btn-primary w-full py-3.5">
                  {code.sending ? (
                    <><i className="fas fa-circle-notch fa-spin" /> Sending OTP...</>
                  ) : (
                    <><i className="fas fa-paper-plane" /> Send OTP</>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerify} noValidate className="space-y-5">
                <div className="text-center">
                  <div className="w-12 h-12 bg-brand-50 dark:bg-brand-900/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <i className="fas fa-shield-alt text-brand-600 dark:text-brand-400 text-xl" />
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Enter the 6-digit code sent to
                  </p>
                  <p className="font-semibold text-gray-900 dark:text-white text-sm mt-0.5 break-all">{email}</p>
                </div>

                <FormField id="login-otp" label="One-time password" error={error}>
                  <CodeInput id="login-otp" value={otp} onChange={(digits) => { setOtp(digits); setError('') }} invalid={!!error} />
                </FormField>

                <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
                  {loading ? (
                    <><i className="fas fa-circle-notch fa-spin" /> Verifying...</>
                  ) : (
                    <><i className="fas fa-check-circle" /> Verify and sign in</>
                  )}
                </button>

                {code.error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{code.error}</p>}
                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => { setStep(STEP.EMAIL); setError(''); code.reset() }}
                    className="text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100 font-medium"
                  >
                    <i className="fas fa-arrow-left mr-1" />Change email
                  </button>
                  <ResendCode code={code} onResend={handleResend} />
                </div>
              </form>
            )}

            {/* Divider */}
            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700 text-center text-sm text-gray-600 dark:text-gray-300">
              Don't have an account?{' '}
              <Link to={forAgents ? '/agent/apply' : '/signup'} className="text-brand-600 dark:text-brand-400 font-semibold hover:text-brand-700">
                {forAgents ? 'Apply for an agent account' : 'Sign up free'}
              </Link>
            </div>
          </motion.div>

          {/* Trust badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex items-center justify-center gap-6 mt-6 text-xs text-gray-600 dark:text-gray-300"
          >
            <span className="flex items-center gap-1"><i className="fas fa-lock text-brand-400" />Secure login</span>
            <span className="flex items-center gap-1"><i className="fas fa-shield-alt text-brand-400" />OTP verified</span>
            <span className="flex items-center gap-1"><i className="fas fa-user-shield text-brand-400" />Private</span>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
