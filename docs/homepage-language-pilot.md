# AIBeat homepage language pilot

English stays on `/`; native labels in the shared footer point to the approved Simplified Chinese (`/zh-hans`), Traditional Chinese (`/zh-hant`), and Japanese (`/ja`) starter homepages. These are localized entry points; the full directory, news, and submission workflow continue in English and are labelled accordingly.

The localized pages serve a static, first-party HTML document with the correct document language. They share one locale registry with the existing Next.js homepage, its footer, and the sitemap. The three intentionally small route handlers let us avoid moving the existing app tree or making the English homepage dynamic. No language cookies, redirects, third-party scripts, or account and payment changes are part of the pilot.

Review the copy with native readers before production. Check the four canonical and reciprocal alternate tags and the sitemap; then follow click and impression trends for the localized URLs in Search Console. Do not infer language preference from Direct traffic or country alone. These starter routes do not add analytics tracking. Evaluate German, Spanish and French separately after the first pilot shows demand.

The existing canonical-host redirect for Vercel is unchanged. This means a direct `.vercel.app` branch URL may lead to the current production website, not the draft implementation. Use the local preview or built-route verification for this round.
