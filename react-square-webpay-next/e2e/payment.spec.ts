import { test, expect, type Page } from '@playwright/test';

/**
 * Square sandbox test cards.
 * All use any future expiry, any 3-digit CVV, any 5-digit ZIP.
 */
const CARDS = {
  success: '4111 1111 1111 1111',
  declined: '4000 0000 0000 0002',
};

/**
 * Returns a Playwright frameLocator for Square's card element iframe.
 *
 * Square's Web Payments SDK v2 injects an iframe for card input. The iframe
 * does not have a stable `name` or `title` attribute across SDK versions, so
 * we locate it by its URL pattern (served from Square's CDN).
 *
 * If Square changes the iframe URL pattern in a future SDK release, update
 * the selector here. See docs/adr/0005-playwright-e2e.md.
 */
function cardFrame(page: Page) {
  return page.frameLocator('iframe[src*="single-card-element"]');
}

/**
 * Fill card details inside Square's card element iframe.
 * Each field is a separate input inside the same iframe.
 */
async function fillCard(
  page: Page,
  {
    number = CARDS.success,
    expiry = '12/26',
    cvv = '111',
    zip = '94103',
  }: {
    number?: string;
    expiry?: string;
    cvv?: string;
    zip?: string;
  } = {}
) {
  const frame = cardFrame(page);

  // Square renders inputs in a single iframe; field order in the DOM:
  // card number → expiry → CVV → postal code
  // Selectors use placeholder text which is stable across minor SDK updates.
  await frame.getByPlaceholder(/card number/i).fill(number);
  await frame.getByPlaceholder(/mm\s*\/\s*yy/i).fill(expiry);
  await frame.getByPlaceholder(/cvv/i).fill(cvv);
  await frame.getByPlaceholder(/postal|zip/i).fill(zip);
}

// ── Tests ──────────────────────────────────────────────────────────────────

test.describe('Credit card payment flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');

    // Wait for the Square card iframe to be present and interactive
    await expect(page.locator('iframe[src*="single-card-element"]')).toBeVisible({
      timeout: 20_000,
    });
  });

  test('completes a sandbox payment with the test card', async ({ page }) => {
    await fillCard(page);

    // Square's Pay button is rendered by the SDK inside the page (not an iframe)
    const payButton = page.getByRole('button', { name: 'Pay', exact: true });
    await expect(payButton).toBeEnabled({ timeout: 10_000 });

    // Capture the alert that PaymentFormClient fires on completion
    const dialogPromise = page.waitForEvent('dialog', { timeout: 30_000 });
    await payButton.click();

    const dialog = await dialogPromise;
    const message = dialog.message();
    await dialog.dismiss();

    // The Route Handler returns the Square Payment object.
    // Assert the payment was processed successfully.
    expect(message).toContain('COMPLETED');
    expect(message).toContain('"status"');
  });

  test('POST /api/pay returns 200 with a payment id', async ({ page, request }) => {
    // Integration test: call the Route Handler directly with a Square sandbox nonce.
    // 'cnon:card-nonce-ok' is Square's documented sandbox nonce for a successful charge.
    const response = await request.post('/api/pay', {
      data: { sourceId: 'cnon:card-nonce-ok' },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.payment).toBeDefined();
    expect(body.payment.status).toBe('COMPLETED');
    expect(typeof body.payment.id).toBe('string');
  });

  test('POST /api/pay returns 500 with an error body for an invalid sourceId', async ({
    request,
  }) => {
    const response = await request.post('/api/pay', {
      data: { sourceId: 'cnon:invalid-nonce' },
    });

    // Square returns 400 for bad nonces; our handler maps this to 500 with an error body
    expect(response.status()).toBe(500);
    const body = await response.json();
    expect(typeof body.error).toBe('string');
    expect(body.error.length).toBeGreaterThan(0);
  });
});

test.describe('API route — direct integration tests', () => {
  test('rejects requests with no sourceId', async ({ request }) => {
    const response = await request.post('/api/pay', {
      data: {},
    });
    // Missing sourceId — Square returns an error; our handler surfaces it as 500
    expect(response.status()).toBe(500);
    const body = await response.json();
    expect(body.error).toBeDefined();
  });

  test('returns JSON Content-Type on success', async ({ request }) => {
    const response = await request.post('/api/pay', {
      data: { sourceId: 'cnon:card-nonce-ok' },
    });
    expect(response.headers()['content-type']).toContain('application/json');
  });
});
