import { TOOLS } from '@/lib/data'
import { founderStatus, readTrackingToken, trackingEnabled, trackingHeaders } from '@/lib/founder-tracking'
import { trackerPage } from '@/lib/founder-tracking-page'
import { getSupabaseUrl } from '@/lib/supabase/config'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const publishedSlugs = new Set(TOOLS.map(tool => tool.slug))
const missing = () => new Response('Not found', { status: 404, headers: trackingHeaders })
const unavailable = () => Response.json({ error: 'unavailable' }, { status: 503, headers: trackingHeaders })

export function GET() {
  return trackingEnabled(process.env) ? trackerPage() : missing()
}

export async function POST(request: Request) {
  if (!trackingEnabled(process.env)) return missing()
  const hash = await readTrackingToken(request)
  if (!hash) return missing()
  try {
    const origin = getSupabaseUrl()
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!key) return unavailable()
    const query = new URL('/rest/v1/founder_submission_tracking', origin)
    query.search = new URLSearchParams({
      token_hash: 'eq.' + hash,
      expires_at: 'gt.' + new Date().toISOString(),
      select: 'product_name,stage,founder_note,listing_slug,expires_at,updated_at',
      limit: '1',
    }).toString()
    const response = await fetch(query, {
      headers: { apikey: key, Authorization: 'Bearer ' + key },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return unavailable()
    const rows = await response.json()
    const status = founderStatus(Array.isArray(rows) ? rows[0] : null, slug => publishedSlugs.has(slug))
    return status ? Response.json(status, { headers: trackingHeaders }) : missing()
  } catch {
    return unavailable()
  }
}
