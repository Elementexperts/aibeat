import test from 'node:test'
import assert from 'node:assert/strict'
import { founderStatus, generateTrackingToken, readTrackingToken, trackingTokenHash } from '../lib/founder-tracking'
import { trackerPage } from '../lib/founder-tracking-page'

const now = Date.parse('2026-12-12T06:00:00Z')
const row = {
  product_name: 'A tool',
  stage: 'received',
  listing_slug: null,
  founder_note: null,
  updated_at: '2026-12-12T05:00:00Z',
  expires_at: '2026-12-13T06:00:00Z',
  email: 'private@example.test',
  submission_id: 'private-id',
  token_hash: 'private-hash',
}
const published = (slug: string) => slug === 'chatgpt'

test('tracked statuses expose only intended founder fields, not database identity or email', () => {
  const result = founderStatus(row, published, now)
  assert.deepEqual(result, { name: 'A tool', stage: 'received', note: null, listing: null, updatedAt: row.updated_at })
  for (const stage of ['in_review', 'closed']) {
    assert.equal(founderStatus({ ...row, stage }, published, now)?.stage, stage)
  }
})

test('links expire, unknown records are unavailable, and Live requires a published canonical slug', () => {
  assert.equal(founderStatus(null, published, now), null)
  assert.equal(founderStatus({ ...row, expires_at: 'not-a-date' }, published, now), null)
  assert.equal(founderStatus(row, published, Date.parse(row.expires_at)), null)
  assert.equal(founderStatus({ ...row, stage: 'live', listing_slug: 'not-published' }, published, now), null)
  assert.equal(founderStatus({ ...row, stage: 'live', listing_slug: '//example.test' }, () => true, now), null)
  assert.equal(founderStatus({ ...row, stage: 'live', listing_slug: 'chatgpt' }, published, now)?.listing, '/tools/chatgpt')
  assert.equal(founderStatus({ ...row, stage: 'needs_changes', founder_note: ' ' }, published, now), null)
  assert.equal(founderStatus({ ...row, stage: 'needs_changes', founder_note: 'Please fix the URL.' }, published, now)?.note, 'Please fix the URL.')
})

test('only valid tokens in bounded JSON bodies are hashed', async () => {
  const token = generateTrackingToken()
  assert.equal(token.length, 43)
  assert.notEqual(token, generateTrackingToken())
  const hash = trackingTokenHash(token)
  assert.match(hash!, /^[0-9a-f]{64}$/)
  const request = (body: string, headers = {}) => new Request('https://www.aibeat.dev/track', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body })
  assert.equal(await readTrackingToken(request(JSON.stringify({ token }))), hash)
  assert.equal(await readTrackingToken(request(JSON.stringify({ token: 'invalid' }))), null)
  assert.equal(await readTrackingToken(request(JSON.stringify({ token }) + ' '.repeat(200))), null)
  assert.equal(await readTrackingToken(request(JSON.stringify({ token }), { 'Sec-Fetch-Site': 'cross-site' })), null)
})

test('isolated tracker page has no external scripts and prevents shared caching or indexing', async () => {
  for (const demo of [false, true]) {
    const response = trackerPage(demo)
    const html = await response.text()
    assert.match(response.headers.get('cache-control')!, /no-store/)
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer')
    assert.match(response.headers.get('x-robots-tag')!, /noindex/)
    assert.match(response.headers.get('content-security-policy')!, /default-src 'none'/)
    assert.doesNotMatch(html, /<script[^>]+src=|googletagmanager|vercel-insights/i)
    assert.equal(html.includes('Sample statuses'), demo)
    assert.match(html, /history\.replaceState/)
  }
})
