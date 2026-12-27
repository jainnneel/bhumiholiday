// Maps the 2-step enquiry, group and contact forms: validation messages, step 2 fields, and the request that WOULD be sent.
// All non-GET requests are aborted in the browser, so nothing reaches the live system.
import { chromium } from 'playwright'; import fs from 'fs';
import { BASE, SHOTS, pool } from './lib.mjs';
fs.mkdirSync(SHOTS + '/forms', { recursive: true });
const b = await chromium.launch();
async function open(path) { const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await c.newPage(); p.sent = [];
  await p.route('**/*', r => { const q = r.request(); if (q.method() !== 'GET' && q.method() !== 'OPTIONS') { p.sent.push({ m: q.method(), u: q.url(), body: (q.postData() || '').slice(0, 900) }); return r.abort(); } return r.continue(); });
  await p.goto(BASE + path); await p.waitForTimeout(800); return p; }
const errs = p => p.evaluate(() => [...document.querySelectorAll('[role=alert],[aria-invalid=true],[id$=error],.text-red-500,.text-red-600,.text-red-700')].map(e => (e.id || e.getAttribute('name') || e.tagName) + ': ' + (e.innerText || '[invalid] focus=' + (document.activeElement === e)).trim()).filter(x => !/: \*?$/.test(x)));
const dump = p => p.evaluate(() => { const f = document.querySelector('main form') || document.querySelector('form'); return f && { text: f.innerText.replace(/\n+/g, ' / '), fields: [...f.querySelectorAll('input,select,textarea')].map(e => [e.id || e.name, e.type, e.placeholder, e.maxLength, e.inputMode, e.autocomplete].join('|')) }; });
const jobs = {
  async quoteYes() { const p = await open('/check-my-quote'); const o = {}; const cont = p.getByRole('button', { name: 'Continue' });
    await cont.click(); await p.waitForTimeout(300); o.emptyErrors = await errs(p); await p.screenshot({ path: SHOTS + '/forms/quote-step1-empty.png' });
    await p.locator('#enquiry-hasQuote').check(); await p.waitForTimeout(200); await p.fill('#enquiry-from', '   '); await p.fill('#enquiry-to', '   '); await p.selectOption('#enquiry-month', { index: 2 }); await cont.click(); await p.waitForTimeout(300); o.spacesErrors = await errs(p);
    await p.fill('#enquiry-from', 'Ahmedabad'); await p.fill('#enquiry-to', 'Ahmedabad'); await cont.click(); await p.waitForTimeout(400); o.sameCity = { errs: await errs(p), step: (await dump(p)).text.slice(0, 40) }; await p.screenshot({ path: SHOTS + '/forms/quote-same-city.png' });
    o.step2 = await dump(p); return o; },
  async quotePrices() { const o = {}; for (const v of ['abc', '-500', '0', '1,85,000', '99999999999', '12.50']) { const p = await open('/check-my-quote'); await p.locator('#enquiry-hasQuote').check(); await p.fill('#enquiry-to', 'Goa'); await p.selectOption('#enquiry-month', { index: 2 }); await p.fill('#enquiry-quotedPrice', v); await p.getByRole('button', { name: 'Continue' }).click(); await p.waitForTimeout(350); o[v] = { kept: await p.locator('#enquiry-quotedPrice').inputValue().catch(() => 'advanced'), errs: await errs(p), step: (await dump(p)).text.slice(0, 14) }; await p.context().close(); } return o; },
  async group() { const p = await open('/group-booking'); const o = { form: await dump(p) }; await p.getByRole('button', { name: /group quote/i }).last().click(); await p.waitForTimeout(400); o.emptyErrors = await errs(p); await p.screenshot({ path: SHOTS + '/forms/group-empty.png', fullPage: true });
    o.trav = {}; for (const v of ['0', '-5', '5', '9', '10', '10.5', 'abc', '100000']) { await p.fill('#group-travellers', v); await p.getByRole('button', { name: /group quote/i }).last().click(); await p.waitForTimeout(200); o.trav[v] = (await errs(p)).filter(x => /travell/i.test(x)); } o.sent = p.sent; return o; },
  async contact() { const p = await open('/contact'); const o = {}; const s = p.getByRole('button', { name: 'Send message' }); await s.click(); await p.waitForTimeout(400); o.emptyErrors = await errs(p); await p.screenshot({ path: SHOTS + '/forms/contact-empty.png', fullPage: true });
    await p.fill('[name=name]', "Zoë O'Brien-शर्मा"); await p.fill('[name=email]', 'abc@'); await p.fill('[name=phone]', '12345'); await p.fill('[name=message]', 'hi'); await s.click(); await p.waitForTimeout(400); o.invalid = await errs(p); o.sent = p.sent; await p.screenshot({ path: SHOTS + '/forms/contact-invalid.png', fullPage: true }); return o; },
};
await pool(Object.keys(jobs), 4, async k => { try { console.log('##', k, JSON.stringify(await jobs[k](), null, 1)); } catch (e) { console.log('##', k, 'ERR', e.message.slice(0, 400)); } });
await b.close(); process.exit(0);
