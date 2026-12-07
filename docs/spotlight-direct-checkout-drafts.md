# Spotlight direct checkout in acknowledgment drafts

Draft-only, forward-only rollout. The form workflow can add two one-time
Stripe Payment Links to eligible free-tool replies. The main-branch Actions
workflow enables them by default after the founder approved rollout and the
Spotlight Pro sandbox Checkout Session returned the exact submission reference.
Set the Actions variable `ACK_DIRECT_STRIPE_LINKS=false` to disable them.
Local runs still default to off. This does not regenerate
existing Gmail drafts. Newsletter, paid, selected, uncertain and opted-out
recipients do not receive the offer. Standard publication review still applies.

- Featured: $19.95, or $15.96 before tax with SPOTWELCOME20.
- Spotlight Pro: $49.99, or $39.99 before tax with SPOTWELCOME20.
- The Stripe URL contains only the existing opaque submission UUID as
  `client_reference_id`. No email, tool name, or keys are in the URL.
  This is a reconciliation hint, not proof of identity or payment.
- Cold outreach still collects the product once before taking payment.
  Already-submitted founders are asked to reply instead of submitting again.

## Rollout and fulfillment checks

1. In Stripe, confirm both links map to the current, one-time USD price IDs
   and allow SPOTWELCOME20. Keep the redirect/confirmation from promising an
   automatic listing. Verify with a test-mode equivalent or an independently
   reconciled genuine payment that Stripe returns the supplied reference.
2. Cross-check the verified Checkout Session against the saved free submission:
   reference, submitter email (hold mismatches), paid status, configured
   Payment Link and price, final amount/discount/tax, and refund/dispute status.
   Check for a prior completed checkout for the same submission. Do not
   activate from a link click, success-page visit, or UUID alone.
3. The existing site-created Checkout Session flow and fulfillment checks are
   unchanged. Generic Payment Links do not include the site-generated metadata
   required by that reconciliation path. Until a dedicated payment-link
   reconciliation path is released, require an approved manual Stripe-to-
   submission check and manual fulfillment. If that handoff is not in place,
   set the variable to false.
4. Preview the first eligible Gmail draft, confirm both URLs and the non-offer
   cases, then send only after normal review. Set the variable to false to revert new
   drafts to the prior links. Review any existing drafts separately.

No production checkout, automatic sending, or new Stripe permissions are needed
to review the code or run the local tests.
