import { readFileSync } from 'node:fs'
import { TOOLS } from '../lib/data'
import { buildTrendingSnapshot, eligibleTrendingTool, type HourlyClicks } from '../lib/trending'

const [path, coverageStart, through] = process.argv.slice(2)
if (!path || !coverageStart || !through) {
  console.error('Usage: npm run trending:snapshot -- <hourly-clicks.ndjson> <coverage-start-UTC> <through-UTC>')
  process.exit(2)
}
const rows: HourlyClicks[] = readFileSync(path, 'utf8').split(/\r?\n/).filter((line) => line.trim()).map((line) => {
  const row = JSON.parse(line)
  // BigQuery represents INT64 fields in JSON exports as decimal strings.
  const clicks = typeof row.clicks === 'string' && /^\d+$/.test(row.clicks) ? Number(row.clicks) : row.clicks
  if (typeof row.slug !== 'string') throw new Error('Missing slug')
  return { hour: row.hour, slug: row.slug, clicks }
})
const eligible = new Set(TOOLS.filter(eligibleTrendingTool).map(({ slug }) => slug))
console.log(JSON.stringify(buildTrendingSnapshot(rows, coverageStart, through, eligible)))
