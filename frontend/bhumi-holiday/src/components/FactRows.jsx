/**
 * Rows of a name and what there is to say about it.
 *
 * @param {{term: React.ReactNode, text: React.ReactNode}[]} rows
 */
export default function FactRows({ rows }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map(({ term, text }, i) => (
        <div key={i} className="grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-8 gap-y-1 py-5 first:pt-0 last:pb-0">
          <dt className="text-lg font-semibold">{term}</dt>
          <dd className="text-ink-2">{text}</dd>
        </div>
      ))}
    </dl>
  )
}
