// Header/footer/menu inspection: which footer items are links, brand truncation, header at 1024, mobile menu, dark mode, FAQ, copy buttons.
import { chromium } from 'playwright'; import fs from 'fs';
import { BASE, SHOTS, pool } from './lib.mjs';
fs.mkdirSync(SHOTS + '/guest', { recursive: true });
const b = await chromium.launch();
const jobs = {
  async footer() { const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(BASE + '/'); await p.waitForTimeout(800);
    return p.evaluate(() => [...document.querySelectorAll('footer li, footer ul > *')].map(li => `${li.innerText.replace(/\s+/g, ' ')} => ${li.querySelector('a')?.getAttribute('href') ?? 'NOT A LINK'}`)); },
  async header1024() { const p = await b.newPage({ viewport: { width: 1024, height: 768 } }); await p.goto(BASE + '/'); await p.waitForTimeout(800); await p.screenshot({ path: SHOTS + '/guest/header-1024.png', clip: { x: 0, y: 0, width: 1024, height: 120 } });
    return p.evaluate(() => { const s = [...document.querySelectorAll('header span, nav span')].find(e => e.innerText.trim() === 'Bhumi Holidays'); return s && { sw: s.scrollWidth, cw: s.clientWidth }; }); },
  async mobileMenu() { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto(BASE + '/'); await p.waitForTimeout(800); const btn = p.getByRole('button', { name: 'Open menu' }); await btn.click(); await p.waitForTimeout(500); await p.screenshot({ path: SHOTS + '/guest/mobile-menu-390.png' });
    const r = { label: await p.locator('header button, nav button').evaluateAll(x => x.map(e => e.getAttribute('aria-label') + '|exp=' + e.getAttribute('aria-expanded'))), bodyOverflow: await p.evaluate(() => getComputedStyle(document.body).overflow) };
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); r.escCloses = await p.getByRole('button', { name: 'Open menu' }).isVisible(); return r; },
  async dark() { const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(BASE + '/'); await p.waitForTimeout(800); await p.getByRole('button', { name: 'Switch to dark mode' }).first().click(); await p.waitForTimeout(500);
    await p.screenshot({ path: SHOTS + '/guest/dark-home.png', fullPage: true }); await p.reload(); await p.waitForTimeout(800); const persisted = await p.evaluate(() => document.documentElement.className);
    await p.goto(BASE + '/contact'); await p.waitForTimeout(800); await p.screenshot({ path: SHOTS + '/guest/dark-contact.png', fullPage: true }); return { persisted }; },
  async faq() { const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(BASE + '/contact'); await p.waitForTimeout(800); const o = [];
    for (const q of ['How quickly will I get a response?', 'Can I book for a group of 10+ passengers?', 'Do you cover international flights?', 'How do I get an invoice for my booking?']) { const bt = p.getByRole('button', { name: q }); await bt.click(); await p.waitForTimeout(350); o.push(await bt.evaluate(e => e.parentElement.innerText + ' | expanded=' + e.getAttribute('aria-expanded'))); }
    await p.screenshot({ path: SHOTS + '/guest/contact-faq.png' }); return o; },
  async copy() { const c = await b.newContext({ permissions: ['clipboard-read', 'clipboard-write'] }); const p = await c.newPage(); await p.goto(BASE + '/contact'); await p.waitForTimeout(800); const o = []; const bs = p.locator('button[aria-label^="Copy"]'); for (let i = 0; i < await bs.count(); i++) { const el = bs.nth(i); const n = await el.getAttribute('aria-label'); await el.click(); await p.waitForTimeout(250); const v = await p.evaluate(() => navigator.clipboard.readText()); o.push(`${n}: copied ${v.length} chars, matches page: ${(await p.locator('body').innerText()).includes(v)}; label after: ${await el.getAttribute('aria-label')}`); if (i === 0) await p.screenshot({ path: SHOTS + '/guest/copy-feedback.png' }); } return o; },
};
await pool(Object.keys(jobs), 6, async k => { try { console.log('##', k, JSON.stringify(await jobs[k](), null, 1)); } catch (e) { console.log('##', k, 'ERR', e.message.slice(0, 300)); } });
await b.close(); process.exit(0);
