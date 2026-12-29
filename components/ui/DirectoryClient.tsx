'use client'

import { VerifiedBacklink } from '@/components/badges/VerifiedBacklink'
import { useState, useMemo, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { directoryNavigation, filterDirectoryTools, parseDirectoryFilters, type DirectoryFilters } from '@/lib/directory-filters'
import Link from 'next/link'
import { getToolRatingLabel, TOOLS, getPopularTools } from '@/lib/data'
import { PUBLIC_ANALYTICS_EVENTS } from '@/lib/analytics'
import { TRANSCRIPTION_GUIDE_PATH, TRANSCRIPTION_GUIDE_TITLE } from '@/lib/transcription-guide'
import { ToolLogo } from '@/components/ui/ToolLogo'
import { ToolAffiliateOffer } from '@/components/ui/ToolAffiliateOffer'
import { PaidCategoryPlacements } from '@/components/ui/PaidCategoryPlacements'

import { DirectoryDiscoveryAnalytics } from '@/components/analytics/DirectoryDiscoveryAnalytics'
import { trackDirectoryEvent } from '@/lib/directory-analytics-client'
import { analyticsCategorySlug, resultCountBucket } from '@/lib/directory-analytics'

const ALL = 'All'
const PRICING_OPTIONS = [ALL, 'Free', 'Freemium', 'Paid'] as const

export default function DirectoryClient({ initialFilters }: { initialFilters: DirectoryFilters }) {
  const router = useRouter()
  const { q, category, pricing } = initialFilters
  const [search, setSearch] = useState(q)
  const searchInput = useRef<HTMLInputElement>(null)
  const [interactive, setInteractive] = useState(false)
  useEffect(() => { setInteractive(true) }, [])
  // App Router supplies the URL-derived props on navigation, including back/forward.
  // Keep the input mounted so submitting a search does not discard focus.
  useEffect(() => {
    setSearch(q)
    // Browser-restored form values may differ even when React state is equal.
    if (searchInput.current) searchInput.current.value = q
  }, [q, category, pricing])
  const rankedTools = useMemo(() => getPopularTools(), [])
  const ranks = useMemo(() => new Map(rankedTools.filter(tool => tool.listingType !== 'website').map((tool, i) => [tool.slug, i + 1])), [rankedTools])
  const categories = useMemo(() => [ALL, ...Array.from(new Set(rankedTools.map(t => t.category)))], [rankedTools])
  useEffect(() => {
    let frame: number | undefined
    function restoreHistory(event: PageTransitionEvent | PopStateEvent) {
      if (event.type === 'pageshow' && !(event as PageTransitionEvent).persisted) return
      if (frame !== undefined) cancelAnimationFrame(frame)
      // A restored document may retain a typed draft after its URL changes.
      // Run after browser history restoration, without remounting or losing focus.
      frame = requestAnimationFrame(() => {
        const restored = parseDirectoryFilters(new URLSearchParams(window.location.search), categories.filter(cat => cat !== ALL))
        setSearch(restored.q)
        if (searchInput.current) searchInput.current.value = restored.q
      })
    }
    window.addEventListener('pageshow', restoreHistory)
    window.addEventListener('popstate', restoreHistory)
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame)
      window.removeEventListener('pageshow', restoreHistory)
      window.removeEventListener('popstate', restoreHistory)
    }
  }, [categories])
  const filtered = useMemo(() => filterDirectoryTools(rankedTools, { q, category, pricing }), [rankedTools, q, category, pricing])
  const activeCategory = category || ALL
  const activePricing = pricing ? pricing[0].toUpperCase() + pricing.slice(1) : ALL
  const isFiltering = Boolean(q || category || pricing)

  function commit(next: DirectoryFilters, interaction: 'search' | 'filter' = 'filter') {
    const labels = categories.filter(cat => cat !== ALL)
    const normalized = parseDirectoryFilters(next, labels)
    const navigation = directoryNavigation(window.location.href, normalized, labels)
    if (navigation) {
      router[navigation.method](navigation.href, { scroll: false })
      const source = 'directory'
      const count = filterDirectoryTools(rankedTools, normalized).length
      const active_filters = Number(Boolean(normalized.q)) + Number(Boolean(normalized.category)) + Number(Boolean(normalized.pricing))
      if (interaction === 'search' && normalized.q) trackDirectoryEvent('directory_search', { source, interaction_type: 'submit', result_bucket: resultCountBucket(count) })
      const changed = (['q','category','pricing'] as const).filter(key => normalized[key] !== initialFilters[key])
      if (normalized.category && normalized.category !== category) trackDirectoryEvent('directory_category_select', { source, category_slug: analyticsCategorySlug(normalized.category) })
      trackDirectoryEvent('directory_filter_change', { source, filter_type: changed.length > 1 ? 'all' : changed[0] === 'q' ? 'search' : changed[0],
        action: active_filters === 0 ? 'clear' : changed.length === 1 && !normalized[changed[0]] ? 'remove' : 'apply', active_filters })
      if (count === 0) trackDirectoryEvent('directory_zero_results', { source })
    }
    setSearch(normalized.q)
  }

  // Group by category for unfiltered browsing
  const groupedCategories = useMemo(() => {
    if (isFiltering) return null
    const seen = new Set<string>()
    const order: string[] = []
    rankedTools.forEach((t) => { if (!seen.has(t.category)) { seen.add(t.category); order.push(t.category) } })
    return order.map((cat) => ({ cat, tools: rankedTools.filter((t) => t.category === cat) }))
  }, [isFiltering, rankedTools])

  return (
    <div data-directory-ready={interactive} className="editorial-page max-w-5xl mx-auto px-0 border-x border-border">
      <DirectoryDiscoveryAnalytics source="directory" />

      {/* PAGE HEADER */}
      <div className="px-6 py-5 border-b-2 border-ink flex items-end justify-between">
        <div>
          <div className="font-mono text-[10px] text-ink-4 uppercase tracking-widest mb-1">
            <Link href="/" className="hover:text-beat-red">Home</Link>
            <span className="mx-1">/</span>
            <span>Directory</span>
          </div>
          <h1 className="display-section text-ink">Tool Directory</h1>
        </div>
        <p className="text-xs text-ink-3 text-right hidden md:block">
          {TOOLS.length} listings · <Link href="/ai-score" data-analytics-event={PUBLIC_ANALYTICS_EVENTS.aiScoreLearnMore} className="hover:text-beat-red">AIBeat Score</Link>
        </p>
      </div>

      <div className="border-b border-border px-6 py-3 text-sm text-ink-2">
        <Link href={TRANSCRIPTION_GUIDE_PATH} className="font-semibold text-beat-red underline">{TRANSCRIPTION_GUIDE_TITLE}</Link>
        <span className="ml-2">Compare by output, price, and workflow.</span>
      </div>

      {/* SEARCH BAR */}
      <form action="/directory" method="get" role="search" className="px-6 py-4 border-b border-border" onSubmit={event => { event.preventDefault(); commit({ q: search, category, pricing }, 'search') }}>
        {category && <input type="hidden" name="category" value={category} />}
        {pricing && <input type="hidden" name="pricing" value={pricing} />}
        <label htmlFor="directory-search" className="block text-xs text-ink-3 mb-2">Search tools</label>
        <div className="flex gap-2">
          <input
            id="directory-search"
            ref={searchInput}
            name="q"
            type="search"
            maxLength={400}
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search tools by name, category…"
            className="min-w-0 flex-1 bg-transparent border border-border text-ink text-sm px-4 py-2.5 placeholder:text-ink-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
          />
          <button type="submit" className="px-4 py-2 text-sm bg-ink text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-beat-red">Search</button>
        </div>
      </form>

      {/* FILTER ROWS */}
      <div className="border-b border-border">
        {/* Category filter */}
        <div id="directory-categories" role="group" aria-label="Category" className="flex items-center overflow-x-auto border-b border-border">
          <span className="font-mono text-[10px] text-ink-4 px-4 py-2.5 shrink-0 border-r border-border">Category:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              disabled={!interactive}
              aria-pressed={activeCategory === cat}
              onClick={() => commit({ q, category: cat === ALL ? '' : cat, pricing })}
              className={`font-mono text-[10px] px-4 py-2.5 border-r border-border whitespace-nowrap transition-colors shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-beat-red focus-visible:-outline-offset-2 ${
                activeCategory === cat
                  ? 'bg-ink text-white'
                  : 'text-ink-3 hover:bg-paper-2 hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        {/* Pricing filter */}
        <div role="group" aria-label="Pricing" className="flex items-center overflow-x-auto">
          <span className="font-mono text-[10px] text-ink-4 px-4 py-2.5 shrink-0 border-r border-border">Pricing:</span>
          {PRICING_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={!interactive}
              aria-pressed={activePricing === opt}
              onClick={() => commit({ q, category, pricing: opt === ALL ? '' : opt.toLowerCase() as DirectoryFilters['pricing'] })}
              className={`font-mono text-[10px] px-4 py-2.5 border-r border-border whitespace-nowrap transition-colors shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-beat-red focus-visible:-outline-offset-2 ${
                activePricing === opt
                  ? 'bg-ink text-white'
                  : 'text-ink-3 hover:bg-paper-2 hover:text-ink'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="px-6 py-3 border-b border-border">
        <p role="status" aria-live="polite" aria-atomic="true" className="font-mono text-xs text-ink-3">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</p>
        {isFiltering && <div className="flex flex-wrap gap-3 mt-2 text-xs text-beat-red">
          {q && <button type="button" disabled={!interactive} onClick={() => commit({ q: '', category, pricing })} className="underline focus-visible:outline focus-visible:outline-2">Clear search</button>}
          {category && <button type="button" disabled={!interactive} onClick={() => commit({ q, category: '', pricing })} className="underline focus-visible:outline focus-visible:outline-2">Clear category</button>}
          {pricing && <button type="button" disabled={!interactive} onClick={() => commit({ q, category, pricing: '' })} className="underline focus-visible:outline focus-visible:outline-2">Clear pricing</button>}
          <button type="button" disabled={!interactive} onClick={() => commit({ q: '', category: '', pricing: '' })} className="underline focus-visible:outline focus-visible:outline-2">Clear all filters</button>
        </div>}
      </div>

      {/* RESULTS */}
      {category && <PaidCategoryPlacements category={category} />}
      {isFiltering ? (
        /* FLAT FILTERED LIST */
        <div>
          <div className="px-6 pt-4 pb-2">
            <div className="section-label">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</div>
          </div>
          {filtered.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-ink-3">No tools match your filters.</p>
              <button
                type="button"
                disabled={!interactive}
                onClick={() => commit({ q: '', category: '', pricing: '' })}
                className="font-mono text-xs text-beat-red mt-3 hover:underline focus-visible:outline focus-visible:outline-2"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
              {filtered.map((tool, i) => (
                <ToolCard key={tool.slug} tool={tool} i={i} rank={ranks.get(tool.slug)} />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* GROUPED BY CATEGORY */
        groupedCategories?.map(({ cat, tools }) => (
          <div key={cat} className="border-b border-border">
            <PaidCategoryPlacements category={cat} />
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <div className="section-label">{cat}</div>
              <span className="font-mono text-[10px] text-ink-4">{tools.length} {tools.every(tool => tool.listingType === 'website') ? (tools.length === 1 ? 'website' : 'websites') : (tools.length === 1 ? 'tool' : 'tools')}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
              {tools.map((tool, i) => (
                <ToolCard key={tool.slug} tool={tool} i={i} rank={ranks.get(tool.slug)} />
              ))}
            </div>
          </div>
        ))
      )}

      {/* SUBMIT CTA */}
      <div className="px-6 py-8 text-center border-t-2 border-ink">
        <div className="font-mono text-[10px] text-ink-4 uppercase tracking-widest mb-2">Missing a tool?</div>
        <h2 className="font-serif text-2xl font-bold text-ink mb-2">We review 100+ new tools every month</h2>
        <p className="text-sm text-ink-3 mb-5 max-w-md mx-auto">
          Submit your tool for consideration. Free, no strings attached.
        </p>
        <Link
          href="/submit"
          className="font-mono text-xs text-white bg-ink px-6 py-3 hover:bg-beat-red transition-colors inline-block"
        >
          Submit a tool →
        </Link>
      </div>
    </div>
  )
}

function ToolCard({ tool, i, rank }: { tool: typeof TOOLS[number]; i: number; rank: number | undefined }) {
  const isWebsite = tool.listingType === 'website'
  return (
    <article className={`min-w-0 p-4 border-b border-border ${i % 4 !== 3 ? 'md:border-r' : ''}`}>
      <Link
        href={`/tools/${tool.slug}`}
        data-directory-tool={tool.slug}
        aria-label={`View details for ${tool.name}`}
        className="block min-w-0 card-hover hover:bg-paper-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <div aria-hidden="true" className="shrink-0">
            <ToolLogo tool={tool} className="w-9 h-9 rounded-md text-sm" />
          </div>
          <span className="shrink-0 font-mono text-xs text-ink-3">{isWebsite ? 'Website' : `#${rank}`}</span>
        </div>
        <h2 className="min-w-0 break-words text-base font-semibold leading-snug text-ink mb-0.5">{tool.name}</h2>
        <div className="min-w-0 break-words font-mono text-xs text-ink-3 uppercase tracking-wide mb-1.5">{tool.category}</div>
        <p className="break-words text-sm text-ink-3 leading-relaxed mb-2 line-clamp-2">{tool.tagline}</p>
        <div className="flex flex-wrap justify-between items-start gap-2">
          <VerifiedBacklink slug={tool.slug} />
          {(!isWebsite || tool.rating !== null) && <span className="min-w-0 break-words text-xs font-semibold text-cyan-700">{getToolRatingLabel(tool)}</span>}
          <span className={`min-w-0 max-w-full break-words font-mono text-xs px-1.5 py-0.5 ${
            tool.pricingType === 'free'     ? 'bg-beat-green-light text-beat-green' :
            tool.pricingType === 'freemium' ? 'bg-yellow-50 text-yellow-700' :
                                              'bg-paper-3 text-ink-2'
          }`}>
            {tool.pricingType === 'free' ? 'Free' : tool.pricingType === 'freemium' ? 'Freemium' : tool.pricing}
          </span>
        </div>
      </Link>
      {tool.affiliateOffer && (
        <div className="mt-3">
          <ToolAffiliateOffer tool={tool} />
        </div>
      )}
    </article>
  )
}
