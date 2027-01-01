import Navbar from './Navbar'
import Footer from './Footer'

/**
 * Layout shared by the privacy policy and the terms.
 *
 * @param {string} title
 * @param {string} updated   date shown under the title; change it with the text
 * @param {React.ReactNode} intro
 * @param {{title: string, body: React.ReactNode}[]} sections
 */
export default function LegalPage({ title, updated, intro, sections, darkMode, setDarkMode }) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />
      <main id="content" className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-16">
        <h1 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white mb-2">{title}</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Last updated: {updated}</p>
        <div className="text-gray-600 dark:text-gray-300 leading-relaxed
                        [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_p+p]:mt-3 [&_p+ul]:mt-3 [&_ul+p]:mt-3
                        [&_a]:text-brand-600 dark:[&_a]:text-brand-400 [&_a]:underline">
          <div>{intro}</div>
          {sections.map((section) => (
            <section key={section.title} className="mt-8">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}
