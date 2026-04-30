import { defineConfig, devices } from '@playwright/test';

/**
 * BASE_URL controls where E2E tests point.
 *
 *   Local dev:  set BASE_URL=http://localhost:3000 and run `npm run dev` first.
 *   CI / default: tests run against the live Cloudflare Workers deployment.
 *
 * See docs/adr/0005-playwright-e2e.md for the decision rationale.
 */
const BASE_URL =
  process.env.BASE_URL ?? 'https://square-payments-demo.vocaljazz32.workers.dev';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,

  /* Fail fast in CI if a test is accidentally left with `.only` */
  forbidOnly: !!process.env.CI,

  /* Retry twice in CI to handle transient network flakiness against the live URL */
  retries: process.env.CI ? 2 : 0,

  /* Run tests serially in CI to avoid rate-limiting the Square sandbox */
  workers: process.env.CI ? 1 : undefined,

  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],

  use: {
    baseURL: BASE_URL,

    /* Capture trace and screenshot on first retry to aid CI debugging */
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',

    /* Square's sandbox iframes can be slow to initialise */
    actionTimeout: 30_000,
    navigationTimeout: 30_000,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    /* Uncomment to add more browsers:
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    */
  ],

  /*
   * Local webServer config — uncomment when testing against localhost.
   * Leave commented when using BASE_URL pointing at the live deployment.
   *
   * webServer: {
   *   command: 'npm run dev',
   *   url: 'http://localhost:3000',
   *   reuseExistingServer: !process.env.CI,
   *   env: {
   *     SQUARE_ACCESS_TOKEN: process.env.SQUARE_ACCESS_TOKEN ?? '',
   *     NEXT_PUBLIC_SQUARE_APP_ID: process.env.NEXT_PUBLIC_SQUARE_APP_ID ?? '',
   *     NEXT_PUBLIC_SQUARE_LOCATION_ID: process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID ?? '',
   *   },
   * },
   */
});
