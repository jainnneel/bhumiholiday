// Requests an OTP email for each role in its own window. Emails come from argv so no account address is stored in the deliverables.
// usage: node request-otp.mjs traveller=<email> agent=<email> admin=<email>
import { chromium } from 'playwright'; import { SHOTS } from './lib.mjs';
const ports = { traveller: 9331, agent: 9332, admin: 9333 };
await Promise.all(process.argv.slice(2).map(async a => { const [role, email] = a.split('=');
  try { const b = await chromium.connectOverCDP(`http://127.0.0.1:${ports[role]}`); const p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(5000);
    await p.fill('input[type=email]', email); const w = p.waitForResponse(r => /send-otp/.test(r.url()), { timeout: 20000 }); await p.getByRole('button', { name: 'Send OTP' }).click(); const r = await w; await p.waitForTimeout(1200);
    const o = { status: r.status(), url: p.url() }; const state = () => p.evaluate(() => ({ text: (document.querySelector('form')?.parentElement || document.body).innerText.replace(/\n+/g, ' / ').replace(/[\w.+-]+@[\w.-]+/g, '<email>').slice(0, 500), fields: [...document.querySelectorAll('main input, form input')].map(e => [e.type, e.inputMode, e.autocomplete, e.maxLength, e.getAttribute('aria-label')].join('|')), focus: document.activeElement.tagName }));
    o.otpStep = await state();
    if (role === 'traveller') { const f = p.locator('form input'); if (await f.count() > 1) { await f.first().click(); await p.keyboard.type('000000', { delay: 60 }); } else await f.first().fill('000000'); await p.waitForTimeout(400); const btn = p.locator('form button[type=submit]'); if (await btn.count() && await btn.first().isEnabled().catch(() => false)) await btn.first().click(); await p.waitForTimeout(1800); o.afterWrong = await state(); o.live = await p.evaluate(() => [...document.querySelectorAll('[role=status],[role=alert],[aria-live]')].map(e => e.innerText.trim()).filter(Boolean)); await p.screenshot({ path: SHOTS + '/auth/otp-wrong-code.png', mask: [p.getByText(/@/)] }); }
    console.log('##', role, JSON.stringify(o, null, 1));
  } catch (e) { console.log('##', role, 'ERR', e.message.slice(0, 300)); } }));
process.exit(0);
