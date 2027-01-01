import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../store/AuthContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import CouponCard from '../components/CouponCard'
import MyTrips from '../components/MyTrips'
import { BRAND, waLink } from '../utils/constants'
import usePageMeta from '../utils/usePageMeta'

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.4 },
})

export default function Dashboard({ darkMode, setDarkMode }) {
  usePageMeta({
    title: 'My trips',
    path: '/dashboard',
    description: 'Your Bhumi Holidays trips and tickets.',
    noindex: true,
  })
  const { user, coupon, couponApplied, activeCode } = useAuth()
  const navigate = useNavigate()

  const firstName = user?.firstName || user?.email?.split('@')[0] || 'Traveller'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

      {/* Hero */}
      <main id="content" className="flex-1 flex flex-col">
      <div className="bg-hero pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div {...fadeUp(0)}>
            <p className="text-white/90 text-sm font-medium uppercase tracking-widest mb-1">My account</p>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-2">
              Hi, {firstName} 👋
            </h1>
            <p className="text-white/90 text-lg">
              {coupon ? 'Your trips, tickets and coupon.' : 'Your trips and tickets.'}
            </p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left: trips, coupon, search */}
          <motion.div {...fadeUp(0.2)} className="lg:col-span-2 space-y-6">

            <MyTrips />

            {/* Only for customers who already had one. New accounts get none. */}
            {coupon && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Your coupon</h2>
                  {couponApplied && (
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1 rounded-full">
                      <i className="fas fa-check-circle" />Applied
                    </span>
                  )}
                </div>
                <CouponCard />
              </div>
            )}

            {/* Quick search */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Ready to fly?</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                {activeCode ? 'Search domestic flights with your coupon applied.' : 'Search live fares for flights within India.'}
              </p>
              <button
                onClick={() => navigate('/search')}
                className="btn-primary w-full py-3.5 text-base"
              >
                <i className="fas fa-search mr-2" />Search flights
              </button>
            </div>

          </motion.div>

          {/* Right: Profile + info */}
          <motion.div {...fadeUp(0.3)} className="space-y-4">
            {/* Profile card */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-2xl bg-brand-600 flex items-center justify-center text-white text-2xl font-bold shadow-glow flex-shrink-0">
                  {firstName[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="font-bold text-gray-900 dark:text-white break-words">
                    {user?.firstName} {user?.lastName}
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-300 break-words">{user?.email}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                {user?.phone && (
                  <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                    <i className="fas fa-phone w-4 text-brand-400" />
                    {user.phone}
                  </div>
                )}
                {user?.company && (
                  <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                    <i className="fas fa-building w-4 text-brand-400" />
                    {user.company}
                  </div>
                )}
              </div>
            </div>

            {/* Info card */}
            <div className="bg-gradient-to-br from-brand-700 to-sky-700 rounded-2xl p-5 text-white">
              <i className="fas fa-info-circle text-white/70 mb-3 block" />
              <h2 className="font-bold mb-2">Note</h2>
              <p className="text-white/90 text-xs leading-relaxed">
                Separate PNRs per person will be issued at the quoted fare. Contact us for a single PNR or an international fare.
              </p>
              <div className="mt-4 pt-4 border-t border-white/20 space-y-2">
                <a href={BRAND.phoneTel} className="flex items-center gap-2 text-white/90 text-xs hover:text-white">
                  <i className="fas fa-phone w-3" />{BRAND.phoneIntl}
                </a>
                <a href={waLink()} target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 text-white/90 text-xs hover:text-white">
                  <i className="fab fa-whatsapp w-3" />WhatsApp us
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      </main>
      <Footer />
    </div>
  )
}
