import type { ReactNode } from 'react'
import Link from 'next/link'
import { Mail, ShieldCheck } from 'lucide-react'
import { SubmissionPricingCards } from './SubmissionPricingCards'

export function SpotlightPackages({ id, children }: { id: string; children?: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-y border-white/10 bg-white/[0.025] py-12 md:py-16">
      <div className="site-shell">
        <div className="mb-8 max-w-3xl md:mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">Paid Spotlight</p>
          <h2 id={`${id}-title`} className="mt-3 text-balance text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
            Simple one-time packages for AI product visibility
          </h2>
          <p className="mt-3 text-base leading-7 text-slate-300">
            Pick a one-time option for faster review, category visibility, or richer launch details—no recurring subscriptions.
          </p>
          <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-400">
            <Mail aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-cyan-200" />
            <span>AIBeat helps AI builders and founders discover tools through its directory and <Link href="/newsletter" className="font-semibold text-cyan-200 underline underline-offset-4">daily newsletter</Link>.</span>
          </p>
        </div>
        <SubmissionPricingCards />
        <p className="mt-6 flex items-start gap-2 text-sm leading-6 text-slate-400">
          <ShieldCheck aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-cyan-200" />
          <span>All listings are subject to editorial review and ongoing listing standards. Promotional or sponsored labels apply where relevant. Paid packages can speed up review or add visibility, but don’t guarantee approval, rankings, traffic, leads, or coverage, and don’t confer Verified status.</span>
        </p>
        {children}
      </div>
    </section>
  )
}
