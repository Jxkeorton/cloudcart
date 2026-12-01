# AI use log

The assessment is "AI Acknowledged". This log records what an AI assistant helped with, so the
acknowledgement statement can be accurate. Add to it after each piece of work.

| Date | Tool | What it did | Student review (fill in) |
|---|---|---|---|
| 27 Nov 2026 | Claude Code (Claude Sonnet 5.5) | Phase 0, following a written build plan: copied the student's existing storefront, removed the Sanity CMS and Vercel analytics, wrote a sample-data layer, rebranded to CloudCart, generated placeholder images, added the health check, standalone build, test-mode Stripe guard, updated tests, upgraded Next.js and Zod to patch security advisories, and wrote the README. | |
| 27 Nov 2026 | Claude Code (Claude Sonnet 5.5) | Phase 1: wrote the GitHub Actions deployment workflow, the Azure portal setup guide (checked against Microsoft Learn) and the evidence checklist, and tested the deployment package locally. Azure and GitHub setup steps are carried out by the student. | |
| 27 Nov 2026 | Claude Code (Claude Sonnet 5.5) | Phase 2: designed the SQL schema and migrations (Prisma), wrote the data layer and seed script, replaced the sample data, added stock checks to checkout, updated tests, wrote the Azure SQL setup steps and the first architecture document, and tested against a local SQL Server container. Azure database setup steps are carried out by the student. | |
| 27 Nov 2026 | Claude Code (Claude Sonnet 5.5) | Phase 3: wrote the Stripe webhook, transactional order saving with guarded stock updates, the confirmation, tracking and payments pages, a status script, unit and database integration tests, and the Stripe setup steps. Tested locally without a Stripe key; Stripe and Azure setup steps are carried out by the student. | |
| 27 Nov 2026 | Claude Code (Claude Sonnet 5.5) | Phase 4: added Auth.js sign-in (password and Google), two-step codes, rate limiting, account and admin protection, security headers, tests and setup steps. The student chose Auth.js over Better Auth. Google and Azure setup steps are carried out by the student. | |
| 27 Nov 2026 | Claude Code (Claude Sonnet 5.5) | Phase 5: added the wishlist, admin product, stock, image upload and order status pages, tests (including a local storage emulator) and storage setup steps. Azure setup steps are carried out by the student. | |
| 30 Nov to 1 Dec 2026 | Claude Code (Claude Sonnet 5.5) | Deployment: guided the Azure, GitHub, database, Google sign-in, Stripe test mode and image storage setup step by step, diagnosed setup errors, and checked the GitHub settings and the live health, shop, sign-in, checkout and webhook addresses. The student created and configured the cloud services, entered the secrets and carried out the sign-in and payment tests. | |
| 30 Nov 2026 | Claude Code (Claude Sonnet 5.5) | Changed the sample catalogue to the outdoor gear theme the student chose: drafted 12 products for approval, updated the seed data, placeholder images, shop wording, tests and guide. | |
| 1 Dec 2026 | Claude Code (Claude Sonnet 5.5) | Updated the Azure setup guide and the task checklist to match the deployment. | |
| 1 Dec 2026 | Claude Code (Claude Sonnet 5.5) | Phase 6: checked Azure limits and prices, guided the plan change, Application Insights, autoscale and health check, wrote the k6 load test, ran it against the live site with the student's go-ahead, analysed the results, updated the documents, and noted Front Door and its rate limiting change as future work. Then guided the security controls (SQL firewall, access restriction test and Key Vault with managed identity) and tested the live site after each change. The student chose Premium v3 P0v3 and to leave out the rate limiting change, carried out the portal steps, copied the secrets, and watched the scale-out and scale-in. | |
| 1 Dec 2026 | Claude Code (Claude Sonnet 5.5) | Phase 7: wrote the privacy notice, account data download and account deletion (with tests), reviewed the routes and forms for security and added rate limits to checkout, safer error logging and a limit on product id length, ran `npm audit`, finished the architecture document (final diagram, privacy design, security review, lessons learned, future work), and wrote a demo script (later removed by the student), README updates and the draft acknowledgement statement. | |

## Acknowledgement statement

**Draft, to be rewritten in your own words** (check it against the unit's AI Acknowledged instructions):

> I used Claude Code, an AI coding assistant made by Anthropic, while building CloudCart. I decided
> what the project should do and which Azure services to use. Claude Code wrote most of the first draft
> of the application code (the storefront, database layer, Stripe webhook, sign-in, admin pages and
> tests), the GitHub Actions workflow, and the first drafts of the setup guide, architecture document,
> privacy notice and demo script. It also guided me through the Azure, GitHub, Stripe and Google
> setup and helped diagnose errors. I created and configured the cloud resources myself, entered all
> secrets myself, ran the tests, deployed the site, and carried out the sign-in and payment tests. I
> reviewed the code and documents [describe what you checked], and I can explain how each part works.
> Where my review found problems [describe, or delete this sentence], I changed them. The AI use log in
> `docs/AI_USE_LOG.md` lists each piece of AI assisted work with the date and what I reviewed.
