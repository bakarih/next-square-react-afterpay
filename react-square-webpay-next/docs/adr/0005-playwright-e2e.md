# ADR 0005 — Playwright for integration and E2E testing

**Date:** 2026-04  
**Status:** Accepted

---

## Context

Unit tests (Jest + ts-jest) cover `app/api/pay/route.ts` with mocked Square SDK calls. They cannot cover:

- The React component tree rendering in a browser
- Square's payment iframe loading and accepting input
- The full tokenise → POST → payment-complete round-trip
- Visual regressions or layout issues

An integration/E2E framework is needed. Key requirements:
- Interact with cross-origin iframes (Square's card element)
- Run against the live Cloudflare Workers deployment (no separate test environment yet)
- Good TypeScript support
- Actively maintained, reliable in CI

Options evaluated:

| Tool | Iframe support | TypeScript | Speed | Notes |
|---|---|---|---|---|
| **Playwright** | `frameLocator()` API | First-class | Fast (parallel) | Multi-browser, built-in tracing |
| Cypress | Limited (same-origin only by default) | Good | Moderate | Cross-origin iframe workarounds fragile |
| Selenium / WebDriver | Iframe switching | Good | Slow | Legacy API surface |
| Puppeteer | Manual frame access | Good | Fast | Lower-level, less assertion sugar |

---

## Decision

Use **Playwright** (`@playwright/test`) for all integration and E2E tests.

Test suite structure:
```
e2e/
├── home.spec.ts      # Smoke tests — page load, heading, form structure
└── payment.spec.ts   # Full payment flow — card iframe interaction,
                      #   POST /api/pay, COMPLETED status
```

Configuration (`playwright.config.ts`):
- `baseURL`: defaults to the live Cloudflare Workers URL; overridable via `BASE_URL` environment variable for local dev
- `retries: 2` in CI (network flakiness against live URL)
- Chromium only for now; Firefox and WebKit can be added when needed
- Screenshots and traces on first retry

CI: A dedicated `e2e` job runs after the `ci` job on push to `main` and PRs targeting `main`. It runs against the already-deployed live URL (`square-payments-demo.vocaljazz32.workers.dev`).

**Known limitation**: because CI tests against the already-deployed URL rather than the PR's new code, E2E tests validate the current production state, not the candidate changes. Resolving this would require deploying a preview Worker per PR — tracked as future work.

---

## Rationale

**iframe support** is the deciding factor. Square's card element renders inside a cross-origin iframe hosted at `squareup.com`. Playwright's `page.frameLocator()` provides a clean, idiomatic way to find elements inside cross-origin iframes without special configuration. Cypress's iframe support requires the `cypress-iframe` plugin and has known flakiness with cross-origin frames.

**Reliability**: Playwright's auto-waiting model (waits for elements to be actionable before interacting) reduces flaky tests caused by race conditions during Square SDK initialization.

**Debugging**: Playwright's `--trace on-first-retry` captures a full timeline of network requests, DOM snapshots, and screenshots when a test fails — invaluable for diagnosing Square SDK state issues in CI.

---

## Consequences

**Positive:**
- Clean cross-origin iframe access via `frameLocator`.
- Reliable auto-waiting removes most timing-related flakiness.
- Full test trace available on CI failure.
- Tests run in parallel across multiple workers by default.

**Negative / trade-offs:**
- Playwright downloads browser binaries (~100 MB for Chromium headless shell) — cached in CI after first run.
- Square's card iframe does not expose stable `data-testid` attributes (it's a third-party iframe). Selectors are based on `placeholder` text and `type` attributes, which may change with Square SDK updates.
- E2E tests are slower than unit tests (~10–30 s for the payment flow due to Square's iframe initialisation and real API calls). They are not a replacement for unit tests.
- Tests against the live URL are affected by Square sandbox availability and network latency.
