import { createHmac } from 'node:crypto'
import { normalizeEmail, RecipientSuppressedError, type SuppressionGuard } from './email-suppression'
import { spotlightOfferLinks } from './acknowledgment-checkout-links'
import type { GmailDraftMessage } from './gmail-newsletter-draft'

export type ReceiptRow = {
  id: string
  kind: 'tool_submission' | 'newsletter'
  email: string | null
  status: string
  plan: string | null
  selected_plan: string | null
  tool_name: string | null
}
export type ReceiptLedger = Record<string, 'reserved' | 'complete'>
type RecipientEvidence = { complete: boolean; avoidOffer: Set<string> }
type DraftResult = { created: boolean; draftId: string }

const featuredForm = 'https://www.aibeat.dev/submit?plan=featured#submission-form'
const proForm = 'https://www.aibeat.dev/submit?plan=spotlight_pro#submission-form'
const newsletter = 'https://www.aibeat.dev/newsletter'
const purchaseTerms = 'https://www.aibeat.dev/terms#payments'
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

export function eligibleReceipt(row: ReceiptRow) {
  return uuid.test(row.id) && (
    row.kind === 'tool_submission' ? ['NEW', 'IN_REVIEW'].includes(row.status)
      : row.kind === 'newsletter' && ['NEW', 'IN_REVIEW', 'COMPLETED'].includes(row.status)
  )
}

export function isExplicitFree(row: ReceiptRow) {
  // Missing or inconsistent fields never qualify. selected_plan is the server-derived display label.
  return row.plan === 'free' && /^Free Listing\s+\(Free\)$/i.test(row.selected_plan || '')
}

function toolLabel(value: string | null) {
  const clean = (value || '').replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90)
  return clean && !/[<>@]|https?:\/\/|www\./i.test(clean) ? clean : 'your tool'
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => (
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] || char
))

export function draftKey(row: ReceiptRow, email: string, secret: string) {
  const identity = row.kind === 'newsletter' ? 'newsletter:' + email : 'tool:' + row.id.toLowerCase()
  return 'aibeat-ack-v1-' + createHmac('sha256', secret).update(identity).digest('hex')
}

export function buildAcknowledgment(row: ReceiptRow, email: string, key: string, offer: boolean, directCheckout = false): GmailDraftMessage {
  const name = toolLabel(row.tool_name)
  const checkout = row.kind === 'tool_submission' && offer && isExplicitFree(row) ? spotlightOfferLinks(row.id, directCheckout) : null
  const featured = checkout?.featured ?? featuredForm
  const pro = checkout?.pro ?? proForm
  let subject: string
  let text: string
  if (row.kind === 'newsletter') {
    subject = 'We received your AIBeat Daily Brief signup'
    text = `Hi,\n\nThanks for signing up for the AIBeat Daily Brief. We’ve received your request. In the meantime, you can browse the latest issues here:\n${newsletter}\n\nThe Daily Brief covers AI news and useful tools. If you didn’t request it or would rather not receive it, just reply and let us know.\n\nBest,\nNomoz\nAIBeat`
  } else if (offer && isExplicitFree(row)) {
    subject = `Thanks for submitting ${name} to AIBeat`
    text = `Hi,\n\nThanks for submitting ${name} to AIBeat. We’ve received it for review. You can keep your free request in the normal queue. If you have a correction or a useful demo to add, just reply here.\n\nIf you’d prefer priority review, Featured and Spotlight Pro are optional paid upgrades. Priority slots depend on availability; neither package skips editorial review or guarantees a publication date.\n\nFeatured Placement · priority review, a product screenshot, and seven days of category placement when approved:\n${featured}\n${checkout ? 'Use SPOTWELCOME20: $15.96 before tax (normally $19.95).' : 'Use SPOTWELCOME20 for 20% off.'}\n\nSpotlight Pro · a workflow or demo plus a 14-day homepage or category Spotlight placement when approved:\n${pro}\n${checkout ? 'Use SPOTWELCOME20: $39.99 before tax (normally $49.99).\n\nThe buttons open Stripe Checkout for this submission. Enter the code before paying; you don’t need to submit again. Use the email you submitted with so we can match your payment. If you already paid or received another checkout link, please reply instead of paying again.' : 'Use SPOTPRO20 for 20% off Pro.\n\nEnter one eligible code in Stripe Checkout. If you’d like help matching an upgrade to this request, reply with your tool name before paying.'}\n\nBefore paying, review AIBeat’s terms and refund policy:\n${purchaseTerms}\n\nBest,\nNomoz\nAIBeat\n\nIf you’d rather not receive AIBeat promotional emails, reply “opt out.”`
  } else {
    subject = `We received your AIBeat submission for ${name}`
    text = `Hi,\n\nThanks for submitting ${name} to AIBeat. Your request is saved for review. If you selected a Spotlight package, we’ll review the details for that package. You don’t need to submit again, and if you’ve already paid, you don’t need to pay again.\n\nIf you’d like us to use a different description, screenshot, or demo, just reply here.\n\nBest,\nNomoz\nAIBeat`
  }
  const labels: [string, string][] = [[newsletter, 'Read the AIBeat Daily Brief'], [featured, 'Choose Featured Placement'], [pro, 'Choose Spotlight Pro'], [purchaseTerms, 'Read AIBeat’s Terms & Refunds']]
  let html = escapeHtml(text)
  for (const [url, label] of labels) {
    if (text.includes(url)) html = html.replace(escapeHtml(url), `<a style="display:inline-block;background:#096d65;color:#fff;padding:9px 14px;border-radius:6px;font-weight:bold;text-decoration:none" href="${escapeHtml(url)}">${escapeHtml(label)}</a>`)
  }
  const tag = row.kind === 'newsletter' ? 'DAILY BRIEF' : 'TOOL SUBMISSIONS'
  return { key, to: email, subject, plainText: text, html: `<div style="background:#f3f5f7;padding:16px;font-family:Arial,sans-serif;color:#172333"><div style="width:100%;max-width:580px;margin:auto;background:#fff;border:1px solid #e2e8ef;border-radius:10px"><div style="background:#142331;color:#fff;padding:18px 22px"><strong style="font-size:20px">AIBeat</strong><br><span style="color:#b6eee4;font-size:11px;letter-spacing:1px">${tag}</span></div><div style="padding:4px 22px 12px;line-height:1.5"><p>${html.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')}</p></div></div></div>` }
}

export async function processAcknowledgments(input: {
  rows: ReceiptRow[]
  ledger: ReceiptLedger
  secret: string
  suppression: SuppressionGuard
  evidence: RecipientEvidence
  limit: number
  dryRun: boolean
  directCheckout?: boolean
  save: () => Promise<void>
  create: (message: GmailDraftMessage, lookupOnly: boolean, reserve: () => Promise<void>) => Promise<DraftResult>
}) {
  if (!input.secret) throw new Error('Missing receipt deduplication configuration')
  const stats = { eligible: 0, toolOffers: 0, toolAcknowledgments: 0, newsletter: 0, drafts: 0, suppressed: 0, duplicates: 0, failed: 0, uncertain: 0 }
  const candidates: Array<{ row: ReceiptRow; email: string; key: string }> = []
  const seen = new Set<string>()
  for (const row of input.rows) {
    if (!eligibleReceipt(row) || !row.email) continue
    let email: string
    try { email = normalizeEmail(row.email) } catch { continue }
    const key = draftKey(row, email, input.secret)
    if (seen.has(key) || input.ledger[key] === 'complete') { stats.duplicates++; continue }
    seen.add(key)
    candidates.push({ row, email, key })
  }
  const blocked = await input.suppression.blocked(candidates.map(c => c.email))
  const candidatePaid = new Set(candidates.filter(x => x.row.kind === 'tool_submission' && !isExplicitFree(x.row)).map(x => x.email))
  for (const { row, email, key } of candidates) {
    if (blocked.has(email)) { stats.suppressed++; continue }
    if (stats.eligible >= input.limit) break
    stats.eligible++
    const offer = row.kind === 'tool_submission' && isExplicitFree(row) && input.evidence.complete &&
      !candidatePaid.has(email) && !input.evidence.avoidOffer.has(email)
    if (row.kind === 'newsletter') stats.newsletter++
    else if (offer) stats.toolOffers++
    else stats.toolAcknowledgments++
    if (input.dryRun) continue

    const wasReserved = input.ledger[key] === 'reserved'
    let checkpointFailed = false
    let result: DraftResult
    try {
      result = await input.create(buildAcknowledgment(row, email, key, offer, input.directCheckout), wasReserved, async () => {
        input.ledger[key] = 'reserved'
        try { await input.save() } catch { checkpointFailed = true; throw new Error('Could not persist acknowledgment reservation') }
      })
    } catch (error) {
      if (checkpointFailed) throw new Error('Could not persist acknowledgment reservation')
      if (error instanceof RecipientSuppressedError) stats.suppressed++
      else { stats.failed++; if (input.ledger[key] === 'reserved') stats.uncertain++ }
      continue
    }
    input.ledger[key] = 'complete'
    await input.save()
    if (result.created) stats.drafts++
    else stats.duplicates++
  }
  return stats
}
