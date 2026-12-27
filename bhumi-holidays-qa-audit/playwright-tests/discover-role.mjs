// Read-only discovery of a signed-in role: follows same-site links only (never clicks action buttons). Raw output goes to a private dir (argv[3]).
import { chromium } from 'playwright'; import fs from 'fs'; import { BASE } from './lib.mjs';
const role = process.argv[2], priv = process.argv[3], port = { traveller: 9331, agent: 9332, admin: 9333 }[role]; fs.mkdirSync(priv, { recursive: true });
const b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`), c = b.contexts()[0]; const first = c.pages()[0]; const start = new URL(first.url());
console.log('##', role, 'landed on', start.pathname + start.search);
const known = /^\/(flights\/|about|privacy|terms|how-payment|group-booking|check-my-quote|contact|signup|login|$)/; const q = [start.pathname + start.search], seen = new Set(q), out = [];
const p = await c.newPage(); p.setDefaultTimeout(4000); const t0 = Date.now();
while (q.length && Date.now() - t0 < 38000) { const path = q.shift(); const errs = [], bad = []; const h1 = m => m.type() === 'error' && errs.push(m.text().slice(0, 160)), h2 = r => r.status() >= 400 && bad.push(r.status() + ' ' + r.url().split('?')[0]); p.on('console', h1); p.on('response', h2);
  await p.goto(BASE + path, { timeout: 15000 }).catch(e => errs.push(e.message.slice(0, 100))); await p.waitForTimeout(1500);
  const d = await p.evaluate(() => ({ title: document.title, heads: [...document.querySelectorAll('h1,h2,h3')].map(h => h.tagName + ':' + h.innerText.trim().slice(0, 60)), nav: [...document.querySelectorAll('header a,header button,nav a,nav button,aside a,aside button')].map(e => (e.innerText || e.getAttribute('aria-label') || '?').trim().replace(/\s+/g, ' ').slice(0, 40) + '>' + (e.getAttribute('href') || 'btn')), btns: [...new Set([...document.querySelectorAll('main button, body button')].map(e => (e.innerText || e.getAttribute('aria-label') || '?').trim().replace(/\s+/g, ' ').slice(0, 40)))], fields: [...document.querySelectorAll('input,select,textarea')].map(f => [f.tagName, f.type, f.name || f.id, f.placeholder || '', f.labels?.[0]?.innerText?.slice(0, 40) || ''].join('|')), links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')), text: document.body.innerText }));
  p.off('console', h1); p.off('response', h2); out.push({ path, url: p.url().replace(BASE, ''), errs, bad, ...d }); await p.screenshot({ path: `${priv}/${role}-${out.length}.png`, fullPage: true }).catch(() => {});
  for (const l of d.links) { try { const u = new URL(l, BASE); const k = u.pathname + u.search; if (u.origin === BASE && !seen.has(k) && !known.test(u.pathname)) { seen.add(k); q.push(k); } } catch {} } }
fs.writeFileSync(`${priv}/${role}.json`, JSON.stringify(out, null, 1)); await p.close();
for (const o of out) console.log(JSON.stringify({ path: o.path, url: o.url, title: o.title, heads: o.heads, nav: [...new Set(o.nav)], btns: o.btns.slice(0, 40), fields: o.fields.slice(0, 40), errs: o.errs, bad: o.bad }));
console.log('unvisited', q); process.exit(0);
