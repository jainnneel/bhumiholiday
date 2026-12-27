import { useEffect, useRef } from 'react'
import { waLink } from '../utils/constants'

/**
 * Takes the place of a form once its enquiry was sent: the enquiry number and reply time, or,
 * when saving failed, a way to reach us all the same.
 *
 * @param {object}   lead       what useSaveLead() returned
 * @param {(number: string|null) => string} message  WhatsApp text, with or without an enquiry number
 * @param {boolean}  [hasQuote] asks the customer to attach the quote
 * @param {() => void} onRetry  sends the same details again
 * @param {string}   [resetLabel] what `lead.reset` does here
 */
export default function LeadResult({ lead, message, hasQuote = false, onRetry, resetLabel = 'Send another enquiry' }) {
  const { state, reset, edit } = lead
  const headingRef = useRef(null)
  const saved = state.status === 'saved'

  // The button that had the focus is gone, and screen readers would otherwise say nothing.
  useEffect(() => { headingRef.current?.focus() }, [])

  const linkCls = 'text-sm font-semibold text-brand-600 dark:text-brand-400 underline py-1.5'

  return (
    <div role={saved ? 'status' : 'alert'} className="text-center py-2">
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4
        ${saved ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-amber-100 dark:bg-amber-900/30'}`}>
        <i className={`fas text-2xl ${saved
          ? 'fa-check text-emerald-600 dark:text-emerald-400'
          : 'fa-exclamation text-amber-600 dark:text-amber-400'}`} />
      </div>

      <h3 ref={headingRef} tabIndex={-1} className="text-xl font-bold text-gray-900 dark:text-white outline-none">
        {saved ? 'We have your enquiry' : "We couldn't save your details"}
      </h3>

      {saved ? (
        <>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
            Your enquiry number is{' '}
            <strong className="font-mono text-base text-gray-900 dark:text-white whitespace-nowrap">{state.number}</strong>
          </p>
          <p className="text-base font-semibold text-gray-900 dark:text-white mt-4">
            {state.by ? `We'll reply ${state.by}.` : "We'll reply during our office hours."}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            Our first reply comes within this time. The full price may take longer.
          </p>
          {hasQuote && (
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-3">
              Please attach your quote in the WhatsApp chat. A photo or PDF is fine.
            </p>
          )}
        </>
      ) : (
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
          {state.reason || 'Something went wrong on our side.'} You can still send them to us on WhatsApp.
        </p>
      )}

      <a href={waLink(message(saved ? state.number : null))} target="_blank" rel="noopener noreferrer" data-avoid-fab
        className="btn-whatsapp !bg-[#0f7a41] hover:!bg-[#0c6636] w-full justify-center py-3.5 text-base mt-5">
        <i className="fab fa-whatsapp text-xl" />Open WhatsApp
      </a>

      <div className="flex flex-wrap justify-center gap-x-6 mt-2">
        {saved
          ? <button type="button" onClick={reset} className={linkCls}>{resetLabel}</button>
          : (
            <>
              {!state.reason && <button type="button" onClick={onRetry} className={linkCls}>Try saving again</button>}
              <button type="button" onClick={edit} className={linkCls}>Back to the form</button>
            </>
          )}
      </div>
    </div>
  )
}
