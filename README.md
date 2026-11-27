# CloudCart

A demonstration e-commerce store built for the DAT6007 Cloud Computing Deployment coursework,
designed to be deployed on **Microsoft Azure**. Payments use Stripe **test mode** only.

## Status

| Phase | Scope | State |
|---|---|---|
| 0 | Project set up: storefront, cart, checkout, health check | Done |
| 1 | Deploy to Azure App Service with CI/CD | Files ready; Azure and GitHub setup still to do |
| 2 | Azure SQL data layer | Not started |
| 3 | Orders, Stripe webhook, order tracking | Not started |
| 4 | Sign-in with MFA and Google OAuth | Not started |
| 5 | Wishlist and admin | Not started |
| 6 | Front Door, autoscale, monitoring, load test | Not started |
| 7 | Security, GDPR and documentation | Not started |

The catalogue is currently sample data (`lib/db/sample-data.ts`) until Phase 2.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, zustand, zod, Stripe,
Vitest and Playwright. Node 24.

## Run it

```bash
npm install
cp .env.example .env.local   # then add your Stripe test key
npm run dev                  # http://localhost:3000
```

The site works without a Stripe key; only checkout needs one.

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `STRIPE_SECRET_KEY` | for checkout | Test-mode key only; the app refuses anything not starting `sk_test_` |
| `STRIPE_SHIPPING_RATE_ID` | no | Test-mode shipping rate added to checkout |
| `SITE_URL` | on Azure | Public address, used for Stripe return URLs and the sitemap |

## Test

```bash
npm run typecheck
npm run lint
npm test                              # unit tests
npm run build && npm run test:e2e     # browser tests, using the installed Chrome
BASE_URL=https://<app>.azurewebsites.net npm run test:e2e   # against a deployed site
```

## Production build

`npm run build` creates a self-contained server in `.next/standalone` (static files and `public/`
are copied in automatically). `npm start` runs it locally; on Azure the startup command is
`HOSTNAME=0.0.0.0 node server.js` from inside that folder.

## Deploy

Pushing to `main` runs `.github/workflows/azure-deploy.yml`, which type-checks, lints, tests, builds
and deploys to Azure App Service. One-time portal and GitHub steps are in
[docs/AZURE_SETUP.md](docs/AZURE_SETUP.md).

## How it works

- **Pages** (`app/(shop)`) read the catalogue through the data layer in `lib/db`.
- **Cart** (`lib/cart-store.ts`) is saved in the browser. Quantities are limited to 1 to 20.
- **Checkout** (`app/api/checkout/route.ts`) accepts only product ids and quantities. Names, prices and
  availability are looked up on the server, so an edited cart cannot change what is charged.
- **Confirmation** (`app/(shop)/success`) asks Stripe whether the session is paid before confirming.
- **Health check** (`GET /api/health`) is used by Azure to decide whether an instance is healthy.
