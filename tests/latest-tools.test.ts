import assert from 'node:assert/strict'
import { test } from 'node:test'
import { latestToolBoards } from '../lib/latest-tools'
import { TOOLS } from '../lib/data'
import history from '../data/tool-publication-dates.json'

const now = Date.parse('2026-12-06T12:00:00.000Z')
const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString()
const slugs = (items: { tool: { slug: string } }[]) => items.map(({ tool }) => tool.slug)

test('publication-date windows are cumulative with inclusive boundaries', () => {
  const catalog = ['recent', 'day-edge', 'week-edge', 'month-edge', 'older'].map((slug) => ({ slug }))
  const dates = { recent: ago(1), 'day-edge': ago(24), 'week-edge': ago(168), 'month-edge': ago(720), older: ago(721) }
  const boards = latestToolBoards(catalog, dates, now)
  assert.deepEqual(slugs(boards.day.items), ['recent', 'day-edge'])
  assert.deepEqual(slugs(boards.week.items), ['recent', 'day-edge', 'week-edge'])
  assert.deepEqual(slugs(boards.month.items), ['recent', 'day-edge', 'week-edge', 'month-edge'])
  assert.deepEqual(slugs(boards.all.items), ['recent', 'day-edge', 'week-edge', 'month-edge', 'older'])
})

test('excludes non-tools, future dates, undated items and invalid dates', () => {
  const result = latestToolBoards([
    { slug: 'brand-new', directoryPublishedAt: ago(1) },
    { slug: 'brand-new', directoryPublishedAt: ago(2) },
    { slug: 'website', listingType: 'website', directoryPublishedAt: ago(1) },
    { slug: 'service', listingType: 'service', directoryPublishedAt: ago(1) },
    { slug: 'future', directoryPublishedAt: ago(-1) },
    { slug: 'invalid', directoryPublishedAt: '2026-11-31T00:00:00.000Z' },
    { slug: 'undated' },
  ], {}, now)
  assert.deepEqual(slugs(result.all.items), ['brand-new'])
})

test('a later catalog edit does not reset publication date; count and card limit are independent', () => {
  const catalog = ['bravo', 'alfa', 'charlie'].map(slug => ({ slug, directoryPublishedAt: ago(1) }))
  const dates = { alfa: ago(30), bravo: ago(30), charlie: ago(48) }
  const result = latestToolBoards(catalog, dates, now, 2)
  assert.equal(result.day.count, 0)
  assert.equal(result.week.count, 3)
  assert.deepEqual(slugs(result.week.items), ['alfa', 'bravo'])
})

test('every current public software listing has a real recorded first publication date', () => {
  const software = TOOLS.filter(tool => !tool.listingType || tool.listingType === 'software')
  const board = latestToolBoards(software, history, Date.UTC(2100, 0, 1), software.length).all
  assert.deepEqual(
    software.filter(tool => !board.items.some(item => item.tool.slug === tool.slug)).map(tool => tool.slug),
    [],
    'New manual listings need directoryPublishedAt (first publication, not the edit date)',
  )
  assert.equal(board.items.find(({ tool }) => tool.slug === 'imagebranch')?.date, '2026-12-05T22:50:29.000Z')
})
