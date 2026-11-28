import { createHash } from 'node:crypto'
import type Stripe from 'stripe'
import { validatePaidPlacements, type PaidPlacement } from './paid-placements'

export type ExpectedPlacementOrder = {
  submissionId: string
  email: string
  domain: string
  toolSlug: string
  category: string
  package: 'simple' | 'featured'
  priceId: string
  amount: number
}

// Pure inspection of a fresh, expanded Stripe API response; no network or writes.
// A caller must retrieve line_items.data.price and payment_intent.latest_charge.
export function reconcilePlacementOrder(session: Stripe.Checkout.Session, expected: ExpectedPlacementOrder) {
  const fail = (message: string): never => { throw new Error(`Reconciliation blocked: ${message}`) }
  if (!session.livemode || !session.id.startsWith('cs_live_') || session.mode !== 'payment' || session.status !== 'complete' || session.payment_status !== 'paid') fail('not a completed live payment')
  const metadata = session.metadata || {}
  const references = [session.client_reference_id, metadata.submissionId, metadata.submission_id].filter(Boolean)
  if (!references.length || references.some(id => id !== expected.submissionId)) fail('submission correlation missing or conflicting')
  if (metadata.tier !== expected.package || (metadata.package_key && metadata.package_key !== expected.package)) fail('package mismatch')
  const emails = [session.customer_details?.email || session.customer_email, metadata.submitter_email].filter(Boolean)
  if (!emails.length || emails.some(email => email!.trim().toLowerCase() !== expected.email.trim().toLowerCase())) fail('customer mismatch')
  let url: URL
  try { url = new URL(metadata.product_url || '') } catch { return fail('product URL missing') }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hostname.replace(/^www\./, '') !== expected.domain || url.pathname.replace(/\/+$/, '') !== '') fail('product domain mismatch')
  const lines = session.line_items
  if (!expected.priceId.startsWith('price_') || !lines || lines.has_more || lines.data.length !== 1) fail('complete line items required')
  const line = lines!.data[0]
  if (line.quantity !== 1 || line.price?.id !== expected.priceId || !line.price.livemode || line.price.unit_amount !== expected.amount ||
      line.price.currency !== 'usd' || session.currency !== 'usd' || session.amount_total !== expected.amount) fail('purchased price/amount mismatch; review discounts or tax explicitly')
  const intent = session.payment_intent
  if (!intent || typeof intent === 'string' || intent.status !== 'succeeded' || !intent.livemode || intent.amount_received !== expected.amount) fail('expanded successful payment intent required')
  const charge = (intent as Stripe.PaymentIntent).latest_charge
  if (!charge || typeof charge === 'string' || !charge.paid || charge.refunded || charge.amount_refunded !== 0 || charge.disputed || !charge.livemode) fail('charge missing, refunded or disputed')
  return { id: `paid-${createHash('sha256').update(session.id).digest('hex').slice(0, 24)}`, expected }
}

export function proposePlacement(session: Stripe.Checkout.Session, expected: ExpectedPlacementOrder, activation: { startsAt: string; screenshot?: string }): PaidPlacement {
  const verified = reconcilePlacementOrder(session, expected)
  const start = Date.parse(activation.startsAt)
  if (!Number.isFinite(start)) throw new Error('Approved original start timestamp required')
  // Never silently use today, checkout creation time, or a guessed delivery date.
  return validatePaidPlacements([{
    id: verified.id, toolSlug: expected.toolSlug, category: expected.category,
    package: expected.package, startsAt: activation.startsAt,
    endsAt: expected.package === 'featured' ? new Date(start + 7 * 86400000).toISOString() : null,
    ...(activation.screenshot ? { screenshot: activation.screenshot } : {}),
  }])[0]
}
