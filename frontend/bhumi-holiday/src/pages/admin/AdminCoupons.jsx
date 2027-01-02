import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import FormField from '../../components/FormField'
import Notice from '../../components/Notice'
import { adminAPI } from '../../services/api'
import { rupeesText } from '../../utils/enquiry'
import usePageMeta from '../../utils/usePageMeta'
import { adminErrorText, showAdminError } from './adminMessages'

/** The server's names are older than these labels: its "FLAT" is a percentage. */
const TYPES = [
  { value: 'FLAT',           label: 'Percentage off, up to a maximum' },
  { value: 'RANGE',          label: 'Rupees off per person, by fare' },
  { value: 'CONVENANCE_FEE', label: 'Percentage off, minus a convenience fee' },
]

const NEW_RANGE = { from: '', to: '', value: '' }
const EMPTY = { id: null, code: '', type: 'FLAT', percent: '', min: '', max: '', fee: '', ownerEmail: '', ranges: [NEW_RANGE] }

const text = (value) => (value === null || value === undefined ? '' : String(value))
const isWhole = (value) => /^\d{1,7}$/.test(value)

const toForm = (coupon) => ({
  id: coupon.coupenId,
  code: coupon.coupenCode.toUpperCase(),
  type: coupon.discountType,
  ownerEmail: coupon.ownerEmail || '',
  percent: text(coupon.fixPercentage), min: text(coupon.minAmount), max: text(coupon.maxDiscount), fee: text(coupon.convenanceFee),
  ranges: coupon.rangeDiscounts?.length
    ? coupon.rangeDiscounts.map(({ id, from, to, value }) => ({ id, from: text(from), to: text(to), value: text(value) }))
    : [NEW_RANGE],
})

/** What is wrong with the form, or '' when it can be saved. The server has the same rules. */
function problemWith({ code, type, percent, min, max, fee, ownerEmail, ranges }) {
  if (!/^\S{3,40}$/.test(code.trim())) return 'Enter a code of 3 to 40 characters, without spaces.'
  if (ownerEmail.trim() && !/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(ownerEmail.trim())) return 'Enter the email of one customer, or leave it empty.'
  if (type === 'RANGE') {
    if (ranges.some((r) => ![r.from, r.to, r.value].every(isWhole))) return 'Fill in every fare range with whole rupees.'
    const sorted = [...ranges].sort((a, b) => a.from - b.from)
    if (sorted.some((r) => Number(r.from) > Number(r.to))) return 'In each range, "from" must be lower than "to".'
    if (sorted.some((r, i) => i > 0 && Number(r.from) <= Number(sorted[i - 1].to))) return 'Two fare ranges overlap.'
    return ''
  }
  if (!(Number(percent) > 0 && Number(percent) <= 100)) return 'Enter a percentage from 1 to 100.'
  if (!isWhole(min) || !isWhole(max)) return 'Enter the lowest fare and the most it can save, in whole rupees.'
  if (type === 'FLAT' && Number(min) > Number(max)) return 'The server only accepts a lowest fare that is not above the most it can save.'
  if (type === 'CONVENANCE_FEE' && !isWhole(fee)) return 'Enter the convenience fee in whole rupees.'
  return ''
}

const toRequest = ({ code, type, percent, min, max, fee, ownerEmail, ranges }) => ({
  coupenCode: code.trim(),
  ownerEmail: ownerEmail.trim(),
  discountType: type,
  rangeDiscounts: type === 'RANGE'
    ? ranges.map((r) => ({ ...(r.id ? { id: r.id } : {}), from: Number(r.from), to: Number(r.to), value: Number(r.value) }))
    : [],
  ...(type === 'RANGE' ? {} : { fixPercentage: Number(percent), minAmount: Number(min), maxDiscount: Number(max) }),
  ...(type === 'CONVENANCE_FEE' ? { convenanceFee: Number(fee) } : {}),
})

function summary(coupon) {
  if (coupon.discountType === 'RANGE') {
    return (coupon.rangeDiscounts || [])
      .map(({ from, to, value }) => `${rupeesText(value)} off fares of ${rupeesText(from)} to ${rupeesText(to)}`).join('; ') || 'No ranges'
  }
  return [
    `${coupon.fixPercentage}% off`,
    `fares of ${rupeesText(coupon.minAmount ?? 0)} or more`,
    `saves ${rupeesText(coupon.maxDiscount ?? 0)} at most`,
    ...(coupon.discountType === 'CONVENANCE_FEE' ? [`minus a ${rupeesText(coupon.convenanceFee ?? 0)} fee`] : []),
  ].join(', ')
}

export default function AdminCoupons() {
  usePageMeta({ title: 'Traveller coupons', path: '/admin/coupons', description: 'Coupons', noindex: true })
  const [coupons, setCoupons] = useState(null)
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(EMPTY)
  const [problem, setProblem] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null) // id waiting for "Yes, delete"

  const load = useCallback(() => adminAPI.coupons()
    .then(({ data }) => { setCoupons([...data].sort((a, b) => b.coupenId - a.coupenId)); setFailed(false) })
    .catch(() => setFailed(true)), [])

  useEffect(() => { load() }, [load])

  const set = (key, value) => { setForm((f) => ({ ...f, [key]: value })); setProblem('') }
  const setRange = (index, key, value) =>
    set('ranges', form.ranges.map((r, i) => (i === index ? { ...r, [key]: value } : r)))

  const startEdit = (coupon) => {
    setForm(toForm(coupon)); setProblem('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const save = async (e) => {
    e.preventDefault()
    const found = problemWith(form)
    setProblem(found)
    if (found) return
    setSaving(true)
    try {
      if (form.id) await adminAPI.updateCoupon(form.id, toRequest(form))
      else         await adminAPI.createCoupon(toRequest(form))
      toast.success(form.id ? 'Coupon changed' : 'Coupon created')
      setForm(EMPTY)
      await load()
    } catch (err) {
      setProblem(adminErrorText(err, 'Not saved. Please try again.')) // stays until the form changes
    }
    setSaving(false)
  }

  const remove = async (coupon) => {
    setDeleting(null)
    try {
      const { data } = await adminAPI.deleteCoupon(coupon.coupenId)
      if (data !== true) throw new Error('not deleted')
      toast.success(`${coupon.coupenCode.toUpperCase()} deleted`)
      if (form.id === coupon.coupenId) setForm(EMPTY)
      await load()
    } catch (err) {
      showAdminError(err, 'Not deleted. Please try again.')
    }
  }

  const number = (key, label) => (
    <FormField id={`coupon-${key}`} label={label}>
      <input id={`coupon-${key}`} inputMode="decimal" maxLength={7} value={form[key]} onChange={(e) => set(key, e.target.value)} className="field field-sm" />
    </FormField>
  )

  const shown = (coupons || []).filter(({ coupenCode, ownerEmail }) => `${coupenCode} ${ownerEmail || ''}`.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <>
      <h1 className="head-app mb-6">Traveller coupons</h1>
      <div className="grid grid-cols-1 lg:grid-cols-[23rem_minmax(0,1fr)] gap-12 items-start">

        <form onSubmit={save} noValidate className="panel !p-5 space-y-4">
          <h2 className="head-3">{form.id ? 'Change coupon' : 'New coupon'}</h2>
          <FormField id="coupon-code" label="Code">
            <input id="coupon-code" value={form.code} maxLength={40} autoComplete="off" onChange={(e) => set('code', e.target.value.toUpperCase())} className="field field-sm" />
          </FormField>
          <FormField id="coupon-type" label="Discount">
            <select id="coupon-type" value={form.type} onChange={(e) => set('type', e.target.value)} className="field field-sm">
              {TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </FormField>

          {form.type === 'RANGE' ? (
            <fieldset>
              <legend className="label">Fare per person in ₹</legend>
              {form.ranges.map((range, i) => (
                <div key={i} className="flex items-center gap-2 mb-2">
                  {[['from', 'From'], ['to', 'To'], ['value', '₹ off']].map(([key, label]) => (
                    <input key={key} aria-label={`${label}, range ${i + 1}`} placeholder={label} inputMode="numeric" maxLength={7} value={range[key]}
                      onChange={(e) => setRange(i, key, e.target.value)} className="field field-sm !px-2.5 min-w-0" />
                  ))}
                  <button type="button" aria-label={`Remove range ${i + 1}`} disabled={form.ranges.length === 1}
                    onClick={() => set('ranges', form.ranges.filter((_, j) => j !== i))}
                    className="w-11 h-11 flex-shrink-0 text-ink-2 hover:text-ink disabled:opacity-30"><i className="fas fa-times" /></button>
                </div>
              ))}
              <button type="button" onClick={() => set('ranges', [...form.ranges, NEW_RANGE])} className="link tap my-0">Add a range</button>
            </fieldset>
          ) : (
            <>
              {number('percent', 'Percentage off')}
              <div className="grid grid-cols-2 gap-3">
                {number('min', 'Lowest fare in ₹')}
                {number('max', 'Saves at most, ₹')}
              </div>
              {form.type === 'CONVENANCE_FEE' && number('fee', 'Convenience fee in ₹')}
            </>
          )}

          <FormField id="coupon-ownerEmail" label="Only for one customer (optional)" help="The email of their account. Empty: every signed-in customer who knows the code can use it.">
            <input id="coupon-ownerEmail" type="email" autoComplete="off" maxLength={150} value={form.ownerEmail} aria-describedby="coupon-ownerEmail-help"
              onChange={(e) => set('ownerEmail', e.target.value)} className="field field-sm" />
          </FormField>

          {problem && <p role="alert" className="text-sm text-error">{problem}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="btn btn-primary flex-1">{saving ? 'Saving' : form.id ? 'Save changes' : 'Create coupon'}</button>
            {form.id && <button type="button" onClick={() => { setForm(EMPTY); setProblem('') }} className="btn btn-ghost">Cancel</button>}
          </div>
        </form>

        <section aria-label="All coupons">
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search coupons"
            placeholder="Search by code or customer email" className="field field-sm mb-4" />
          {failed && (
            <Notice tone="error" role="alert" className="mb-4">
              Could not load the coupons. <button type="button" onClick={load} className="link">Try again</button>
            </Notice>
          )}
          {!coupons && !failed && <p className="text-ink-2">Loading</p>}
          {coupons && !shown.length && <p role="status" className="text-ink-2">{coupons.length ? 'No coupon matches.' : 'No coupons yet.'}</p>}
          {shown.length > 0 && (
            <ul className="rows">
              {shown.map((coupon) => {
                const code = coupon.coupenCode.toUpperCase()
                return (
                  <li key={coupon.coupenId} className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-semibold break-all">{code}</p>
                        <p className="text-ink-2">{summary(coupon)}</p>
                        {coupon.ownerEmail
                          ? <p className="text-sm text-ink-2 break-all">Only for {coupon.ownerEmail}</p>
                          : <p className="text-sm font-semibold text-wait">Open to every signed-in customer</p>}
                      </div>
                      <div className="flex gap-4 flex-shrink-0">
                        <button type="button" onClick={() => startEdit(coupon)} className="link tap">Edit<span className="sr-only"> {code}</span></button>
                        <button type="button" onClick={() => setDeleting(coupon.coupenId)} className="tap font-semibold text-error underline underline-offset-2">Delete<span className="sr-only"> {code}</span></button>
                      </div>
                    </div>
                    {deleting === coupon.coupenId && (
                      <Notice tone="error" role="group" aria-label="Confirm" className="mt-3" title={`Delete ${code} for good?`}>
                        <p>A customer who has this coupon loses it.</p>
                        <div className="flex flex-wrap gap-3 mt-3">
                          <button type="button" onClick={() => remove(coupon)} className="btn btn-danger btn-sm">Yes, delete</button>
                          <button type="button" onClick={() => setDeleting(null)} className="btn btn-secondary btn-sm">Keep it</button>
                        </div>
                      </Notice>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
