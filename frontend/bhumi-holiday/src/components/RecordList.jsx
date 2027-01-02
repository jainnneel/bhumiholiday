import { useState } from 'react'
import useWide from '../utils/useWide'

/**
 * Many records, one row each, and everything about the open one.
 *
 * Wide screens: a table, with the open record beside it. It starts with the first one.
 * Phones and tablets: a list, where a record opens below its own row.
 *
 * @param {string} label       name of the list for screen readers
 * @param {{number: string}[]} records   `number` is unique, such as "ENQ-10001"
 * @param {{head: string, width: string, cell: (record) => React.ReactNode, className?: string}[]} columns
 *   `width` is a class such as "w-1/3". The first column becomes the button that opens the record
 * @param {(record) => React.ReactNode} summary   the same row on a phone
 * @param {(record) => React.ReactNode} detail
 */
export default function RecordList({ label, records, columns, summary, detail }) {
  const wide = useWide()
  const [chosen, setChosen] = useState(null)
  const open = records.find(({ number }) => number === chosen) || (wide ? records[0] : null)
  if (!records.length) return null

  const buttonProps = (record) => ({
    type: 'button',
    'aria-expanded': open?.number === record.number,
    'aria-controls': `record-${record.number}`,
    onClick: () => setChosen(!wide && open?.number === record.number ? null : record.number),
  })

  if (!wide) {
    return (
      <ul aria-label={label} className="rows">
        {records.map((record) => (
          <li key={record.number}>
            <button {...buttonProps(record)} className="w-full text-left py-4 hover:bg-paper-2 transition-colors">{summary(record)}</button>
            {open?.number === record.number && <div id={`record-${record.number}`} className="pt-3 pb-8">{detail(record)}</div>}
          </li>
        ))}
      </ul>
    )
  }

  const [first, ...others] = columns
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(22rem,27rem)] gap-8 xl:gap-12 items-start">
      <table className="table table-fixed">
        <caption className="sr-only">{label}</caption>
        <thead><tr>{columns.map(({ head, width }, i) => <th key={head} scope="col" className={`${width} ${i === 0 ? '!pl-3' : ''}`}>{head}</th>)}</tr></thead>
        <tbody>
          {records.map((record) => {
            const isOpen = open.number === record.number
            return (
              // A click anywhere in the row opens it. The keyboard uses the button in the first cell.
              <tr key={record.number} onClick={() => setChosen(record.number)} className={`cursor-pointer ${isOpen ? 'bg-paper-3' : 'hover:bg-paper-2'}`}>
                <th scope="row" className={`!pl-3 font-normal border-l-4 ${isOpen ? '!border-l-mark' : '!border-l-transparent'}`}>
                  <button {...buttonProps(record)} className="text-left w-full">{first.cell(record)}</button>
                </th>
                {others.map(({ head, cell, className = '' }) => <td key={head} className={className}>{cell(record)}</td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
      <section id={`record-${open.number}`} key={open.number} aria-label={open.number}
        className="panel !p-6 sticky top-32 xl:top-24 max-h-[calc(100dvh-9rem)] xl:max-h-[calc(100dvh-7.5rem)] overflow-y-auto">
        {detail(open)}
      </section>
    </div>
  )
}
