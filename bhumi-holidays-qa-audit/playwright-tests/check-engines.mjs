// Verifies which Playwright engines can launch on this machine (run in parallel, 25s cap each).
import * as p from 'playwright';
await Promise.all(['chromium', 'firefox', 'webkit'].map(async n => {
  const t = Date.now();
  try { const b = await p[n].launch({ timeout: 25000 }); console.log(n, b.version(), `${Date.now() - t}ms`); await b.close(); }
  catch (e) { console.log(n, 'FAIL', e.message.split('\n')[0]); }
}));
process.exit(0);
