import { isIP } from 'node:net'
import { NextRequest, NextResponse } from 'next/server'
import { TOOLS } from '@/lib/data'
import { parseDraftSite, readWebsiteDraft, websiteAutofillEnabled } from '@/lib/submission-website-draft'
import { readPublicWebsiteHtml } from '@/lib/public-website-html'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

let budgetWindow = 0
let lookups = 0
let active = 0
const perClient = new Map<string, number>()
function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}
async function readRequest(req: NextRequest) {
  const reader = req.body?.getReader()
  if (!reader) throw new Error('Missing request data')
  const chunks: Uint8Array[] = []
  let bytes = 0
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > 2500) { await reader.cancel(); throw new Error('Request too long') }
      chunks.push(value)
    }
  } finally { reader.releaseLock() }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as { url?: unknown } | null
}
function identity(url: URL) {
  return url.hostname.replace(/^www\./, '') + url.pathname.replace(/\/+$/, '')
}
function findListing(url: URL) {
  const k = identity(url)
  return TOOLS.find(tool => {
    const official = parseDraftSite(tool.websiteUrl)
    return official && identity(official) === k
  })
}

export async function POST(req: NextRequest) {
  if (!websiteAutofillEnabled(process.env.VERCEL_ENV, process.env.NODE_ENV === 'development', process.env.AIBEAT_SUBMISSION_AUTOFILL_DISABLED)) return json({ error: 'Not found' }, 404)
  const browserOrigin = req.headers.get('origin')
  const host = req.headers.get('host')
  if (process.env.VERCEL_ENV === 'production' && host !== 'www.aibeat.dev') return json({ error: 'Not found' }, 404)
  if (!host || !browserOrigin || ![req.nextUrl.protocol + '//' + host, 'https://' + host].includes(browserOrigin)
    || !/^application\/json(?:;|$)/i.test(req.headers.get('content-type') ?? '')) {
    return json({ error: 'Open the Submit page to use this feature.' }, 403)
  }
  let input: string
  try {
    const body = await readRequest(req)
    input = typeof body?.url === 'string' ? body.url : ''
  } catch { return json({ error: 'Enter a public HTTPS website address.' }, 400) }
  const url = parseDraftSite(input)
  if (!url) return json({ error: 'Enter a public HTTPS website address, or fill in the details manually.' }, 400)
  const already = findListing(url)
  if (already) return json({ websiteUrl: url.href, draft: {}, existing: { slug: already.slug, name: already.name } })
  const now = Date.now()
  // Instance-local limits bound work without introducing a metered dependency.
  // Use only the address set by the hosting edge, never an arbitrary client header.
  if (now - budgetWindow >= 60_000) { budgetWindow = now; lookups = 0; perClient.clear() }
  const address = process.env.VERCEL_ENV ? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() : undefined
  const client = address && isIP(address) ? address : 'unknown'
  const used = perClient.get(client) ?? 0
  if (active >= 3 || lookups >= 24 || used >= 6) return json({ error: 'Autofill is busy. Try again shortly or continue manually.' }, 429)
  active += 1
  lookups += 1
  perClient.set(client, used + 1)
  try {
    const page = await readPublicWebsiteHtml(url)
    const existing = findListing(page.url)
    if (existing) return json({ websiteUrl: page.url.href, draft: {}, existing: { slug: existing.slug, name: existing.name } })
    const draft = readWebsiteDraft(page.html, page.url)
    if (!Object.values(draft).some(Boolean)) return json({ error: 'No clear product details found. You can fill in the form manually.' }, 422)
    return json({ websiteUrl: page.url.href, draft })
  } catch {
    return json({ error: 'Could not read this site. You can fill in the form manually.' }, 422)
  } finally { active -= 1 }
}
