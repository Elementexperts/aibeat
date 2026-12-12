import Link from 'next/link'
import { Rocket } from 'lucide-react'
import { CommandSearch } from './CommandSearch'
import { MobileNavigation } from './MobileNavigation'
import { ThemeViewToggle } from './ThemeViewToggle'

const NAV_LINKS = [
  { label: 'Discover', href: '/directory' },
  { label: 'Launches', href: '/launches' },
  { label: 'News', href: '/news' },
  { label: 'Compare', href: '/compare' },
  { label: 'For Founders', href: '/for-founders' },
  { label: 'Newsletter', href: '/newsletter' },
] as const

export function Navbar() {
  return (
    <nav aria-label="Main navigation" className="sticky top-0 z-40 border-b border-[var(--aibeat-border)] bg-[var(--aibeat-bg-elevated)]">
      <div className="site-shell flex min-h-[58px] items-center justify-between gap-2 sm:min-h-[64px] lg:gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-1.5 sm:gap-2" aria-label="AIBeat home">
          <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-xs font-black text-black ring-1 ring-slate-950/15 sm:h-9 sm:w-9">AI</span>
          <span className="text-lg font-black tracking-tight text-[var(--aibeat-text)] sm:text-xl">AIBeat</span>
        </Link>

        <ul className="hidden items-center lg:flex lg:gap-0.5 xl:gap-1">
          {NAV_LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className="block whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--aibeat-text-secondary)] transition-colors hover:bg-[var(--aibeat-card)] hover:text-[var(--aibeat-text)] xl:px-3">
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <CommandSearch />
          <ThemeViewToggle />
          <Link href="/launch" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-cyan-300 px-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-200 sm:px-3.5">
            <Rocket aria-hidden="true" className="hidden h-4 w-4 sm:block" />
            Launch
          </Link>
          <MobileNavigation items={NAV_LINKS} />
        </div>
      </div>
    </nav>
  )
}
