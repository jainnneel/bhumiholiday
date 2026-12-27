// Read-only peek at one page as a role: node peek.mjs <role> <path>
import { role, text, mask } from './auth.mjs'; const [, , r, u] = process.argv; const s = await role(r); await s.go(u); console.log(r, s.p.url(), '|', await s.p.title(), '|', mask(await text(s.p)).slice(0, 420)); await s.end();
