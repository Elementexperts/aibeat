'use client'
import { useEffect } from 'react'
import { TOOLS, getPopularTools } from '@/lib/data'
import { analyticsCategorySlug, subscribeDirectoryAnalyticsConsent, setDirectoryAnalyticsConsent, getDirectoryAnalyticsConsent, type DiscoverySource } from '@/lib/directory-analytics'
import { trackDirectoryEvent } from '@/lib/directory-analytics-client'
import { filterDirectoryTools, parseDirectoryFilters } from '@/lib/directory-filters'
import { resultCountBucket } from '@/lib/directory-analytics'
const tools = new Map(TOOLS.map(tool => [tool.slug, tool]))
const categories = new Set(TOOLS.map(tool => tool.category))
const ranks = new Map(getPopularTools().map((tool, index) => [tool.slug, index + 1]))
export function DirectoryDiscoveryAnalytics({ source }: { source: DiscoverySource }) {
  useEffect(() => {
    const view = () => { if (source === 'directory') trackDirectoryEvent('directory_view', { source }) }
    view()
    const unsubscribe = subscribeDirectoryAnalyticsConsent(view)
    const submitted = new WeakSet<HTMLFormElement>()
    function submit(event: SubmitEvent) {
      if (!(event.target instanceof HTMLFormElement) || !event.target.hasAttribute('data-directory-search') || submitted.has(event.target)) return
      const raw = new FormData(event.target).get('q')
      const filters = parseDirectoryFilters({ q: typeof raw === 'string' ? raw : '' }, Array.from(categories))
      if (!filters.q) return
      submitted.add(event.target)
      trackDirectoryEvent('directory_search', { source, interaction_type: 'submit', result_bucket: resultCountBucket(filterDirectoryTools(TOOLS, filters).length) })
    }
    function click(event: MouseEvent) {
      if (event.button !== 0) return
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-directory-tool],[data-directory-category]') : null
      if (!target) return
      const tool = tools.get(target.dataset.directoryTool || '')
      if (tool) trackDirectoryEvent('directory_tool_click', { source, tool_slug: tool.slug, category_slug: analyticsCategorySlug(tool.category),
        ...(source === 'directory' ? { listing_position: ranks.get(tool.slug) } : {}) })
      else if (categories.has(target.dataset.directoryCategory || '')) trackDirectoryEvent('directory_category_select', {
        source, category_slug: analyticsCategorySlug(target.dataset.directoryCategory!) })
    }
    function consent(event: Event) {
      try {
        const value: unknown = event instanceof CustomEvent ? event.detail?.analytics : undefined
        const prior = getDirectoryAnalyticsConsent()
        setDirectoryAnalyticsConsent(value === 'granted' || value === 'denied' ? value : 'unknown')
        if (prior === 'granted' && value !== 'granted' && process.env.NEXT_PUBLIC_AIBEAT_DIRECTORY_ANALYTICS_ENABLED === 'true' && process.env.NEXT_PUBLIC_AIBEAT_DIRECTORY_ANALYTICS_AUTOMATION_REVIEWED === 'true') {
          try { window.gtag?.('consent', 'update', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }) } catch { /* No transport retry. */ }
          window.location.reload() // Discard already loaded third-party script state.
        }
      } catch { setDirectoryAnalyticsConsent('unknown') }
    }
    // Integration point for a separately approved consent manager, not a consent UI.
    window.addEventListener('aibeat:analytics-consent', consent)
    window.addEventListener('aibeat:analytics-ready', view)
    window.addEventListener('click', click, true)
    document.addEventListener('submit', submit)
    return () => { window.removeEventListener('aibeat:analytics-consent', consent); window.removeEventListener('aibeat:analytics-ready', view); unsubscribe(); window.removeEventListener('click', click, true); document.removeEventListener('submit', submit) }
  }, [source])
  return null
}
