# Architecture

What is built so far (Phases 0 to 3). Phase 6 adds Front Door, autoscale, Key Vault and
Application Insights; Phase 7 completes this document.

```mermaid
flowchart LR
  User([User]) -->|HTTPS| App[Azure App Service<br/>Linux, Node 24, Next.js]
  App -->|TLS| SQL[(Azure SQL Database)]
  App -->|HTTPS| Stripe[Stripe, test mode]
  Stripe -->|signed webhook| App
  GitHub[GitHub Actions] -->|build and deploy| App
```

## Why these services

| Service | Reason | Alternative considered |
|---|---|---|
| App Service | Managed platform: no operating system patching, built-in HTTPS, health checks, autoscale and deployment slots | Virtual machines (more to manage); AKS (more than this app needs) |
| Azure SQL Database | Managed relational database. Orders, items, stock and payments are related records that need transactions | Cosmos DB: suits very large, loosely structured data, but weaker fit for joins and multi-table transactions |
| GitHub Actions | Repeatable, checked deployments | Deploying from a laptop |
| Prisma | Typed, parameterised queries and migration scripts kept in git | The `mssql` package with hand-written SQL and our own migration runner |

## Data design

Defined in `prisma/schema.prisma`; the SQL that runs is in `prisma/migrations`.

- **Catalogue**: `categories`, `products`, `inventory`.
- **Sales**: `orders`, `order_items`, `order_status_history`, `payments` (used from Phase 3).
- **People**: `users`, `accounts`, `wishlist_items` (used from Phases 4 and 5).

Decisions:

- Money is stored as whole pence, avoiding floating point rounding.
- `inventory` is separate from `products` because it changes much more often.
- A `CHECK` constraint stops stock going negative whatever the application does.
- Order lines copy the product name and price, so editing a product does not change past orders.
- No card details are stored.

## Keeping stock current

Shop pages are rendered on every request and nothing caches product data, so every instance shows the
same, current stock. The cost is a database query per page view. A shared cache (Azure Cache for
Redis) is the usual next step if traffic grows.

Checkout reads price and stock from the database and refuses a quantity larger than the stock. This
does **not** reserve stock: two people can both start checkout for the last item. Phase 3 reduces stock
with a guarded update when payment completes and flags any oversold order.

## Payment and order flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as App Service
  participant S as Stripe
  participant D as Azure SQL
  B->>A: checkout (product ids and quantities)
  A->>D: read price and stock
  A->>S: create Checkout Session
  B->>S: pay on Stripe's page
  S->>A: signed webhook
  A->>S: fetch what was paid
  A->>D: one transaction: order, items, payment, history, stock
  B->>A: confirmation and tracking (refreshes every few seconds)
```

- **Stripe takes the card details**, so they never touch this app or its database.
- **The webhook saves the order**, so it works even if the customer closes the tab.
- **Signature check**: requests not signed by Stripe are rejected.
- **Exactly one order per payment**: `stripe_session_id` is unique, so a repeated or simultaneous
  delivery rolls back, including its stock change.
- **No overselling**: stock is reduced with a guarded update (`where stock >= quantity`). If it fails,
  the order is saved and marked "review", because the money has been taken.
- **Retries**: if saving fails, the app replies with an error and Stripe sends the event again.
- **Tracking** uses polling: simple, and it works with any number of instances.
- **Order privacy** before sign-in: an httpOnly cookie holds the browser's own checkout ids.
- **Tested** against a real SQL Server in `tests/integration`, including simultaneous requests.

Expired checkouts are only logged: no stock was held, so there is nothing to undo.

## Security so far

- Secrets are App Settings or a local gitignored file, never in code.
- The database connection is encrypted and the app uses a user limited to reading and writing rows.
- Queries are parameterised.
- Checkout trusts only product ids and quantities from the browser.
- Only Stripe test-mode keys are accepted.
- Webhooks must carry a valid Stripe signature. Session ids are kept out of the logs.
- The payments page is switched off unless deliberately enabled; admin sign-in replaces this in Phase 4.

## Known limitations and future improvements

- The database is reachable through its public endpoint ("Allow Azure services"). Use a private
  endpoint.
- The app signs in to SQL with a password. A managed identity would remove it.
- Stock is not held during payment. Reserving it would prevent "review" orders.
- Order history is tied to one browser until accounts exist.
- One region only.
