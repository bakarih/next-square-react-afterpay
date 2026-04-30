# ADR 0003 — Server/Client Component split for PCI SAQ-A compliance

**Date:** 2026-04  
**Status:** Accepted

---

## Context

Accepting card payments requires PCI DSS compliance. The level of compliance effort depends on how the application handles cardholder data (CHD):

| SAQ level | How CHD is handled | Annual audit |
|---|---|---|
| SAQ A | Entirely delegated to a PCI-certified third party via iframes | Self-assessment only |
| SAQ A-EP | Merchant JS on the payment page can theoretically intercept data | Full questionnaire |
| SAQ D | Merchant stores/processes/transmits CHD directly | On-site audit |

Square's Web Payments SDK uses PCI-compliant **iframes** hosted on `squareup.com`. No card data ever touches the merchant's JavaScript or servers — qualifying the merchant for **SAQ A**, the lowest-burden compliance tier.

The question is how to structure the Next.js application to preserve this property.

---

## Decision

Enforce a hard **Server/Client Component boundary**:

```
app/layout.tsx          → Server Component (no JS shipped for this)
app/page.tsx            → Server Component
app/components/
  PaymentFormClient.tsx → Client Component ('use client')
                          ↑ only this file ships as browser JS
app/api/pay/route.ts    → Server-only Route Handler
                          SQUARE_ACCESS_TOKEN lives here
```

Rules enforced by this architecture:
1. `SQUARE_ACCESS_TOKEN` appears **only** in `route.ts`. It is never imported, referenced, or logged in any Client Component.
2. `PaymentFormClient.tsx` handles the Square SDK but **never sees raw card data** — it only receives a `sourceId` token from Square's iframe after tokenisation.
3. The Route Handler receives `sourceId`, calls Square's API server-side, and returns the `Payment` object. The token is short-lived and meaningless without the access token.

---

## Rationale

**SAQ A eligibility requires**:
- Cardholder data entry is handled by a PCI-certified third party (Square ✓)
- The merchant's JavaScript does not intercept, read, or log card data (enforced by the iframe model ✓)
- The merchant server does not store, process, or transmit CHD (the Route Handler only sends a token, not card data ✓)

The Server/Client split makes this verifiable at a glance: any engineer can confirm that `SQUARE_ACCESS_TOKEN` is absent from Client Component files without a security audit.

---

## Consequences

**Positive:**
- Self-assessed PCI compliance (SAQ A) — no expensive on-site audit.
- `SQUARE_ACCESS_TOKEN` is structurally prevented from leaking to the browser by Next.js's Server/Client module boundary.
- Server Components ship zero JavaScript for the page shell — faster Time to Interactive.

**Negative / trade-offs:**
- Square's `PaymentForm`, `CreditCard`, and `Ach` components from `react-square-web-payments-sdk` must all live inside a single `'use client'` file. They cannot be split across Server and Client Components.
- TypeScript types from `@square/web-sdk` (e.g., `TokenResult`) can only be imported in Client Component files — importing them in a Server Component would cause a build error if the package uses browser globals at module load time.
- The ACH component (Plaid integration) also has browser dependencies and must stay within the same `'use client'` boundary.
