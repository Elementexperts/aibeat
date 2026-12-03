'use client'

import Script from 'next/script'
import { useEffect, useSyncExternalStore } from 'react'
import { Analytics } from '@vercel/analytics/next'
import { directoryAnalyticsPath, getDirectoryAnalyticsConsent, subscribeDirectoryAnalyticsConsent } from '@/lib/directory-analytics'
import { usePathname } from 'next/navigation'
import { isPrivatePaymentPath } from '@/lib/payment-route-privacy'

// Never insert third-party tracking into an initial private document. Private
// links use a full-document boundary, so already loaded public-page scripts are
// discarded rather than carried into an owner/status/Checkout-return document.
export function PublicTracking({ analyticsId }: { analyticsId: string }) {
  const pathname = usePathname()
  const consent = useSyncExternalStore(subscribeDirectoryAnalyticsConsent, getDirectoryAnalyticsConsent, () => 'unknown')
  const discoveryRoute = pathname ? directoryAnalyticsPath(pathname) : null
  const discovery = Boolean(discoveryRoute)
  const approved = process.env.NEXT_PUBLIC_AIBEAT_DIRECTORY_ANALYTICS_ENABLED === 'true' && process.env.NEXT_PUBLIC_AIBEAT_DIRECTORY_ANALYTICS_AUTOMATION_REVIEWED === 'true' && consent === 'granted'
  useEffect(() => {
    function privateNavigation(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return
      const target = new URL(link.href, window.location.href)
      const fromDiscovery = Boolean(directoryAnalyticsPath(window.location.pathname))
      const toDiscovery = Boolean(directoryAnalyticsPath(target.pathname))
      if (target.origin !== window.location.origin || (!isPrivatePaymentPath(target.pathname) && fromDiscovery === toDiscovery)) return
      event.preventDefault()
      event.stopImmediatePropagation()
      window.location.assign(target.href)
    }
    document.addEventListener('click', privateNavigation, true)
    return () => document.removeEventListener('click', privateNavigation, true)
  }, [pathname])
  if (!pathname || isPrivatePaymentPath(pathname) || (discovery && !approved)) return null
  return <>
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${analyticsId}`} strategy="afterInteractive" />
    {!discovery && <Script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8952238826290438" crossOrigin="anonymous" strategy="afterInteractive" />}
    <Script id="google-analytics" strategy="afterInteractive">{`
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      ${discovery ? `gtag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'}); gtag('consent', 'update', {analytics_storage:'granted'}); gtag('config', '${analyticsId}', {send_page_view:false, page_location:'https://www.aibeat.dev${discoveryRoute}', page_referrer:'', allow_google_signals:false, allow_ad_personalization_signals:false});` : `gtag('config', '${analyticsId}');`}
      window.dispatchEvent(new Event('aibeat:analytics-ready'));
    `}</Script>
    {!discovery && <Analytics beforeSend={event => {
      try {
        const url = new URL(event.url)
        return isPrivatePaymentPath(url.pathname) || directoryAnalyticsPath(url.pathname) ? null : event
      } catch { return null }
    }} />}
  </>
}
