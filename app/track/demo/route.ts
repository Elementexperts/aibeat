import { trackerPage } from '@/lib/founder-tracking-page'
import { trackingHeaders } from '@/lib/founder-tracking'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function GET() {
  if (process.env.VERCEL_ENV === 'preview' || process.env.NODE_ENV === 'development') return trackerPage(true)
  return new Response('Not found', { status: 404, headers: trackingHeaders })
}
