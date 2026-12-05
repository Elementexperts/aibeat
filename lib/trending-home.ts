import { buildTrendingSnapshot, parseTrendingSnapshot, type TrendingSnapshot } from './trending'

export async function getHomeTrending(eligible: ReadonlySet<string>): Promise<{ snapshot: TrendingSnapshot | null; sample: boolean }> {
  // Sample rankings never appear in production, even when the data source is unavailable.
  if (process.env.VERCEL_ENV === 'preview' || process.env.NODE_ENV === 'development') {
    const end = Math.floor(Date.now() / 3_600_000) * 3_600_000
    const hour = (offset: number) => new Date(end - offset * 3_600_000).toISOString()
    const rows = [
      [3, 'cursor', 18], [6, 'warmloop', 12], [6, 'lansy-desk', 8], [7, 'quicksinq', 5],
      [48, 'chatgpt', 23], [48, 'warmloop', 18], [75, 'chimpseo', 17], [95, 'quicksinq', 8],
      [200, 'openai-api', 95], [250, 'chatgpt', 42], [350, 'cursor', 30], [600, 'lansy-desk', 37],
      [800, 'notion', 165], [920, 'chatgpt', 97], [950, 'openai-api', 50],
    ] as const
    return {
      snapshot: buildTrendingSnapshot(rows.map(([offset, slug, clicks]) => ({ hour: hour(offset), slug, clicks })), hour(1080), hour(0), eligible),
      sample: true,
    }
  }
  try {
    const source = new URL(process.env.AIBEAT_TRENDING_SNAPSHOT_URL ?? '')
    if (source.protocol !== 'https:' || source.username || source.password) return { snapshot: null, sample: false }
    const response = await fetch(source, { next: { revalidate: 3600 }, redirect: 'error', signal: AbortSignal.timeout(3500) })
    if (!response.ok) return { snapshot: null, sample: false }
    const json = await response.text()
    return { snapshot: json.length <= 32_768 ? parseTrendingSnapshot(JSON.parse(json), Date.now(), eligible) : null, sample: false }
  } catch {
    return { snapshot: null, sample: false }
  }
}
