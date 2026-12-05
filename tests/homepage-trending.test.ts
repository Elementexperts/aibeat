import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildTrendingSnapshot, eligibleTrendingTool, parseTrendingSnapshot } from '../lib/trending'

const end = Date.parse('2026-12-05T23:00:00.000Z')
const hour = (offset: number) => new Date(end - offset * 3_600_000).toISOString()
const eligible = new Set(['alfa', 'bravo', 'charlie', 'delta', 'echo'])
const event = (offset: number, slug: string, clicks: number) => ({ hour: hour(offset), slug, clicks })

test('rolling ranges include exact UTC boundaries and do not reuse the weekly order', () => {
  const snapshot = buildTrendingSnapshot([
    event(24, 'alfa', 6), event(25, 'bravo', 40), event(168, 'bravo', 1),
    event(169, 'charlie', 60), event(720, 'charlie', 1),
    event(721, 'delta', 90), event(1000, 'delta', 5),
    event(1001, 'alfa', 200), event(0, 'alfa', 100),
    event(24, 'unknown', 999), event(23, 'echo', 2),
  ], hour(1000), hour(0), eligible)
  assert.deepEqual(snapshot.rankings, {
    day: ['alfa'], week: ['bravo', 'alfa'],
    month: ['charlie', 'bravo', 'alfa'], all: ['delta', 'charlie', 'bravo', 'alfa'],
  })
})

test('short tracking history and low activity are not presented as full rankings', () => {
  const snapshot = buildTrendingSnapshot([
    event(3, 'bravo', 3), event(3, 'alfa', 3), event(2, 'echo', 1),
  ], hour(20), hour(0), eligible)
  assert.deepEqual(snapshot.rankings, { day: [], week: [], month: [], all: ['alfa', 'bravo'] })
  assert.equal(eligibleTrendingTool({slug:'alfa', listingType:'website'}), false)
  assert.equal(eligibleTrendingTool({slug:'alfa', listingType:'service'}), false)
  assert.equal(eligibleTrendingTool({slug:'alfa', listingType:'software'}), true)
})

test('rejects stale, future, malformed or duplicate snapshots; removes retired slugs', () => {
  const snapshot = buildTrendingSnapshot([event(2, 'alfa', 4)], hour(750), hour(0), eligible)
  assert.deepEqual(parseTrendingSnapshot(snapshot, end, eligible), snapshot)
  assert.equal(parseTrendingSnapshot(snapshot, end + 49 * 3_600_000, eligible), null)
  assert.equal(parseTrendingSnapshot(snapshot, end - 1, eligible), null)
  assert.equal(parseTrendingSnapshot({...snapshot, through:'2026-12-05'}, end, eligible), null)
  assert.equal(parseTrendingSnapshot({...snapshot, rankings:{...snapshot.rankings, day:['alfa','alfa']}}, end, eligible), null)
  assert.deepEqual(parseTrendingSnapshot(snapshot, end, new Set())?.rankings.day, [])
  assert.throws(() => buildTrendingSnapshot([event(2,'alfa',-3)], hour(750), hour(0), eligible))
})
