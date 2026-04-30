# Square Web Payments SDK — Next.js Demo

A modernized demo app integrating Square's Web Payments SDK with Next.js 16 and React 19. Supports **Credit/Debit Card** and **ACH Direct Debit**, and is architecturally ready for **Afterpay/Clearpay** BNPL.

[![CI](https://github.com/bakarih/next-square-react-afterpay/actions/workflows/ci.yml/badge.svg)](https://github.com/bakarih/next-square-react-afterpay/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/demo-live-brightgreen)](https://square-payments-demo.vocaljazz32.workers.dev)

**Coverage** (auto-updated on every push to `main`):

<!-- Badges -->
![Statements](https://img.shields.io/badge/statements-100%25-brightgreen.svg?style=flat)
![Branches](https://img.shields.io/badge/branches-50%25-red.svg?style=flat)
![Functions](https://img.shields.io/badge/functions-100%25-brightgreen.svg?style=flat)
![Lines](https://img.shields.io/badge/lines-100%25-brightgreen.svg?style=flat)
<!-- Badges end -->

---

## Live Demo

**https://square-payments-demo.vocaljazz32.workers.dev**

Deployed on Cloudflare Workers via `@opennextjs/cloudflare`. No real charges — sandbox mode only.

Test card: `4111 1111 1111 1111` · any future expiry · any CVV · any ZIP

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 6 (strict mode) |
| Styling | Tailwind CSS v4 |
| Payments | Square Web Payments SDK · `react-square-web-payments-sdk` v3 |
| Server SDK | `square` Node.js SDK v44 |
| Hosting | Cloudflare Workers (`@opennextjs/cloudflare`) |
| Testing | Jest 29 · ts-jest |
| CI/CD | GitHub Actions |

---

## Architecture

```
app/
├── layout.tsx                    # Root Server Component — metadata, Tailwind body
├── page.tsx                      # Server Component — page shell
├── globals.css                   # Tailwind v4 (@import 'tailwindcss')
├── components/
│   └── PaymentFormClient.tsx     # 'use client' — mounts Square's payment iframes
└── api/
    └── pay/
        └── route.ts              # Route Handler (POST) — Square Payments API
```

### Server / Client split

Square's `PaymentForm` mounts PCI-compliant **iframes** into the DOM — it must be a Client Component with access to `window`. The page stays a Server Component (zero JS shipped for the shell). The Route Handler keeps `SQUARE_ACCESS_TOKEN` server-side where it can never be seen by the browser.

```
Browser                               Cloudflare Worker (server)
──────────────────────────────────────────────────────────────────
page.tsx (Server Component)           app/api/pay/route.ts
└── PaymentFormClient (Client)        └── client.payments.create()
    └── Square iframes (PCI iframe)       └── SQUARE_ACCESS_TOKEN (never leaves server)
```

### Payment flow

1. User fills in card/ACH details inside Square's PCI iframe — your server never sees raw card data.
2. Square tokenizes client-side → returns a `TokenResult` (discriminated union: `status === 'OK'` narrows to `SuccessfulTokenResult` which has `.token`).
3. `cardTokenizeResponseReceived` fires → `fetch('/api/pay', { sourceId: result.token })`.
4. Route Handler calls `client.payments.create({ sourceId, amountMoney })` using the server-side access token.
5. Square processes the payment and returns a `Payment` object.

### BigInt serialization note

Square SDK v44 uses `BigInt` for monetary amounts. Its internal serializer (`core/json.js`) converts `BigInt(100)` → integer `100` in the HTTP request body via a marker-and-regex approach. The route handler must **not** set a global `BigInt.prototype.toJSON` patch — that would corrupt the SDK's own serializer and cause `EXPECTED_INTEGER` from Square's API. Instead, the response uses a `JSON.stringify` replacer scoped only to the outgoing body.

---

## Payment Methods

### Credit / Debit Card

Standard card entry via Square's PCI iframe. SAQ A compliant — the server never handles raw card numbers.

### ACH Direct Debit

Bank account payments via Square + [Plaid Link](https://plaid.com/products/auth/). Good for large B2B transactions where card processing fees are prohibitive.

### Afterpay / Clearpay (BNPL) — architecture ready

> **Why BNPL for QSR?**
> A catering order for a corporate lunch can easily run $500–$2,000. Afterpay lets businesses pay over 4 interest-free installments — reducing cart abandonment and increasing average order value. Square's SDK includes an `<Afterpay />` component that wires directly into the existing `PaymentForm` wrapper.

To enable, add inside `PaymentFormClient.tsx`:

```tsx
import { Afterpay, PaymentForm } from 'react-square-web-payments-sdk';

<PaymentForm
  createPaymentRequest={() => ({
    countryCode: 'US',
    currencyCode: 'USD',
    total: { amount: '100.00', label: 'Catering Order' },
  })}
  ...
>
  <CreditCard />
  <Afterpay />
</PaymentForm>
```

Available in: US, CA, AU, NZ, GB (as Clearpay), FR, ES, IT.

---

## Setup

### 1. Get Square sandbox credentials

1. Sign in at [developer.squareup.com](https://developer.squareup.com) → **Developer Console**.
2. Create (or select) an application → **Sandbox** tab.
3. Copy your **Sandbox Access Token**, **Application ID**, and **Location ID**.

### 2. Configure environment variables

Create `.env.local` in this directory (`react-square-webpay-next/`):

```env
# Server-side only — never prefix with NEXT_PUBLIC_
SQUARE_ACCESS_TOKEN=EAAAl...

# Client-side — used by Square's browser SDK to initialise payment iframes
NEXT_PUBLIC_SQUARE_APP_ID=sandbox-sq0idb-...
NEXT_PUBLIC_SQUARE_LOCATION_ID=L...
```

> `SQUARE_ACCESS_TOKEN` signs server-side API calls and must never reach the browser. `NEXT_PUBLIC_*` are public identifiers that Square's JS SDK needs to initialise the iframe — they carry no secret authority.

### 3. Run locally

```bash
npm install
npm run dev          # http://localhost:3000
```

### 4. Test cards (sandbox only)

| Scenario | Card number |
|---|---|
| ✅ Successful payment | `4111 1111 1111 1111` |
| ❌ Declined | `4000 0000 0000 0002` |
| ❌ Insufficient funds | `4000 0000 0000 9995` |

Use any future expiry, any 3-digit CVV, and any 5-digit ZIP.

---

## Scripts

```bash
npm run dev           # Start dev server (http://localhost:3000)
npm run build         # Production build
npm run start         # Serve production build
npm run lint          # ESLint
npm test              # Jest unit tests
npm run test:watch    # Jest in watch mode
npm run test:coverage # Jest with coverage report (outputs coverage/coverage-summary.json)
npm run docs:badges   # Regenerate coverage badges in this README (requires coverage run)
npm run cf:preview    # Build + local Cloudflare Workers preview
npm run cf:deploy     # Build + deploy to Cloudflare Workers
```

---

## Testing

Unit tests cover `app/api/pay/route.ts` using a mocked Square SDK (no real network calls):

| Test | Description |
|---|---|
| ✅ Calls `payments.create` with correct args | Verifies `sourceId`, `amountMoney`, and unique `idempotencyKey` |
| ✅ Returns 200 on success | Checks response status and JSON shape |
| ✅ Uses unique `idempotencyKey` per request | Guards against duplicate payment submissions |
| ✅ Returns 500 JSON on SDK error | Confirms error is caught and surfaced as `{ error: "..." }` |

`PaymentFormClient.tsx` is intentionally not unit-tested — it wraps Square's PCI iframe SDK and requires a real browser. End-to-end coverage would use Playwright or Cypress.

---

## Cloudflare Workers Deployment

The app is deployed via `@opennextjs/cloudflare`:

```bash
# One-time: register your Square access token as a Worker secret
npx wrangler secret put SQUARE_ACCESS_TOKEN

# Deploy
npm run cf:deploy
```

Key `wrangler.jsonc` settings:
- `"nodejs_compat"` — required for the Square Node.js SDK
- `"global_fetch_strictly_public"` — Cloudflare fetch security policy
- `ASSETS` binding — serves Next.js static assets
- `WORKER_SELF_REFERENCE` service binding — required by `@opennextjs/cloudflare`

`NEXT_PUBLIC_*` variables are baked into the JS bundle at build time (standard Next.js behaviour). `SQUARE_ACCESS_TOKEN` is injected at runtime via the Cloudflare Worker secret — it is never in the bundle.

---

## Docs

| Document | Description |
|---|---|
| [Architecture](./docs/architecture.md) | Mermaid system-context, component, sequence, and data-flow diagrams |
| [ADR index](./docs/adr/README.md) | All architecture decision records |
| [ADR 0001](./docs/adr/0001-nextjs-app-router.md) | Why App Router over Pages Router |
| [ADR 0002](./docs/adr/0002-cloudflare-workers.md) | Why Cloudflare Workers |
| [ADR 0003](./docs/adr/0003-server-client-pci-split.md) | Server/Client split for PCI SAQ-A |
| [ADR 0004](./docs/adr/0004-square-sdk-bigint.md) | Square SDK v44 BigInt serialization |
| [ADR 0005](./docs/adr/0005-playwright-e2e.md) | Playwright for E2E testing |

---

## CI/CD

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main`, `feature/**`, and `step/**`:

| Job | Steps |
|---|---|
| **ci** | TypeScript type-check → lint → unit tests |
| **update-docs** | Runs on push to `main` only · generates coverage → refreshes badges in this README → commits `[skip ci]` |

Coverage badges in this README are kept current automatically — no manual updates needed.

---

## Security Notes

- `SQUARE_ACCESS_TOKEN` is server-side only and never reaches the browser.
- Square's payment iframes are loaded from `squareup.com` — your app never handles raw card data (PCI DSS SAQ A).
- `.env.local` is gitignored. Never commit real credentials.
- This demo uses `SquareEnvironment.Sandbox`. To go live: switch to `SquareEnvironment.Production` and use production credentials.
