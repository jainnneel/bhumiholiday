// Guest regression suite. Each test states the expected behaviour. All of them must pass before a release.
// Safe to run on the live site: every non-GET API call is blocked, so no enquiry or email is created.
import { test, expect } from '@playwright/test';
let sent;
test.beforeEach(async ({ page }) => { sent = []; await page.route(/wa\.me/, r => r.abort()); await page.route(/api\./, r => { const q = r.request(); if (['GET', 'OPTIONS'].includes(q.method())) return r.continue(); sent.push(q.postData()); return r.abort(); }); });
const search = async page => { await page.goto('/search'); await page.waitForTimeout(700); await page.getByRole('button', { name: 'Search flights' }).last().click(); await expect(page.getByText(/\d+ flights? found/i).first()).toBeVisible({ timeout: 20000 }); await page.waitForTimeout(700); };
const step1 = async (page, to) => { await page.goto('/check-my-quote'); await page.waitForTimeout(700); await page.fill('#enquiry-to', to); await page.check('#enquiry-datesOpen'); await page.getByRole('button', { name: 'Continue' }).click(); };

test('guard: quote form reaches step 2 and needs consent', async ({ page }) => { await step1(page, 'Goa'); await page.fill('#enquiry-name', 'QA Test'); await page.fill('#enquiry-phone', '9876543210'); await page.getByRole('button', { name: /Send my trip|Get a reply/ }).click(); await expect(page.locator('#enquiry-consent-error')).toHaveText(/Tick this/); expect(sent).toHaveLength(0); });
test('guard: a failed submission is not shown as a success', async ({ page }) => { await step1(page, 'Goa'); await page.fill('#enquiry-name', 'QA Test'); await page.fill('#enquiry-phone', '9876543210'); await page.locator('#enquiry-consent').check(); await page.getByRole('button', { name: /Send my trip|Get a reply/ }).dblclick(); await expect(page.getByText("We couldn't save your details")).toBeVisible(); expect(sent).toHaveLength(1); });
test('guard: flight search shows results sorted by price', async ({ page }) => { await search(page); const t = await page.locator('body').innerText(); const p = [...t.matchAll(/₹([\d,]+)\n+per person/g)].map(m => +m[1].replace(/,/g, '')); expect(p.length).toBeGreaterThan(3); expect(p).toEqual([...p].sort((a, b) => a - b)); });
test('guard: guests cannot open signed-in pages', async ({ page }) => { for (const u of ['/dashboard', '/agent']) { await page.goto(u); await expect(page).toHaveURL(/\/login/); } });
test('BUG-009: same city is refused in the quote form', async ({ page }) => { await step1(page, 'ahmedabad'); await expect(page.locator('#enquiry-to-error')).toBeVisible({ timeout: 3000 }); });
test('BUG-015: refresh keeps the search', async ({ page }) => { await search(page); await page.reload(); await expect(page.getByText(/\d+ flights? found/i).first()).toBeVisible({ timeout: 8000 }); });
test('BUG-021: airline filter ignores spaces', async ({ page }) => { await search(page); await page.getByPlaceholder('e.g. IndiGo').last().fill(' IndiGo '); await page.waitForTimeout(500); await expect(page.getByText(/^0 flights found/i)).toHaveCount(0, { timeout: 2000 }); });
test('BUG-008: inquiry dialog keeps keyboard focus', async ({ page }) => { await search(page); await page.getByRole('button', { name: 'Enquire' }).filter({ visible: true }).first().click(); await page.waitForTimeout(500); await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('[role=dialog]'))).toBe(true); });
test('BUG-023: footer services are links', async ({ page }) => { await page.goto('/'); for (const n of ['Domestic flights', 'Hotels', 'Holiday packages']) await expect(page.locator('footer').getByRole('link', { name: n, exact: true })).toHaveCount(1, { timeout: 2000 }); });
test('BUG-019: return calendar opens on the departure month', async ({ page }) => { await page.goto('/group-booking'); await page.waitForTimeout(700); const box = n => page.getByText(n, { exact: true }).first().locator('xpath=following::button[1]'); await box('Departure date').click(); const next = page.locator('button:visible:has(.fa-chevron-right)').first(); await next.click(); await next.click(); await page.locator('[data-day="15"]').first().click(); await page.keyboard.press('Escape'); await box('Return date').click(); await page.waitForTimeout(300); await expect(page.locator('[data-day="20"]').first()).toBeEnabled({ timeout: 2000 }); });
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
  await page.getByText('One way', { exact: true }).click(); // one date. A return trip has its own calendar, see UX-12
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
// Trip form of 2 January 2027: places with suggestions, and two dates in one calendar
test('UX-10: the trip form takes an airport, a typed place and two dates', async ({ page }) => {
  await page.goto('/check-my-quote');
  await page.waitForTimeout(700);
  await page.click('#enquiry-from');
  await page.keyboard.type('mumbai', { delay: 40 });
  await page.locator('#enquiry-from-list [role=option]').first().click();
  await expect(page.locator('#enquiry-from')).toHaveValue('Mumbai (BOM)');
  await page.fill('#enquiry-to', 'Bali, Indonesia');
  await page.click('#enquiry-startDate');
  const calendar = page.getByRole('dialog', { name: 'Choose: travel dates' });
  await calendar.getByRole('button', { name: 'Next month' }).click();
  await page.keyboard.press('Escape');
  await expect(calendar).toHaveCount(0);
  await page.click('#enquiry-startDate');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(calendar).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Mumbai (BOM) to Bali, Indonesia')).toBeVisible();
  await expect(page.getByText(/\d{1,2} \w+ \d{4} to \d{1,2} \w+ \d{4}/)).toBeVisible();
});
test('UX-11: the trip form starts in the visitor\'s city once location is allowed', async ({ browser }) => {
  test.skip(browser.browserType().name() === 'webkit', 'WebKit does not say that location is allowed');
  const context = await browser.newContext({ geolocation: { latitude: 21.2, longitude: 72.84 }, permissions: ['geolocation'] });
  const page = await context.newPage();
  await page.goto((process.env.BASE_URL || 'https://www.bhumiholidays.in') + '/check-my-quote');
  await expect(page.locator('#enquiry-from')).toHaveValue('Surat (STV)');
  await context.close();
});
test('UX-12: the group form takes places from the list and both dates in one calendar', async ({ page }) => {
  await page.goto('/group-booking');
  await page.waitForTimeout(700);
  await expect(page.getByRole('button', { name: 'Use my location' })).toBeVisible();
  await page.click('#group-to');
  await page.keyboard.type('mumbai', { delay: 40 });
  await page.locator('#group-to-list [role=option]').first().click();
  await expect(page.locator('#group-to')).toHaveValue('Mumbai (BOM)');
  await page.click('#group-departDate');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  for (const id of ['#group-departDate', '#group-returnDate']) await expect(page.locator(id)).toContainText(/\d{1,2} \w+ \d{4}/);
  await page.click('#group-departDate');
  await expect(page.getByRole('dialog')).toBeVisible();
});
test('UX-13: notes of the group form can be spoken, and typing ends it', async ({ page }) => {
  // A simulated engine: no microphone is opened, and nothing is sent to a speech service.
  await page.addInitScript(() => {
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() { window.engine = this; }
      stop() { this.onend(); }
      abort() { this.onend?.(); }
    };
  });
  await page.goto('/group-booking');
  await page.waitForTimeout(700);
  const notes = page.locator('#group-notes');
  const speak = page.getByRole('button', { name: 'Speak', exact: true });
  await notes.fill('We can move the date.');
  await speak.click();
  await page.evaluate(() => window.engine.onresult({ results: [[{ transcript: 'five guests join' }]] }));
  await expect(notes).toHaveValue('We can move the date. five guests join');
  await notes.press('End');
  await page.keyboard.type('!');
  await expect(speak).toBeVisible();
  await expect(notes).toHaveValue('We can move the date. five guests join!');
});
test('UX-14: the homepage opens and reloads at the form that the address names', async ({ page }) => {
  const atForm = () => page.evaluate(() => Math.abs(document.getElementById('enquiry').getBoundingClientRect().top - document.querySelector('nav').getBoundingClientRect().bottom));
  await page.goto('/#enquiry');
  await expect.poll(atForm, { timeout: 15000 }).toBeLessThan(3);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(300);
  await page.reload();
  await expect.poll(atForm, { timeout: 15000 }).toBeLessThan(3);
});
test('UX-15: the links of the first screen open the matching tab of the trip form', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(700);
  await page.locator('main').getByRole('link', { name: 'Tell us the trip' }).click();
  await expect(page.getByRole('radio', { name: /I need a price/ })).toBeChecked();
  await expect(page.locator('#enquiry-budget')).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.locator('main').getByRole('link', { name: 'Check my quote' }).first().click();
  await expect(page.locator('#enquiry-hasQuote')).toBeChecked();
  await expect(page.locator('#enquiry-quotedPrice')).toBeVisible();
});
test('UX-16: a tab of the trip form changes what we promise, and moves nothing', async ({ page }) => {
  await page.goto('/#enquiry');
  const places = () => page.evaluate(() => ['#enquiry-to', '#enquiry form button[type=submit]', '#enquiry a[href^="tel:"]'].map((part) => Math.round(document.querySelector(part).getBoundingClientRect().top + window.scrollY)));
  let before;
  await expect.poll(async () => { // fonts and office hours can still move the page while it loads
    const last = before;
    before = await places();
    return String(last) === String(before);
  }, { intervals: [500], timeout: 15000 }).toBe(true);
  await expect(page.getByRole('heading', { name: 'We read your quote line by line' })).toBeVisible();
  await page.getByText('I need a price').click();
  await expect(page.getByRole('heading', { name: 'We look for the trip you want' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'We read your quote line by line' })).toHaveCount(0);
  expect(await places()).toEqual(before);
  await page.locator('#enquiry-noQuote').focus(); // Safari does not focus what is clicked
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#enquiry-hasQuote')).toBeChecked();
});
test('UX-17: on a small phone, times and fare do not touch, also for a flight that lands a day later', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const date = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
  await page.goto('/search?' + new URLSearchParams({ from: 'Ahmedabad, IN - Sardar Vallabhbhai Patel International Airport (AMD)', to: 'Mumbai, IN - Chhatrapati Shivaji Maharaj International Airport (BOM)', date, adults: 1, children: 0 }));
  const cards = page.locator('article.flight-card', { hasText: 'per person' });
  await expect(cards.first()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Arrives 1 day later').first()).toBeVisible();
  const gaps = await cards.evaluateAll((list) => list.map((card) => {
    const [times, fare] = [/^\d\d:\d\d to /, /^₹/].map((text) => {
      const range = document.createRange();
      range.selectNodeContents([...card.querySelectorAll('p')].find((p) => text.test(p.textContent)));
      return range.getBoundingClientRect();
    });
    return fare.left - times.right;
  }));
  expect(Math.min(...gaps)).toBeGreaterThan(8);
});
test('UX-18: a search shows the two cities while it runs, close below its button', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  let answer;
  const asked = new Promise((done) => { answer = done; });
  await page.route((url) => url.pathname.includes('/find/'), async (route) => { await asked; await route.continue(); });
  const date = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
  await page.goto('/search?' + new URLSearchParams({ from: 'Ahmedabad, IN - Sardar Vallabhbhai Patel International Airport (AMD)', to: 'Mumbai, IN - Chhatrapati Shivaji Maharaj International Airport (BOM)', date, adults: 1, children: 0 }));
  const heading = page.getByRole('heading', { name: 'Looking for flights' });
  await expect(heading).toBeVisible({ timeout: 15000 });
  await expect(page.locator('main').getByText('AMD', { exact: true })).toBeVisible();
  await expect(page.locator('main').getByText('BOM', { exact: true })).toBeVisible();
  const button = await page.getByRole('button', { name: 'Searching' }).first().boundingBox();
  expect((await heading.boundingBox()).y - button.y - button.height).toBeLessThan(40);
  answer();
  await expect(page.getByRole('heading', { name: /flights found/ })).toBeVisible({ timeout: 15000 });
  await expect(heading).toHaveCount(0);
  const [space, appearance] = await page.getByLabel('Sort flights').evaluate((e) => [parseFloat(getComputedStyle(e).paddingRight), getComputedStyle(e).appearance]);
  expect(['none', 'base-select']).toContain(appearance); // not the browser's own arrow
  expect(space).toBeGreaterThan(30);
});
test('UX-19: an open dropdown has the look of the site, and works with the keyboard', async ({ page }) => {
  await page.goto('/group-booking');
  test.skip(!await page.evaluate(() => CSS.supports('appearance', 'base-select')), 'this browser draws the list itself');
  const occasion = page.locator('#group-occasion');
  await page.waitForTimeout(700);
  await occasion.evaluate((select) => window.scrollTo({ top: select.getBoundingClientRect().top + window.scrollY - 200, behavior: 'instant' })); // room for the list below
  await occasion.click();
  const row = await occasion.evaluate((select) => {
    const [first, second] = select.options;
    const below = first.getBoundingClientRect().top > select.getBoundingClientRect().bottom;
    return { open: select.matches(':open'), below, height: second.getBoundingClientRect().height, tick: getComputedStyle(first, '::checkmark').maskImage !== 'none' };
  });
  expect(row).toEqual({ open: true, below: true, height: 44, tick: true });
  await page.keyboard.press('Escape');
  await expect(occasion).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(occasion).toHaveValue('Wedding');
  // A click beside the open list only closes it.
  const oneWay = page.getByText('One way', { exact: true });
  await oneWay.evaluate((option) => option.scrollIntoView({ block: 'end', behavior: 'instant' }));
  await occasion.focus();
  await page.keyboard.press('Space');
  const spot = await oneWay.boundingBox();
  await page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
  await expect.poll(() => occasion.evaluate((select) => select.matches(':open'))).toBe(false);
  await expect(page.getByRole('radio', { name: 'One way' })).not.toBeChecked();
});
test('UX-20: the links of the first screen stop close to the heading of their section', async ({ page }) => {
  for (const [width, most] of [[360, 32], [1280, 48]]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [link, part] of [['Find a flight', 'flights'], ['Check my quote', 'enquiry']]) {
      await page.goto('/');
      await page.waitForTimeout(700);
      await page.locator('main').getByRole('link', { name: link }).first().click();
      const space = () => page.evaluate((id) => document.querySelector(`#${id} h2`).getBoundingClientRect().top - document.querySelector('nav').getBoundingClientRect().bottom, part);
      await expect.poll(space, { timeout: 15000 }).toBeLessThan(most);
      await page.waitForTimeout(600); // the page glides there
      expect(await space()).toBeGreaterThan(10); // and the header does not cover it
    }
  }
});
test('UX-21: a coupon that has ended since the sign-in does not stop a search', async ({ page }) => {
  // Someone signed in weeks ago, and the team has deleted their coupon since then.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('started')) return;
    sessionStorage.setItem('started', '1');
    localStorage.setItem('bh_token', 'made-up');
    localStorage.setItem('bh_session', JSON.stringify({ id: 1, firstName: 'Meera', lastName: '', email: 'meera@example.test', phone: '' }));
    localStorage.setItem('bh_coupon', JSON.stringify({ code: 'ENDED10', coupenCode: 'ENDED10', fixPercentage: 10 }));
  });
  const json = (status, body) => ({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  const reply = (status, body) => (route) => route.request().method() === 'OPTIONS'
    ? route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } })
    : route.fulfill(json(status, body));
  await page.route((url) => url.pathname === '/user/profile', reply(200, { userId: 1, firstName: 'Meera', email: 'meera@example.test', coupon: null }));
  await page.route((url) => url.pathname.includes('/find/') && /ENDED10$/i.test(url.pathname), reply(400, { message: 'Coupon code is not valid.' }));
  const date = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
  await page.goto('/search?' + new URLSearchParams({ from: 'Ahmedabad, IN - Sardar Vallabhbhai Patel International Airport (AMD)', to: 'Mumbai, IN - Chhatrapati Shivaji Maharaj International Airport (BOM)', date, adults: 1, children: 0 }));
  await expect(page.getByRole('heading', { name: /flights found/ })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/valid for your account/)).toHaveCount(1);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'My trips' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your coupon' })).toHaveCount(0);
});
test('UX-22: before a search, the search page has more to show than its footer', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [360, 800]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/search');
    await expect(page.getByRole('heading', { name: 'Fly non-stop from Ahmedabad' })).toBeVisible();
    expect((await page.locator('footer').boundingBox()).y).toBeGreaterThan(height);
    await expect(page.locator('main').getByRole('link', { name: /Kolkata/ })).toHaveAttribute('href', '/flights/ahmedabad-to-kolkata');
  }
  await page.getByRole('button', { name: 'Search flights' }).first().click();
  await expect(page.getByRole('heading', { name: 'Fly non-stop from Ahmedabad' })).toHaveCount(0);
});
