import { Link } from 'react-router-dom'
import { useAuth } from '../store/AuthContext'
import CouponCard from '../components/CouponCard'
import MyTrips from '../components/MyTrips'
import OpenNow from '../components/OpenNow'
import SiteFrame from '../components/SiteFrame'
import { BRAND, waLink } from '../utils/constants'
import usePageMeta from '../utils/usePageMeta'

export default function Dashboard(theme) {
  usePageMeta({
    title: 'My trips',
    path: '/dashboard',
    description: 'Your Bhumi Holidays trips and tickets.',
    noindex: true,
  })
  const { user, coupon } = useAuth()
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ')

  return (
    <SiteFrame {...theme}>
      <div className="wrap py-8 lg:py-12">
        <h1 className="head-app mb-5">My trips</h1>
        <div className="grid gap-14 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-16 items-start">
          <MyTrips />

          <div className="space-y-10">
            <section>
              <h2 className="head-3 mb-3">Need something?</h2>
              <ul className="rows">
                <li className="py-2.5"><a href={BRAND.phoneTel} className="link tap">{BRAND.phoneIntl}</a><OpenNow className="block text-sm text-ink-2" /></li>
                <li className="py-2.5"><a href={waLink()} target="_blank" rel="noreferrer" className="link tap">WhatsApp us</a></li>
                <li className="py-2.5"><Link to="/search" className="link tap">Search flights</Link></li>
                <li className="py-2.5"><Link to="/check-my-quote" className="link tap">Check my quote</Link></li>
              </ul>
            </section>

            {/* Only for customers who already had one. New accounts get none. */}
            {coupon && <section><h2 className="head-3 mb-3">Your coupon</h2><CouponCard /></section>}

            <section>
              <h2 className="head-3 mb-3">Your details</h2>
              <dl className="rows">
                {[['Name', fullName], ['Email', user?.email], ['Phone', user?.phone], ['Company', user?.company]].filter(([, value]) => value).map(([label, value]) => (
                  <div key={label} className="py-3"><dt className="text-sm text-ink-2">{label}</dt><dd className="break-words">{value}</dd></div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      </div>
    </SiteFrame>
  )
}
