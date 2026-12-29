# Tool submission receipts

Deploy the hourly acknowledgment source filter on main before enabling delivery.
Apply 202612290001_tool_receipt_step.sql on the verified submission project.
Confirm server-only SUPABASE_SERVICE_ROLE_KEY, EMAIL_SUPPRESSION_SERVICE_ROLE_KEY,
RECEIPT_GMAIL_CLIENT_ID, RECEIPT_GMAIL_CLIENT_SECRET and RECEIPT_GMAIL_REFRESH_TOKEN with Gmail send
access for hello@aibeat.dev. EMAIL_SUPPRESSION_SUPABASE_URL and
NEXT_PUBLIC_SUPABASE_URL must resolve to the same verified project with the
delivery hold and suppression checks installed. Enable TOOL_RECEIPTS_ENABLED=true
only in Vercel production and redeploy. Verify with a controlled submission.

New site submissions marked receiptDelivery=immediate bypass the hourly draft
queue even on failure. Historical submissions stay draft-only. Gmail acceptance
is not inbox delivery. Inspect payload.receiptState by submission ID. An absent
state can indicate configuration failure or an excluded internal address.
Blocked and limited receipts are intentionally skipped. Limits per rolling hour
are one per email and URL, three per address and 60 overall. For failed, reserved
or uncertain states inspect Gmail Sent before any manual follow-up. Never
automatically retry. Disable the flag and redeploy to resume draft-only intake.
Keep the hourly exclusion filter in place to prevent duplicate receipts.
