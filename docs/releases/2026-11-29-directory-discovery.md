# Directory discovery release

Prepared against main `d6fea7daf607d0cc200ed42f58b2800304a1e931` on 29 November 2026.

## Changes

- Native tool-review category links and GET search point to the existing directory query contract.
- Tool-review cards gain semantic headings, named detail links, visible focus, wrapped metadata and a single-column narrow-screen layout.
- Directory filters are normalized and reconstructed from the URL, with refresh/Back/Forward restoration, stable global ranks, accessible result counts, clear actions and native search fallback.
- Client-only filter controls wait for hydration; search remains available without JavaScript.
- Existing main typography and sponsored category placements are retained. Paid placement remains separate from organic ranks. Tool identities, catalog records, affiliate destinations, payment products, workflows and migrations are unchanged.

## Verification

The integrated main-compatible release passed 44 directory/search/paid-placement/tool-SEO tests, focused TypeScript and ESLint. Full TypeScript passed with the existing lockfile-matched offline @vercel/analytics 2.0.1 declaration files mapped in a temporary compiler configuration because the shared dependency directory lacked that package. No package or source configuration was changed for tooling. News-quality tests were not rerun after their unrelated native-addon dependency was rejected by the restricted local runner; news source and workflows remain exactly as on main.

The preceding Nitro implementation passed 18 isolated Chromium checkpoints, including mobile/desktop layouts, keyboard category navigation, exact search, refresh/history, clear/pricing actions, canonical/noindex metadata, permanent tool-profile navigation and no-JavaScript search. That browser run qualified its retained Nitro source revision, not this main-compatible integration with the newer shared shell and sponsored placements. No production build, deployed-browser acceptance or provider verification is claimed for this release.

## Pending-change audit

Twenty of the 24 tracked modifications in the separate Desktop checkout already match main after newline normalization, including typography/navigation, news reliability, card refinements and footer updates. Four other Desktop snapshots differ from main and would remove newer homepage search, analytics, paid-placement integration or catalog records; they are preserved locally rather than copied as reversions. Older reviewed tool listings, including AI Calculators, are present on main even where original commit identities differ.

Nested worktrees, local security/C01 evidence, inert or unqualified founder/payment code, local authorization files, runtime artifacts and credentials are excluded. Neither original dirty worktree is reset, switched or cleaned. This release does not activate founder intake, payment cutover, C01, B-3 or N01. Original pending entries can remain visible because those worktrees retain their historical branch bases and protected work.
