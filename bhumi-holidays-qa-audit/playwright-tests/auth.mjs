// Role access through the visible windows opened by session-host.mjs (the account owner signs in there). No session data is stored or copied.
import { chromium } from 'playwright'; import { BASE } from './lib.mjs';
export const PORT = { traveller: 9331, agent: 9332, admin: 9333 };
// One tab per script, brought to the front so the browser does not throttle it. allow(request) decides which non-GET API calls reach the live site.
export async function role(name, { allow = () => false, viewport } = {}) {
  const b = await chromium.connectOverCDP(`http://127.0.0.1:${PORT[name]}`); const c = b.contexts()[0]; const p = await c.newPage(); p.setDefaultTimeout(6000); await p.bringToFront(); if (viewport) await p.setViewportSize(viewport); p.log = []; p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message.slice(0, 200))); await p.route(/wa\.me|whatsapp\.com/, r => r.abort());
  await p.route(/api\./, r => { const q = r.request(); if (['GET', 'OPTIONS'].includes(q.method())) return r.continue(); const ok = allow(q); p.log.push([ok ? 'OK' : 'BLOCKED', q.method(), q.url().split('.in')[1], (q.postData() || '').slice(0, 900)]); return ok ? r.continue() : r.abort(); });
  p.on('response', async r => { if (/api\./.test(r.url()) && !['GET', 'OPTIONS'].includes(r.request().method())) p.log.push(['RESP', r.status(), (await r.text().catch(() => '')).slice(0, 500)]); });
  const go = async path => { if (!path.startsWith('/')) throw new Error('path must start with /: ' + path); await p.goto(BASE + path, { timeout: 20000 }); await p.waitForTimeout(1200); return p; };
  const end = async () => { await p.close().catch(() => {}); process.exit(0); };
  return { c, p, go, end };
}
export const text = async p => (await p.locator('body').innerText()).replace(/\n+/g, ' / ');
export const mask = s => s.replace(/[\w.+-]+@[\w.-]+/g, '<email>');
export const live = p => p.evaluate(() => [...document.querySelectorAll('[id$=error],[role=alert],[role=status]')].map(x => (x.id || x.getAttribute('role')) + ': ' + x.innerText.trim()).filter(x => !/: $/.test(x)));
