import { canonicalUrl } from './site-seo'

export function catalogSitemapEntries(tools: readonly { slug: string }[]): { url: string }[] {
  return tools.map(({ slug }) => ({ url: canonicalUrl(`/tools/${slug}`) }))
}
