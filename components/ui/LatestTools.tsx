'use client'

import Link from 'next/link'
import { useId, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { Tool } from '@/lib/data'
import { LATEST_TOOL_PERIODS, type LatestToolPeriod } from '@/lib/latest-tools'
import { ToolLogo } from './ToolLogo'

type Card = Pick<Tool, 'slug' | 'name' | 'tagline' | 'category' | 'logo' | 'logoInitials' | 'logoUrl'>
type Board = { count: number; items: { tool: Card; date: string }[] }
const dateLabel = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export function LatestTools({ boards }: { boards: Record<LatestToolPeriod, Board> }) {
  const group = useId()
  const [period, setPeriod] = useState<LatestToolPeriod>('week')
  const selected = LATEST_TOOL_PERIODS.find(({ id }) => id === period)!
  const { count, items } = boards[period]
  return (
    <section id="latest-tools" aria-labelledby="latest-tools-heading" className="border-y border-white/10 bg-white/[0.025] py-20">
      <div className="site-shell">
        <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <h2 id="latest-tools-heading" className="display-section text-white">Latest Tools</h2>
            <p className="mt-3 text-sm text-[var(--aibeat-text-secondary)]">Recently published on AIBeat, newest first.</p>
          </div>
          <fieldset className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/[0.035] p-1 text-sm sm:w-fit sm:grid-cols-4 sm:rounded-full">
            <legend className="sr-only">Latest tools publication period</legend>
            {LATEST_TOOL_PERIODS.map(({ id, label }) => (
              <label key={id} className="relative">
                <input type="radio" name={group} value={id} checked={id === period} onChange={() => setPeriod(id)} className="peer sr-only" />
                <span className="block cursor-pointer whitespace-nowrap rounded-full px-3 py-2 text-center font-medium text-[var(--aibeat-text-secondary)] hover:text-white peer-checked:bg-white peer-checked:text-black peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-cyan-300">{label}</span>
              </label>
            ))}
          </fieldset>
        </div>
        <p role="status" className="mb-4 text-sm text-[var(--aibeat-text-secondary)]">
          {count ? `Showing ${items.length} of ${count} ${count === 1 ? 'tool' : 'tools'} ${selected.phrase}.` : `No tools published ${selected.phrase}.`}
        </p>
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
        ) : period !== 'week' && boards.week.count > 0 ? (
          <button type="button" onClick={() => setPeriod('week')} className="text-sm font-semibold text-[var(--aibeat-link-accent)] hover:underline">See the last 7 days</button>
        ) : null}
        <Link href="/directory" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--aibeat-link-accent)] hover:underline">
          Browse the AI Tools Directory <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </section>
  )
}
