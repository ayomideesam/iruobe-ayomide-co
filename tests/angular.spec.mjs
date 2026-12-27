// Browser checks for what Angular adds: a page that is usable before its scripts start, and links without a base tag.
// Web3Forms is always intercepted. These tests never send a real enquiry.
import { test, expect } from '@playwright/test';

const API = '**/api.web3forms.com/**';

/** Angular has taken over the form once it switches the browser's own messages off. */
const started = (page) => expect(page.locator('form.form')).toHaveAttribute('novalidate', '');

/** Holds Angular's main script back until the returned function is called. */
async function holdAngular(page) {
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route('**/main-*.js', async (r) => { await held; await r.continue(); });
  return release;
}

async function fill(page) {
  await page.getByLabel('Company or brand').fill('Sample Foods Ltd');
  await page.getByLabel('Your name').fill('Ada Sample');
  await page.getByLabel('Work email').fill('ada@example.com');
  await page.getByLabel('You are a').selectOption('Wholesaler');
}

test('when every script fails, the content shows and the form still posts privately', async ({ page }) => {
  await page.route('**/*.js', (r) => r.abort());
  const sent = [];
  await page.route(API, (r) => { sent.push(r.request()); return r.fulfill({ body: 'ok' }); });
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
  await fill(page);
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0].method()).toBe('POST');
  expect(sent[0].url()).not.toContain('ada');
  expect(Object.fromEntries(new URLSearchParams(sent[0].postData()))).toMatchObject({ company: 'Sample Foods Ltd', email: 'ada@example.com', type: 'Wholesaler' });
});

test('what was typed before Angular starts is kept and sent', async ({ page }) => {
  const bodies = [];
  await page.route(API, (r) => { bodies.push(r.request().postDataJSON()); return r.fulfill({ json: { success: true } }); });
  const release = await holdAngular(page);
  await page.goto('./', { waitUntil: 'commit' });
  await fill(page);
  release();
  await started(page);
  await expect(page.getByLabel('Company or brand')).toHaveValue('Sample Foods Ltd');
  await expect(page.getByLabel('You are a')).toHaveValue('Wholesaler');
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.getByText('your enquiry has been sent')).toBeVisible();
  expect(bodies).toMatchObject([{ Company: 'Sample Foods Ltd', 'They are a': 'Wholesaler' }]);
});

test('section links stay on the page when the address has a query', async ({ page }) => {
  await page.goto('./?utm_source=mail');
  await started(page);
  await page.evaluate(() => { window.samePage = true; });
  await page.locator('.hero').getByRole('link', { name: 'How we work' }).click();
  await expect(page).toHaveURL(/\/iruobe-ayomide-co\/\?utm_source=mail#process$/);
  await expect(page.locator('#process')).toBeInViewport();
  expect(await page.evaluate(() => window.samePage)).toBe(true);
});

for (const path of ['index.html', 'index.html?utm_source=mail', '?q=%']) {
  test(`the home page survives Angular starting at ${path}`, async ({ page }) => {
    await page.goto(path);
    await started(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main')).toHaveCount(1);
  });
}

test('an unknown address at any depth shows the styled 404 page', async ({ page }) => {
  const response = await page.goto('old/page/address');
  expect(response.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'This page has gone out of stock.' })).toHaveCSS('font-family', /Fraunces/);
  await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/iruobe-ayomide-co/');
});

for (const path of ['privacy.html', '404.html']) {
  test(`${path} runs no scripts at all`, async ({ page }) => {
    const scripts = [];
    page.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(r.url()); });
    await page.goto(path, { waitUntil: 'networkidle' });
    expect(scripts).toEqual([]);
    await expect(page.locator('script')).toHaveCount(0);
  });
}
