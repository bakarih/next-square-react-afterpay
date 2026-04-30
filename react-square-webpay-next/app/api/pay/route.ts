import type { CreatePaymentResponse } from 'square';
import { SquareClient, SquareEnvironment } from 'square';
import { randomUUID } from 'crypto';

// bigint isn't JSON-serialisable by default; patch it once at module load.
(BigInt.prototype as unknown as Record<string, unknown>).toJSON = function () {
  return this.toString();
};

const client = new SquareClient({
  token: process.env.SQUARE_ACCESS_TOKEN,
  environment: SquareEnvironment.Sandbox,
});

export async function POST(request: Request) {
  const { sourceId } = (await request.json()) as { sourceId: string };

  const result: CreatePaymentResponse = await client.payments.create({
    idempotencyKey: randomUUID(),
    sourceId,
    amountMoney: {
      currency: 'USD',
      amount: BigInt(100),
    },
  });

  return Response.json(result);
}
