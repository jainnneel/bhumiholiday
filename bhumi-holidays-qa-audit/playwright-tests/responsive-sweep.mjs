// Responsive sweep: every public page at all 14 viewports. Detects horizontal overflow, clipped text and small touch targets.
import { chromium } from 'playwright'; import fs from 'fs';
import { BASE, SHOTS, PUBLIC, VIEWPORTS, slug, pool } from './lib.mjs';
fs.mkdirSync(SHOTS + '/responsive', { recursive: true });
const b = await chromium.launch(); const out = [];
const SHOT = new Set(['1440x900', '768x1024', '390x844', '320x568']);
await pool(PUBLIC, 5, async path => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const pg = await ctx.newPage();
  try {
    await pg.goto(BASE + path, { waitUntil: 'load', timeout: 25000 }); await pg.waitForTimeout(900);
    for (const [w, h] of VIEWPORTS) {
      await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(180);
      const m = await pg.evaluate(() => {
        const W = document.documentElement.clientWidth, vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0'; };
        const d = e => e.tagName.toLowerCase() + '.' + String(e.className?.baseVal ?? e.className).slice(0, 40) + ' "' + (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30) + '"';
        const all = [...document.querySelectorAll('body *')].filter(vis);
        return { sw: document.documentElement.scrollWidth, cw: W,
          off: all.filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 && r.left < W && getComputedStyle(e).position !== 'fixed'; }).slice(0, 5).map(d),
          clip: all.filter(e => e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && ['hidden', 'clip'].includes(getComputedStyle(e).overflowX) && e.clientWidth > 5).slice(0, 5).map(d),
          small: W < 800 ? [...new Set(all.filter(e => e.matches('button,a[href],input,select,[role=button]')).filter(e => { const r = e.getBoundingClientRect(); return (r.width < 24 || r.height < 24) && getComputedStyle(e).display !== 'inline'; }).map(e => { const r = e.getBoundingClientRect(); return d(e) + ` ${Math.round(r.width)}x${Math.round(r.height)}`; }))].slice(0, 8) : [] };
      });
      out.push({ path, vp: `${w}x${h}`, ...m });
      if (SHOT.has(`${w}x${h}`)) await pg.screenshot({ path: `${SHOTS}/responsive/${slug(path)}-${w}.png`, fullPage: true });
    }
  } catch (e) { out.push({ path, error: e.message.split('\n')[0] }); }
  await ctx.close();
});
fs.writeFileSync('../sanitized-logs/responsive-public.json', JSON.stringify(out, null, 1));
console.log('combos', out.length, 'errors', out.filter(o => o.error).map(o => o.path + o.error));
console.log('H-OVERFLOW', out.filter(o => o.sw > o.cw).map(o => `${o.path} ${o.vp} ${o.sw}>${o.cw} ${o.off}`).join('\n') || 'none');
const agg = k => { const m = {}; for (const o of out) for (const x of o[k] || []) (m[x] ??= new Set()).add(o.path + '@' + o.vp); return Object.entries(m).map(([a, s]) => `${s.size}x ${a} e.g. ${[...s][0]}`).join('\n'); };
console.log('CLIPPED\n' + agg('clip')); console.log('SMALL\n' + agg('small'));
await b.close(); process.exit(0);
