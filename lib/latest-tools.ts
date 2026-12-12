type Listing = { slug: string; listingType?: string; directoryPublishedAt?: string }
export function latestPublishedTools<T extends Listing>(catalog: T[], history: Readonly<Record<string, string>>, now: number, limit = 6) {
  const slugs = new Set<string>()
  const entries = catalog.flatMap((tool) => {
    if ((tool.listingType && tool.listingType !== 'software') || slugs.has(tool.slug)) return []
    const candidates = [history[tool.slug], tool.directoryPublishedAt].flatMap((value) => {
      if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return []
      const time = Date.parse(value)
      return Number.isFinite(time) && time <= now && new Date(time).toISOString() === value ? [time] : []
    })
    if (!candidates.length) return []
    const time = Math.min(...candidates)
    slugs.add(tool.slug)
    return [{ tool, time, date: new Date(time).toISOString() }]
  }).sort((a, b) => b.time - a.time || (a.tool.slug < b.tool.slug ? -1 : 1))
  return entries.slice(0, limit).map(({ tool, date }) => ({ tool, date }))
}
