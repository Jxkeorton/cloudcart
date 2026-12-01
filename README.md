# CloudCart

A demonstration e-commerce store built for the DAT6007 Cloud Computing Deployment coursework,
designed to be deployed on **Microsoft Azure**. Payments use Stripe **test mode** only.

## Status

| Phase | Scope | State |
|---|---|---|
| 0 | Project set up: storefront, cart, checkout, health check | Done |
| 1 | Deploy to Azure App Service with CI/CD | Files ready; Azure and GitHub setup still to do |
| 2 | Azure SQL data layer | Code done and tested locally; Azure database still to create |
| 3 | Orders, Stripe webhook, order tracking | Code done and tested locally; not yet tried with a Stripe test key |
| 4 | Sign-in with MFA and Google OAuth | Code done and tested locally; Google not yet configured |
| 5 | Wishlist and admin | Code done and tested locally; Azure storage still to create |
| 6 | Front Door, autoscale, monitoring, load test | Not started |
| 7 | Security, GDPR and documentation | Code and documents done; checking against the brief and evidence still to do |

The catalogue is stored in SQL Server (Azure SQL when deployed).

## Documents

| File | What it is |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Design, security review, privacy design, lessons learned, future work |
| [docs/AZURE_SETUP.md](docs/AZURE_SETUP.md) | Portal and GitHub steps |
| [docs/CHECKLIST.md](docs/CHECKLIST.md) | What is left to do |
| [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) | A 10 to 15 minute demo plan |
| [docs/AI_USE_LOG.md](docs/AI_USE_LOG.md) | What the AI assistant did, and the draft acknowledgement statement |
| [docs/evidence/README.md](docs/evidence/README.md) | Screenshots to capture |

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, zustand, zod, Stripe,
Prisma 7 with SQL Server, Vitest and Playwright. Node 24.

## Run it

```bash
npm install
cp .env.example .env.local   # then set DATABASE_URL, AUTH_SECRET, MFA_ENCRYPTION_KEY and your Stripe test key
npm run db:deploy            # create the tables
npm run db:seed              # add the sample products
npm run dev                  # http://localhost:3000
```

The site needs a database. Only checkout needs a Stripe key.

### A local database

With Docker running, start SQL Server (choose your own password; by running it you accept
Microsoft's SQL Server licence for the free Developer edition):

```bash
docker run -d --name cloudcart-sql --platform linux/amd64 -e ACCEPT_EULA=Y -e MSSQL_PID=Developer -e MSSQL_SA_PASSWORD='<password>' -p 127.0.0.1:14333:1433 mcr.microsoft.com/mssql/server:2022-latest
```

Then in `.env.local`:

```text
DATABASE_URL="sqlserver://localhost:14333;database=cloudcart;user=sa;password=<password>;encrypt=true;trustServerCertificate=true"
```

Later, start it again with `docker start cloudcart-sql`.

### Local image storage

[Azurite](https://learn.microsoft.com/en-us/azure/storage/common/storage-use-azurite) imitates Azure
Blob Storage. Start it (later, `docker start cloudcart-azurite`):

```bash
docker run -d --name cloudcart-azurite -p 127.0.0.1:10000:10000 mcr.microsoft.com/azure-storage/azurite azurite-blob --blobHost 0.0.0.0 --skipApiVersionCheck
```

and add to `.env.local`:

```text
AZURE_STORAGE_CONNECTION_STRING="UseDevelopmentStorage=true"
IMAGE_BASE_URL="http://127.0.0.1:10000/devstoreaccount1/product-images"
```

### Changing the database design

Edit `prisma/schema.prisma`, then run `npx prisma migrate dev --name <what-changed>` against the local
database. Commit the new folder in `prisma/migrations`.

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | SQL Server connection string (see `.env.example`) |
| `STRIPE_SECRET_KEY` | for checkout | Test-mode key only; the app refuses anything not starting `sk_test_` |
| `STRIPE_WEBHOOK_SECRET` | for orders | Signing secret used to check Stripe's webhooks |
| `STRIPE_AUTOMATIC_TAX` | no | `true` only if Stripe Tax is set up in test mode |
| `AZURE_STORAGE_CONNECTION_STRING` | for uploads | Blob Storage connection string |
| `IMAGE_BASE_URL` | for uploads | Public address of the image container; read at **build** time |
| `AUTH_SECRET` | yes | Protects session cookies (`openssl rand -base64 32`) |
| `MFA_ENCRYPTION_KEY` | for two-step sign-in | A different 32 byte base64 value |
| `AUTH_URL` | on Azure | Public address of the site |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | no | Enables Google sign-in |
| `STRIPE_SHIPPING_RATE_ID` | no | Test-mode shipping rate added to checkout |
| `SITE_URL` | on Azure | Public address, used for Stripe return URLs and the sitemap |

## Test

```bash
npm run typecheck
npm run lint
npm test                              # unit tests
npm run test:integration              # order and stock rules, on a local database only
npm run build && npm run test:e2e     # browser tests: needs a seeded database and the installed Chrome
# `npm start` runs the production build locally; for Google sign-in there, set AUTH_URL=http://localhost:3000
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

- **Pages** (`app/(shop)`) are rendered on each request and read the catalogue through the data layer
  in `lib/db`, so stock is always current.
- **Cart** (`lib/cart-store.ts`) is saved in the browser. Quantities are limited to 1 to 20.
- **Checkout** (`app/api/checkout/route.ts`) accepts only product ids and quantities. Names, prices and
  stock are looked up in the database, so an edited cart cannot change what is charged or buy more than
  is in stock.
- **Confirmation** (`app/(shop)/success`) asks Stripe whether the session is paid before confirming.
- **Orders** are saved by the Stripe webhook (`app/api/stripe/webhook/route.ts`) in one database
  transaction that also reduces stock (`lib/db/orders.ts`).
- **Tracking** (`/account/orders`) shows this browser's orders and refreshes itself.
  `npm run order:advance` moves an order to its next step.
- **Sign-in** (`auth.ts`, `lib/auth`) supports email and password or Google, with optional two-step
  codes. `npm run user -- make-admin <email>` grants admin access.
- **Wishlist** (`/wishlist`, `/api/wishlist`) is per account.
- **Admin** (`/admin`) manages products, stock, images (`lib/storage.ts`) and order status.
- **Privacy** (`/privacy`) lists what is collected and why. Signed-in customers can download their
  data (`/api/account/export`) and delete their account (`/account/delete`); orders are kept for
  accounting with the name, email and address removed (`lib/db/account.ts`).
- **Health check** (`GET /api/health`) is used by Azure to decide whether an instance is healthy.
