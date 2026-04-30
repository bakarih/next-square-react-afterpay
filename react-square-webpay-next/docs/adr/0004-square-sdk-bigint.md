# ADR 0004 — Square SDK v44 BigInt serialization

**Date:** 2026-04  
**Status:** Accepted

---

## Context

Square's Node.js SDK v44 introduced breaking API changes from v19 (the version used in the original project). One significant change: monetary amounts (`amountMoney.amount`) are typed as `bigint` in TypeScript and handled as JavaScript `BigInt` at runtime.

`BigInt` is not natively JSON-serializable:
```js
JSON.stringify(BigInt(100))  // → TypeError: Do not know how to serialize a BigInt
```

A common workaround is to patch `BigInt.prototype.toJSON`:
```js
BigInt.prototype.toJSON = function () { return this.toString(); };
```

However, the Square SDK v44 has its **own** internal BigInt serializer in `core/json.js` that uses a marker approach:

```js
// Step 1 — replacer marks BigInt values
JSON.stringify(data, (key, value) => {
  if (typeof value === 'bigint') return value.toString() + '#bigint#';
  return value;
});
// → produces: "amount_money": { "amount": "100#bigint#" }

// Step 2 — regex strips quotes and marker
preliminaryJSON.replace(/"(-?\d+)#bigint#"/g, '$1');
// → "amount_money": { "amount": 100 }   ← integer, not string
```

The global `BigInt.prototype.toJSON` patch **intercepts the SDK's replacer function**: because `JSON.stringify` calls `toJSON()` before invoking the custom replacer, the BigInt is converted to the plain string `"100"` before the SDK's replacer can attach the marker. The regex in Step 2 then has no match and the value remains `"100"` (a JSON string). Square's API receives `EXPECTED_INTEGER`.

---

## Decision

**Do not use a global `BigInt.prototype.toJSON` patch.**

Instead:
1. Pass `BigInt(100)` to `client.payments.create()` as TypeScript requires — the SDK serializes this correctly to integer `100` in the HTTP request body using its own serializer.
2. For the HTTP **response** (returning the Square `Payment` object to the browser), use a scoped `JSON.stringify` replacer that converts BigInt to string:

```typescript
const body = JSON.stringify(result, (_key, val) =>
  typeof val === 'bigint' ? val.toString() : val
);
return new Response(body, {
  headers: { 'Content-Type': 'application/json' },
});
```

This replacer only applies to serializing the outgoing response — it has no effect on the SDK's internal request serialization.

---

## Rationale

The global patch corrupts the SDK's two-phase serializer. A scoped replacer avoids this without requiring changes to the SDK or its serialization internals.

Alternative considered: cast `BigInt(100)` to `number` via `100 as unknown as bigint`. This avoids BigInt entirely in the application code, but it relies on the SDK accepting a number where its type signature says `bigint`, which is fragile and would fail type-checking without the cast.

---

## Consequences

**Positive:**
- The SDK's own serializer handles the request body correctly.
- The `Payment` response is serialized safely for the browser.
- The fix is self-contained to `app/api/pay/route.ts` — no global monkey-patching.

**Negative / trade-offs:**
- We cannot use `Response.json(result)` (no replacer support) — `new Response(JSON.stringify(result, replacer), ...)` is slightly more verbose.
- If Square adds BigInt fields to the response that should be preserved as BigInt on the client (unlikely for a browser client), the `toString()` conversion would lose that type information.
- Engineers adding code to the Route Handler must know not to re-introduce the `BigInt.prototype.toJSON` patch — this ADR and the inline comment in `route.ts` are the guardrails.
