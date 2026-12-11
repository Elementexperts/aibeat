import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { Tool } from '@/lib/data'
import { ToolLogo } from './ToolLogo'

type Card = Pick<Tool, 'slug' | 'name' | 'tagline' | 'category' | 'logo' | 'logoInitials' | 'logoUrl'>
type DatedTool = { tool: Card; date: string }
const dateLabel = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export function LatestTools({ items }: { items: DatedTool[] }) {
  return (
    <section id="latest-tools" aria-labelledby="latest-tools-heading" className="border-y border-white/10 bg-white/[0.025] py-20">
      <div className="site-shell">
        <div className="mb-8">
          <h2 id="latest-tools-heading" className="display-section text-white">Latest Featured Tools</h2>
          <p className="mt-3 text-sm text-[var(--aibeat-text-secondary)]">New tools published on AIBeat, newest first.</p>
        </div>
        {items.length > 0 ? (
          <ul aria-label="Tools ordered by publication date" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(({ tool, date }) => (
              <li key={tool.slug} className="min-w-0">
                <Link href={`/tools/${tool.slug}`} className="premium-card group flex h-full min-w-0 items-start gap-3 p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
                  <ToolLogo tool={tool} className="h-10 w-10 rounded-xl text-xs" />
                  <div className="min-w-0 grow">
                    <h3 className="break-words text-sm font-semibold text-white group-hover:text-[var(--aibeat-link-accent)]">{tool.name}</h3>
                    <p className="mt-1 text-sm text-[var(--aibeat-text-secondary)]">{tool.tagline}</p>
                    <time dateTime={date} className="mt-2 block text-xs text-[var(--aibeat-text-secondary)]">{dateLabel.format(new Date(date))}</time>
                  </div>
                  <ArrowUpRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[var(--aibeat-link-accent)]" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--aibeat-text-secondary)]">No recently published tools to show yet.</p>
        )}
        <Link href="/directory" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--aibeat-link-accent)] hover:underline">
          Browse the AI Tools Directory <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </section>
  )
}
