import { useEffect, useState } from 'react'
import { agentAPI } from '../../services/api'
import { couponTerms, dayText, discountText, SERVICE_NAMES } from '../../utils/agentUtils'

const usesText = (left) => (left === 0 ? 'Used up' : `${left} ${left === 1 ? 'booking' : 'bookings'} left`)

export default function AgentCoupons({ onRefused }) {
  const [coupons, setCoupons] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    agentAPI.coupons().then(({ data }) => setCoupons(data)).catch((err) => { if (!onRefused(err)) setFailed(true) })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-1">My coupons</h1>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">You do not need to enter a code. Every price uses the coupon that saves you the most.</p>
      {failed && <p role="alert" className="text-sm text-red-700 dark:text-red-400">Could not load your coupons. Reload the page to try again.</p>}
      {!coupons && !failed && <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>}
      {coupons?.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">You have no active coupon. You see normal prices until we add one.</p>}
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {coupons?.map((coupon) => (
          <li key={coupon.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
            <p className="text-lg font-bold text-gray-900 dark:text-white">{discountText(coupon)}</p>
            <p className="text-sm text-gray-700 dark:text-gray-200">{SERVICE_NAMES[coupon.service]}, until {dayText(coupon.endDate)}</p>
            <ul className="text-sm text-gray-600 dark:text-gray-300 mt-2 space-y-0.5">
              {couponTerms(coupon).map((term) => <li key={term}>{term}</li>)}
              {coupon.usesLeft !== null && <li>{usesText(coupon.usesLeft)}</li>}
            </ul>
            <p className="font-mono text-xs text-gray-500 dark:text-gray-400 mt-2">{coupon.code}</p>
          </li>
        ))}
      </ul>
    </>
  )
}
