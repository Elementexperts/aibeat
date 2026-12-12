'use client'

import Link from 'next/link'
import { useId, useState } from 'react'
import { filterLatestTools, LATEST_TOOL_PERIODS, type LatestToolPeriod } from '@/lib/latest-tools'
import { ArrowUpRight } from 'lucide-react'
import type { Tool } from '@/lib/data'
import { ToolLogo } from './ToolLogo'

type Card = Pick<Tool, 'slug' | 'name' | 'tagline' | 'category' | 'logo' | 'logoInitials' | 'logoUrl'>
type DatedTool = { tool: Card; date: string }
const dateLabel = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

const PAGE_SIZE = 6

export function LatestTools({ entries, asOf }: { entries: DatedTool[]; asOf: number }) {
  const group = useId()
  const [period, setPeriod] = useState<LatestToolPeriod>('all')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const selection = LATEST_TOOL_PERIODS.find(({ id }) => id === period)!
  const results = filterLatestTools(entries, period, asOf)
  const items = results.slice(0, visible)

  return (
    <section id="latest-tools" aria-labelledby="latest-tools-heading" className="border-y border-white/10 bg-white/[0.025] py-20">
      <div className="site-shell">
        <div className="mb-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="latest-tools-heading" className="display-section text-white">Latest Featured Tools</h2>
            <p className="mt-3 text-sm text-[var(--aibeat-text-secondary)]">New tools published on AIBeat, newest first.</p>
          </div>
          <fieldset className="grid w-full min-w-0 grid-cols-2 gap-1 rounded-2xl border border-[var(--aibeat-border-strong)] bg-[var(--aibeat-card)] p-1 text-sm sm:w-fit sm:grid-cols-4">
            <legend className="sr-only">Tool publication period</legend>
            {LATEST_TOOL_PERIODS.map(({ id, label }) => (
              <label key={id} className="relative">
                <input type="radio" name={group} value={id} checked={id === period} onChange={() => { setPeriod(id); setVisible(PAGE_SIZE) }} className="peer sr-only" />
                <span className="block cursor-pointer whitespace-nowrap rounded-xl px-3 py-2 text-center font-semibold text-[var(--aibeat-text-secondary)] hover:text-[var(--aibeat-text)] peer-checked:bg-cyan-300 peer-checked:text-slate-950 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-cyan-500">{label}</span>
              </label>
            ))}
          </fieldset>
        </div>
        <p role="status" className="mb-4 text-sm text-[var(--aibeat-text-secondary)]">
          {results.length ? `Showing ${items.length} of ${results.length} ${results.length === 1 ? 'tool' : 'tools'} ${selection.phrase}.` : `No tools published ${selection.phrase}.`}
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
        ) : null}
        {results.length > PAGE_SIZE && (
          <button
            type="button"
            disabled={visible >= results.length}
            onClick={() => setVisible((count) => count + PAGE_SIZE)}
            className="mr-5 mt-6 rounded-lg border border-[var(--aibeat-border-strong)] bg-[var(--aibeat-card)] px-4 py-2 text-sm font-semibold text-[var(--aibeat-text)] hover:border-cyan-500 disabled:opacity-60"
          >
            {visible < results.length ? 'Show more tools' : 'All matching tools shown'}
          </button>
        )}
        <Link href="/directory" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--aibeat-link-accent)] hover:underline">
          Browse the AI Tools Directory <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </section>
  )
}
