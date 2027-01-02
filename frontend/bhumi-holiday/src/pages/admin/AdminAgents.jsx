import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import Dialog from '../../components/Dialog'
import Notice from '../../components/Notice'
import { adminAPI } from '../../services/api'
import { momentText } from '../../utils/agentUtils'
import { rupeesText } from '../../utils/enquiry'
import usePageMeta from '../../utils/usePageMeta'
import useWide from '../../utils/useWide'
import { showAdminError } from './adminMessages'

const STATUS = {
  PENDING:  { label: 'Waiting for you', cls: 'status-wait' },
  APPROVED: { label: 'Approved',        cls: 'status-done' },
  REJECTED: { label: 'Rejected',        cls: 'status-idle' },
  BLOCKED:  { label: 'Blocked',         cls: 'status-error' },
}

const StatusChip = ({ status }) => <span className={`status ${STATUS[status].cls}`}>{STATUS[status].label}</span>

const profitText = ({ profit, withoutCost }) =>
  (profit === null ? 'No cost entered' : rupeesText(profit) + (withoutCost ? ` (${withoutCost} without cost)` : ''))

/** What each status allows, in the order shown. The names are those of the server. */
const ACTIONS = {
  PENDING:  ['APPROVE', 'REJECT', 'BLOCK'],
  APPROVED: ['BLOCK'],
  REJECTED: ['APPROVE', 'BLOCK'],
  BLOCKED:  ['UNBLOCK'],
}
const QUESTIONS = {
  APPROVE: { label: 'Approve', question: 'Approve this agent?', meaning: 'They get an email and can see agent prices at once.' },
  REJECT:  { label: 'Reject',  question: 'Reject this application?', meaning: 'The applicant gets a short email.' },
  BLOCK:   { label: 'Block',   question: 'Block this agent?', meaning: 'They lose agent prices at once, also where they are signed in now. They get no email.' },
  UNBLOCK: { label: 'Unblock', question: 'Unblock this agent?' },
}

export function AdminAgents() {
  usePageMeta({ title: 'Agents', path: '/admin/agents', description: 'Agents', noindex: true })
  const [agents, setAgents] = useState(null)
  const [totals, setTotals] = useState({})
  const [failed, setFailed] = useState(false)
  const [typed, setTyped] = useState('')
  const wide = useWide()

  useEffect(() => {
    Promise.all([adminAPI.agents(), adminAPI.agentTotals()])
      .then(([list, sums]) => { setAgents(list.data); setTotals(Object.fromEntries(sums.data.map((t) => [t.agentId, t]))) })
      .catch(() => setFailed(true))
  }, [])

  const words = typed.trim().toLowerCase()
  const shown = (agents || []).filter((agent) => [agent.agencyName, agent.contactPerson, agent.city, agent.email, agent.mobile].join(' ').toLowerCase().includes(words))
  const nameLink = (agent) => <Link to={`/admin/agents/${agent.id}`} className="link text-base break-words">{agent.agencyName}</Link>
  const person = (agent) => <>{agent.contactPerson}, {agent.city}<br /><span className="break-all">{agent.email}</span>, +{agent.mobile}</>

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-5">
        <h1 className="head-app">Agents</h1>
        <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Search agents"
          placeholder="Agency, person, city, email or phone" className="field field-sm sm:w-80" />
      </div>
      {failed && <Notice tone="error" role="alert">Could not load the agents. Reload the page to try again.</Notice>}
      {!agents && !failed && <p className="text-ink-2">Loading</p>}
      {agents?.length === 0 && <p className="text-ink-2">No applications yet. Agents apply through &quot;Agent login&quot; at the bottom of the website.</p>}
      {agents?.length > 0 && !shown.length && <p role="status" className="text-ink-2">No agent matches.</p>}

      {shown.length > 0 && (wide ? (
        <table className="table">
          <thead>
            <tr>{['Agency', 'Status', 'Applied', 'Issued', 'Discount on issued', 'Discount reserved', 'Profit'].map((head) => <th key={head} scope="col">{head}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((agent) => {
              const total = totals[agent.id]
              return (
                <tr key={agent.id}>
                  <th scope="row" className="font-normal text-ink-2">{nameLink(agent)}<br />{person(agent)}</th>
                  <td><StatusChip status={agent.status} /></td>
                  <td>{momentText(agent.appliedAt)}</td>
                  {total
                    ? <><td>{total.issued}</td><td>{rupeesText(total.issuedDiscount)}</td><td>{rupeesText(total.reservedDiscount)}</td><td className="font-semibold">{profitText(total)}</td></>
                    : <td colSpan={4} className="text-ink-2">No requests yet</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : (
        <ul className="rows">
          {shown.map((agent) => {
            const total = totals[agent.id]
            return (
              <li key={agent.id} className="py-4">
                <div className="flex items-start justify-between gap-3">{nameLink(agent)}<StatusChip status={agent.status} /></div>
                <p className="text-sm text-ink-2 mt-1">{person(agent)}<br />Applied {momentText(agent.appliedAt)}</p>
                {total && (
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm mt-2">
                    {[['Issued', total.issued], ['Discount on issued', rupeesText(total.issuedDiscount)], ['Discount reserved', rupeesText(total.reservedDiscount)], ['Profit', profitText(total)]].map(([label, value]) => (
                      <div key={label}><dt className="text-ink-2">{label}</dt><dd className="font-semibold">{value}</dd></div>
                    ))}
                  </dl>
                )}
              </li>
            )
          })}
        </ul>
      ))}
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

  if (failed) return <Notice tone="error" role="alert">Could not load this agent. <Link to="/admin/agents" className="link">All agents</Link></Notice>
  if (!agent) return <p className="text-ink-2">Loading</p>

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
    ['Email', <a key="email" href={`mailto:${agent.email}`} className="link tap">{agent.email}</a>],
    ['Mobile', <a key="mobile" href={`https://wa.me/${agent.mobile}`} target="_blank" rel="noopener noreferrer" className="link tap">+{agent.mobile}</a>],
    ['City', agent.city],
    agent.gst && ['GST number', agent.gst],
    agent.maskedPan && ['PAN', agent.maskedPan],
    ['Applied', momentText(agent.appliedAt)],
    agent.approvedAt && ['First approved', momentText(agent.approvedAt)],
  ].filter(Boolean)

  return (
    <div className="max-w-2xl">
      <Link to="/admin/agents" className="link tap">All agents</Link>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 mb-5">
        <h1 className="head-app">{agent.agencyName}</h1>
        <StatusChip status={agent.status} />
      </div>
      <dl className="rows">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3">
            <dt className="text-ink-2">{label}</dt>
            <dd className="font-semibold text-right break-words min-w-0">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="help mt-3">We check only that the GST number and PAN look right, not that they are real.</p>

      <div className="flex flex-wrap gap-2 mt-6">
        {actions.map((action) => (
          <button key={action} type="button" aria-haspopup="dialog" onClick={() => setAsking(action)} className={`btn ${action === 'APPROVE' || action === 'UNBLOCK' ? 'btn-primary' : 'btn-secondary'}`}>
            {QUESTIONS[action].label}
          </button>
        ))}
        {agent.status === 'APPROVED' && <Link to={`/admin/agent-coupons?agent=${agent.id}`} className="btn btn-primary">Add a coupon</Link>}
      </div>
      {question && (
        <Dialog title={QUESTIONS[question].question} onClose={() => setAsking('')} busy={busy}>
          {QUESTIONS[question].meaning && <p>{QUESTIONS[question].meaning}</p>}
          <div className="flex flex-wrap gap-3 mt-5">
            {question === 'APPROVE' ? (
              <>
                <button type="button" onClick={() => decide(true)} disabled={busy} className="btn btn-primary">Approve and add a coupon</button>
                <button type="button" onClick={() => decide(false)} disabled={busy} className="btn btn-secondary">Approve without a coupon</button>
              </>
            ) : (
              <button type="button" onClick={() => decide(false)} disabled={busy} className={`btn ${question === 'UNBLOCK' ? 'btn-primary' : 'btn-danger'}`}>
                Yes, {QUESTIONS[question].label.toLowerCase()}
              </button>
            )}
            <button type="button" onClick={() => setAsking('')} disabled={busy} className="btn btn-ghost">Not now</button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
