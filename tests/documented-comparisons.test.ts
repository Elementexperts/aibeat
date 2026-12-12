import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COMPARISONS, getComparisonBySlug } from '../lib/comparisons'
import { COMPARISONS as oldComparisons } from '../lib/data'
import { DOCUMENTED_COMPARISONS } from '../data/documented-comparisons'

test('the ten new head-to-head comparisons add unique pages and preserve the existing matchups', () => {
  assert.equal(DOCUMENTED_COMPARISONS.length, 10)
  assert.equal(COMPARISONS.length, oldComparisons.length + 10)
  assert.equal(new Set(COMPARISONS.map(comp => comp.slug)).size, COMPARISONS.length)
  const pairs = COMPARISONS.map(({ toolA, toolB }) => [toolA.slug, toolB.slug].sort().join(':'))
  assert.equal(new Set(pairs).size, pairs.length)
  for (const old of oldComparisons) assert.equal(getComparisonBySlug(old.slug), old)
})

test('documentation-based comparisons have sources and do not fabricate ratings or affiliate relationships', () => {
  for (const doc of DOCUMENTED_COMPARISONS) {
    const live = getComparisonBySlug(doc.slug)!
    assert.ok(live.sources && live.sources.length >= 3)
    assert.ok(live.sources.every(({ label, url }) => label && new URL(url).protocol === 'https:'))
    assert.equal(new Set(live.sources.map(({ url }) => url)).size, live.sources.length)
    assert.equal(live.toolA.score, undefined)
    assert.equal(live.toolB.score, undefined)
    assert.equal(live.toolA.affiliateUrl, undefined)
    assert.equal(live.toolB.affiliateUrl, undefined)
    assert.ok(live.features.length >= 3 && live.pricingTable.length >= 2 && live.faq.length >= 2)
    assert.ok(live.related.every(slug => slug !== live.slug && getComparisonBySlug(slug)))
    assert.match(live.publishedAt, /^\d{4}-\d{2}-\d{2}$/)
  }
})
