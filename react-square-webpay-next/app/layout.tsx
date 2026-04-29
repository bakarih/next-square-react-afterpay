import type React from 'react';
import '../styles/globals.css';

export const metadata = {
  title: 'Square Payments Demo',
  description: 'Demo app — Square Web Payments SDK with Afterpay/Clearpay, ACH, and Credit Card',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
