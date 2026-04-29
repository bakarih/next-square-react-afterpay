# Square Web Payments SDK — Next.js Demo

A modernized demo app integrating Square's Web Payments SDK with Next.js 16 and React 19. Supports **Credit/Debit Card**, **ACH Direct Debit**, and is architected to add **Afterpay/Clearpay** (built-in BNPL for QSR catering and large group orders).

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 6 (strict mode) |
| Styling | Tailwind CSS v4 |
| Payments | Square Web Payments SDK + `react-square-web-payments-sdk` |
| Server SDK | `square` Node.js SDK |

---

## Architecture

```
app/
├── layout.tsx              # Root Server Component — Tailwind body styles, metadata
├── page.tsx                # Server Component — page shell and heading
├── globals.css             # Tailwind v4 entry (@import 'tailwindcss')
├── components/
│   └── PaymentFormClient.tsx   # 'use client' — mounts Square's payment iframes
└── api/
    └── pay/
        └── route.ts        # Route Handler (POST) — calls Square Payments API server-side
```

### Why the split between Server and Client Components?

Square's `PaymentForm` mounts PCI-compliant **iframes** into the DOM at runtime — it needs access to `window` and browser APIs, so it **must** be a Client Component. The wrapping page stays a Server Component (no JS shipped for the shell), and the Route Handler keeps your `SQUARE_ACCESS_TOKEN` on the server where it can never be exposed to the browser.

```
Browser                        Server
───────────────────────────────────────────────
page.tsx (SC)                  app/api/pay/route.ts
└── PaymentFormClient (CC)     └── paymentsApi.createPayment()
    └── Square iframes (PCI)       └── SQUARE_ACCESS_TOKEN (never leaves server)
```

### Payment flow

1. User fills in card/ACH details inside Square's PCI iframe.
2. Square tokenizes the data client-side → returns a `TokenResult` with a short-lived `sourceId`.
3. `cardTokenizeResponseReceived` fires → `fetch('/api/pay', { sourceId })`.
4. Route Handler calls `paymentsApi.createPayment({ sourceId, amountMoney })` with your server-side access token.
5. Square processes the payment and returns a `Payment` object.

---

## Payment Methods

### Credit / Debit Card
Standard card entry via Square's iframe. PCI DSS SAQ A compliant — your server never sees raw card data.

### ACH Direct Debit
Bank account payments via Square + [Plaid Link](https://plaid.com/products/auth/). The user authenticates their bank through Plaid's hosted UI. Good for large B2B transactions where card processing fees are prohibitive.

### Afterpay / Clearpay (BNPL) — architecture ready

> **Why this matters for QSR (Quick Service Restaurants)**
>
> Buy Now, Pay Later isn't just for retail. A catering order for a corporate lunch or a large group reservation can easily run $500–$2,000. Afterpay lets the business pay over 4 interest-free installments — reducing cart abandonment and increasing average order value. Square's SDK includes an `<Afterpay />` component that wires directly into this demo's existing `PaymentForm` wrapper.

To enable Afterpay, add the component inside `PaymentFormClient.tsx`:

```tsx
import { Afterpay, PaymentForm } from 'react-square-web-payments-sdk';

// Inside <PaymentForm>, add createPaymentRequest:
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

Afterpay is available in: US, CA, AU, NZ, GB (as Clearpay), FR, ES, IT.

---

## Setup

### 1. Get Square sandbox credentials

1. Create a free account at [developer.squareup.com](https://developer.squareup.com).
2. Create an application → go to the **Sandbox** tab.
3. Copy your **Sandbox Access Token**, **Application ID**, and **Location ID**.

### 2. Configure environment variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
# Server-side only — NEVER prefix with NEXT_PUBLIC_
SQUARE_ACCESS_TOKEN=EAAAl...

# Client-side — exposed to the browser, used by Square's JS SDK
NEXT_PUBLIC_SQUARE_APP_ID=sandbox-sq0idb-...
NEXT_PUBLIC_SQUARE_LOCATION_ID=L...
```

> **Why two different tokens?**
> `SQUARE_ACCESS_TOKEN` is a secret that signs server-side API calls. `NEXT_PUBLIC_SQUARE_APP_ID` and `NEXT_PUBLIC_SQUARE_LOCATION_ID` are public identifiers passed to Square's browser SDK to initialize the payment iframes. Mixing these up is a common security mistake.

### 3. Run the dev server

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Test cards (sandbox only)

| Scenario | Card number |
|---|---|
| Successful payment | `4111 1111 1111 1111` |
| Declined | `4000 0000 0000 0002` |
| Insufficient funds | `4000 0000 0000 9995` |

Use any future expiry date, any 3-digit CVV, and any 5-digit ZIP.

---

## Scripts

```bash
npm run dev      # Start dev server (http://localhost:3000)
npm run build    # Production build
npm run start    # Serve production build
npm run lint     # ESLint
```

---

## Project Layout

```
.
├── react-square-webpay-next/   # Next.js application
│   ├── app/                    # App Router (layouts, pages, route handlers)
│   ├── types/                  # env.d.ts — typed process.env
│   ├── next.config.ts          # Next.js config (TypeScript)
│   ├── postcss.config.mjs      # Tailwind v4 PostCSS plugin
│   ├── tsconfig.json           # TypeScript strict config
│   └── .env.local.example      # Environment variable template
└── README.md                   # This file
```

---

## Security Notes

- `SQUARE_ACCESS_TOKEN` is **server-side only**. It never reaches the browser.
- Square's payment iframes are loaded from `squareup.com` — your app never handles raw card data (SAQ A).
- `.env.local` is gitignored. Never commit real credentials.
- The demo uses `Environment.Sandbox` — to go live, change to `Environment.Production` and swap credentials.
