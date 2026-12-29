import { createReceiptSources } from '../lib/acknowledgment-sources'
import test from 'node:test'
import assert from 'node:assert/strict'
import { recordPublicFormSubmission } from '../lib/public-form-submissions'

const id = '12345678-abcd-4321-abcd-123456789abc'
const email = 'test+listing@example.org'
const base = 'https://fixture.supabase.co'

for (const scenario of ['free', 'paid', 'duplicate', 'blocked', 'late block', 'offline', 'uncertain', 'disabled', 'storage failure']) {
  test('immediate receipt: ' + scenario, async t => {
    const previous = process.env
    process.env = { ...previous, VERCEL_ENV: 'production', TOOL_RECEIPTS_ENABLED: String(scenario !== 'disabled'),
      NEXT_PUBLIC_SUPABASE_URL: base, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'mock', SUPABASE_SERVICE_ROLE_KEY: 'mock',
      EMAIL_SUPPRESSION_SUPABASE_URL: base, EMAIL_SUPPRESSION_SERVICE_ROLE_KEY: 'mock',
      RECEIPT_GMAIL_CLIENT_ID: 'receipt', RECEIPT_GMAIL_CLIENT_SECRET: 'receipt', RECEIPT_GMAIL_REFRESH_TOKEN: 'receipt',
      GMAIL_CLIENT_ID: 'mock', GMAIL_CLIENT_SECRET: 'mock', GMAIL_REFRESH_TOKEN: 'mock' }
    t.after(() => { process.env = previous })
    const steps: string[] = []
    const receipts: string[] = []
    let checks = 0
    let marker
    const fetchImpl: typeof fetch = async (url, options) => {
      const path = String(url)
      if (path.endsWith('/token')) return Response.json({ access_token: 'mock' })
      const body = JSON.parse(String(options?.body))
      if (path.endsWith('/record_public_form_submission')) {
        marker = body.submission_payload.receiptDelivery
        return Response.json(id, { status: scenario === 'storage failure' ? 500 : 200 })
      }
      if (path.endsWith('/tool_receipt_step')) {
        steps.push(body.p_step)
        return Response.json(scenario !== 'duplicate')
      }
      if (path.endsWith('/check_marketing_recipients')) {
        checks++
        return Response.json(scenario === 'blocked' || (scenario === 'late block' && checks === 2) ? [email] : [],
          { status: scenario === 'offline' ? 503 : 200 })
      }
      if (path.endsWith('/messages/send')) {
        const mime = Buffer.from(body.raw, 'base64url').toString()
        if (mime.split('\r\n').some(line => line.startsWith('To:') && line.includes(email))) {
          receipts.push(mime)
          if (scenario === 'uncertain') throw Error('timeout')
        }
        return Response.json({ id: 'mock' })
      }
      throw Error('unexpected operation')
    }
    const result = recordPublicFormSubmission({ kind: 'tool_submission', email, fetchImpl, notificationFailure: 'log',
      payload: { type: scenario === 'paid' ? 'simple' : 'free', name: 'Example Tool' } })
    if (scenario === 'storage failure') await assert.rejects(result)
    else assert.equal(await result, id)
    assert.equal(marker, scenario === 'disabled' ? undefined : 'immediate')
    const send = ['paid','free','uncertain'].includes(scenario)
    assert.equal(receipts.length, send ? 1 : 0)
    if (send) {
      assert.equal(checks, 2)
      assert.match(receipts[0], /text\/html/)
      assert.doesNotMatch(receipts[0], /^(Cc|Bcc):/im)
    }
    const expected = ['disabled','storage failure'].includes(scenario) ? [] : scenario === 'duplicate' ? ['reserve']
      : ['reserve', scenario.includes('block') ? 'blocked' : scenario === 'offline' ? 'failed' : scenario === 'uncertain' ? 'uncertain' : 'accepted']
    assert.deepEqual(steps, expected)
  })
}

test('hourly draft queue excludes rows owned by immediate delivery', async () => {
  const sources = createReceiptSources({ SUBMISSIONS_SUPABASE_URL: base, SUBMISSIONS_SUPABASE_KEY: 'mock' }, async url => {
    assert.equal(new URL(String(url)).searchParams.get('payload->>receiptDelivery'), 'is.null')
    return Response.json([])
  })
  await sources.newReceipts(new Date())
})
