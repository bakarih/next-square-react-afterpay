import type { NextApiRequest, NextApiResponse } from 'next';
import type { ApiResponse, CreatePaymentResponse } from 'square';
import { Client, Environment } from 'square';
import { randomUUID } from 'crypto';

// BigInt isn't JSON-serialisable by default; patch it once at module load.
(BigInt.prototype as unknown as Record<string, unknown>).toJSON = function () {
  return this.toString();
};

const { paymentsApi } = new Client({
  accessToken: process.env.SQUARE_ACCESS_TOKEN,
  environment: Environment.Sandbox,
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CreatePaymentResponse | { error: string }>
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { sourceId } = req.body as { sourceId: string };

  const response: ApiResponse<CreatePaymentResponse> =
    await paymentsApi.createPayment({
      idempotencyKey: randomUUID(),
      sourceId,
      amountMoney: {
        currency: 'USD',
        amount: BigInt(100),
      },
    });

  res.status(200).json(response.result);
}
