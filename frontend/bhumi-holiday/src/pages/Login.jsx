import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/AuthContext'
import AuthFrame from '../components/AuthFrame'
import CodeInput from '../components/CodeInput'
import FormField from '../components/FormField'
import ResendCode from '../components/ResendCode'
import { afterSignIn } from '../utils/signIn'
import usePageMeta from '../utils/usePageMeta'
import useSignInCode from '../utils/useSignInCode'

const STEP = { EMAIL: 'email', OTP: 'otp' }

export default function Login(theme) {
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

    if (result.notFound) {
      // The code was right. Sign-up goes on from here, without asking for the email again.
      navigate(forAgents ? '/agent/apply' : '/signup', { state: { ...location.state, verifiedEmail: email.trim() } })
      return
    }
    if (!result.ok) { stop(result.error); return }
    navigate(afterSignIn(location, result.user), { replace: true })
  }

  const handleResend = async () => {
    setError('')
    if (!await code.send(email)) return
    setOtp('')
    document.getElementById('login-otp')?.focus()
  }

  return (
    <AuthFrame {...theme} title={forAgents ? 'Agent login' : 'Sign in'} intro="We email you a 6-digit code (OTP). You do not need a password.">
      {step === STEP.EMAIL ? (
        <form onSubmit={handleSendOtp} noValidate className="space-y-5">
          <FormField id="login-email" label="Email address" error={error || code.error}>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => changeEmail(e.target.value)}
              placeholder="you@example.com"
              aria-invalid={!!(error || code.error)}
              aria-describedby={error || code.error ? 'login-email-error' : undefined}
              className="field"
              autoFocus
            />
          </FormField>
          <button type="submit" disabled={code.sending || code.secondsLeft > 0} className="btn btn-primary w-full">
            {code.sending ? 'Sending the code' : 'Send code'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerify} noValidate className="space-y-5">
          <p role="status">We sent a code to <strong className="font-semibold break-all">{email}</strong></p>
          <FormField id="login-otp" label="6-digit code" error={error}>
            <CodeInput id="login-otp" value={otp} onChange={(digits) => { setOtp(digits); setError('') }} invalid={!!error} />
          </FormField>
          <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? 'Checking the code' : 'Verify and sign in'}</button>

          {code.error && <p role="alert" className="text-sm text-error">{code.error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <button type="button" onClick={() => { setStep(STEP.EMAIL); setError(''); code.reset() }} className="link tap">Change email</button>
            <ResendCode code={code} onResend={handleResend} />
          </div>
        </form>
      )}

      <p className="mt-6 pt-5 border-t border-line">
        Don&apos;t have an account?{' '}
        <Link to={forAgents ? '/agent/apply' : '/signup'} className="link tap">{forAgents ? 'Apply for an agent account' : 'Create one'}</Link>
      </p>
    </AuthFrame>
  )
}
