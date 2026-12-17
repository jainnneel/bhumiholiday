import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import usePageMeta from '../utils/usePageMeta'

/**
 * Shown for unknown URLs. These used to redirect silently to the homepage,
 * which hid broken links and let search engines index junk URLs as the
 * homepage. Vercel's SPA rewrite still answers 200, so the page also sets
 * robots "noindex".
 */
export default function NotFound({ darkMode, setDarkMode }) {
  usePageMeta({
    title: 'Page Not Found',
    path: '/404',
    description: 'This page does not exist on Bhumi Holiday.',
    noindex: true,
  })

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />
      <main className="flex-1 flex items-center justify-center px-6 pt-24 pb-16 text-center">
        <div className="max-w-md">
          <div className="w-20 h-20 bg-brand-50 dark:bg-brand-900/30 rounded-3xl flex items-center justify-center mx-auto mb-5">
            <i className="fas fa-map-signs text-brand-500 text-3xl" />
          </div>
          <p className="text-sm font-bold text-brand-600 dark:text-brand-400 mb-2">404</p>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mb-3">Page not found</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-8">
            The page you're looking for doesn't exist or has moved.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/" className="btn-primary px-6 py-2.5 text-sm">Go to homepage</Link>
            <Link to="/search" className="btn-secondary px-6 py-2.5 text-sm">
              <i className="fas fa-search mr-1.5" />Search flights
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
