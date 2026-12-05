# AIBeat Badge System V2 — Implementation Report

## Scope and baseline

Isolated worktree `.work-badge-v2`, branch `codex/backlink-badges-v2`, baseline `afea8445477a45cd2a16025ffe820fe912d52909`. Implementation only: no commit, push, deployment, database changes, email, payment or commercial activation.

## Existing badge audit

- Three legacy 180 × 48 SVGs under `public/badges/`: default, dark and light. All retain original source content (normalizing Git checkout line endings).
- `SubmitToolForm` generated one homepage-linked visual snippet and one text link. Clipboard errors were not explained; no design selection or downloads existed.
- Verification accepted general AIBeat URLs (`/`, `/tools`, `/submit`) and recognized only the legacy asset paths. It did not bind a badge to a tool listing.
- Existing regex inspection could count markup in comments/scripts, confuse data attributes with actual attributes, and stop searching after an unrelated image. Domain comparison used the final two labels, incorrectly treating unrelated co.uk domains as the same site.
- There was no per-listing badge generator. Existing slugs come from the published TOOLS catalog.

## New visual system and assets

| Design | Display size | SVG | PNG |
| --- | --- | --- | --- |
| Premium | 220 × 64 | /badges/v2/listed-on-aibeat-premium.svg | /badges/v2/listed-on-aibeat-premium.png |
| Light | 220 × 64 | /badges/v2/listed-on-aibeat-light.svg | /badges/v2/listed-on-aibeat-light.png |
| Compact | 170 × 44 | /badges/v2/listed-on-aibeat-compact.svg | /badges/v2/listed-on-aibeat-compact.png |

PNG files are 2× native resolution. Versioned URLs use `https://www.aibeat.dev`. SVGs include a title/description and no scripts, external resources or animation. Navy #101827, violet-blue AI mark, legible white/dark wordmarks, restrained borders and rounded corners. No Verified award claims. Legacy assets are not overwritten.

## UI and installation

- `app/badges/page.tsx`: server-supplied list of published tool names/slugs, optional `?tool=` preselection, noindex utility page.
- `components/badges/BadgePicker.tsx` and `.module.css`: native keyboard-accessible radio selection, dark/light preview background, SVG/PNG format selection, HTML copying with manual fallback, downloads, installation instructions and optional installation check.
- `components/ui/ToolShareLinks.tsx`: listing-only badge-generator link; article sharing remains unchanged.
- `components/founders/SubmitToolForm.tsx`: adds the V2 picker link and explicit nofollow/legacy support. Existing legacy snippets, submission bypass and checkout flows are preserved.
- `lib/aibeat-badges.ts`: allowlisted variants/formats, canonical slug validation, dimensions and safe HTML generation. No arbitrary URL or redirect input. Slugs must also exist in the server catalog before they enter the picker or verification API.

Badges link to `/tools/{slug}`. New embeds default to `rel="noopener noreferrer nofollow"`. No followed backlink requirement. Pending products are instructed to wait for publication; no guessed slugs or duplicate listings are created.

## Verification compatibility and corrections

- `lib/aibeat-link-verification.ts`: V2 requires an exact published listing destination and an approved SVG/PNG asset inside the same anchor. The website must match the selected listing; absent explicit context, the server resolves it from the submitted official website identity.
- Legacy homepage badges and text backlinks remain recognized, including nofollow/sponsored relations and legacy asset cache-busting queries. They are installation evidence, not proof of listing identity or ownership.
- Rejects wrong listings, arbitrary images, data-attribute impersonation, inert markup, hidden ancestors, srcset/picture substitutions and unsafe destinations. Keeps searching past unrelated links/images.
- Redirects must remain HTTPS on the official site or its subdomains; credentials, nonstandard ports and IP literals are rejected. Unrelated public-suffix siblings are no longer accepted. Response body is capped while streaming.
- `app/api/submissions/verify-aibeat-link/route.ts`: validates input shape and catalog slug; derives official website from the catalog for listing checks. No submission/payment mutation occurs here.

## Preservation

No changes to founder package definitions, commercial-v2, Stripe/webhooks, partner commission code, authentication, existing listing records, SEO metadata, canonical URLs, submission storage or database policies. Root worktree and other worktrees remain untouched. New UI has no analytics events or external provider actions. Local browser tests mock installation responses and block nonlocal requests.

## Remaining limitations

- Static HTML inspection is intentionally not a browser renderer. External CSS, JavaScript insertion, visually obscured content and CDN/self-hosted/re-encoded badge copies require manual review; standard hosted embeds are the supported automatic path.
- Legacy homepage badges cannot establish a particular listing identity; they remain supported without forcing replacement.
- The existing public verification transport uses native fetch without DNS address pinning. Hostname checks do not fully protect against DNS rebinding or a public hostname resolving to a private address. This pre-existing transport risk remains a production-hardening dependency; no claim of complete SSRF protection is made.
- Existing forms' commercial wording and legacy snippets were not redesigned beyond the badge link; no commercial policy changes were authorized.
- No real third-party installation was created or contacted during browser tests. Real-site checks require the assets to be deployed after separate approval.

## Rollback and release

Before release, discard only the scoped badge diff and new V2 files if desired. After a separately approved release, revert its scoped code commit but keep hosted V2 image paths available if external sites have embedded them. Never remove legacy badge URLs. No database rollback is required.

Production recommendation: CONDITIONAL GO for review of the design/UI and backward-compatible embeds. Address the documented public-verifier DNS transport risk before treating the installation checker as fully security-qualified. Deployment remains unauthorized.

## Completed validation

- 36/36 badge, founder-service, submitted-tool and tool-SEO tests passed; evidence: `tmp-review/tests-final.log`.
- Targeted ESLint passed. Full production build, including TypeScript checking and 686 static pages, passed; evidence: `tmp-review/lint.log` and `tmp-review/build.log`. Existing nonblocking Browserslist/cache and ToolLogo image warnings remain.
- Local production browser checks passed at 1440px and 390px in dark and light themes: no page errors, no horizontal overflow, and no axe violations within the main content. Evidence: `tmp-review/browser-results.json` and four viewport/theme screenshots.
- 24 design/format/viewport-theme combinations passed actual clipboard and download checks. Keyboard selection, denied clipboard fallback, unknown listing handling, mocked installation success/failure, and API invalid-slug rejection were verified.
- Visual inspection confirmed the three badge designs and desktop picker. The existing delayed newsletter popup can overlay the page; the clean preview dismisses it through its existing session flag, without changing application behavior.
- All three legacy SVGs match the baseline after Git line-ending normalization. No unrelated tracked files were changed.
- Tests used a localhost production build with a sanitized environment and blocked external browser requests. Installation outcomes were mocked; these are not claims of live third-party verification.

Additional changed file: `tests/aibeat-badges.test.ts`. The six asset files and all implementation files are enumerated above. Local helpers, logs, downloads and screenshots under `tmp-review/` are review evidence, not release files; `debug.log` is a local runtime artifact. Exclude them from any future scoped commit.

## Authorized main integration

Rebased the approved badge commit onto current main b4ccee8, preserving four newer upstream commits. Expanded regression checks passed 64/64 using a local automatic JSX-runtime configuration. The upstream website-schema regression test accessed an intentionally absent software-only property, causing TypeScript TS2339; its assertion was changed to an equivalent type-safe property-absence check. No application behavior was changed by that compatibility correction. Local runtime artifacts remain excluded from commits.
