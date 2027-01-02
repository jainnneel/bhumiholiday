/** Words that quotes often use, and what we would ask about each. An example, and labelled as one. */
const LINES = [
  ['4 nights, ', '3-star hotel or similar', 'Which hotel? Get the name in writing.'],
  ['', 'Visa assistance', 'Is the visa fee itself included?'],
  ['₹1,85,000, ', 'taxes as applicable', 'Get one final amount.'],
  ['', 'Cancellation as per policy', 'Ask for the charge in rupees.'],
]

/** A travel quote with our notes beside it: what the quote check does, shown instead of described. */
export default function ExampleQuote({ className = '' }) {
  return (
    <figure className={`border-2 border-ink rounded p-5 sm:p-8 ${className}`}>
      <figcaption className="head-3 text-balance">An example quote, as we read it</figcaption>
      <table className="w-full text-left mt-5">
        <thead className="max-sm:sr-only text-sm text-ink-2">
          <tr><th scope="col" className="p-0 pb-2 font-normal">What the quote says</th><th scope="col" className="p-0 pb-2 font-normal">What we ask</th></tr>
        </thead>
        <tbody>
          {LINES.map(([plain, marked, note]) => (
            <tr key={marked} className="border-t border-line grid sm:table-row py-3 sm:py-0 last:pb-0 sm:[&:last-child>td]:pb-0">
              <td className="p-0 sm:py-5 sm:pr-6 sm:w-1/2 align-baseline">{plain}<mark className="marked">{marked}</mark></td>
              <td className="p-0 sm:py-5 pt-1.5 align-baseline font-display text-xl text-link">{note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
