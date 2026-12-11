// Run after npm run build: npm run test:seo-built
import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import { TOOLS } from '../lib/data'
import { toolMetadata } from '../lib/tool-seo'
import { TRANSCRIPTION_GUIDE_PATH, TRANSCRIPTION_PICKS } from '../lib/transcription-guide'
import evidence from './fixtures/bing-seo-before.json'

function decode(value: string) {
  return value.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
}

test('production HTML has the expected bounded tool metadata and semantic logo ALT', () => {
  const descriptions = new Set<string>()
  for (const tool of TOOLS) {
    const html = readFileSync('.next/server/app/tools/' + tool.slug + '.html', 'utf8')
    const title = decode(html.match(/<title>(.*?)<\/title>/)![1])
    const description = decode(html.match(/<meta name="description" content="([^"]*)"/)![1])
    const expected = toolMetadata(tool)
    assert.equal(title, String(expected.title) + ' | AIBeat.dev', tool.slug)
    assert.equal(description, expected.description, tool.slug)
    assert.ok(title.length <= 65)
    assert.ok(description.length <= 160)
    for (const property of ['property="og:description"', 'name="twitter:description"']) {
      const tag = html.match(new RegExp('<meta ' + property + ' content="([^"]*)"'))
      assert.equal(decode(tag![1]), description, tool.slug)
    }
    if (tool.logoUrl) {
      const altTexts = Array.from(html.matchAll(/<img\b[^>]*\balt="([^"]*)"/g), match => decode(match[1]))
      assert.ok(altTexts.includes(tool.name + ' logo'), tool.slug)
    }
    descriptions.add(description)
  }
  assert.equal(descriptions.size, TOOLS.length)
})

test('rendered images on supplied static pages retain ALT, including decorative empty ALT', () => {
  let pages = 0
  let images = 0
  for (const row of evidence) {
    const file = '.next/server/app' + new URL(row.url).pathname + '.html'
    if (!existsSync(file)) continue // Dynamic directory/auth routes are covered by robots tests.
    pages++
    for (const image of Array.from(readFileSync(file, 'utf8').matchAll(/<img\b[^>]*>/gi))) {
      images++
      assert.match(image[0], /\balt="[^"]*"/, row.url)
    }
  }
  assert.ok(pages >= 40, 'Missing production HTML; run npm run build first')
  assert.ok(images > 0)
})

test('built workflow guide is linked, indexable, and contains five tracked profile links', () => {
  const html = readFileSync('.next/server/app' + TRANSCRIPTION_GUIDE_PATH + '.html', 'utf8')
  const canonical = 'https://www.aibeat.dev' + TRANSCRIPTION_GUIDE_PATH
  assert.ok(html.includes('<link rel="canonical" href="' + canonical + '"'))
  assert.match(html, /<meta name="robots" content="index, follow"/)
  assert.match(html, /<h1[^>]*>AI Transcription &amp; Subtitle Tools<\/h1>/)
  const categories = readFileSync('.next/server/app/categories.html', 'utf8')
  assert.ok(categories.includes('href="' + TRANSCRIPTION_GUIDE_PATH + '"'))
  for (const slug of Object.keys(TRANSCRIPTION_PICKS)) {
    assert.ok(html.includes('href="/tools/' + slug + '"'))
    assert.ok(html.includes('data-directory-tool="' + slug + '"'))
    const profile = readFileSync('.next/server/app/tools/' + slug + '.html', 'utf8')
    assert.ok(profile.includes('href="' + TRANSCRIPTION_GUIDE_PATH + '"'))
    assert.ok(profile.includes('Provider pricing'))
  }
})


test('the publication has a website listing and both pages link to each other', () => {
  const articlePath = '/news/intelligenz-welt-ai-news-and-model-radar'
  const listingPath = '/tools/intelligenz-welt'
  const read = (path: string) => readFileSync('.next/server/app' + path + '.html', 'utf8')
  const listing = read(listingPath)
  const article = read(articlePath)
  assert.ok(listing.includes('href="' + articlePath + '"'))
  assert.ok(article.includes('href="' + listingPath + '"'))
  assert.match(listing, /"@type":"WebSite","name":"Intelligenz Welt"/)
  assert.doesNotMatch(listing, /"@type":"SoftwareApplication"/)
  assert.match(listing, /Website overview/)
  assert.doesNotMatch(listing, /Compare head to head|Not yet rated/)
  assert.doesNotMatch(read('/free-tools'), /href="\/tools\/intelligenz-welt"/)
  assert.doesNotMatch(read('/tools'), /href="\/tools\/intelligenz-welt"/)
})

test('the paused Marketing page redirects to Spotlight without being listed or promoted', () => {
  const routes = JSON.parse(readFileSync('.next/routes-manifest.json', 'utf8'))
  const redirect = routes.redirects.find((entry: { source?: string }) => entry.source === '/marketing')
  assert.equal(redirect?.destination, '/spotlight')
  assert.equal(redirect?.statusCode, 307)
  assert.equal(existsSync('.next/server/app/marketing.html'), false)
  const home = readFileSync('.next/server/app/index.html', 'utf8')
  assert.doesNotMatch(home, /href="\/marketing(?:["#?\/])/)
  assert.match(home, /href="\/spotlight"/)
  const sitemap = readFileSync('.next/server/app/sitemap.xml.body', 'utf8')
  assert.doesNotMatch(sitemap, /<loc>https:\/\/www\.aibeat\.dev\/marketing<\/loc>/)
  assert.match(sitemap, /<loc>https:\/\/www\.aibeat\.dev\/spotlight<\/loc>/)
})
