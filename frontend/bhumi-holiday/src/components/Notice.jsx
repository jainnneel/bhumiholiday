const TONES = { info: 'bg-paper-2', wait: 'bg-wait-bg', done: 'bg-done-bg', error: 'bg-error-bg' }

/** A short message inside the page. `role` only when it appears after something the visitor did. */
export default function Notice({ tone = 'info', title, children, className = '', ...rest }) {
  return (
    <div className={`rounded px-4 py-3.5 text-sm text-ink ${TONES[tone]} ${className}`} {...rest}>
      {title && <p className="font-semibold text-base">{title}</p>}
      {children}
    </div>
  )
}
