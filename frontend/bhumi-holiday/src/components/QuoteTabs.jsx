const PATHS = [
  { hasQuote: true,  title: 'I have a quote', text: 'We try to beat it' },
  { hasQuote: false, title: 'I need a price', text: 'Flights and hotels' },
]

/**
 * The two ways into the trip form, as tabs on top of its frame. The chosen one opens into the form.
 * Underneath they are radio buttons, so arrow keys and screen readers work as people expect.
 */
export default function QuoteTabs({ value, onChange }) {
  return (
    <fieldset className="grid grid-cols-2 min-w-0">
      <legend className="sr-only">Do you already have a quote?</legend>
      {PATHS.map(({ hasQuote, title, text }) => (
        <label key={title} className={`form-tab ${value === hasQuote ? 'form-tab-on' : ''}`}>
          <input type="radio" name="enquiry-hasQuote" id={hasQuote ? 'enquiry-hasQuote' : 'enquiry-noQuote'}
            checked={value === hasQuote} onChange={() => onChange(hasQuote)} className="sr-only" />
          <span className="block head-3 max-sm:text-xl">{title}</span>
          <span className="block text-sm mt-0.5">{text}</span>
        </label>
      ))}
    </fieldset>
  )
}
