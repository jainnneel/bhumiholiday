import { useEffect, useState } from 'react'
import Notice from '../../components/Notice'
import { agentAPI } from '../../services/api'
import { couponTerms, dayText, discountText, SERVICE_NAMES, usesText } from '../../utils/agentUtils'

export default function AgentCoupons({ onRefused }) {
  const [coupons, setCoupons] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    agentAPI.coupons().then(({ data }) => setCoupons(data)).catch((err) => { if (!onRefused(err)) setFailed(true) })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <h1 className="head-app">My coupons</h1>
      <p className="text-ink-2 mt-2 mb-6">You do not need to enter a code. Every price uses the coupon that saves you the most.</p>
      {failed && <Notice tone="error" role="alert">Could not load your coupons. Reload the page to try again.</Notice>}
      {!coupons && !failed && <p className="text-ink-2">Loading</p>}
      {coupons?.length === 0 && <p className="text-ink-2">You have no active coupon. You see normal prices until we add one.</p>}
      {coupons?.length > 0 && (
        <ul className="rows">
          {coupons.map((coupon) => (
            <li key={coupon.id} className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-8 gap-y-1 py-4">
              <p>
                <span className="text-lg font-semibold">{discountText(coupon)}</span>
                <span className="block text-ink-2">{SERVICE_NAMES[coupon.service]}, until {dayText(coupon.endDate)}</span>
              </p>
              <ul className="text-ink-2">
                {couponTerms(coupon).map((term) => <li key={term}>{term}</li>)}
                {coupon.usesLeft !== null && <li>{usesText(coupon.usesLeft)}</li>}
              </ul>
              <p className="font-semibold">{coupon.code}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
