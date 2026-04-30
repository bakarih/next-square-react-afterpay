# ADR 0001 — Next.js App Router over Pages Router

**Date:** 2026-04  
**Status:** Accepted

---

## Context

The original project (`bakarih/next-square-react-afterpay`) was built on Next.js 12 with the Pages Router. The modernisation goal was to update to the current Next.js architecture. Next.js 13+ introduced the App Router as the recommended approach; it became stable in 13.4 and is the default from Next.js 14 onward.

Key questions:
- Should we migrate to App Router or stay on Pages Router with Next.js 15+?
- How does this interact with Square's Web Payments SDK, which requires browser APIs?

---

## Decision

Adopt the **App Router** (`app/` directory) exclusively. No `pages/` directory is retained.

File mapping from the migration:

| Pages Router | App Router |
|---|---|
| `pages/_app.tsx` | `app/layout.tsx` (Root Server Component) |
| `pages/index.tsx` | `app/page.tsx` (Server Component) |
| `pages/api/pay.ts` | `app/api/pay/route.ts` (Route Handler) |
| `components/PaymentForm.tsx` | `app/components/PaymentFormClient.tsx` (`'use client'`) |

---

## Rationale

**Server Components** allow the page shell and layout to ship zero client-side JavaScript — only the payment form itself needs to be a Client Component (because Square's SDK requires `window`). This is architecturally sound and aligns with PCI DSS SAQ-A (see [ADR 0003](./0003-server-client-pci-split.md)).

**Route Handlers** (`route.ts`) replace `pages/api/` files with a cleaner, standards-based API using the Web `Request`/`Response` types — no `req`/`res` ceremony.

**Metadata API** (`export const metadata`) replaces `<Head>` manipulation in Page components.

**Future-proofing**: App Router is the Next.js team's long-term investment. Pages Router is in maintenance mode.

---

## Consequences

**Positive:**
- Zero JS shipped for the page shell (Server Component).
- `SQUARE_ACCESS_TOKEN` naturally stays server-side in the Route Handler.
- Route Handler uses standard `Request`/`Response` — portable and testable without Next.js mocks.
- Cleaner file structure; co-located route handlers.

**Negative / trade-offs:**
- `react-square-web-payments-sdk`'s components must be wrapped in a `'use client'` boundary — they call browser APIs at module load time.
- The App Router's `moduleResolution: bundler` setting conflicted with `react-square-web-payments-sdk`'s missing `exports` field, requiring `"ignoreDeprecations": "6.0"` in `tsconfig.json` to keep `moduleResolution: node`.
- Developers unfamiliar with the Server/Client Component mental model may be confused about which components can use hooks, browser APIs, or `process.env`.
