import { useCallback, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { couponAPI, isSignInExpired } from '../services/api'
import { useAuth } from '../store/AuthContext'

const IDLE = { status: 'idle', code: '' }

/**
 * Typing a coupon code in the search form, for signed-in customers. A code is only applied
 * once the backend says it is valid.
 *
 *   check.status  'idle' | 'checking' | 'invalid' (backend said no) | 'failed' (no answer)
 *
 * @param {() => void} [onOpen]  the visitor starts to enter a code
 */
export default function useCouponEntry(onOpen) {
  const { user, ownCode, activeCode, applyCode, removeCode, refreshCoupon, logout } = useAuth()
  const [editing, setEditing] = useState(false)
  const [draft,   setDraft]   = useState('')
  const [check,   setCheck]   = useState(IDLE)
  const latest = useRef(0) // answers to anything but the latest check are ignored

  const reset = () => { latest.current += 1; setCheck(IDLE) }

  const open   = (code = '') => { reset(); setDraft(code); setEditing(true); onOpen?.() }
  const cancel = () => { reset(); setEditing(false) }
  const type   = (text) => { reset(); setDraft(text.toUpperCase()) }

  /** Checks the typed code and applies it if valid. Resolves to true when applied. */
  const verify = useCallback(async () => {
    const code = draft.trim()
    if (!code) return false
    const run = ++latest.current
    setCheck({ status: 'checking', code })
    let valid = null
    try {
      const { data } = await couponAPI.validate(code)
      if (typeof data?.valid === 'boolean') valid = data.valid
    } catch (err) {
      if (run === latest.current && isSignInExpired(err)) {
        // Signed out, the form asks them to sign in, and Search works without a coupon.
        toast.error('Please sign in again to use a coupon.')
        setCheck(IDLE)
        setEditing(false)
        logout()
        return false
      }
      /* no answer: reported as 'failed' below, never as an invalid code */
    }

    if (run !== latest.current) return false
    if (!valid) {
      setCheck({ status: valid === false ? 'invalid' : 'failed', code })
      if (valid === false && code.toLowerCase() === ownCode.toLowerCase()) refreshCoupon() // it has ended
      return false
    }
    applyCode(code)
    setCheck(IDLE)
    setEditing(false)
    return true
  }, [draft, ownCode, applyCode, refreshCoupon, logout])

  /**
   * The coupon to search with, checking a typed code that was never applied.
   * `ready: false` means stop, because the visitor has just been told about a problem.
   * Searching again with that same code goes ahead without it.
   */
  const resolve = async () => {
    if (!editing || !user) return { ready: true, code: activeCode || null }
    const code = draft.trim()
    if (!code) {
      removeCode()
      cancel()
      return { ready: true, code: null }
    }
    const alreadyTold = check.code === code && (check.status === 'invalid' || check.status === 'failed')
    if (alreadyTold) return { ready: true, code: activeCode || null }
    return (await verify()) ? { ready: true, code } : { ready: false, code: null }
  }

  return { editing, draft, check, open, cancel, type, verify, resolve }
}
