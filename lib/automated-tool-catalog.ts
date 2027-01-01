import type { Tool } from './data'

// Shared by the website and the worker; deliberately contains no server imports.
export function productIdentity(value: string): string {
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) throw new Error('Invalid product URL')
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  const path = url.pathname.replace(/\/+$/, '')
  // These reviewed localized pages represent one product, not separate listings.
  if (host === 'mangatranslate.com' && /^(?:\/(?:ru|ar|ko))?(?:\/ai-manga-translator)?$/.test(path)) return host
  if (host === 'toolsvio.online' && /^(?:\/tools)?$/.test(path)) return host
  return host + path
}

// Owner-requested removal, 2027-01-01. Block this product only, not the storefront.
export function retiredListing(slug: string, url: string): boolean {
  if (slug.toLowerCase() === 'shorts-creator-kit') return true
  try {
    const parsed = new URL(url)
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    const path = decodeURIComponent(parsed.pathname).replace(/\/+$/, '').toLowerCase()
    return host === 'keizokoo.gumroad.com' && path === '/l/shorts-creator-kit'
  } catch { return false }
}

export function mergeToolCatalog(manual: Tool[], automated: Tool[]): Tool[] {
  manual = manual.filter(t => !retiredListing(t.slug, t.websiteUrl))
  const slugs = new Set(manual.map(t => t.slug))
  const urls = new Set(manual.map(t => productIdentity(t.websiteUrl)))
  return [...manual, ...automated.filter(t => {
    if (retiredListing(t.slug, t.websiteUrl)) return false
    const key = productIdentity(t.websiteUrl)
    if (slugs.has(t.slug) || urls.has(key)) return false
    slugs.add(t.slug); urls.add(key)
    return true
  })]
}
