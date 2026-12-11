import { HOME_LANGUAGES, HOME_LANGUAGE_ALTERNATES, LOCALIZED_HOME_COPY, type LocalizedHomeLanguage } from './home-locales'

const destinations = ['/directory', '/news', '/submit'] as const
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Standalone document preserves the static English layout and sets the correct
 * document language without changing routing or rendering for existing pages. */
export function localizedHomeResponse(language: LocalizedHomeLanguage): Response {
  const copy = LOCALIZED_HOME_COPY[language]
  const title = esc(copy.title) + ' | AIBeat'
  const canonical = HOME_LANGUAGE_ALTERNATES[language]!
  const alternates = Object.entries(HOME_LANGUAGE_ALTERNATES).map(([lang, href]) =>
    `<link rel="alternate" hreflang="${lang}" href="${esc(href)}">`).join('\n')
  const links = copy.links.map((label, index) =>
    `<a class="action" href="${destinations[index]}" hreflang="en">${esc(label)} <span lang="en">(English)</span></a>`).join('')
  const cards = copy.cards.map(([heading, body]) =>
    `<article class="card"><h3>${esc(heading)}</h3><p>${esc(body)}</p></article>`).join('')
  const switcher = HOME_LANGUAGES.map(({ language: lang, label, path }) =>
    `<a href="${path}" lang="${lang}" hreflang="${lang}"${lang === language ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('')
  const html = `<!doctype html>
<html lang="${language}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${esc(copy.body)}">
<link rel="canonical" href="${canonical}">
${alternates}
<meta property="og:type" content="website"><meta property="og:site_name" content="AIBeat">
<meta property="og:title" content="${title}"><meta property="og:description" content="${esc(copy.body)}">
<meta property="og:url" content="${canonical}">
<link rel="icon" href="/favicon-48.png"><link rel="stylesheet" href="/locale-home.css">
</head>
<body>
<header><div class="wrap top"><span class="brand">AIBeat</span><span class="tag">${esc(copy.tag)}</span></div></header>
<main class="wrap"><section class="hero">
<h1>${esc(copy.title)}</h1><p>${esc(copy.body)}</p>
<div class="actions" aria-describedby="english-note">${links}</div><p id="english-note">${esc(copy.note)}</p>
</section>
<section><h2>${esc(copy.section)}</h2><div class="grid">${cards}</div></section>
</main>
<footer><div class="wrap"><h2 id="language">${esc(copy.language)}</h2>
<nav class="langs" aria-labelledby="language">${switcher}</nav><p class="fine">© 2026 AIBeat.dev</p></div></footer>
</body></html>`
  const headers: Record<string, string> = {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Language': language,
  }
  if (process.env.VERCEL_ENV === 'preview') headers['X-Robots-Tag'] = 'noindex'
  return new Response(html, { headers })
}
