import { Link } from 'react-router-dom'
import OpenNow from '../components/OpenNow'
import SiteFrame from '../components/SiteFrame'
import { BRAND } from '../utils/constants'
import usePageMeta from '../utils/usePageMeta'
import { PAGES } from '../utils/pageMeta'

/**
 * Shown for unknown URLs. These used to redirect silently to the homepage,
 * which hid broken links and let search engines index junk URLs as the
 * homepage. The build also writes this page to dist/404.html, which Vercel
 * serves with a real 404 status.
 */
export default function NotFound(theme) {
  usePageMeta(PAGES.notFound)

  return (
    <SiteFrame {...theme}>
      <div className="wrap py-16 lg:py-28">
        <h1 className="head-page">Page not found</h1>
        <p className="text-lg text-ink-2 max-w-xl mt-4">
          The page you&apos;re looking for doesn&apos;t exist or has moved (error 404).
        </p>
        <div className="flex flex-wrap gap-3 mt-8">
          <Link to="/" className="btn btn-primary">Go to homepage</Link>
          <Link to="/search" className="btn btn-secondary">Search flights</Link>
          <Link to="/check-my-quote" className="btn btn-secondary">Check my quote</Link>
        </div>
        <p className="mt-8">
          Or ask a person: <a href={BRAND.phoneTel} className="link tap">{BRAND.phoneIntl}</a>
          <OpenNow className="block text-ink-2" />
        </p>
      </div>
    </SiteFrame>
  )
}
