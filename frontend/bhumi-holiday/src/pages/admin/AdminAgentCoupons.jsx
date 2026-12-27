import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import FormField from '../../components/FormField'
import { adminAPI } from '../../services/api'
import { couponTerms, dayText, discountText, SERVICE_NAMES } from '../../utils/agentUtils'
import { localIsoDate } from '../../utils/flightUtils'
import usePageMeta from '../../utils/usePageMeta'
import { showAdminError } from './adminMessages'

const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700'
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
    <section className={`${cardCls} p-5`}>
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-bold text-gray-900 dark:text-white">Groups</h2>
        {!form && <button onClick={() => setForm({ id: null, name: '', agentIds: [] })} className="text-sm font-semibold text-brand-600 dark:text-brand-400">New group</button>}
      </div>
      {form ? (
        <form onSubmit={save} className="space-y-3">
          <FormField id="group-name" label="Name">
            <input id="group-name" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-premium" />
          </FormField>
          <fieldset>
            <legend className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Members</legend>
            <div className="max-h-48 overflow-y-auto space-y-1.5">
              {agents.map((agent) => (
                <label key={agent.id} className="flex items-center gap-2.5 text-sm text-gray-800 dark:text-gray-100 cursor-pointer">
                  <input type="checkbox" checked={form.agentIds.includes(agent.id)} onChange={() => toggle(agent.id)} className="w-4 h-4 accent-brand-600" />
                  <span className="min-w-0 break-words">{agent.agencyName} <span className="text-gray-600 dark:text-gray-300">({agent.email})</span></span>
                </label>
              ))}
              {!agents.length && <p className="text-sm text-gray-600 dark:text-gray-300">No approved agents yet.</p>}
            </div>
          </fieldset>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="btn-primary !py-2 !px-4 text-sm">Save group</button>
            <button type="button" onClick={() => setForm(null)} className="btn-ghost text-sm">Cancel</button>
          </div>
        </form>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-gray-700">
          {groups.map((group) => (
            <li key={group.id} className="flex items-center justify-between py-2 text-sm">
              <span className="text-gray-900 dark:text-white">{group.name} <span className="text-gray-500 dark:text-gray-400">({group.agentIds.length})</span></span>
              <button onClick={() => setForm(group)} aria-label={`Change ${group.name}`} className="font-semibold text-brand-600 dark:text-brand-400">Change</button>
            </li>
          ))}
          {!groups.length && <li className="text-sm text-gray-600 dark:text-gray-300 py-1">A group lets several agents share one coupon.</li>}
        </ul>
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

  if (failed) return <p role="alert" className="text-sm text-red-700 dark:text-red-400">Could not load the agent coupons. Reload the page to try again.</p>
  if (!coupons) return <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>

  const caps = { FLIGHT: settings.maxFlightPercent, HOTEL: settings.maxHotelPercent, PACKAGE: settings.maxPackagePercent }
  const cap = caps[form.service]
  const isCapped = (c) => c.percentage && Number(c.value) > Number(caps[c.service])
  const today = localIsoDate()
  const stateOf = (c) => (!c.active ? 'Stopped' : c.endDate < today ? 'Expired' : c.startDate > today ? `Starts ${dayText(c.startDate)}` : 'Active')
  const input = (key, label, props = {}) => (
    <FormField id={`ac-${key}`} label={label}>
      <input id={`ac-${key}`} value={form[key]} onChange={set(key)} className="input-premium dark:[color-scheme:dark]" {...props} />
    </FormField>
  )

  return (
    <>
      <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-4">Agent coupons</h1>
      <div className="grid grid-cols-1 lg:grid-cols-[23rem_1fr] gap-6 items-start">
        <div className="space-y-6">
          <form onSubmit={save} noValidate className={`${cardCls} p-5 space-y-4`}>
            <h2 className="font-bold text-gray-900 dark:text-white">New agent coupon</h2>
            <FormField id="ac-holder" label="For">
              <select id="ac-holder" value={form.holder} onChange={set('holder')} className="input-premium">
                <option value="">Choose an agent or group</option>
                {agents.length > 0 && <optgroup label="Agents">{agents.map((a) => <option key={a.id} value={`agent:${a.id}`}>{a.agencyName} ({a.email})</option>)}</optgroup>}
                {groups.length > 0 && <optgroup label="Groups">{groups.map((g) => <option key={g.id} value={`group:${g.id}`}>{g.name}</option>)}</optgroup>}
              </select>
            </FormField>
            {input('code', 'Code', { maxLength: 40, autoComplete: 'off', className: 'input-premium font-mono' })}
            <div className="grid grid-cols-2 gap-3">
              <FormField id="ac-service" label="Service">
                <select id="ac-service" value={form.service} onChange={set('service')} className="input-premium">
                  {Object.entries(SERVICE_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </FormField>
              <FormField id="ac-kind" label="Discount as">
                <select id="ac-kind" value={form.kind} onChange={set('kind')} className="input-premium">
                  {KINDS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </FormField>
            </div>
            {input('value', form.kind === 'percent' ? 'Percentage off' : 'Rupees off', { inputMode: 'decimal', maxLength: 10 })}
            <p className="text-xs text-gray-600 dark:text-gray-300 !mt-2">
              Whatever you enter, a discount never takes more than {Number(cap)}% off. You can change that in Settings.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {input('maxDiscount', 'Largest discount, ₹', { inputMode: 'decimal', maxLength: 10, placeholder: 'No limit' })}
              {input('minBookingValue', 'Smallest booking, ₹', { inputMode: 'decimal', maxLength: 10, placeholder: 'Any' })}
              {input('startDate', 'First day', { type: 'date' })}
              {input('endDate', 'Last day', { type: 'date' })}
              {input('totalLimit', 'Bookings in total', { inputMode: 'numeric', maxLength: 5, placeholder: 'No limit' })}
              {input('limitPerAgent', 'Bookings per agent', { inputMode: 'numeric', maxLength: 5, placeholder: 'No limit' })}
            </div>
            {problem && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{problem}</p>}
            <button type="submit" disabled={saving} className="btn-primary w-full !py-2.5 text-sm">{saving ? 'Saving' : 'Create coupon'}</button>
          </form>
          <GroupForm groups={groups} agents={agents} onSaved={loadGroups} />
        </div>

        <section aria-label="All agent coupons">
          {!coupons.length && <p className="text-sm text-gray-600 dark:text-gray-300">No agent coupons yet. Agents see normal prices until you add one.</p>}
          <ul className="space-y-2">
            {coupons.map((c) => (
              <li key={c.id} className={`${cardCls} p-4 flex items-start justify-between gap-4`}>
                <div className="min-w-0">
                  <p className="font-bold text-gray-900 dark:text-white break-words">
                    {discountText(isCapped(c) ? { ...c, value: caps[c.service] } : c)}, {SERVICE_NAMES[c.service].toLowerCase()}
                  </p>
                  {isCapped(c) && (
                    <p className="text-sm text-amber-800 dark:text-amber-300">Entered as {Number(c.value)}%, limited to {Number(caps[c.service])}% in Settings.</p>
                  )}
                  <p className="text-sm text-gray-700 dark:text-gray-200 break-words">For {c.holder}. <span className="font-mono">{c.code}</span></p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                    {[
                      `${dayText(c.startDate)} to ${dayText(c.endDate)}`,
                      ...couponTerms(c),
                      `${c.uses}${c.totalLimit ? ` of ${c.totalLimit}` : ''} used or reserved`,
                      c.limitPerAgent && `${c.limitPerAgent} per agent`,
                    ].filter(Boolean).join('. ')}.
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`text-sm font-bold ${stateOf(c) === 'Active' ? 'text-emerald-700 dark:text-emerald-400' : 'text-gray-600 dark:text-gray-300'}`}>{stateOf(c)}</p>
                  {c.endDate >= today && (
                    <button onClick={() => setActive(c, !c.active)} aria-label={`${c.active ? 'Stop' : 'Start'} ${c.code}`}
                      className={`text-sm font-semibold py-1 ${c.active ? 'text-red-700 dark:text-red-400' : 'text-brand-600 dark:text-brand-400'}`}>
                      {c.active ? 'Stop' : 'Start again'}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
