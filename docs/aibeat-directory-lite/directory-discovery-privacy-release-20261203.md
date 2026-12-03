# Directory discovery privacy release — 2026-12-03

Base: main `54a40d8021e4dab28b473af4b3c00d4c6d5e0f5c`. Owner authorized direct main push after checks. Existing search/filter/navigation, catalog, ranking, SEO and paid-placement behavior preserved.

Included: six allowlisted discovery events; consent-gated reporting; bounded result counts and catalog identifiers; raw-query/email/payment-identifier exclusion; tracker exclusion on founder/payment paths and full-document privacy-boundary navigation. Discovery analytics remains disabled unless both enablement/review flags and explicit consent are present. No environment configuration or consent UI activation.

Fresh verification: 58 tests passed, zero failed/skipped; focused TypeScript, ESLint and whitespace checks passed. Tests used disposable source copies, existing lock-version-matching installed libraries and blocked provider transports. No dependency installation. No fresh browser run or full application build performed; earlier browser results remain historical evidence only.

Preservation: 1,569 Nitro files, 1,333 earlier directory-release files and 1,042 Desktop source files retained matching hashes. Original HEADs, indexes and tracked statuses unchanged. Nested generated Desktop worktrees excluded from the latter inventory and untouched. Original uncommitted changes remain in place; release assembled in an isolated checkout.

Excluded: commercial-v2 prices/promotions and activation, payment cutover, founder/partner infrastructure, migrations, C01, B-3/N01 and credentials. No workflows or production settings changed. Retained commercial-v2 acceptance stopped at agent Promotion Code HTTP 403 with zero Checkout Sessions/payments; historical legacy Sandbox payments do not qualify the new promotions. Renewed bounded provider acceptance and separate activation review remain required. No deployment or production-delivery verification claimed.

Rollback: revert this release commit through the reviewed Git process if needed. No database or Stripe rollback required. Leave discovery flags disabled pending consent/provider review.
