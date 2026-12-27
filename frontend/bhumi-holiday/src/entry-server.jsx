import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import AppRoot from './AppRoot'
import { BRAND } from './utils/constants'
import { PAGES, PUBLIC_PAGES, fullTitle, pageUrl } from './utils/pageMeta'
import { PACKAGES, missingFields } from './utils/packages'

/** Used only at build time, by scripts/prerender.mjs. */

const escapeHtml = (text) => String(text)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const meta = (attr, key, content) => `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`

export function renderHead(page) {
  const title = fullTitle(page)
  const url = pageUrl(page)
  return [
    `<title>${escapeHtml(title)}</title>`,
    meta('name', 'description', page.description),
    meta('name', 'robots', page.noindex ? 'noindex, follow' : 'index, follow'),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', BRAND.name),
    meta('property', 'og:title', title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:url', url),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', page.description),
    page.jsonLd && `<script type="application/ld+json" id="page-jsonld">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ')
}

export function renderBody(path) {
  return renderToString(
    <StaticRouter location={path}>
      <AppRoot prerendered />
    </StaticRouter>
  )
}

export { PAGES, PUBLIC_PAGES, PACKAGES, missingFields }
