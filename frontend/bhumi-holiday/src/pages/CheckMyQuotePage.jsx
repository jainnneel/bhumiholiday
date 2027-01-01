import { useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import EnquiryForm from '../components/EnquiryForm'
import usePageMeta from '../utils/usePageMeta'
import useHydrated from '../utils/useHydrated'
import { PAGES } from '../utils/pageMeta'

const cardCls = 'bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm'
const h2Cls   = 'text-xl font-black text-gray-900 dark:text-white mb-4'

const CHECKS = [
  { icon: 'fa-list-check',   title: 'What is included',    text: 'Meals, transfers, sightseeing, visa and baggage. We point out what the quote leaves out.' },
  { icon: 'fa-hotel',        title: 'Hotel names',         text: '"3-star or similar" can mean many hotels. We tell you what to ask for in writing.' },
  { icon: 'fa-receipt',      title: 'Taxes and extras',    text: 'Whether taxes and fees are already in the total, or come on top later.' },
  { icon: 'fa-calendar-xmark', title: 'If plans change',   text: 'What a cancellation or a new date would cost you, in plain words.' },
]

export default function CheckMyQuotePage({ darkMode, setDarkMode }) {
  usePageMeta(PAGES.checkQuote)
  const [params] = useSearchParams()
  const hydrated = useHydrated() // the static HTML is the same for every link

  // Package pages link here with ?destination=Vietnam&package=vietnam
  const slug = hydrated ? params.get('package') || '' : ''
  const packageSlug = /^[a-z0-9-]{1,60}$/.test(slug) ? slug : ''
  const destination = hydrated ? (params.get('destination') || '').slice(0, 120) : ''

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      <PageHeader
        title="Check my travel quote"
        intro="Got a price for a flight, hotel or holiday package? Send it to us before you pay. We'll show you what's missing and try to get you a better deal."
      />

      <main id="content" className="max-w-5xl mx-auto px-4 sm:px-6 w-full flex-1 -mt-8 pb-16 grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        <section aria-label="Enquiry form" className={`${cardCls} shadow-xl p-5 sm:p-8 lg:col-span-3`}>
          <EnquiryForm source={packageSlug ? 'PACKAGE' : 'CHECK_MY_QUOTE'} packageSlug={packageSlug} destination={destination} withQuote />
        </section>

        <section className="lg:col-span-2 lg:pt-12">
          <h2 className={h2Cls}>What we look at</h2>
          <ul className="space-y-5">
            {CHECKS.map(({ icon, title, text }) => (
              <li key={title} className="flex gap-3.5">
                <i className={`fas ${icon} text-brand-600 dark:text-brand-400 w-5 text-center mt-1`} />
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">{title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mt-0.5">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mt-6">
            If we can&apos;t beat your quote, we&apos;ll tell you honestly.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  )
}
