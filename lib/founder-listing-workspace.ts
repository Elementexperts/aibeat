export type FounderPublicListing = { slug: string; name: string; category: string }

const AIBEAT_HOSTS = new Set(['www.aibeat.dev', 'aibeat.dev'])
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function listingSearchSlug(query: string): string | null {
  if (!/^https?:\/\//i.test(query)) return null
  try {
    const url = new URL(query)
    if (!AIBEAT_HOSTS.has(url.hostname) || url.username || url.password || url.port) return null
    const slug = url.pathname.match(/^\/tools\/([^/]+)\/?$/)?.[1]
    return slug && SLUG.test(slug) ? slug : null
  } catch {
    return null
  }
}

export function findPublicFounderListings(
  listings: readonly FounderPublicListing[],
  input: string,
): FounderPublicListing[] {
  const query = input.slice(0, 240).trim().toLowerCase()
  if (!query) return []
  if (/^https?:\/\//.test(query)) {
    const slug = listingSearchSlug(query)
    return slug ? listings.filter(listing => listing.slug === slug).slice(0, 1) : []
  }

  const exact = listings.filter(listing => listing.slug === query || listing.name.toLowerCase() === query)
  if (exact.length > 0) return exact.slice(0, 8)
  return listings.filter(listing => listing.name.toLowerCase().includes(query) || listing.slug.includes(query)).slice(0, 8)
}

export function founderListingRequestHref(listing: FounderPublicListing, intent: 'claim' | 'correction') {
  if (!SLUG.test(listing.slug)) return null
  const action = intent === 'claim' ? 'Ownership review' : 'Listing correction'
  const name = listing.name.replace(/[\r\n]/g, ' ').slice(0, 120)
  const listingUrl = `https://www.aibeat.dev/tools/${listing.slug}`
  const prompt = intent === 'claim'
    ? 'My relationship to this product:\n\nOfficial website or public proof of affiliation:'
    : 'What should change (and why):\n\nPublic source or evidence:'
  const body = `Hello AIBeat,\n\nListing: ${listingUrl}\n\n${prompt}\n\nThank you.`
  return `mailto:info@aibeat.dev?subject=${encodeURIComponent(`${action}: ${name}`)}&body=${encodeURIComponent(body)}`
}
