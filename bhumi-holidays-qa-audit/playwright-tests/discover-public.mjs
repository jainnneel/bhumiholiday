// Public discovery: crawls internal links from the sitemap + rendered pages, records metadata, text, links, console and network failures.
import { chromium } from 'playwright';
import fs from 'fs';
const BASE = 'https://www.bhumiholidays.in';
const OUT = '../sanitized-logs/discovery-public.json';
const sm = await (await fetch(BASE + '/sitemap.xml')).text();
const queue = [...new Set([...sm.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname).concat(['/login', '/dashboard', '/coupon-success', '/this-page-does-not-exist']))];
const seen = new Set(queue), results = [];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
async function visit(path) {
  const pg = await ctx.newPage(); const errs = [], bad = [];
  pg.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
  pg.on('pageerror', e => errs.push('PAGEERROR ' + e.message.slice(0, 300)));
  pg.on('response', r => r.status() >= 400 && bad.push(r.status() + ' ' + r.url().split('?')[0]));
  pg.on('requestfailed', r => bad.push('FAILED ' + r.url().split('?')[0] + ' ' + r.failure()?.errorText));
  const r = { path };
  try {
    const t = Date.now(); const res = await pg.goto(BASE + path, { waitUntil: 'load', timeout: 25000 });
    r.loadMs = Date.now() - t; await pg.waitForTimeout(1800);
    r.status = res.status(); r.finalUrl = pg.url().replace(BASE, '');
    Object.assign(r, await pg.evaluate(() => ({
      title: document.title, desc: document.querySelector('meta[name=description]')?.content,
      canonical: document.querySelector('link[rel=canonical]')?.href,
      headings: [...document.querySelectorAll('h1,h2,h3,h4')].map(h => h.tagName + ': ' + h.innerText.trim().slice(0, 120)),
      links: [...document.querySelectorAll('a[href]')].map(a => ({ t: (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 60), h: a.getAttribute('href'), tgt: a.target })),
      buttons: [...document.querySelectorAll('button,[role=button]')].map(x => (x.innerText || x.getAttribute('aria-label') || '(no name)').trim().slice(0, 60)),
      fields: [...document.querySelectorAll('input,select,textarea')].map(f => ({ tag: f.tagName, type: f.type, name: f.name, id: f.id, ph: f.placeholder, req: f.required, max: f.maxLength, label: f.labels?.[0]?.innerText?.slice(0, 60) })),
      imgs: [...document.images].map(i => ({ src: i.currentSrc.slice(0, 120), alt: i.getAttribute('alt'), nw: i.naturalWidth, w: Math.round(i.getBoundingClientRect().width) })),
      text: document.body.innerText })));
  } catch (e) { r.error = e.message.split('\n')[0]; }
  r.console = errs; r.bad = bad; await pg.close(); return r;
}
while (queue.length) {
  const batch = queue.splice(0, 5);
  for (const r of await Promise.all(batch.map(visit))) {
    results.push(r);
    for (const l of r.links || []) { try { const u = new URL(l.h, BASE + r.path); if (u.origin === BASE && !seen.has(u.pathname) && seen.size < 90) { seen.add(u.pathname); queue.push(u.pathname); } } catch {} }
  }
}
fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
for (const r of results) console.log([r.status, r.path, r.finalUrl !== r.path ? '-> ' + r.finalUrl : '', r.loadMs + 'ms', '|', r.title, '| fields', r.fields?.length, 'btn', r.buttons?.length, 'err', r.console.length, 'bad', r.bad.length, r.error || ''].join(' '));
await b.close(); process.exit(0);
