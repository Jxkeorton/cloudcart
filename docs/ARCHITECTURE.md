# Architecture

CloudCart is a Next.js store on Azure App Service, with Azure SQL for data, Blob Storage for images,
Stripe (test mode) for payment and Auth.js for sign-in. The diagram is the final design. The grey
boxes are the Phase 6 services (Front Door, Key Vault, Application Insights, autoscale): they exist
only while the student has created them in the portal, and the app works without them.

```mermaid
flowchart LR
  User([User]) -->|HTTPS| FD[Azure Front Door<br/>Phase 6]
  FD -->|HTTPS, health probe /api/health| App[Azure App Service<br/>Linux, Node 24, Next.js<br/>2 to 4 instances]
  App -->|TLS| SQL[(Azure SQL Database)]
  App -->|upload| Blob[(Azure Blob Storage)]
  Blob -->|images, resized by the app| App
  App -->|HTTPS| Stripe[Stripe, test mode]
  Stripe -->|signed webhook| App
  App -->|OpenID Connect| Google[Google sign-in]
  GitHub[GitHub Actions] -->|build and deploy| App
  App -.->|secrets by managed identity| KV[Key Vault<br/>Phase 6]
  App -.->|telemetry| AI[Application Insights<br/>Phase 6]
  classDef later fill:#eee,stroke:#999,color:#333
  class FD,KV,AI later
```

Every instance is identical and keeps nothing on its own disk or in its own memory that another
instance would need: the session is a signed cookie, rate limits and orders are in the database, and
images are in Blob Storage. That is what lets App Service add and remove instances freely.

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
- Sign-in, registration, code entry, checkout, account deletion and data downloads are rate limited.

## Privacy and data protection

The student-facing summary is the `/privacy` page; this is how it is implemented.

| Principle | How |
|---|---|
| Collect little | Name, email, hashed password, orders and wishlist. No analytics or advertising trackers, no marketing email. Card details never reach the app (Stripe takes them) |
| Essential cookies only | The signed session cookie and Auth.js's short-lived sign-in cookies. The basket is in the browser's local storage. So no consent banner is needed, and `/privacy` says so |
| Right of access | Signed-in customers download `/api/account/export` (JSON): profile, linked providers, wishlist, orders with items, delivery details and payments. The password hash and two-step secret are left out. Limited to 10 requests an hour |
| Right to erasure | `/account/delete`. Needs the email address typed again, the password (if the account has one) and a two-step code (if on), and is rate limited. The last administrator cannot be deleted |
| What erasure does | One transaction: orders are detached from the user and their email, name and address are blanked; the user, sign-in links and wishlist are deleted. Order lines, totals, dates and payments stay, because shops must keep sales records for tax |
| Rate-limit rows | Hold only a SHA-256 of the email or address, and are cleared within a day |
| Logs | Errors are logged as kind and message only (`lib/log.ts`). Stripe session ids, keys and personal data are not logged |

Not covered: orders placed as a guest are not linked to an account, so they are neither in the download
nor removed by deletion. The privacy page tells people to contact the shop for those. A real shop would
also set a retention period for order records and sign data processing agreements with Azure and Stripe.

## Security review (Phase 7)

Every route, form and server action was read for input checks, access control, cookies, rate limits
and logging. `npm audit` reported no known vulnerabilities on 1 December 2026.

| Area | Finding | Result |
|---|---|---|
| Input checks | Checkout (zod: ids up to 30 characters, quantity 1 to 20, at most 50 lines), wishlist, registration, sign-in, admin product and stock forms and uploads are all validated on the server | Checkout ids were unbounded; now capped |
| Prices and stock | Checkout trusts only ids and quantities; price and stock come from the database | OK |
| Access control | Account pages call `requireUser`; admin pages and every admin action call `requireAdmin`; orders are looked up by id **and** user; the user id always comes from the session | OK |
| Injection | All queries go through Prisma (parameterised). No raw SQL, no `dangerouslySetInnerHTML`, no `eval` | OK |
| CSRF | Session cookie is `SameSite=Lax`; server actions only accept same-site requests; the JSON routes need a signed-in session cookie | OK |
| Cookies | Auth.js sets the session cookie `HttpOnly`, `SameSite=Lax`, and `Secure` when the site address is https (it is, on Azure and behind Front Door). Lifetime 8 hours | OK |
| Rate limits | Sign-in, registration, two-step codes were limited. Checkout (creates Stripe sessions), account deletion and data export were not | Added, 30 checkouts per 10 minutes per address, 10 deletion attempts per 15 minutes, 10 exports per hour |
| Logs | Errors were logged as whole objects, and library errors can carry request details | Replaced with `logError` (kind and message only), with a test |
| Secrets | Only in App Settings, Key Vault (Phase 6) or `.env.local`; `.env.example` has names only; Stripe keys must start `sk_test_` | OK |
| Uploads | 2 MB, type read from the file's bytes, SVG refused, random file names | OK |
| Response headers | Content security policy, HSTS, no framing, no type sniffing, strict referrer, permissions policy | OK. `unsafe-inline` scripts remain (limitations below) |
| Dependencies | `npm audit`: 0 vulnerabilities | OK |
| Account enumeration | Registration says when an email is already registered. Sign-in does not reveal it and takes the same time either way | Accepted: without email verification there is no better answer |
| Client address | `clientIp` reads the **last** `X-Forwarded-For` entry. Behind Front Door that is Front Door's address, so every visitor would share one limit | Open: Phase 6 task on the checklist, to be fixed when Front Door is added |

## Lessons learned

- **Put shared state in shared services from the start.** Choosing signed-cookie sessions and
  database-backed rate limits early meant autoscale needed no code changes.
- **Let the database enforce the rules that matter.** The `CHECK` constraint, the unique Stripe
  session id and guarded stock updates stayed correct even under simultaneous requests, which the
  integration tests prove.
- **Webhooks, not redirects, create orders.** An order created only when the customer returns would be
  lost whenever the tab closed.
- **Test the rules that mocks cannot.** Stock, duplicate payments and simultaneous requests are
  behaviours of the database, so they are tested against a real SQL Server rather than a stand-in.
- **Free tiers hide the interesting features.** Autoscale and Front Door need paid plans, so evidence
  gathering had to be planned and the resources deleted afterwards.
- **Privacy is easier designed in.** Because orders already copied names and prices, and users were
  only linked by an id, erasing a person while keeping the sales record took one small transaction.
- **Treat AI help as a drafter.** Everything it wrote was reviewed, run and tested, and the AI log
  records what it did.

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
- One region only. Add a second region behind Front Door for resilience.
- Guest orders cannot be found or erased from the website (see Privacy above). Linking them by a
  verified email address would fix that.
- No retention schedule for old orders, and no admin tool to erase a guest's data on request.
- Rate limits count per address, so people sharing one network share a limit.
