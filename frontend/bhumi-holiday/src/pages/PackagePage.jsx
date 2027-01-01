import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import NotFound from './NotFound'
import usePageMeta from '../utils/usePageMeta'
import { packageMeta } from '../utils/pageMeta'
import { PACKAGES, missingFields } from '../utils/packages'

const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm'
const h2Cls   = 'text-xl sm:text-2xl font-black text-gray-900 dark:text-white mb-4'
const textCls = 'text-sm text-gray-600 dark:text-gray-300 leading-relaxed'

/** Only ever seen in the preview: a published package has every field. */
const ToFill = () => <span className="text-sm italic text-amber-700 dark:text-amber-400">To be filled in</span>

function List({ items, icon, iconCls }) {
  if (!items.length) return <ToFill />
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className={`${textCls} flex gap-2.5`}><i className={`fas ${icon} ${iconCls} text-xs mt-1.5`} />{item}</li>
      ))}
    </ul>
  )
}

export default function PackagePage(props) {
  const { slug } = useParams()
  const trip = PACKAGES.find((p) => p.slug === slug)
  return trip ? <PackageDetails key={slug} trip={trip} {...props} /> : <NotFound {...props} />
}

function PackageDetails({ trip, darkMode, setDarkMode }) {
  usePageMeta(packageMeta(trip))
  const quoteLink = `/check-my-quote?${new URLSearchParams({ destination: trip.name, package: trip.slug })}`

  const details = [
    { icon: 'fa-suitcase',       title: 'Baggage',          text: trip.baggage },
    { icon: 'fa-passport',       title: 'Visa',             text: trip.visa },
    { icon: 'fa-receipt',        title: 'Taxes and TCS',    text: trip.taxes },
    { icon: 'fa-calendar-xmark', title: 'If you cancel',    text: trip.cancellation },
    { icon: 'fa-calendar-days',  title: 'If you change dates', text: trip.dateChange },
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <PageHeader title={`${trip.name} holiday package`} intro={trip.intro} />

      <main id="content" className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 -mt-8 pb-16 space-y-10">
        {!trip.published && (
          <p role="status" className="rounded-2xl bg-amber-100 text-amber-900 px-5 py-4 text-sm">
            <strong>Preview. This page is not on the website.</strong> Still empty: {missingFields(trip).join(', ') || 'nothing'}.
          </p>
        )}

        <section className={`${cardCls} shadow-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6`}>
          <div>
            <h2 className="sr-only">Price</h2>
            <p className="text-3xl font-black text-gray-900 dark:text-white">{trip.price || <ToFill />}</p>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mt-1">{trip.nights || <ToFill />}</p>
            <p className={`${textCls} mt-2 max-w-xl`}>{trip.priceCovers || <ToFill />}</p>
          </div>
          <Link to={quoteLink} className="btn-primary flex-shrink-0 py-3.5 text-base">Check my quote</Link>
        </section>

        <section>
          <h2 className={h2Cls}>Day by day</h2>
          {trip.itinerary.length ? (
            <ol className="space-y-3">
              {trip.itinerary.map(({ title, text }) => (
                <li key={title} className={`${cardCls} p-5`}>
                  <h3 className="font-bold text-gray-900 dark:text-white mb-1">{title}</h3>
                  <p className={textCls}>{text}</p>
                </li>
              ))}
            </ol>
          ) : <ToFill />}
        </section>

        <section>
          <h2 className={h2Cls}>Hotels</h2>
          {trip.hotels.length ? (
            <ul className={`${cardCls} divide-y divide-gray-100 dark:divide-gray-700`}>
              {trip.hotels.map(({ city, name, nights }) => (
                <li key={city + name} className="px-5 py-4 flex flex-wrap justify-between gap-x-6 gap-y-1">
                  <span className="font-semibold text-gray-900 dark:text-white">{name}</span>
                  <span className={textCls}>{city}, {nights}</span>
                </li>
              ))}
            </ul>
          ) : <ToFill />}
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <section>
            <h2 className={h2Cls}>Included</h2>
            <List items={trip.included} icon="fa-check" iconCls="text-emerald-600 dark:text-emerald-400" />
          </section>
          <section>
            <h2 className={h2Cls}>Not included</h2>
            <List items={trip.notIncluded} icon="fa-xmark" iconCls="text-red-500 dark:text-red-400" />
          </section>
        </div>

        <section>
          <h2 className={h2Cls}>Before you book</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {details.map(({ icon, title, text }) => (
              <div key={title} className={`${cardCls} p-5`}>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2.5">
                  <i className={`fas ${icon} text-brand-500 text-sm`} />{title}
                </h3>
                {text ? <p className={textCls}>{text}</p> : <ToFill />}
              </div>
            ))}
          </div>
        </section>

        <section className={`${cardCls} p-6 sm:p-8`}>
          <h2 className={h2Cls}>Have a quote for {trip.name} already?</h2>
          <p className={`${textCls} mb-5`}>Send it to us before you pay. We&apos;ll show you what&apos;s missing and try to get you a better deal.</p>
          <Link to={quoteLink} className="btn-primary">Check my quote</Link>
        </section>
      </main>

      <Footer />
    </div>
  )
}
