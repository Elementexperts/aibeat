import test from 'node:test'
import assert from 'node:assert/strict'
import type Stripe from 'stripe'
import { appendPlacement, categoryPlacements, placementState, validatePaidPlacements, type PaidPlacement } from '../lib/paid-placements'
import { proposePlacement, reconcilePlacementOrder } from '../lib/placement-reconciliation'
import registry from '../data/paid-placements.json'
import { TOOLS } from '../lib/data'

const p: PaidPlacement = { id: 'paid-example', toolSlug: 'example', category: 'Research', package: 'featured', startsAt: '2026-11-01T12:00:00.000Z', endsAt: '2026-11-08T12:00:00.000Z', screenshot: '/placement-images/example.png' }
const expected = { submissionId: 'submission-example', email: 'test@example.com', domain: 'example.com', toolSlug: 'example', category: 'Research', package: 'featured' as const, priceId: 'price_example', amount: 995 }
function session(): Stripe.Checkout.Session {
  return { id: 'cs_live_example', livemode: true, mode: 'payment', status: 'complete', payment_status: 'paid', currency: 'usd', amount_total: 995,
    client_reference_id: expected.submissionId, customer_details: { email: expected.email }, metadata: { submissionId: expected.submissionId, tier: 'featured', package_key: 'featured', product_url: 'https://example.com/', submitter_email: expected.email },
    line_items: { has_more: false, data: [{ quantity: 1, price: { id: expected.priceId, livemode: true, unit_amount: 995, currency: 'usd' } }] },
    payment_intent: { livemode: true, status: 'succeeded', amount_received: 995, latest_charge: { paid: true, livemode: true, refunded: false, amount_refunded: 0, disputed: false } },
  } as unknown as Stripe.Checkout.Session
}
test('approved make-good is scheduled once for exactly the approved window; Simple remains standard', () => {
  const records = validatePaidPlacements(registry)
  assert.equal(records.length, 1)
  assert.equal(records[0].toolSlug, 'delibora')
  assert.equal(records[0].startsAt, '2026-12-01T04:00:00.000Z')
  assert.equal(records[0].endsAt, '2026-12-08T04:00:00.000Z')
  assert.equal(records[0].screenshot, '/placement-images/delibora.png')
  assert.equal(placementState(records[0], Date.parse('2026-11-28T12:00:00Z')), 'scheduled')
  assert.equal(placementState(records[0], Date.parse(records[0].endsAt!)), 'expired')
  assert.deepEqual(['blablascribe','inwista','delibora'].map(s => TOOLS.find(t => t.slug === s)?.featured), [false, false, false])
})
test('activation is inclusive and expiration exclusive, with no extension', () => {
  const start = Date.parse(p.startsAt), end = Date.parse(p.endsAt!)
  assert.equal(placementState(p, start - 1), 'scheduled')
  assert.equal(placementState(p, start), 'active')
  assert.equal(placementState(p, end - 1), 'active')
  assert.equal(placementState(p, end), 'expired')
  assert.equal(placementState(p, NaN), 'scheduled')
})
test('featured stays in the purchased category; simple has no premium visibility', () => {
  const simple: PaidPlacement = { ...p, id: 'simple', toolSlug: 'other', package: 'simple', endsAt: null }; delete simple.screenshot
  const records = validatePaidPlacements([p, simple])
  assert.equal(categoryPlacements(records, 'Research', Date.parse(p.startsAt)).length, 1)
  assert.deepEqual(categoryPlacements(records, 'All', Date.parse(p.startsAt)), [])
  assert.deepEqual(categoryPlacements(records, 'Audio', Date.parse(p.startsAt)), [])
  assert.equal(placementState(simple, Date.parse('2030-01-01')), 'active')
})
test('reject wrong duration, bad date, unsafe screenshot, private fields and duplicates', () => {
  for (const bad of [{ ...p, endsAt: '2026-11-15T12:00:00.000Z' }, { ...p, startsAt: 'bad' }, { ...p, startsAt: '2026-02-31T12:00:00.000Z' }, { ...p, screenshot: 'https://tracker.example/image' }, { ...p, email: 'private@example.com' }, { ...p, package: 'simple' }]) assert.throws(() => validatePaidPlacements([bad]))
  assert.throws(() => validatePaidPlacements([p, p]))
  assert.throws(() => validatePaidPlacements([p, { ...p, id: 'different-order' }]))
})
test('idempotent preparation preserves other orders and rejects restarts', () => {
  const other = { ...p, id: 'other', toolSlug: 'other' }
  const records = appendPlacement([other], p)
  assert.deepEqual(records[0], other)
  assert.equal(appendPlacement(records, { ...p }), records)
  assert.throws(() => appendPlacement(records, { ...p, startsAt: '2026-11-02T12:00:00.000Z', endsAt: '2026-11-09T12:00:00.000Z' }))
})
test('reconcile expanded live payment and preserve approved original activation', () => {
  const result = proposePlacement(session(), expected, { startsAt: p.startsAt, screenshot: p.screenshot })
  assert.equal(result.endsAt, p.endsAt)
  assert.match(result.id, /^paid-[a-f0-9]{24}$/)
  assert.equal(JSON.stringify(result).includes('cs_live'), false)
  assert.equal(reconcilePlacementOrder(session(), expected).id, result.id)
})
test('reject test, unpaid, incomplete, conflicting identity and missing metadata payments', () => {
  for (const mutate of [
    (s: Stripe.Checkout.Session) => { s.livemode = false },
    (s: Stripe.Checkout.Session) => { s.payment_status = 'unpaid' },
    (s: Stripe.Checkout.Session) => { s.status = 'open' },
    (s: Stripe.Checkout.Session) => { s.client_reference_id = 'other' },
    (s: Stripe.Checkout.Session) => { s.metadata!.product_url = 'https://example.com.evil.test/' },
    (s: Stripe.Checkout.Session) => { s.metadata!.submitter_email = 'other@example.com' },
    (s: Stripe.Checkout.Session) => { s.metadata!.tier = 'simple' },
    (s: Stripe.Checkout.Session) => { s.metadata = {} },
    (s: Stripe.Checkout.Session) => { s.line_items = undefined },
    (s: Stripe.Checkout.Session) => { s.amount_total = 199 },
  ]) { const s = session(); mutate(s); assert.throws(() => reconcilePlacementOrder(s, expected)) }
})
test('refunds, disputes and unexpanded intents require review', () => {
  for (const field of ['refunded', 'disputed']) {
    const s = session(); const charge = (s.payment_intent as Stripe.PaymentIntent).latest_charge as Stripe.Charge
    Object.assign(charge, { [field]: true }); assert.throws(() => reconcilePlacementOrder(s, expected))
  }
  const s = session(); s.payment_intent = 'pi_example'; assert.throws(() => reconcilePlacementOrder(s, expected))
})
