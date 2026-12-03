import { privatePaymentPathname } from './payment-route-privacy'
import { isTranscriptionPick, TRANSCRIPTION_GUIDE_PATH } from './transcription-guide'
// Custom event payloads only. GA automatic collection/property settings need
// separate verification before activation. No consent is inferred from a URL.
export type AnalyticsConsent = 'unknown' | 'granted' | 'denied'
let consent: AnalyticsConsent = 'unknown'
const subscribers = new Set<() => void>()
export const getDirectoryAnalyticsConsent = () => consent
export function setDirectoryAnalyticsConsent(next: AnalyticsConsent) {
  consent = next === 'granted' || next === 'denied' ? next : 'unknown'
  subscribers.forEach(listener => { try { listener() } catch { /* Consent adapters must not break the page. */ } })
}
export function subscribeDirectoryAnalyticsConsent(listener: () => void) {
  subscribers.add(listener)
  return () => { subscribers.delete(listener) }
}
export type DiscoverySource = 'directory' | 'tool_reviews' | 'transcription_guide'
const discoveryPaths = { directory: '/directory', tool_reviews: '/tools', transcription_guide: TRANSCRIPTION_GUIDE_PATH } as const
export function directoryAnalyticsPath(value: string): (typeof discoveryPaths)[DiscoverySource] | null {
  const path = privatePaymentPathname(value).replace(/\/+$/, '')
  return path === '/directory' || path === '/tools' || path === TRANSCRIPTION_GUIDE_PATH ? path : null
}
export const DIRECTORY_EVENTS = ['directory_view', 'directory_search', 'directory_category_select',
  'directory_filter_change', 'directory_zero_results', 'directory_tool_click'] as const
export type DirectoryEvent = typeof DIRECTORY_EVENTS[number]
export function resultCountBucket(count: number | null) {
  if (count === null || !Number.isSafeInteger(count) || count < 0) return 'unknown'
  return count === 0 ? '0' : count === 1 ? '1' : count <= 10 ? '2_10' : count <= 50 ? '11_50' : '51_plus'
}
export const analyticsCategorySlug = (category: string) => category.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>
type Options = {
  enabled: boolean; consent: () => AnalyticsConsent
  send: (name: DirectoryEvent, parameters: Record<string, string | number>) => void
  storage: Storage | null; toolSlugs: ReadonlySet<string>; categorySlugs: ReadonlySet<string>
}
const member = (value: unknown, values: readonly unknown[]) => values.includes(value)
const keys = (value: Record<string, unknown>, allowed: string[]) => Object.keys(value).every(key => allowed.includes(key))
export function createDirectoryAnalytics(options: Options) {
  return (name: DirectoryEvent, input: Record<string, unknown>): boolean => {
    try {
      if (!options.enabled || options.consent() !== 'granted' || !member(name, DIRECTORY_EVENTS) ||
          !member(input.source, ['directory', 'tool_reviews', 'transcription_guide'])) return false
      const source = input.source as DiscoverySource
      if (source === 'transcription_guide' && (name !== 'directory_tool_click' || !isTranscriptionPick(String(input.tool_slug)) || input.listing_position !== undefined)) return false
      const parameters: Record<string, string | number> = { source, event_category: 'directory_discovery',
        page_location: 'https://www.aibeat.dev' + discoveryPaths[source], page_referrer: '' }
      switch (name) {
        case 'directory_view':
          if (source !== 'directory' || !keys(input, ['source']) || !options.storage) return false
          break
        case 'directory_search':
          if (!keys(input, ['source','interaction_type','result_bucket']) || input.interaction_type !== 'submit' ||
              !member(input.result_bucket, ['0','1','2_10','11_50','51_plus','unknown'])) return false
          parameters.interaction_type = 'submit'; parameters.result_bucket = input.result_bucket as string
          break
        case 'directory_category_select':
          if (!keys(input, ['source','category_slug']) || !options.categorySlugs.has(String(input.category_slug))) return false
          parameters.category_slug = input.category_slug as string
          break
        case 'directory_filter_change':
          if (!keys(input, ['source','filter_type','action','active_filters']) ||
              !member(input.filter_type, ['search','category','pricing','all']) || !member(input.action, ['apply','remove','clear']) ||
              !Number.isInteger(input.active_filters) || Number(input.active_filters) < 0 || Number(input.active_filters) > 3) return false
          parameters.filter_type = input.filter_type as string; parameters.action = input.action as string; parameters.active_filters = input.active_filters as number
          break
        case 'directory_zero_results':
          if (!keys(input, ['source']) || source !== 'directory') return false
          break
        case 'directory_tool_click':
          if (!keys(input, ['source','tool_slug','category_slug','listing_position']) ||
              !options.toolSlugs.has(String(input.tool_slug)) || !options.categorySlugs.has(String(input.category_slug))) return false
          parameters.tool_slug = input.tool_slug as string; parameters.category_slug = input.category_slug as string
          if (input.listing_position !== undefined) {
            if (!Number.isSafeInteger(input.listing_position) || Number(input.listing_position) < 1 || Number(input.listing_position) > options.toolSlugs.size) return false
            parameters.listing_position = input.listing_position as number; parameters.position_type = 'global_rank'
          }
      }
      if (name === 'directory_view') {
        // One qualified directory view per tab/session. Not a unique-person ID.
        // Claim before dispatch: an uncertain transport must not cause duplicate retries.
        const key = 'aibeat:directory-view:v1'
        if (options.storage!.getItem(key)) return false
        options.storage!.setItem(key, '1')
      }
      options.send(name, parameters)
      return true
    } catch { return false } // Analytics must never affect navigation or expose errors.
  }
}
