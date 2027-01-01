/**
 * Keeps src/icons.css and src/icon-images.css in step with the icons the pages use.
 *
 *   node scripts/icons.mjs                  checks it. Part of `npm run build`: a missing icon stops the build.
 *   node scripts/icons.mjs <fontawesome>    writes it again, after adding an icon to a page. <fontawesome> is
 *                                           an unpacked copy of the npm package @fortawesome/fontawesome-free.
 *
 * The pages say <i className="fas fa-plane" />. Each icon is an SVG inside a stylesheet, so visitors
 * load the few icons on this site instead of three fonts with thousands. The pictures have their own
 * file, which main.jsx loads after the page is there: in the main stylesheet they held up the first
 * text. The sizes are in the main one, so nothing moves when the pictures arrive.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sizesFile = join(root, 'src/icons.css')
const imagesFile = join(root, 'src/icon-images.css')
const FOLDERS = { fas: 'solid', far: 'regular', fab: 'brands' }
const NOT_ICONS = ['fa-spin'] // an animation

/** Names in the older spelling, which Font Awesome 6 files under a new one. */
const RENAMED = {
  'fa-calendar-alt': 'calendar-days', 'fa-check-circle': 'circle-check', 'fa-exchange-alt': 'right-left',
  'fa-exclamation-circle': 'circle-exclamation', 'fa-exclamation-triangle': 'triangle-exclamation',
  'fa-external-link-alt': 'up-right-from-square', 'fa-info-circle': 'circle-info', 'fa-map-marked-alt': 'map-location-dot',
  'fa-map-marker-alt': 'location-dot', 'fa-map-signs': 'signs-post', 'fa-phone-alt': 'phone-flip', 'fa-search': 'magnifying-glass',
  'fa-share-alt': 'share-nodes', 'fa-shield-alt': 'shield-halved', 'fa-sign-out-alt': 'right-from-bracket',
  'fa-sliders-h': 'sliders', 'fa-subway': 'train-subway', 'fa-ticket-alt': 'ticket-simple', 'fa-times': 'xmark',
  'fa-university': 'building-columns',
}

const files = (await readdir(join(root, 'src'), { recursive: true })).filter((name) => /\.jsx?$/.test(name))
const code = (await Promise.all(files.map((name) => readFile(join(root, 'src', name), 'utf8')))).join('\n')
const used = [...new Set(code.match(/\bfa-[a-z0-9]+(?:-[a-z0-9]+)*/g))].filter((name) => !NOT_ICONS.includes(name)).sort()
/** The outlined version, only for the icons written as `far fa-…`. */
const outlined = new Set([...code.matchAll(/\bfar (fa-[a-z0-9-]+)/g)].map((m) => m[1]))

const source = process.argv[2]
if (source) {
  const rule = async (style, name) => {
    const file = join(source, 'svgs', FOLDERS[style], `${RENAMED[name] || name.slice(3)}.svg`)
    if (!existsSync(file)) return null
    const svg = await readFile(file, 'utf8')
    const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg)
    const path = /<path[^>]* d="([^"]+)"/.exec(svg)[1]
    const image = `%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}'%3E%3Cpath d='${path}'/%3E%3C/svg%3E`
    const selector = style === 'far' ? `.far.${name}` : `.${name}`
    return { selector, image: `url("data:image/svg+xml,${image}")`, width: +(width / height).toFixed(4) }
  }
  const rules = []
  for (const name of used) {
    const found = await rule('fas', name) ?? await rule('fab', name)
    if (!found) throw new Error(`Font Awesome has no ${name}. Add its new name to RENAMED in scripts/icons.mjs.`)
    rules.push(found)
    if (outlined.has(name)) rules.push(await rule('far', name))
  }
  const widths = Map.groupBy(rules, ({ width }) => width)
  const note = `/*
 * Made by scripts/icons.mjs. Do not edit: run the script again.
 * Icons: Font Awesome Free 6 by @fontawesome, https://fontawesome.com, CC BY 4.0
 */
`
  await writeFile(imagesFile, `${note}${rules.map(({ selector, image }) => `${selector} { --icon: ${image}; }`).join('\n')}\n`)
  await writeFile(sizesFile, `${note}@layer components {
  .fas, .far, .fab {
    display: inline-block;
    width: var(--icon-width, 1em);
    height: 1em;
    flex-shrink: 0;
    vertical-align: -0.125em;
    background-color: currentColor;
    /* Nothing at all until the picture is there, instead of a filled square. */
    -webkit-mask: var(--icon, linear-gradient(transparent, transparent)) center / contain no-repeat;
    mask: var(--icon, linear-gradient(transparent, transparent)) center / contain no-repeat;
  }
  .fa-spin { animation: spin 2s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  /* Windows high contrast replaces background colours, which would hide the icons. */
  @media (forced-colors: active) {
    .fas, .far, .fab { background-color: CanvasText; forced-color-adjust: none; }
  }

${[...widths].filter(([width]) => width !== 1).map(([width, same]) => `  ${same.map(({ selector }) => selector).join(', ')} { --icon-width: ${width}em; }`).join('\n')}
}
`)
  console.log(`Wrote ${rules.length} icons`)
}

const images = await readFile(imagesFile, 'utf8')
const missing = used.filter((name) => !images.includes(`.${name} {`))
if (missing.length) throw new Error(`src/icon-images.css has no ${missing.join(', ')}. See scripts/icons.mjs.`)
console.log(`All ${used.length} icons are in src/icon-images.css`)
