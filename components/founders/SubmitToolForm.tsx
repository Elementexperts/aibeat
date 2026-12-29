'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2, Copy, Loader2, ShieldCheck } from 'lucide-react'
import { AIBEAT_CANONICAL_URL, formatPlanPrice, getSubmissionPlan, getSubmissionPlans } from '@/data/founder-services'
import type { VerificationMethod, VerificationResult } from '@/lib/aibeat-link-verification'
import { FOUNDER_ANALYTICS_EVENTS } from '@/lib/analytics'
import { getSpotlightCheckoutUrl } from '@/lib/spotlight-checkout-client'
import { applyWebsiteDraft, buildSubmissionDescription, SUBMISSION_CATEGORIES, type WebsiteDraftResult } from '@/lib/submission-website-draft'

const CATEGORIES = [...SUBMISSION_CATEGORIES]
const PRICING_MODELS = ['Free', 'Freemium', 'Paid', 'Free trial', 'Open source', 'Custom pricing']
const PRODUCT_STATUSES = ['Pre-launch', 'Recently launched', 'Live product', 'Major update', 'Private beta']
const CHANNELS = ['Email', 'LinkedIn', 'X/Twitter', 'Product Hunt', 'Other']

const EMPTY_FORM = {
  website: '',
  name: '',
  url: '',
  shortDescription: '',
  description: '',
  category: '',
  secondaryCategories: '',
  pricingModel: '',
  productStatus: '',
  launchDate: '',
  logoUrl: '',
  screenshots: '',
  demoVideo: '',
  featureList: '',
  useCases: '',
  integrations: '',
  founderName: '',
  socialLinks: '',
  githubUrl: '',
  contactName: '',
  email: '',
  company: '',
  role: '',
  country: '',
  preferredChannel: '',
  launchInterest: '',
  newsletterInterest: '',
  articleInterest: '',
  affiliateInterest: '',
  preferredTiming: '',
  notes: '',
  verificationPageUrl: '',
  verificationMethod: 'badge' as VerificationMethod,
}

type SavedSubmission = {
  paid: boolean
  planId: string
  form: typeof EMPTY_FORM
  submissionId: string
}

type CheckoutState =
  | { status: 'opening' }
  | { status: 'ready'; url: string }
  | { status: 'error'; message: string }

const STEPS = ['Product', 'Contact', 'Review']

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

function badgeSnippet() {
  return `<a href="${AIBEAT_CANONICAL_URL}" target="_blank" rel="nofollow noopener noreferrer" aria-label="Discover AIBeat"><img src="${AIBEAT_CANONICAL_URL}/badges/discover-aibeat.svg" alt="Discover AIBeat" width="180" height="48" loading="lazy" /></a>`
}

function textSnippet() {
  return `<a href="${AIBEAT_CANONICAL_URL}" target="_blank" rel="nofollow noopener noreferrer">Discover AIBeat</a>`
}

export function SubmitToolForm({ previewOnly = false, autofillEnabled = false }: { previewOnly?: boolean; autofillEnabled?: boolean }) {
  const searchParams = useSearchParams()
  const selectedPlan = getSubmissionPlan(searchParams.get('plan'))
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitted, setSubmitted] = useState<SavedSubmission | null>(null)
  const [checkout, setCheckout] = useState<CheckoutState>({ status: 'opening' })
  const saveInFlight = useRef(false)
  const checkoutInFlight = useRef(false)
  const [loading, setLoading] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [verification, setVerification] = useState<VerificationResult>({ ok: false, status: 'pending' })
  const verificationRun = useRef(0)
  const [started, setStarted] = useState(false)
  const [filling, setFilling] = useState(false)
  const [fillMessage, setFillMessage] = useState('')
  const [existingListing, setExistingListing] = useState<WebsiteDraftResult['existing']>()
  const websiteRef = useRef('')

  const freeRequiresVerification = selectedPlan.verificationRequired === true

  useEffect(() => {
    setVerification({ ok: false, status: freeRequiresVerification ? 'pending' : 'not_required' })
    verificationRun.current++
    setError(null)
  }, [selectedPlan.id, freeRequiresVerification])

  function selectPlan(value: string) {
    const url = new URL(window.location.href)
    url.searchParams.set('plan', getSubmissionPlan(value).id)
    window.history.replaceState(null, '', url)
  }

  function set(field: keyof typeof EMPTY_FORM, value: string) {
    if (field === 'url') {
      websiteRef.current = value
      setFillMessage('')
      setExistingListing(undefined)
    }
    if (!started && !previewOnly) {
      window.gtag?.('event', FOUNDER_ANALYTICS_EVENTS.founderFormStart, { event_category: 'founder_services', plan_id: selectedPlan.id })
      setStarted(true)
    }
    setForm((prev) => ({ ...prev, [field]: value }))
    if (field === 'verificationPageUrl' || field === 'verificationMethod' || field === 'url') {
      setVerification({ ok: false, status: selectedPlan.verificationRequired ? 'pending' : 'not_required' })
      verificationRun.current++
    }
  }

  async function fillFromWebsite() {
    if (!autofillEnabled || !form.url.trim() || filling) return
    const url = form.url
    websiteRef.current = url
    setFilling(true)
    setFillMessage('')
    setExistingListing(undefined)
    try {
      const res = await fetch('/api/submissions/website-autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(10000),
      })
      const result = await res.json() as WebsiteDraftResult & { error?: string }
      if (websiteRef.current !== url) return
      if (!res.ok) {
        setFillMessage(result.error || 'Could not autofill. You can enter the details manually.')
        return
      }
      if (result.existing) {
        setExistingListing(result.existing)
        setFillMessage('This website is already listed on AIBeat.')
        return
      }
      verificationRun.current++
      setVerification({ ok: false, status: 'pending' })
      setForm(prev => prev.url === url ? applyWebsiteDraft({ ...prev, url: result.websiteUrl }, result.draft) : prev)
      websiteRef.current = result.websiteUrl
      setFillMessage('Check the suggested details. Fields you already filled were kept, and nothing has been submitted.')
    } catch {
      if (websiteRef.current === url) setFillMessage('Could not autofill. You can enter the details manually.')
    } finally { setFilling(false) }
  }

  async function copy(value: string) {
    await navigator.clipboard.writeText(value)
  }

  async function verifyPlacement() {
    const run = ++verificationRun.current
    setVerifying(true)
    setVerification({ ok: false, status: 'pending' })
    setError(null)
    try {
      const res = await fetch('/api/submissions/verify-aibeat-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          websiteUrl: form.url,
          verificationPageUrl: form.verificationPageUrl,
          verificationMethod: form.verificationMethod,
        }),
      })
      const result = await res.json() as VerificationResult
      if (run !== verificationRun.current) return
      setVerification(result)

      if (!result.ok) setError(result.reason || 'Verification failed. Please check the badge or text link and try again.')
    } catch {
      if (run !== verificationRun.current) return
      setError('Verification timed out or could not be completed. Please try again.')
      setVerification({ ok: false, status: 'failed', reason: 'Verification timed out or could not be completed.' })
    } finally {
      setVerifying(false)
    }
  }

  function currentStepValid() {
    if (step === 0) return form.name && (freeRequiresVerification ? /^https:\/\//i : /^https?:\/\//i).test(form.url) && form.shortDescription && form.category && form.pricingModel && form.productStatus
    if (step === 1) return form.contactName && form.email && form.company
    return !freeRequiresVerification || (verification.ok && !verifying && !filling)
  }

  async function openCheckout(saved: SavedSubmission) {
    if (!saved.paid || checkoutInFlight.current) return
    if (!saved.submissionId) {
      setCheckout({ status: 'error', message: 'No payment was made. Contact AIBeat if you need help opening checkout.' })
      return
    }

    checkoutInFlight.current = true
    setCheckout({ status: 'opening' })
    try {
      const url = await getSpotlightCheckoutUrl({
        planId: saved.planId,
        submissionId: saved.submissionId,
        email: saved.form.email,
        productName: saved.form.name,
        website: saved.form.url,
        company: saved.form.company,
      })
      setCheckout({ status: 'ready', url })
      window.location.assign(url)
    } catch (err) {
      setCheckout({ status: 'error', message: err instanceof Error ? err.message : 'Could not open Stripe Checkout.' })
    } finally {
      checkoutInFlight.current = false
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    void saveSubmission(selectedPlan)
  }

  async function saveSubmission(plan: typeof selectedPlan) {
    if (previewOnly || step !== STEPS.length - 1 || saveInFlight.current || filling) return
    if (plan.verificationRequired && !currentStepValid()) return
    saveInFlight.current = true
    setError(null)
    setLoading(true)

    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, selectedPlan: plan.id, type: plan.id, verificationPageUrl: plan.verificationRequired ? form.verificationPageUrl : '', description: buildSubmissionDescription(form.shortDescription, form.description) }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (plan.verificationRequired && res.status === 422) setVerification({ ok: false, status: 'failed' })
        setError(data?.error || 'Could not submit right now. Please try again.')
        return
      }
      const saved = {
        paid: plan.billingType === 'one_time',
        planId: plan.id,
        form,
        submissionId: typeof data?.submissionId === 'string' ? data.submissionId : '',
      }
      try {
        window.gtag?.('event', FOUNDER_ANALYTICS_EVENTS.founderFormComplete, { event_category: 'founder_services', plan_id: saved.planId })
      } catch {
        // Analytics must not interrupt a saved submission or payment handoff.
      }
      setSubmitted(saved)
      if (saved.paid) await openCheckout(saved)
    } catch {
      setError('Could not submit right now. Please try again.')
    } finally {
      saveInFlight.current = false
      setLoading(false)
    }
  }

  if (submitted?.paid) {
    return (
      <div className="premium-card p-8 text-center">
        {checkout.status === 'opening' ? (
          <div role="status">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-cyan-100" aria-hidden="true" />
            <h2 className="mt-5 text-3xl font-black text-white">Opening Stripe Checkout…</h2>
            <p className="mt-3 text-sm text-slate-300">Your submission is saved.</p>
          </div>
        ) : checkout.status === 'error' ? (
          <>
            <h2 className="text-2xl font-black text-white">Your submission is saved</h2>
            <p role="alert" className="mt-3 text-sm text-slate-300">{checkout.message}</p>
            {submitted.submissionId && (
              <button type="button" onClick={() => void openCheckout(submitted)} className="gradient-button mt-6 rounded-full px-5 py-3 text-sm font-semibold">
                Retry Stripe Checkout
              </button>
            )}
          </>
        ) : (
          <p role="status" className="text-sm text-slate-300">
            Redirecting to Stripe. If it doesn’t open, <a href={checkout.url} className="text-cyan-100 underline">continue to checkout</a>.
          </p>
        )}
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="premium-card p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-green-300" />
        <h2 className="mt-5 text-3xl font-black text-white">Thanks - your request is in review.</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-400">
          AIBeat reviews every request before listing, featuring, publishing, or confirming payment steps.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/for-founders" className="inline-flex justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-black">Compare plans</Link>
          <button type="button" onClick={() => { setSubmitted(null); setForm(EMPTY_FORM); setStep(0); setError(null); verificationRun.current++ }} className="inline-flex justify-center rounded-full border border-white/10 px-5 py-3 text-sm font-semibold text-white">Submit another</button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="premium-card p-5 md:p-6">
      {previewOnly && <p className="mb-5 rounded-xl border border-amber-200/30 bg-amber-200/10 p-3 text-sm text-amber-100">Test preview. Nothing will be submitted or charged.</p>}
      <div className="mb-6 rounded-2xl border border-cyan-300/30 bg-cyan-300/10 p-4">
        <FormSelect
          label="Selected package"
          value={selectedPlan.id}
          onChange={selectPlan}
          options={getSubmissionPlans().map((plan) => ({ label: `${plan.name} - ${formatPlanPrice(plan)}`, value: plan.id }))}
          showPlaceholder={false}
          disabled={loading}
        />
        <p className="mt-2 text-xs leading-5 text-slate-300">You can switch packages without losing your details. Paid packages are charged only if you complete Stripe Checkout after submitting.</p>
        {selectedPlan.id === 'simple' && <p className="mt-2 text-sm text-cyan-100">No AIBeat badge or backlink required. Editorial review still applies, and payment does not grant Verified status.</p>}
      </div>

      <div className="mb-6 grid gap-2 sm:grid-cols-3">
        {STEPS.map((label, index) => (
          <button key={label} type="button" onClick={() => setStep(index)} className={`rounded-full border px-3 py-2 text-xs ${step === index ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-500'}`}>
            {index + 1}. {label}
          </button>
        ))}
      </div>

      <input type="text" value={form.website} onChange={(e) => set('website', e.target.value)} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      {step === 0 && (
        <div className="grid gap-5">
          <div>
            <FormInput label={freeRequiresVerification ? "Website URL (HTTPS) *" : "Website URL *"} type={autofillEnabled ? 'text' : 'url'} inputMode="url" value={form.url} onChange={(value) => set('url', value)} placeholder="https://yourtool.com" required />
            {autofillEnabled && (
              <div className="mt-3">
                <button type="button" onClick={fillFromWebsite} disabled={!form.url.trim() || filling} className="min-h-11 rounded-full border border-cyan-300/35 px-4 text-sm font-semibold text-cyan-100 hover:bg-cyan-300/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200 disabled:opacity-50">
                  {filling ? 'Reading website…' : 'Fill from website'}
                </button>
                <p className="mt-2 text-xs leading-5 text-slate-400">Use details from the public page, or complete the fields yourself.</p>
                {fillMessage && <p role="status" className="mt-2 text-sm text-cyan-100">{fillMessage}</p>}
                {existingListing && <div className="mt-2 flex flex-wrap gap-4 text-sm text-cyan-100">
                  <a href={'https://www.aibeat.dev/tools/' + encodeURIComponent(existingListing.slug)} target="_blank" rel="noreferrer" className="underline">View {existingListing.name}</a>
                  <a href="https://www.aibeat.dev/claim" target="_blank" rel="noreferrer" className="underline">How to claim this listing</a>
                </div>}
              </div>
            )}
          </div>
          <FormInput label="Tool name *" value={form.name} onChange={(value) => set('name', value)} placeholder="e.g. Toolsvio" required />
          <FormInput label="One-line description *" value={form.shortDescription} onChange={(value) => set('shortDescription', value)} placeholder="What does the product help people do?" required />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormSelect label="Primary category *" value={form.category} onChange={(value) => set('category', value)} options={CATEGORIES} required />
            <FormSelect label="Pricing model *" value={form.pricingModel} onChange={(value) => set('pricingModel', value)} options={PRICING_MODELS} required />
            <FormSelect label="Product status *" value={form.productStatus} onChange={(value) => set('productStatus', value)} options={PRODUCT_STATUSES} required />
            <FormInput label="Launch date" type="date" value={form.launchDate} onChange={(value) => set('launchDate', value)} />
          </div>
          <FormTextarea label="More details (optional)" value={form.description} onChange={(value) => set('description', value)} placeholder="Who is it for? What workflow does it improve? What makes it different?" />
          <FormInput label="Logo URL (optional for manual review)" type="url" value={form.logoUrl} onChange={(value) => set('logoUrl', value)} placeholder="https://..." />
          {freeRequiresVerification && <p className="text-sm text-slate-300">For hourly automated review, provide a direct HTTPS link to a PNG, JPG or WebP logo (up to 2 MB) and verify a visual badge in the Review step.</p>}
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-5">
          <FormInput label="Contact name *" value={form.contactName} onChange={(value) => set('contactName', value)} required />
          <FormInput label="Business email *" type="email" value={form.email} onChange={(value) => set('email', value)} placeholder="Use a domain email when possible" required />
          <FormInput label="Company *" value={form.company} onChange={(value) => set('company', value)} required />
          <FormSelect label="Preferred contact" value={form.preferredChannel} onChange={(value) => set('preferredChannel', value)} options={CHANNELS} />
          <FormTextarea label="Anything else? (optional)" value={form.notes} onChange={(value) => set('notes', value)} placeholder="Mention launch goals, newsletter interest, special use cases, or anything AIBeat should know." />
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-5">
          <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
            <div className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200">Selected plan</div>
            <h2 className="mt-3 text-2xl font-black text-white">{selectedPlan.name}</h2>
            <p className="mt-2 text-sm text-slate-400">{formatPlanPrice(selectedPlan)} - {selectedPlan.shortDescription}</p>
            <ul className="mt-4 grid gap-2">
              {selectedPlan.features.slice(0, 4).map((feature) => <li key={feature} className="text-sm text-slate-300">- {feature}</li>)}
            </ul>
            <p className="mt-4 text-xs leading-6 text-slate-500">{selectedPlan.disclosure}</p>
            {selectedPlan.billingType === 'one_time' && (
              <p className="mt-3 text-sm text-cyan-100">Have a promo code? Enter it in Stripe before you pay.</p>
            )}
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
            <div className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200">Submission summary</div>
            <dl className="mt-4 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
              <div><dt className="text-slate-500">Tool</dt><dd>{form.name}</dd></div>
              <div><dt className="text-slate-500">Website</dt><dd className="break-all">{form.url}</dd></div>
              <div><dt className="text-slate-500">Category</dt><dd>{form.category}</dd></div>
              <div><dt className="text-slate-500">Contact</dt><dd>{form.email}</dd></div>
            </dl>
          </div>

          {freeRequiresVerification && (
            <div className="rounded-3xl border border-cyan-300/20 bg-cyan-300/10 p-5">
              <div className="mb-5 flex flex-col items-start gap-3 border-b border-cyan-200/20 pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-semibold text-white">Prefer to skip the backlink?</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-300">Simple Placement includes a standard listing without a verification badge. We’ll save your details and open Stripe for a one-time payment.</p>
                </div>
                <button
                  type="button"
                  disabled={previewOnly || loading || verifying || filling}
                  onClick={() => void saveSubmission(getSubmissionPlan('simple'))}
                  className="shrink-0 rounded-2xl border border-cyan-300/50 bg-cyan-300/10 px-4 py-3 text-sm font-semibold text-cyan-100 hover:bg-cyan-300/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200 disabled:opacity-50"
                >
                  Skip badge &amp; pay ${getSubmissionPlan('simple').priceAmount}
                </button>
              </div>
              <ShieldCheck className="h-5 w-5 text-cyan-100" />
              <h3 className="mt-4 text-xl font-black text-white">Verify your backlink for a free listing</h3>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                Add one of these links to a public HTTPS page on your product website. Choose the matching method, paste the page URL and verify it before submitting. We check the page HTML again when you submit.
              </p>

              <p className="mt-4 text-sm text-cyan-100"><Link href="/badges" className="underline">Choose a Premium, Light or Compact badge for a published listing →</Link></p>
              <p className="mt-2 text-xs leading-6 text-slate-300">Already using an older badge? It remains supported. Nofollow links are accepted; a followed backlink is not required.</p>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <SnippetBox title="Visual badge" value={badgeSnippet()} onCopy={() => copy(badgeSnippet())} />
                <SnippetBox title="Text link" value={textSnippet()} onCopy={() => copy(textSnippet())} />
              </div>

              <div className="mt-5 grid gap-5">
                <FormSelect label="Verification method" value={form.verificationMethod} onChange={(value) => set('verificationMethod', value as VerificationMethod)} options={[{ label: 'Visual badge', value: 'badge' }, { label: 'Text link', value: 'text' }]} />
                <FormInput label="Verification page URL" type="url" value={form.verificationPageUrl} onChange={(value) => set('verificationPageUrl', value)} placeholder="https://yourtool.com/about" />
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button type="button" onClick={verifyPlacement} disabled={previewOnly || verifying || !form.url || !form.verificationPageUrl} className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-black disabled:opacity-50">
                  {verifying ? 'Checking...' : verification.status === 'failed' ? 'Check Again' : 'Verify Placement'}
                </button>
                <span role="status" className={`text-sm ${verification.ok ? 'text-green-200' : 'text-slate-400'}`}>
                  Status: {verification.ok ? 'Verified' : verification.status}. A verified link is required for free submissions.
                </span>
              </div>


            </div>
          )}
        </div>
      )}
      {error && <div role="alert" className="mt-5 rounded-2xl border border-red-300/30 bg-red-300/10 px-4 py-3 text-sm text-red-100">{error}</div>}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {step > 0 && <button type="button" onClick={() => setStep((value) => value - 1)} className="rounded-full border border-white/10 px-5 py-3 text-sm font-semibold text-white">Back</button>}
        {step < STEPS.length - 1 ? (
          <button key="continue" type="button" disabled={!currentStepValid()} onClick={(event) => { event.preventDefault(); setStep((value) => value + 1) }} className="gradient-button rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-50">Continue</button>
        ) : (
          <button key="submit-request" type="submit" disabled={previewOnly || loading || !currentStepValid()} className="gradient-button rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-50">{previewOnly ? 'Preview only: no submission' : loading ? 'Submitting...' : selectedPlan.billingType === 'free' ? 'Submit Free Listing Request' : 'Submit & continue to Stripe'}</button>
        )}
      </div>
    </form>
  )
}

function FormInput({ label, value, onChange, placeholder, type = 'text', required = false, inputMode }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string; required?: boolean; inputMode?: 'url' }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</span>
      <input required={required} type={type} inputMode={inputMode} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" />
    </label>
  )
}

function FormTextarea({ label, value, onChange, placeholder, required = false }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</span>
      <textarea required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={4} className="mt-2 w-full resize-none rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm leading-7 text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" />
    </label>
  )
}

function FormSelect({ label, value, onChange, options, required = false, disabled = false, showPlaceholder = true }: { label: string; value: string; onChange: (value: string) => void; options: Array<string | { label: string; value: string }>; required?: boolean; disabled?: boolean; showPlaceholder?: boolean }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</span>
      <select required={required} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 w-full rounded-2xl border border-white/10 bg-[#0d0f14] px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/50 disabled:cursor-not-allowed disabled:opacity-70">
        {showPlaceholder && <option value="">Select an option</option>}
        {options.map((option) => {
          const value = typeof option === 'string' ? option : option.value
          const label = typeof option === 'string' ? option : option.label
          return <option key={value} value={value}>{label}</option>
        })}
      </select>
    </label>
  )
}

function SnippetBox({ title, value, onCopy }: { title: string; value: string; onCopy: () => void }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-white">{title}</div>
        <button type="button" onClick={onCopy} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300">
          <Copy className="h-3 w-3" />
          Copy
        </button>
      </div>
      <code className="mt-3 block max-h-28 overflow-auto rounded-xl bg-black/40 p-3 text-[11px] leading-5 text-slate-400">{value}</code>
    </div>
  )
}
