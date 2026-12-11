import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { NextRequest } from 'next/server'
import { middleware } from '../middleware'
import { privateBusinessRobots } from '../lib/business/metadata'
import { BUSINESS_PRIVATE_PREFIXES, BUSINESS_AUTHENTICATED_PATHS } from '../lib/business/routes'
import { generateMetadata as directoryMetadata } from '../app/directory/page'
import { readableLogoColors } from '../lib/logo-contrast'
import { TOOLS } from '../lib/data'
import { catalogSitemapEntries } from '../lib/catalog-sitemap'
import { canonicalUrl } from '../lib/site-seo'

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)])
}

test('every raw JSX image declares ALT explicitly; embedded HTML images do too', () => {
  let checked = 0
  for (const file of [...files('app'), ...files('components')].filter(f => /\.tsx$/.test(f))) {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    const visit = (node: ts.Node) => {
      if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText(source) === 'img') {
        checked++
        const alt = node.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.getText(source) === 'alt')
        assert.ok(alt && ts.isJsxAttribute(alt) && alt.initializer, file + ': image without ALT')
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  assert.ok(checked >= 6)
  for (const file of [...files('content'), 'components/founders/SubmitToolForm.tsx']) {
    for (const image of Array.from(readFileSync(file, 'utf8').matchAll(/<img\b[^>]*>/gi))) assert.match(image[0], /\balt\s*=/i, file)
  }
})

test('directory search/filter pages stay noindex with a clean canonical', () => {
  for (const searchParams of [{ category: 'AI Video' }, { q: 'pictory' }, { category: 'AI Video', q: 'pictory' }]) {
    const metadata = directoryMetadata({ searchParams })
    assert.deepEqual(metadata.robots, { index: false, follow: true })
    assert.deepEqual(metadata.alternates, { canonical: '/directory' })
  }
  assert.deepEqual(directoryMetadata({}).robots, { index: true, follow: true })
})

test('all protected workspace pages retain shared noindex and nofollow metadata', () => {
  assert.deepEqual(privateBusinessRobots, { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } })
  for (const path of [...BUSINESS_PRIVATE_PREFIXES, ...Array.from(BUSINESS_AUTHENTICATED_PATHS), '/business/workflows/[id]']) {
    const source = readFileSync('app' + path + '/page.tsx', 'utf8')
    assert.match(source, /robots:\s*privateBusinessRobots/, path)
    assert.match(source, /import.*privateBusinessRobots.*business\/metadata/, path)
  }
  for (const route of ['sign-in', 'sign-up', 'forgot-password', 'reset-password']) {
    assert.match(readFileSync('app/business/' + route + '/page.tsx', 'utf8'), /robots:\s*\{\s*index:\s*false,\s*follow:\s*true\s*\}/, route)
  }
})

test('unauthenticated workspace requests redirect to sign-in without exposing workspace content', async () => {
  const saved = process.env.NEXT_PUBLIC_SUPABASE_URL
  delete process.env.NEXT_PUBLIC_SUPABASE_URL
  try {
    for (const path of [...BUSINESS_PRIVATE_PREFIXES, ...Array.from(BUSINESS_AUTHENTICATED_PATHS), '/business/workflows/example']) {
      const response = await middleware(new NextRequest('https://www.aibeat.dev' + path, { headers: { host: 'www.aibeat.dev' } }))
      assert.equal(response.status, 307, path)
      const destination = new URL(response.headers.get('location')!)
      assert.equal(destination.pathname, '/business/sign-in')
      assert.equal(destination.searchParams.get('next'), path)
    }
  } finally {
    if (saved === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
    else process.env.NEXT_PUBLIC_SUPABASE_URL = saved
  }
})

function contrastRatio(a: string, b: string): number {
  function luminance(hex: string) {
    const expanded = hex.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3')
    const channels = [0, 2, 4].map(index => {
      const x = Number.parseInt(expanded.slice(index, index + 2), 16) / 255
      return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4
    })
    return channels.reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0)
  }
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (values[0] + .05) / (values[1] + .05)
}

test('fallback tool initials meet the normal-text contrast threshold for all catalog colors', () => {
  for (const color of ['#111', '#fff', '#777777', 'invalid', ...TOOLS.map(tool => tool.logo)]) {
    const pair = readableLogoColors(color)
    assert.ok(contrastRatio(pair.color, pair.background) >= 4.5, color)
  }
  assert.deepEqual(readableLogoColors('invalid'), { background: '#1e293b', color: '#ffffff' })
})

test('core modern body, muted copy, and link colors remain readable on theme surfaces', () => {
  const css = readFileSync('app/globals.css', 'utf8')
  const palettes = [
    css.match(/:root\s*\{([^}]+)\}/)?.[1],
    css.match(/:root\[data-site-theme='light'\]\s*\{([^}]+)\}/)?.[1],
  ]
  for (const palette of palettes) {
    assert.ok(palette)
    const get = (token: string) => palette.match(new RegExp('--aibeat-' + token + ': (#(?:[a-f0-9]{6}));', 'i'))?.[1]
    for (const fore of ['text', 'text-secondary', 'link-accent']) {
      const fg = get(fore)
      assert.ok(fg, fore)
      for (const back of ['bg', 'surface', 'bg-elevated']) {
        const bg = get(back)
        assert.ok(bg, back)
        assert.ok(contrastRatio(fg, bg) >= 4.5, fore + ' on ' + back)
      }
    }
  }
})

test('white action labels contrast against every gradient stop even with the shine overlay', () => {
  const css = readFileSync('app/globals.css', 'utf8')
  const gradient = css.match(/--aibeat-action-gradient: ([^;]+);/)?.[1]
  assert.ok(gradient)
  const stops = gradient.match(/#[a-f0-9]{6}/g) ?? []
  assert.equal(stops.length, 3)
  for (const stop of stops) {
    // Conservatively stack 4% base highlight with the peak 10% shine.
    const bright = [1, 3, 5].map(i => Math.ceil(255 * .136 + Number.parseInt(stop.slice(i, i + 2), 16) * .864))
      .map(channel => channel.toString(16).padStart(2, '0')).join('')
    assert.ok(contrastRatio('#ffffff', '#' + bright) >= 4.5, stop)
  }
})

test('editorial routes opt in to a shared full-width canvas without changing the homepage', () => {
  const editorialFiles = [
    'components/ui/DirectoryClient.tsx', 'app/tools/page.tsx', 'app/tools/[slug]/page.tsx', 'app/news/page.tsx',
    'app/news/[slug]/page.tsx', 'app/news/best-ai-writing-tools-2026/page.tsx', 'app/compare/page.tsx',
    'app/compare/[slug]/page.tsx', 'app/free-tools/page.tsx', 'app/free-tools/roi-calculator/page.tsx',
    'app/newsletter/page.tsx', 'app/unsubscribe/page.tsx', 'app/affiliate-disclosure/page.tsx', 'app/privacy/page.tsx',
    'app/categories/ai-transcription-subtitles/page.tsx',
  ]
  for (const file of editorialFiles) assert.match(readFileSync(file, 'utf8'), /className="editorial-page\b/, file)
  for (const file of ['app/page.tsx', 'app/marketing/page.tsx', 'app/business/page.tsx']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /className="editorial-page\b/, file)
  }
  const css = readFileSync('app/globals.css', 'utf8')
  assert.match(css, /body:has\(> main > \.editorial-page\)\s*\{\s*background: var\(--editorial-canvas\)/)
  assert.match(css, /body:has\(> main > \.editorial-page\) > :is\(main, nav, footer, \[data-site-topbar\]\)/)
})

test('editorial text colors have readable contrast on each surface in both themes', () => {
  const css = readFileSync('app/globals.css', 'utf8')
  const styles = [
    css.match(/^\.editorial-page\s*\{([^}]+)\}/m)?.[1],
    css.match(/^:root\[data-site-theme='light'\] \.editorial-page\s*\{([^}]+)\}/m)?.[1],
  ]
  for (const s of styles) {
    assert.ok(s)
    const lookup = (token: string) => {
      const rgb = s.match(new RegExp('--editorial-' + token + '-rgb: (\\d+ \\d+ \\d+);'))?.[1]
      assert.ok(rgb, token)
      return '#' + rgb.split(' ').map(channel => Number(channel).toString(16).padStart(2, '0')).join('')
    }
    for (const surface of ['paper', 'paper-2', 'paper-3']) {
      for (const ink of ['ink', 'ink-2', 'ink-3', 'ink-4', 'red', 'green', 'blue']) {
        assert.ok(contrastRatio(lookup(ink), lookup(surface)) >= 4.5, ink + ' on ' + surface)
      }
    }
    for (const accent of ['red', 'green', 'blue']) {
      assert.ok(contrastRatio(lookup(accent), lookup(accent + '-tint')) >= 4.5)
    }
  }
})

test('catalog sitemap entries list every public tool once, including both BPM products', () => {
  const urls = catalogSitemapEntries(TOOLS).map(({ url }) => url)
  const toolPrefix = canonicalUrl('/tools') + '/'
  assert.equal(new Set(urls).size, urls.length)
  assert.deepEqual(urls.filter(url => url.startsWith(toolPrefix)).sort(),
    TOOLS.map(tool => canonicalUrl(`/tools/${tool.slug}`)).sort())

  for (const [slug, url] of [
    ['bpm-finder', 'https://bpmfinder.io/'],
    ['bpm-finder-online', 'https://bpmfinderonline.com/'],
  ]) {
    assert.equal(TOOLS.find(tool => tool.slug === slug)?.websiteUrl, url)
    assert.ok(urls.includes(canonicalUrl(`/tools/${slug}`)))
  }
})
