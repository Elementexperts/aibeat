import assert from 'node:assert/strict'
import test from 'node:test'
import { TOOLS, getToolBySlug } from '../lib/data'
import { toolDescription, toolMetadata, toolSchema } from '../lib/tool-seo'
import { isTranscriptionPick, TRANSCRIPTION_ALTERNATIVES, TRANSCRIPTION_GUIDE_PATH, TRANSCRIPTION_PICKS } from '../lib/transcription-guide'
import { filterDirectoryTools } from '../lib/directory-filters'
import { metadata as guideMetadata } from '../app/categories/ai-transcription-subtitles/page'
import evidence from './fixtures/bing-seo-before.json'

test('all catalog descriptions are unique, bounded and based on product data', () => {
  const descriptions = TOOLS.map(toolDescription)
  assert.equal(new Set(descriptions).size, TOOLS.length)
  for (const tool of TOOLS) {
    const metadata = toolMetadata(tool)
    const description = metadata.description!
    assert.ok(description.length <= 160, tool.slug)
    if (tool.slug !== 'muse-video') assert.ok(description.length >= 120, tool.slug)
    assert.ok(description.includes(tool.name), tool.slug)
    assert.doesNotMatch(description, /Honest .* review|Updated for 2026|Free listing submitted/)
    assert.equal(metadata.openGraph?.description, description)
    assert.equal(metadata.twitter?.description, description)
    assert.deepEqual(metadata.alternates, { canonical: 'https://www.aibeat.dev/tools/' + tool.slug })
    assert.ok((String(metadata.title) + ' | AIBeat.dev').length <= 65, tool.slug)
  }
})

test('title fallback handles a product name longer than the available title space', () => {
  const name = 'A'.repeat(80)
  const { title } = toolMetadata({ ...TOOLS[0], name })
  assert.equal(String(title), 'A'.repeat(51) + '…')
  assert.equal((String(title) + ' | AIBeat.dev').length, 65)
})

test('supplied failing tool URLs now have product-specific descriptions', () => {
  const rows = evidence.filter(row => new URL(row.url).pathname.startsWith('/tools/'))
  assert.equal(rows.length, 37)
  for (const row of rows) {
    const tool = TOOLS.find(tool => '/tools/' + tool.slug === new URL(row.url).pathname)!
    assert.ok(tool, row.url)
    const description = toolDescription(tool)
    assert.notEqual(description, row.description)
    assert.ok(description.length >= 120 && description.length <= 160, row.url)
  }
  assert.match(toolDescription(TOOLS.find(t => t.slug === 'pictory')!), /scripts, blog posts/)
})

test('identify title outliers from captured evidence before shortening them', () => {
  const outliers = evidence.filter(row => row.titleLength > 65)
  assert.deepEqual(outliers.map(row => new URL(row.url).pathname).sort(), ['/tools/reverse-image-location', '/tools/vedic-astrology-chart'])
  for (const row of evidence.filter(row => new URL(row.url).pathname.startsWith('/tools/'))) {
    const tool = TOOLS.find(t => '/tools/' + t.slug === new URL(row.url).pathname)!
    const title = String(toolMetadata(tool).title) + ' | AIBeat.dev'
    if (isTranscriptionPick(tool.slug)) assert.doesNotMatch(title, /Review/)
    else if (row.titleLength <= 65) assert.equal(title, row.title)
    else assert.ok(title.length < row.titleLength)
  }
})

test('sparse submissions do not become invented pricing or feature claims', () => {
  const muse = TOOLS.find(t => t.slug === 'muse-video')!
  assert.equal(toolDescription(muse), 'Muse Video (test). Listed in AIBeat’s AI Video directory.')
  const rewords = TOOLS.find(t => t.slug === 'rewords-ai')!
  assert.match(toolDescription(rewords), /preserving meaning and tone/)
  assert.doesNotMatch(toolDescription(rewords), /free|paid/i)
  const whitespace = { ...rewords, description: '  AI rewriter   for text.  ', pricing: 'From $10/mo' }
  assert.doesNotMatch(toolDescription(whitespace), / {2}|\n/)
  assert.match(toolDescription(whitespace), /From \$10\/mo/)
})

test('transcription guide picks have evidence and two valid editorial alternatives', () => {
  assert.equal(Object.keys(TRANSCRIPTION_PICKS).length, 5)
  for (const slug of Object.keys(TRANSCRIPTION_PICKS)) {
    assert.ok(isTranscriptionPick(slug))
    assert.ok(getToolBySlug(slug), slug)
    assert.match(TRANSCRIPTION_PICKS[slug].source, /^https:\/\/.+\/pricing$/)
    const alternatives = TRANSCRIPTION_ALTERNATIVES[slug]
    assert.equal(new Set(alternatives).size, 2)
    assert.ok(alternatives.every(alt => alt !== slug && getToolBySlug(alt) && TRANSCRIPTION_PICKS[alt].fit))
    assert.doesNotMatch(String(toolMetadata(getToolBySlug(slug)!).title), /Review/)
  }
  assert.equal(isTranscriptionPick('constructor'), false)
})

test('transcription guide uses a clean self-canonical', () => {
  const canonical = 'https://www.aibeat.dev' + TRANSCRIPTION_GUIDE_PATH
  assert.equal(guideMetadata.alternates?.canonical, canonical)
  assert.equal(guideMetadata.openGraph && 'url' in guideMetadata.openGraph && guideMetadata.openGraph.url, canonical)
})


test('Intelligenz Welt is an unpaid website, searchable without software markup', () => {
  const site = getToolBySlug('intelligenz-welt')!
  assert.equal(site.listingType, 'website')
  assert.equal(site.category, 'AI News & Resources')
  assert.equal(site.featured, false)
  assert.equal(site.rating, null)
  assert.equal(site.websiteUrl, 'https://intelligenz-welt.de/')
  assert.equal(site.affiliateUrl, site.websiteUrl)
  assert.equal(site.affiliateOffer, undefined)
  assert.ok(filterDirectoryTools(TOOLS, { q: 'Intelligenz Welt', category: site.category, pricing: '' }).includes(site))
  const schema = toolSchema(site)
  assert.equal(schema['@type'], 'WebPage')
  assert.deepEqual(schema.mainEntity, { '@type': 'WebSite', name: site.name, url: site.websiteUrl })
  assert.equal('applicationCategory' in schema, false)
  assert.match(String(toolMetadata(site).title), /AI News & Resources/)
})


test('previous long-name outliers keep product identity within the title budget', () => {
  for (const slug of ['gmb-briefcase-ai-website-builder', 'a2o-lite-neon-ai-dance-generator']) {
    const tool = TOOLS.find(item => item.slug === slug)!
    assert.ok(tool)
    const title = String(toolMetadata(tool).title) + ' | AIBeat.dev'
    assert.ok(title.length <= 65, slug)
    assert.ok(title.includes(tool.name), slug)
  }
})
