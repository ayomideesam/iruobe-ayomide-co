import { defineConfig } from '@playwright/test';
// SITE_URL=https://… npm test  runs the same checks against a deployed copy.
const url = process.env.SITE_URL ?? 'http://127.0.0.1:4610/iruobe-ayomide-co/';
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 20_000,
  reporter: 'list',
  use: { baseURL: url, channel: 'chrome', trace: 'retain-on-failure' },
  webServer: process.env.SITE_URL ? undefined : { command: 'node tests/serve.mjs . 4610', url },
});
