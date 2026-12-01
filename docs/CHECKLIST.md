# CloudCart: remaining tasks

As of Friday 27 November 2026. **Deployed demo: Monday 30 November. Video: Thursday 3 December.**

**(You)** needs your accounts or judgement. **(Claude)** can be done in a Claude Code session.
Click-by-click steps are in [AZURE_SETUP.md](AZURE_SETUP.md) (section numbers below).

## Where things stand

Phases 0 to 5 are built and tested on your Mac, on branch `phase-5-wishlist-admin`. There is no
GitHub remote yet, and nothing has been confirmed as running on Azure.

## 1. Deploy (by Sat 28 or Sun 29)

Start on free tiers. Do these in order.

- [ ] (You) Create the resource group, plan (Free F1) and web app. Check your subscription also offers
      S1, which Phase 6 needs (section 1)
- [ ] (You) Add app settings, startup command, HTTPS settings and health check (section 2)
- [ ] (You) Create the private GitHub repository, add the publish profile and variables, push `main`
      (section 3)
- [ ] (You) Confirm the live site and `/api/health` load (section 4)
- [ ] (You) Create Azure SQL, firewall rules, tables, sample data and the limited app user (section 5)
- [ ] (You) Add the Stripe test key, enable Card and Link, create the webhook (section 6)
- [ ] (You) Add `AUTH_SECRET`, `MFA_ENCRYPTION_KEY`, `AUTH_URL` and set up Google sign-in (section 7)
- [ ] (You) Create the storage account and add `IMAGE_BASE_URL` in Azure **and** GitHub (section 8)
- [ ] (You) Run `npm run db:deploy`, merge `phase-5-wishlist-admin` into `main`, push (section 9)
- [ ] (You) Make your account an administrator (section 9)

## 2. Test the live site

None of these has been tried for real yet.

- [ ] Register, set up two-step sign-in with your phone, sign out and back in
- [ ] Sign in with Google
- [ ] Buy with card `4242 4242 4242 4242`: order appears, stock drops, webhook shows 200 in Stripe
- [ ] Buy a second time with Link: both methods show in the payments table
- [ ] Add a product with a picture, change its stock, check the shop shows both
- [ ] Move an order along and watch the tracking page update
- [ ] Save and remove a wishlist item
- [ ] Run `BASE_URL=https://<your site> npm run test:e2e` (tests that create data are skipped)

## 3. Phase 6: scaling and monitoring (by Mon 30)

Uses paid resources: create them just before collecting evidence.

- [ ] (Claude) Write the portal steps for Front Door, autoscale, Application Insights and Key Vault
- [ ] (Claude) Write the `k6` load test in `loadtest/` (browse, view a product, checkout validation)
- [ ] (Claude) Fix rate limiting for Front Door: it currently reads the last address in
      `X-Forwarded-For`, which would be Front Door's, so visitors would share one limit
- [ ] (You) Scale the plan up to Standard S1, turn on Always On
- [ ] (You) Run at least 2 instances and add autoscale rules (out above 70% CPU, in below 30%, maximum
      3 or 4)
- [ ] (You) Create Front Door (Standard): health probe `/api/health`, cache only static files and
      images, never pages or `/api`
- [ ] (You) Restrict the web app to Front Door traffic if practical
- [ ] (You) If Front Door becomes the public address, update `SITE_URL`, `AUTH_URL`, the Google
      redirect URI, the Stripe webhook URL and the GitHub `SITE_URL` variable
- [ ] (You) Retest sign-in, admin forms, checkout and the webhook through Front Door
- [ ] (You) Turn on Application Insights; save views of requests, response time, failures and
      instance count
- [ ] (You) Move secrets to Key Vault using the web app's managed identity
- [ ] (You) Run the load test and capture instances scaling out, with latency before and after

## 4. Phase 7: security, compliance and documents (Tue 1 to Wed 2)

- [x] (Claude) `/privacy` page: what is collected, why, how long, and processors (Azure, Stripe,
      Google); say that only essential cookies are used
- [x] (Claude) Account data export and **delete my account**
- [x] (Claude) Security review: input checks on every route and form, cookies, rate limits, logs free
      of secrets, `npm audit`
- [x] (Claude) Finish [ARCHITECTURE.md](ARCHITECTURE.md): final diagram, lessons learned, future
      improvements
- [x] (Claude) `DEMO_SCRIPT.md` for a 10 to 15 minute demo
- [x] (Claude) Final README and a draft acknowledgement statement
- [ ] (You) Review the Phase 7 branch, run `npm run test:integration` (needs your local database) and merge it
- [ ] (You) Check this list and the demo script against the PRES1 brief (not yet checked by Claude)

## 5. Evidence, practice and submission (by Thu 3)

- [ ] (You) Take the screenshots in [evidence/README.md](evidence/README.md), with captions and no
      keys, emails or subscription IDs
- [ ] (You) Fill in the review column of [AI_USE_LOG.md](AI_USE_LOG.md)
- [ ] (You) Rewrite the acknowledgement statement in your own words
- [ ] (You) Read through the code and docs until you can explain each part
- [ ] (You) Warm up the site and database a few minutes before recording
- [ ] (You) Record and submit the video
- [ ] (You) After evidence is safe, delete or scale down paid Azure resources (check whether marking
      needs the site to stay live first)

## If time runs short

Cut from the bottom of this order: deployment, orders and payments, sign-in, autoscale and load test
evidence, wishlist, admin, polish. Everything up to admin is already built, so protect deployment and
Phase 6 evidence first.

## Known limitations (mention these, no need to fix)

No email verification, password reset or backup codes. Stock is not reserved during payment. Products
cannot be deleted. One region only. Auth.js v5 is still labelled beta.
