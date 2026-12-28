import Link from 'next/link'
import { FooterBadgeRail } from './FooterBadgeRail'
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
    href: 'https://submitaitools.org/aibeat-dev/',
    label: 'aibeat.dev',
    ariaLabel: 'View AIBeat on Submit AI Tools',
    src: 'https://submitaitools.org/static_submitaitools/images/submitaitools.png',
    width: 200,
    height: 60,
    tone: 'dark',
  },
  {
    href: 'https://startupfa.me/s/aibeat?utm_source=www.aibeat.dev',
    label: 'AIBeat - Featured on Startup Fame',
    src: 'https://startupfa.me/badges/featured-badge.webp',
    width: 171,
    height: 54,
    tone: 'light',
  },
  {
    href: 'https://www.scrolllaunch.com/products/aibeat?ref=badge',
    label: 'Featured on ScrollLaunch',
    src: 'https://www.scrolllaunch.com/api/badge/aibeat',
    width: 188,
    height: 48,
    tone: 'light',
  },
  {
    href: 'https://saascity.io',
    label: 'Featured on SaaSCity',
    src: 'https://saascity.io/badges/featured-dark.svg',
    width: 150,
    height: 54,
    tone: 'dark',
  },
  {
    href: 'https://auraplusplus.com/projects/aibeat',
    label: 'Featured on Aura++',
    title: 'View this project on Aura++',
    src: 'https://auraplusplus.com/images/badges/featured-on-light.svg',
    width: 150,
    height: 44,
    tone: 'light',
  },
  {
    href: 'https://twelve.tools',
    label: 'Featured on Twelve Tools',
    src: 'https://twelve.tools/badge3-white.svg',
    width: 148,
    height: 40,
    tone: 'light',
  },
  {
    href: 'https://confettisaas.com/saas/aibeat-dev?ref=badge',
    label: 'AIBeat on ConfettiSaaS',
    ariaLabel: 'View AIBeat on ConfettiSaaS',
    src: 'https://confettisaas.com/badge-light.svg',
    width: 250,
    height: 54,
    tone: 'light',
  },
  {
    href: 'https://www.aidirectori.es',
    label: 'AI Directories Badge',
    src: 'https://cdn.aidirectori.es/ai-tools/badges/dark-mode.png',
    width: 2206,
    height: 458,
    tone: 'dark',
  },
  {
    href: 'https://builtbyindies.com/products/aibeat?utm_source=badge&utm_medium=embed&utm_campaign=live',
    label: 'BuiltByIndies',
    src: 'https://builtbyindies.com/badge/9d2d2aac-ad9e-48d2-b3a9-008db34f2f2d.svg',
    width: 250,
    height: 60,
    tone: 'light',
  },
  {
    href: 'https://macapp.directory/apps/aibeat?ref=badge',
    label: 'Listed on macapp.directory',
    src: 'https://macapp.directory/badge/listed-light.svg',
    width: 208,
    height: 54,
    tone: 'light',
  },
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

        <FooterBadgeRail badges={FEATURED_BADGES} />

        <div className="mt-6 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 md:flex-row md:items-center md:justify-between">
          <span>(c) 2026 AIBeat.dev. Independent AI discovery and media.</span>
          <span>Sponsored placements and affiliate links are labeled where used.</span>
          <a href="mailto:info@aibeat.dev" className="transition hover:text-white">info@aibeat.dev</a>
        </div>
      </div>
    </footer>
  )
}
