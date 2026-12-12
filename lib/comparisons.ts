import { COMPARISONS as LEGACY_COMPARISONS, TOOLS, type Comparison, type ComparisonTool } from './data'
import { DOCUMENTED_COMPARISONS } from '@/data/documented-comparisons'

export type PublishedComparisonTool = Omit<ComparisonTool, 'score' | 'affiliateUrl'> & Partial<Pick<ComparisonTool, 'score' | 'affiliateUrl'>>
export type ComparisonSource = { label: string; url: string }
export type PublishedComparison = Omit<Comparison, 'toolA' | 'toolB'> & {
  toolA: PublishedComparisonTool
  toolB: PublishedComparisonTool
  sources?: ComparisonSource[]
}

export type DocumentedTool = Pick<PublishedComparisonTool, 'slug' | 'name' | 'tagline' | 'verdict' | 'pros' | 'cons' | 'websiteUrl' | 'pricing' | 'pricingType' | 'bestFor'>
export type DocumentedComparison = Pick<PublishedComparison, 'slug' | 'title' | 'deck' | 'publishedAt' | 'verdict' | 'related' | 'faq'> & {
  toolA: DocumentedTool
  toolB: DocumentedTool
  features: Array<[name: string, a: string, b: string]>
  plans: Array<[plan: string, a: string, b: string]>
  sources: ComparisonSource[]
}

const catalogBySlug = new Map(TOOLS.map(tool => [tool.slug, tool]))
function presentTool(tool: DocumentedTool): PublishedComparisonTool {
  const logo = catalogBySlug.get(tool.slug)
  return { ...tool, logo: logo?.logo || '#274568', logoInitials: logo?.logoInitials || tool.name.slice(0, 2).toUpperCase(), logoUrl: logo?.logoUrl }
}

export const COMPARISONS: PublishedComparison[] = [
  ...DOCUMENTED_COMPARISONS.map(({ features, plans, toolA, toolB, ...entry }) => ({
    ...entry,
    toolA: presentTool(toolA),
    toolB: presentTool(toolB),
    features: features.map(([name, a, b]) => ({ name, a, b })),
    pricingTable: plans.map(([plan, priceA, priceB]) => ({ plan, priceA, priceB })),
  })),
  ...LEGACY_COMPARISONS,
]

export function getComparisonBySlug(slug: string) {
  return COMPARISONS.find(comparison => comparison.slug === slug)
}

export function hasComparisonToolListing(slug: string) {
  return catalogBySlug.has(slug)
}
