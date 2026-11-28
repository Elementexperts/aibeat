'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import registry from '@/data/paid-placements.json'
import { categoryPlacements, validatePaidPlacements } from '@/lib/paid-placements'
import { getToolBySlug } from '@/lib/data'
import { ToolLogo } from './ToolLogo'

const placements = validatePaidPlacements(registry)

export function PaidCategoryPlacements({ category }: { category: string }) {
  // Client evaluation avoids baking an unexpired placement into static HTML.
  const [now, setNow] = useState<number | null>(null)
  const root = useRef<HTMLElement>(null)
  const seen = useRef(new Set<string>())
  useEffect(() => {
    if (!placements.some(p => p.category === category)) return
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      const time = Date.now()
      setNow(time)
      const boundaries = placements.flatMap(p => [Date.parse(p.startsAt), p.endsAt ? Date.parse(p.endsAt) : Infinity]).filter(t => t > time)
      timer = setTimeout(tick, Math.min(60000, Math.max(1, Math.min(...boundaries) - time)))
    }
    tick()
    const refresh = () => { clearTimeout(timer); tick() }
    document.addEventListener('visibilitychange', refresh)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [category])
  const active = now === null ? [] : categoryPlacements(placements, category, now).filter(p => getToolBySlug(p.toolSlug)?.category === category)
  const ids = active.map(p => p.id).join(',')
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).dataset.placementId
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5 && id && !seen.current.has(id) && typeof window.gtag === 'function') {
          seen.current.add(id)
          window.gtag('event', 'placement_impression', { placement_id: id, placement_surface: 'category', tool_slug: (entry.target as HTMLElement).dataset.toolSlug })
        }
      }
    }, { threshold: 0.5 })
    root.current.querySelectorAll('[data-placement-id]').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [ids])
  if (!active.length) return null
  return <section ref={root} aria-label="Sponsored category placements" className="border-b border-border p-4 md:p-6">
    <h2 className="font-semibold text-ink">Sponsored · Featured in {category}</h2>
    <p className="mt-1 text-xs text-ink-3">Paid category placement. Payment does not affect AIBeat Score.</p>
    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
      {active.map(p => {
        const tool = getToolBySlug(p.toolSlug)!
        return <article key={p.id} data-placement-id={p.id} data-tool-slug={tool.slug} className="min-w-0 rounded-lg border border-border p-4">
          <ToolLogo tool={tool} className="h-12 w-12 rounded-lg" />
          <h3 className="mt-3 font-semibold text-ink">{tool.name}</h3>
          <p className="mt-2 text-sm text-ink-3">{tool.tagline}</p>
          {/* Approved local product screenshot, not an invented dashboard. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.screenshot} alt={`${tool.name} product screenshot`} className="mt-3 h-auto w-full rounded border border-border" loading="lazy" />
          <Link href={`/tools/${tool.slug}`} data-analytics-event="placement_listing_click" data-analytics-category="paid_placement" data-analytics-destination={`/tools/${tool.slug}`} data-placement-id={p.id} data-tool-slug={tool.slug} className="mt-3 inline-block py-2 text-sm font-semibold underline">View listing</Link>
          <p className="mt-2 text-xs text-ink-3">Placement ends {new Date(p.endsAt!).toISOString().slice(0, 10)} (UTC)</p>
        </article>
      })}
    </div>
  </section>
}
