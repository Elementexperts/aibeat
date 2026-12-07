// Public, one-time AIBeat Stripe Payment Links. Never put contact details in these URLs.
const featured = 'https://buy.stripe.com/7sYbJ07Vu6Gt9iwe0K0x201'
const pro = 'https://buy.stripe.com/9B6eVc6Rq7Kx0M09Ku0x202'
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

export function spotlightOfferLinks(submissionId: string, directCheckout: boolean) {
  if (!directCheckout || !uuid.test(submissionId)) return null
  const url = (base: string) => {
    const link = new URL(base)
    link.searchParams.set('client_reference_id', submissionId)
    return link.toString()
  }
  return { featured: url(featured), pro: url(pro) }
}
