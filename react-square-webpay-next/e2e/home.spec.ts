import { test, expect } from '@playwright/test';

/**
 * Smoke tests — verify the page loads and the payment form structure is present.
 * These run quickly (no Square SDK interaction) and are the first line of defence
 * against a broken deployment.
 */
test.describe('Home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('has correct title', async ({ page }) => {
    await expect(page).toHaveTitle(/Square Payments Demo/i);
  });

  test('shows the main heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: /Square Payments Demo/i })
    ).toBeVisible();
  });

  test('shows sandbox mode disclaimer', async ({ page }) => {
    await expect(page.getByText(/sandbox mode/i)).toBeVisible();
    await expect(page.getByText(/4111/)).toBeVisible();
  });

  test('shows the Credit or Debit Card section', async ({ page }) => {
    await expect(
      page.getByText(/credit or debit card/i)
    ).toBeVisible();
  });

  test('shows the ACH / Direct Debit section', async ({ page }) => {
    await expect(
      page.getByText(/ACH\s*\/\s*Direct Debit/i)
    ).toBeVisible();
  });

  test('renders the Pay button', async ({ page }) => {
    // Square's SDK injects the Pay button — use exact match to avoid
    // ambiguity with the "Pay with Direct debit (ACH)" button.
    await expect(
      page.getByRole('button', { name: 'Pay', exact: true })
    ).toBeVisible({ timeout: 15_000 });
  });

  test('renders the Pay with Direct debit (ACH) button', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /direct debit/i })
    ).toBeVisible({ timeout: 15_000 });
  });

  test('Square card iframe is injected into the DOM', async ({ page }) => {
    // The Square Web SDK injects an iframe for the card element.
    // Wait for at least one iframe to appear, confirming the SDK initialised.
    await expect(page.locator('iframe').first()).toBeVisible({ timeout: 20_000 });
  });
});
