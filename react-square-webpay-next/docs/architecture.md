# Architecture

> See also: [ADR index](./adr/README.md)

---

## System Context

```mermaid
graph TB
    subgraph Browser["Browser (Client)"]
        UI[React Server Components<br/>page.tsx · layout.tsx]
        CC[PaymentFormClient<br/>'use client']
        SQ_IFRAME[Square Payment Iframes<br/>PCI-compliant · squareup.com]
    end

    subgraph Worker["Cloudflare Worker (Edge Server)"]
        NEXT[Next.js App Router<br/>@opennextjs/cloudflare]
        ROUTE[Route Handler<br/>POST /api/pay]
    end

    subgraph Square["Square Platform"]
        WEB_SDK[Square Web SDK<br/>sandbox.web.squarecdn.com]
        PAYMENTS_API[Square Payments API<br/>connect.squareupsandbox.com]
    end

    UI -->|renders| CC
    CC -->|initialises| WEB_SDK
    WEB_SDK -->|injects| SQ_IFRAME
    SQ_IFRAME -->|tokenises card → sourceId| CC
    CC -->|POST /api/pay<br/>{ sourceId }| ROUTE
    ROUTE -->|payments.create<br/>SQUARE_ACCESS_TOKEN| PAYMENTS_API
    PAYMENTS_API -->|Payment object| ROUTE
    ROUTE -->|200 { status: COMPLETED }| CC
```

---

## Component Diagram

```mermaid
graph LR
    subgraph app["app/ (Next.js App Router)"]
        layout["layout.tsx<br/><em>Server Component</em><br/>Root layout · metadata"]
        page["page.tsx<br/><em>Server Component</em><br/>Page shell · test-card hint"]
        pfc["components/PaymentFormClient.tsx<br/><em>Client Component</em><br/>'use client'<br/>Square SDK · tokenise callback"]
        route["api/pay/route.ts<br/><em>Route Handler</em><br/>POST only<br/>Square Node SDK v44"]
        css["globals.css<br/>@import 'tailwindcss'<br/>Tailwind CSS v4"]
    end

    subgraph types["types/"]
        env["env.d.ts<br/>typed process.env<br/>CSS module shim"]
    end

    subgraph tests["__tests__/"]
        unit["pay.test.ts<br/>Jest · ts-jest<br/>Square SDK mocked"]
    end

    subgraph e2e_dir["e2e/"]
        home["home.spec.ts<br/>Playwright<br/>Smoke tests"]
        payment["payment.spec.ts<br/>Playwright<br/>Full payment flow"]
    end

    layout --> page
    page --> pfc
    pfc -->|fetch POST| route
    route --> env
    unit -->|tests| route
    home -->|navigates| page
    payment -->|interacts with| pfc
```

---

## Payment Flow Sequence

```mermaid
sequenceDiagram
    actor User
    participant Browser as Browser<br/>(React)
    participant SquareIframe as Square Iframe<br/>(squareup.com)
    participant Worker as Cloudflare Worker<br/>(/api/pay)
    participant SquareAPI as Square Payments API

    User->>Browser: Open page
    Browser->>SquareIframe: SDK initialises card iframe
    SquareIframe-->>Browser: Iframe ready

    User->>SquareIframe: Enter card details<br/>(4111 1111 1111 1111 ...)
    User->>Browser: Click Pay

    Browser->>SquareIframe: Tokenise request
    SquareIframe->>SquareAPI: Tokenise card (PCI scope stays with Square)
    SquareAPI-->>SquareIframe: sourceId (short-lived nonce)
    SquareIframe-->>Browser: TokenResult { status: "OK", token: sourceId }

    Browser->>Worker: POST /api/pay { sourceId }
    Worker->>SquareAPI: payments.create({ sourceId, amountMoney, idempotencyKey })
    Note over Worker,SquareAPI: SQUARE_ACCESS_TOKEN<br/>never leaves the Worker
    SquareAPI-->>Worker: Payment { id, status: "COMPLETED" }
    Worker-->>Browser: 200 { payment: { status: "COMPLETED", ... } }
    Browser->>User: Alert with payment result
```

---

## Data Flow: Secret Isolation

```mermaid
graph LR
    subgraph Public["Public (in browser bundle)"]
        APP_ID["NEXT_PUBLIC_SQUARE_APP_ID<br/>baked in at build time"]
        LOC_ID["NEXT_PUBLIC_SQUARE_LOCATION_ID<br/>baked in at build time"]
    end

    subgraph Private["Private (Worker runtime only)"]
        TOKEN["SQUARE_ACCESS_TOKEN<br/>Cloudflare Worker secret<br/>never in bundle"]
    end

    APP_ID -->|initialises iframe| SquareSDK[Square Browser SDK]
    LOC_ID -->|initialises iframe| SquareSDK
    TOKEN -->|signs API calls| RouteHandler[Route Handler]
```

The `NEXT_PUBLIC_*` values are safe to be public — they identify your Square application to Square's browser SDK but carry no ability to charge money. Only the server-side `SQUARE_ACCESS_TOKEN` can authorize charges, and it lives exclusively inside the Cloudflare Worker secret store.

---

## Deployment Architecture

```mermaid
graph TB
    subgraph GitHub["GitHub"]
        PR[Pull Request]
        MAIN[main branch]
        CI[GitHub Actions CI]
    end

    subgraph CF["Cloudflare"]
        WORKER[Workers Runtime<br/>square-payments-demo]
        ASSETS[R2 / KV Assets<br/>static files]
        SECRET[Worker Secret<br/>SQUARE_ACCESS_TOKEN]
    end

    PR -->|triggers| CI
    CI -->|type-check + lint + unit tests| CI
    MAIN -->|push triggers| CI
    CI -->|update-docs job<br/>refresh README badges| MAIN
    MAIN -->|npx wrangler deploy<br/>manual or CD step| WORKER
    WORKER --- ASSETS
    WORKER --- SECRET
```
