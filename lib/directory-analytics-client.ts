import { TOOLS } from './data'
import { analyticsCategorySlug, createDirectoryAnalytics, directoryAnalyticsPath, getDirectoryAnalyticsConsent, type DirectoryEvent } from './directory-analytics'
const toolSlugs = new Set(TOOLS.map(tool => tool.slug))
const categorySlugs = new Set(TOOLS.map(tool => analyticsCategorySlug(tool.category)))
export function trackDirectoryEvent(name: DirectoryEvent, input: Record<string, unknown>) {
  if (typeof window === 'undefined' || !directoryAnalyticsPath(window.location.pathname) ||
      (process.env.NEXT_PUBLIC_AIBEAT_DIRECTORY_ANALYTICS_ENABLED !== 'true' || process.env.NEXT_PUBLIC_AIBEAT_DIRECTORY_ANALYTICS_AUTOMATION_REVIEWED !== 'true') || typeof window.gtag !== 'function') return false
  let storage: Storage | null = null
  try { storage = window.sessionStorage } catch { /* Views fail closed; navigation remains available. */ }
  return createDirectoryAnalytics({ enabled: true, consent: getDirectoryAnalyticsConsent, storage, toolSlugs, categorySlugs,
    send: (event, parameters) => window.gtag!('event', event, parameters) })(name, input)
}
