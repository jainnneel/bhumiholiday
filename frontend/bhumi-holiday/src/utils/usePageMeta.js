import { useEffect } from 'react'
import { fullTitle, pageUrl } from './pageMeta'

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function setJsonLd(data) {
  let el = document.getElementById('page-jsonld')
  if (!data) { el?.remove(); return }
  if (!el) {
    el = document.createElement('script')
    el.id = 'page-jsonld'
    el.type = 'application/ld+json'
    document.head.appendChild(el)
  }
  el.textContent = JSON.stringify(data)
}

/**
 * Keeps <title>, description, canonical, Open Graph and structured data in step
 * with the page on screen. A page opened directly already has them in its static
 * HTML; this covers moving between pages without a reload.
 *
 * Public pages pass their entry from pageMeta.js.
 *
 * @param {object}  meta
 * @param {string}  meta.title        page title without the site name
 * @param {string}  meta.description  one or two sentences shown in search results
 * @param {string}  meta.path         canonical path, e.g. "/contact"
 * @param {object}  [meta.jsonLd]     schema.org data for the page
 * @param {boolean} [meta.noindex]    true for pages search engines should skip (login, 404)
 */
export default function usePageMeta({ title, description, path, jsonLd, noindex = false }) {
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    const pageTitle = fullTitle({ title })
    const url = pageUrl({ path })

    document.title = pageTitle
    setMeta('name', 'description', description)
    setMeta('property', 'og:title', pageTitle)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', url)
    setMeta('name', 'twitter:title', pageTitle)
    setMeta('name', 'twitter:description', description)
    setCanonical(url)
    setJsonLd(jsonLdText ? JSON.parse(jsonLdText) : null)
    setMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow')
  }, [title, description, path, jsonLdText, noindex])
}
