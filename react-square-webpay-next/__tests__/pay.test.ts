/**
 * Unit tests for app/api/pay/route.ts
 *
 * Strategy: mock the `square` module so no real network calls are made.
 * We test the Route Handler's logic — correct status codes, JSON shape,
 * and that createPayment is called with the right args.
 */

// ── Mocks (must be declared before any imports that use them) ───────────────

const mockCreatePayment = jest.fn();

jest.mock('square', () => ({
  Client: jest.fn(() => ({
    paymentsApi: { createPayment: mockCreatePayment },
  })),
  Environment: { Sandbox: 'sandbox' },
}));

// ── Subject under test ───────────────────────────────────────────────────────

import { POST } from '../app/api/pay/route';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeRequest(body: unknown): Request {
  return new Request('http://localhost/api/pay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('POST /api/pay', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls createPayment with the sourceId from the request body', async () => {
    mockCreatePayment.mockResolvedValueOnce({
      result: { payment: { id: 'pay_123', status: 'COMPLETED' } },
    });

    await POST(makeRequest({ sourceId: 'tok_abc' }));

    expect(mockCreatePayment).toHaveBeenCalledTimes(1);
    const [args] = mockCreatePayment.mock.calls;
    expect(args[0]).toMatchObject({
      sourceId: 'tok_abc',
      amountMoney: { currency: 'USD', amount: BigInt(100) },
    });
    expect(typeof args[0].idempotencyKey).toBe('string');
  });

  it('returns 200 with the payment result on success', async () => {
    const paymentResult = { payment: { id: 'pay_123', status: 'COMPLETED' } };
    mockCreatePayment.mockResolvedValueOnce({ result: paymentResult });

    const response = await POST(makeRequest({ sourceId: 'tok_abc' }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual(paymentResult);
  });

  it('uses a unique idempotencyKey on each call', async () => {
    mockCreatePayment.mockResolvedValue({ result: {} });

    await POST(makeRequest({ sourceId: 'tok_1' }));
    await POST(makeRequest({ sourceId: 'tok_2' }));

    const [first, second] = mockCreatePayment.mock.calls;
    expect(first[0].idempotencyKey).not.toBe(second[0].idempotencyKey);
  });

  it('propagates Square SDK errors as unhandled rejections (callers handle them)', async () => {
    mockCreatePayment.mockRejectedValueOnce(new Error('Square API error'));

    await expect(POST(makeRequest({ sourceId: 'bad_tok' }))).rejects.toThrow(
      'Square API error'
    );
  });
});
