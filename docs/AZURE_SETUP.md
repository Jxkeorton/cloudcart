# Azure setup

Steps you do yourself in the Azure portal and on GitHub. Never paste a key, password or publish
profile into the code, a commit or a chat.

Menu names were checked against Microsoft Learn on 27 November 2026. The portal changes often, so if a
label differs, use the search box at the top of the app's menu.

## Why these choices

| Choice | Reason |
|---|---|
| App Service (Web App) | Managed platform: Azure patches the operating system and runtime, and gives HTTPS, health checks and scaling without managing servers |
| Linux with Node 24 LTS | Matches the version the app is built and tested with |
| Standard S1 plan | Autoscale (Phase 6) is not available on Free or Basic |
| UK South | Close to the users, and keeps data in the UK |
| GitHub Actions | Every push is checked, built and deployed the same way |

## Cost warning

An S1 plan is billed for as long as it exists, **even if the web app is stopped**. Check the price
shown when you pick the plan, compare it with your remaining credit, and delete the resource group
once marking is finished. A budget alert (**Cost Management > Budgets**) is worth adding.

## 1. Create the resource group, plan and web app

1. Sign in to <https://portal.azure.com>, then open
   <https://portal.azure.com/#create/Microsoft.WebSite> (Create Web App).
2. On the **Basics** tab:
   - **Subscription**: yours.
   - **Resource group**: **Create new**, named `cloudcart-rg`.
   - **Name**: something unique, for example `cloudcart-<your initials>`.
   - **Publish**: **Code**.
   - **Runtime stack**: **Node 24 LTS**.
   - **Operating System**: **Linux**.
   - **Region**: **UK South**.
   - **App Service plan**: **Create new**, named `cloudcart-plan`.
   - **Pricing plan**: **Standard S1** (use **Explore pricing plans** if it is not listed).
3. If there is a **Deployment** tab, leave GitHub continuous deployment **off**: this repository
   already has its own workflow. Application Insights can stay off until Phase 6.
4. **Review + create**, then **Create**, then **Go to resource**.
5. On **Overview**, copy the **Default domain**. Your site address is `https://<default domain>`.
   It may include random characters, so copy it rather than guessing.

**If creation fails** (student subscriptions are often restricted):

- An error mentioning policy or `RequestDisallowedByAzure` means the region is not allowed. Try
  another region, and use the same region for everything else.
- A quota error for S1 means your subscription cannot create it there. Try another region or request
  quota. Do not silently drop to Basic, because autoscale will not work; ask your tutor.

## 2. Configure the web app

### Environment variables

Open the web app, then **Settings > Environment variables > App settings**. **Add** each row, then
**Apply**, then **Apply** again on the page.

| Name | Value | Why |
|---|---|---|
| `SITE_URL` | `https://<default domain>` with no trailing slash | Stripe return addresses and the sitemap |
| `STRIPE_SECRET_KEY` | your Stripe **test** key (`sk_test_...`) | Checkout. The app refuses live keys |
| `NODE_ENV` | `production` | Runs Node in production mode |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | `false` | GitHub already built the app, so Azure must not rebuild it |
| `WEBSITE_WEBDEPLOY_USE_SCM` | `true` | Needed on Linux **before** downloading the publish profile |

`STRIPE_SECRET_KEY` moves into Key Vault in Phase 6. `STRIPE_SHIPPING_RATE_ID` is optional.

### General settings

Open **Settings > Configuration**.

On the **Stack settings** tab:

- **Startup Command**: `HOSTNAME=0.0.0.0 node server.js`

  `server.js` is the standalone server. `HOSTNAME=0.0.0.0` makes it accept connections on every
  network interface; without it, it may listen only on the container's own host name. This must be
  set here, because the deploy action cannot set it when using a publish profile.

On the **General settings** (platform) options:

- **SCM Basic Auth Publishing Credentials**: **On** (needed for the publish profile).
- **FTP Basic Auth Publishing Credentials**: **Off** (not used).
- **Always On**: **On** (stops the app unloading when idle).
- **HTTPS Only**: **On**.
- **Minimum TLS version**: **1.2** or higher.

**Save**.

### Health check

**Monitoring > Health check** > **Enable**, path `/api/health`, **Save** (this restarts the app).
With one instance Azure will not remove it from service; the benefit appears when Phase 6 runs two or
more.

## 3. Connect GitHub

1. On GitHub, create a new **private** repository named `cloudcart`. Do not add a README, licence or
   `.gitignore`.
2. In the Azure web app's **Overview**, choose **Download publish profile**.
3. In the GitHub repository: **Settings > Secrets and variables > Actions**.
   - **Secrets** tab, **New repository secret**: `AZURE_WEBAPP_PUBLISH_PROFILE`, pasting the whole
     file.
   - **Variables** tab, **New repository variable**: `AZURE_WEBAPP_NAME` (the web app's name).
   - Another variable: `SITE_URL`, the same value as in Azure.
4. **Delete the downloaded file.** It contains a deployment password.
5. In a terminal, from the `cloudcart` folder:

```bash
git remote add origin https://github.com/<your-username>/cloudcart.git
```

```bash
git push -u origin main
```

6. Watch the run on the repository's **Actions** tab. If you pushed before adding the settings, add
   them, then use **Run workflow** to deploy.

> The assessment may ask you to share the repository. Check how your module wants code submitted
> before making it public.

## 4. Check it worked

- `https://<default domain>/` shows the CloudCart home page.
- `https://<default domain>/api/health` returns `{"ok":true}`.
- Typing the address with `http://` redirects to `https://`.
- From your computer, the browser tests pass against the live site. One of them needs
  `STRIPE_SECRET_KEY` to be set in Azure.

```bash
BASE_URL=https://<default domain> npm run test:e2e
```

- Make a small commit, push it, and confirm the change appears on the live site.

Then take the screenshots listed in [evidence/README.md](evidence/README.md).

## 5. Azure SQL database (Phase 2)

Do this **before** the Phase 2 code reaches `main`: the shop pages need the database.

### Create the database

Choose one:

| Option | Good | Watch out for |
|---|---|---|
| **Free offer** (serverless) | No charge within the monthly allowance (100,000 vCore seconds, 32 GB) | Pauses after 15 idle minutes, so the first visit afterwards is slow or fails. Open the site a few minutes before a demo |
| **Basic** tier (DTU) | Stays awake, predictable | Costs money every month |

For the free offer, open <https://aka.ms/azuresqlhub> and select **Start free**. Otherwise choose
**Azure SQL Database > SQL databases > + Create > SQL database**.

1. **Resource group**: `cloudcart-rg`. **Database name**: `cloudcart`.
2. **Server > Create new**: a unique name such as `cloudcart-sql-<your initials>`, the **same region**
   as the web app, **Use SQL authentication**, an admin login and a long password. Keep to letters,
   numbers, `-` and `_` in the password, so it needs no escaping in the connection string. Store it in a
   password manager.
3. Free offer: at the limit, choose **Auto-pause the database until next month**, so you are never
   charged.
4. **Review + create**, then **Create**.

### Network access

Open the **SQL server** (not the database), then **Security > Networking**:

- **Public network access**: selected networks.
- Add a firewall rule for **your computer's IP address** (needed for step "Create the tables").
- Tick **Allow Azure services and resources to access this server**, so App Service can connect.
- **Minimum TLS version**: 1.2 or higher.

"Allow Azure services" lets connections from any Azure resource, including other customers', reach the
login prompt. The password still protects the data. A private endpoint would close this and is a
sensible future improvement to mention.

### Create the tables and sample data

From the `cloudcart` folder. The first command waits for you to paste the **admin** connection string
and keeps it off the screen and out of your shell history:

```text
sqlserver://<server>.database.windows.net:1433;database=cloudcart;user=<admin login>;password=<password>;encrypt=true;connectionTimeout=30000
```

```bash
read -rs DATABASE_URL && export DATABASE_URL
```

```bash
npm run db:deploy
```

```bash
npm run db:seed
```

```bash
unset DATABASE_URL
```

A value set this way takes priority over `.env.local`, but only in that terminal window. Afterwards,
check in the portal's **Query editor** that the tables and 12 products are in the Azure database.

### Give the app its own limited user

The website only needs to read and write rows, so it should not log in as the administrator. In the
**database**, open **Query editor**, sign in as the admin and run this with your own new password:

```sql
CREATE USER cloudcart_app WITH PASSWORD = '<a new long password>';
ALTER ROLE db_datareader ADD MEMBER cloudcart_app;
ALTER ROLE db_datawriter ADD MEMBER cloudcart_app;
```

### Connect the web app

In the web app, **Settings > Environment variables > App settings**, add `DATABASE_URL`:

```text
sqlserver://<server>.database.windows.net:1433;database=cloudcart;user=cloudcart_app;password=<app password>;encrypt=true;connectionTimeout=30000
```

**Apply**. Do not add `trustServerCertificate=true`: it would switch off certificate checking.
`connectionTimeout` is in milliseconds. This value moves into Key Vault in Phase 6.

### Release Phase 2 and check it

```bash
git switch main
```

```bash
git merge phase-2-azure-sql
```

```bash
git push
```

Then open the site. To show stock updating live, run this in **Query editor** and refresh the Desk
Lamp page:

```sql
UPDATE inventory SET stock = 2, updated_at = SYSUTCDATETIME()
WHERE product_id = (SELECT id FROM products WHERE slug = 'desk-lamp');
```

Later changes to the database design are applied with `npm run db:deploy` (as the admin) before the
code that needs them is pushed.

## 6. Stripe payments and webhook (Phase 3)

Do sections 1 to 5 first. Use **test mode** or a **sandbox** only, preferably a sandbox separate from
any real business. Enter keys yourself; never paste them into code or a chat.

### Dashboard settings

1. Copy the **test** secret key (`sk_test_...`) from the API keys page into the Azure app setting
   `STRIPE_SECRET_KEY` (and into `.env.local` for local work).
2. Open <https://dashboard.stripe.com/test/settings/payment_methods> and make sure **Cards** and
   **Link** are on. Stripe's documentation also calls Link "Onelink".
3. Leave `STRIPE_AUTOMATIC_TAX` unset unless you have set up Stripe Tax in test mode.

### Release the code

```bash
git switch main
```

```bash
git merge phase-3-orders
```

```bash
git push
```

`phase-3-orders` includes Phase 2, so this releases both.

### Create the webhook endpoint

1. In the Stripe dashboard (test mode), open **Workbench > Webhooks**
   (<https://dashboard.stripe.com/test/webhooks>) and **Create an event destination**.
2. Events from **Your account**. Payload style **Snapshot** (not Thin).
3. Select `checkout.session.completed`, `checkout.session.async_payment_succeeded` and
   `checkout.session.expired`.
4. Destination type **Webhook endpoint**, URL `https://<default domain>/api/stripe/webhook`.
5. Create it, **reveal the signing secret** (`whsec_...`) and add it as the Azure app setting
   `STRIPE_WEBHOOK_SECRET`, then **Apply**.

### Test a purchase

1. Buy something on the live site with the Stripe test card `4242 4242 4242 4242`, any future date
   and any three-digit code. Never use a real card.
2. The confirmation page shows the order, the product's stock has dropped, and **Your orders** lists
   it. The dashboard shows the webhook delivery succeeded (200).
3. Try a second purchase paying with **Link**, so two payment methods are recorded.
4. A declined test card is `4000 0000 0000 0002`.

### Move an order along (until the admin page exists)

Connect to the Azure database as in section 5 (`read -rs DATABASE_URL && export DATABASE_URL`), then:

```bash
npm run order:advance
```

```bash
npm run order:advance -- <reference>
```

The tracking page updates within about five seconds.

### See the payments table

`/admin/payments` has no sign-in yet, so **do not** set `PAYMENTS_ADMIN_ENABLED` on Azure. To show
live payments safely, run the site on your computer against the Azure database. In the same terminal
as above:

```bash
PAYMENTS_ADMIN_ENABLED=true npm run dev
```

Open <http://localhost:3000/admin/payments>, then close that terminal when finished.

### Testing webhooks on your computer

Install the [Stripe CLI](https://docs.stripe.com/stripe-cli), then:

```bash
stripe login
```

```bash
stripe listen --all-snapshot --forward-to localhost:3000/api/stripe/webhook
```

Put the `whsec_...` value it prints into `.env.local` as `STRIPE_WEBHOOK_SECRET`, start the site with
`npm run dev` in another terminal, and buy something with the test card.

## Troubleshooting

Start with **Monitoring > Log stream** in the web app.

| Symptom | Likely cause |
|---|---|
| Default Azure welcome page | No deployment yet: check the Actions run and `AZURE_WEBAPP_NAME` |
| "Application Error" or 503 | Startup command wrong or missing |
| Deploy step fails with 401 or 403 | SCM basic auth is off, or the publish profile was downloaded before the settings in step 2. Download it again and update the secret |
| Deploy succeeds but the old site shows | Wait a minute for the restart, then refresh |
| Every shop page shows "Something went wrong" | `DATABASE_URL` missing or wrong, firewall blocks Azure services, tables not created, or a free database waking up (Log stream shows which) |
| Paid, but "We're saving your order" never finishes | Webhook not delivered: check its URL, signing secret and the delivery log in Stripe |
| Checkout returns an error | `STRIPE_SECRET_KEY` missing or not a test key, Link not enabled, or `STRIPE_AUTOMATIC_TAX` on without Stripe Tax set up (Log stream shows which) |
| After paying, Stripe sends you to the wrong address | `SITE_URL` missing or wrong |

## Later phases

Google sign-in (Phase 4), Blob Storage (Phase 5), and
Front Door, autoscale, Application Insights and Key Vault (Phase 6) will be added to this file.
