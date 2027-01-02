import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import Dialog from '../../components/Dialog'
import FormField from '../../components/FormField'
import Notice from '../../components/Notice'
import { adminAPI } from '../../services/api'
import { couponTerms, dayText, discountText, SERVICE_NAMES } from '../../utils/agentUtils'
import { localIsoDate } from '../../utils/flightUtils'
import usePageMeta from '../../utils/usePageMeta'
import { showAdminError } from './adminMessages'

const KINDS = [
  { value: 'percent',   label: 'Percentage' },
  { value: 'booking',   label: 'Rupees per booking' },
  { value: 'passenger', label: 'Rupees per passenger' },
]

const emptyForm = (holder = '') => ({
  code: '', holder, service: 'FLIGHT', kind: 'percent', value: '', maxDiscount: '', minBookingValue: '',
  startDate: localIsoDate(), endDate: '', totalLimit: '', limitPerAgent: '',
})

const isAmount = (text) => /^\d{1,7}(\.\d{1,2})?$/.test(text) && Number(text) > 0
const isCount = (text) => /^[1-9]\d{0,4}$/.test(text)

/** What is wrong with the form, or ''. The server has the same rules. */
function problemWith(f) {
  if (!/^[A-Z0-9_-]{3,40}$/.test(f.code)) return 'Enter a code of 3 to 40 letters or numbers, without spaces.'
  if (!f.holder) return 'Choose the agent or group.'
  if (!isAmount(f.value) || (f.kind === 'percent' && Number(f.value) > 100)) return f.kind === 'percent' ? 'Enter a percentage from 1 to 100.' : 'Enter the amount in rupees.'
  if (f.maxDiscount && !isAmount(f.maxDiscount)) return 'Enter the largest discount in rupees, or leave it empty.'
  if (f.minBookingValue && !isAmount(f.minBookingValue)) return 'Enter the smallest booking in rupees, or leave it empty.'
  if (!f.startDate || !f.endDate) return 'Choose the first and the last day.'
  if (f.endDate < f.startDate) return 'The last day is before the first day.'
  if ((f.totalLimit && !isCount(f.totalLimit)) || (f.limitPerAgent && !isCount(f.limitPerAgent))) return 'Enter limits as whole numbers, or leave them empty.'
  return ''
}

const orNull = (text) => (text ? Number(text) : null)

function toRequest(f) {
  const [type, id] = f.holder.split(':')
  return {
    code: f.code,
    agentId: type === 'agent' ? Number(id) : null,
    groupId: type === 'group' ? Number(id) : null,
    service: f.service,
    percentage: f.kind === 'percent',
    perPassenger: f.kind === 'passenger',
    value: Number(f.value),
    maxDiscount: orNull(f.maxDiscount),
    minBookingValue: orNull(f.minBookingValue),
    startDate: f.startDate,
    endDate: f.endDate,
    totalLimit: orNull(f.totalLimit),
    limitPerAgent: orNull(f.limitPerAgent),
  }
}

function GroupForm({ groups, agents, onSaved }) {
  const [form, setForm] = useState(null) // { id, name, agentIds }
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Enter a name for the group'); return }
    setSaving(true)
    try {
      await adminAPI.saveAgentGroup({ ...form, name: form.name.trim() })
      await onSaved()
      setForm(null)
      toast.success('Group saved')
    } catch (err) {
      showAdminError(err, 'Not saved. Please try again.')
    }
    setSaving(false)
  }

  const toggle = (id) => setForm((f) => ({
    ...f, agentIds: f.agentIds.includes(id) ? f.agentIds.filter((a) => a !== id) : [...f.agentIds, id],
  }))

  return (
    <section>
      <div className="flex items-center justify-between gap-4 mb-2">
        <h2 className="head-3">Groups</h2>
        <button type="button" aria-haspopup="dialog" onClick={() => setForm({ id: null, name: '', agentIds: [] })} className="link tap">New group</button>
      </div>
      {groups.length ? (
        <ul className="rows">
          {groups.map((group) => (
            <li key={group.id} className="flex items-center justify-between gap-4 py-1.5">
              <span>{group.name} <span className="text-ink-2">({group.agentIds.length})</span></span>
              <button type="button" aria-haspopup="dialog" onClick={() => setForm(group)} className="link tap my-0">Change<span className="sr-only"> {group.name}</span></button>
            </li>
          ))}
        </ul>
      ) : <p className="text-ink-2">A group lets several agents share one coupon.</p>}

      {form && (
        <Dialog title={form.id ? 'Change group' : 'New group'} onClose={() => setForm(null)} busy={saving}>
          <form onSubmit={save} className="space-y-4">
            <FormField id="group-name" label="Name">
              <input id="group-name" maxLength={80} autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field field-sm" />
            </FormField>
            <fieldset>
              <legend className="label">Members</legend>
              <div className="max-h-60 overflow-y-auto">
                {agents.map((agent) => (
                  <label key={agent.id} className="flex items-center gap-3 min-h-[44px] text-sm cursor-pointer">
                    <input type="checkbox" checked={form.agentIds.includes(agent.id)} onChange={() => toggle(agent.id)} className="check !mt-0" />
                    <span className="min-w-0 break-words">{agent.agencyName} <span className="text-ink-2">({agent.email})</span></span>
                  </label>
                ))}
                {!agents.length && <p className="text-sm text-ink-2">No approved agents yet.</p>}
              </div>
            </fieldset>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="btn btn-primary btn-sm">Save group</button>
              <button type="button" onClick={() => setForm(null)} className="btn btn-ghost btn-sm">Cancel</button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  )
}

export default function AdminAgentCoupons() {
  usePageMeta({ title: 'Agent coupons', path: '/admin/agent-coupons', description: 'Agent coupons', noindex: true })
  const [params, setParams] = useSearchParams()
  const [coupons, setCoupons] = useState(null)
  const [agents, setAgents] = useState([])
  const [groups, setGroups] = useState([])
  const [settings, setSettings] = useState(null)
  const [failed, setFailed] = useState(false)
  // The approval page links here with ?agent=12, so that agent is chosen already.
  const [form, setForm] = useState(() => emptyForm(/^\d+$/.test(params.get('agent') || '') ? `agent:${params.get('agent')}` : ''))
  const [problem, setProblem] = useState('')
  const [saving, setSaving] = useState(false)

  const loadGroups = () => adminAPI.agentGroups().then(({ data }) => setGroups(data))

  useEffect(() => {
    Promise.all([adminAPI.agentCoupons(), adminAPI.agents(), adminAPI.agencySettings(), loadGroups()])
      .then(([c, a, s]) => { setCoupons(c.data); setAgents(a.data.filter(({ status }) => status === 'APPROVED')); setSettings(s.data) })
      .catch(() => setFailed(true))
  }, [])

  const set = (key) => (e) => {
    const value = key === 'code' ? e.target.value.toUpperCase().replace(/\s/g, '') : e.target.value
    setForm((f) => ({ ...f, [key]: value })); setProblem('')
  }

  const save = async (e) => {
    e.preventDefault()
    const found = problemWith(form)
    setProblem(found)
    if (found) return
    setSaving(true)
    try {
      const { data } = await adminAPI.createAgentCoupon(toRequest(form))
      setCoupons(data)
      setForm(emptyForm())
      setParams({}, { replace: true })
      toast.success('Coupon created. It works from its first day.')
    } catch (err) {
      showAdminError(err, 'Not saved. Please try again.')
    }
    setSaving(false)
  }

  const setActive = async (coupon, active) => {
    try {
      const { data } = await adminAPI.setAgentCouponActive(coupon.id, active)
      setCoupons(data)
    } catch (err) {
      showAdminError(err, 'Not saved. Please try again.')
    }
  }

  if (failed) return <Notice tone="error" role="alert">Could not load the agent coupons. Reload the page to try again.</Notice>
  if (!coupons) return <p className="text-ink-2">Loading</p>

  const caps = { FLIGHT: settings.maxFlightPercent, HOTEL: settings.maxHotelPercent, PACKAGE: settings.maxPackagePercent }
  const cap = caps[form.service]
  const isCapped = (c) => c.percentage && Number(c.value) > Number(caps[c.service])
  const today = localIsoDate()
  const stateOf = (c) => (!c.active ? 'Stopped' : c.endDate < today ? 'Expired' : c.startDate > today ? `Starts ${dayText(c.startDate)}` : 'Active')
  const input = (key, label, props = {}) => (
    <FormField id={`ac-${key}`} label={label}>
      <input id={`ac-${key}`} value={form[key]} onChange={set(key)} className="field field-sm dark:[color-scheme:dark]" {...props} />
    </FormField>
  )

  return (
    <>
      <h1 className="head-app mb-6">Agent coupons</h1>
      <div className="grid grid-cols-1 lg:grid-cols-[23rem_minmax(0,1fr)] gap-12 items-start">
        <div className="space-y-10">
          <form onSubmit={save} noValidate className="panel !p-5 space-y-4">
            <h2 className="head-3">New agent coupon</h2>
            <FormField id="ac-holder" label="For">
              <select id="ac-holder" value={form.holder} onChange={set('holder')} className="field field-sm">
                <option value="">Choose an agent or group</option>
                {agents.length > 0 && <optgroup label="Agents">{agents.map((a) => <option key={a.id} value={`agent:${a.id}`}>{a.agencyName} ({a.email})</option>)}</optgroup>}
                {groups.length > 0 && <optgroup label="Groups">{groups.map((g) => <option key={g.id} value={`group:${g.id}`}>{g.name}</option>)}</optgroup>}
              </select>
            </FormField>
            {input('code', 'Code', { maxLength: 40, autoComplete: 'off' })}
            <div className="grid grid-cols-2 gap-3">
              <FormField id="ac-service" label="Service">
                <select id="ac-service" value={form.service} onChange={set('service')} className="field field-sm">
                  {Object.entries(SERVICE_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </FormField>
              <FormField id="ac-kind" label="Discount as">
                <select id="ac-kind" value={form.kind} onChange={set('kind')} className="field field-sm">
                  {KINDS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </FormField>
            </div>
            <div>
              {input('value', form.kind === 'percent' ? 'Percentage off' : 'Rupees off', { inputMode: 'decimal', maxLength: 10 })}
              <p className="help mt-1.5">Whatever you enter, a discount never takes more than {Number(cap)}% off. You can change that in Settings.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {input('maxDiscount', 'Largest discount, ₹', { inputMode: 'decimal', maxLength: 10, placeholder: 'No limit' })}
              {input('minBookingValue', 'Smallest booking, ₹', { inputMode: 'decimal', maxLength: 10, placeholder: 'Any' })}
              {input('startDate', 'First day', { type: 'date' })}
              {input('endDate', 'Last day', { type: 'date' })}
              {input('totalLimit', 'Bookings in total', { inputMode: 'numeric', maxLength: 5, placeholder: 'No limit' })}
              {input('limitPerAgent', 'Bookings per agent', { inputMode: 'numeric', maxLength: 5, placeholder: 'No limit' })}
            </div>
            {problem && <p role="alert" className="text-sm text-error">{problem}</p>}
            <button type="submit" disabled={saving} className="btn btn-primary w-full">{saving ? 'Saving' : 'Create coupon'}</button>
          </form>
          <GroupForm groups={groups} agents={agents} onSaved={loadGroups} />
        </div>

        <section aria-label="All agent coupons">
          {!coupons.length && <p className="text-ink-2">No agent coupons yet. Agents see normal prices until you add one.</p>}
          {coupons.length > 0 && (
            <ul className="rows">
              {coupons.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="font-semibold break-words">
                      {discountText(isCapped(c) ? { ...c, value: caps[c.service] } : c)}, {SERVICE_NAMES[c.service].toLowerCase()}
                    </p>
                    {isCapped(c) && <p className="text-sm text-wait">Entered as {Number(c.value)}%, limited to {Number(caps[c.service])}% in Settings.</p>}
                    <p className="break-words">{c.code}, for {c.holder}</p>
                    <p className="text-sm text-ink-2 mt-1">
                      {[
                        `${dayText(c.startDate)} to ${dayText(c.endDate)}`,
                        ...couponTerms(c),
                        `${c.uses}${c.totalLimit ? ` of ${c.totalLimit}` : ''} used or reserved`,
                        c.limitPerAgent && `${c.limitPerAgent} per agent`,
                      ].filter(Boolean).join('. ')}.
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className={`status ${stateOf(c) === 'Active' ? 'status-done' : 'status-idle'}`}>{stateOf(c)}</span>
                    {c.endDate >= today && (
                      <button type="button" onClick={() => setActive(c, !c.active)} className={`block ml-auto min-h-[44px] text-sm font-semibold underline underline-offset-2 ${c.active ? 'text-error' : 'text-link'}`}>
                        {c.active ? 'Stop' : 'Start again'}<span className="sr-only"> {c.code}</span>
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
