# Architecture

What is built so far (Phases 0 to 5, and autoscale and monitoring from Phase 6). Front Door is not
built; Phase 7 completes this document.

```mermaid
flowchart LR
  User([User]) -->|HTTPS| LB[App Service front end<br/>load balancer]
  LB --> App[Azure App Service, 2 to 3 instances<br/>Linux, Node 24, Next.js]
  Scale[Azure Monitor autoscale] -->|CPU rules| App
  App -->|telemetry| Insights[Application Insights<br/>and Log Analytics]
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
| Azure Key Vault | Secrets are not stored in the web app's settings. The app reads them through its own managed identity, which has a read-only role on the vault | Leaving secrets in app settings, where anyone who can open the settings can read them |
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

## Scaling and monitoring

| Part | Set-up | Why |
|---|---|---|
| Plan | Premium v3 P0v3 | The portal listed Standard as legacy; P0v3 cost slightly less per hour with 4 GB instead of 1.75 GB |
| Load balancing | App Service's built-in front end, session affinity off | Sign-in is held in a cookie, so any instance can serve any request |
| Autoscale | 2 to 3 instances. Add one when average CPU is above 70% for 5 minutes; remove one when below 30% for 10 minutes | Two survive one failing; three caps cost; the gap between 70% and 30% avoids repeated changes |
| Health check | `/api/health` on every instance each minute | A failing instance stops receiving visitors. It does not query the database, so a slow database cannot make every instance look broken |
| Monitoring | Application Insights with a Log Analytics workspace | Requests, response times and failures without changing code |
| Always On | Off except around a demonstration | It requests the home page every 5 minutes, which would keep the free database awake and use up its monthly allowance |

Application Insights is attached by Microsoft's agent, using two app settings, because the portal
button was greyed out. This option is labelled preview for Node.js.

### Load test results (1 December 2026, times in UTC)

`loadtest/shop.js` browses the home, category and product pages, and sometimes sends a checkout that
is refused. Times are measured from one computer, so they include the internet journey to Sweden.

**Run 1: up to 50 shoppers, two instances** (stopped after 9 minutes). 18,188 requests, none failed.
Average response 95 ms when quiet and about 92 ms at 50 shoppers. CPU levelled at about 35%, so
autoscale correctly did nothing.

**Run 2: up to 120 shoppers** (14 minutes). 68,344 requests, none failed. CPU reached about 80% on two
instances, and autoscale added a third at **02:20:41**.

| Period | Instances | Requests a second | Average response | Typical 95th percentile |
|---|---|---|---|---|
| Quiet, 02:10 to 02:12 | 2 | 5 | 86 ms | 113 ms |
| Full load, 02:13:20 to 02:20:40 | 2 | 104 | 188 ms | 372 ms |
| Full load, 02:21:30 to 02:23:10 | 3 | 105 | 167 ms | 270 ms |

"Typical 95th percentile" is the middle value of the figures k6 records every 10 seconds. How to read
this fairly:

- The third instance improved response times, but the period measured after it is short.
- Both periods had brief slow spikes (95th percentile up to 3.7 s before and 2.4 s after). Their cause
  was not investigated; the database is one possibility.
- The request rate stayed the same because the number of shoppers was fixed.
- After the test, autoscale returned to two instances (seen in the portal's run history).

The raw results are in [evidence](evidence/) (`06-k6-*`).

## Security so far

- Secrets are in Azure Key Vault, read by the web app through its managed identity (read-only role,
  no password or key), or in a local gitignored file. Never in code. The Application Insights
  connection string is an ordinary app setting.
- The database connection is encrypted and the app uses a user limited to reading and writing rows.
- Queries are parameterised.
- Checkout trusts only product ids and quantities from the browser.
- Only Stripe test-mode keys are accepted.
- Webhooks must carry a valid Stripe signature. Session ids are kept out of the app's own log
  messages. Application Insights records page addresses, so the confirmation page's address, which
  contains the session id, can appear there.
- Account pages need a signed-in user; admin pages need an administrator.
- Security headers: content security policy, HTTPS only (HSTS), no framing, no type guessing.
- Sign-in, registration and code entry are rate limited.
- The SQL server accepts only Azure services and has no rule for the administrator's own computer; TLS
  1.2 is the minimum.
- App Service access restrictions were demonstrated by blocking one address (403) and removing the rule.

## Front Door and rate limiting: planned, not built

Azure Front Door would add a CDN (keeping static files and images close to visitors) and a global
entry point. It has **not** been added. Requests go straight to App Service, whose built-in load
balancer shares them between the instances.

**Rate limiting suits the current set-up.** `lib/auth/request-ip.ts` takes the last address in
`X-Forwarded-For`, which is the one Azure's front end adds. With Front Door in front, that last
address would be Front Door's, so unrelated visitors would share a limit and one person's failed
sign-ins could block others.

The change we would make before adding Front Door:

1. Read the visitor's address from the `X-Azure-SocketIP` header, which Front Door takes from the
   connection itself. `X-Azure-ClientIP` and earlier `X-Forwarded-For` entries can be faked.
2. Accept traffic only from our own Front Door, using App Service access restrictions on the
   `AzureFrontDoor.Backend` service tag and our `X-Azure-FDID` value. Otherwise someone could call the
   site directly with a made-up header.
3. Test that two visitors get separate limits, then update `SITE_URL`, `AUTH_URL`, the Google redirect
   address and the Stripe webhook address.

Sources: [Front Door headers](https://learn.microsoft.com/en-us/azure/frontdoor/front-door-http-headers-protocol),
[securing the origin](https://learn.microsoft.com/en-us/azure/frontdoor/origin-security).

## Known limitations and future improvements

- No CDN yet, and rate limiting must change before Front Door is added (see above).
- The database is reachable through its public endpoint ("Allow Azure services"). Use a private
  endpoint.
- The app signs in to SQL with a password, now kept in Key Vault. A managed identity for SQL would
  remove it.
- Stock is not held during payment. Reserving it would prevent "review" orders.
- Email addresses are not verified and there is no password reset or backup codes (both need email
  or extra storage).
- A stolen session cookie works until it expires (8 hours).
- The content security policy allows inline scripts; per-request nonces would tighten it.
- Storage is accessed with an account key, now kept in Key Vault. A managed identity would remove it.
- Key Vault accepts connections from any network and has purge protection off. Rotated secrets reach
  the app after its next restart or within 24 hours.
- Products cannot be deleted (past orders refer to them), and replaced pictures are left in storage.
- Setting stock overwrites the number, so a sale at the same moment can be lost from the count.
- One region only.
