// Browser checks for the live-site risks that matter: lost enquiries, exposed details, unreadable pages.
// Web3Forms is always intercepted. These tests never send a real enquiry.
import { test as base, expect } from '@playwright/test';
import AxeModule from '@axe-core/playwright';
const AxeBuilder = AxeModule.default ?? AxeModule;

const API = '**/api.web3forms.com/**';
const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(API, (r) => r.abort());
    await use(page);
  },
});

async function fill(page, over = {}) {
  const v = { company: 'Sample Foods Ltd', name: 'Ada Sample', email: 'ada@example.com', ...over };
  await page.getByLabel('Company or brand').fill(v.company);
  await page.getByLabel('Your name').fill(v.name);
  await page.getByLabel('Work email').fill(v.email);
  await page.getByLabel('You are a').selectOption('Wholesaler');
}
const send = (page) => page.getByRole('button', { name: 'Send enquiry' }).click();

test.describe('enquiry form', () => {
  test('sends once, thanks the sender and clears the form', async ({ page }) => {
    const bodies = [];
    await page.route(API, (r) => { bodies.push(r.request().postDataJSON()); return r.fulfill({ json: { success: true } }); });
    await page.goto('./');
    await fill(page);
    await page.getByRole('button', { name: 'Send enquiry' }).dblclick();
    await expect(page.getByText('your enquiry has been sent')).toBeVisible();
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({ Company: 'Sample Foods Ltd', Email: 'ada@example.com', replyto: 'ada@example.com' });
    await expect(page.getByLabel('Company or brand')).toHaveValue('');
  });

  for (const [name, reply] of [
    ['a server error', { status: 500, json: { success: false } }],
    ['a rate limit', { status: 429, json: { success: false } }],
    ['a 200 that is not a confirmation', { status: 200, contentType: 'text/html', body: '<p>maintenance</p>' }],
  ]) {
    test(`${name} is reported and keeps what was typed`, async ({ page }) => {
      await page.route(API, (r) => r.fulfill(reply));
      await page.goto('./');
      await fill(page);
      await send(page);
      await expect(page.getByText("your enquiry couldn't be sent")).toBeVisible();
      await expect(page.getByLabel('Company or brand')).toHaveValue('Sample Foods Ltd');
    });
  }

  test('a stalled network gives up and says the result is unknown', async ({ page }) => {
    await page.clock.install();
    let asked;
    const reached = new Promise((r) => { asked = r; });
    await page.route(API, () => asked());
    await page.goto('./');
    await fill(page);
    await send(page);
    await reached;
    await page.clock.fastForward(16_000);
    await expect(page.getByText("couldn't confirm that your enquiry arrived")).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send enquiry' })).toBeEnabled();
    await expect(page.getByLabel('Company or brand')).toHaveValue('Sample Foods Ltd');
  });

  test('blank required fields are refused before anything is sent', async ({ page }) => {
    let calls = 0;
    await page.route(API, (r) => { calls += 1; return r.fulfill({ json: { success: true } }); });
    await page.goto('./');
    await fill(page, { company: '   ' });
    await send(page);
    await expect(page.getByText('Please fill this in.')).toBeVisible();
    await expect(page.getByLabel('Company or brand')).toBeFocused();
    expect(calls).toBe(0);
  });

  test('without JavaScript the details are posted, never put in the address', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    const seen = [];
    await page.route('**/*', (r) => {
      const q = r.request();
      if (q.isNavigationRequest()) seen.push({ method: q.method(), url: q.url(), body: q.postData() ?? '' });
      return q.url().includes('api.web3forms.com') ? r.fulfill({ body: 'ok' }) : r.continue();
    });
    await page.goto('./');
    await fill(page);
    await send(page);
    await expect.poll(() => seen.length).toBe(2);
    expect(seen[1].url).toBe('https://api.web3forms.com/submit');
    expect(seen[1].method).toBe('POST');
    expect(seen[1].body).toContain('access_key=');
    expect(seen.map((s) => s.url).join()).not.toContain('ada');
    await context.close();
  });
});

for (const colorScheme of ['light', 'dark']) {
  test(`form errors stay readable in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('./');
    await send(page);
    await expect(page.getByText('Please fill this in.')).toHaveCount(4);
    let scan = await new AxeBuilder({ page }).include('.form').analyze();
    expect(scan.violations.map((v) => v.id)).toEqual([]);
    await fill(page);
    await send(page); // the default route refuses the connection
    await expect(page.getByText("your enquiry couldn't be sent")).toBeVisible();
    scan = await new AxeBuilder({ page }).include('.form').analyze();
    expect(scan.violations.map((v) => v.id)).toEqual([]);
  });
}

test('content still appears when app.js cannot load', async ({ page }) => {
  await page.route('**/app.js', (r) => r.abort());
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
  await expect(page.getByRole('heading', { name: 'Tell us about your brand.' }).locator('..')).toHaveCSS('opacity', '1');
});

for (const width of [390, 1440]) {
  test(`every section stays visible after Angular starts, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await expect(page.locator('form[novalidate]')).toBeAttached(); // set once Angular is running
    // Read down to the bottom as a visitor would, then nothing may still be hidden.
    await expect(async () => {
      await page.mouse.wheel(0, 450);
      expect(await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2)).toBe(true);
    }).toPass({ intervals: [120], timeout: 12_000 });
    const hidden = () => page.locator('[data-reveal]').evaluateAll((all) => all.filter((el) => getComputedStyle(el).opacity !== '1').length);
    await expect.poll(hidden).toBe(0);
    expect(await page.locator('[data-reveal]').count()).toBeGreaterThan(5);
  });
}

test('the privacy notice says that Web3Forms keeps a copy', async ({ page }) => {
  await page.goto('privacy.html');
  await expect(page.getByText('Web3Forms also stores a copy')).toBeVisible();
  await expect(page.getByText("doesn't store form submissions")).toHaveCount(0);
  // Must match the retention setting in the Web3Forms dashboard (set to 7 days on 2026-12-27).
  await expect(page.getByText('expire after 7 days')).toBeVisible();
});

// Until the store opens there is no stock. Change this test on launch day, together with the wording.
test('the page does not claim stock or sales before launch', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('launching soon').first()).toBeVisible();
  for (const claim of ['inventory is stored', 'Invoice on file', 'Stored in Amazon', 'Selling to customers', 'We sell to customers']) {
    await expect(page.getByText(claim)).toHaveCount(0);
  }
  await expect(page.locator('.promises li')).toHaveText(['New, sealed products only', 'An invoice for every unit', 'Planned via Amazon fulfilment']);
});

test('the phone menu opens, closes with Escape and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./');
  const button = page.getByRole('button', { name: 'Open menu' });
  await button.click();
  await expect(page.locator('#site-menu').getByRole('link', { name: 'FAQ' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

for (const path of ['./', 'privacy.html', '404.html']) {
  for (const colorScheme of ['light', 'dark']) {
    test(`accessibility scan: ${path} in ${colorScheme} mode`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ colorScheme, reducedMotion: 'reduce', baseURL });
      const page = await context.newPage();
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
      await context.close();
    });
  }
  test(`security policy is present and blocks nothing it should allow: ${path}`, async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);
    expect(errors).toEqual([]);
  });
}

test('nothing overflows sideways from 320 to 2560 pixels', async ({ page }) => {
  await page.goto('./');
  for (const width of [320, 360, 390, 600, 768, 1024, 1366, 1920, 2560]) {
    await page.setViewportSize({ width, height: 800 });
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(extra, `at ${width}px`).toBeLessThanOrEqual(0);
  }
});
