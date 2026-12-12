import Link from 'next/link'
import { getArticles } from '@/lib/articles'

export function BreakingTicker() {
  const latest = getArticles().slice(0, 3)
  if (!latest.length) return null

  return (
    <aside aria-label="Latest AI news" className="border-b border-[var(--aibeat-border)] bg-[var(--aibeat-card)]">
      <div className="site-shell grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 py-1.5 lg:gap-x-4">
        <span className="inline-flex min-h-7 items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--aibeat-link-accent)]">
          <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
          Latest
        </span>
        <ul className="grid min-w-0 divide-y divide-[var(--aibeat-border)] lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {latest.map(({ slug, title }) => (
            <li key={slug} className="min-w-0 lg:px-3 lg:first:pl-0 lg:last:pr-0">
              <Link
                href={`/news/${slug}`}
                className="block min-h-7 rounded-sm py-1 text-xs leading-5 [overflow-wrap:anywhere] text-[var(--aibeat-text-secondary)] underline-offset-4 hover:text-[var(--aibeat-text)] hover:underline"
              >
                {title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
