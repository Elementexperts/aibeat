import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterLatestTools, latestPublishedTools } from '../lib/latest-tools'
import { TOOLS } from '../lib/data'
import history from '../data/tool-publication-dates.json'

const now = Date.parse('2026-12-06T12:00:00.000Z')
const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString()
const slugs = (items: { tool: { slug: string } }[]) => items.map(({ tool }) => tool.slug)

test('returns one newest-first list with no calendar cutoffs', () => {
  const catalog = ['older', 'recent', 'older-than-a-week', 'oldest'].map((slug) => ({ slug }))
  const dates = { recent: ago(1), older: ago(24), 'older-than-a-week': ago(169), oldest: ago(721) }
  const items = latestPublishedTools(catalog, dates, now)
  assert.deepEqual(slugs(items), ['recent', 'older', 'older-than-a-week', 'oldest'])
  assert.deepEqual(items.map(({ date }) => date), [ago(1), ago(24), ago(169), ago(721)])
})

test('excludes non-tools, future dates, undated items and invalid dates', () => {
  const result = latestPublishedTools([
    { slug: 'brand-new', directoryPublishedAt: ago(1) },
    { slug: 'brand-new', directoryPublishedAt: ago(2) },
    { slug: 'website', listingType: 'website', directoryPublishedAt: ago(1) },
    { slug: 'service', listingType: 'service', directoryPublishedAt: ago(1) },
    { slug: 'future', directoryPublishedAt: ago(-1) },
    { slug: 'invalid', directoryPublishedAt: '2026-11-31T00:00:00.000Z' },
    { slug: 'undated' },
  ], {}, now)
  assert.deepEqual(slugs(result), ['brand-new'])
})

test('a later catalog edit does not reset publication date; tool limit and tie order are stable', () => {
  const catalog = ['bravo', 'alfa', 'charlie'].map(slug => ({ slug, directoryPublishedAt: ago(1) }))
  const dates = { alfa: ago(30), bravo: ago(30), charlie: ago(48) }
  const result = latestPublishedTools(catalog, dates, now, 2)
  assert.deepEqual(slugs(result), ['alfa', 'bravo'])
  assert.ok(result.every(({ date }) => date === ago(30)))
})

test('every current public software listing has a real recorded first publication date', () => {
  const software = TOOLS.filter(tool => !tool.listingType || tool.listingType === 'software')
  const items = latestPublishedTools(software, history, Date.UTC(2100, 0, 1), software.length)
  assert.deepEqual(
    software.filter(tool => !items.some(item => item.tool.slug === tool.slug)).map(tool => tool.slug),
    [],
    'New manual listings need directoryPublishedAt (first publication, not the edit date)',
  )
  assert.equal(items.find(({ tool }) => tool.slug === 'imagebranch')?.date, '2026-12-05T22:50:29.000Z')
})

test('publication ranges change eligible tools, including the exact cutoff and no future listings', () => {
  const results = ['recent', 'day-boundary', 'week', 'month', 'old', 'future'].map((slug, i) => ({
    tool: { slug }, date: ago([1, 24, 168, 720, 721, -1][i]),
  }))
  assert.deepEqual(slugs(filterLatestTools(results, 'day', now)), ['recent', 'day-boundary'])
  assert.deepEqual(slugs(filterLatestTools(results, 'week', now)), ['recent', 'day-boundary', 'week'])
  assert.deepEqual(slugs(filterLatestTools(results, 'month', now)), ['recent', 'day-boundary', 'week', 'month'])
  assert.deepEqual(slugs(filterLatestTools(results, 'all', now)), ['recent', 'day-boundary', 'week', 'month', 'old'])
  assert.deepEqual(filterLatestTools(results.slice(2), 'day', now), [])
})
