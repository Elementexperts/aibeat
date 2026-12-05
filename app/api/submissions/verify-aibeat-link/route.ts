import { getToolBySlug } from '@/lib/data'
import { isCanonicalToolSlug } from '@/lib/aibeat-badges'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAibeatLink, type VerificationMethod } from '@/lib/aibeat-link-verification'

type VerifyPayload = {
  listingSlug?: string
  websiteUrl?: string
  verificationPageUrl?: string
  verificationMethod?: VerificationMethod
}

export async function POST(req: NextRequest) {
  let body: VerifyPayload

  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, status: 'failed', reason: 'Invalid request body.' }, { status: 400 })
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ ok: false, status: 'failed', reason: 'Invalid request body.' }, { status: 400 })

  if (body.verificationMethod !== 'badge' && body.verificationMethod !== 'text') {
    return NextResponse.json({ ok: false, status: 'failed', reason: 'Verification method must be badge or text.' }, { status: 400 })
  }

  if (body.listingSlug !== undefined && (!isCanonicalToolSlug(body.listingSlug) || !getToolBySlug(body.listingSlug))) return NextResponse.json({ ok: false, status: 'failed', reason: 'Choose an existing published listing.' }, { status: 400 })
  const listing = body.listingSlug ? getToolBySlug(body.listingSlug) : undefined
  const websiteUrl = listing?.websiteUrl || body.websiteUrl
  if (typeof websiteUrl !== 'string' || typeof body.verificationPageUrl !== 'string' || !websiteUrl || !body.verificationPageUrl) {
    return NextResponse.json({ ok: false, status: 'failed', reason: 'Website URL and verification page URL are required.' }, { status: 400 })
  }

  const result = await verifyAibeatLink({
    websiteUrl,
    listingSlug: listing?.slug,
    verificationPageUrl: body.verificationPageUrl,
    verificationMethod: body.verificationMethod,
  })

  return NextResponse.json(result, { status: result.ok ? 200 : 422 })
}
