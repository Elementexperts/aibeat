# AIBeat Form Acknowledgment Drafts

Runs hourly at :13. In manual mode, leave **dry_run** on to see counts without touching Gmail or the checkpoint. Production only creates drafts from new records since rollout; no automatic sending, historical backfill, change to Supabase rows, or change to the existing published-listing confirmation.

- **Newsletter request:** acknowledges the submitted request and links to the Daily Brief. It does not claim subscription activation or include promotions.
- **Already paid, selected Spotlight, or uncertain:** a thank-you naming the tool, no upgrade link or code, and no second payment request.
- **Verified free:** thanks the founder and optionally offers Featured/Pro priority review. Slots are subject to availability. The two links open the corresponding AIBeat package form, not an unverified direct-payment link. They do not promise a waived wait, approval, traffic, or an expedited listing date.

Free offers are optional and fail closed: configure the Actions secret `STRIPE_ACK_READ_KEY` with a live restricted key that has **Checkout Sessions read only** if you want to enable them. The workflow will not use the application payment key. It checks the matching recipient’s entire saved plan history and live hosted Checkout records (including guest sessions). No code is offered when a paid/uncertain plan, a matching checkout, missing credentials, incomplete history, or an unidentifiable paid session prevents a clean decision. Do not pass Stripe keys through chat or commit them. Off-platform payments not recorded in either source need manual review before sending an offer.

Recipient opt-outs are checked through the existing suppression service before drafting and again before Gmail writes. The committed checkpoint contains only keyed hashes and a reserved/complete status, never contact details or Gmail IDs. Keep the Gmail OAuth client secret stable for continuity; during a planned rotation, pause this workflow, reconcile drafts, and move the rollout cutoff forward before enabling the new key. Uncertain writes are lookup-only to prevent duplicate drafts.
