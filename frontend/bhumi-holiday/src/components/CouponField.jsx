import { useEffect, useRef } from 'react'
import { useAuth } from '../store/AuthContext'
import CouponNotice from './CouponNotice'

/**
 * Coupon part of the search form: link, input with its check result, or the applied code.
 * For signed-in customers only: guests are not told about coupons.
 */
export default function CouponField({ entry }) {
  const { user, ownCode, activeCode, removeCode } = useAuth()
  const { editing, draft, check, open, cancel, type, verify } = entry
  const inputRef = useRef(null)
  const checking = check.status === 'checking'

  useEffect(() => {
    if (editing) { inputRef.current?.focus(); inputRef.current?.select() }
  }, [editing])

  if (!user) return null

  if (editing) {
    // Said in both messages, so visitors know what the Search button will do next.
    const without = activeCode
      ? `If you search now, we'll use your coupon ${activeCode.toUpperCase()} instead.`
      : 'You can still search without it.'
    return (
      <div className="space-y-3 max-w-xl">
        <div className="flex items-center gap-2">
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
            className="field field-sm min-w-0 flex-1 font-semibold"
          />
          <button type="button" onClick={verify} disabled={checking || !draft.trim()} className="btn btn-secondary btn-sm">
            {checking ? 'Checking' : 'Apply'}
          </button>
          <button type="button" onClick={cancel} aria-label="Cancel coupon entry" className="btn btn-ghost btn-sm">Cancel</button>
        </div>

        {check.status === 'invalid' && (
          <CouponNotice id="coupon-message" code={check.code}>
            Check the spelling. A coupon given to another customer does not work here. {without}
          </CouponNotice>
        )}
        {check.status === 'failed' && (
          <p id="coupon-message" role="alert" className="text-sm">
            We couldn&apos;t check your code just now. Press Apply to try again. {without}
          </p>
        )}
      </div>
    )
  }

  if (activeCode) {
    return (
      <p role="status" className="flex flex-wrap items-center gap-x-4">
        <span>Coupon <strong className="font-semibold break-all">{activeCode.toUpperCase()}</strong> is applied</span>
        <button type="button" onClick={() => open(activeCode.toUpperCase())} className="link tap">Change</button>
        <button type="button" onClick={removeCode} className="link tap">Remove</button>
      </p>
    )
  }

  return (
    <button type="button" onClick={() => open(ownCode.toUpperCase())} className="link tap">
      {ownCode ? `Apply coupon ${ownCode.toUpperCase()}` : 'Have a coupon code?'}
    </button>
  )
}
