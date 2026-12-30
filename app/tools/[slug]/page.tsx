import { VerifiedBacklink } from '@/components/badges/VerifiedBacklink'
import { ClemtaWordmark } from '@/components/partners/ClemtaWordmark'
import { breadcrumbs, canonicalUrl, jsonLd } from '@/lib/site-seo'
import { toolSchema, articleMentionsTool, toolMetadata } from '@/lib/tool-seo'
import { getArticles } from '@/lib/articles'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getToolRatingLabel, getToolBySlug, TOOLS, CATEGORY_COLORS } from '@/lib/data'
import type { Metadata } from 'next'
import { ToolLogo } from '@/components/ui/ToolLogo'
import { ToolShareLinks } from '@/components/ui/ToolShareLinks'
import { ToolAffiliateOffer } from '@/components/ui/ToolAffiliateOffer'
import { PUBLIC_ANALYTICS_EVENTS } from '@/lib/analytics'
import { isTranscriptionPick, TRANSCRIPTION_ALTERNATIVES, TRANSCRIPTION_GUIDE_PATH, TRANSCRIPTION_PICKS, TRANSCRIPTION_PRICING_CHECKED } from '@/lib/transcription-guide'
import { PaidListingDisclosure } from '@/components/ui/PaidListingDisclosure'
import placementRegistry from '@/data/paid-placements.json'
import { validatePaidPlacements } from '@/lib/paid-placements'

export async function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }))
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const tool = getToolBySlug(params.slug)
  if (!tool) return {}
  return toolMetadata(tool)
}

export default function ToolPage({ params }: { params: { slug: string } }) {
  const tool = getToolBySlug(params.slug)
  if (!tool) notFound()
  const isWebsite = tool.listingType === 'website'
  const guideSlug = isTranscriptionPick(tool.slug) ? tool.slug : null
  const guidePick = guideSlug ? TRANSCRIPTION_PICKS[guideSlug] : null
  const pricing = guidePick?.plan ?? tool.pricing
  const alternatives = guideSlug ? TRANSCRIPTION_ALTERNATIVES[guideSlug] : tool.alternatives
  const relatedNews = getArticles().filter(article => articleMentionsTool(article, tool)).slice(0, 3)
  const hasAffiliateLink = tool.affiliateUrl !== tool.websiteUrl
  const paidPlacement = validatePaidPlacements(placementRegistry).find(p => p.toolSlug === tool.slug)

  return (
    <div className="editorial-page max-w-5xl mx-auto px-6 py-8">

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([toolSchema(tool), breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Directory', path: '/directory' }, { name: tool.name, path: `/tools/${tool.slug}` }])]) }} />
      {/* BREADCRUMB */}
      <div className="font-mono text-[11px] text-ink-4 mb-6 flex items-center gap-2">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span>/</span>
        <Link href="/directory" className="hover:text-ink">Directory</Link>
        <span>/</span>
        <span className="text-ink">{tool.name}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-8">

        {/* MAIN CONTENT */}
        <div>
          {/* Header */}
          {tool.slug === 'clemta' && <ClemtaWordmark />}
          <PaidListingDisclosure slug={tool.slug} />
          <div className="flex items-start gap-4 mb-6">
            <ToolLogo tool={tool} className="w-16 h-16 rounded-xl text-xl" imageClassName="p-2.5" />
            <div>
              <h1 className="font-serif text-3xl font-bold text-ink leading-tight [overflow-wrap:anywhere]">{tool.name}</h1>
              <p className="text-ink-3 text-sm mt-1">{tool.tagline}</p>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <VerifiedBacklink slug={tool.slug} />
                {isWebsite && <span className="text-ink-2 text-sm font-semibold">Website</span>}
                {(!isWebsite || tool.rating !== null) && <>
                  <span className="text-cyan-700 text-sm font-semibold">{getToolRatingLabel(tool)}</span>
                  <Link href="/ai-score" data-analytics-event={PUBLIC_ANALYTICS_EVENTS.aiScoreLearnMore} className="text-xs text-ink-3 hover:text-beat-red">How it works</Link>
                </>}
                <span className={`font-mono text-[10px] px-2 py-0.5 ${
                  tool.pricingType === 'free' ? 'bg-beat-green-light text-beat-green' :
                  tool.pricingType === 'freemium' ? 'bg-yellow-50 text-yellow-700' :
                  'bg-paper-3 text-ink-2'
                }`}>{pricing}</span>
              </div>
            </div>
          </div>

          {tool.affiliateOffer && (
            <div className="mb-6">
              <ToolAffiliateOffer tool={tool} />
            </div>
          )}

          <p className="text-sm mb-4"><Link href={`/directory?category=${encodeURIComponent(tool.category)}`} className="underline">Explore {tool.category}{isWebsite ? '' : ' tools'}</Link></p>
          {guidePick && (
            <div className="mb-5 space-y-2 border border-border p-4 text-sm text-ink-2">
              <p><strong>Editorial overview:</strong> Based on published product information, not hands-on testing.</p>
              <p><a href={guidePick.source} className="underline">Provider pricing</a> checked <time dateTime={TRANSCRIPTION_PRICING_CHECKED}>December 3, 2026</time>.</p>
              <p><Link href={TRANSCRIPTION_GUIDE_PATH} className="font-semibold text-beat-red underline">Compare transcription and subtitle tools</Link></p>
            </div>
          )}
          {relatedNews.length > 0 && <section className="mb-6"><h2 className="font-serif text-xl mb-2">Related news</h2><ul>{relatedNews.map(article => <li key={article.slug}><Link className="text-sm underline" href={`/news/${article.slug}`}>{article.title}</Link></li>)}</ul></section>}
          {/* Quick Verdict */}
          <div className="bg-paper-2 border border-border p-4 mb-6">
            <div className="font-mono text-[10px] text-ink-4 uppercase tracking-widest mb-2">{isWebsite ? 'Website overview' : tool.rating === null || tool.editorialScoreOnly || guidePick ? 'Product overview' : 'Quick verdict'}</div>
            <p className="text-sm text-ink-2 leading-relaxed">{tool.description}</p>
          </div>

          {/* Pros & Cons */}
          {tool.pros.length > 0 && tool.cons.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div className="border border-beat-green p-4">
                <div className="font-mono text-[10px] text-beat-green uppercase tracking-widest mb-3">{isWebsite ? 'What you’ll find' : 'Pros'}</div>
                <ul className="space-y-1.5">
                  {tool.pros.map((pro) => (
                    <li key={pro} className="text-xs text-ink-2 flex gap-2">
                      <span className="text-beat-green shrink-0">✓</span>{pro}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border border-beat-red p-4">
                <div className="font-mono text-[10px] text-beat-red uppercase tracking-widest mb-3">{isWebsite ? 'What to know' : 'Cons'}</div>
                <ul className="space-y-1.5">
                  {tool.cons.map((con) => (
                    <li key={con} className="text-xs text-ink-2 flex gap-2">
                      <span className="text-beat-red shrink-0">✗</span>{con}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tool.demoUrl && (
            <div className="border-t border-border p-5">
              <a href={tool.demoUrl} target="_blank" rel="noopener noreferrer" className="text-beat-red font-semibold hover:underline">
                Watch product demo →
              </a>
              {tool.demoDescription && <p className="mt-2 text-sm text-ink-3">{tool.demoDescription}</p>}
            </div>
          )}

          {/* CTA */}
          <div className="bg-ink p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-white text-sm font-semibold mb-0.5">{isWebsite ? 'Read' : 'Try'} {tool.name}</div>
              <div className="text-slate-300 text-xs">
                {pricing} · {hasAffiliateLink ? 'Affiliate link — we earn a commission' : 'Official website'}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {tool.chromeWebStoreUrl && (
                <a
                  href={tool.chromeWebStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-white/30 text-white px-5 py-2 text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Install for Chrome →
                </a>
              )}
              {tool.appStoreUrl && (
                <a
                  href={tool.appStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-white/30 text-white px-5 py-2 text-sm font-semibold hover:bg-white/10 transition-colors"
                >
                  Download on the App Store →
                </a>
              )}
              <a
                href={tool.affiliateUrl}
                data-analytics-event="tool_outbound_click"
                data-analytics-category="directory"
                data-analytics-destination={tool.websiteUrl}
                data-tool-slug={tool.slug}
                data-placement-id={paidPlacement?.id}
                target="_blank"
                rel={`noopener noreferrer${hasAffiliateLink || paidPlacement ? ' sponsored' : ''}`}
                className="bg-beat-red text-white px-5 py-2 text-sm font-semibold hover:bg-red-700 transition-colors whitespace-nowrap"
              >
                {hasAffiliateLink ? 'Get' : 'Visit'} {tool.name} →
              </a>
            </div>
          </div>
        </div>

        {/* SIDEBAR */}
        <div className="space-y-4">
          <ToolShareLinks name={tool.name} path={`/tools/${tool.slug}`} tagline={tool.tagline} />

          {/* Alternatives */}
          {(!isWebsite || alternatives.length > 0) && <div className="border border-border p-4">
            <div className="section-label">Alternatives to {tool.name}</div>
            {alternatives.map((alt) => {
              const altTool = TOOLS.find(t => t.slug === alt)
              if (!altTool) return null
              return (
                <Link key={alt} href={`/tools/${alt}`}>
                  <div className="flex items-center gap-2.5 py-2 border-b border-border last:border-0 card-hover">
                    <ToolLogo tool={altTool} className="w-7 h-7 rounded text-xs" imageClassName="p-1" />
                    <div>
                      <div className="text-xs font-medium">{altTool.name}</div>
                      <div className="text-[10px] text-ink-4">{guidePick && isTranscriptionPick(alt) ? TRANSCRIPTION_PICKS[alt].fit : altTool.pricing}</div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>}

          {/* Compare link */}
          {!isWebsite && <div className="bg-beat-blue-light border border-beat-blue p-4">
            <div className="text-xs font-semibold text-beat-blue mb-1">Compare head to head</div>
            <p className="text-[11px] text-ink-3 mb-3">See how {tool.name} stacks up against alternatives.</p>
            <Link href="/compare" className="text-xs text-beat-blue font-semibold hover:underline">
              Browse comparisons →
            </Link>
          </div>}
        </div>
      </div>
    </div>
  )
}
