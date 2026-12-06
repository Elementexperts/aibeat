const HOUR = 3_600_000
export const LATEST_TOOL_PERIODS = [
  { id: 'day', label: '24 Hours', hours: 24, phrase: 'in the last 24 hours' },
  { id: 'week', label: '7 Days', hours: 168, phrase: 'in the last 7 days' },
  { id: 'month', label: '30 Days', hours: 720, phrase: 'in the last 30 days' },
  { id: 'all', label: 'All Time', hours: Infinity, phrase: 'with recorded publication dates' },
] as const
export type LatestToolPeriod = typeof LATEST_TOOL_PERIODS[number]['id']

type Listing = { slug: string; listingType?: string; directoryPublishedAt?: string }
export function latestToolBoards<T extends Listing>(catalog: T[], history: Readonly<Record<string, string>>, now: number, limit = 6) {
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
  const board = (hours: number) => {
    const matches = entries.filter(({ time }) => time >= now - hours * HOUR)
    return { count: matches.length, items: matches.slice(0, limit).map(({ tool, date }) => ({ tool, date })) }
  }
  return { day: board(24), week: board(168), month: board(720), all: board(Infinity) }
}
