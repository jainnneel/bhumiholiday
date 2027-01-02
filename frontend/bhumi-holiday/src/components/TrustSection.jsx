import { BRAND, REVIEWS } from '../utils/constants'

const FACTS = [
  { label: 'In business since', value: BRAND.foundedYear },
  { label: 'GST number',        value: BRAND.gstNumber },
  { label: 'Registrations',     value: BRAND.registrations },
].filter(({ value }) => value)

/** Who stands behind the business. Shows only what is filled in, and nothing at all when that is empty. */
export default function TrustSection() {
  if (!BRAND.ownerName && !FACTS.length && !REVIEWS.length) return null

  return (
    <section className="wrap band">
      <div className={`grid gap-10 lg:gap-16 items-end ${BRAND.ownerPhoto ? 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]' : ''}`}>
        {BRAND.ownerPhoto && (
          <img src={BRAND.ownerPhoto} alt={BRAND.ownerName} loading="lazy" className="w-full aspect-[4/3] object-cover rounded" />
        )}
        <div>
          <h2 className="head-2">Who you are dealing with</h2>
          {BRAND.ownerName && (
            <p className="mt-6 text-lg font-semibold">
              {BRAND.ownerName}{BRAND.ownerRole && <span className="block font-normal text-base text-ink-2">{BRAND.ownerRole}</span>}
            </p>
          )}
          {FACTS.length > 0 && (
            <dl className="rows mt-6">
              {FACTS.map(({ label, value }) => (
                <div key={label} className="flex flex-wrap justify-between gap-x-6 py-3">
                  <dt className="text-ink-2">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {REVIEWS.length > 0 && (
        <ul className="grid gap-10 md:grid-cols-3 mt-14">
          {REVIEWS.map(({ name, text, source }) => (
            <li key={name + text} className="border-t border-ink pt-5">
              <blockquote>{text}</blockquote>
              <p className="font-semibold mt-4">{name}</p>
              {source && <p className="help">{source}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
