import { useEffect } from 'react'
import { useAuth } from '../store/AuthContext'
import { rupeesText } from '../utils/enquiry'
import CopyButton from './CopyButton'

/** The customer's own coupon on My trips: what it gives, and whether searches use it. */
export default function CouponCard() {
  const { coupon, couponApplied, setCouponApplied, refreshCoupon } = useAuth()
  useEffect(() => { refreshCoupon() }, [refreshCoupon]) // it may have ended since this page was opened
  if (!coupon) return null

  const code = (coupon.coupenCode || coupon.code || '').toUpperCase()
  const discount = coupon.fixPercentage ? `${coupon.fixPercentage}% off` : 'A discount'
  const terms = [
    coupon.minAmount && `Fares of ${rupeesText(coupon.minAmount)} or more.`,
    coupon.maxDiscount && `Saves ${rupeesText(coupon.maxDiscount)} at most.`,
  ].filter(Boolean).join(' ')

  return (
    <div className="border-t border-line pt-4">
      <p className="text-lg font-semibold break-all">{code}</p>
      <p>{discount} on flights within India. {terms}</p>
      <p role="status" className="help mt-1">{couponApplied ? 'Your searches use it.' : 'Your searches do not use it now.'}</p>
      <div className="flex flex-wrap gap-3 mt-4">
        <button type="button" onClick={() => setCouponApplied(!couponApplied)} className="btn btn-secondary btn-sm">
          {couponApplied ? 'Remove coupon' : 'Apply coupon'}
        </button>
        <CopyButton value={code} label="Copy coupon code" className="btn btn-ghost btn-sm" />
      </div>
    </div>
  )
}
