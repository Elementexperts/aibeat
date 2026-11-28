// Public, reviewed fulfillment metadata only. Never put Stripe IDs or customer
// email addresses here. Payment evidence belongs in the private order ledger.
export type PaidPlacement = {
  id: string
  toolSlug: string
  package: 'simple' | 'featured'
  category: string
  startsAt: string
  endsAt: string | null
  screenshot?: string
}

const WEEK = 7 * 24 * 60 * 60 * 1000
const iso = (s: unknown): s is string => typeof s === 'string' && Number.isFinite(Date.parse(s)) && new Date(s).toISOString() === s

export function validatePaidPlacements(input: unknown): PaidPlacement[] {
  if (!Array.isArray(input)) throw new Error('Placement registry must be an array')
  const ids = new Set<string>(), slugs = new Set<string>()
  return input.map((p) => {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || typeof p.toolSlug !== 'string' || !/^[a-z0-9-]+$/.test(p.id) || !/^[a-z0-9-]+$/.test(p.toolSlug) ||
      typeof p.category !== 'string' || !p.category.trim() || !iso(p.startsAt) || !['simple', 'featured'].includes(p.package)) {
      throw new Error('Invalid placement identity or activation')
    }
    if (ids.has(p.id) || slugs.has(p.toolSlug)) throw new Error('Duplicate placement/order or tool; review renewal explicitly')
    if (p.package === 'simple' && (p.endsAt !== null || p.screenshot !== undefined)) throw new Error('Simple has no timed premium entitlement')
    if (p.package === 'featured' && (!iso(p.endsAt) || Date.parse(p.endsAt) - Date.parse(p.startsAt) !== WEEK ||
      typeof p.screenshot !== 'string' || !/^\/placement-images\/[a-z0-9-]+\.(png|jpg|webp)$/.test(p.screenshot))) {
      throw new Error('Featured requires exactly seven days and one approved local screenshot')
    }
    const allowed = ['id', 'toolSlug', 'package', 'category', 'startsAt', 'endsAt', 'screenshot']
    if (Object.keys(p).some(k => !allowed.includes(k))) throw new Error('Unexpected or private placement fields')
    ids.add(p.id); slugs.add(p.toolSlug)
    return { ...p } as PaidPlacement
  })
}

export function placementState(p: PaidPlacement, now: number): 'scheduled' | 'active' | 'expired' {
  if (!Number.isFinite(now) || now < Date.parse(p.startsAt)) return 'scheduled'
  return p.endsAt && now >= Date.parse(p.endsAt) ? 'expired' : 'active'
}

export function categoryPlacements(records: PaidPlacement[], category: string, now: number) {
  return records.filter(p => p.package === 'featured' && p.category === category && placementState(p, now) === 'active')
}

// Preparation is pure and idempotent: a repeat never silently restarts a clock.
export function appendPlacement(records: PaidPlacement[], proposed: PaidPlacement): PaidPlacement[] {
  validatePaidPlacements(records)
  validatePaidPlacements([proposed])
  const existing = records.find(p => p.id === proposed.id)
  if (existing) {
    if (Object.keys({ ...existing, ...proposed }).some(k => existing[k as keyof PaidPlacement] !== proposed[k as keyof PaidPlacement])) throw new Error('Existing activation differs; do not overwrite history')
    return records
  }
  return validatePaidPlacements([...records, proposed])
}
