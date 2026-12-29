import { eligibleReceipt, draftKey } from './acknowledgment-drafts'
import { render } from '../templates/submission-replies/render.cjs'
import { EmailSuppressionService, normalizeEmail, RecipientSuppressedError } from './email-suppression'
import { buildGenericMimeMessage } from './gmail-newsletter-draft'
import { formGmailToken, getPublicFormRecipients } from './public-form-email'
import { getSupabaseUrl } from './supabase/config'
import { verificationServiceKey } from './verified-listings'

export function immediateReceiptsEnabled() {
  return process.env.VERCEL_ENV === 'production' && process.env.TOOL_RECEIPTS_ENABLED === 'true'
}

export function receiptMessage(name: string, free: boolean) {
  // Never relay arbitrary descriptions, links, contact fields or payment instructions.
  const safeName = name.trim().normalize('NFKC')
  const toolName = /^[a-zA-Z0-9][a-zA-Z0-9 &+()-]{0,79}$/.test(safeName) ? safeName : 'Your tool'
  return render({
    status: 'RECEIVED', mode: 'BRANDED', toolName,
    paragraphs: [
      'Thank you for submitting ' + (toolName === 'Your tool' ? 'your tool' : toolName) + ' to AIBeat. We’ve received your request for editorial review.',
      free ? 'Please keep your AIBeat badge visible on your website while we review your listing.'
        : 'Your selected placement does not require a badge. This email confirms receipt of your submission only. It does not confirm payment or publication.',
      'We’ll contact you if we need more information. To correct a detail or share a demo, just reply to this email.',
    ],
  })
}

export async function sendToolReceipt(id: string, input: {
  email?: string; payload: Record<string, unknown>; fetchImpl?: typeof fetch
}) {
  if (!immediateReceiptsEnabled() || input.payload.receiptDelivery !== 'immediate' || !input.email) return
  const email = normalizeEmail(input.email)
  if ((email.endsWith('@aibeat.dev') && email !== 'hello+receipt-check@aibeat.dev') || getPublicFormRecipients('tool_submission').includes(email)) return
  const row = { id, kind: 'tool_submission' as const, email, status: 'NEW', plan: String(input.payload.type), selected_plan: String(input.payload.selectedPlan), tool_name: String(input.payload.name || '') }
  if (!eligibleReceipt(row)) throw Error('Invalid submission identifier')
  const base = getSupabaseUrl().replace(/\/$/, '')
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base) || base !== process.env.EMAIL_SUPPRESSION_SUPABASE_URL?.replace(/\/$/, '')) throw Error('Receipt project mismatch')
  const key = verificationServiceKey()
  const deadline = AbortSignal.timeout(15000)
  const request: typeof fetch = (url, options) => (input.fetchImpl ?? fetch)(url, {
    ...options, signal: options?.signal ? AbortSignal.any([deadline, options.signal]) : deadline,
  })
  const step = async (action: string) => {
    const response = await request(base + '/rest/v1/rpc/tool_receipt_step', {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(4000),
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: id, p_email: email, p_step: action }),
    })
    if (!response.ok) throw Error('Receipt checkpoint unavailable')
    return (await response.json()) === true
  }
  if (!await step('reserve')) return
  let outcome = 'failed'
  try {
    const guard = new EmailSuppressionService({ fetchImpl: request })
    await guard.assertAllowed([email])
    const token = await formGmailToken(request, 'receipt')
    const { subject, html, text } = receiptMessage(String(input.payload.name || ''), input.payload.type === 'free')
    const mime = buildGenericMimeMessage({ subject, html, plainText: text, to: email, key: draftKey(row, email, process.env.RECEIPT_GMAIL_CLIENT_SECRET!) },
      { fromEmail: 'hello@aibeat.dev', fromName: 'AIBeat' })
    await guard.assertAllowed([email])
    outcome = 'uncertain'
    const response = await request('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: Buffer.from(mime).toString('base64url') }),
    })
    if (!response.ok || !(await response.json()).id) throw Error('Receipt delivery unconfirmed')
    outcome = 'accepted'
  } catch (error) {
    if (error instanceof RecipientSuppressedError) outcome = 'blocked'
    else throw error
  } finally {
    if (!await step(outcome)) throw Error('Receipt checkpoint failed')
  }
}
