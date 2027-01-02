import { Link } from 'react-router-dom'
import { useAuth } from '../store/AuthContext'
import CouponCard from '../components/CouponCard'
import SiteFrame from '../components/SiteFrame'
import usePageMeta from '../utils/usePageMeta'

/** An older address that customers may still have. Shows their coupon, if they were given one. */
export default function CouponSuccess(theme) {
  usePageMeta({
    title: 'Your coupon',
    path: '/coupon-success',
    description: 'Your personal Bhumi Holidays coupon is ready to use.',
    noindex: true,
  })
  const { coupon, user } = useAuth()

  return (
    <SiteFrame {...theme}>
      <div className="wrap py-16 lg:py-24">
        <h1 className="head-page">Welcome, {user?.firstName || 'Traveller'}</h1>
        <p className="text-lg text-ink-2 max-w-xl mt-4 mb-8">
          {coupon ? 'Your coupon is ready to use.' : 'Your account is ready. There is no coupon on it at the moment.'}
        </p>
        {coupon && <div className="max-w-xl mb-8"><CouponCard /></div>}
        <div className="flex flex-wrap gap-3">
          <Link to="/search" className="btn btn-primary">Search flights</Link>
          <Link to="/dashboard" className="btn btn-secondary">Go to my trips</Link>
        </div>
      </div>
    </SiteFrame>
  )
}
