import Footer from './Footer'
import Navbar from './Navbar'

/** Header, page and footer of every page outside the work areas. */
export default function SiteFrame({ darkMode, setDarkMode, children, className = '' }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main id="content" className={`flex-1 pt-16 lg:pt-20 ${className}`}>{children}</main>
      <Footer darkMode={darkMode} setDarkMode={setDarkMode} />
    </div>
  )
}
