'use client'

import { useEffect } from 'react'
import { isPrivatePaymentPath } from '@/lib/payment-route-privacy'
import { directoryAnalyticsPath } from '@/lib/directory-analytics'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export function PublicAnalytics() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (isPrivatePaymentPath(window.location.pathname) || directoryAnalyticsPath(window.location.pathname)) return
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-analytics-event]') : null
      const eventName = target?.dataset.analyticsEvent
      if (!eventName || typeof window.gtag !== 'function') return

      window.gtag('event', eventName, {
        event_category: target.dataset.analyticsCategory || 'public_site',
        destination: target.dataset.analyticsDestination,
        placement_id: target.dataset.placementId,
        tool_slug: target.dataset.toolSlug,
      })
    }

    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return null
}
