/** The outline of one flight while fares are on their way. Same shape as FlightCard. */
export default function SkeletonCard() {
  return (
    <div aria-hidden="true" className="flight-card grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3
      lg:grid-cols-[12rem_minmax(0,1fr)_9rem_8.5rem] lg:gap-x-10 lg:items-center">
      <div className="col-span-2 lg:col-span-1 space-y-2"><div className="skeleton h-4 w-24" /><div className="skeleton h-3 w-16 max-lg:hidden" /></div>
      <div className="space-y-2"><div className="skeleton h-7 w-40" /><div className="skeleton h-3 w-28" /></div>
      <div className="space-y-2 justify-items-end grid"><div className="skeleton h-7 w-20" /><div className="skeleton h-3 w-16" /></div>
      <div className="skeleton h-11 col-span-2 lg:col-span-1" />
    </div>
  )
}
