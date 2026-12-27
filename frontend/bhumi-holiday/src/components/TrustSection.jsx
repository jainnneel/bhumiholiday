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
    <section className="py-16 bg-white dark:bg-gray-950">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
        <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white text-center">Who you are dealing with</h2>

        {(BRAND.ownerName || FACTS.length > 0) && (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
            {BRAND.ownerName && (
              <div className="flex items-center gap-4">
                {BRAND.ownerPhoto && (
                  <img src={BRAND.ownerPhoto} alt={BRAND.ownerName} width="80" height="80" loading="lazy"
                    className="w-20 h-20 rounded-2xl object-cover" />
                )}
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{BRAND.ownerName}</p>
                  {BRAND.ownerRole && <p className="text-sm text-gray-600 dark:text-gray-300">{BRAND.ownerRole}</p>}
                </div>
              </div>
            )}
            {FACTS.length > 0 && (
              <dl className="flex flex-wrap justify-center gap-x-10 gap-y-4 text-center sm:text-left">
                {FACTS.map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
                    <dd className="font-semibold text-gray-900 dark:text-white">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}

        {REVIEWS.length > 0 && (
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {REVIEWS.map(({ name, text, source }) => (
              <li key={name + text} className="rounded-2xl border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-5">
                <blockquote className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">{text}</blockquote>
                <p className="text-sm font-semibold text-gray-900 dark:text-white mt-3">{name}</p>
                {source && <p className="text-xs text-gray-500 dark:text-gray-400">{source}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
