# Azure setup

Steps you do yourself in the Azure portal and on GitHub. Never paste a key, password or publish
profile into the code, a commit or a chat.

Menu names were checked against Microsoft Learn on 27 November 2026, and section 10 against Learn and
the portal on 1 December. The portal changes often, so if a label differs, use the search box at the
top of the app's menu.

## What is deployed (1 December 2026)

Sections 1 to 10 were carried out on a Free Trial subscription.

| Resource | Name |
|---|---|
| Resource group | `cloudcart-rg`, everything in **Sweden Central** |
| Web app and plan | `cloudcart-jo` on `cloudcart-plan` (Premium v3 P0v3, 2 to 3 instances) |
| Monitoring | `cloudcart-insights` (Application Insights), `cloudcart-logs` (Log Analytics) |
| Autoscale setting | `cloudcart-autoscale` |
| Key Vault | `cloudcart-kv-jo` (seven secrets, read by the web app's managed identity) |
| SQL server and database | `cloudcart-sql2-jo`, `cloudcart` (free offer) |
| Storage account | `cloudcartjo` |
| Site address | <https://cloudcart-jo-cheehfcaemaagrfs.swedencentral-01.azurewebsites.net> |

Not done: Front Door.

## Why these choices

| Choice | Reason |
|---|---|
| App Service (Web App) | Managed platform: Azure patches the operating system and runtime, and gives HTTPS, health checks and scaling without managing servers |
| Linux with Node 24 LTS | Matches the version the app is built and tested with |
| Free F1 plan first, Premium v3 P0v3 for Phase 6 | Free is enough to deploy and test; autoscale is not available on Free or Basic. P0v3 was chosen over Standard S1, which the portal lists as legacy |
| Sweden Central | The free SQL database was refused on the first attempt and accepted here. Data is therefore stored in the EU, not the UK |
| GitHub Actions | Every push is checked, built and deployed the same way |

## Costs: start free

You can deploy and test everything up to Phase 5 on free tiers (image storage costs very little),
then pay only while demonstrating scaling. A Free Trial's credit lasts 30 days: check that the site
will still be running when your work is marked.

| Resource | To start | For Phase 6 |
|---|---|---|
| App Service plan | **Free F1**: one shared instance, 60 CPU minutes a day, sleeps when idle, no Always On or autoscale | **Premium v3 P0v3**, $0.089 per instance per hour on 1 December |
| Azure SQL | **Free offer** (section 5) | Free offer |
| Front Door | Not needed | Not built |

- Change tier later from the plan's **Scale up** page; nothing is rebuilt.
- A paid plan is billed for as long as it exists, **even if the web app is stopped**. Check the price
  shown before choosing it, and delete or scale down paid resources after collecting evidence.
- Add a budget alert (**Cost Management > Budgets**).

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
   - **Region**: **Sweden Central**.
   - **App Service plan**: **Create new**, named `cloudcart-plan`.
   - **Pricing plan**: **Free F1** to start (see Costs above), or **Standard S1**. Use **Explore
     pricing plans** if the one you want is not listed.
3. If there is a **Deployment** tab, leave GitHub continuous deployment **off**: this repository
   already has its own workflow. If it offers **Basic authentication**, enable it (the publish
   profile needs it). Application Insights can stay off until Phase 6.
4. **Review + create**, then **Create**, then **Go to resource**.
5. On **Overview**, copy the **Default domain**. Your site address is `https://<default domain>`.
   It may include random characters, so copy it rather than guessing.

**If creation fails** (student subscriptions are often restricted):

- An error mentioning policy or `RequestDisallowedByAzure` means the region is not allowed. Try
  another region, and use the same region for everything else.
- A quota error for a plan means your subscription cannot create it there. Try another region or
  request quota. Check early that a paid plan is available, because autoscale needs Standard or
  higher.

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

Seven of these later became Key Vault references (section 10). `STRIPE_SHIPPING_RATE_ID` is optional.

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
- **Always On**: **Off**, except around a demonstration (see section 10).
- **HTTPS Only**: **On**.
- **Minimum TLS version**: **1.2** or higher.

**Save**.

### Health check

Not available on Free F1. It is turned on in section 10.

## 3. Connect GitHub

The code is in the private repository `Jxkeorton/cloudcart`, and everything is on `main`.

1. In the Azure web app's **Overview**, choose **Download publish profile**. It contains a deployment
   password, so do not open it in a chat or move it into the project.
2. Add it as an Actions secret. This sends the file to GitHub without displaying it (change the file
   name if yours differs):

```bash
gh secret set AZURE_WEBAPP_PUBLISH_PROFILE --repo Jxkeorton/cloudcart < ~/Downloads/cloudcart-jo.PublishSettings
```

3. Add two Actions variables: the web app's name, and the same site address as in Azure.

```bash
gh variable set AZURE_WEBAPP_NAME --repo Jxkeorton/cloudcart --body "cloudcart-jo"
```

```bash
gh variable set SITE_URL --repo Jxkeorton/cloudcart --body "https://<default domain>"
```

4. Delete the downloaded file.

```bash
rm ~/Downloads/cloudcart-jo.PublishSettings
```

5. On the repository's **Actions** tab, choose **Deploy to Azure > Run workflow**. Later pushes to
   `main` deploy automatically.

> The assessment may ask you to share the repository. Check how your module wants code submitted
> before making it public.

## 4. Check it worked

- `https://<default domain>/api/health` returns `{"ok":true}`.
- Typing the address with `http://` redirects to `https://`.
- The home page shows products once section 5 is done. Until then it shows an error.
- The browser tests pass against the live site. Tests that create accounts or change data are
  skipped. One test needs `STRIPE_SECRET_KEY` to be set in Azure.

```bash
BASE_URL=https://<default domain> npm run test:e2e
```

- Make a small commit, push it, and confirm the change appears on the live site.

Then take the screenshots listed in [evidence/README.md](evidence/README.md).

## 5. Azure SQL database (Phase 2)

The shop pages need the database.

### Create the database

Choose one:

| Option | Good | Watch out for |
|---|---|---|
| **Free offer** (serverless) | No charge within the monthly allowance (100,000 vCore seconds, 32 GB) | Pauses after 15 idle minutes, so the first visit afterwards is slow or fails. Open the site a few minutes before a demo |
| **Basic** tier (DTU) | Stays awake, predictable | Costs money every month |

For the free offer, open <https://aka.ms/azuresqlhub> and select **Start free**. Otherwise choose
**Azure SQL Database > SQL databases > + Create > SQL database**.

**Start free** shows a short form without compute or networking tabs: set the network access
afterwards. If creation fails with `ProvisioningDisabled`, try a new server in another region with
the default compute, and use that region for everything else.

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
A database that has paused may answer "not currently available": wait a minute and run the command
again.

### Give the app its own limited user

The website only needs to read and write rows, so it should not log in as the administrator. In the
**database**, open **Query editor**, sign in as the admin and run this with your own new password:

```sql
CREATE USER cloudcart_app WITH PASSWORD = '<a new long password>';
ALTER ROLE db_datareader ADD MEMBER cloudcart_app;
ALTER ROLE db_datawriter ADD MEMBER cloudcart_app;
```

The portal editor may underline `=` and mention "mismatched input". The statement is valid Azure SQL:
run it and read the result, or use **Classic experience**. Confirm the two roles with this query,
which shows no password and makes a good screenshot:

```sql
SELECT u.name AS user_name, r.name AS role_name
FROM sys.database_role_members m
JOIN sys.database_principals r ON r.principal_id = m.role_principal_id
JOIN sys.database_principals u ON u.principal_id = m.member_principal_id
WHERE u.name = 'cloudcart_app';
```

### Connect the web app

In the web app, **Settings > Environment variables > App settings**, add `DATABASE_URL`:

```text
sqlserver://<server>.database.windows.net:1433;database=cloudcart;user=cloudcart_app;password=<app password>;encrypt=true;connectionTimeout=30000
```

**Apply**. Do not add `trustServerCertificate=true`: it would switch off certificate checking.
`connectionTimeout` is in milliseconds. This value later moved into Key Vault (section 10).

### Show stock updating live

Run this in **Query editor** and refresh the Camping Lantern page:

```sql
UPDATE inventory SET stock = 2, updated_at = SYSUTCDATETIME()
WHERE product_id = (SELECT id FROM products WHERE slug = 'camping-lantern');
```

Later changes to the database design are applied with `npm run db:deploy` (as the admin) before the
code that needs them is pushed.

## 6. Stripe payments and webhook (Phase 3)

Do sections 1 to 5 first. Use **test mode** or a **sandbox** only, preferably a sandbox separate from
any real business. Enter keys yourself; never paste them into code or a chat. In a sandbox, open the
pages below from inside that sandbox: the direct links go to ordinary test mode.

### Dashboard settings

1. Copy the **test** secret key (`sk_test_...`) from the API keys page into the Azure app setting
   `STRIPE_SECRET_KEY` (and into `.env.local` for local work).
2. Open <https://dashboard.stripe.com/test/settings/payment_methods> and make sure **Cards** and
   **Link** are on. Stripe's documentation also calls Link "Onelink".
3. Leave `STRIPE_AUTOMATIC_TAX` unset unless you have set up Stripe Tax in test mode.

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
3. Sign in before buying so the order appears in your account. Try a second purchase paying with
   **Link**, so two payment methods are recorded.
4. A declined test card is `4000 0000 0000 0002`.

### Move an order along

Sign in as an administrator (section 9), open **Manage orders** and press the next-step button. The
customer's tracking page updates within about five seconds. `npm run order:advance` does the same
from the command line.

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

## 7. Sign-in (Phase 4)

### Secrets

Add these app settings. Make each random value on your computer by running this **twice**, so the two
differ, and paste each straight into Azure:

```bash
openssl rand -base64 32
```

| Name | Value |
|---|---|
| `AUTH_SECRET` | first random value (protects session cookies) |
| `MFA_ENCRYPTION_KEY` | second random value (encrypts two-step secrets). Changing it later breaks existing set-ups |
| `AUTH_URL` | same as `SITE_URL`. **Required**: without it sign-in return addresses point at the server's internal address |

### Google sign-in

1. Sign in to <https://console.cloud.google.com> and create a project named `CloudCart`.
2. **Google Auth Platform** (choose **Get started** if shown) **> Branding**: app name, support email and
   developer contact.
3. **Audience**: user type **External**. It can stay in **Testing**; add your own address as a test
   user. While in Testing, only test users can use Google sign-in.
4. **Clients > Create client > Web application**. Under **Authorized redirect URIs** add both,
   exactly:

```text
https://<default domain>/api/auth/callback/google
```

```text
http://localhost:3000/api/auth/callback/google
```

5. Add the client ID and secret as app settings `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` (and to
   `.env.local` for local work). The secret is shown only once. Changes can take a few minutes.

The Google button appears only when both settings exist.

## 8. Image storage (Phase 5)

Azure Blob Storage holds images uploaded on the admin pages. It is billed by the amount stored and
the requests made; for a few product pictures this is very small, but check your credit.

1. **Storage accounts > Create**: resource group `cloudcart-rg`, a unique lower-case name such as
   `cloudcart<your initials>`, the **same region**, **Standard** performance and **Locally-redundant
   storage (LRS)**. For **Primary service** choose **Azure Blob Storage or Azure Data Lake Storage**.
2. In the new account, **Settings > Configuration**: set **Allow Blob anonymous access** to
   **Enabled**, then **Save**. This lets visitors view product pictures. The app creates the
   `product-images` container on the first upload, readable by address only (nobody can list or change
   it).
3. **Security + networking > Access keys > Show keys**: copy the **Connection string** under key1.
   Treat it like a password: it gives full access to the account.
4. Add these app settings to the web app:

| Name | Value |
|---|---|
| `AZURE_STORAGE_CONNECTION_STRING` | the connection string |
| `IMAGE_BASE_URL` | `https://<account>.blob.core.windows.net/product-images` |

5. On GitHub, add an Actions **variable** `IMAGE_BASE_URL` with the same value. The app reads it
   **while being built**, so without it uploaded pictures do not display. If you add it after a
   release, run the workflow again.

## 9. Release and check

1. When the database design changes, connect as the **admin** (as in section 5) and run
   `npm run db:deploy` **before** pushing. Run `npm run db:seed` the first time only.
2. Check every setting from sections 2 and 5 to 8 is in place, including the GitHub variables.
3. Release by pushing to `main`, which runs the deployment workflow:

```bash
git push
```

4. On the live site: create an account, then **Security > Set up two-step sign-in**, sign out and
   sign in again. Try **Continue with Google** with a Google account whose email you have not
   already registered with a password.
5. Make your account an administrator (connected to the database as in section 5), then open the
   account menu > **Manage products**. Type the email without curly quotes:

```bash
npm run user -- make-admin <your email>
```

6. Add a product with a picture, change its stock and check the shop shows both. Save a product to
   your wishlist.

A deployment replaces only the website's files. Products in the database and pictures in the storage
account stay as they are.

A lost phone is handled with `npm run user -- reset-mfa <email>`.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Default Azure welcome page | No deployment yet: check the Actions run and `AZURE_WEBAPP_NAME` |
| "Application Error" or 503 | Startup command wrong or missing |
| Deploy step fails with 401 or 403 | SCM basic auth is off, or the publish profile was downloaded before the settings in step 2. Download it again and update the secret |
| Deploy succeeds but the old site shows | Wait a minute for the restart, then refresh |
| Every shop page shows "Something went wrong" | `DATABASE_URL` missing or wrong, firewall blocks Azure services, tables not created, or a free database waking up (Log stream shows which) |
| Paid, but "We're saving your order" never finishes | Webhook not delivered: check its URL, signing secret and the delivery log in Stripe |
| Sign-in sends you to `0.0.0.0` or Google shows `redirect_uri_mismatch` | `AUTH_URL` missing, or the redirect URI in Google differs from the site address |
| Sign-in shows a server error | `AUTH_SECRET` missing, database tables not updated, or (on the Security page) `MFA_ENCRYPTION_KEY` missing |
| Image upload fails | Connection string missing, or **Allow Blob anonymous access** is disabled (Log stream shows which) |
| Uploaded picture is broken | `IMAGE_BASE_URL` missing or wrong as a GitHub variable: fix it and run the workflow again |
| Checkout returns an error | `STRIPE_SECRET_KEY` missing or not a test key, Link not enabled, or `STRIPE_AUTOMATIC_TAX` on without Stripe Tax set up (Log stream shows which) |
| After paying, Stripe sends you to the wrong address | `SITE_URL` missing or wrong |
| Free database fails with `ProvisioningDisabled` | That region or compute setting is refused: try another region |
| Webhook says it is not configured straight after saving the setting | The app is still restarting: wait a minute. If it continues, check the name `STRIPE_WEBHOOK_SECRET` |
| `make-admin` says no account has that email | Curly quotes around the email, or the account is not registered |
| Azure says multifactor authentication is required | Set it up at <https://aka.ms/mfasetup>, then sign in again |
| **Application Insights** is greyed out in the web app's menu | Connect it with the two app settings in section 10 |
| A setting shows a Key Vault error, or a feature breaks after switching to references | The identity lacks **Key Vault Secrets User** (wait a few minutes and apply again), a name is mistyped, or the copied value was wrong |
| A page fails with 500 after about 30 seconds, then works | Most likely the free database waking after 15 idle minutes: open the site before a demonstration |

## 10. Scaling and monitoring (Phase 6)

Paid. Two P0v3 instances cost about $4.27 a day and three about $6.41, whether or not anyone visits.

### Plan

Web app > **App Service plan > Scale up (App Service plan)** > **Premium v3 P0V3** > **Select** >
**Upgrade**. Nothing is redeployed. The site restarts, and its outgoing IP addresses may change.

### General settings

**Settings > Configuration > General settings**: **Session affinity** off, **HTTPS only** on, minimum
TLS **1.2**, **Always On** off.

Always On requests the home page every five minutes, and that page reads the database. The free
database pauses only after 15 idle minutes, so Always On would keep it awake and could use up the
monthly allowance within days. Turn it on only around a demonstration, then off.

### Health check

**Monitoring > Health check** > **Enable**, path `/api/health`, **Save** (restarts the app). After a few
minutes both instances should show as healthy.

### Autoscale

**App Service plan > Scale out (App Service plan)** > **Rules Based**, then **Custom autoscale**. Name
`cloudcart-autoscale`, **Scale based on a metric**, instance limits minimum **2**, maximum **3**,
default **2**. Add two rules on the metric **CPU Percentage** (average), then **Save**:

| Field | Scale out | Scale in |
|---|---|---|
| Operator and threshold | Greater than 70 | Less than 30 |
| Duration (minutes) | 5 | 10 |
| Operation | Increase count by 1 | Decrease count by 1 |
| Cool down (minutes) | 5 | 5 |

The **Run history** tab shows the instance count and each scaling event.

### Application Insights

The web app's **Application Insights** menu item was greyed out, so it was connected by hand:

1. Create a **Log Analytics workspace** named `cloudcart-logs`, then an **Application Insights**
   resource named `cloudcart-insights` that uses it. Both in `cloudcart-rg`, Sweden Central.
2. Copy the **Connection string** from the resource's **Overview**. In the web app's app settings add
   `APPLICATIONINSIGHTS_CONNECTION_STRING` (that value) and
   `ApplicationInsightsAgent_EXTENSION_VERSION` set to `~3`, then **Apply**.
3. After a few minutes of visits, data appears. Pin the **Overview** charts to a dashboard
   (`CloudCart monitoring`). Under **Investigate**, use **Performance**, **Failures** and **Search**.

The first 5 GB of data a month is free. Microsoft labels this agent as preview for Node.js. Large
amounts of traffic are sampled, so **Search** may not list every request.

### Load test

`loadtest/shop.js` uses [k6](https://k6.io) to act as shoppers: home page, a category, a product, and
now and then a checkout for a product that does not exist (refused with 409, or 429 once the checkout
rate limit of 30 per 10 minutes per address is reached, so nothing is created).
It starts with 5 shoppers, rises to 50 and holds them for 10 minutes. It takes 14 minutes and stops
early if more than 5% of requests fail. Run it only against your own site.

Before starting: open the shop to wake the database, and check autoscale shows two instances.

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=docs/evidence/06-k6-run2-report.html k6 run -e PEAK_USERS=120 -e BASE_URL=https://<default domain> loadtest/shop.js
```

Change the report's file name to avoid overwriting an earlier one. While it runs,
<http://localhost:5665> shows live charts; close that tab at the end so k6 can print its totals. On
1 December, 50 shoppers (the default) reached only about 35% CPU; 120 passed 70% and added an
instance. Results are in [ARCHITECTURE.md](ARCHITECTURE.md#scaling-and-monitoring). The refused
checkouts appear as failed requests in Application Insights: that is expected.

### SQL firewall

SQL **server** > **Security > Networking**: **Public network access** on **Selected networks**, **Allow
Azure services and resources** ticked, no firewall rule for your own computer (delete the
`ClientIPAddress...` rule once the tables exist), minimum TLS **1.2** on the **Connectivity** tab.
Add your address again only when you need to reach the database, and remove it afterwards.

"Allow Azure services" stays, because the web app needs it. Narrowing it to the app's outbound
addresses is risky: they can change when the plan changes.

### Web app access restrictions (demonstration)

Web app > **Settings > Networking** > **Public network access**. Choose **Enabled from select virtual
networks and IP addresses**, then add a rule: **Deny**, priority 100, **IPv4**, your own address followed
by `/32`. The **Unmatched rule action** must be **Allow** or the whole site is blocked. In 2026 the
portal kept resetting that choice to Deny, so a second rule was added: **Allow**, priority 200,
`0.0.0.0/0`. Check Allow is selected after adding the rules, then **Save**. Your computer gets
**403 Forbidden** and other visitors are unaffected. The advanced tools (deployment) site has its own
rules and was left alone.

To remove everything, choose **Enabled from all networks** and **Save**.

### Key Vault

1. Create a vault `cloudcart-kv-jo` (Standard, Sweden Central, Azure role-based access control). Give
   yourself **Key Vault Secrets Officer** under **Access control (IAM)**.
2. Add one secret for each of these (names use hyphens): `auth-secret`, `mfa-encryption-key`,
   `database-url`, `storage-connection-string`, `stripe-secret-key`, `stripe-webhook-secret` and
   `google-client-secret`. Copy each value straight from the web app's app settings.
3. Web app > **Settings > Identity** > **System assigned** > **On** > **Save**.
4. On the vault's IAM page, give that identity **Key Vault Secrets User**.
5. In the web app's app settings, replace each value with a reference such as
   `@Microsoft.KeyVault(VaultName=cloudcart-kv-jo;SecretName=database-url)`. Do it in two batches, and
   apply each time. Each should show **Key vault** with a green tick.
6. Test: the shop's pages (database), a two-step sign-in and Google sign-in.

If a reference cannot be resolved, the app receives the reference text instead of the secret. The
Application Insights connection string was left as a normal setting, as Microsoft advises. A wrongly
copied `MFA_ENCRYPTION_KEY` would stop existing two-step codes working; `npm run user -- reset-mfa
<email>` recovers an account (add your address to the SQL firewall first).

### After recording

Stop most of the paid charges once the evidence is saved. These steps have not been tried yet.

1. **Scale out (App Service plan)**: **Manual**, instance count **1**, **Save**.
2. Turn **Always On** off.
3. **Scale up (App Service plan)**: choose **Basic B1** (about $0.43 a day, enough for a live link until
   the trial ends) or **Free F1**. The documentation does not say whether Key Vault references work on
   Free, so if you choose it, check the shop and a sign-in straight away. If the shop breaks, scale back
   up or put the real secret values back in the app settings.
4. Check the site and `/api/health` load, because the report needs a working link. Free F1 has 60 CPU
   minutes a day, and the monitoring agent uses some; if they run out, remove the two Application Insights
   app settings.
