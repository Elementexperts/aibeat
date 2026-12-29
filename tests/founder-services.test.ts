import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  FEATURE_MATRIX_ROWS,
  FOUNDER_SERVICE_PLANS,
  CONTENT_LABELS,
  formatPlanPrice,
  getActivePlans,
  getPlanById,
  getPlansByCategory,
  getPaidSubmissionPlans,
  getRecommendedPlan,
  getSubmissionPlan,
  getSubmissionPlans,
  isEditorPickPurchasable,
} from '../data/founder-services'
import { inspectAibeatLink, normalizeAibeatDestination, verifyAibeatLink } from '../lib/aibeat-link-verification'
import { founderEventForPlan, FOUNDER_ANALYTICS_EVENTS } from '../lib/analytics'
import { getSpotlightCheckoutUrl } from '../lib/spotlight-checkout-client'

function html(body: string, status = 200, headers: Record<string, string> = { 'content-type': 'text/html' }) {
  return new Response(body, { status, headers })
}

test('founder service plans expose active pricing from central configuration', () => {
  assert.equal(getActivePlans().length, 9)
  assert.equal(formatPlanPrice(getPlanById('free')), 'Free')
  assert.equal(formatPlanPrice(getPlanById('simple')), '$4.99 one time')
  assert.equal(formatPlanPrice(getPlanById('featured')), '$19.95 one time')
  assert.equal(formatPlanPrice(getPlanById('spotlight_pro')), '$49.99 one time')
  assert.equal(formatPlanPrice(getPlanById('launch-campaign')), 'Custom')
  assert.equal(formatPlanPrice(getPlanById('newsletter-sponsorship')), 'Custom')
  assert.equal(formatPlanPrice(getPlanById('sponsored-article')), '$199 one time')
  assert.equal(formatPlanPrice(getPlanById('growth-campaign')), 'From $349')
  assert.equal(getRecommendedPlan()?.id, 'featured')
  assert.equal(getPlansByCategory('listing').map((plan) => plan.id).join(','), 'free,simple,featured,spotlight_pro')
  assert.equal(getSubmissionPlans().map((plan) => plan.id).join(','), 'free,simple,featured,spotlight_pro')
  assert.equal(getPaidSubmissionPlans().map((plan) => plan.id).join(','), 'simple,featured,spotlight_pro')
})

test('paid Spotlight cards retain one-time prices and map benefits to the correct plan', () => {
  const [simple, featured, pro] = getPaidSubmissionPlans()
  assert.deepEqual([simple, featured, pro].map(({ billingType }) => billingType), Array(3).fill('one_time'))
  assert.deepEqual([simple, featured, pro].map(({ features }) => features.length), [3, 4, 4])
  assert.deepEqual([simple, featured, pro].map(({ turnaround }) => turnaround), ['Standard queue', '2–4 business days', '1–3 business days'])
  assert.deepEqual([simple, featured, pro].map(({ ctaLabel }) => ctaLabel),
    ['Start Simple — $4.99', 'Boost My Listing — $19.95', 'Launch with Spotlight Pro — $49.99'])
  assert.equal(featured.badge, 'Recommended')
  assert.equal(featured.placementDuration, '7 days')
  assert.equal(pro.placementDuration, '14 days')
  assert.ok(pro.features.some((feature) => /newsletter consideration/.test(feature)))
  const cards = readFileSync('components/founders/SubmissionPricingCards.tsx', 'utf8')
  const section = readFileSync('components/founders/SpotlightPackages.tsx', 'utf8')
  assert.doesNotMatch(cards, /plan\.disclosure/)
  assert.match(section, /<SubmissionPricingCards \/>[\s\S]+don’t guarantee approval, rankings, traffic, leads, or coverage/)
})

test('invalid plan falls back safely and Free Listing requires verification', () => {
  const fallback = getPlanById('not-real')
  const paid = getPlanById('simple')

  assert.equal(fallback.id, 'free')
  assert.equal(fallback.verificationRequired, true)
  assert.equal(paid.verificationRequired, undefined)
})

test('feature matrix separates conditional and guaranteed newsletter benefits', () => {
  const row = FEATURE_MATRIX_ROWS.find((item) => item.label === 'Newsletter coverage')
  const verified = FEATURE_MATRIX_ROWS.find((item) => item.label === 'Verified badge')

  assert.equal(row?.values.spotlight_pro, 'Considered')
  assert.equal(row?.values.featured, 'Not included')
  assert.equal(verified?.values.simple, 'Not included')
  assert.equal(verified?.values.featured, 'Not included')
  assert.equal(verified?.values.spotlight_pro, 'Not included')
})

test('content labels keep Editors Pick non-purchasable and Sponsored purchasable', () => {
  assert.equal(isEditorPickPurchasable(), false)
  assert.equal(CONTENT_LABELS.find((item) => item.label === 'Sponsored')?.purchasable, true)
})

test('analytics event mapping does not include personal data fields', () => {
  assert.equal(founderEventForPlan('free'), FOUNDER_ANALYTICS_EVENTS.submitFreeClick)
  assert.equal(founderEventForPlan('simple'), FOUNDER_ANALYTICS_EVENTS.simplePlacementClick)
  assert.equal(founderEventForPlan('featured'), FOUNDER_ANALYTICS_EVENTS.featuredPlacementClick)
  assert.equal(founderEventForPlan('spotlight_pro'), FOUNDER_ANALYTICS_EVENTS.spotlightProClick)
  assert.equal(founderEventForPlan('growth-campaign'), FOUNDER_ANALYTICS_EVENTS.growthCampaignClick)
})

test('paid submission plans never include or grant Verified status', () => {
  for (const plan of getPaidSubmissionPlans()) {
    assert.equal(plan.verifiedBadgeIncluded, false)
    assert.equal(plan.verificationRequired, undefined)
    assert.ok(plan.exclusions?.some((entry) => entry.includes('Verified badge')))
  }
})

test('paid pricing cards route to a preselected submission instead of direct checkout', () => {
  const serviceCards = readFileSync('components/founders/ServiceBlocks.tsx', 'utf8')
  const submissionCards = readFileSync('components/founders/SubmissionPricingCards.tsx', 'utf8')

  assert.match(serviceCards, /`\/submit\?plan=\$\{encodeURIComponent\(item\.id\)\}#submission-form`/)
  assert.match(submissionCards, /`\/submit\?plan=\$\{encodeURIComponent\(plan\.id\)\}#submission-form`/)
  assert.equal(serviceCards.includes('<CheckoutButton'), false)
  assert.equal(submissionCards.includes('<CheckoutButton'), false)
})

test('the paid confirmation opens Stripe only after saving a submission', () => {
  const form = readFileSync('components/founders/SubmitToolForm.tsx', 'utf8')
  const submitRoute = readFileSync('app/api/submit/route.ts', 'utf8')
  const checkoutRoute = readFileSync('app/api/stripe/checkout/route.ts', 'utf8')

  assert.match(form, /setSubmitted\(saved\)\s+if \(saved.paid\) await openCheckout\(saved\)/)
  assert.match(form, /if \(!saved.submissionId\)/)
  assert.match(form, /Retry Stripe Checkout/)
  assert.match(submitRoute, /success: true, submissionId/)
  assert.match(checkoutRoute, /buildCheckoutSessionParams/)
})

test('the Stripe handoff uses the saved submission and correct tier without resaving the tool', async () => {
  const product = { submissionId: 'sub-fixture', email: 'fixture@example.com', productName: 'Example', website: 'https://example.com', company: 'Example' }
  const calls: unknown[] = []
  const fetchImpl: typeof fetch = async (path, init) => {
    calls.push({ path, body: JSON.parse(String(init?.body)) })
    return Response.json({ url: 'https://checkout.stripe.com/c/pay/fixture' })
  }
  for (const [planId, tier] of [['simple', 'simple'], ['featured', 'featured'], ['spotlight_pro', 'spotlightPro']]) {
    assert.equal(await getSpotlightCheckoutUrl({ ...product, planId }, fetchImpl), 'https://checkout.stripe.com/c/pay/fixture')
    assert.deepEqual(calls.at(-1), { path: '/api/stripe/checkout', body: { tier, ...product } })
  }
  await assert.rejects(getSpotlightCheckoutUrl({ ...product, planId: 'free' }, fetchImpl), /saved paid submission/)
  await assert.rejects(getSpotlightCheckoutUrl({ ...product, planId: 'simple', submissionId: '' }, fetchImpl), /saved paid submission/)
  assert.equal(calls.length, 3)
  await assert.rejects(getSpotlightCheckoutUrl({ ...product, planId: 'simple' }, async () => Response.json({ error: 'Checkout is temporarily unavailable.' }, { status: 503 })), /temporarily unavailable/)
})

test('review offers a separate one-time Simple checkout without bypassing free verification', () => {
  const form = readFileSync('components/founders/SubmitToolForm.tsx', 'utf8')
  assert.equal(getSubmissionPlan('simple').priceAmount, 4.99)
  assert.match(form, /type="button"\s+disabled=\{previewOnly \|\| loading \|\| verifying \|\| filling\}\s+onClick=\{\(\) => void saveSubmission\(getSubmissionPlan\('simple'\)\)/)
  assert.ok(form.includes('plan.verificationRequired && !currentStepValid()'))
  assert.ok(form.includes('...form, selectedPlan: plan.id, type: plan.id'))
  assert.ok(form.includes('planId: plan.id'))
})

test('free submissions require a verified link in the form and on the server', () => {
  const form = readFileSync('components/founders/SubmitToolForm.tsx', 'utf8')
  const submitRoute = readFileSync('app/api/submit/route.ts', 'utf8')

  assert.doesNotMatch(form + submitRoute, /submitWithoutVerification/)
  assert.match(form, /verification\.ok && !verifying/)
  assert.match(submitRoute, /await verifyAibeatLink/)
  assert.match(submitRoute, /status: 422/)
})

test('submission links preselect the paid plan while invalid and campaign plans fall back to free', () => {
  for (const { id } of getSubmissionPlans()) assert.equal(getSubmissionPlan(id).id, id)
  for (const id of [null, '', 'unknown', 'sponsored-article', 'growth-campaign']) {
    assert.equal(getSubmissionPlan(id).id, 'free')
  }

  const form = readFileSync('components/founders/SubmitToolForm.tsx', 'utf8')
  assert.match(form, /getSubmissionPlan\(searchParams\.get\('plan'\)\)/)
  assert.match(form, /label="Selected package"/)
  assert.doesNotMatch(form, /planLocked/)
})

test('approved AIBeat destinations normalize www and common paths', () => {
  assert.equal(normalizeAibeatDestination('https://www.aibeat.dev/'), 'https://aibeat.dev')
  assert.equal(normalizeAibeatDestination('https://aibeat.dev/tools?utm_source=x'), 'https://aibeat.dev/tools')
  assert.equal(normalizeAibeatDestination('https://aibeat.dev/submit#form'), 'https://aibeat.dev/submit')
  assert.equal(normalizeAibeatDestination('https://evil.test'), undefined)
})

test('valid text backlink including nofollow and sponsored rel is accepted', () => {
  const result = inspectAibeatLink('<html><head><title>Press</title></head><body><a href="https://www.aibeat.dev/" rel="nofollow sponsored">Listed on AIBeat</a></body></html>', 'text')

  assert.equal(result.ok, true)
  assert.equal(result.evidence?.matchedHref, 'https://aibeat.dev')
  assert.equal(result.evidence?.pageTitle, 'Press')
})

test('valid visual badge must be wrapped in an AIBeat anchor', () => {
  const result = inspectAibeatLink('<a href="https://aibeat.dev"><img src="https://aibeat.dev/badges/listed-on-aibeat.svg" alt="Listed on AIBeat" /></a>', 'badge')

  assert.equal(result.ok, true)
  assert.equal(result.evidence?.matchedBadgeSrc, 'https://aibeat.dev/badges/listed-on-aibeat.svg')
})

test('wrong destination missing link hidden link and unwrapped badge are rejected', () => {
  assert.equal(inspectAibeatLink('<a href="https://example.com">Listed on AIBeat</a>', 'text').ok, false)
  assert.equal(inspectAibeatLink('<p>No badge here</p>', 'text').ok, false)
  assert.equal(inspectAibeatLink('<a style="display:none" href="https://aibeat.dev">Listed on AIBeat</a>', 'text').ok, false)
  assert.equal(inspectAibeatLink('<img src="https://aibeat.dev/badges/listed-on-aibeat.svg" alt="Listed on AIBeat" />', 'badge').ok, false)
  assert.equal(inspectAibeatLink('<a href="https://aibeat.dev">Listed on AIBeat</a>', 'badge').ok, false)
})

test('server verification accepts official subdomains and rejects unrelated domains', async () => {
  const fetchImpl = async () => html('<a href="https://aibeat.dev">Listed on AIBeat</a>')

  const accepted = await verifyAibeatLink({
    websiteUrl: 'https://example.ai',
    verificationPageUrl: 'https://press.example.ai/aibeat',
    verificationMethod: 'text',
    fetchImpl,
  })
  const rejected = await verifyAibeatLink({
    websiteUrl: 'https://example.ai',
    verificationPageUrl: 'https://other.ai/aibeat',
    verificationMethod: 'text',
    fetchImpl,
  })

  assert.equal(accepted.ok, true)
  assert.equal(rejected.ok, false)
})

test('server verification rejects private hosts non-html oversized responses redirects and timeouts', async () => {
  const privateHost = await verifyAibeatLink({
    websiteUrl: 'https://127.0.0.1',
    verificationPageUrl: 'https://127.0.0.1/page',
    verificationMethod: 'text',
    fetchImpl: async () => html(''),
  })
  const nonHtml = await verifyAibeatLink({
    websiteUrl: 'https://example.ai',
    verificationPageUrl: 'https://example.ai/page',
    verificationMethod: 'text',
    fetchImpl: async () => html('{}', 200, { 'content-type': 'application/json' }),
  })
  const oversized = await verifyAibeatLink({
    websiteUrl: 'https://example.ai',
    verificationPageUrl: 'https://example.ai/page',
    verificationMethod: 'text',
    maxBytes: 10,
    fetchImpl: async () => html('<a href="https://aibeat.dev">Listed on AIBeat</a>'),
  })
  const redirects = await verifyAibeatLink({
    websiteUrl: 'https://example.ai',
    verificationPageUrl: 'https://example.ai/page',
    verificationMethod: 'text',
    maxRedirects: 0,
    fetchImpl: async () => new Response('', { status: 302, headers: { location: 'https://example.ai/next' } }),
  })

  assert.equal(privateHost.ok, false)
  assert.equal(nonHtml.ok, false)
  assert.equal(oversized.ok, false)
  assert.equal(redirects.ok, false)
})

test('founder pricing contains the requested initial public lineup', () => {
  const lineup = FOUNDER_SERVICE_PLANS.map((plan) => [plan.name, plan.priceLabel])

  assert.deepEqual(lineup, [
    ['Free Listing', 'Free'],
    ['Simple Placement', '$4.99 one time'],
    ['Featured Placement', '$19.95 one time'],
    ['Spotlight Pro', '$49.99 one time'],
    ['Launch Campaign', 'Custom'],
    ['Newsletter Sponsorship', 'Custom'],
    ['Sponsored Article', '$199 one time'],
    ['Growth Campaign', 'From $349'],
    ['Media and Affiliate Partnership', 'Custom or exchange-based'],
  ])
})

test('founder workspace searches only public catalog data and validates listing URL hosts', async () => {
  const { findPublicFounderListings } = await import('../lib/founder-listing-workspace')
  const catalog = [
    { slug: 'notion', name: 'Notion', category: 'Productivity' },
    { slug: 'notion-extra', name: 'Notion Extra', category: 'Productivity' },
  ]
  assert.deepEqual(findPublicFounderListings(catalog, ' Notion '), [catalog[0]])
  assert.deepEqual(findPublicFounderListings(catalog, 'not'), catalog)
  assert.deepEqual(findPublicFounderListings(catalog, 'https://aibeat.dev/tools/Notion/?utm_source=test'), [catalog[0]])
  for (const term of ['https://example.com/tools/notion', 'https://aibeat.dev@evil.example/tools/notion', 'https://aibeat.dev/tools/notion/review', 'https://aibeat.dev:8443/tools/notion', 'https://aibeat.dev/tools/unknown', 'founder@example.com', '']) {
    assert.deepEqual(findPublicFounderListings(catalog, term), [], term)
  }
})

test('founder workspace email is prefilled for the exact listing and does not grant ownership', async () => {
  const { founderListingRequestHref } = await import('../lib/founder-listing-workspace')
  const listing = { slug: 'paper-kite', name: 'Paper & Kite\nBcc: someone', category: 'Productivity' }
  const claim = new URL(founderListingRequestHref(listing, 'claim')!)
  const correction = new URL(founderListingRequestHref(listing, 'correction')!)
  assert.equal(claim.pathname, 'info@aibeat.dev')
  assert.equal(claim.searchParams.get('subject'), 'Ownership review: Paper & Kite Bcc: someone')
  assert.equal(claim.searchParams.has('bcc'), false)
  assert.match(claim.searchParams.get('body')!, /https:\/\/www\.aibeat\.dev\/tools\/paper-kite/)
  assert.match(correction.searchParams.get('body')!, /What should change/)
  assert.equal(founderListingRequestHref({ ...listing, slug: '../admin' }, 'claim'), null)
})
