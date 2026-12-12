'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Pause, Play } from 'lucide-react'

type Headline = { slug: string; title: string }

function HeadlineList({ headlines, copy = false }: { headlines: Headline[]; copy?: boolean }) {
  return (
    <ul
      aria-hidden={copy || undefined}
      className={`latest-headline-set grid min-w-0 divide-y divide-[var(--aibeat-border)] lg:grid-cols-3 lg:divide-x lg:divide-y-0 ${copy ? 'latest-headline-copy' : ''}`}
    >
      {headlines.map(({ slug, title }) => (
        <li key={slug} className="min-w-0 lg:px-3 lg:first:pl-0 lg:last:pr-0">
          <Link
            href={`/news/${slug}`}
            tabIndex={copy ? -1 : undefined}
            onPointerDown={copy ? (event) => { if (event.pointerType === 'mouse') event.preventDefault() } : undefined}
            className="latest-headline-link block min-h-7 rounded-sm py-1 text-xs leading-5 [overflow-wrap:anywhere] text-[var(--aibeat-text-secondary)] underline-offset-4 hover:text-[var(--aibeat-text)] hover:underline"
          >
            {title}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function LatestHeadlineRail({ headlines }: { headlines: Headline[] }) {
  const [paused, setPaused] = useState(false)
  const canRotate = headlines.length > 1

  return (
    <aside
      aria-label="Latest AI news"
      data-paused={paused || !canRotate}
      className="latest-headline-strip border-b border-[var(--aibeat-border)] bg-[var(--aibeat-card)]"
    >
      <div className="site-shell grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 py-1.5 lg:gap-x-4">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex min-h-7 items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--aibeat-link-accent)]">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
            Latest
          </span>
          {canRotate && (
            <button
              type="button"
              aria-label={paused ? 'Resume headline rotation' : 'Pause headline rotation'}
              title={paused ? 'Resume headline rotation' : 'Pause headline rotation'}
              aria-controls="latest-headline-track"
              onClick={() => setPaused(value => !value)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--aibeat-border-strong)] text-[var(--aibeat-text-secondary)] hover:text-[var(--aibeat-text)] motion-reduce:hidden"
            >
              {paused ? <Play aria-hidden="true" className="h-3 w-3" /> : <Pause aria-hidden="true" className="h-3 w-3" />}
            </button>
          )}
        </div>
        <div className="latest-headline-viewport min-w-0">
          <div id="latest-headline-track" className="latest-headline-track">
            <HeadlineList headlines={headlines} />
            {canRotate && <HeadlineList headlines={headlines} copy />}
          </div>
        </div>
      </div>
    </aside>
  )
}
