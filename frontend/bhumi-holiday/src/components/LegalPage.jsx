import SiteFrame from './SiteFrame'

/**
 * Layout shared by the privacy policy and the terms.
 *
 * @param {string} title
 * @param {string} updated   date shown under the title; change it with the text
 * @param {React.ReactNode} intro
 * @param {{title: string, body: React.ReactNode}[]} sections
 */
export default function LegalPage({ title, updated, intro, sections, ...theme }) {
  return (
    <SiteFrame {...theme}>
      <div className="wrap py-12 lg:py-20">
        <h1 className="head-page">{title}</h1>
        <p className="help mt-3">Last updated: {updated}</p>
        <div className="max-w-[68ch] mt-8 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_p+p]:mt-4 [&_p+ul]:mt-4 [&_ul+p]:mt-4
                        [&_a]:text-link [&_a]:underline [&_a]:underline-offset-2">
          <div className="text-lg">{intro}</div>
          {sections.map((section) => (
            <section key={section.title} className="mt-12">
              <h2 className="head-3 mb-3">{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>
      </div>
    </SiteFrame>
  )
}
