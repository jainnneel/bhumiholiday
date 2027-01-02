import { waLink, waMsgCoupon } from '../utils/constants'
import Notice from './Notice'

/** Says a coupon code was not accepted, and offers WhatsApp to visitors who think it should work. */
export default function CouponNotice({ code, children, id }) {
  return (
    <Notice id={id} role="alert" tone="wait" title={<><span className="break-all">{code.toUpperCase()}</span> isn&apos;t valid for your account</>}>
      <p className="mt-1">{children}</p>
      <p className="mt-2">
        Think it should work?{' '}
        <a href={waLink(waMsgCoupon(code))} target="_blank" rel="noopener noreferrer" className="link tap">Ask us on WhatsApp</a>
      </p>
    </Notice>
  )
}
