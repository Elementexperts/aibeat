# Daily Gmail Spotlight drafts

**AIBeat Daily Lead Discovery** runs at 04:00 UTC (09:00 in Tashkent). Its Gmail step builds one unsent draft per eligible lead when the existing `GMAIL_OUTREACH_DRAFTS_ENABLED` gate is on. It does not send. The separate Kit workflow is unchanged.

The shared, approved campaign lives in `data/outreach/templates/spotlight-promo.html` and `spotlight-promo.txt`. Only the greeting and opening sentence are lead-specific. The builder uses a short reviewed note or the tool name and known listing source/category; it does not paste scraped descriptions. The common copy contains the monthly performance figures and separate directory total, the three Spotlight packages, the public offers, and the Submit and LinkedIn links. The private partner code is not in these templates.

Update both formats together when prices, promotions, or audience figures change. Do not rotate the Gmail deduplication key when editing a template. The current queue, suppression and archive rules, per-contact reservation, and sending restrictions are unchanged.

To check rendering and draft behavior offline:
```sh
node --import tsx --test tests/daily-outreach-drafts.test.ts tests/daily-lead-discovery.test.ts tests/gmail-scheduled-drafts.test.ts
```
