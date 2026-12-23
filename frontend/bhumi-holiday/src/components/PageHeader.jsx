import { Link } from 'react-router-dom'

/** Blue title band with a "Home / …" trail, used by the route pages and the About page. */
export default function PageHeader({ title, crumb = title, intro }) {
  return (
    <header className="bg-hero pt-20 pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 text-center">
        <nav aria-label="Breadcrumb" className="text-xs text-white/70 mb-3">
          <Link to="/" className="hover:text-white underline-offset-2 hover:underline">Home</Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <span aria-current="page">{crumb}</span>
        </nav>
        <h1 className="text-3xl sm:text-4xl font-black text-white mb-3">{title}</h1>
        <p className="text-white/80 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">{intro}</p>
      </div>
    </header>
  )
}
