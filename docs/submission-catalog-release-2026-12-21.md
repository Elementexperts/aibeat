# December 21 dictionary release

Adds 43 reviewed, standard unsponsored listings from the December 21 submission exports: 25 custom paid services and 18 tools/resources. Existing MakeMeme is retained without duplication. Zhahetao is held pending sufficient product documentation.

All 388 existing submitted records are preserved. The submitted catalog now contains 431 records; the merged directory contains 574 listings. Distinct products on the same domain retain separate product identities. New entries have no invented ratings or featured placement, and private submitter contacts are excluded.

The current main branch already resolves the GMB Briefcase and A2O Lite title overflows. This release preserves that implementation and adds an explicit regression for both title budgets and product names.

Validation: 32/32 focused catalog, tool SEO and latest-listing tests pass; full TypeScript, focused ESLint and whitespace checks pass. Tests use the Next-compatible automatic JSX runtime through an external temporary test configuration. The broader directory-filter suite reports 20 passes and 2 failures; the identical two failures reproduce on unchanged main (63cd622a): an obsolete sitemap source-string assertion and website score presentation. These baseline failures are outside this listing release and remain unresolved.

Branded reply drafts remain local and unsent. A Git push does not attest that the hosting deployment is live.
