import Link from 'next/link'
import { getArticles } from '@/lib/articles'

export function BreakingTicker() {
  const latest = getArticles()[0]
  if (!latest) return null

  return (
    <aside aria-label="Latest AI news" className="border-b border-[var(--aibeat-border)] bg-[var(--aibeat-card)]">
      <div className="site-shell flex min-h-9 min-w-0 items-center gap-2.5 py-1">
        <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--aibeat-link-accent)]">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
          Latest
        </span>
        <Link
          href={`/news/${latest.slug}`}
          title={latest.title}
          className="min-w-0 truncate rounded-sm py-0.5 text-xs text-[var(--aibeat-text-secondary)] underline-offset-4 hover:text-[var(--aibeat-text)] hover:underline"
        >
          {latest.title}
        </Link>
      </div>
    </aside>
  )
}
