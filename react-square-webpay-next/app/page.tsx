import PaymentFormClient from './components/PaymentFormClient';

export default function Page() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <h1 className="mb-2 text-center text-3xl font-bold tracking-tight text-gray-900">
          Square Payments Demo
        </h1>
        <p className="mb-8 text-center text-sm text-gray-500">
          Sandbox mode — no real charges. Use{' '}
          <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-xs">
            4111 1111 1111 1111
          </code>{' '}
          as a test card.
        </p>

        <PaymentFormClient />
      </div>
    </main>
  );
}
