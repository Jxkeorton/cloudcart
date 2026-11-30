# CloudCart on .NET 11: rework plan

> **Not being followed.** On 30 November 2026 the decision was made to stay with the Node.js version.

Written Friday 27 November 2026. **Deployed demo: Monday 30 November. Video: Thursday 3 December.**

## 1. Decision and approach

- **New project, not a conversion.** No server code carries over, so build `assessment/cloudcart-dotnet/`
  with its own git repository. Leave `cloudcart/` (Next.js) untouched as the fallback.
- **One ASP.NET Core Razor Pages app.** Pages are rendered on the server, in one project and one
  language, with a little JavaScript for the cart and wishlist. Blazor or a separate API and front end
  would add more to learn.
- **No automated tests** in the new project. Each phase ends with manual checks instead, and the rules
  in section 4 must be checked by hand. Note that the original build plan listed passing tests in its
  definition of done: check whether your assessment brief expects them.
- **.NET 11** as requested. It is a standard-term release (10 November 2026, supported to
  14 November 2028). .NET 10, the long-term release, ends on the same date.

Before starting: confirm whether your brief or tutor actually requires .NET. If not, deploying the
finished Next.js version is the lower-risk choice.

## 2. What replaces what

| Now | .NET version |
|---|---|
| Next.js pages and React components | Razor Pages, shared layout and partial views |
| Tailwind and shadcn/ui | Bootstrap from the project template, with CloudCart colours |
| Cart in zustand | `localStorage` and one small script, sending only ids and quantities |
| Prisma and migrations | Entity Framework Core 11 (SQL Server) with new migrations |
| `users` and `accounts` tables | ASP.NET Core Identity tables |
| Auth.js, Argon2id, otplib | Identity (cookie sign-in, authenticator codes), Google authentication package |
| Rate limits table | Identity lockout (stored in SQL, shared by instances) plus the built-in rate limiter per address |
| `stripe` | `Stripe.net` |
| `@azure/storage-blob` | `Azure.Storage.Blobs` |
| Next.js image resizing | Serve images straight from Blob Storage |
| Node workflow | `dotnet publish` workflow |

**Reuse:** product images, seed data values, page wording, the table design, the Azure resource plan,
and most of `ARCHITECTURE.md` and `AZURE_SETUP.md`. There is no live data to migrate. Use a **new,
empty database**: the Prisma tables do not match.

## 3. Layout

```text
cloudcart-dotnet/
  CloudCart.csproj
  Program.cs            services, security headers, routing
  Data/                 DbContext, entities, migrations, seed
  Services/             catalogue, checkout, orders, storage
  Api/                  health, checkout, wishlist, Stripe webhook
  Pages/                shop, account, admin, Identity pages
  wwwroot/              css, js, images
  .github/workflows/    azure-deploy.yml
  docs/
```

## 4. Rules that must carry over

With no tests, tick each one after checking it by hand.

- [ ] Prices and stock come from the database, never from the browser
- [ ] Checkout refuses more than is in stock, and caps the quantity box on Stripe's page
- [ ] Only `sk_test_` Stripe keys are accepted; no secrets in code or git
- [ ] Money is stored as whole pence
- [ ] The webhook checks Stripe's signature on the raw body
- [ ] One order per Stripe session (unique index), even if the event arrives twice
- [ ] Order, lines, payment, history and stock change are saved in one transaction
- [ ] Stock is reduced only `WHERE Stock >= quantity`; otherwise the order is marked "review"
- [ ] A `CHECK` constraint stops negative stock
- [ ] Customers see only their own orders; every admin page and action requires the admin role
- [ ] With two-step sign-in on, nothing is accessible before the code, including after Google sign-in
- [ ] A Google sign-in is not merged into an existing password account with the same email
- [ ] Sign-in and code attempts are limited
- [ ] After sign-in, redirects stay on this site
- [ ] Forms and JSON requests that change data are protected against cross-site forgery
- [ ] Uploads: JPEG, PNG or WebP by content, 2 MB maximum
- [ ] Security headers on every response

## 5. Phases

### N0. Set up
- (You) Install the .NET 11 SDK from <https://dotnet.microsoft.com/download> (not on this Mac yet).
- (You) On the existing web app or a new one, keep the **.NET 11** stack, and review the plan's cost
  (P1v3 is billed while it exists).
- (Claude) Create the project, repository, `.gitignore` and example settings (names only). Keep local
  secrets in `dotnet user-secrets`.
- **Check:** the template site runs locally.

### N1. Deploy the skeleton
- Home page, shared layout, `GET /api/health`, forwarded headers, HTTPS redirect.
- Workflow: `actions/setup-dotnet`, `dotnet publish -c Release`, `azure/webapps-deploy` with the publish
  profile.
- (You) Create the GitHub repository, secret and variables; set the health check path. Leave the
  startup command empty at first (clear the Node one); if the app does not start, use
  `dotnet CloudCart.dll`.
- **Check:** the live address and `/api/health` load.

### N2. Database and catalogue
- Entities and migration: categories, products, inventory, orders, order items, status history,
  payments, wishlist, Identity. Seed the 12 products and 4 categories.
- Enable connection retry. Home, category and product pages with live stock.
- (You) Azure SQL, firewall rules, limited app user. Apply migrations with the admin login
  (`dotnet ef database update`).
- **Check:** the live site lists products; a stock change shows on refresh.

### N3. Cart, checkout, orders
- Browser cart, checkout endpoint, webhook, success page, tracking that polls, payments table.
- Card and Link. Wrap transactions in EF Core's execution strategy (required when retry is on).
- Stripe.net rejects events from a different API version by default: create the webhook with the
  library's version.
- (You) Test key and webhook.
- **Check:** a test purchase creates one order and reduces stock; resending the event changes nothing.

### N4. Sign-in
- Register, sign in, sign out, account menu, authenticator set-up with a QR code drawn locally.
- Google sign-in with `bypassTwoFactor: false`. The redirect URI becomes `/signin-google`.
- Identity hashes passwords with PBKDF2. The original plan named Argon2 or bcrypt: either accept the
  framework default and explain why, or add a bcrypt password hasher.
- Identity does not obviously encrypt authenticator keys or block reuse of a code. Check both, then add
  protection or record them as limitations.
- **Check:** register, enable codes, sign in again with password and with Google.

### N5. Wishlist and admin
- Hearts and wishlist page. Admin products, inline stock, image upload, order status.
- (You) Storage account with anonymous blob access enabled.
- **Check:** add a product with a picture, change stock, move an order, save a wishlist item.

### N6. Scaling, monitoring, security
- Data Protection keys sign the sign-in cookies. App Service shares them between instances by default
  but does not encrypt them; store them in Blob Storage protected by Key Vault, and **test sign-in with
  two instances**.
- Autoscale, Front Door, Application Insights (`Azure.Monitor.OpenTelemetry.AspNetCore`), Key Vault,
  `k6` load test.
- Privacy page, data export, account deletion.
- **Check:** the load test makes the instance count rise; screenshots saved.

### N7. Documents and video
- Rewrite `ARCHITECTURE.md`, setup guide, README, demo script and AI use log for .NET.

## 6. Settings names

Use double underscores in App Service: `ConnectionStrings__Default`, `Stripe__SecretKey`,
`Stripe__WebhookSecret`, `Google__ClientId`, `Google__ClientSecret`, `Storage__ConnectionString`,
`Storage__PublicUrl`, `Site__Url`.

## 7. Schedule and fallback

| When | Target |
|---|---|
| Fri 27 | N0, N1 |
| Sat 28 | N2, N3. **Gate A, 18:00:** live products from Azure SQL |
| Sun 29 | N4, N5. **Gate B, 18:00:** live test purchase and two-step sign-in |
| Mon 30 | N6 scaling and evidence; fixes |
| Tue 1 to Wed 2 | Privacy work, N7, practise explaining the code |
| Thu 3 | Record and submit |

**If a gate is missed, stop and deploy the Next.js version** (change the web app stack to Node 24 and
follow `AZURE_SETUP.md`). Do not move the gates.

## 8. Main risks

| Risk | Response |
|---|---|
| Little time to understand rewritten code | Keep one project and framework defaults; review after every phase |
| No automated tests | Check section 4 by hand; make small commits |
| Azure, Stripe and Google problems appear late | Deploy from N1 and configure services as each phase lands |
| Two projects confuse each other | Separate folders and repositories; only one deploys to a given web app |
