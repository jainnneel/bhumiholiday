import { useState } from 'react'

/** Copies a value and says so on the button itself. */
export default function CopyButton({ value, label, className = 'btn btn-secondary btn-sm', children = 'Copy' }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* no permission: the value can still be selected */ }
  }
  return (
    <button type="button" onClick={copy} aria-label={label} className={className}>
      {copied ? 'Copied' : children}
      <span role="status" className="sr-only">{copied ? `${label.replace(/^Copy /, '')} copied` : ''}</span>
    </button>
  )
}
