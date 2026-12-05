import Link from 'next/link'
import { DirectoryDiscoveryAnalytics } from '@/components/analytics/DirectoryDiscoveryAnalytics'
import { getToolRatingLabel, TOOLS, TRENDING } from '@/lib/data'
import type { Metadata } from 'next'
import { ToolLogo } from '@/components/ui/ToolLogo'
import { PUBLIC_ANALYTICS_EVENTS } from '@/lib/analytics'
import { directoryFilterHref } from '@/lib/directory-filters'

export const metadata: Metadata = {
  alternates: { canonical: '/tools' },
  title: 'AI Tool Reviews — AIBeat.dev',
  description: 'Explore AI tool profiles with product descriptions, pricing, strengths, limitations, and alternatives. Browse tools by category for your work or business.',
}

export default function ToolsPage() {
  const reviewListings = TOOLS.filter(tool => tool.listingType !== 'website')
  const categories = Array.from(new Set(reviewListings.map((t) => t.category)))

  return (
    <div className="editorial-page max-w-5xl mx-auto px-0 border-x border-border">
      <DirectoryDiscoveryAnalytics source="tool_reviews" />

      {/* PAGE HEADER */}
      <div className="px-6 py-5 border-b-2 border-ink flex items-end justify-between">
        <div>
          <div className="font-mono text-[10px] text-ink-4 uppercase tracking-widest mb-1">
            <Link href="/" className="hover:text-beat-red">Home</Link>
            <span className="mx-1">/</span>
            <span>Tool Reviews</span>
          </div>
          <h1 className="font-serif text-3xl font-bold text-ink">AI Tool Reviews</h1>
        </div>
        <p className="text-xs text-ink-3 max-w-xs text-right hidden md:block">
          {reviewListings.length} tools listed. <Link href="/ai-score" data-analytics-event={PUBLIC_ANALYTICS_EVENTS.aiScoreLearnMore} className="hover:text-beat-red">How AIBeat Score works.</Link>
        </p>
      </div>

      <form data-directory-search action="/directory" method="get" role="search" className="px-6 py-4 border-b border-border">
        <label htmlFor="tools-search" className="block text-sm text-ink-3 mb-2">Search the tool directory</label>
        <div className="flex gap-2">
          <input id="tools-search" name="q" type="search" maxLength={400} placeholder="Tool name, category or keywords" className="min-w-0 flex-1 border border-border bg-transparent px-3 py-2.5 text-sm placeholder:text-ink-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink" />
          <button type="submit" className="bg-ink px-4 py-2.5 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-beat-red">Search</button>
        </div>
      </form>

      {/* CATEGORY FILTER ROW */}
      <nav aria-label="Browse tool categories" className="flex items-center border-b border-border overflow-x-auto">
        <span className="font-mono text-[10px] text-ink-4 px-4 py-3 shrink-0 border-r border-border">
          Browse by:
        </span>
        {categories.map((cat) => (
          <Link
            key={cat}
            data-directory-category={cat}
            href={directoryFilterHref({ q: '', category: cat, pricing: '' }, new URLSearchParams())}
            className="font-mono text-xs px-4 py-3 border-r border-border text-ink-3 whitespace-nowrap hover:bg-paper-2 hover:text-ink transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink focus-visible:-outline-offset-2"
          >
            {cat}
          </Link>
        ))}
      </nav>

      {/* TOOLS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
        {reviewListings.map((tool, i) => (
          <article key={tool.slug} className={`min-w-0 p-4 border-b border-border ${i % 4 !== 3 ? 'md:border-r' : ''}`}>
            <Link href={`/tools/${tool.slug}`} data-directory-tool={tool.slug} aria-label={`View details for ${tool.name}`} className="block min-w-0 card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2">
              <div aria-hidden="true"><ToolLogo tool={tool} className="w-9 h-9 rounded-md text-sm mb-3" /></div>
              <h2 className="break-words text-base font-semibold leading-snug text-ink mb-0.5">{tool.name}</h2>
              <div className="break-words font-mono text-xs text-ink-3 uppercase tracking-wide mb-1.5">{tool.category}</div>
              <p className="break-words text-sm text-ink-3 leading-relaxed mb-2 line-clamp-2">{tool.tagline}</p>
              <div className="flex flex-wrap justify-between items-start gap-2">
                <span className="break-words text-xs font-semibold text-cyan-700">{getToolRatingLabel(tool)}</span>
                <span className={`min-w-0 max-w-full break-words font-mono text-xs px-1.5 py-0.5 ${
                  tool.pricingType === 'free'      ? 'bg-beat-green-light text-beat-green' :
                  tool.pricingType === 'freemium'  ? 'bg-yellow-50 text-yellow-700' :
                                                     'bg-paper-3 text-ink-2'
                }`}>
                  {tool.pricingType === 'free' ? 'Free' : tool.pricingType === 'freemium' ? 'Freemium' : tool.pricing}
                </span>
              </div>
            </Link>
          </article>
        ))}
      </div>

      {/* BOTTOM GRID — Trending + Submit */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_300px] border-t-2 border-ink">

        {/* Trending searches */}
        <div className="p-6 border-r border-border">
          <div className="section-label">What people are searching</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
            {TRENDING.map((item, i) => (
              <Link key={i} href={item.href}>
                <div className="flex items-center gap-2 py-2.5 border-b border-border card-hover">
                  <span className="font-mono text-[10px] text-ink-4 min-w-[20px]">{i + 1}</span>
                  <span className="flex-1 text-xs text-ink-2">{item.query}</span>
                  <span className={`font-mono text-[10px] font-medium ${item.change === 'BREAKOUT' ? 'text-beat-red' : 'text-beat-green'}`}>
                    {item.change}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Submit CTA */}
        <div className="p-6 bg-paper-2 flex flex-col justify-center">
          <div className="font-mono text-[10px] text-ink-4 uppercase tracking-widest mb-2">Submit a tool</div>
          <h2 className="font-serif text-xl font-bold text-ink mb-2 leading-tight">
            Is your tool<br />missing from the list?
          </h2>
          <p className="text-xs text-ink-3 mb-4 leading-relaxed">
            We review 10–15 new tools every month. Submit yours for consideration — completely free.
          </p>
          <Link
            href="/submit"
            className="font-mono text-[11px] text-white bg-ink px-4 py-2.5 hover:bg-beat-red transition-colors inline-block text-center"
          >
            Submit a tool →
          </Link>
        </div>
      </div>
    </div>
  )
}
