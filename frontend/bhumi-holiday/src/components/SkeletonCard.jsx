/** The outline of one flight while fares are on their way. Same shape as FlightCard. */
export default function SkeletonCard() {
  return (
    <div aria-hidden="true" className="flight-card grid grid-cols-2 lg:grid-cols-[11rem_minmax(0,1fr)_9rem_8rem] gap-5 lg:gap-8 items-center py-6">
      <div className="space-y-2"><div className="skeleton h-4 w-24" /><div className="skeleton h-3 w-16" /></div>
      <div className="space-y-2 justify-self-end lg:justify-self-start"><div className="skeleton h-7 w-40" /><div className="skeleton h-3 w-28" /></div>
      <div className="space-y-2"><div className="skeleton h-7 w-24" /><div className="skeleton h-3 w-16" /></div>
      <div className="skeleton h-11 w-full" />
    </div>
  )
}
