/**
 * Unit tests for app/api/pay/route.ts
 *
 * Strategy: mock the `square` module so no real network calls are made.
 * We test the Route Handler's logic — correct status codes, JSON shape,
 * and that payments.create is called with the right args.
 */

// ── Mocks (must be declared before any imports that use them) ───────────────

const mockCreate = jest.fn();

jest.mock('square', () => ({
  SquareClient: jest.fn(() => ({
    payments: { create: mockCreate },
  })),
  SquareEnvironment: { Sandbox: 'https://connect.squareupsandbox.com' },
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

  it('calls payments.create with the sourceId from the request body', async () => {
    mockCreate.mockResolvedValueOnce({ payment: { id: 'pay_123', status: 'COMPLETED' } });

    await POST(makeRequest({ sourceId: 'tok_abc' }));

    expect(mockCreate).toHaveBeenCalledTimes(1);
    const [args] = mockCreate.mock.calls;
    expect(args[0]).toMatchObject({
      sourceId: 'tok_abc',
      amountMoney: { currency: 'USD', amount: BigInt(100) },
    });
    expect(typeof args[0].idempotencyKey).toBe('string');
  });

  it('returns 200 with the payment result on success', async () => {
    const paymentResult = { payment: { id: 'pay_123', status: 'COMPLETED' } };
    mockCreate.mockResolvedValueOnce(paymentResult);

    const response = await POST(makeRequest({ sourceId: 'tok_abc' }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual(paymentResult);
  });

  it('uses a unique idempotencyKey on each call', async () => {
    mockCreate.mockResolvedValue({ payment: {} });

    await POST(makeRequest({ sourceId: 'tok_1' }));
    await POST(makeRequest({ sourceId: 'tok_2' }));

    const [first, second] = mockCreate.mock.calls;
    expect(first[0].idempotencyKey).not.toBe(second[0].idempotencyKey);
  });

  it('returns 500 with an error message when Square SDK throws', async () => {
    mockCreate.mockRejectedValueOnce(new Error('Square API error'));

    const response = await POST(makeRequest({ sourceId: 'bad_tok' }));
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.error).toContain('Square API error');
  });
});
