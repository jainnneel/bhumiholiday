// Opens one visible browser window per role and keeps them alive. Profiles live OUTSIDE the deliverables (path passed as argv[2]).
// Test scripts attach with chromium.connectOverCDP('http://127.0.0.1:<port>'). OTPs are typed by the account owner, never by a script.
import { chromium } from 'playwright';
const dir = process.argv[2]; if (!dir) throw new Error('usage: node session-host.mjs <private profile dir>');
const roles = [['traveller', 9331, 0, '/login'], ['agent', 9332, 60, '/login?next=/agent'], ['admin', 9333, 120, '/login']];
await Promise.all(roles.map(async ([r, port, off, path]) => {
  const c = await chromium.launchPersistentContext(`${dir}/${r}`, { headless: false, viewport: { width: 1280, height: 760 }, args: [`--remote-debugging-port=${port}`, '--remote-debugging-address=127.0.0.1', `--window-position=${off},${off}`] });
  const p = c.pages()[0] || await c.newPage(); await p.goto('https://www.bhumiholidays.in' + path); console.log(r, 'ready on', port, p.url());
}));
setInterval(() => {}, 1 << 30);
