export const TRENDING_PERIODS = [
  { id: 'day', label: '24 Hours', title: 'Tools worth comparing in the last 24 hours', hours: 24 },
  { id: 'week', label: '7 Days', title: 'Tools worth comparing this week', hours: 168 },
  { id: 'month', label: '30 Days', title: 'Tools worth comparing in the last 30 days', hours: 720 },
  { id: 'all', label: 'All Time', title: 'Most visited tools since tracking began', hours: Infinity },
] as const

export type TrendingPeriod = typeof TRENDING_PERIODS[number]['id']
export type HourlyClicks = { hour: string; slug: string; clicks: number }
export type TrendingRankings = Record<TrendingPeriod, string[]>
export type TrendingSnapshot = {
  version: 1
  coverageStart: string
  through: string
  rankings: TrendingRankings
}

const HOUR = 3_600_000
const MIN_CLICKS = 3
export const TRENDING_LIMIT = 6
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function utcHour(input: unknown) {
  if (typeof input !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:00:00\.000Z$/.test(input)) return NaN
  const parsed = Date.parse(input)
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === input ? parsed : NaN
}

export function buildTrendingSnapshot(rows: readonly HourlyClicks[], coverageStart: string, through: string, eligible: ReadonlySet<string>): TrendingSnapshot {
  const begin = utcHour(coverageStart)
  const end = utcHour(through)
  if (!Number.isFinite(begin) || !Number.isFinite(end) || begin >= end) throw new Error('Invalid UTC coverage interval')
  const counts = new Map(TRENDING_PERIODS.map(({ id }) => [id, new Map<string, number>()]))
  for (const row of rows) {
    const hour = utcHour(row.hour)
    if (!Number.isFinite(hour) || !Number.isSafeInteger(row.clicks) || row.clicks < 0 || !slugPattern.test(row.slug)) {
      throw new Error('Invalid aggregate row')
    }
    if (hour < begin || hour >= end || !eligible.has(row.slug)) continue
    for (const { id, hours } of TRENDING_PERIODS) {
      if (id !== 'all' && (end - begin < hours * HOUR || hour < end - hours * HOUR)) continue
      const period = counts.get(id)!
      const total = (period.get(row.slug) ?? 0) + row.clicks
      if (!Number.isSafeInteger(total)) throw new Error('Aggregate exceeds safe integer range')
      period.set(row.slug, total)
    }
  }
  const rankings = {} as TrendingRankings
  for (const { id } of TRENDING_PERIODS) {
    rankings[id] = Array.from(counts.get(id)!)
      .filter(([, clicks]) => clicks >= MIN_CLICKS)
      .sort(([a, ca], [b, cb]) => cb - ca || (a < b ? -1 : a > b ? 1 : 0))
      .slice(0, TRENDING_LIMIT)
      .map(([slug]) => slug)
  }
  return { version: 1, coverageStart, through, rankings }
}

export function parseTrendingSnapshot(value: unknown, now: number, eligible: ReadonlySet<string>): TrendingSnapshot | null {
  if (!value || typeof value !== 'object') return null
  const input = value as Partial<TrendingSnapshot>
  const begin = utcHour(input.coverageStart)
  const end = utcHour(input.through)
  // Older snapshots are not called "trending"; leave time for analytics export latency.
  if (input.version !== 1 || !Number.isFinite(begin) || !Number.isFinite(end) ||
      begin >= end || end > now || now - end > 48 * HOUR || !input.rankings) return null
  const rankings = {} as TrendingRankings
  for (const { id, hours } of TRENDING_PERIODS) {
    const slugs = input.rankings[id]
    if (!Array.isArray(slugs) || slugs.length > TRENDING_LIMIT ||
        !slugs.every((slug) => typeof slug === 'string' && slugPattern.test(slug)) ||
        new Set(slugs).size !== slugs.length ||
        (id !== 'all' && end - begin < hours * HOUR && slugs.length > 0)) return null
    rankings[id] = slugs.filter((slug) => eligible.has(slug))
  }
  return { version: 1, coverageStart: input.coverageStart!, through: input.through!, rankings }
}

export function eligibleTrendingTool(tool: { slug: string; listingType?: string }) {
  return slugPattern.test(tool.slug) && (!tool.listingType || tool.listingType === 'software')
}
