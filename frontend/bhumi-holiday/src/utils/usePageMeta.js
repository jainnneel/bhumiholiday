import { useEffect } from 'react'

const SITE_URL = 'https://www.bhumiholidays.in'
const SITE_NAME = 'Bhumi Holiday'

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

/**
 * Per-route <title>, description, canonical and Open Graph tags. The SPA used
 * to serve the same title and a one-word description on every URL.
 *
 * @param {object}  meta
 * @param {string}  meta.title        page title without the site name; omit for the homepage
 * @param {string}  meta.description  one or two sentences shown in search results
 * @param {string}  meta.path         canonical path, e.g. "/contact"
 * @param {boolean} [meta.noindex]    true for pages search engines should skip (login, 404)
 */
export default function usePageMeta({ title, description, path, noindex = false }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} – Trust to Satisfaction`
    const url = `${SITE_URL}${path || '/'}`

    document.title = fullTitle
    if (description) {
      setMeta('name', 'description', description)
      setMeta('property', 'og:description', description)
      setMeta('name', 'twitter:description', description)
    }
    setMeta('property', 'og:title', fullTitle)
    setMeta('name', 'twitter:title', fullTitle)
    setMeta('property', 'og:url', url)
    setCanonical(url)
    setMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow')
  }, [title, description, path, noindex])
}
