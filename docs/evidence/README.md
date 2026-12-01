# Evidence

Screenshots and results for the presentation. Before saving a screenshot, crop or blur subscription
IDs, email addresses and any key or password. Never use **Show values** while capturing.

## Phase 1: skeleton deployed

| File name | What to capture | Caption (fill in) |
|---|---|---|
| `01-resource-group.png` | `cloudcart-rg` showing the plan and web app | |
| `01-plan.png` | App Service plan showing its pricing tier and region | |
| `01-live-site.png` | The home page with the `https://` address visible | |
| `01-health-check.png` | Health check enabled with path `/api/health` | |
| `01-github-actions.png` | A successful "Deploy to Azure" run | |

## Phase 2: Azure SQL

| File name | What to capture | Caption (fill in) |
|---|---|---|
| `02-sql-database.png` | The database overview showing tier and region | |
| `02-sql-firewall.png` | Server networking rules (blur your IP address) | |
| `02-sql-tables.png` | Query editor listing the tables | |
| `02-live-stock.png` | The same product page before and after a stock change | |

## Phase 3: orders and payments

| File name | What to capture | Caption (fill in) |
|---|---|---|
| `03-stripe-checkout.png` | Stripe test checkout showing card and Link | |
| `03-webhook-delivery.png` | A 200 delivery in Stripe (hide the signing secret) | |
| `03-order-tracking.png` | The tracking timeline part-way through | |
| `03-payments-table.png` | Payments page showing two methods | |

## Phase 4: sign-in and security

| File name | What to capture | Caption (fill in) |
|---|---|---|
| `04-google-signin.png` | The Google consent screen for CloudCart | |
| `04-mfa-setup.png` | The set-up screen (cover the QR code and key) | |
| `04-mfa-prompt.png` | The code prompt at sign-in | |
| `04-security-headers.png` | Response headers in the browser's developer tools | |

## Phase 5: wishlist and admin

| File name | What to capture | Caption (fill in) |
|---|---|---|
| `05-wishlist.png` | The wishlist page with saved products | |
| `05-admin-stock.png` | Editing stock, then the product page showing it | |
| `05-blob-container.png` | Uploaded images in the container (no keys visible) | |
| `05-admin-orders.png` | Moving an order along, with the tracking page | |

## Phase 6: scaling and monitoring

| File name | What to capture | Caption (fill in) |
|---|---|---|
| `06-autoscale-rules.png` | The two rules and the 2 to 3 instance limits | |
| `06-run-history.png` | Instance count going 2 to 3 (02:20 on 1 December) and back, with the events | |
| `06-cpu.png` | Plan CPU Percentage passing 70% during the second load test | |
| `06-health-instances.png` | Health check with healthy instances | |
| `06-insights-performance.png` | Application Insights Performance, set to the test's time range | |
| `06-insights-failures.png` | Failures (the refused checkouts are expected) | |
| `06-dashboard.png` | The CloudCart monitoring dashboard | |
| `06-k6-chart.png` | k6 request rate and response time across the second run | |

Already saved by k6: `06-k6-summary.txt` and `06-k6-report.html` (50 shoppers),
`06-k6-run2-summary.txt` and `06-k6-run2-report.html` (120 shoppers).

## Phase 6: security controls

| File name | What to capture | Caption (fill in) |
|---|---|---|
| `06-sql-networking.png` | Selected networks, Azure services ticked, no rule for your own computer (cover addresses) | |
| `06-access-restriction.png` | The rules list with the deny rule | |
| `06-access-restriction-403.png` | The 403 Forbidden page | |
| `06-keyvault-secrets.png` | The vault's secret names (no values) | |
| `06-keyvault-role.png` | The role assignment: the web app with Key Vault Secrets User | |
| `06-app-settings-references.png` | App settings with the Key vault source and green ticks (values hidden) | |

## Phase 7: privacy and security

| File name | What to capture | Caption (fill in) |
|---|---|---|
| `07-privacy-page.png` | The `/privacy` page with the data table | |
| `07-data-export.png` | The downloaded JSON (blur your email and address) | |
| `07-delete-account.png` | The delete confirmation page, then the home page notice | |
| `07-npm-audit.png` | `npm audit` reporting 0 vulnerabilities | |
