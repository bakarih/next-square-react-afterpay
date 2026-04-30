# ADR 0002 — Cloudflare Workers for hosting

**Date:** 2026-04  
**Status:** Accepted

---

## Context

The project needs a deployment target for testing the live payment flow end-to-end. The original repo had no deployment configuration. The key constraints are:

- Next.js App Router (requires a server runtime for Route Handlers)
- Square Node.js SDK v44 (uses Node APIs: `crypto`, `fetch`, etc.)
- `SQUARE_ACCESS_TOKEN` must never be exposed client-side
- Low cost for a demo/prototype
- Fast cold start (payment UX is latency-sensitive)

Options evaluated:

| Option | Runtime | Cold start | Free tier | Notes |
|---|---|---|---|---|
| **Cloudflare Workers** | V8 isolates + `nodejs_compat` | ~0 ms | Generous | Needs `@opennextjs/cloudflare` |
| Vercel | Node.js / Edge | ~100–300 ms | Limited | Natural Next.js fit |
| AWS App Runner | Node.js container | 5–30 s (cold) | None | Higher ops overhead |
| Fly.io | Node.js container | 1–5 s (cold) | Limited | More setup |

---

## Decision

Deploy to **Cloudflare Workers** using the `@opennextjs/cloudflare` adapter.

Configuration:
- `nodejs_compat` flag — enables Node.js APIs (required by Square SDK for `crypto`, etc.)
- `global_fetch_strictly_public` flag — Cloudflare's stricter fetch security policy
- `ASSETS` binding — serves Next.js static assets
- `WORKER_SELF_REFERENCE` service binding — required by the OpenNext adapter for self-invocation

`SQUARE_ACCESS_TOKEN` is stored as a **Worker secret** (`wrangler secret put`), injected at runtime, and never present in the bundle.

---

## Rationale

**Near-zero cold start**: Cloudflare's V8 isolate model eliminates container cold start entirely. Payment pages that hang on first load are a conversion killer.

**Edge distribution**: The Worker runs at the PoP closest to the user — lower latency for the `/api/pay` call that creates the charge.

**Cost**: The free tier (100k requests/day) is more than sufficient for a demo and early-stage production traffic.

**Security model**: Worker secrets are never in the deployment bundle, unlike environment variables on some platforms that leak into the build artifact.

**Long-term alignment**: The project roadmap includes moving to Cloudflare (see `cloudflare_migration_goal.md` in project memory).

---

## Consequences

**Positive:**
- Instant cold starts globally.
- `SQUARE_ACCESS_TOKEN` isolated as a runtime secret, not a build-time variable.
- `wrangler deploy` is a single command from CI or locally.

**Negative / trade-offs:**
- Requires the `nodejs_compat` compatibility flag — some Node.js APIs still have gaps on Workers.
- The `@opennextjs/cloudflare` build step (separate from `next build`) adds ~1–2 minutes to the deploy pipeline.
- Wrangler secrets must be set separately from `.env.local` — local dev uses `.env.local`; production uses `wrangler secret put`.
- `NEXT_PUBLIC_*` variables are baked into the bundle at build time. For multi-environment deploys (staging vs. production), separate build artifacts are needed.
- The Cloudflare dashboard does not yet auto-trigger deployments from GitHub push — a manual `npm run cf:deploy` or a custom CD step is required (tracked for future automation).
