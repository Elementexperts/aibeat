import { getArticles } from '@/lib/articles'
import { LatestHeadlineRail } from './LatestHeadlineRail'

export function BreakingTicker() {
  const headlines = getArticles().slice(0, 3).map(({ slug, title }) => ({ slug, title }))
  return headlines.length ? <LatestHeadlineRail headlines={headlines} /> : null
}
