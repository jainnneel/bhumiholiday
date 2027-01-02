// Guest regression suite. Each test states the expected behaviour. All of them must pass before a release.
// Safe to run on the live site: every non-GET API call is blocked, so no enquiry or email is created.
import { test, expect } from '@playwright/test';
let sent;
test.beforeEach(async ({ page }) => { sent = []; await page.route(/wa\.me/, r => r.abort()); await page.route(/api\./, r => { const q = r.request(); if (['GET', 'OPTIONS'].includes(q.method())) return r.continue(); sent.push(q.postData()); return r.abort(); }); });
const search = async page => { await page.goto('/search'); await page.waitForTimeout(700); await page.getByRole('button', { name: 'Search flights' }).last().click(); await expect(page.getByText(/\d+ flights? found/i).first()).toBeVisible({ timeout: 20000 }); await page.waitForTimeout(700); };
const step1 = async (page, to) => { await page.goto('/check-my-quote'); await page.waitForTimeout(700); await page.fill('#enquiry-to', to); await page.selectOption('#enquiry-month', { index: 2 }); await page.getByRole('button', { name: 'Continue' }).click(); };

test('guard: quote form reaches step 2 and needs consent', async ({ page }) => { await step1(page, 'Goa'); await page.fill('#enquiry-name', 'QA Test'); await page.fill('#enquiry-phone', '9876543210'); await page.getByRole('button', { name: /Send my trip|Get a reply/ }).click(); await expect(page.locator('#enquiry-consent-error')).toHaveText(/Tick this/); expect(sent).toHaveLength(0); });
test('guard: a failed submission is not shown as a success', async ({ page }) => { await step1(page, 'Goa'); await page.fill('#enquiry-name', 'QA Test'); await page.fill('#enquiry-phone', '9876543210'); await page.locator('#enquiry-consent').check(); await page.getByRole('button', { name: /Send my trip|Get a reply/ }).dblclick(); await expect(page.getByText("We couldn't save your details")).toBeVisible(); expect(sent).toHaveLength(1); });
test('guard: flight search shows results sorted by price', async ({ page }) => { await search(page); const t = await page.locator('body').innerText(); const p = [...t.matchAll(/₹([\d,]+)\n+per person/g)].map(m => +m[1].replace(/,/g, '')); expect(p.length).toBeGreaterThan(3); expect(p).toEqual([...p].sort((a, b) => a - b)); });
test('guard: guests cannot open signed-in pages', async ({ page }) => { for (const u of ['/dashboard', '/agent']) { await page.goto(u); await expect(page).toHaveURL(/\/login/); } });
test('BUG-009: same city is refused in the quote form', async ({ page }) => { await step1(page, 'ahmedabad'); await expect(page.locator('#enquiry-to-error')).toBeVisible({ timeout: 3000 }); });
test('BUG-015: refresh keeps the search', async ({ page }) => { await search(page); await page.reload(); await expect(page.getByText(/\d+ flights? found/i).first()).toBeVisible({ timeout: 8000 }); });
test('BUG-021: airline filter ignores spaces', async ({ page }) => { await search(page); await page.getByPlaceholder('e.g. IndiGo').last().fill(' IndiGo '); await page.waitForTimeout(500); await expect(page.getByText(/^0 flights found/i)).toHaveCount(0, { timeout: 2000 }); });
test('BUG-008: inquiry dialog keeps keyboard focus', async ({ page }) => { await search(page); await page.getByRole('button', { name: 'Enquire' }).filter({ visible: true }).first().click(); await page.waitForTimeout(500); await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('[role=dialog]'))).toBe(true); });
test('BUG-023: footer services are links', async ({ page }) => { await page.goto('/'); for (const n of ['Domestic flights', 'Hotels', 'Holiday packages']) await expect(page.locator('footer').getByRole('link', { name: n, exact: true })).toHaveCount(1, { timeout: 2000 }); });
test('BUG-019: return calendar opens on the departure month', async ({ page }) => { await page.goto('/group-booking'); await page.waitForTimeout(700); const box = n => page.getByText(n, { exact: true }).first().locator('xpath=following::button[1]'); await box('Departure date').click(); const next = page.locator('button:visible:has(.fa-chevron-right)').first(); await next.click(); await next.click(); await page.locator('[data-day="15"]').click(); await box('Return date').click(); await page.waitForTimeout(300); await expect(page.locator('[data-day="20"]')).toBeEnabled({ timeout: 2000 }); });
test('BUG-050: typing an airport keeps every letter', async ({ page }) => { await page.goto('/search'); await page.waitForTimeout(900); for (const [word, found] of [['goa', /\(GOI\)/], ['mumbai', /\(BOM\)/]]) { const f = page.locator('#to-f-d'); await f.click(); await page.keyboard.type(word, { delay: 80 }); await expect(f).toHaveValue(word); await page.locator('[role=option]', { hasText: found }).first().click(); await expect(f).toHaveValue(found); await page.locator('h1').first().click(); } });
test('BUG-002: the results bar shows adults and children', async ({ page }) => { await page.goto('/search'); await page.waitForTimeout(900); await page.getByRole('button', { name: 'Increase Children' }).click(); await page.getByRole('button', { name: 'Search flights' }).last().click(); await expect(page.getByText(/\d+ flights? found/i).first()).toBeVisible({ timeout: 20000 }); await expect(page.getByRole('group', { name: 'children', exact: true }).first()).toContainText('1 child'); });
test('BUG-010: main pages have no accessibility violations', async ({ page }) => { const { default: axe } = await import('@axe-core/playwright'); const Axe = axe.default || axe; for (const u of ['/', '/search', '/contact', '/login']) { await page.goto(u); await page.waitForTimeout(1500); const r = await new Axe({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze(); expect(r.violations.map(v => u + ' ' + v.id)).toEqual([]); } });

// UI/UX review of 1 January 2027: product-audit/2027-01-01-ui-ux-review/UI_UX_REVIEW.md
const airports = page => page.locator('#to-f-d-list [role=option]');
test('UX-01: white header text is readable on its background', async ({ page }) => {
  await page.goto('/group-booking');
  // One flat colour since the redesign of January 2027, a gradient before it.
  const stops = await page.locator('main header').evaluate(e => { const { backgroundImage, backgroundColor } = getComputedStyle(e); return (backgroundImage.match(/rgb\([^)]+\)/g) || [backgroundColor]).map(c => c.match(/\d+/g).map(Number)); });
  const light = ([r, g, b]) => [r, g, b].map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const stop of stops) expect(1.05 / (light(stop) + 0.05)).toBeGreaterThan(5);
});
test('UX-02: fields on touch screens have 16px text', async ({ browser }) => {
  test.skip(browser.browserType().name() === 'firefox', 'Firefox cannot imitate a phone');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  for (const path of ['/', '/search', '/group-booking', '/contact', '/login']) {
    await page.goto((process.env.BASE_URL || 'https://www.bhumiholidays.in') + path);
    await page.waitForTimeout(600);
    expect(await page.locator('input:not([type=radio], [type=checkbox]), select, textarea').evaluateAll(all => all.filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id)), path).toEqual([]);
  }
  await context.close();
});
test('UX-03: results start with the filters in view, sort, and grow by 20', async ({ page }) => {
  await search(page);
  await expect(page.locator('#filter-airline')).toBeInViewport();
  const cards = page.locator('.flight-card');
  await expect(cards).toHaveCount(20);
  await page.getByLabel('Sort flights').selectOption('departure');
  const times = await cards.evaluateAll(all => all.map(e => e.innerText.match(/\d\d:\d\d/)[0]));
  expect(times).toEqual([...times].sort());
  await page.getByRole('button', { name: /^Show \d+ more$/ }).click();
  expect(await cards.count()).toBeGreaterThan(20);
  expect(await page.evaluate(() => [...document.activeElement.parentElement.children].indexOf(document.activeElement))).toBe(20);
  await expect(page.getByText(/seats? left/)).toHaveCount(0);
});
test('UX-04: old city names find their airport, and an unknown one says so', async ({ page }) => {
  await page.goto('/search');
  await page.waitForTimeout(900);
  const to = page.locator('#to-f-d');
  for (const [typed, found] of [['Bombay', /\(BOM\)/], ['Baroda', /\(BDQ\)/], ['Vizag', /\(VTZ\)/], ['Mopa', /\(GOX\)/], ['Cochin', /\(COK\)/]]) {
    await to.fill(typed);
    await expect(airports(page).first(), typed).toHaveText(found, { timeout: 8000 });
  }
  await to.fill('qqzz');
  await expect(page.getByText(/No airport found/)).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'Search flights' }).last().click();
  await expect(page.locator('#to-f-d-error')).toBeVisible();
  await expect(to).toBeFocused();
});
test('UX-05: the calendar works with the keyboard', async ({ page }) => {
  await page.goto('/group-booking');
  await page.waitForTimeout(700);
  const field = page.locator('#group-departDate');
  const day = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
  await field.focus();
  await page.keyboard.press('Enter');
  const first = await day();
  expect(first).toMatch(/^[A-Z][a-z]+day,? \d+ [A-Z][a-z]+ 20\d\d$/);
  await page.keyboard.press('ArrowUp'); // before today: stays
  expect(await day()).toBe(first);
  await page.keyboard.press('PageDown');
  await page.keyboard.press('ArrowRight');
  const chosen = await day();
  for (let i = 0; i < 6; i += 1) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('[role=dialog]'))).toBe(true); }
  await page.keyboard.press('Escape');
  await expect(field).toBeFocused();
  await page.keyboard.press('Enter'); await page.keyboard.press('PageDown'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toContainText(chosen.match(/\d+/)[0]);
});
test('UX-06: the flight enquiry shows the fare and asks for two things', async ({ page }) => {
  await search(page);
  await page.getByRole('button', { name: 'Enquire' }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(/₹[\d,]+/);
  await expect(dialog.locator('input')).toHaveCount(2);
  await dialog.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(dialog.locator('#enquiry-name-error')).toBeVisible();
  await expect(dialog.locator('#enquiry-name')).toBeFocused();
  await dialog.locator('#enquiry-name').fill('QA Test');
  await dialog.locator('#enquiry-mobile').fill('9876543210');
  await dialog.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(dialog.getByText("We couldn't save your details")).toBeVisible();
  const lead = JSON.parse(sent[0]);
  expect(lead).toMatchObject({ source: 'FLIGHT', name: 'QA Test', phone: '9876543210', travellers: 1 });
});
test('UX-07: menus mark the open page, and Escape closes the WhatsApp options', async ({ page, browserName }) => {
  await page.goto('/search');
  await page.waitForTimeout(700);
  await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current=page]')).toHaveText('Search flights');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  if (browserName === 'webkit') await skip.focus(); // Safari's Tab key leaves out links by default
  else await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.goto('/about');
  await page.waitForTimeout(700);
  const bubble = page.getByRole('button', { name: 'Chat on WhatsApp' });
  await bubble.click();
  await page.keyboard.press('Escape');
  await expect(bubble).toBeFocused();
  await expect(page.getByText('General enquiry')).toHaveCount(0);
});
test('UX-09: nothing keeps moving for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/about');
  await page.waitForTimeout(700);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link').first().click();
  await page.waitForTimeout(800);
  const plane = page.locator('.fa-plane').first();
  const before = await plane.evaluate(e => e.getBoundingClientRect().top);
  await page.waitForTimeout(1200);
  expect(await plane.evaluate(e => e.getBoundingClientRect().top)).toBe(before);
});
