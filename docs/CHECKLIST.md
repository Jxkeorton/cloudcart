# CloudCart: remaining tasks

As of Tuesday 1 December 2026. **Video: Thursday 3 December** (confirm the date on Moodle).

**(You)** needs your accounts or judgement. **(Claude)** can be done in a Claude Code session.
Click-by-click steps are in [AZURE_SETUP.md](AZURE_SETUP.md) (section numbers below).

## Where things stand

Phases 0 to 5 are on `main` and deployed to Azure (Sweden Central). Phase 6 autoscale, health check,
monitoring and load test are working, and the security controls in section 3 are done. Front Door is
not built. The Phase 7 branch (privacy page, data export and deletion, security review, documents) is
merged; it has not been tried by hand.

## 1. Deploy

- [x] (You) Create the resource group, plan (Free F1) and web app (section 1)
- [x] (You) Add app settings, startup command and HTTPS settings (section 2)
- [x] (You) Add the publish profile and variables to GitHub, run the workflow (section 3)
- [x] Confirm the live site and `/api/health` load (section 4)
- [x] (You) Create Azure SQL, firewall rules, tables, sample data and the limited app user (section 5)
- [x] (You) Add the Stripe test key, enable Card and Link, create the webhook (section 6)
- [x] (You) Add `AUTH_SECRET`, `MFA_ENCRYPTION_KEY`, `AUTH_URL` and set up Google sign-in (section 7)
- [x] (You) Create the storage account and add `IMAGE_BASE_URL` in Azure **and** GitHub (section 8)
- [x] (You) Make your account an administrator (section 9)

## 2. Test the live site

Ticked items passed on 30 November or 1 December.

- [x] Register, set up two-step sign-in with your phone, sign out and back in
- [x] Sign in with Google
- [x] Buy with card `4242 4242 4242 4242`: order appears, stock drops, webhook shows 200 in Stripe
- [x] Try the declined card `4000 0000 0000 0002`
- [ ] Buy a second time with Link: both methods show in the payments table (skipped for now)
- [x] Check the payments page
- [x] Add a product with a picture and check the shop shows it
- [x] Change a product's stock and check the shop shows it
- [ ] Change stock with SQL and refresh the product page (skipped: shown through admin instead)
- [x] Move an order along and watch the tracking page update
- [x] Save and remove a wishlist item
- [x] Run `BASE_URL=https://<your site> npm run test:e2e` (63 passed, 23 skipped)

## 3. Cloud security controls (done on 1 December)

Portal steps are in section 10 of [AZURE_SETUP.md](AZURE_SETUP.md). Take each screenshot with no secret
values, IP addresses or subscription IDs showing.

- [x] (Claude) Write the portal steps for Key Vault and web app access restrictions
- [x] (You) **Key Vault**: managed identity on, read-only role on the vault, seven secrets moved and the
      app settings now show as Key Vault references. Two-step and Google sign-in worked afterwards; a
      test card purchase and an image upload were not repeated, so the Stripe and storage values are
      untested in use
- [x] (You) **HTTPS only**: On with minimum TLS 1.2 (seen on 1 December)
- [x] (You) **SQL firewall**: your own computer's rule removed; "Allow Azure services" kept and
      explained as a known limitation, because the web app's outbound addresses can change with the plan
- [x] (You) **Web app access restrictions**: blocked one address, saw the 403, removed the rule. Nothing
      was left switched on
- [ ] (You) Save the screenshots for these (the rules list, the 403, the identity and role assignment,
      and the settings shown as Key Vault references)

## 4. Phase 6: scaling and monitoring (in progress)

Both assessment briefs list auto-scaling, CDN-backed delivery and load balancing. Paid resources are
running: **scale down after recording** (two P0v3 instances cost about $4.27 a day; Basic B1 is about
$0.43 a day, see "After recording" in section 10 of [AZURE_SETUP.md](AZURE_SETUP.md)).

- [x] (You) Move the plan to Premium v3 P0v3 (instead of Standard S1, which the portal lists as legacy)
- [x] (You) Turn on the health check; two healthy instances seen
- [x] (You) Save autoscale rules: 2 to 3 instances, out above 70% CPU, in below 30%
- [x] (You) Connect Application Insights and pin the charts to a dashboard
- [x] (Claude) Write the `k6` load test in `loadtest/`
- [x] Run the load test: a third instance was added at 02:20:41 UTC on 1 December, with no failed
      requests (results in [ARCHITECTURE.md](ARCHITECTURE.md#scaling-and-monitoring))
- [x] (You) Confirm autoscale returned to two instances
- [x] (Claude) Rerun the live browser tests after the scaling changes (1 December: 63 passed, 23
      skipped)
- [ ] (You) Retest by hand on two instances: sign-in with a two-step code, Google sign-in, a test card
      purchase with its webhook, and an admin stock change (not done since the plan change)
- [ ] (You) Save the Phase 6 screenshots listed in [evidence/README.md](evidence/README.md)
- [ ] (You) Turn **Always On** on only around recording, then off (it keeps the free database awake)
- [x] (Claude) Write the Phase 6 portal steps (section 10 of [AZURE_SETUP.md](AZURE_SETUP.md))

Not implemented, to describe as a future improvement
([ARCHITECTURE.md](ARCHITECTURE.md#front-door-and-rate-limiting-planned-not-built)):

- Azure Front Door (CDN), so **CDN-backed delivery from the briefs is not shown**
- The rate limiting change Front Door needs. Rate limiting works as it is without Front Door

## 5. Phase 7: security, compliance and documents (Tue 1 to Wed 2)

- [x] (Claude) `/privacy` page: what is collected, why, how long, and processors (Azure, Stripe,
      Google); say that only essential cookies are used
- [x] (Claude) Account data export and **delete my account**
- [x] (Claude) Security review: input checks on every route and form, cookies, rate limits, logs free
      of secrets, `npm audit`
- [x] (Claude) Finish [ARCHITECTURE.md](ARCHITECTURE.md): final diagram, lessons learned, future
      improvements
- [ ] (Claude) In [ARCHITECTURE.md](ARCHITECTURE.md), turn the "Security so far" list into a security
      table with an **infrastructure (Azure) column** beside the code fixes, one row per layer: network,
      identity and access, secrets, data, application, monitoring
- [x] (Claude) `DEMO_SCRIPT.md` for a 10 to 15 minute demo
- [ ] (Claude) Put the security part of `DEMO_SCRIPT.md` in the layer order of section 6
- [x] (Claude) Final README and a draft acknowledgement statement
- [x] (You) Merge the Phase 7 branch (merged on 1 December; its checks ran in the deployment workflow)
- [ ] (You) Run `npm run test:integration` (needs your local database) and try the new features by
      hand: download your data, and delete a throwaway account that has an order. Neither was
      done before the merge
- [ ] (You) Check this list and the demo script against the PRES1 brief (not yet checked by Claude)

## 6. Video: security section structure

Present security by cloud layer, so the work in the code reads as **one layer of a cloud security
design**. That is the framing the marks reward. Only claim what is live when you record.

1. **Network**: HTTPS only, TLS version, SQL firewall, web app access restrictions
2. **Identity and access**: sign-in with two-step codes, admin checks, limited SQL user, managed identity
3. **Secrets**: Key Vault references, nothing in git
4. **Data (encryption and GDPR)**: encryption in transit and at rest, EU region, card details stay with
   Stripe, privacy page, data export and account deletion
5. **Application**: signed webhooks, parameterised queries, security headers, rate limits
6. **Monitoring**: Application Insights and logs

Built and merged on 1 December, but not yet tried by hand: the privacy page, data export and account
deletion. Only claim them once you have used them live. Web app access restrictions were demonstrated and
then removed, so say "demonstrated", not "in place".

- [ ] (You) Build the security slides and narration in this order, in your own words

## 7. Evidence, practice and submission (by Thu 3)

- [ ] (You) Take the screenshots in [evidence/README.md](evidence/README.md), with captions and no
      keys, emails or subscription IDs
- [ ] (You) Fill in the review column of [AI_USE_LOG.md](AI_USE_LOG.md)
- [ ] (You) Rewrite the acknowledgement statement in your own words
- [ ] (You) Read through the code and docs until you can explain each part
- [ ] (You) Warm up the site and database a few minutes before recording
- [ ] (You) Record and submit the video
- [ ] (You) Check the report deadline against the end of the Free Trial (about 30 December): the
      report needs a link to the live app
- [ ] (You) After evidence is safe, delete or scale down paid Azure resources (check whether marking
      needs the site to stay live first). Steps: "After recording" in section 10 of
      [AZURE_SETUP.md](AZURE_SETUP.md)

## If time runs short

Deployment, orders, sign-in, wishlist, admin, scaling and the security controls are live, so protect the
recording first, then the documents, then polish.

## Known limitations (mention these, no need to fix)

No email verification, password reset or backup codes. Stock is not reserved during payment. Products
cannot be deleted. One region only, in the EU (Sweden Central). Auth.js v5 is still labelled beta.
