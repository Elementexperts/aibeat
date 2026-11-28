'use client'
import { useEffect, useState } from 'react'
import registry from '@/data/paid-placements.json'
import { placementState, validatePaidPlacements } from '@/lib/paid-placements'

const placements = validatePaidPlacements(registry)
export function PaidListingDisclosure({ slug }: { slug: string }) {
  const placement = placements.find(p => p.toolSlug === slug)
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    if (!placement) return
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      const time = Date.now(); setNow(time)
      const future = [Date.parse(placement.startsAt), placement.endsAt ? Date.parse(placement.endsAt) : Infinity].filter(t => t > time)
      timer = setTimeout(tick, Math.min(60000, Math.max(1, Math.min(...future) - time)))
    }
    tick()
    const refresh = () => { clearTimeout(timer); tick() }
    document.addEventListener('visibilitychange', refresh)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [placement])
  if (!placement || now === null || placementState(placement, now) === 'scheduled') return null
  const featured = placement.package === 'featured' && placementState(placement, now) === 'active'
  return <aside aria-label="Paid placement disclosure" className="mb-5 rounded border border-border bg-paper-2 p-3 text-sm text-ink-3">
    <strong>{featured ? 'Sponsored · Featured Placement' : 'Paid directory listing'}</strong>
    <p>Payment supports this placement and does not affect AIBeat Score or constitute an endorsement.</p>
    {featured && <p>Category placement ends {new Date(placement.endsAt!).toISOString().replace('T', ' ').replace('.000Z', ' UTC')}.</p>}
  </aside>
}
