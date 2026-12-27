// Shared helpers. Every executed check is appended to data/tests.jsonl so results survive context loss.
import fs from 'fs';
export const BASE = 'https://www.bhumiholidays.in';
export const SHOTS = '../screenshots';
export const PUBLIC = ['/', '/check-my-quote', '/search', '/signup', '/contact', '/flights/ahmedabad-to-mumbai', '/flights/ahmedabad-to-delhi', '/flights/ahmedabad-to-bengaluru', '/flights/ahmedabad-to-goa', '/flights/ahmedabad-to-hyderabad', '/flights/ahmedabad-to-pune', '/flights/ahmedabad-to-kolkata', '/flights/ahmedabad-to-chennai', '/about', '/how-payment-works', '/group-booking', '/privacy', '/terms', '/login', '/this-page-does-not-exist'];
export const VIEWPORTS = [[1920, 1080], [1536, 864], [1440, 900], [1366, 768], [1280, 720], [768, 1024], [820, 1180], [1024, 768], [320, 568], [360, 800], [375, 667], [390, 844], [412, 915], [430, 932]];
export const slug = p => p === '/' ? 'home' : p.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-');
export function record(t) { // t: {id, role, module, feature, scenario, pre, data, steps, expected, actual, status, bug, evidence}
  fs.appendFileSync('data/tests.jsonl', JSON.stringify({ at: new Date().toISOString(), ...t }) + '\n');
  console.log(`[${t.status}] ${t.id} ${t.scenario}${t.status === 'PASS' ? '' : ' => ' + t.actual}`);
}
export async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }
