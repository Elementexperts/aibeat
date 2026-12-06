# Pricing Management

Founder-service pricing is managed centrally in:

```text
data/founder-services.ts
```

Do not duplicate prices across page components.

## Current Pricing

| Plan | Price |
|---|---:|
| Free Listing | Free |
| Simple Placement | $4.99 one time |
| Featured Placement | $19.95 one time |
| Spotlight Pro | $49.99 one time |
| Launch Campaign | Custom |
| Newsletter Sponsorship | Custom |
| Sponsored Article | $199 one time |
| Growth Campaign | From $349 |
| Partnership | Custom or exchange-based |

## Helpers

The pricing file exports:

- `getActivePlans()`
- `getPlansByCategory()`
- `getRecommendedPlan()`
- `getPlanById()`
- `getSubmissionPlans()`
- `getPaidSubmissionPlans()`
- `formatPlanPrice()`

## Payment Readiness

Stripe Checkout is implemented for the three self-service paid listing packages.

Workflow:

```text
request submitted
-> AIBeat review
-> Stripe Checkout when a paid listing package is selected
-> webhook-verified payment received
-> placement or campaign scheduled
```

Do not accept client-supplied amounts or arbitrary Stripe Price IDs. The browser sends only an allowed plan key, and the server resolves the Price ID from environment variables.

For this rollout, add `STRIPE_PRICE_SIMPLE_PLACEMENT_V2`, `STRIPE_PRICE_FEATURED_PLACEMENT_V2`, and `STRIPE_PRICE_SPOTLIGHT_PRO_V2` before publishing. The original variables remain in place for existing sessions: the webhook accepts both exact Price IDs for the same tier, while new checkouts prefer the new IDs and reject mismatching prices. Production can set `STRIPE_VERIFY_SPOTLIGHT_PRICE_BUILD=1` to gate the first `npm run build` on a read-only check that all three Prices are live, active, one-time USD and match the advertised base amounts. No session or payment is created by this verification.

## Free Listing Verification

Free Listing requires a public "Listed on AIBeat" badge or text link before the request can be reviewed.

This verifies website control only. It does not guarantee publication, ranking, newsletter coverage, or editorial endorsement.
