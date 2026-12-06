type CheckoutDetails = {
  planId: string
  submissionId: string
  email: string
  productName: string
  website: string
  company: string
}

function checkoutTier(planId: string) {
  switch (planId) {
    case 'simple': return 'simple'
    case 'featured': return 'featured'
    case 'spotlight_pro': return 'spotlightPro'
    default: return null
  }
}

export async function getSpotlightCheckoutUrl(details: CheckoutDetails, fetchImpl: typeof fetch = fetch) {
  const { planId, submissionId, ...product } = details
  const tier = checkoutTier(planId)
  if (!tier || !submissionId.trim()) throw new Error('A saved paid submission is required to start checkout.')

  const response = await fetchImpl('/api/stripe/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tier, submissionId, ...product }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || typeof result?.url !== 'string') {
    throw new Error(typeof result?.error === 'string' ? result.error : 'Could not open Stripe Checkout.')
  }
  const url = new URL(result.url)
  if (url.protocol !== 'https:') throw new Error('Stripe Checkout returned an invalid address.')
  return url.href
}
