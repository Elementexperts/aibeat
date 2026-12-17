import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildAcknowledgment, processAcknowledgments, type ReceiptLedger, type ReceiptRow } from '../lib/acknowledgment-drafts'
import { createReceiptSources, detectCheckoutHistory } from '../lib/acknowledgment-sources'

const rows: ReceiptRow[] = [
  { id: '00000000-0000-0000-0000-000000000001', kind: 'tool_submission', email: 'free@example.com', status: 'NEW', plan: 'free', selected_plan: 'Free Listing (Free)', tool_name: 'Example & AI' },
  { id: '00000000-0000-0000-0000-000000000002', kind: 'tool_submission', email: 'paid@example.com', status: 'IN_REVIEW', plan: 'featured', selected_plan: 'Featured Placement ($19.95 one time)', tool_name: 'Paid Tool' },
  { id: '00000000-0000-0000-0000-000000000003', kind: 'newsletter', email: 'brief@example.com', status: 'COMPLETED', plan: null, selected_plan: null, tool_name: null },
]
const permitted = { blocked: async () => new Set<string>(), assertAllowed: async () => {} }
const noPromotion = /SPOTWELCOME20|SPOTPRO20|plan=featured|plan=spotlight_pro/

test('the free reply acknowledges the named product and offers priority paths without a guarantee', () => {
  const msg = buildAcknowledgment(rows[0], rows[0].email!, 'fixture', true)
  assert.match(msg.subject, /Example & AI/)
  assert.match(msg.html, /Example &amp; AI/)
  assert.match(msg.plainText, /SPOTWELCOME20/)
  assert.match(msg.plainText, /SPOTPRO20/)
  assert.match(msg.html, /submit\?plan=featured#submission-form/)
  assert.match(msg.html, /submit\?plan=spotlight_pro#submission-form/)
  assert.match(msg.plainText, /depend on availability/)
  assert.match(msg.plainText, /neither package skips editorial review or guarantees a publication date/)
  assert.doesNotMatch(msg.plainText, /buy\.stripe\.com|SPOTPARTNER15/)
})

test('paid, selected and ambiguous rows cannot be given a promo, even if caller tries', () => {
  for (const row of [rows[1], { ...rows[0], selected_plan: null }, { ...rows[0], selected_plan: rows[1].selected_plan }]) {
    const msg = buildAcknowledgment(row, row.email!, 'fixture', true)
    assert.doesNotMatch(msg.plainText + msg.html, noPromotion)
    assert.match(msg.plainText, /if you’ve already paid, you don’t need to pay again/)
  }
  const neutral = buildAcknowledgment(rows[0], rows[0].email!, 'fixture', false)
  assert.doesNotMatch(neutral.plainText, noPromotion)
})

test('newsletter draft confirms receipt, not activation, and never includes a promo', () => {
  const msg = buildAcknowledgment(rows[2], rows[2].email!, 'fixture', true)
  assert.match(msg.plainText, /We’ve received your request/)
  assert.match(msg.html, /https:\/\/www.aibeat.dev\/newsletter/)
  assert.doesNotMatch(msg.plainText, /already active|you’re subscribed|SPOTWELCOME20|SPOTPRO20/)
})

test('paid-history match protects a later free form and repeat signup creates no second draft', async () => {
  const messages: Array<ReturnType<typeof buildAcknowledgment>> = []
  const ledger: ReceiptLedger = {}
  const options: Parameters<typeof processAcknowledgments>[0] = {
    rows: [...rows, { ...rows[2], id: '00000000-0000-0000-0000-000000000004' }],
    ledger, secret: 'fixture secret', suppression: permitted,
    evidence: { complete: true, avoidOffer: new Set(['free@example.com']) },
    limit: 12, dryRun: false, save: async () => {},
    create: async (msg, lookupOnly, reserve) => {
      assert.equal(lookupOnly, false)
      await reserve()
      assert.equal(ledger[msg.key], 'reserved')
      messages.push(msg)
      return { created: true, draftId: 'test-only' }
    },
  }
  const first = await processAcknowledgments(options)
  assert.equal(first.toolOffers, 0)
  assert.equal(first.toolAcknowledgments, 2)
  assert.equal(first.newsletter, 1)
  assert.equal(first.drafts, 3)
  assert.ok(messages.every(m => !noPromotion.test(m.plainText)))
  assert.doesNotMatch(JSON.stringify(ledger), /example\.com|test-only/)
  assert.equal((await processAcknowledgments(options)).drafts, 0)
})

test('uncertain result retries lookup only; suppressed rows and dry-runs never write', async () => {
  const ledger: ReceiptLedger = {}
  let wrote = 0
  const states: boolean[] = []
  const options: Parameters<typeof processAcknowledgments>[0] = {
    rows, ledger, secret: 'fixture secret',
    suppression: { ...permitted, blocked: async () => new Set(['paid@example.com','brief@example.com']) },
    evidence: { complete: false, avoidOffer: new Set() },
    dryRun: true, limit: 2, save: async () => { wrote++ },
    create: async (msg, lookupOnly, reserve) => {
      assert.doesNotMatch(msg.plainText, noPromotion)
      states.push(lookupOnly)
      if (!lookupOnly) await reserve()
      throw new Error('Unknown Gmail result')
    },
  }
  const preview = await processAcknowledgments(options)
  assert.equal(preview.toolOffers, 0)
  assert.equal(preview.suppressed, 2)
  assert.equal(wrote, 0)
  assert.equal((await processAcknowledgments({ ...options, dryRun: false })).uncertain, 1)
  assert.equal((await processAcknowledgments({ ...options, dryRun: false })).uncertain, 1)
  assert.deepEqual(states, [false, true])
  assert.equal(wrote, 1)
})

test('read-only live Stripe reconciliation protects guest and saved-reference checkouts; incomplete evidence fails closed', async () => {
  const recipients = new Set(['free@example.com', 'paid@example.com'])
  const references = new Map([[rows[0].id, 'free@example.com']])
  const key = 'rk_live_test_fixture'
  let calls = 0
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = new URL(String(input))
    assert.equal(url.pathname, '/v1/checkout/sessions')
    assert.equal(init?.method, undefined)
    calls++
    if (!url.searchParams.has('starting_after')) return Response.json({ data: [
      { id: 'cs_first', livemode: true, mode: 'payment', customer_details: { email: 'paid@example.com' }, payment_status: 'paid' },
    ], has_more: true })
    return Response.json({ data: [
      { id: 'cs_last', livemode: true, mode: 'payment', client_reference_id: rows[0].id, payment_status: 'paid' },
    ], has_more: false })
  }
  const result = await detectCheckoutHistory(recipients, references, key, fetchImpl)
  assert.equal(result.complete, true)
  assert.deepEqual(result.avoidOffer, recipients)
  assert.equal(calls, 2)
  assert.equal((await detectCheckoutHistory(recipients, references, undefined, fetchImpl)).complete, false)
  assert.equal((await detectCheckoutHistory(recipients, references, key, async () => new Response(null, { status: 403 }))).complete, false)
  assert.equal((await detectCheckoutHistory(recipients, references, key, async () => Response.json({ data: [
    { id: 'cs_unknown', mode: 'payment', livemode: true, payment_status: 'paid' },
  ], has_more: false }))).complete, false)
})

test('historical read is limited to the candidate email and protects old selected packages', async () => {
  const channels = createReceiptSources({ SUBMISSIONS_SUPABASE_URL: 'https://fixture.supabase.co', SUBMISSIONS_SUPABASE_KEY: 'fixture' }, async input => {
    const query = new URL(String(input)).searchParams
    assert.equal(query.get('kind'), 'eq.tool_submission')
    assert.equal(query.get('email'), 'in.("free@example.com")')
    assert.doesNotMatch(query.get('select') || '', /description|phone|notes/)
    return Response.json([{ ...rows[1], email: 'free@example.com', status: 'COMPLETED' }])
  })
  assert.ok((await channels.avoidOffersForHistory(new Set(['free@example.com']))).has('free@example.com'))
})

test('workflow has a draft-only path with manual dry-run default and no send command', () => {
  const workflow = readFileSync('.github/workflows/form-acknowledgment-drafts.yml', 'utf8')
  const worker = readFileSync('scripts/create-form-acknowledgment-drafts.ts', 'utf8')
  assert.match(workflow, /dry_run:[\s\S]*default: true/)
  assert.match(workflow, /create-form-acknowledgment-drafts\.ts/)
  assert.match(worker, /createGmailDraft\(/)
  assert.doesNotMatch(workflow + worker, /drafts\/send|messages\/send|sendGmailDraft/)
})

test('direct Checkout matches the saved free submission without sharing contact details', () => {
  const msg = buildAcknowledgment(rows[0], rows[0].email!, 'fixture', true, true)
  const links = Array.from(msg.plainText.matchAll(/https:\/\/buy\.stripe\.com\/[^\s]+/g)).map(match => new URL(match[0]))
  assert.deepEqual(links.map(link => link.pathname), ['/7sYbJ07Vu6Gt9iwe0K0x201', '/9B6eVc6Rq7Kx0M09Ku0x202'])
  for (const link of links) {
    assert.deepEqual(Array.from(link.searchParams.entries()), [['client_reference_id', rows[0].id]])
    assert.ok(msg.html.includes('href="' + link.toString() + '"'))
  }
  assert.match(msg.plainText, /SPOTWELCOME20: \$15\.96/)
  assert.match(msg.plainText, /SPOTWELCOME20: \$39\.99/)
  assert.match(msg.plainText, /don’t need to submit again/)
  assert.doesNotMatch(msg.plainText + msg.html, /SPOTPRO20|example\.com|submission-form/)
  for (const [row, allowed] of [[rows[1], true], [rows[2], true], [rows[0], false], [{ ...rows[0], selected_plan: null }, true]] as const) {
    const neutral = buildAcknowledgment(row, row.email!, 'fixture', allowed, true)
    assert.doesNotMatch(neutral.html + neutral.plainText, /buy\.stripe\.com|SPOTWELCOME20/)
  }
})

test('the direct checkout flag is passed from Actions without enabling sends', () => {
  const workflow = readFileSync('.github/workflows/form-acknowledgment-drafts.yml', 'utf8')
  const worker = readFileSync('scripts/create-form-acknowledgment-drafts.ts', 'utf8')
  assert.match(workflow, /ACK_DIRECT_STRIPE_LINKS: \$\{\{ vars\.ACK_DIRECT_STRIPE_LINKS \|\| 'true' \}\}/)
  assert.match(worker, /const directCheckout = process\.env\.ACK_DIRECT_STRIPE_LINKS === 'true'/)
})

test('a newsletter backlog cannot consume any of the 12 tool receipt slots by default', async () => {
  const since = new Date('2026-12-17T00:00:00Z')
  const olderNewsletters = Array.from({ length: 12 }, (_, i) => ({ ...rows[2], email: `signup${i}@example.com` }))
  const tools = Array.from({ length: 13 }, (_, i) => ({
    ...rows[0], id: `00000000-0000-0000-0000-${String(i + 10).padStart(12, '0')}`,
  }))
  const env = { SUBMISSIONS_SUPABASE_URL: 'https://fixture.supabase.co', SUBMISSIONS_SUPABASE_KEY: 'fixture' }
  const disabled = createReceiptSources(env, async input => {
    const query = new URL(String(input)).searchParams
    assert.equal(query.get('kind'), 'eq.tool_submission')
    assert.equal(query.get('status'), 'in.(NEW,IN_REVIEW)')
    assert.equal(query.get('created_at'), `gte.${since.toISOString()}`)
    return Response.json(tools)
  })
  const counts = await processAcknowledgments({
    rows: await disabled.newReceipts(since), ledger: {}, secret: 'fixture',
    suppression: permitted, evidence: { complete: false, avoidOffer: new Set() },
    limit: 12, dryRun: true,
    save: async () => assert.fail('dry run cannot save'),
    create: async () => assert.fail('dry run cannot create drafts'),
  })
  assert.equal(counts.eligible, 12)
  assert.equal(counts.toolAcknowledgments, 12)
  assert.equal(counts.newsletter, 0)

  const enabled = createReceiptSources({ ...env, ACK_NEWSLETTER_DRAFTS: 'true' }, async input => {
    const query = new URL(String(input)).searchParams
    assert.equal(query.get('kind'), 'in.(tool_submission,newsletter)')
    assert.equal(query.get('status'), 'in.(NEW,IN_REVIEW,COMPLETED)')
    return Response.json([...olderNewsletters, ...tools])
  })
  assert.equal((await enabled.newReceipts(since)).filter(row => row.kind === 'newsletter').length, 12)

  const workflow = readFileSync('.github/workflows/form-acknowledgment-drafts.yml', 'utf8')
  assert.ok(workflow.includes("ACK_NEWSLETTER_DRAFTS: ${{ vars.ACK_NEWSLETTER_DRAFTS || 'false' }}"))
})
