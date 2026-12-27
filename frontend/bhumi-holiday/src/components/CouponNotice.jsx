import { waLink, waMsgCoupon } from '../utils/constants'

/** Says a coupon code was not accepted, and offers WhatsApp to visitors who think it should work. */
export default function CouponNotice({ code, children, id }) {
  return (
    <div id={id} role="alert"
      className="text-left bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/60 rounded-xl px-3.5 py-3">
      <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
        <i className="fas fa-exclamation-circle text-amber-500 mr-2" />
        <span className="font-mono break-all">{code.toUpperCase()}</span> isn&apos;t valid for your account
      </p>
      <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">{children}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-2.5">
        <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">Think it should work?</span>
        <a href={waLink(waMsgCoupon(code))} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#128c4b] hover:bg-[#0f7a41] px-3 py-2 rounded-lg transition-colors">
          <i className="fab fa-whatsapp text-sm" />Ask us on WhatsApp
        </a>
      </div>
    </div>
  )
}
