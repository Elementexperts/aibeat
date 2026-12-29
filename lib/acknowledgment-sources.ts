import { normalizeEmail } from './email-suppression'
import { isExplicitFree, type ReceiptRow } from './acknowledgment-drafts'

const select = 'id,kind,email,status,plan:payload->>type,selected_plan:payload->>selectedPlan,tool_name:payload->>name'
type Env = Readonly<Record<string, string | undefined>>

export function createReceiptSources(env: Env, fetchImpl: typeof fetch = fetch) {
  const url = env.SUBMISSIONS_SUPABASE_URL?.replace(/\/$/, '')
  const secret = env.SUBMISSIONS_SUPABASE_KEY
  if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !secret) throw new Error('Missing private submission database configuration')

  async function rows(filter: Record<string, string>) {
    const out: ReceiptRow[] = []
    for (let offset = 0; offset < 5000; offset += 500) {
      const query = new URLSearchParams({ select, order: 'created_at.asc,id.asc', limit: '500', offset: String(offset), ...filter })
      const response = await fetchImpl(`${url}/rest/v1/public_form_submissions?${query}`, {
        headers: { apikey: secret!, Authorization: `Bearer ${secret}` }, redirect: 'error', signal: AbortSignal.timeout(20000),
      })
      if (!response.ok) throw new Error('Could not read saved AIBeat submissions')
      const page = await response.json()
      if (!Array.isArray(page) || page.length > 500) throw new Error('Unexpected submission data')
      out.push(...page)
      if (page.length < 500) return out
    }
    throw new Error('Acknowledgment queue exceeded its safe scan limit')
  }

  async function avoidOffersForHistory(emails: Set<string>) {
    const avoid = new Set<string>()
    const batch = Array.from(emails)
    for (let offset = 0; offset < batch.length; offset += 30) {
      const chunk = batch.slice(offset, offset + 30)
      const matches = await rows({ kind: 'eq.tool_submission', email: 'in.(' + chunk.map(email => JSON.stringify(email)).join(',') + ')' })
      for (const row of matches) if (row.email && !isExplicitFree(row)) avoid.add(normalizeEmail(row.email))
    }
    return avoid
  }

  return {
    newReceipts: (since: Date) => {
      // Filter before pagination so newsletter signups cannot crowd out tool receipts.
      const includeNewsletter = env.ACK_NEWSLETTER_DRAFTS === 'true'
      return rows({
        'payload->>receiptDelivery': 'is.null',
        kind: includeNewsletter ? 'in.(tool_submission,newsletter)' : 'eq.tool_submission',
        status: includeNewsletter ? 'in.(NEW,IN_REVIEW,COMPLETED)' : 'in.(NEW,IN_REVIEW)',
        created_at: `gte.${since.toISOString()}`,
        email: 'not.is.null',
      })
    },
    avoidOffersForHistory,
  }
}

type StripeRow = {
  id?: string
  livemode?: boolean
  customer_email?: string | null
  customer_details?: { email?: string | null } | null
  client_reference_id?: string | null
  metadata?: { submitter_email?: string; submissionId?: string }
  payment_status?: string
  status?: string
  mode?: string
}

// Read only. Check hosted Checkout records, including guest payments, for every candidate.
// If the complete history cannot be established, use the acknowledgments with no offer.
export async function detectCheckoutHistory(
  candidates: ReadonlySet<string>,
  submissionsById: ReadonlyMap<string, string>,
  key: string | undefined,
  fetchImpl: typeof fetch = fetch,
) {
  const avoidOffer = new Set<string>()
  if (!key || !/^rk_live_[^\s]+$/.test(key) || !candidates.size) return { complete: false, avoidOffer }
  const addEmail = (value?: string | null) => {
    if (!value) return false
    try { const email = normalizeEmail(value); if (candidates.has(email)) avoidOffer.add(email); return true } catch { return false }
  }
  let cursor = ''
  for (let i = 0; i < 25; i++) {
    const query = new URLSearchParams({ limit: '100' })
    if (cursor) query.set('starting_after', cursor)
    const r = await fetchImpl(`https://api.stripe.com/v1/checkout/sessions?${query}`, {
      headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(12000), redirect: 'error',
    })
    if (!r.ok) return { complete: false, avoidOffer }
    const shape = await r.json() as { data?: StripeRow[]; has_more?: boolean }
    if (!Array.isArray(shape.data) || typeof shape.has_more !== 'boolean') return { complete: false, avoidOffer }
    for (const session of shape.data) {
      if (session.livemode !== true) return { complete: false, avoidOffer }
      if (session.mode !== 'payment') continue
      const id = session.metadata?.submissionId || session.client_reference_id || ''
      const linked = submissionsById.get(id)
      if (linked) avoidOffer.add(linked)
      const matched = [session.customer_email, session.customer_details?.email, session.metadata?.submitter_email].map(addEmail).some(Boolean)
      // Paid but unidentifiable: don't assume any candidate hasn't paid.
      if (session.payment_status === 'paid' && !linked && !matched) return { complete: false, avoidOffer }
    }
    if (!shape.has_more) return { complete: true, avoidOffer }
    const next = shape.data.at(-1)?.id || ''
    if (!next || next === cursor) return { complete: false, avoidOffer }
    cursor = next
  }
  return { complete: false, avoidOffer }
}
