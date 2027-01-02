import { useEffect, useRef } from 'react'
import { waLink } from '../utils/constants'
import CopyButton from './CopyButton'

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

  return (
    <div role={saved ? 'status' : 'alert'}>
      <h2 ref={headingRef} tabIndex={-1} className="head-3 outline-none">
        {saved ? 'We have your enquiry' : "We couldn't save your details"}
      </h2>

      {saved ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-4 mt-5">
            <p className="text-sm text-ink-2">
              Your enquiry number is{' '}
              <strong className="block text-2xl font-semibold text-ink whitespace-nowrap">{state.number}</strong>
            </p>
            <CopyButton value={state.number} label="Copy enquiry number" />
          </div>
          <p className="text-lg font-semibold mt-5">
            {state.by ? `We'll reply ${state.by}.` : "We'll reply during our office hours."}
          </p>
          <p className="text-ink-2 mt-1">
            Our first reply comes within this time. The full price may take longer. We have your number, so you do not need to wait here.
          </p>
          {hasQuote && (
            <p className="mt-4">
              <span className="marked">Please attach your quote</span> in the WhatsApp chat. A photo or PDF is fine.
            </p>
          )}
        </>
      ) : (
        <p className="text-ink-2 mt-3">
          {state.reason || 'Something went wrong on our side.'} You can still send your details on WhatsApp.
        </p>
      )}

      <a href={waLink(message(saved ? state.number : null))} target="_blank" rel="noopener noreferrer"
        className="btn btn-whatsapp w-full mt-6">
        <i className="fab fa-whatsapp text-xl" />Open WhatsApp
      </a>

      <div className="flex flex-wrap gap-x-6 mt-4">
        {saved
          ? <button type="button" onClick={reset} className="link tap">{resetLabel}</button>
          : (
            <>
              {!state.reason && <button type="button" onClick={onRetry} className="link tap">Try saving again</button>}
              <button type="button" onClick={edit} className="link tap">Back to the form</button>
            </>
          )}
      </div>
    </div>
  )
}
