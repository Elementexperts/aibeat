import { immediateReceiptsEnabled, sendToolReceipt } from './tool-receipt'
import { verificationServiceKey } from './verified-listings'
import { EmailSuppressionService } from './email-suppression'
import { sendPublicFormNotification } from './public-form-email'
import { getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/config'

export type PublicFormKind = 'newsletter' | 'tool_submission' | 'business_early_access' | 'unsubscribe'

export async function recordPublicFormSubmission(input: {
  kind: PublicFormKind
  email?: string
  payload: Record<string, unknown>
  notificationFailure?: 'throw' | 'log'
  onNotificationResult?: (status: 'sent' | 'failed') => void
  fetchImpl?: typeof fetch
}) {
  const immediate = input.kind === 'tool_submission' && input.email && immediateReceiptsEnabled()
  if (immediate) input = { ...input, payload: { ...input.payload, receiptDelivery: 'immediate' } }
  let result: string | null
  if (input.kind === 'unsubscribe') {
    result = await new EmailSuppressionService({ fetchImpl: input.fetchImpl }).unsubscribe(input.email || '', input.payload)
  } else {
    const url = `${getSupabaseUrl()}/rest/v1/rpc/record_public_form_submission`
    const key = input.kind === 'tool_submission' && input.payload.type === 'free'
      ? verificationServiceKey() : getSupabasePublishableKey()
    const response = await (input.fetchImpl ?? fetch)(url, {
      method: 'POST', redirect: 'error',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        submission_kind: input.kind,
        submission_email: input.email || null,
        submission_payload: input.payload,
      }),
    })

    if (!response.ok) {
      throw new Error(`Supabase form storage failed (${response.status}).`)
    }

    result = await response.json() as string | null
    if (!result) throw new Error('Supabase form storage did not return a submission ID.')
  }
  const receipt = immediate && result
    ? sendToolReceipt(result, input).catch(() => console.error('Tool receipt needs review', { submissionId: result }))
    : undefined
  try {
    const messageId = await sendPublicFormNotification({ ...input, submissionId: result })
    console.info('Public form notification accepted by Gmail:', { submissionId: result, messageId })
    input.onNotificationResult?.('sent')
  } catch (error) {
    input.onNotificationResult?.('failed')
    if (input.notificationFailure !== 'log') throw error
    console.error('Stored public form notification failed:', { submissionId: result, message: error instanceof Error ? error.message : 'Unknown error' })
  } finally {
    await receipt
  }
  return result
}
