# Architecture

What is built so far (Phases 0 to 5). Phase 6 adds Front Door, autoscale, Key Vault and
Application Insights; Phase 7 completes this document.

```mermaid
flowchart LR
  User([User]) -->|HTTPS| App[Azure App Service<br/>Linux, Node 24, Next.js]
  App -->|TLS| SQL[(Azure SQL Database)]
  App -->|upload| Blob[(Azure Blob Storage)]
  Blob -->|images, resized by the app| App
  App -->|HTTPS| Stripe[Stripe, test mode]
  Stripe -->|signed webhook| App
  App -->|OpenID Connect| Google[Google sign-in]
  GitHub[GitHub Actions] -->|build and deploy| App
```

## Why these services

| Service | Reason | Alternative considered |
|---|---|---|
| App Service | Managed platform: no operating system patching, built-in HTTPS, health checks, autoscale and deployment slots | Virtual machines (more to manage); AKS (more than this app needs) |
| Azure SQL Database | Managed relational database. Orders, items, stock and payments are related records that need transactions | Cosmos DB: suits very large, loosely structured data, but weaker fit for joins and multi-table transactions |
| Blob Storage | Cheap object storage that every instance shares and that survives deployments | The web server's own disk: not shared between instances |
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
- **Order privacy**: signed-in customers see only their own orders. Guests can buy, and see their
  order on the confirmation page.
- **Tested** against a real SQL Server in `tests/integration`, including simultaneous requests.

Expired checkouts are only logged: no stock was held, so there is nothing to undo.

## Sign-in

| Choice | Reason |
|---|---|
| Auth.js, sessions in an encrypted cookie (JWT) | Any instance can read the session, so scaling out needs no shared session store |
| Argon2id password hashes | Deliberately slow to guess if the database leaks |
| Google OAuth with PKCE | Customers need no new password; the app never sees their Google password |
| Authenticator app codes (TOTP) | A stolen password alone is not enough. Works for password and Google sign-in |
| Rate limits stored in Azure SQL | Shared by all instances, unlike a counter in one server's memory |

- Until a two-step code is entered, a signed-in session gives access to nothing.
- Each code works once. Two-step secrets are encrypted (AES-256-GCM) with a key kept outside the
  database.
- Admin rights are read from the database on every request.
- A Google sign-in is never merged into an existing password account, because registration does not
  verify email addresses and that would allow account takeover.

Auth.js v5 is still labelled beta and its maintainers now suggest Better Auth for new projects. It was
kept for its database-free sessions; moving is a possible future step.

## Catalogue management and wishlist

- Administrators add and edit products, change stock in the table and move orders along. Every action
  checks for an administrator on the server, not only the page that shows the button.
- Stock changes appear on the next page load, because shop pages are not cached.
- Uploads are limited to 2 MB JPEG, PNG or WebP, identified by their contents. SVG is refused because
  it can carry scripts. Each upload gets a new random name, so it can be cached for a year.
- Next.js resizes pictures and only accepts them from the one configured storage address.
- An order status can only move one step at a time, even if two administrators click together.
- Wishlists use the signed-in user's id from the session, never one sent by the browser.

## Security so far

- Secrets are App Settings or a local gitignored file, never in code.
- The database connection is encrypted and the app uses a user limited to reading and writing rows.
- Queries are parameterised.
- Checkout trusts only product ids and quantities from the browser.
- Only Stripe test-mode keys are accepted.
- Webhooks must carry a valid Stripe signature. Session ids are kept out of the logs.
- Account pages need a signed-in user; admin pages need an administrator.
- Security headers: content security policy, HTTPS only (HSTS), no framing, no type guessing.
- Sign-in, registration and code entry are rate limited.

## Known limitations and future improvements

- The database is reachable through its public endpoint ("Allow Azure services"). Use a private
  endpoint.
- The app signs in to SQL with a password. A managed identity would remove it.
- Stock is not held during payment. Reserving it would prevent "review" orders.
- Email addresses are not verified and there is no password reset or backup codes (both need email
  or extra storage).
- A stolen session cookie works until it expires (8 hours).
- The content security policy allows inline scripts; per-request nonces would tighten it.
- Storage is accessed with an account key. A managed identity would remove it.
- Products cannot be deleted (past orders refer to them), and replaced pictures are left in storage.
- Setting stock overwrites the number, so a sale at the same moment can be lost from the count.
- One region only.
