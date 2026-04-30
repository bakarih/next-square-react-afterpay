import type React from 'react';
import './globals.css';
import FeedbackButton from './components/FeedbackButton';

export const metadata = {
  title: 'Square Payments Demo',
  description: 'Demo app — Square Web Payments SDK with Afterpay/Clearpay, ACH, and Credit Card',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        {children}
        <FeedbackButton />
      </body>
    </html>
  );
}
