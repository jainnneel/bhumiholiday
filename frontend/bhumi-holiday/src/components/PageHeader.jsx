import { Link } from 'react-router-dom'

/** Dark title band with a "Home / …" trail, used by every public page except the homepage and legal texts. */
export default function PageHeader({ title, crumb = title, intro, children }) {
  return (
    <header className="on-dark">
      <div className="wrap pt-8 pb-10 lg:pt-12 lg:pb-14">
        {crumb && (
          <nav aria-label="Breadcrumb" className="text-sm text-umber-on-2 mb-4">
            <Link to="/" className="tap underline underline-offset-2 hover:text-umber-on">Home</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span aria-current="page">{crumb}</span>
          </nav>
        )}
        <h1 className="head-page max-w-3xl">{title}</h1>
        {intro && <p className="text-lg text-umber-on-2 max-w-2xl mt-4">{intro}</p>}
        {children}
      </div>
    </header>
  )
}
