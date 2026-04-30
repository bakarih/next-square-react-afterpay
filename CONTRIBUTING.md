# Contributing to next-square-react-afterpay

Thanks for your interest in contributing! This is an open demo of Square's Web Payments SDK on Next.js 16 + Cloudflare Workers, and community improvements are welcome.

## Ways to Contribute

### Share Feedback (No Code Required)
The most useful contribution is your experience — whether you're a developer integrating Square, a QSR operator evaluating BNPL, or someone learning the stack.

**[Leave Feedback →](https://github.com/bakarih/next-square-react-afterpay/issues/new?template=feedback.yml)**

### Report Bugs
Found something broken?

**[Report a Bug →](https://github.com/bakarih/next-square-react-afterpay/issues/new?template=bug_report.yml)**

### Suggest Features
Have an idea?

**[Suggest a Feature →](https://github.com/bakarih/next-square-react-afterpay/issues/new?template=feature_request.yml)**

### Contribute Code

1. Fork the repo
2. Create a branch off `main`
3. Make your changes with tests
4. Open a PR targeting `main` with a clear description

#### Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 6 (strict mode) |
| Styling | Tailwind CSS v4 |
| Payments | Square Web Payments SDK + `react-square-web-payments-sdk` v3 |
| Server SDK | `square` Node.js SDK v44 |
| Hosting | Cloudflare Workers (`@opennextjs/cloudflare`) |
| Unit tests | Jest 29 + ts-jest |
| E2E tests | Playwright |

#### Development Setup

```bash
git clone https://github.com/bakarih/next-square-react-afterpay.git
cd next-square-react-afterpay/react-square-webpay-next
npm install

# Add your Square sandbox credentials
cp .env.local.example .env.local
# Edit .env.local with your SQUARE_ACCESS_TOKEN, NEXT_PUBLIC_SQUARE_APP_ID,
# and NEXT_PUBLIC_SQUARE_LOCATION_ID from developer.squareup.com

npm run dev   # http://localhost:3000
```

#### Running Tests

```bash
npm test                  # Jest unit tests
npm run test:coverage     # Jest with coverage report
npm run test:e2e          # Playwright E2E against live URL
npm run test:e2e:headed   # Playwright with visible browser
npm run lint              # ESLint
npx tsc --noEmit          # TypeScript type-check
```

#### Cloudflare Workers (local preview)

```bash
npm run cf:preview   # Build + local Wrangler dev server
npm run cf:deploy    # Build + deploy to Cloudflare Workers
```

> **Note:** `SQUARE_ACCESS_TOKEN` must be set as a Wrangler secret for the deployed Worker:
> ```bash
> npx wrangler secret put SQUARE_ACCESS_TOKEN
> ```

#### Branching Conventions

```
main (production)
 ├── feature/<description>   ← new functionality
 ├── fix/<description>       ← bug fixes
 └── docs/<description>      ← documentation changes
```

**Commit message format:**
- `feat:` — new feature
- `fix:` — bug fix
- `docs:` — documentation only
- `refactor:` — code improvement with no behaviour change
- `test:` — adding or updating tests

#### PR Guidelines

- One feature or fix per PR
- Include or update tests for any changed behaviour
- Run `npm test` and `npx tsc --noEmit` before submitting
- Write a clear PR description explaining the *why*
- All PRs target `main`

## Code of Conduct

Be kind. Be constructive.

## Questions?

Open an issue or reach out to [@bakariholmes](https://linkedin.com/in/bakariholmes) on LinkedIn.
