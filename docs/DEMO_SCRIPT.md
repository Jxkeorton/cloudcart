# Demo script (10 to 15 minutes)

Target about 12 minutes. Times are a guide. Check this against the PRES1 brief before recording: the
brief decides what must be shown and in what order.

## Before recording

- Warm up the site and database a few minutes before: open the home page, a product, `/api/health`.
- Have ready: a customer account (two-step sign-in on, phone to hand), an administrator account, a
  second browser profile, the Stripe test dashboard, the Azure portal and the Stripe card `4242 4242 4242 4242`.
- Close anything showing keys, emails you do not want shown, or the subscription id. Never click
  **Show values** on app settings.
- Check Phase 6 resources are running (Front Door, 2 or more instances, autoscale rules) and the load test is ready.

## 1. The idea and the architecture (1.5 min)

- "CloudCart is an outdoor gear store on Azure, built to show a scalable, secure deployment."
- Show the diagram in `docs/ARCHITECTURE.md`: Front Door, App Service (several instances), Azure SQL,
  Blob Storage, Stripe, Google sign-in, GitHub Actions.
- Say why: managed services (no servers to patch), nothing kept on one instance so it can scale.

## 2. Deployment pipeline (1.5 min)

- Show the successful GitHub Actions run (type-check, lint, tests, build, deploy).
- Show the live address with `https://`, then `/api/health`.
- Mention the health check path and that Azure removes an unhealthy instance from rotation.

## 3. The shop and live stock (1.5 min)

- Browse, filter a category, open a product, add to the bag.
- Point out stock coming from Azure SQL on every request.

## 4. Sign-in and security (2 min)

- Register, turn on two-step sign-in, sign out, sign in with a code.
- Show Google sign-in.
- Open the browser's developer tools and show the security headers.
- Say: passwords are Argon2id hashes, sessions are encrypted cookies, sign-in is rate limited.

## 5. Buying and orders (2 min)

- Check out with the test card. Show Stripe's page (card and Link): "we never see card details".
- Show the order confirmation and the tracking page.
- In Stripe, show the webhook delivery with a 200 reply. Explain: the webhook, not the browser,
  creates the order, and a unique session id means one order per payment even if Stripe retries.
- In SQL (query editor), show the order, payment and that stock dropped.

## 6. Admin (1 min)

- Sign in as the administrator, change a product's stock, upload an image, move the order along.
- Show the customer's tracking page updating itself.

## 7. Scaling and monitoring (2.5 min)

- Show the App Service plan (Standard S1), the autoscale rules (out above 70% CPU, in below 30%).
- Show the k6 load test running and the instance count rising in Application Insights, with latency
  before and after.
- Show Front Door's health probe and caching rules (static files and images only).
- Show Key Vault references replacing plain secrets.

## 8. Privacy and data rights (1.5 min)

- Open `/privacy`: what is collected, why, how long, processors, essential cookies only.
- In the account page, click **Download my data** and show the JSON (no password hash).
- Create a throwaway account with an order, then **Delete my account**. Show in SQL that the user and
  wishlist are gone and the order remains with no name, email or address.

## 9. Wrap up (1 min)

- Lessons learned and what you would do next (see ARCHITECTURE.md): private endpoints, managed
  identity for SQL and storage, stock reservation, email verification, a second region.
- Say what was AI assisted (see the AI use log) and what you reviewed yourself.

## If something goes wrong on camera

- Stripe webhook not arriving: refresh the tracking page, or show the delivery log and resend it.
- Slow first page: the site or database was asleep. Cut and re-record after warming it up.
- Two-step code rejected: wait for the next code (they change every 30 seconds).
