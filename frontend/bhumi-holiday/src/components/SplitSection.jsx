/** A heading on the left and its content on the right; below each other on phones and tablets. */
export default function SplitSection({ title, intro, children, className = 'pb-16 lg:pb-28', ...rest }) {
  return (
    <section className={`wrap ${className}`} {...rest}>
      <div className="border-t border-ink pt-8 lg:pt-12 grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
        <div>
          <h2 className="head-2">{title}</h2>
          {intro && <p className="text-ink-2 mt-4">{intro}</p>}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  )
}
