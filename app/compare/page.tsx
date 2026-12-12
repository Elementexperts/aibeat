import Link from 'next/link'
import { TRENDING } from '@/lib/data'
import { COMPARISONS } from '@/lib/comparisons'
import { ArticleDate } from '@/components/ui/ArticleDate'
import type { Metadata } from 'next'
import { ToolLogo } from '@/components/ui/ToolLogo'
import { SubscribeForm } from '@/components/subscribe/SubscribeForm'

export const metadata: Metadata = {
  alternates: { canonical: '/compare' },
  title: 'AI Tool Comparisons — AIBeat.dev',
  description: "Compare AI tools side by side with feature breakdowns, pricing tables, strengths, and limitations. Find alternatives that fit your workflow and budget.",
}

export default function ComparePage() {
  return (
    <div className="editorial-page max-w-5xl mx-auto px-0 border-x border-border">

      {/* PAGE HEADER */}
      <div className="px-6 py-5 border-b-2 border-ink flex items-end justify-between">
        <div>
          <div className="font-mono text-[10px] text-ink-4 uppercase tracking-widest mb-1">
            <Link href="/" className="hover:text-beat-red">Home</Link>
            <span className="mx-1">/</span>
            <span>Compare</span>
          </div>
          <h1 className="font-serif text-3xl font-bold text-ink">Head-to-Head Comparisons</h1>
        </div>
        <p className="text-xs text-ink-3 max-w-xs text-right hidden md:block">
          Compare workflows, plan limits, and practical tradeoffs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_300px]">

        {/* LEFT — COMPARISONS LIST */}
        <div className="border-r border-border">
          <div className="px-6 pt-5 pb-3">
            <div className="section-label">All {COMPARISONS.length} comparisons</div>
          </div>

          {COMPARISONS.map((comp, i) => (
            <Link key={comp.slug} href={`/compare/${comp.slug}`}>
              <div className="flex gap-3 px-5 py-4 border-t border-border card-hover">
                <span className="font-mono text-lg font-medium text-ink-4 min-w-[28px] leading-tight">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  {/* Tool logos inline */}
                  <div className="flex items-center gap-2 mb-2">
                    <ToolLogo tool={comp.toolA} className="w-6 h-6 rounded text-[10px]" imageClassName="p-1" />
                    <span className="font-mono text-[10px] text-ink-4">vs</span>
                    <ToolLogo tool={comp.toolB} className="w-6 h-6 rounded text-[10px]" imageClassName="p-1" />
                    <span className="font-mono text-[10px] text-ink-3 ml-0.5">
                      {comp.toolA.name} vs {comp.toolB.name}
                    </span>
                  </div>
                  <h2 className="headline-md hover:text-beat-red transition-colors mb-1.5">
                    {comp.title}
                  </h2>
                  <p className="text-xs text-ink-3 leading-relaxed mb-2 line-clamp-1">{comp.deck}</p>
                  <div className="font-mono text-[10px] text-ink-4"><ArticleDate value={comp.publishedAt} /></div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* RIGHT SIDEBAR */}
        <div>
          {/* Newsletter */}
          <div className="bg-ink p-5 text-white">
            <h3 className="font-serif text-xl font-bold mb-1.5 leading-tight">
              The AI Beat.<br />Daily.
            </h3>
            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              Join founders and freelancers getting AI news and tool picks. Free.
            </p>
            <SubscribeForm dark buttonLabel="Get the daily brief →" className="[&_div]:flex-col [&_div]:gap-2 [&_button]:w-full [&_input]:w-full" />
            <p className="font-mono text-[10px] text-slate-300 mt-2">Free. No spam. Unsubscribe anytime.</p>
          </div>

          {/* Trending */}
          <div className="p-4 border-b border-border">
            <div className="section-label">Trending searches</div>
            {TRENDING.map((item, i) => (
              <Link key={i} href={item.href}>
                <div className="flex items-center gap-2 py-1.5 border-b border-border last:border-0 card-hover text-xs">
                  <span className="font-mono text-[10px] text-ink-4 min-w-[16px]">{i + 1}</span>
                  <span className="flex-1 text-ink-2 leading-snug">{item.query}</span>
                  <span className={`font-mono text-[10px] font-medium ${item.change === 'BREAKOUT' ? 'text-beat-red' : 'text-beat-green'}`}>
                    {item.change}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Request a comparison */}
          <div className="p-5">
            <div className="section-label">Request a comparison</div>
            <p className="text-xs text-ink-3 mb-4 leading-relaxed">
              Can&apos;t find the matchup you need? Tell us what to compare next.
            </p>
            <Link
              href="/submit"
              className="font-mono text-[11px] text-white bg-ink px-4 py-2.5 hover:bg-beat-red transition-colors block text-center"
            >
              Request a comparison →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
