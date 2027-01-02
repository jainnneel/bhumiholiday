import { useCallback, useEffect, useRef, useState } from 'react'
import Notice from '../../components/Notice'
import Pager from '../../components/Pager'
import { agentAPI } from '../../services/api'
import { BOOKING_STATUS } from '../../utils/agentUtils'
import RequestList from './RequestList'

const REFRESH_EVERY_MS = 60_000
/** The server sends 50 requests at most and cannot search them, so this page looks through the newest ones itself. */
const SEARCH_PAGE_SIZE = 50
const SEARCH_PAGES = 4

/** The newest requests, for searching: { items, total }. */
async function newestRequests() {
  const first = (await agentAPI.enquiries({ size: SEARCH_PAGE_SIZE, page: 0 })).data
  const more = Array.from({ length: Math.min(first.totalPages, SEARCH_PAGES) - 1 }, (_, i) => agentAPI.enquiries({ size: SEARCH_PAGE_SIZE, page: i + 1 }))
  const items = [first, ...(await Promise.all(more)).map(({ data }) => data)].flatMap((page) => page.items)
  return { items: [...new Map(items.map((item) => [item.id, item])).values()], total: first.total } // one may move to the next page in between
}

export default function AgentBookings({ agent, onRefused }) {
  const [page, setPage] = useState(0)
  const [result, setResult] = useState(null) // { items, totalPages, total }
  const [failed, setFailed] = useState(false)
  const [typed, setTyped] = useState('')
  const [status, setStatus] = useState('')
  const searching = typed.trim() !== '' || status !== ''

  const latest = useRef(0) // answers to anything but the latest request are ignored

  const load = useCallback(() => {
    const run = ++latest.current
    const request = searching ? newestRequests() : agentAPI.enquiries({ page }).then(({ data }) => data)
    return request
      .then((data) => { if (run === latest.current) { setResult(data); setFailed(false) } })
      .catch((err) => { if (run === latest.current && !onRefused(err)) setFailed(true) })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, searching])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_EVERY_MS)
    return () => { latest.current += 1; clearInterval(timer) }
  }, [load])

  const words = typed.trim().toLowerCase()
  const shown = (result?.items || []).filter((b) => (!status || b.status === status)
    && [b.number, b.trip, b.details, b.pnr, ...b.passengerNames].join(' ').toLowerCase().includes(words))

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-5">
        <h1 className="head-app">My requests</h1>
        <div className="flex gap-2 w-full sm:w-auto">
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Search requests"
            placeholder="Number, passenger or city" className="field field-sm flex-1 min-w-0 sm:w-72" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="field field-sm w-40">
            <option value="">Every status</option>
            {Object.entries(BOOKING_STATUS).map(([value, { label, agentLabel }]) => <option key={value} value={value}>{agentLabel || label}</option>)}
          </select>
        </div>
      </div>
      {failed && (
        <Notice tone="error" role="alert" className="mb-5">
          Could not load your requests. <button type="button" onClick={load} className="link">Try again</button>
        </Notice>
      )}
      {!result && !failed && <p className="text-ink-2">Loading</p>}
      {result?.total === 0 && <p className="text-ink-2">Nothing yet. Requests you send appear here with their status.</p>}
      {result?.total > 0 && !shown.length && <p role="status" className="text-ink-2">Nothing matches.</p>}
      <RequestList bookings={shown} agencyName={agent.agencyName} onChanged={load} onRefused={onRefused} />
      {searching
        ? result?.total > result?.items.length && <p className="help mt-4">Searched your newest {result.items.length} requests of {result.total}.</p>
        : <Pager page={page} totalPages={result?.totalPages} onPage={setPage} />}
    </>
  )
}
