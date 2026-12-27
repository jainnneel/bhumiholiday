import { useCallback, useEffect, useRef, useState } from 'react'
import { agentAPI } from '../../services/api'
import BookingCard from './BookingCard'

export default function AgentBookings({ agent, onRefused }) {
  const [page, setPage] = useState(0)
  const [result, setResult] = useState(null) // { items, totalPages, total }
  const [failed, setFailed] = useState(false)

  const latest = useRef(0) // answers to anything but the latest request are ignored

  const load = useCallback(() => {
    const run = ++latest.current
    agentAPI.enquiries({ page })
      .then(({ data }) => { if (run === latest.current) { setResult(data); setFailed(false) } })
      .catch((err) => { if (run === latest.current && !onRefused(err)) setFailed(true) })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  useEffect(() => { load(); return () => { latest.current += 1 } }, [load])

  return (
    <>
      <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-4">My enquiries</h1>
      {failed && <p role="alert" className="text-sm text-red-700 dark:text-red-400">Could not load your enquiries. Reload the page to try again.</p>}
      {!result && !failed && <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>}
      {result?.total === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nothing yet. Requests you send appear here with their status.</p>}
      <ul className="space-y-2">
        {result?.items.map((b) => <BookingCard key={b.id} booking={b} agencyName={agent.agencyName} onChanged={load} onRefused={onRefused} />)}
      </ul>
      {result?.totalPages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-center gap-4 mt-6">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-secondary !py-2 !px-4 text-sm disabled:opacity-40">Newer</button>
          <span className="text-sm text-gray-600 dark:text-gray-300">Page {page + 1} of {result.totalPages}</span>
          <button disabled={page + 1 >= result.totalPages} onClick={() => setPage(page + 1)} className="btn-secondary !py-2 !px-4 text-sm disabled:opacity-40">Older</button>
        </nav>
      )}
    </>
  )
}
