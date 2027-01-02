import { useId } from 'react'
import { createPortal } from 'react-dom'
import useBackToClose from '../utils/useBackToClose'
import useDialog from '../utils/useDialog'

/**
 * A window over the page. Closes with its button, Escape, a click beside it and the phone's Back,
 * keeps the focus inside, and gives it back at the end.
 *
 * @param {string} title
 * @param {() => void} onClose
 * @param {string} closeLabel            what the X button is called by screen readers
 * @param {boolean} [busy]               true while something is saved: then it stays open
 * @param {React.ReactNode} [footer]     buttons that stay in view while the content scrolls
 */
export default function Dialog({ title, onClose, closeLabel = 'Close', busy = false, footer, children }) {
  const titleId = useId()
  const close = () => { if (!busy) onClose() }
  const ref = useDialog(close)
  useBackToClose(true, onClose)

  return createPortal(
    <div className="dialog-scrim fixed inset-0 z-[200] bg-scrim flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => e.target === e.currentTarget && close()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}
        className="dialog w-full max-w-lg max-h-[92dvh] flex flex-col bg-paper text-ink rounded outline-none">
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-3">
          <h2 id={titleId} className="head-3">{title}</h2>
          <button type="button" onClick={close} disabled={busy} aria-label={closeLabel}
            className="w-11 h-11 -mr-3 -mt-2 flex-shrink-0 rounded text-ink-2 hover:text-ink hover:bg-paper-2 transition-colors">
            <i className="fas fa-times" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 sm:px-6 pb-6">{children}</div>
        {footer && <div className="border-t border-line px-5 sm:px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
