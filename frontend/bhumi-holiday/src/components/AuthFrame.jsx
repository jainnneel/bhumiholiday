import SiteFrame from './SiteFrame'

/** The pages around an account: what it is on the left, one short form on the right. */
export default function AuthFrame({ title, intro, children, ...theme }) {
  return (
    <SiteFrame {...theme}>
      <div className="wrap py-10 lg:py-20 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20 items-start">
        <div>
          <h1 className="head-page">{title}</h1>
          {intro && <p className="text-lg text-ink-2 mt-4 max-w-md">{intro}</p>}
        </div>
        <div className="panel">{children}</div>
      </div>
    </SiteFrame>
  )
}
