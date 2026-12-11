# Catalog data repair before the language pilot

The live sitemap on Dec 11 contained 705 unique URLs, including 340 tool profiles. All four profiles in the Dec 11 catalog commit were present, but its new `bpmfinderonline.com` record reused the historical `bpm-finder` slug. The curated row won silently and displaced the separate `bpmfinder.io` record from the public catalog.

The original September catalog addition (`679f46a`) and the publication-date ledger identify `bpmfinder.io` as the historical owner of `/tools/bpm-finder`. Restore that address to the original product by giving the new `bpmfinderonline.com` listing the distinct `/tools/bpm-finder-online` path and visible name BPM Finder Online. Do not alias the two domains, redirect between their profiles or change the old listing's date. Use the new URL in any unsent confirmation for BPM Finder Online.

GMB Briefcase AI Website Builder, Doremi, Mashup Maker, and BPM Finder Online first appeared in `778d76c`. Their first-publication timestamp is the recorded ready time of its production deployment, [Dec 11 at 13:07:04.822 UTC](https://vercel.com/elementexperts-projects/aibeat/Ap7JamWwyaJJPuuUZnUCnPxhtyL9), not the time of this repair. The original BPM Finder keeps its September date.

The existing XML generator already draws from the merged catalog; its catalog mapping was extracted into a testable helper without changing the URL policy. A regression test asserts exact sitemap coverage of the effective catalog and separate URLs for the two distinct profiles (domain mapping is checked by slug). No language changes are included.
