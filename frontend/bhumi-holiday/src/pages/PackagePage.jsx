import { Link, useParams } from 'react-router-dom'
import FactRows from '../components/FactRows'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import SiteFrame from '../components/SiteFrame'
import SplitSection from '../components/SplitSection'
import NotFound from './NotFound'
import usePageMeta from '../utils/usePageMeta'
import { packageMeta } from '../utils/pageMeta'
import { PACKAGES, missingFields } from '../utils/packages'

/** Only ever seen in the preview: a published package has every field. */
const ToFill = () => <span className="text-wait">To be filled in</span>

const List = ({ items }) => (items.length
  ? <ul className="list-disc pl-5 space-y-2">{items.map((item) => <li key={item}>{item}</li>)}</ul>
  : <ToFill />)

export default function PackagePage(props) {
  const { slug } = useParams()
  const trip = PACKAGES.find((p) => p.slug === slug)
  return trip ? <PackageDetails key={slug} trip={trip} {...props} /> : <NotFound {...props} />
}

function PackageDetails({ trip, ...theme }) {
  usePageMeta(packageMeta(trip))
  const quoteLink = `/check-my-quote?${new URLSearchParams({ destination: trip.name, package: trip.slug })}`

  const details = [
    { term: 'Baggage',              text: trip.baggage },
    { term: 'Visa',                 text: trip.visa },
    { term: 'Taxes and TCS',        text: trip.taxes },
    { term: 'If you cancel',        text: trip.cancellation },
    { term: 'If you change dates',  text: trip.dateChange },
  ]

  return (
    <SiteFrame {...theme}>
      <PageHeader title={`${trip.name} holiday package`} intro={trip.intro} />

      <div className="wrap py-10 lg:py-14">
        {!trip.published && (
          <Notice role="status" tone="wait" className="mb-10" title="Preview. This page is not on the website.">
            <p>Still empty: {missingFields(trip).join(', ') || 'nothing'}.</p>
          </Notice>
        )}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <h2 className="sr-only">Price</h2>
            <p className="text-4xl font-semibold">{trip.price || <ToFill />}</p>
            <p className="text-lg font-semibold mt-1">{trip.nights || <ToFill />}</p>
            <p className="text-ink-2 mt-2 max-w-xl">{trip.priceCovers || <ToFill />}</p>
          </div>
          <Link to={quoteLink} className="btn btn-primary">Check my quote</Link>
        </section>
      </div>

      <SplitSection title="Day by day">
        {trip.itinerary.length ? (
          <ol className="divide-y divide-line">
            {trip.itinerary.map(({ title, text }) => (
              <li key={title} className="py-5 first:pt-0">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-ink-2 mt-1">{text}</p>
              </li>
            ))}
          </ol>
        ) : <ToFill />}
      </SplitSection>

      <SplitSection title="Hotels">
        {trip.hotels.length
          ? <FactRows rows={trip.hotels.map(({ city, name, nights }) => ({ term: name, text: `${city}, ${nights}` }))} />
          : <ToFill />}
      </SplitSection>

      <SplitSection title="Included">
        <List items={trip.included} />
      </SplitSection>
      <SplitSection title="Not included">
        <List items={trip.notIncluded} />
      </SplitSection>

      <SplitSection title="Before you book">
        <FactRows rows={details.map(({ term, text }) => ({ term, text: text || <ToFill /> }))} />
      </SplitSection>

      <SplitSection title={`Have a quote for ${trip.name} already?`}>
        <p className="text-lg mb-6 max-w-2xl">Send it to us before you pay. We&apos;ll show you what&apos;s missing and try to get you a better deal.</p>
        <Link to={quoteLink} className="btn btn-primary">Check my quote</Link>
      </SplitSection>
    </SiteFrame>
  )
}
