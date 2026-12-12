import { ArticleDateLine } from '@/components/ui/ArticleDate'
import Link from 'next/link'
import { HomeToolSearch } from '@/components/ui/HomeToolSearch'
import { NewsImage } from '@/components/ui/NewsImage'
import type { Metadata } from 'next'
import { HOME_LANGUAGE_ALTERNATES } from '@/lib/home-locales'
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Compass, Megaphone, Newspaper, Rocket, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { TOOLS, getPopularTools, type Tool } from '@/lib/data'
import { getArticles } from '@/lib/articles'
import { NewsletterBox } from '@/components/ui/NewsletterBox'
import { BusinessHomepageTeaser } from '@/components/business/BusinessHomepageTeaser'
import { PUBLIC_ANALYTICS_EVENTS } from '@/lib/analytics'
import { LatestTools } from '@/components/ui/LatestTools'
import { PremiumToolCard } from '@/components/ui/PremiumToolCard'
import { latestPublishedTools } from '@/lib/latest-tools'
import TOOL_PUBLICATION_DATES from '@/data/tool-publication-dates.json'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'AIBeat - Discover AI Tools, Startups, Launches & AI News',
  description: 'Discover curated AI tools, emerging startups, product launches and important AI news. Find useful AI products by category, workflow and AIBeat Score.',
  alternates: { canonical: '/', languages: HOME_LANGUAGE_ALTERNATES },
}

const DISCOVERY_ITEMS = ['New today', 'Editor picks', 'Open source', 'Free tools', 'Product Hunt launches', 'Founder launches', 'AIBeat Daily']

const ORBIT_LINKS = [
  { label: 'Business', href: '/business', description: 'Work smarter', icon: BriefcaseBusiness, accent: 'text-violet-300', position: 'left-[8%] top-[8%]' },
  { label: 'News', href: '/news', description: 'Stay ahead', icon: Newspaper, accent: 'text-sky-300', position: 'right-0 top-[25%]' },
  { label: 'Launches', href: '/launches', description: 'Find what’s next', icon: Rocket, accent: 'text-amber-300', position: 'left-0 top-[43%]' },
  { label: 'Tools', href: '/directory', description: 'Discover your edge', icon: Compass, accent: 'text-cyan-300', position: 'right-0 top-[62%]' },
  { label: 'Spotlight', href: '/spotlight', description: 'Promote your tool', icon: Megaphone, accent: 'text-rose-300', position: 'left-[8%] top-[81%]' },
]

const WHY_AIBEAT = [
  {
    icon: Compass,
    title: 'Curated Discovery',
    body: 'Find useful AI products without browsing thousands of low-quality listings.',
  },
  {
    icon: ShieldCheck,
    title: 'AIBeat Score',
    body: 'Use a consistent product signal designed to make tool evaluation easier.',
  },
  {
    icon: Rocket,
    title: 'Launch Intelligence',
    body: 'Discover emerging products and startup launches before they become mainstream.',
  },
  {
    icon: Newspaper,
    title: 'AI Intelligence',
    body: 'Follow important AI developments with less noise and more practical context.',
  },
]

function categorySummary() {
  const categories = Array.from(new Set(TOOLS.map((tool) => tool.category)))
  return categories.map((category) => ({
    category,
    count: TOOLS.filter((tool) => tool.category === category).length,
    tools: TOOLS.filter((tool) => tool.category === category).slice(0, 3),
  }))
}

const HOMEPAGE_LOGOS: Partial<Record<string, string>> = {
  chatgpt: '/tool-logos/home-openai.png',
  'openai-api': '/tool-logos/home-openai.png',
  cursor: '/tool-logos/home-cursor.png',
  notion: '/tool-logos/home-notion.png',
}

function withHomepageLogo(tool: Tool): Tool {
  const logoUrl = HOMEPAGE_LOGOS[tool.slug]
  return logoUrl ? { ...tool, logoUrl } : tool
}

export default async function HomePage() {
  const articles = await getArticles()
  const asOf = Date.now()
  const popularTools = getPopularTools(5).map(withHomepageLogo)
  const latestTools = latestPublishedTools(TOOLS, TOOL_PUBLICATION_DATES, asOf, TOOLS.length).map(({ tool, date }) => {
    const { slug, name, tagline, category, logo, logoInitials, logoUrl } = withHomepageLogo(tool)
    return { tool: { slug, name, tagline, category, logo, logoInitials, logoUrl }, date }
  })
  const categories = categorySummary()
  const heroArticle = articles[0]
  const secondaryArticles = articles.slice(1, 4)
  const toolCount = TOOLS.length
  const categoryCount = categories.length
  const articleCount = articles.length

  return (
    <div className="dark-page overflow-hidden">
      <section className="relative border-b border-white/10">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-10 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="absolute right-0 top-24 h-72 w-72 rounded-full bg-purple-500/15 blur-3xl" />
        </div>

        <div className="site-shell grid items-center gap-10 py-12 sm:py-16 lg:min-h-[680px] lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-sm text-[var(--aibeat-link-accent)]">
              <Sparkles className="h-4 w-4" />
              Less noise. Better AI discovery.
            </div>

            <h1 className="display-hero mt-6 max-w-5xl text-balance text-white xl:text-wrap">
              Discover{' '}
              <span className="xl:block xl:whitespace-nowrap"><span className="gradient-text">Tomorrow&apos;s AI</span> Today</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 md:text-lg">
              Curated AI tools, verified launches and independent AI intelligence - helping you discover what is actually worth using.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/directory"
                data-analytics-event={PUBLIC_ANALYTICS_EVENTS.heroExploreTools}
                data-analytics-destination="/directory"
                className="gradient-button inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
              >
                Explore AI Tools
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/launches"
                data-analytics-event={PUBLIC_ANALYTICS_EVENTS.heroDiscoverLaunches}
                data-analytics-destination="/launches"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white transition hover:border-cyan-300/40"
              >
                Discover Launches
              </Link>
              <Link
                href="/submit"
                data-analytics-event={PUBLIC_ANALYTICS_EVENTS.heroSubmitProduct}
                data-analytics-destination="/submit"
                className="inline-flex items-center justify-center rounded-full px-2 py-3 text-sm font-semibold text-[var(--aibeat-link-accent)] transition-colors hover:text-[var(--aibeat-text)]"
              >
                Submit Your Product
              </Link>
            </div>

            <HomeToolSearch tools={TOOLS.map(({ name, slug, tagline, category, description }) => ({ name, slug, tagline, category, description }))} />

            <div className="mt-8 grid max-w-2xl grid-cols-3 gap-3">
              {[
                { value: toolCount, label: 'Tools indexed', href: '/directory' },
                { value: categoryCount, label: 'Categories', href: '/directory#directory-categories' },
                { value: articleCount, label: 'News updates', href: '/news' },
              ].map((stat) => (
                <Link key={stat.label} href={stat.href} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 transition hover:border-cyan-300/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200">
                  <div className="font-mono text-lg font-medium text-white sm:text-xl">{stat.value}</div>
                  <div className="mt-1 text-xs text-[var(--aibeat-text-secondary)]">{stat.label}</div>
                </Link>
              ))}
            </div>
          </div>

          <nav className="hero-discovery relative hidden min-h-[560px] lg:block" aria-label="Explore AIBeat">
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.03]" />
            <div aria-hidden="true" className="pointer-events-none hero-orbit absolute left-1/2 top-1/2 h-[22rem] w-[22rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-purple-300/15" />
            <div aria-hidden="true" className="pointer-events-none hero-core absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-300 p-px shadow-[0_0_120px_rgba(34,211,238,0.28)]">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-[#080A10]">
                <Zap className="h-16 w-16 text-cyan-200" />
              </div>
            </div>
            {ORBIT_LINKS.map(({ label, href, description, icon: Icon, accent, position }) => (
              <Link
                key={label}
                href={href}
                aria-label={`Explore ${label}`}
                className={`group absolute z-10 flex items-center gap-3 rounded-2xl border border-white/[0.14] bg-gradient-to-br from-[var(--aibeat-surface)] to-[var(--aibeat-bg-elevated)] p-3 shadow-[0_12px_32px_rgba(0,0,0,0.3)] backdrop-blur-xl transition duration-200 hover:border-cyan-200/40 hover:shadow-[0_12px_40px_rgba(34,211,238,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-4 focus-visible:ring-offset-[#080A10] motion-safe:hover:-translate-y-1 ${position}`}
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] ${accent}`}>
                  <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <span>
                  <span className="block text-sm font-semibold tracking-wide text-white">{label}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">{description}</span>
                </span>
                <ArrowUpRight aria-hidden="true" className="ml-1 h-3.5 w-3.5 text-slate-500 transition-colors group-hover:text-cyan-200 group-focus-visible:text-cyan-200" />
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <section className="overflow-hidden border-b border-white/10 py-4">
        <div className="site-shell flex flex-wrap gap-2">
          {DISCOVERY_ITEMS.map((item) => (
            <span key={item} className="rounded-full border border-white/10 bg-white/[0.035] px-4 py-2 text-sm text-slate-300">
              {item}
            </span>
          ))}
        </div>
      </section>

      <section id="popular-now" aria-labelledby="popular-now-heading" className="site-shell scroll-mt-24 py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 id="popular-now-heading" className="display-section text-white">Popular Now</h2>
            <p className="mt-3 max-w-2xl text-sm text-[var(--aibeat-text-secondary)]">AIBeat picks based on editorial scores, category fit, and free access. Not a live click ranking.</p>
          </div>
          <Link href="/ai-score" data-analytics-event={PUBLIC_ANALYTICS_EVENTS.aiScoreLearnMore} className="w-fit rounded-full border border-[var(--aibeat-border-strong)] px-4 py-2 text-sm font-semibold text-[var(--aibeat-link-accent)] hover:border-cyan-500">How AIBeat Score works</Link>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {popularTools.map((tool, index) => (
            <PremiumToolCard key={tool.slug} tool={tool} variant={index === 0 ? 'featured' : 'standard'} showSave={false} />
          ))}
        </div>
      </section>

      {heroArticle && (
        <section className="border-y border-white/10 bg-white/[0.025] py-20">
          <div className="site-shell">
            <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-200">AI News</p>
                <h2 className="mt-3 display-section text-white">Editorial signal for the AI industry</h2>
              </div>
              <Link href="/news" className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 hover:border-cyan-300/40">Read the Latest AI News</Link>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <Link href={`/news/${heroArticle.slug}`} className="premium-card p-6">
                <NewsImage src={heroArticle.coverImageUrl} title={heroArticle.title} alt={heroArticle.coverImageAlt} width={heroArticle.coverImageWidth} height={heroArticle.coverImageHeight} />
                <span className="rounded-full bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100">{heroArticle.category}</span>
                <h3 className="mt-6 text-3xl font-black leading-tight text-white md:text-5xl">{heroArticle.title}</h3>
                <p className="mt-5 max-w-2xl text-base leading-7 text-slate-400">{heroArticle.deck}</p>
                <div className="mt-6 text-xs text-slate-500">{heroArticle.author} · <ArticleDateLine value={heroArticle.publishedAt} readTime={heroArticle.readTime} /></div>
              </Link>
              <div className="grid gap-4">
                {secondaryArticles.map((article) => (
                  <Link key={article.slug} href={`/news/${article.slug}`} className="premium-card flex items-start gap-4 p-5">
                    <NewsImage src={article.coverImageUrl} title={article.title} thumbnail />
                    <div className="min-w-0">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{article.category}</div>
                    <h3 className="mt-3 text-lg font-semibold leading-snug text-white">{article.title}</h3>
                    <div className="mt-3 text-xs text-slate-500"><ArticleDateLine value={article.publishedAt} readTime={article.readTime} /></div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <LatestTools entries={latestTools} asOf={asOf} />

      <section id="submit-and-spotlight" aria-labelledby="submit-and-spotlight-heading" className="site-shell py-16">
        <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.025] p-6 md:p-10">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-200">For Founders</p>
              <h2 id="submit-and-spotlight-heading" className="mt-3 display-section text-white">Launching an AI product?</h2>
              <p className="mt-4 text-slate-400">Reach people actively searching for new AI tools, products, and solutions.</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link href="/submit" className="gradient-button inline-flex items-center justify-center rounded-full px-5 py-3 text-sm font-semibold">List for Free</Link>
                <Link href="/spotlight" className="inline-flex items-center justify-center rounded-full border border-white/10 px-5 py-3 text-sm font-semibold text-white">Explore Spotlight</Link>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ['Free listing', 'Standard directory consideration with basic product context.', '/submit'],
                ['Featured placement', 'Priority review and short category-page placement when approved.', '/spotlight'],
                ['Spotlight Pro', 'Premium listed visibility with deeper product context and disclosure.', '/spotlight'],
                ['Custom campaigns', 'Launch, newsletter, article, or partner opportunities scoped separately.', '/for-founders'],
              ].map(([title, body, href]) => (
                <Link key={title} href={href} className="premium-card p-5">
                  <h3 className="text-lg font-semibold text-white">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-400">{body}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="site-shell py-20">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-200">Category Discovery</p>
          <h2 className="mt-3 display-section text-white">Browse AI by workflow</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {categories.slice(0, 12).map((item, index) => (
            <Link key={item.category} href={`/directory?category=${encodeURIComponent(item.category)}`} className="premium-card group p-5">
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-white/[0.06] p-3 text-cyan-200">
                  {index % 3 === 0 ? <Sparkles className="h-5 w-5" /> : index % 3 === 1 ? <Rocket className="h-5 w-5" /> : <Newspaper className="h-5 w-5" />}
                </span>
                <span className="text-xs text-slate-500">{item.count} tools</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-white">{item.category}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">Explore tools for {item.category.toLowerCase()} workflows, teams, and use cases.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {item.tools.map((tool) => (
                  <span key={tool.slug} className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] text-slate-400">{tool.name}</span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="site-shell py-20">
        <div className="mb-10 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-200">Why AIBeat?</p>
          <h2 className="mt-3 display-section text-white">AI discovery with stronger editorial signal</h2>
          <p className="mt-4 text-slate-400">
            AIBeat is built for people who want useful products, relevant launches, and important AI developments without endless directory noise.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {WHY_AIBEAT.map(({ icon: Icon, title, body }) => (
            <article key={title} className="premium-card p-5">
              <Icon className="h-5 w-5 text-cyan-200" />
              <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-400">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="site-shell grid gap-6 py-20 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="premium-card p-6 md:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-200">AIBeat Daily</p>
          <h2 className="display-section mt-3 text-white">The most useful AI developments, delivered clearly.</h2>
          <p className="mt-4 text-slate-400">Get selected AI tools, important launches, and industry news without spending hours searching.</p>
          <div className="mt-6">
            <NewsletterBox dark />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {['Essential AI story', 'Tool worth trying', 'Startup to watch', 'Practical workflow'].map((item) => (
            <div key={item} className="premium-card p-5">
              <div className="text-xs uppercase tracking-[0.2em] text-slate-500">{item}</div>
              <p className="mt-4 text-sm leading-6 text-slate-300">Curated into AIBeat Daily when there is useful, relevant context to share.</p>
            </div>
          ))}
        </div>
      </section>

      <BusinessHomepageTeaser />
    </div>
  )
}
