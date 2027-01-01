import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import CodeInput from '../../components/CodeInput'
import FormField from '../../components/FormField'
import PageHeader from '../../components/PageHeader'
import { agentAPI, isSignInExpired } from '../../services/api'
import { useAuth } from '../../store/AuthContext'
import { PHONE_ERROR, phoneDigits } from '../../utils/enquiry'
import usePageMeta from '../../utils/usePageMeta'
import useSignInCode from '../../utils/useSignInCode'

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const GST = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

function problems({ agencyName, contactPerson, mobile, city, gst, pan }) {
  const errors = {}
  if (!agencyName.trim())    errors.agencyName = 'Enter the name of your agency'
  if (!contactPerson.trim()) errors.contactPerson = 'Enter your name'
  if (!phoneDigits(mobile))  errors.mobile = PHONE_ERROR
  if (!city.trim())          errors.city = 'Enter your city'
  if (gst && !GST.test(gst)) errors.gst = 'This does not look like a GST number (15 characters)'
  if (pan && !PAN.test(pan)) errors.pan = 'This does not look like a PAN, such as ABCDE1234F'
  if (!gst && !pan)          errors.gst = 'Enter your GST number or your PAN'
  return errors
}

/** Proves the email with a code first. Someone already signed in skips that. */
export default function AgentApply({ darkMode, setDarkMode }) {
  usePageMeta({ title: 'Apply for an agent account', path: '/agent/apply', description: 'For travel agents', noindex: true })
  const { user, sessionRestored, verifyOtp, login, logout } = useAuth()
  const sender = useSignInCode()
  const navigate = useNavigate()

  const [step, setStep] = useState('CHECKING') // CHECKING, EMAIL, CODE, DETAILS
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ agencyName: null, contactPerson: null, mobile: null, city: '', gst: '', pan: '' })
  const [errors, setErrors] = useState({})

  /**
   * Shows the form only to someone who has something to apply for. Asks the server, because the browser
   * still has the status from the last sign-in, and applications are decided in between.
   */
  const continueSignedIn = async () => {
    let status = null
    try {
      status = (await agentAPI.me()).data.status
    } catch (err) {
      if (isSignInExpired(err)) { logout(); setStep('EMAIL'); return }
      // Never applied, or no answer: then the server refuses a second application itself.
    }
    if (status && status !== 'REJECTED') navigate('/agent', { replace: true }) // tells them where they stand
    else setStep('DETAILS')
  }

  useEffect(() => {
    if (!sessionRestored || busy) return
    if (user) { setEmail(user.email); continueSignedIn() } else setStep((now) => (now === 'CHECKING' ? 'EMAIL' : now))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionRestored, user?.email])

  const values = {
    ...form,
    agencyName:    form.agencyName    ?? '',
    contactPerson: form.contactPerson ?? [user?.firstName, user?.lastName].filter(Boolean).join(' '),
    mobile:        form.mobile        ?? user?.phone ?? '',
  }

  const set = (key) => (e) => {
    const value = key === 'gst' || key === 'pan' ? e.target.value.toUpperCase().replace(/\s/g, '') : e.target.value
    setForm((f) => ({ ...f, [key]: value }))
    setErrors(({ [key]: _, ...rest }) => rest)
  }

  const submitEmail = async (e) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErrors({ email: 'Enter a valid email address' }); return }
    if (await sender.send(email)) { setErrors({}); setCode(''); setStep('CODE') }
  }

  const submitCode = async (e) => {
    e.preventDefault()
    setBusy(true)
    const result = await verifyOtp(email.trim(), code.trim())
    if (!result.ok) { setErrors({ code: result.error }); setBusy(false); return }
    setErrors({})
    const { data } = await agentAPI.me().catch(() => ({ data: null }))
    if (data && data.status !== 'REJECTED') { await login(email.trim()); navigate('/agent', { replace: true }); return }
    setBusy(false)
    setStep('DETAILS')
  }

  const submitDetails = async (e) => {
    e.preventDefault()
    const found = problems(values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) { document.getElementById(`apply-${first}`)?.focus(); return }
    setBusy(true)
    try {
      await agentAPI.apply({ ...values, gst: values.gst || null, pan: values.pan || null })
      await login(email.trim()) // the account now exists, with its agent status
      navigate('/agent', { replace: true })
    } catch (err) {
      setBusy(false)
      const data = err?.response?.data
      if (isSignInExpired(err)) { logout(); setStep('EMAIL'); toast.error('Please verify your email again.') }
      else toast.error((!data?.timestamp && data?.error) || 'Not sent. Please try again.')
    }
  }

  const input = (key, props = {}) => ({
    id: `apply-${key}`,
    value: values[key],
    onChange: set(key),
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `apply-${key}-error` : undefined,
    className: `input-premium ${errors[key] ? '!border-red-500' : ''}`,
    ...props,
  })
  const button = (label) => (
    <button type="submit" disabled={busy} className="btn-primary w-full py-3.5 text-base">{busy ? 'Please wait' : label}</button>
  )

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />
      <PageHeader title="Agent account" crumb="Agent account" intro="For travel agencies. Once we approve your application, you search flights and send us bookings at agent prices." />

      <main id="content" className="max-w-xl mx-auto px-4 sm:px-6 w-full flex-1 -mt-8 pb-16">
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xl p-5 sm:p-8">
          {step === 'CHECKING' && <p className="text-sm text-gray-600 dark:text-gray-300 text-center py-8">Loading</p>}
          {step === 'EMAIL' && (
            <form onSubmit={submitEmail} noValidate className="space-y-5">
              <FormField id="apply-email" label="Your work email" error={errors.email || sender.error} help="We send a code to check that it is yours.">
                <input id="apply-email" type="email" autoComplete="email" value={email}
                  onChange={(e) => { setEmail(e.target.value); setErrors({}); sender.reset() }}
                  aria-invalid={!!(errors.email || sender.error)} aria-describedby={errors.email || sender.error ? 'apply-email-error' : 'apply-email-help'}
                  className={`input-premium ${errors.email || sender.error ? '!border-red-500' : ''}`} />
              </FormField>
              <button type="submit" disabled={sender.sending || sender.secondsLeft > 0} className="btn-primary w-full py-3.5 text-base">
                {sender.sending ? 'Please wait' : 'Send code'}
              </button>
              <p className="text-sm text-gray-600 dark:text-gray-300 text-center">
                Already an agent? <Link to="/login?next=/agent" className="font-semibold text-brand-600 dark:text-brand-400 underline">Agent login</Link>
              </p>
            </form>
          )}

          {step === 'CODE' && (
            <form onSubmit={submitCode} noValidate className="space-y-5">
              <FormField id="apply-code" label={`Code sent to ${email.trim()}`} error={errors.code}>
                <CodeInput id="apply-code" value={code} onChange={(digits) => { setCode(digits); setErrors({}) }} invalid={!!errors.code} />
              </FormField>
              {button('Continue')}
              <button type="button" onClick={() => { setErrors({}); sender.reset(); setStep('EMAIL') }} className="btn-ghost w-full justify-center text-sm">Use another email or send a new code</button>
            </form>
          )}

          {step === 'DETAILS' && (
            <form onSubmit={submitDetails} noValidate className="space-y-5">
              <p className="text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700/50 rounded-xl px-4 py-3 break-words">
                Agent account for <strong>{email.trim()}</strong>
                {user && <>. <button type="button" onClick={() => { logout(); setEmail(''); setStep('EMAIL') }} className="font-semibold text-brand-600 dark:text-brand-400 underline">Use another email</button></>}
              </p>
              <FormField id="apply-agencyName" label="Agency name" error={errors.agencyName}><input {...input('agencyName', { maxLength: 150, autoComplete: 'organization' })} /></FormField>
              <FormField id="apply-contactPerson" label="Contact person" error={errors.contactPerson}><input {...input('contactPerson', { maxLength: 100, autoComplete: 'name' })} /></FormField>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField id="apply-mobile" label="Mobile number" error={errors.mobile}><input {...input('mobile', { type: 'tel', maxLength: 25, autoComplete: 'tel' })} /></FormField>
                <FormField id="apply-city" label="City" error={errors.city}><input {...input('city', { maxLength: 80, autoComplete: 'address-level2' })} /></FormField>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField id="apply-gst" label="GST number" error={errors.gst} help="GST number or PAN, one is enough."><input {...input('gst', { maxLength: 15, autoComplete: 'off' })} /></FormField>
                <FormField id="apply-pan" label="PAN" error={errors.pan}><input {...input('pan', { maxLength: 10, autoComplete: 'off' })} /></FormField>
              </div>
              {button('Send application')}
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                We use these details to decide on your application and to run your agent account.{' '}
                <Link to="/privacy" target="_blank" className="underline">Privacy policy</Link>
              </p>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
