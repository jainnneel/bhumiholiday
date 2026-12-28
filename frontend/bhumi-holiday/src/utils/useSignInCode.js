import { useEffect, useState } from 'react'
import { useAuth } from '../store/AuthContext'

const RESEND_AFTER_SECONDS = 60

/**
 * Sends sign-in codes and knows when asking for another one can work.
 *
 *   error        why the last code was not sent. Stays until the next try or a new email
 *   secondsLeft  until another code can be asked for
 */
export default function useSignInCode() {
  const { sendOtp } = useAuth()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [until, setUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  const secondsLeft = Math.max(0, Math.ceil((until - now) / 1000))
  const waiting = secondsLeft > 0

  useEffect(() => {
    if (!waiting) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [waiting])

  const wait = (seconds) => { const start = Date.now(); setNow(start); setUntil(start + seconds * 1000) }

  /** Resolves to true when the code is on its way. */
  const send = async (email) => {
    setSending(true)
    const result = await sendOtp(email.trim())
    setSending(false)
    setError(result.ok ? '' : result.error)
    wait(result.ok ? RESEND_AFTER_SECONDS : result.retryAfter || 0)
    return result.ok
  }

  /** For another email address, which has a limit of its own. */
  const reset = () => { setError(''); wait(0) }

  return { send, sending, error, secondsLeft, reset }
}
