import test from 'node:test'
import assert from 'node:assert/strict'
import { createDirectoryAnalytics, resultCountBucket, analyticsCategorySlug, setDirectoryAnalyticsConsent,
  getDirectoryAnalyticsConsent, subscribeDirectoryAnalyticsConsent, type AnalyticsConsent } from '../lib/directory-analytics'
function fixture() {
  const sent: unknown[] = [], values = new Map<string, string>()
  let consent: AnalyticsConsent = 'granted'
  const options = { enabled: true, consent: () => consent, storage: { getItem: (key: string) => values.get(key) || null, setItem: (key: string, value: string) => { values.set(key, value) } },
    toolSlugs: new Set(['chatgpt']), categorySlugs: new Set(['ai-assistants']), send: (name: unknown, value: unknown) => { sent.push([name, value]) } }
  return { sent, values, options, consent: (value: AnalyticsConsent) => { consent = value }, emit: createDirectoryAnalytics(options) }
}
test('disabled or unknown/denied consent never dispatches or records a view', () => {
  const f = fixture(); f.options.enabled = false
  assert.equal(f.emit('directory_view', { source: 'directory' }), false)
  f.options.enabled = true
  for (const state of ['unknown','denied'] as const) { f.consent(state); assert.equal(f.emit('directory_view', { source: 'directory' }), false) }
  assert.deepEqual(f.sent, []); assert.equal(f.values.size, 0)
})
test('view deduplication survives a fresh reporter and browser refresh storage', () => {
  const f = fixture(); assert.equal(f.emit('directory_view', { source: 'directory' }), true)
  assert.equal(createDirectoryAnalytics(f.options)('directory_view', { source: 'directory' }), false)
  assert.equal(f.sent.length, 1); assert.deepEqual(Array.from(f.values.values()), ['1'])
})
test('search transmits a bucket and fixed canonical location rather than a query', () => {
  const f = fixture(); assert.equal(f.emit('directory_search', { source: 'directory', interaction_type: 'submit', result_bucket: '2_10' }), true)
  const json = JSON.stringify(f.sent); assert.match(json, /https:\/\/www.aibeat.dev\/directory/); assert.doesNotMatch(json, /\?|session_id|email|search_term|query/)
})
test('raw search, email and payment identifiers are rejected rather than forwarded', () => {
  const f = fixture()
  for (const key of ['query','email','session_id','url','payment_intent','customer_id']) assert.equal(f.emit('directory_search', { source: 'directory', interaction_type: 'submit', result_bucket: '0', [key]: 'private@example.test cs_test_secret' }), false)
  assert.deepEqual(f.sent, [])
})
test('category and product identity must be in the reviewed catalog allowlists', () => {
  const f = fixture()
  assert.equal(f.emit('directory_category_select', { source: 'directory', category_slug: 'unknown' }), false)
  assert.equal(f.emit('directory_tool_click', { source: 'directory', tool_slug: 'cs_test_secret', category_slug: 'ai-assistants' }), false)
  assert.equal(f.emit('directory_tool_click', { source: 'directory', tool_slug: 'chatgpt', category_slug: 'ai-assistants', listing_position: 1 }), true)
  assert.equal(f.sent.length, 1)
})
test('invalid positions and spoofed filter data cannot enter event parameters', () => {
  const f = fixture()
  for (const listing_position of [0,2,-1,NaN,Infinity,0.5]) assert.equal(f.emit('directory_tool_click', { source: 'directory', tool_slug: 'chatgpt', category_slug: 'ai-assistants', listing_position }), false)
  for (const active_filters of [-1,4,0.5,NaN]) assert.equal(f.emit('directory_filter_change', { source: 'directory', filter_type: 'pricing', action: 'apply', active_filters }), false)
  assert.deepEqual(f.sent, [])
})
test('all apply remove and clear actions carry only bounded filter metadata', () => {
  const f = fixture()
  for (const action of ['apply','remove','clear']) assert.equal(f.emit('directory_filter_change', { source: 'directory', filter_type: 'all', action, active_filters: 0 }), true)
  assert.equal(f.sent.length, 3)
})
test('zero results have no query and cannot be emitted for a tool-review view', () => {
  const f = fixture(); assert.equal(f.emit('directory_zero_results', { source: 'directory' }), true)
  assert.equal(f.emit('directory_zero_results', { source: 'tool_reviews' }), false)
  assert.equal(f.emit('directory_view', { source: 'tool_reviews' }), false)
})
test('result buckets handle exact boundaries and unknown counts', () => {
  assert.deepEqual([0,1,2,10,11,50,51].map(resultCountBucket), ['0','1','2_10','2_10','11_50','11_50','51_plus'])
  for (const n of [null,-1,NaN,0.5]) assert.equal(resultCountBucket(n), 'unknown')
  assert.equal(analyticsCategorySlug('AI Assistants'), 'ai-assistants')
})
test('transport or unavailable session storage cannot break the caller or retry an uncertain view', () => {
  const f = fixture(); f.options.send = () => { throw new Error('transport private payload') }
  assert.equal(f.emit('directory_view', { source: 'directory' }), false)
  assert.equal(f.emit('directory_view', { source: 'directory' }), false)
  const opts = { ...f.options, storage: { getItem: () => { throw new Error('denied') }, setItem() {} } }
  assert.equal(createDirectoryAnalytics(opts)('directory_view', { source: 'directory' }), false)
})
test('purchase confirmations and page_view cannot be forged through the discovery sender', () => {
  const f = fixture()
  assert.equal(f.emit('spotlight_purchase_confirmed' as never, { source: 'directory' }), false)
  assert.equal(f.emit('page_view' as never, { source: 'directory' }), false)
  assert.deepEqual(f.sent, [])
})
test('consent starts unknown and revocation updates subscribers without exposing a visitor ID', () => {
  setDirectoryAnalyticsConsent('unknown'); assert.equal(getDirectoryAnalyticsConsent(), 'unknown')
  let updates = 0; const unsubscribe = subscribeDirectoryAnalyticsConsent(() => { updates++ })
  setDirectoryAnalyticsConsent('granted'); setDirectoryAnalyticsConsent('denied'); unsubscribe()
  assert.equal(updates, 2); assert.equal(getDirectoryAnalyticsConsent(), 'denied')
  setDirectoryAnalyticsConsent('unknown')
})


test('private payment, founder and editorial paths exclude tracker loading', async () => {
  const { isPrivatePaymentPath } = await import('../lib/payment-route-privacy')
  for (const path of ['/payment/success','/payment/%73uccess','/founders/sign-in','/founders/editorial','/founders/submissions/owned/payment']) assert.equal(isPrivatePaymentPath(path), true)
  for (const path of ['/directory','/tools','/for-founders']) assert.equal(isPrivatePaymentPath(path), false)
})


test('encoded or case-variant discovery paths cannot bypass tracking gates', async () => {
  const { directoryAnalyticsPath } = await import('../lib/directory-analytics')
  for (const path of ['/directory','/%64irectory','/DIRECTORY/']) assert.equal(directoryAnalyticsPath(path), '/directory')
  assert.equal(directoryAnalyticsPath('/tools/'), '/tools')
  assert.equal(directoryAnalyticsPath('/news'), null)
})

test('guide analytics reuse the consent gate and only emit curated tool clicks', async () => {
  const { directoryAnalyticsPath } = await import('../lib/directory-analytics')
  const path = '/categories/ai-transcription-subtitles'
  assert.equal(directoryAnalyticsPath(path.toUpperCase() + '/'), path)
  const f = fixture()
  f.options.toolSlugs.add('blablascribe')
  f.options.categorySlugs.add('ai-video')
  const click = { source: 'transcription_guide', tool_slug: 'blablascribe', category_slug: 'ai-video' }
  f.consent('unknown')
  assert.equal(f.emit('directory_tool_click', click), false)
  f.consent('granted')
  assert.equal(f.emit('directory_view', { source: 'transcription_guide' }), false)
  assert.equal(f.emit('directory_tool_click', { ...click, tool_slug: 'chatgpt' }), false)
  assert.equal(f.emit('directory_tool_click', { ...click, q: 'not permitted' }), false)
  assert.equal(f.emit('directory_tool_click', { ...click, listing_position: 1 }), false)
  assert.equal(f.emit('directory_tool_click', click), true)
  assert.deepEqual(f.sent, [['directory_tool_click', {
    source: 'transcription_guide', event_category: 'directory_discovery',
    page_location: 'https://www.aibeat.dev' + path, page_referrer: '',
    tool_slug: 'blablascribe', category_slug: 'ai-video',
  }]])
})
