'use client';

import type { TokenResult, VerifyBuyerResponseDetails } from '@square/web-sdk';
import { Ach, CreditCard, PaymentForm } from 'react-square-web-payments-sdk';

export default function PaymentFormClient() {
  const handleTokenize = async (
    result: TokenResult,
    _buyer?: VerifyBuyerResponseDetails | null
  ) => {
    // Narrow the discriminated union — only SuccessfulTokenResult has `.token`
    if (result.status !== 'OK') {
      alert(`Payment failed: ${result.status}`);
      return;
    }
    const response = await fetch('/api/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceId: result.token }),
    });
    alert(JSON.stringify(await response.json(), null, 2));
  };

  return (
    /**
     * Square injects PCI-compliant iframes for card/ACH input.
     * We own the wrapper styling only — not the iframes themselves.
     */
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <PaymentForm
        applicationId={process.env.NEXT_PUBLIC_SQUARE_APP_ID!}
        locationId={process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID!}
        cardTokenizeResponseReceived={handleTokenize}
      >
        {/* Credit Card iframe — Square controls the inner styling */}
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-gray-400">
            Credit or Debit Card
          </h2>
          <CreditCard />
        </section>

        <div className="my-6 flex items-center gap-3 text-xs text-gray-400">
          <span className="h-px flex-1 bg-gray-200" />
          or pay with bank account
          <span className="h-px flex-1 bg-gray-200" />
        </div>

        {/* ACH / Direct Debit — Square + Plaid handle the iframe */}
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-gray-400">
            ACH / Direct Debit
          </h2>
          <Ach
            accountHolderName="John Doe"
            redirectURI="https://example.com/"
            transactionId="54321"
          />
        </section>
      </PaymentForm>
    </div>
  );
}
