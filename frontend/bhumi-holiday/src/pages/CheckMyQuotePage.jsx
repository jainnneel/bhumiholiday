import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import SiteFrame from '../components/SiteFrame'
import PageHeader from '../components/PageHeader'
import EnquiryForm from '../components/EnquiryForm'
import ExampleQuote from '../components/ExampleQuote'
import FactRows from '../components/FactRows'
import SplitSection from '../components/SplitSection'
import usePageMeta from '../utils/usePageMeta'
import useHydrated from '../utils/useHydrated'
import { PAGES } from '../utils/pageMeta'

const CHECKS = [
  { term: 'What is included',  text: 'Meals, transfers, sightseeing, visa and baggage. We point out what the quote leaves out.' },
  { term: 'Hotel names',       text: '"3-star or similar" can mean many hotels. We tell you what to ask for in writing.' },
  { term: 'Taxes and extras',  text: 'Whether taxes and fees are already in the total, or come on top later.' },
  { term: 'If plans change',   text: 'What a cancellation or a new date would cost you, in plain words.' },
]

export default function CheckMyQuotePage(theme) {
  usePageMeta(PAGES.checkQuote)
  const [params] = useSearchParams()
  const [hasQuote, setHasQuote] = useState(true)
  const hydrated = useHydrated() // the static HTML is the same for every link

  // Package pages link here with ?destination=Vietnam&package=vietnam
  const slug = hydrated ? params.get('package') || '' : ''
  const packageSlug = /^[a-z0-9-]{1,60}$/.test(slug) ? slug : ''
  const destination = hydrated ? (params.get('destination') || '').slice(0, 120) : ''

  return (
    <SiteFrame {...theme}>
      <PageHeader
        title="Check my travel quote"
        crumb="Check my quote"
        intro="Got a price for a flight, hotel or holiday package? Send it to us before you pay. We'll show you what's missing and try to get you a better deal."
      />

      <div className="wrap py-12 lg:py-20 grid gap-16 lg:grid-cols-2 lg:gap-16 items-start">
        <section aria-label="Enquiry form" className="form-frame">
          <EnquiryForm source={packageSlug ? 'PACKAGE' : 'CHECK_MY_QUOTE'} packageSlug={packageSlug} destination={destination}
            hasQuote={hasQuote} onHasQuoteChange={setHasQuote} />
        </section>
        <ExampleQuote />
      </div>

      <SplitSection title="What we look at" intro="If we can't beat your quote, we'll tell you honestly.">
        <FactRows rows={CHECKS} />
      </SplitSection>
    </SiteFrame>
  )
}
