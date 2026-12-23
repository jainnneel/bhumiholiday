import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../store/AuthContext'
import CouponNotice from './CouponNotice'

/**
 * Coupon part of the search form: link, input with its check result, or the applied code.
 * Guests get a sign-in link instead, which brings them back to `returnTo`.
 */
export default function CouponField({ entry, returnTo }) {
  const { user, ownCode, activeCode, removeCode } = useAuth()
  const { editing, draft, check, open, cancel, type, verify } = entry
  const inputRef = useRef(null)
  const checking = check.status === 'checking'

  useEffect(() => {
    if (editing) { inputRef.current?.focus(); inputRef.current?.select() }
  }, [editing])

  if (!user) {
    return (
      <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
        <span className="w-6 h-6 bg-brand-50 dark:bg-brand-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
          <i className="fas fa-tag text-brand-500 text-xs" />
        </span>
        <span>
          Have a coupon code?{' '}
          <Link to="/login" state={{ returnTo }} className="font-semibold text-brand-600 dark:text-brand-400 underline">
            Sign in to use it
          </Link>
        </span>
      </p>
    )
  }

  if (editing) {
    // Said in both messages, so visitors know what the Search button will do next.
    const without = activeCode
      ? `If you search now, we'll use your coupon ${activeCode.toUpperCase()} instead.`
      : 'You can still search without it.'
    return (
      <div className="space-y-2">
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-400 pointer-events-none">
              <i className="fas fa-tag text-sm" />
            </span>
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); verify() } }}
              placeholder="Coupon code"
              aria-label="Coupon code"
              aria-invalid={check.status === 'invalid'}
              aria-describedby={check.status === 'invalid' || check.status === 'failed' ? 'coupon-message' : undefined}
              maxLength={40}
              autoComplete="off"
              className={`w-full pl-10 pr-4 py-3 rounded-xl border bg-white dark:bg-gray-700
                         text-sm font-mono font-semibold tracking-wider
                         text-gray-900 dark:text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-gray-400
                         focus:outline-none focus:ring-4 transition-all uppercase
                         ${check.status === 'invalid'
                           ? 'border-amber-400 dark:border-amber-600 focus:border-amber-500 focus:ring-amber-500/10'
                           : 'border-brand-300 dark:border-brand-600 focus:border-brand-500 focus:ring-brand-500/10'}`}
            />
          </div>
          <button type="button" onClick={verify} disabled={checking || !draft.trim()}
            className="flex-shrink-0 px-4 py-3 bg-brand-600 hover:bg-brand-700
                       text-white text-sm font-bold rounded-xl transition-all
                       hover:shadow-lg hover:shadow-brand-500/25 active:scale-95
                       disabled:opacity-60 disabled:pointer-events-none">
            {checking ? <><i className="fas fa-circle-notch fa-spin mr-1.5" />Checking</> : 'Apply'}
          </button>
          <button
            type="button"
            onClick={cancel}
            aria-label="Cancel coupon entry"
            className="flex-shrink-0 w-10 h-10 flex items-center justify-center
                       text-gray-400 hover:text-gray-600 hover:bg-gray-100
                       dark:hover:bg-gray-700 rounded-xl transition-all"
          >
            <i className="fas fa-times" />
          </button>
        </motion.div>

        {check.status === 'invalid' && (
          <CouponNotice id="coupon-message" code={check.code}>
            Please check the spelling and try again. {without}
          </CouponNotice>
        )}
        {check.status === 'failed' && (
          <p id="coupon-message" role="alert" className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            <i className="fas fa-exclamation-circle text-amber-500 mr-1.5" />
            We couldn&apos;t check your code just now. Press Apply to try again. {without}
          </p>
        )}
      </div>
    )
  }

  if (activeCode) {
    return (
      <motion.div
        role="status"
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1,  y:  0 }}
        className="flex items-center bg-emerald-50 dark:bg-emerald-900/20
                   border border-emerald-200 dark:border-emerald-700/60
                   rounded-xl px-3.5 py-2.5 gap-2 min-w-0"
      >
        <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
          <i className="fas fa-check text-white text-[9px]" />
        </div>

        {/* flex-1 + min-w-0 prevents overflow */}
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200 flex-shrink-0">Coupon</span>
          <span className="font-mono text-xs font-bold bg-emerald-200/70 dark:bg-emerald-900/50
                           text-emerald-900 dark:text-emerald-300 px-2 py-0.5 rounded-md
                           tracking-wide truncate max-w-[120px]">
            {activeCode.toUpperCase()}
          </span>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 flex-shrink-0 hidden sm:inline">applied</span>
        </div>

        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => open(activeCode.toUpperCase())}
            className="text-xs text-emerald-700 dark:text-emerald-400 hover:text-emerald-900
                       font-semibold px-2.5 py-1.5 rounded-lg hover:bg-emerald-200/50
                       transition-all whitespace-nowrap"
          >
            Change
          </button>
          <button
            type="button"
            onClick={removeCode}
            className="text-xs text-red-500 hover:text-red-700 font-semibold
                       px-2.5 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20
                       transition-all whitespace-nowrap"
          >
            Remove
          </button>
        </div>
      </motion.div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => open(ownCode.toUpperCase())}
      className="flex items-center gap-2 text-sm font-semibold text-brand-600 dark:text-brand-400
                 hover:text-brand-700 dark:hover:text-brand-300 transition-colors group"
    >
      <div className="w-6 h-6 bg-brand-50 dark:bg-brand-900/30 rounded-lg flex items-center justify-center
                      group-hover:bg-brand-100 dark:group-hover:bg-brand-900/50 transition-colors flex-shrink-0">
        <i className="fas fa-tag text-brand-500 text-xs" />
      </div>
      {ownCode
        ? <span>Apply coupon <span className="font-mono text-xs bg-brand-50 dark:bg-brand-900/30 px-1.5 py-0.5 rounded">{ownCode.toUpperCase()}</span></span>
        : <span>Have a coupon code?</span>}
    </button>
  )
}
