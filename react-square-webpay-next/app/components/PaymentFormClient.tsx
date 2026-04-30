'use client';

import type { TokenResult, VerifyBuyerResponseDetails } from '@square/web-sdk';
import { Ach, CreditCard, PaymentForm } from 'react-square-web-payments-sdk';

export default function PaymentFormClient() {
  const handleTokenize = async (
    token: TokenResult,
    _buyer?: VerifyBuyerResponseDetails | null
  ) => {
    const response = await fetch('/api/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceId: token.token }),
    });
    alert(JSON.stringify(await response.json(), null, 2));
  };

  return (
    <PaymentForm
      applicationId={process.env.NEXT_PUBLIC_SQUARE_APP_ID!}
      locationId={process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID!}
      cardTokenizeResponseReceived={handleTokenize}
    >
      <CreditCard />
      <p />
      <Ach
        accountHolderName="John Doe"
        redirectURI="https://example.com/"
        transactionId="54321"
      />
    </PaymentForm>
  );
}
