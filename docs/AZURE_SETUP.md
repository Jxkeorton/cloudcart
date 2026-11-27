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

## Troubleshooting

Start with **Monitoring > Log stream** in the web app.

| Symptom | Likely cause |
|---|---|
| Default Azure welcome page | No deployment yet: check the Actions run and `AZURE_WEBAPP_NAME` |
| "Application Error" or 503 | Startup command wrong or missing |
| Deploy step fails with 401 or 403 | SCM basic auth is off, or the publish profile was downloaded before the settings in step 2. Download it again and update the secret |
| Deploy succeeds but the old site shows | Wait a minute for the restart, then refresh |
| Checkout returns an error | `STRIPE_SECRET_KEY` missing or not a test key, or Stripe Tax not set up in test mode (Log stream shows which) |
| After paying, Stripe sends you to the wrong address | `SITE_URL` missing or wrong |

## Later phases

Database (Phase 2), Stripe webhook (Phase 3), Google sign-in (Phase 4), Blob Storage (Phase 5), and
Front Door, autoscale, Application Insights and Key Vault (Phase 6) will be added to this file.
