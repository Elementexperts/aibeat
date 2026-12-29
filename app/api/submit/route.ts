import { NextRequest, NextResponse } from 'next/server'
import { formatPlanPrice, getSubmissionPlan } from '@/data/founder-services'
import { verifyAibeatLink, type VerificationMethod } from '@/lib/aibeat-link-verification'
import { recordPublicFormSubmission } from '@/lib/public-form-submissions'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const URL_RE = /^https?:\/\/.+\..+/i
const MAX_FIELD_LENGTH = 2000

type SubmitPayload = {
  type?: string
  name?: string
  url?: string
  logoUrl?: string
  shortDescription?: string
  category?: string
  description?: string
  email?: string
  website?: string
  selectedPlan?: string
  verificationPageUrl?: string
  verificationMethod?: VerificationMethod
  contactName?: string
  company?: string
  role?: string
  country?: string
  preferredChannel?: string
  launchInterest?: string
  newsletterInterest?: string
  articleInterest?: string
  affiliateInterest?: string
  preferredTiming?: string
  notes?: string
}

function clean(value: unknown) {
  return typeof value === 'string' ? value.trim().slice(0, MAX_FIELD_LENGTH) : ''
}

export async function POST(req: NextRequest) {
  let body: SubmitPayload

  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  if (clean(body.website)) {
    return NextResponse.json({ success: true })
  }

  const type = clean(body.type)
  const name = clean(body.name)
  const url = clean(body.url)
  const category = clean(body.category)
  const description = clean(body.description)
  const email = clean(body.email).toLowerCase()
  const plan = getSubmissionPlan(type)
  if (plan.id !== type || (body.selectedPlan !== undefined && body.selectedPlan !== plan.id)) {
    return NextResponse.json({ error: 'Choose a valid listing plan.' }, { status: 400 })
  }
  const selectedPlan = `${plan.name} (${formatPlanPrice(plan)})`
  const verificationPageUrl = clean(body.verificationPageUrl)
  const verificationMethod = body.verificationMethod === 'text' ? 'text' : 'badge'

  if (!type || !name || !url || !category || !description) {
    return NextResponse.json({ error: 'Please complete all required fields' }, { status: 400 })
  }

  if (!URL_RE.test(url)) {
    return NextResponse.json({ error: 'Enter a valid tool URL' }, { status: 400 })
  }

  if (email && !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 })
  }

  if (plan.verificationRequired) {
    if (!verificationPageUrl || !['badge', 'text'].includes(body.verificationMethod || '')) {
      return NextResponse.json({ error: 'Verify a badge or text link on your website first.' }, { status: 422 })
    }
    try {
      const verification = await verifyAibeatLink({ websiteUrl: url, verificationPageUrl, verificationMethod })
      if (!verification.ok || verification.status !== 'verified' || !verification.evidence) {
        return NextResponse.json({ error: verification.reason || 'Backlink verification failed.' }, { status: 422 })
      }
    } catch {
      return NextResponse.json({ error: 'Could not verify the backlink. Please retry.' }, { status: 422 })
    }
  }
  const verificationStatus = plan.verificationRequired ? 'Verified' : 'Not required'

  try {
    const submissionId = await recordPublicFormSubmission({
      kind: 'tool_submission', email,
      notificationFailure: 'log',
      payload: { type, name, url, logoUrl: clean(body.logoUrl), category, description, email, selectedPlan, verificationPageUrl, verificationMethod, verificationStatus },
    })
    return NextResponse.json({ success: true, submissionId })
  } catch (err) {
    console.error('Submit form error:', err)
    return NextResponse.json({ error: 'Could not submit right now' }, { status: 502 })
  }
}
