import type { CreatePaymentResponse } from 'square';
import { SquareClient, SquareEnvironment } from 'square';
import { randomUUID } from 'crypto';

const client = new SquareClient({
  token: process.env.SQUARE_ACCESS_TOKEN,
  environment: SquareEnvironment.Sandbox,
});

export async function POST(request: Request) {
  try {
    const { sourceId } = (await request.json()) as { sourceId: string };

    const result: CreatePaymentResponse = await client.payments.create({
      idempotencyKey: randomUUID(),
      sourceId,
      amountMoney: {
        currency: 'USD',
        amount: BigInt(100),
      },
    });

    // The Square SDK v44 returns BigInt for large integers (e.g. amounts).
    // JSON.stringify throws on BigInt by default, so we use a custom replacer
    // that converts them to strings. We must NOT use Response.json() here —
    // it has no replacer and would throw.
    // NOTE: do NOT add a global BigInt.prototype.toJSON patch; it would
    // corrupt the SDK's own request serializer (core/json.js).
    const body = JSON.stringify(result, (_key, val) =>
      typeof val === 'bigint' ? val.toString() : val
    );
    return new Response(body, {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[/api/pay] error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
