// Owner-approved admin change: approve agent application #1 (previously Rejected), without a coupon. All other writes are blocked.
import { role, text, mask } from './auth.mjs';
const s = await role('admin', { allow: q => /agent[^?]*\/1(\/|$|\?)/.test(q.url()) }), p = s.p; await s.go('/admin/agents/1');
await p.getByRole('button', { name: 'Approve', exact: true }).click(); await p.waitForTimeout(400); await p.getByRole('button', { name: 'Approve without a coupon' }).click(); await p.waitForTimeout(2000);
console.log(mask(JSON.stringify(p.log)).slice(0, 900)); console.log(mask(await text(p)).slice(90, 620)); await s.end();
