import { createHash, randomBytes } from 'node:crypto'

export const stages = ['received', 'in_review', 'needs_changes', 'live', 'closed'] as const
export type TrackingStage = typeof stages[number]
export const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const tokenPattern = /^[a-zA-Z0-9_-]{43}$/

export function generateTrackingToken() {
  return randomBytes(32).toString('base64url')
}

export function trackingTokenHash(value: unknown) {
  return typeof value === 'string' && tokenPattern.test(value)
    ? createHash('sha256').update(value, 'ascii').digest('hex') : null
}

export function trackingEnabled(env: NodeJS.ProcessEnv) {
  return env.AIBEAT_FOUNDER_TRACKING_ENABLED === '1'
}

export const trackingHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
}

type PublicStatus = {
  stage: TrackingStage
  name: string
  note: string | null
  listing: string | null
  updatedAt: string
}

export function founderStatus(row: unknown, isPublished: (slug: string) => boolean, now = Date.now()): PublicStatus | null {
  if (!row || typeof row !== 'object') return null
  const r = row as Record<string, unknown>
  if (typeof r.expires_at !== 'string' || !(Date.parse(r.expires_at) > now)) return null
  if (typeof r.updated_at !== 'string' || !Number.isFinite(Date.parse(r.updated_at))) return null
  if (!stages.includes(r.stage as TrackingStage) || typeof r.product_name !== 'string' || !r.product_name.trim() || r.product_name.length > 120) return null
  const stage = r.stage as TrackingStage
  const note = typeof r.founder_note === 'string' ? r.founder_note.trim() : null
  if ((note?.length ?? 0) > 280 || (stage === 'needs_changes' && !note)) return null
  let listing: string | null = null
  if (stage === 'live') {
    if (typeof r.listing_slug !== 'string' || r.listing_slug.length > 120 || !validSlug.test(r.listing_slug) || !isPublished(r.listing_slug)) return null
    listing = '/tools/' + r.listing_slug
  }
  return { stage, name: r.product_name, note, listing, updatedAt: r.updated_at }
}

export async function readTrackingToken(request: Request): Promise<string | null> {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || request.headers.get('content-type')?.split(';')[0] !== 'application/json') return null
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let body = '', size = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.length
      if (size > 128) { await reader.cancel(); return null }
      body += decoder.decode(value, { stream: true })
    }
    body += decoder.decode()
    const token = (JSON.parse(body) as { token?: unknown } | null)?.token
    return trackingTokenHash(token)
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}
