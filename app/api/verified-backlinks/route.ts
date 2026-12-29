import { TOOLS } from '@/lib/data'
import { verifiedSlugs } from '@/lib/verified-listings'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return Response.json(await verifiedSlugs(TOOLS), {
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' },
    })
  } catch {
    return Response.json([], { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
