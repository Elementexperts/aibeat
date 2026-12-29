import { getSupabaseUrl } from './supabase/config'

export function verificationServiceKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!key) throw new Error('Free listing verification storage is unavailable.')
  return key
}

// Match the catalog's canonical product path, not just the submitting domain.
function identity(value: string) {
  try {
    const u = new URL(value)
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return
    return u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '')
  } catch { return }
}

type Listing = { slug: string; websiteUrl: string }
export async function verifiedSlugs(tools: Listing[], request = fetch) {
  const key = verificationServiceKey()
  const matches = new Set<string>()
  const url = new URL('/rest/v1/public_form_submissions', getSupabaseUrl())
  url.search = new URLSearchParams({
    select: 'website:payload->>url', kind: 'eq.tool_submission', status: 'eq.COMPLETED',
    'payload->>type': 'eq.free', backlink_verified_at: 'not.is.null', order: 'id.asc', limit: '500',
  }).toString()
  for (let offset = 0; ; ) {
    url.searchParams.set('offset', String(offset))
    const response = await request(url, {
      headers: { apikey: key, Authorization: 'Bearer ' + key },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw new Error('Could not load verified listings.')
    const rows: { website: string }[] = await response.json()
    if (!Array.isArray(rows)) throw new Error('Invalid verification records.')
    for (const row of rows) {
      const id = identity(row.website)
      if (id) matches.add(id)
    }
    if (rows.length < 500) break
    offset += rows.length
  }
  return tools.filter(t => matches.has(identity(t.websiteUrl) || '')).map(t => t.slug)
}
