// axe-core (WCAG 2.2 AA tags) and lab timings (LCP, CLS, transfer size) for every public page, light mode, desktop.
import { chromium } from 'playwright'; import axe from '@axe-core/playwright'; import fs from 'fs'; import { BASE, PUBLIC, pool } from './lib.mjs';
const Axe = axe.default || axe; const b = await chromium.launch(); const out = [];
await pool(PUBLIC, 4, async path => { const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); const p = await c.newPage();
  await p.addInitScript(() => { window.__v = { lcp: 0, cls: 0 }; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__v.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
  try { await p.goto(BASE + path, { timeout: 20000 }); await p.waitForTimeout(1000);
    const v = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0], rs = performance.getEntriesByType('resource'); return { ...window.__v, ttfb: n.responseStart, load: n.loadEventEnd, reqs: rs.length, kb: Math.round(rs.reduce((a, r) => a + r.transferSize, n.transferSize) / 1024), big: rs.filter(r => r.transferSize > 100000).map(r => r.name.split('/').pop().slice(0, 40) + ' ' + Math.round(r.transferSize / 1024) + 'KB') }; });
    const r = await new Axe({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    out.push({ path, v, viol: r.violations.map(x => ({ id: x.id, impact: x.impact, tags: x.tags.filter(t => /wcag|best/.test(t)), n: x.nodes.length, ex: x.nodes.slice(0, 4).map(n => n.target.join(' ').slice(0, 90) + ' :: ' + (n.any[0]?.message || n.all[0]?.message || '').slice(0, 170)) })) }); } catch (e) { out.push({ path, error: e.message.slice(0, 120) }); } await c.close(); });
fs.writeFileSync('../sanitized-logs/a11y-perf-public.json', JSON.stringify(out, null, 1));
for (const o of out) console.log(o.path, o.error || `LCP ${Math.round(o.v.lcp)} CLS ${o.v.cls.toFixed(3)} TTFB ${Math.round(o.v.ttfb)} load ${Math.round(o.v.load)} req ${o.v.reqs} ${o.v.kb}KB ${o.v.big} | ${o.viol.map(x => x.id + ':' + x.n).join(', ')}`);
const seen = {}; for (const o of out) for (const x of o.viol || []) (seen[x.id] ??= { impact: x.impact, tags: x.tags, pages: 0, ex: x.ex }).pages++; console.log(JSON.stringify(seen, null, 1));
await b.close(); process.exit(0);
