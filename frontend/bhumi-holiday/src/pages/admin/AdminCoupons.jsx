import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import FormField from '../../components/FormField'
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
      <input id={`coupon-${key}`} inputMode="decimal" maxLength={7} value={form[key]} onChange={(e) => set(key, e.target.value)} className="input-premium" />
    </FormField>
  )

  const shown = (coupons || []).filter(({ coupenCode, ownerEmail }) => `${coupenCode} ${ownerEmail || ''}`.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <>
      <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-4">Traveller coupons</h1>
      <div className="grid grid-cols-1 lg:grid-cols-[22rem_1fr] gap-6 items-start">

        <form onSubmit={save} noValidate className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 space-y-4">
          <h2 className="font-bold text-gray-900 dark:text-white">{form.id ? 'Change coupon' : 'New coupon'}</h2>
          <FormField id="coupon-code" label="Code">
            <input id="coupon-code" value={form.code} maxLength={40} autoComplete="off" onChange={(e) => set('code', e.target.value.toUpperCase())}
              className="input-premium font-mono" />
          </FormField>
          <FormField id="coupon-type" label="Discount">
            <select id="coupon-type" value={form.type} onChange={(e) => set('type', e.target.value)} className="input-premium">
              {TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </FormField>

          {form.type === 'RANGE' ? (
            <fieldset>
              <legend className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Fare per person in ₹</legend>
              {form.ranges.map((range, i) => (
                <div key={i} className="flex items-center gap-2 mb-2">
                  {[['from', 'From'], ['to', 'To'], ['value', '₹ off']].map(([key, label]) => (
                    <input key={key} aria-label={`${label}, range ${i + 1}`} placeholder={label} inputMode="numeric" maxLength={7} value={range[key]}
                      onChange={(e) => setRange(i, key, e.target.value)} className="input-premium !px-2.5 min-w-0" />
                  ))}
                  <button type="button" aria-label={`Remove range ${i + 1}`} disabled={form.ranges.length === 1}
                    onClick={() => set('ranges', form.ranges.filter((_, j) => j !== i))}
                    className="w-8 h-8 flex-shrink-0 text-gray-500 dark:text-gray-400 disabled:opacity-30"><i className="fas fa-times" /></button>
                </div>
              ))}
              <button type="button" onClick={() => set('ranges', [...form.ranges, NEW_RANGE])}
                className="text-sm font-semibold text-brand-600 dark:text-brand-400">Add a range</button>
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
              onChange={(e) => set('ownerEmail', e.target.value)} className="input-premium" />
          </FormField>

          {problem && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{problem}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="btn-primary flex-1 !py-2.5 text-sm">
              {saving ? 'Saving' : form.id ? 'Save changes' : 'Create coupon'}
            </button>
            {form.id && <button type="button" onClick={() => { setForm(EMPTY); setProblem('') }} className="btn-ghost text-sm">Cancel</button>}
          </div>
        </form>

        <section aria-label="All coupons">
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search coupons"
            placeholder="Search by code or customer email" className="input-premium mb-3" />
          {failed && <p role="alert" className="text-sm text-red-700 dark:text-red-400 mb-3">Could not load the coupons. <button onClick={load} className="font-semibold underline">Try again</button></p>}
          {!coupons && !failed && <p className="text-sm text-gray-500 dark:text-gray-400">Loading</p>}
          {coupons && !shown.length && <p className="text-sm text-gray-600 dark:text-gray-300">{coupons.length ? 'No coupon matches.' : 'No coupons yet.'}</p>}
          <ul className="space-y-2">
            {shown.map((coupon) => (
              <li key={coupon.coupenId} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-gray-900 dark:text-white break-all">{coupon.coupenCode.toUpperCase()}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">{summary(coupon)}</p>
                    {coupon.ownerEmail
                      ? <p className="text-sm text-gray-600 dark:text-gray-300 break-all">Only for {coupon.ownerEmail}</p>
                      : <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">Open to every signed-in customer</p>}
                  </div>
                  <div className="flex gap-3 flex-shrink-0 text-sm font-semibold">
                    <button onClick={() => startEdit(coupon)} className="text-brand-600 dark:text-brand-400 py-1">Edit</button>
                    <button onClick={() => setDeleting(coupon.coupenId)} className="text-red-700 dark:text-red-400 py-1">Delete</button>
                  </div>
                </div>
                {deleting === coupon.coupenId && (
                  <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                    <p className="text-sm text-gray-800 dark:text-gray-100 flex-1 min-w-[12rem]">Delete it for good? A customer who has this coupon loses it.</p>
                    <button onClick={() => remove(coupon)} className="btn-danger !py-1.5 text-sm">Yes, delete</button>
                    <button onClick={() => setDeleting(null)} className="btn-ghost !py-1.5 text-sm">Keep it</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
