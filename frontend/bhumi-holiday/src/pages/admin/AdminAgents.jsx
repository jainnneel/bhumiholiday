import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { adminAPI } from '../../services/api'
import { momentText } from '../../utils/agentUtils'
import { rupeesText } from '../../utils/enquiry'
import usePageMeta from '../../utils/usePageMeta'
import { showAdminError } from './adminMessages'

const STATUS = {
  PENDING:  { label: 'Waiting for you', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' },
  APPROVED: { label: 'Approved',        cls: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200' },
  REJECTED: { label: 'Rejected',        cls: 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200' },
  BLOCKED:  { label: 'Blocked',         cls: 'bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200' },
}
const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700'

const StatusChip = ({ status }) =>
  <span className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${STATUS[status].cls}`}>{STATUS[status].label}</span>

/** What each status allows, in the order shown. The names are those of the server. */
const ACTIONS = {
  PENDING:  ['APPROVE', 'REJECT', 'BLOCK'],
  APPROVED: ['BLOCK'],
  REJECTED: ['APPROVE', 'BLOCK'],
  BLOCKED:  ['UNBLOCK'],
}
const QUESTIONS = {
  APPROVE: { label: 'Approve', question: 'Approve this agent? They get an email and can see agent prices at once.' },
  REJECT:  { label: 'Reject',  question: 'Reject this application? The applicant gets a short email.' },
  BLOCK:   { label: 'Block',   question: 'Block this agent? They lose agent prices at once, also where they are signed in now. They get no email.' },
  UNBLOCK: { label: 'Unblock', question: 'Unblock this agent?' },
}

export function AdminAgents() {
  usePageMeta({ title: 'Agents', path: '/admin/agents', description: 'Agents', noindex: true })
  const [agents, setAgents] = useState(null)
  const [totals, setTotals] = useState({})
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    Promise.all([adminAPI.agents(), adminAPI.agentTotals()])
      .then(([list, sums]) => { setAgents(list.data); setTotals(Object.fromEntries(sums.data.map((t) => [t.agentId, t]))) })
      .catch(() => setFailed(true))
  }, [])

  return (
    <>
      <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-4">Agents</h1>
      {failed && <p role="alert" className="text-sm text-red-700 dark:text-red-400">Could not load the agents. Reload the page to try again.</p>}
      {!agents && !failed && <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>}
      {agents?.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">No applications yet. Agents apply through “Agent login” at the bottom of the website.</p>}
      <ul className="space-y-2">
        {agents?.map((agent) => {
          const total = totals[agent.id]
          return (
            <li key={agent.id}>
              <Link to={`/admin/agents/${agent.id}`} className={`${cardCls} block p-4 hover:border-brand-300 dark:hover:border-brand-600 transition-colors`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-gray-900 dark:text-white break-words">{agent.agencyName}</p>
                  <StatusChip status={agent.status} />
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">{agent.contactPerson}, {agent.city}. Applied {momentText(agent.appliedAt)}</p>
                <p className="text-sm text-gray-600 dark:text-gray-300 break-all">{agent.email}, +{agent.mobile}</p>
                {total && (
                  <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm mt-2">
                    {[
                      ['Issued bookings', total.issued],
                      ['Discount on issued', rupeesText(total.issuedDiscount)],
                      ['Discount reserved', rupeesText(total.reservedDiscount)],
                      ['Profit', total.profit === null ? 'No cost entered' : rupeesText(total.profit) + (total.withoutCost ? ` (${total.withoutCost} without cost)` : '')],
                    ].map(([label, value]) => (
                      <div key={label}><dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt><dd className="font-medium text-gray-900 dark:text-white">{value}</dd></div>
                    ))}
                  </dl>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** One application. The approval email's buttons lead here with ?action=, which only opens the question. */
export function AdminAgent() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [agent, setAgent] = useState(null)
  const [failed, setFailed] = useState(false)
  const [asking, setAsking] = useState((params.get('action') || '').toUpperCase())
  const [busy, setBusy] = useState(false)
  usePageMeta({ title: agent?.agencyName || 'Agent', path: '/admin/agents', description: 'Agent', noindex: true })

  const load = useCallback(() => adminAPI.agent(id).then(({ data }) => setAgent(data)).catch(() => setFailed(true)), [id])
  useEffect(() => { load() }, [load])

  if (failed) return <p role="alert" className="text-sm text-red-700 dark:text-red-400">Could not load this agent.</p>
  if (!agent) return <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>

  const actions = ACTIONS[agent.status]
  const question = actions.includes(asking) ? asking : ''

  const decide = async (withCoupon) => {
    setBusy(true)
    try {
      const { data } = await adminAPI.decideAgent(agent.id, question)
      setAgent(data)
      setAsking('')
      toast.success(`${data.agencyName}: ${STATUS[data.status].label.toLowerCase()}`)
      if (withCoupon) navigate(`/admin/agent-coupons?agent=${data.id}`)
    } catch (err) {
      showAdminError(err, 'Not saved. Please try again.')
      load()
    }
    setBusy(false)
  }

  const rows = [
    ['Contact person', agent.contactPerson],
    ['Email', <a key="email" href={`mailto:${agent.email}`} className="underline">{agent.email}</a>],
    ['Mobile', <a key="mobile" href={`https://wa.me/${agent.mobile}`} target="_blank" rel="noopener noreferrer" className="underline">+{agent.mobile}</a>],
    ['City', agent.city],
    agent.gst && ['GST number', agent.gst],
    agent.maskedPan && ['PAN', agent.maskedPan],
    ['Applied', momentText(agent.appliedAt)],
    agent.approvedAt && ['First approved', momentText(agent.approvedAt)],
  ].filter(Boolean)

  return (
    <>
      <Link to="/admin/agents" className="text-sm font-semibold text-brand-600 dark:text-brand-400">All agents</Link>
      <div className={`${cardCls} max-w-2xl p-5 sm:p-6 mt-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h1 className="text-2xl font-black text-gray-900 dark:text-white break-words">{agent.agencyName}</h1>
          <StatusChip status={agent.status} />
        </div>
        <dl className="divide-y divide-gray-100 dark:divide-gray-700">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-2.5 text-sm">
              <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
              <dd className="font-medium text-gray-900 dark:text-white text-right break-all">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">We check only that the GST number and PAN look right, not that they are real.</p>

        {question ? (
          <div role="group" aria-label="Confirm" className="mt-5 pt-5 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm font-semibold text-gray-900 dark:text-white mb-3">{QUESTIONS[question].question}</p>
            <div className="flex flex-wrap gap-2">
              {question === 'APPROVE' ? (
                <>
                  <button onClick={() => decide(true)} disabled={busy} className="btn-primary !py-2.5 !px-5 text-sm">Approve and add a coupon</button>
                  <button onClick={() => decide(false)} disabled={busy} className="btn-secondary !py-2.5 !px-5 text-sm">Approve without a coupon</button>
                </>
              ) : (
                <button onClick={() => decide(false)} disabled={busy}
                  className={question === 'UNBLOCK' ? 'btn-primary !py-2.5 !px-5 text-sm' : 'btn-danger !py-2.5 !px-5 text-sm'}>
                  Yes, {QUESTIONS[question].label.toLowerCase()}
                </button>
              )}
              <button onClick={() => setAsking('')} disabled={busy} className="btn-ghost text-sm">Not now</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 mt-5 pt-5 border-t border-gray-200 dark:border-gray-700">
            {actions.map((action) => (
              <button key={action} onClick={() => setAsking(action)}
                className={action === 'APPROVE' || action === 'UNBLOCK' ? 'btn-primary !py-2.5 !px-5 text-sm' : 'btn-secondary !py-2.5 !px-5 text-sm'}>
                {QUESTIONS[action].label}
              </button>
            ))}
            {agent.status === 'APPROVED' && <Link to={`/admin/agent-coupons?agent=${agent.id}`} className="btn-primary !py-2.5 !px-5 text-sm">Add a coupon</Link>}
          </div>
        )}
      </div>
    </>
  )
}
