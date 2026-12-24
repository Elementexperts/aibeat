'use client'

import { useState } from 'react'
import { Pause, Play } from 'lucide-react'

type Badge = {
  href: string
  label: string
  ariaLabel?: string
  title?: string
  src: string
  width: number
  height: number
  tone: string
  nofollow?: boolean
}

function BadgeGroup({ badges, copy = false }: { badges: Badge[]; copy?: boolean }) {
  return (
    <ul
      aria-hidden={copy || undefined}
      aria-labelledby={copy ? undefined : 'footer-featured-in'}
      className={`flex shrink-0 flex-nowrap items-center gap-2 pr-2 ${copy ? 'footer-badge-copy' : ''}`}
    >
      {badges.map((badge) => (
        <li key={badge.href} className="w-32 shrink-0">
          <a
            href={badge.href}
            title={badge.title}
            aria-label={copy ? undefined : badge.ariaLabel}
            target="_blank"
            rel={badge.nofollow ? 'nofollow noopener noreferrer' : 'noopener noreferrer'}
            tabIndex={copy ? -1 : undefined}
            onPointerDown={copy ? (event) => { if (event.pointerType === 'mouse') event.preventDefault() } : undefined}
            className={`flex h-12 w-full items-center justify-center rounded-xl border border-white/10 px-2 transition-colors hover:border-cyan-300/40 focus-visible:border-cyan-300/60 ${badge.tone === 'dark' ? 'bg-[#0d0f14]' : 'bg-white'}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={badge.src}
              alt={copy ? '' : badge.label}
              width={badge.width}
              height={badge.height}
              loading="lazy"
              decoding="async"
              className="max-h-8 w-auto max-w-full object-contain"
            />
          </a>
        </li>
      ))}
    </ul>
  )
}

export function FooterBadgeRail({ badges }: { badges: Badge[] }) {
  const [paused, setPaused] = useState(false)

  return (
    <section id="featured-in" aria-labelledby="footer-featured-in" className="mt-10 scroll-mt-24 border-y border-[var(--aibeat-border)] py-4">
      <div className="mb-3 flex items-center gap-3">
        <h2 id="footer-featured-in" className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--aibeat-text-secondary)]">Featured in</h2>
        <span aria-hidden="true" className="h-px flex-1 bg-[var(--aibeat-border)]" />
        <button
          type="button"
          onClick={() => setPaused(value => !value)}
          aria-controls="footer-badge-track"
          aria-label={paused ? 'Resume partner badge rotation' : 'Pause partner badge rotation'}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--aibeat-border-strong)] px-2.5 text-xs text-[var(--aibeat-text-secondary)] hover:text-[var(--aibeat-text)] motion-reduce:hidden"
        >
          {paused ? <Play aria-hidden="true" className="h-3.5 w-3.5" /> : <Pause aria-hidden="true" className="h-3.5 w-3.5" />}
          {paused ? 'Resume' : 'Pause'}
        </button>
      </div>
      <div
        className="footer-badge-viewport min-w-0 rounded-xl"
        data-paused={paused}
        role="group"
        aria-label="Partner badges"
        tabIndex={0}
      >
        <div id="footer-badge-track" className="footer-badge-track flex w-max">
          <BadgeGroup badges={badges} />
          <BadgeGroup badges={badges} copy />
        </div>
      </div>
    </section>
  )
}
