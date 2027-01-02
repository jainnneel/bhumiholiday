/**
 * Numbered steps side by side, or below each other on phones.
 *
 * @param {{title: string, text: React.ReactNode}[]} steps
 */
export default function Steps({ steps }) {
  return (
    <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map(({ title, text }, i) => (
        <li key={title} className="border-t-4 border-mark pt-4">
          <h3 className="head-3">{i + 1}. {title}</h3>
          <p className="text-ink-2 mt-2">{text}</p>
        </li>
      ))}
    </ol>
  )
}
