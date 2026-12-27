/**
 * Second half of `npm run build`: writes one HTML file per public page, so search
 * engines and link previews see each page's own title and text without running
 * JavaScript. Runs after `vite build` and `vite build --ssr`.
 *
 *   dist/<path>/index.html   every page in PUBLIC_PAGES
 *   dist/404.html            Vercel serves it, with status 404, for unknown URLs
 *   dist/app.html            empty page for login, dashboard, coupon-success, /admin and /agent
 *                            (see "rewrites" in vercel.json)
 *
 * Any problem throws, which fails the build and keeps the live site as it was.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

process.env.NODE_ENV = 'production'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const server = await import(pathToFileURL(join(root, 'node_modules/.cache/prerender/entry-server.js')))
const { PAGES, PUBLIC_PAGES, PACKAGES, missingFields, renderHead, renderBody } = server

for (const trip of PACKAGES) {
  const missing = missingFields(trip)
  if (missing.length) throw new Error(`The ${trip.name} package is published but these are empty in packages.js: ${missing.join(', ')}`)
}

const HEAD_SLOT = /<!--page-head-->[\s\S]*<!--\/page-head-->/
const BODY_SLOT = '<div id="root"></div>'

const template = await readFile(join(dist, 'index.html'), 'utf8')
if (!HEAD_SLOT.test(template) || !template.includes(BODY_SLOT)) {
  throw new Error('index.html no longer has the <!--page-head--> block or the empty #root that prerender.mjs fills in')
}

// Replacement functions, not strings: page text may contain "$&", which replace() would expand.
const buildPage = (head, body) => template
  .replace(HEAD_SLOT, () => head)
  .replace(BODY_SLOT, () => `<div id="root">${body}</div>`)

async function write(file, html) {
  const target = join(dist, file)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, html)
}

const pageFile = (path) => (path === '/' ? 'index.html' : `${path.slice(1)}/index.html`)

function renderPage(page) {
  const body = renderBody(page.path)
  if (!/<h1[\s>]/.test(body)) throw new Error(`${page.path} rendered without an <h1>: the page is broken or empty`)
  return buildPage(renderHead(page), body)
}

// The search page reads its form from the URL (?from=…&to=…). The static copy has the
// default route in it, so drop that copy before it is shown and let React start clean.
const CLEAR_IF_QUERY = '<script>if(/[?&](from|to|date)=/.test(location.search))document.getElementById("root").textContent=""</script>'

for (const page of PUBLIC_PAGES) {
  let html = renderPage(page)
  if (page === PAGES.search) html = html.replace('</body>', () => `${CLEAR_IF_QUERY}\n  </body>`)
  await write(pageFile(page.path), html)
}
await write('404.html', renderPage(PAGES.notFound))
await write('app.html', buildPage('<title>Bhumi Holidays</title>\n    <meta name="robots" content="noindex, follow" />', ''))

const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8')
const listed = [...sitemap.matchAll(/<loc>https:\/\/www\.bhumiholidays\.in(.*?)<\/loc>/g)].map((m) => m[1])
const expected = PUBLIC_PAGES.map((page) => page.path)
const missing = expected.filter((path) => !listed.includes(path))
const unknown = listed.filter((path) => !expected.includes(path))
if (missing.length || unknown.length) {
  throw new Error(`public/sitemap.xml is out of step with pageMeta.js. Missing: ${missing.join(', ') || 'none'}. Not a page: ${unknown.join(', ') || 'none'}`)
}

console.log(`Prerendered ${PUBLIC_PAGES.length} pages, 404.html and app.html`)
