import https from 'node:https'
import { Resolver } from 'node:dns/promises'
import { Readable } from 'node:stream'
import { EventEmitter } from 'node:events'
import { SubmissionStore } from '../lib/submission-automation'
import assert from 'node:assert/strict'
import test from 'node:test'
import { NextRequest } from 'next/server'
import { POST as verify } from '../app/api/submissions/verify-aibeat-link/route'
import { POST } from '../app/api/submit/route'
import { inspectAibeatLink } from '../lib/aibeat-link-verification'
import { verifiedSlugs } from '../lib/verified-listings'
import { getSubmissionPlan } from '../data/founder-services'

const original = process.env
const originalFetch = globalThis.fetch
test.beforeEach(() => {
  process.env = { NODE_ENV: 'test', NEXT_PUBLIC_SUPABASE_URL: 'https://test.supabase.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'anon-test', SUPABASE_SERVICE_ROLE_KEY: 'server-test' }
})
test.afterEach(() => { process.env = original; globalThis.fetch = originalFetch })

const submit = (patch: object) => POST(new NextRequest('https://example.org/api/submit', {
  method: 'POST', body: JSON.stringify({ type: 'free', name: 'Product', url: 'https://example.org', category: 'AI', description: 'Demo', ...patch }),
}))

test('missing links, old bypasses, forged status, unrelated hosts and plan confusion never reach storage', async () => {
  let calls = 0
  globalThis.fetch = async () => { calls++; throw Error('unexpected request') }
  for (const data of [{}, { submitWithoutVerification: true }, { verificationStatus: 'Verified' },
    { verificationMethod: 'text', verificationPageUrl: 'https://other.org/' },
    { verificationMethod: 'other', verificationPageUrl: 'https://example.org' }]) {
    assert.equal((await submit(data)).status, 422)
  }
  for (const data of [{ selectedPlan: 'simple' }, { type: 'simple', selectedPlan: 'free' }, { type: 'partnership' }]) {
    assert.equal((await submit(data)).status, 400)
  }
  assert.equal(calls, 0)
})

test('all paid packages skip verification without inheriting a badge', async t => {
  t.mock.method(console, 'error', () => {})
  const types: string[] = []
  globalThis.fetch = async (url, init) => {
    assert.ok(String(url).endsWith('/rpc/record_public_form_submission'))
    const { submission_payload: payload } = JSON.parse(String(init?.body))
    assert.equal(payload.verificationStatus, 'Not required')
    assert.equal(new Headers(init?.headers).get('apikey'), 'anon-test')
    types.push(payload.type)
    return Response.json('stored')
  }
  const ids = ['simple', 'featured', 'spotlight_pro']
  for (const type of ids) assert.equal((await submit({ type, selectedPlan: type, verificationStatus: 'Verified' })).status, 200)
  assert.deepEqual(types, ids)
})

test('neutral nofollow badge works without a listing and plain text fails', () => {
  assert.equal(getSubmissionPlan('free').verifiedBadgeIncluded, true)
  const badge = '<a rel="nofollow" href="https://www.aibeat.dev"><img src="https://www.aibeat.dev/badges/discover-aibeat.svg"></a>'
  assert.ok(inspectAibeatLink(badge, 'badge').ok)
  assert.ok(!inspectAibeatLink('<a rel="nofollow" href="https://www.aibeat.dev">Discover AIBeat</a>', 'text').ok)
  assert.equal(inspectAibeatLink('<div hidden>' + badge + '</div>', 'badge').ok, false)
})

test('only approved free records with trusted timestamps map to exact published product paths', async () => {
  const tools = [{ slug: 'one', websiteUrl: 'https://www.example.org/a/' }, { slug: 'two', websiteUrl: 'https://example.org/b' }]
  const result = await verifiedSlugs(tools, async (url, init) => {
    const params = new URL(String(url)).searchParams
    assert.equal(params.get('select'), 'website:payload->>url')
    assert.equal(params.get('status'), 'eq.COMPLETED')
    assert.equal(params.get('payload->>type'), 'eq.free')
    assert.equal(params.get('backlink_verified_at'), 'not.is.null')
    assert.equal(new Headers(init?.headers).get('apikey'), 'server-test')
    return Response.json([{ website: 'https://example.org/a?utm_source=test' }, { website: 'https://example.org/a' }, { website: 'https://example.org.fake/b' }])
  })
  assert.deepEqual(result, ['one'])
  await assert.rejects(verifiedSlugs(tools, async () => new Response(null, { status: 500 })))
  delete process.env.SUPABASE_SERVICE_ROLE_KEY
  await assert.rejects(verifiedSlugs(tools), /unavailable/)
})

test('automation leaves unverified historical free submissions in manual review', async () => {
  const store = new SubmissionStore('https://test.supabase.co', 'mock', async () => Response.json([
    { id: 'old', payload: { type: 'free', verificationStatus: 'Verified' } },
    { id: 'new', payload: { type: 'free' }, backlink_verified_at: '2026-12-28T00:00:00Z' },
    { id: 'paid', payload: { type: 'simple' } },
  ]))
  assert.deepEqual((await store.rows()).map(row => row.id), ['new', 'paid'])
})

test('submission rechecks live HTML before writing with server credentials', async t => {
  t.mock.method(console, 'error', () => {})
  t.mock.method(Resolver.prototype, 'resolve4', async () => ['93.184.216.34'])
  let html = ''
  t.mock.method(https, 'request', (_options: unknown, callback: (res: Readable) => void) =>
    Object.assign(new EventEmitter(), { end() {
      callback(Object.assign(Readable.from([Buffer.from(html)]), { statusCode: 200, headers: { 'content-type': 'text/html' } }))
    } }))
  const stored: string[] = []
  globalThis.fetch = async (_, init) => {
    assert.equal(new Headers(init?.headers).get('apikey'), 'server-test')
    const payload = JSON.parse(String(init?.body)).submission_payload
    assert.equal(payload.verificationStatus, 'Verified')
    assert.equal(payload.logoUrl, 'https://example.org/logo.png')
    stored.push(payload.verificationMethod)
    return Response.json('stored')
  }
  const input = { verificationMethod: 'badge', logoUrl: 'https://example.org/logo.png', verificationPageUrl: 'https://example.org/' }
  const legacy = { ...input, websiteUrl: 'https://example.org', verificationMethod: 'text' }
  html = '<a href="https://www.aibeat.dev"><span>Discover AIBeat</span></a>'
  assert.equal((await verify(new NextRequest('https://example.org/api/submissions/verify-aibeat-link', {
    method: 'POST', body: JSON.stringify(legacy),
  }))).status, 400)
  assert.equal((await submit(legacy)).status, 422)
  assert.equal((await submit(input)).status, 422)
  html = '<a href="https://www.aibeat.dev"><img src="https://www.aibeat.dev/badges/discover-aibeat.svg"></a>'
  assert.equal((await submit(input)).status, 200)
  html = '<p>Removed</p>'
  assert.equal((await submit(input)).status, 422)
  assert.deepEqual(stored, ['badge'])
})
