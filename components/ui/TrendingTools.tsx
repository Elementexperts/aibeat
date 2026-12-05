'use client'

import { useId, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { TRENDING_PERIODS, type TrendingPeriod } from '@/lib/trending'

type Props = {
  boards: Partial<Record<TrendingPeriod, ReactNode>>
  sample: boolean
  through?: string
  coverageStart?: string
}

export function TrendingTools({ boards, sample, through, coverageStart }: Props) {
  const [period, setPeriod] = useState<TrendingPeriod>('week')
  const group = useId()
  const selected = TRENDING_PERIODS.find(({ id }) => id === period)!
  const displayedAt = through ? `${through.slice(0, 10)} at ${through.slice(11, 16)} UTC` : ''
  return (
    <section className="border-y border-white/10 bg-white/[0.025] py-20" aria-labelledby={`${group}-heading`}>
      <div className="site-shell">
        <div className="mb-8 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-200">Trending Tools</p>
            <h2 id={`${group}-heading`} className="mt-3 display-section text-white" aria-live="polite">{selected.title}</h2>
            <p className="mt-3 text-sm text-[var(--aibeat-text-secondary)]">
              {sample
                ? 'Preview only · sample rankings, not live AIBeat analytics'
                : displayedAt
                  ? `Ranked by clicks from AIBeat to tool websites through ${displayedAt}.`
                  : 'Live rankings are not available yet.'}
              {period === 'all' && coverageStart && !sample ? ` Tracking since ${coverageStart.slice(0, 10)}.` : ''}
            </p>
          </div>
          <fieldset className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/[0.035] p-1 text-sm sm:w-fit sm:grid-cols-4 sm:rounded-full">
            <legend className="sr-only">Trending tools time period</legend>
            {TRENDING_PERIODS.map(({ id, label }) => (
              <label key={id} className="relative">
                <input type="radio" name={group} value={id} checked={id === period} onChange={() => setPeriod(id)} className="peer sr-only" />
                <span className="block cursor-pointer whitespace-nowrap rounded-full px-3 py-2 text-center font-medium text-[var(--aibeat-text-secondary)] hover:text-white peer-checked:bg-white peer-checked:text-black peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan-300">
                  {label}
                </span>
              </label>
            ))}
          </fieldset>
        </div>
        {boards[period] ?? (
          <div className="premium-card p-6">
            <p role="status" className="text-[var(--aibeat-text-secondary)]">
              {through ? 'Not enough measured activity for this period yet.' : 'Check back when click rankings are available, or browse the directory now.'}
            </p>
            {period !== 'week' && boards.week && (
              <button type="button" onClick={() => setPeriod('week')} className="mt-3 mr-5 text-sm font-semibold text-[var(--aibeat-link-accent)] hover:underline">
                See 7-day rankings
              </button>
            )}
            <Link href="/directory" className="mt-3 inline-block text-sm font-semibold text-[var(--aibeat-link-accent)] hover:underline">
              Browse the directory
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
