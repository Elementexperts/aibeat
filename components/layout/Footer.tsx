import Link from 'next/link'
import { SubscribeForm } from '@/components/subscribe/SubscribeForm'

const FOOTER_GROUPS = [
  {
    title: 'Discover',
    links: [
      { label: 'AI Tools', href: '/tools' },
      { label: 'Directory', href: '/directory' },
      { label: 'Categories', href: '/categories' },
      { label: 'AIBeat Score', href: '/ai-score' },
      { label: 'Launches', href: '/launches' },
      { label: 'Free Tools', href: '/free-tools' },
      { label: 'AIBeat Business', href: '/business' },
      { label: 'AI Spend Calculator', href: '/business/ai-spend-calculator' },
    ],
  },
  {
    title: 'Read',
    links: [
      { label: 'AI News', href: '/news' },
      { label: 'Newsletter', href: '/newsletter' },
      { label: 'Compare Tools', href: '/compare' },
      { label: 'Affiliate Disclosure', href: '/affiliate-disclosure' },
    ],
  },
  {
    title: 'For Founders',
    links: [
      { label: 'Founder Services', href: '/for-founders' },
      { label: 'Submit a Tool', href: '/submit' },
      { label: 'Launch on AIBeat', href: '/launch' },
      { label: 'Spotlight', href: '/spotlight' },
      { label: 'Advertise', href: '/advertise' },
      { label: 'Claim a Listing', href: '/claim' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Partners', href: '/partners' },
      { label: 'Privacy', href: '/privacy' },
    ],
  },
]

const FEATURED_BADGES = [
  {
    href: 'https://peerpush.com/p/aibeat',
    label: 'AIBeat on PeerPush',
    src: 'https://peerpush.com/p/aibeat/badge.png',
    width: 230,
    height: 65,
    tone: 'light',
  },
  {
    href: 'https://www.truetier.app/upvote/aibeat-dev?via=badge',
    label: 'Checked daily by TrueTier',
    src: 'https://www.truetier.app/badge.php?s=aibeat-dev&style=bar&theme=dark',
    width: 306,
    height: 52,
    tone: 'dark',
  },
  {
    href: 'https://launchbuff.com/products/aibeat-dev-1fg0lx',
    label: 'Featured on LaunchBuff',
    src: 'https://launchbuff.com/badge-featured-dark.svg',
    width: 256,
    height: 80,
    tone: 'dark',
  },
  {
    href: 'https://launchnest.io/p/aibeat',
    label: 'AIBEAT on LaunchNest',
    src: 'https://launchnest.io/badge/aibeat.svg?variant=listed',
    width: 220,
    height: 56,
    tone: 'light',
  },
  {
    href: 'https://daniellaunches.com',
    label: 'Featured on DanielLaunches',
    src: 'https://daniellaunches.com/badge-light.svg',
    width: 170,
    height: 37,
    tone: 'light',
  },
  {
    href: 'https://launchstag.com',
    label: 'Featured on Launchstag',
    src: 'https://launchstag.com/badge-light.svg',
    width: 150,
    height: 47,
    tone: 'light',
  },
  {
    href: 'https://findly.tools/aibeat?utm_source=aibeat',
    label: 'Featured on Findly.tools',
    src: 'https://findly.tools/badges/findly-tools-badge-light.svg',
    width: 150,
    height: 47,
    tone: 'light',
  },
  {
    href: 'https://startupbase.io/products/aibeat?utm_source=startupbase&utm_medium=badge&utm_campaign=launch-badge-neutral',
    label: 'Launched on StartupBase',
    src: 'https://statics.startupbase.io/site/badges/launched-on-sb-neutral.svg',
    width: 180,
    height: 55,
    tone: 'light',
  },
  {
    href: 'https://thelaunchdirectory.com/launch/aibeat',
    label: 'Listed on The Launch Directory',
    src: 'https://thelaunchdirectory.com/badge/aibeat.svg?kind=listed&shape=standard&mode=light&size=m&v=2',
    width: 250,
    height: 54,
    tone: 'light',
    nofollow: true,
  },
  {
    href: 'https://sellwithboost.com',
    label: 'Listed on Sell With boost',
    src: 'https://sellwithboost.com/badge/listing-dark.svg',
    width: 150,
    height: 40,
    tone: 'dark',
  },
]

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#07080B]">
      <div className="site-shell py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-sm font-black text-black">AI</span>
              <span>
                <span className="block text-2xl font-black text-white">AIBeat</span>
                <span className="block text-xs uppercase tracking-[0.22em] text-slate-500">Discover Tomorrow&apos;s AI Today</span>
              </span>
            </Link>

            <p className="mt-5 max-w-xl text-sm leading-7 text-slate-400">
              A modern platform for discovering AI tools, following important AI developments, exploring startup launches, and helping AI founders reach the right audience.
            </p>

            <div className="mt-6 max-w-md rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <div className="text-sm font-semibold text-white">AIBeat Daily</div>
              <p className="mt-1 text-xs text-slate-500">Selected AI tools, launches, and industry news. No noise. Unsubscribe anytime.</p>
              <SubscribeForm dark buttonLabel="Join Free" className="mt-4 [&_button]:rounded-full [&_input]:rounded-l-full [&_input]:border-white/10 [&_button]:px-4" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {FOOTER_GROUPS.map((group) => (
              <div key={group.title}>
                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{group.title}</div>
                <div className="mt-4 space-y-3">
                  {group.links.map((link) => (
                    <Link key={link.href} href={link.href} className="block text-sm text-slate-400 transition hover:text-white">
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <section id="featured-in" aria-labelledby="footer-featured-in" className="mt-10 scroll-mt-24 border-y border-[var(--aibeat-border)] py-4">
          <div className="mb-3 flex items-center gap-3">
            <h2 id="footer-featured-in" className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--aibeat-text-secondary)]">Featured in</h2>
            <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-5" aria-labelledby="footer-featured-in">
            {FEATURED_BADGES.map((badge) => (
              <li key={badge.href} className="min-w-0">
                <a
                  href={badge.href}
                  target="_blank"
                  rel={badge.nofollow ? 'nofollow noopener noreferrer' : 'noopener noreferrer'}
                  className={`flex h-12 w-full items-center justify-center rounded-xl border border-white/10 px-2 transition-colors hover:border-cyan-300/40 focus-visible:border-cyan-300/60 ${
                    badge.tone === 'dark' ? 'bg-[#0d0f14]' : 'bg-white'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={badge.src}
                    alt={badge.label}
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
        </section>

        <div className="mt-6 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 md:flex-row md:items-center md:justify-between">
          <span>(c) 2026 AIBeat.dev. Independent AI discovery and media.</span>
          <span>Sponsored placements and affiliate links are labeled where used.</span>
          <a href="mailto:info@aibeat.dev" className="transition hover:text-white">info@aibeat.dev</a>
        </div>
      </div>
    </footer>
  )
}
