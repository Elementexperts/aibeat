// Run only from a trusted local terminal. No mail or production form writes.
import { parseArgs } from 'node:util'
import { TOOLS } from '../lib/data'
import { generateTrackingToken, stages, trackingTokenHash, validSlug, type TrackingStage } from '../lib/founder-tracking'

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { submission: { type: 'string' }, name: { type: 'string' }, stage: { type: 'string' }, note: { type: 'string' }, listing: { type: 'string' }, origin: { type: 'string' } },
  })
  const [command] = positionals
  const id = values.submission || ''
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (positionals.length !== 1 || !['issue', 'update', 'revoke'].includes(command) || !uuid.test(id)) {
    throw new Error('Usage: manage-founder-tracking.ts issue|update|revoke --submission UUID [--name NAME --stage STATUS --note NOTE --listing SLUG --origin HTTPS_ORIGIN]')
  }
  if (process.env.AIBEAT_FOUNDER_TRACKING_ADMIN_WRITE !== '1') throw new Error('Administrative writes are disabled.')
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key || !url.startsWith('https://')) throw new Error('Missing HTTPS Supabase URL or server-only key.')

  async function rest(table: string, params: Record<string, string>, method = 'GET', body?: object) {
    const target = new URL('/rest/v1/' + table, url)
    target.search = new URLSearchParams(params).toString()
    const r = await fetch(target, {
      method, body: body && JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { apikey: key!, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    })
    if (!r.ok) throw new Error('Supabase request failed (HTTP ' + r.status + ').')
    return r.json()
  }

  if (command === 'revoke') {
    const removed = await rest('founder_submission_tracking', { submission_id: 'eq.' + id, select: 'submission_id' }, 'DELETE')
    process.stdout.write(removed.length ? 'Link revoked.\n' : 'No tracking link found.\n')
    return
  }

  const stage = (values.stage || (command === 'issue' ? 'received' : '')) as TrackingStage
  const note = values.note?.trim() || null
  const listing = values.listing?.trim() || null
  if (!stages.includes(stage) || (stage === 'needs_changes' && !note) || (note?.length ?? 0) > 280) {
    throw new Error('Use a valid stage and a founder-facing note of at most 280 characters. Needs changes requires a note.')
  }
  if ((stage === 'live') !== Boolean(listing) || (listing && (listing.length > 120 || !validSlug.test(listing) || !TOOLS.some(tool => tool.slug === listing)))) {
    throw new Error('Live requires a published AIBeat listing slug from the current catalog; other stages do not take a listing.')
  }
  const state = { stage, founder_note: note, listing_slug: listing, updated_at: new Date().toISOString() }
  if (command === 'update') {
    const rows = await rest('founder_submission_tracking', { submission_id: 'eq.' + id, select: 'submission_id' }, 'PATCH', state)
    if (rows.length !== 1) throw new Error('No tracking link exists for that submission.')
    process.stdout.write('Status updated. The existing private link is unchanged.\n')
    return
  }

  const name = values.name?.trim()
  if (!name || name.length > 120) throw new Error('Provide a product name of at most 120 characters.')
  const origin = new URL(values.origin || 'https://www.aibeat.dev')
  if (origin.protocol !== 'https:' || origin.href !== origin.origin + '/') throw new Error('Provide an HTTPS origin without a path, credentials, or query.')
  const rows = await rest('public_form_submissions', { id: 'eq.' + id, kind: 'eq.tool_submission', select: 'id', limit: '1' })
  if (rows.length !== 1) throw new Error('No matching tool submission found.')
  const token = generateTrackingToken()
  await rest('founder_submission_tracking', { select: 'submission_id' }, 'POST', {
    ...state, submission_id: id, product_name: name, token_hash: trackingTokenHash(token),
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  })
  process.stdout.write(new URL('/track#' + token, origin).href + '\n')
}

main().catch(error => {
  const message = error instanceof Error ? error.message : ''
  // Do not print request headers, arbitrary errors, credentials or link tokens.
  const expected = /^(Usage:|Administrative writes|Missing HTTPS|Supabase request failed|Use a valid|Live requires|No tracking link|Provide a product|Provide an HTTPS|No matching)/.test(message)
  process.stderr.write((expected ? message : 'Founder tracking operation did not complete.') + '\n')
  process.exitCode = 1
})
