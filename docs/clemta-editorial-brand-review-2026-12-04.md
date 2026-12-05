# Clemta editorial and official brand review — December 4, 2026

## Scope and baseline

Isolated worktree `.work-clemta-editorial`, branch `codex/clemta-editorial-accuracy`, baseline `0efb4682c353168435d274f4a82dad02b6884c1a`. No commit, push, deployment, database mutation or external communication is included. Unrelated root-worktree changes were preserved.

## Content changes

- `data/submitted-tools.ts`: official blue icon; EIN application assistance; banking application support; applicable state/federal tax filing support; exact service disclaimer and partnership disclosure. Existing service classification, Business category, canonical slug, URL and commercial flags retained.
- `content/articles/clemta-us-company-formation-for-international-founders.mdx`: corrected deck/body/table wording and exact disclosures. Existing title, slug, publication date and illustrated cover retained. Deck-derived SEO, Open Graph, Twitter and structured descriptions inherit the corrections.
- `lib/weekly-tools-newsletter.ts`: mixed selections identify founder services; Clemta spotlight includes the corrected description and disclosures in HTML/plaintext. Existing sponsor blocks, timing and affiliate configuration retained.
- `tests/clemta-editorial.test.ts`: content, service schema, canonical, disclosure and sponsor regression assertions.

No founder-count, pre-EIN Mercury, automated bookkeeping or automatic categorization claims are introduced. Their future use requires current official evidence and applicable conditions. Banking support never guarantees approval. No discounts, promotional codes or compensated referral URLs were activated.

## Official assets

Source: founder-supplied `Clemta Logo (1) (1).zip`. Only six PNGs extracted; macOS metadata excluded. Original files remain outside the production bundle in `tmp-review/clemta-originals/`; the supplied ZIP is untouched.

| Original | Delivery under public/images/partners/clemta | Dimensions |
| --- | --- | --- |
| clemta black-blue(MAIN).png | logo-light.png | 960 × 212 |
| clemta white-blue.png | logo-dark.png | 960 × 215 |
| clemta white.png | logo-white.png | 960 × 215 |
| Fav Icon 512px.png | icon-blue.png | 256 × 256 |
| Fav Icon 512px-1.png | icon-dark.png | 256 × 256 |
| Fav Icon 512px-2.png | icon-light.png | 256 × 256 |

Proportional resizing retains alpha, colors and full artwork. `public/tool-logos/clemta.png` also uses the official blue icon for legacy URL compatibility.

`components/partners/ClemtaWordmark.tsx` and its CSS module share theme-aware decorative wordmarks between `app/tools/[slug]/page.tsx` and `app/news/[slug]/page.tsx`. Existing accessible headings remain. CSS uses the existing root theme attribute, a fixed aspect-ratio wrapper, object-fit containment and no inversion or added background. No client hooks or hydration-dependent logo selection.

## Newsletter

`tmp-review/batch11.html` and `.txt` are review-only generated previews. The icon uses the absolute HTTPS production path, which will become available after an approved deployment. Browser preview substitutes the local asset; it is not proof of current production availability. Existing sent newsletters and social posts were not edited. No matching Clemta/Batch 11 Gmail draft was found during inspection.

## Sponsorship and commercial dependencies

The agreed dedicated sponsorship commencement remains December 9, 2026. This task does not activate it. No executable Clemta schedule was found in the audited repository baseline; an official banner and approved campaign configuration are still required. Existing Delibora/Pictory timing and other placements remain unchanged. Future compensated referral activation must include affiliate disclosures and sponsored link attributes.

## Rollback

Before release, discard only this worktree's reviewed Clemta diff and newly added assets/component/test. After a separately approved release, revert its eventual scoped commit and redeploy the prior revision. No database rollback is required. Retain the legacy icon path; do not remove assets referenced by already distributed emails. Do not reset unrelated work.

## Validation results

- 44 relevant tests passed, zero failures or skips (editorial, submitted tools, tool/news SEO, scheduled drafts and paid placements).
- TypeScript passed; targeted ESLint passed; production build passed (676 generated pages).
- Build warnings: existing shared ToolLogo native-image warning, stale Browserslist data and webpack cache-size advice. Initial sandboxed font download failed; the sanitized build with permitted font-network access succeeded. No application credentials were inherited.
- Eight browser combinations: listing/article × 1440/390px × light/dark. Correct visible wordmark, decoded assets, canonical URLs, no horizontal overflow, no page/hydration errors.
- Actual theme-button switch retained identical wordmark box: x152, y268.234375, 240 × 53.8125px. Directory card loaded the official blue icon after scrolling into view. All six local asset URLs returned 200.
- Axe main-content scan: listing clear in all four combinations. Article reports five existing `link-in-text-block` violations in each combination (body links use color alone). These pre-existing body links and their styling were not changed. This is not a claim of full-site WCAG compliance.
- External badge requests were deliberately blocked in local screenshots, so footer badges can appear broken; this does not indicate a changed production asset. Newsletter preview maps available production-path images to local files and blocks external effects.

## Review artifacts

All under `tmp-review/` (local QA evidence; not intended as production assets):

- `before-listing-1440.png`, `before-listing-390.png`: earlier December 4 listing validation captures, copied from the submissions worktree.
- `listing-1440-light.png`, `listing-1440-dark.png`, `listing-390-light.png`, `listing-390-dark.png`.
- `article-1440-light.png`, `article-1440-dark.png`, `article-390-light.png`, `article-390-dark.png`.
- `newsletter.png`, `batch11.html`, `batch11.txt`.
- `browser-results.json`, `theme-assets.json`, `tests-final.log`, `build.log`.

## Readiness

CONDITIONAL GO for the scoped editorial and official-asset release, subject to explicit release approval. No push or deployment performed. Dedicated December 9 sponsorship activation remains separate and not ready until the official banner and approved scheduling configuration are supplied. Existing article-link accessibility findings are documented for follow-up. Canonical paths, service taxonomy, illustration, publication date, other customers and commercial settings remain intact.
