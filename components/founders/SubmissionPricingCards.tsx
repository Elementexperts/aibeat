'use client'

import Link from 'next/link'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { getPaidSubmissionPlans } from '@/data/founder-services'
import { founderEventForPlan } from '@/lib/analytics'

export function SubmissionPricingCards() {
  const plans = getPaidSubmissionPlans()

  return (
    <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
      {plans.map((plan) => {
        const featured = plan.recommended

        return (
          <article
            key={plan.id}
            data-plan-id={plan.id}
            className={`relative flex h-full flex-col rounded-3xl border p-5 sm:p-6 ${featured
              ? 'border-cyan-500 bg-[var(--aibeat-bg-elevated)] ring-1 ring-cyan-500/30 shadow-[0_12px_36px_rgba(8,145,178,0.14)] lg:-translate-y-1'
              : 'border-[var(--aibeat-border-strong)] bg-[var(--aibeat-card)]'}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <h3 className="text-lg font-bold tracking-tight text-white md:text-xl">{plan.name}</h3>
              {plan.badge && (
                <span className="rounded-full bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-100">
                  {plan.badge}
                </span>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-4xl font-black tracking-tight text-white tabular-nums">{plan.priceLabel.replace(' one time', '')}</span>
              <span className="text-xs font-semibold text-slate-400">One-time</span>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300 lg:min-h-[4.5rem]">{plan.shortDescription}</p>

            <ul className="mt-4 flex-1 space-y-2.5 border-t border-[var(--aibeat-border)] pt-5">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-sm leading-5 text-slate-300">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-cyan-200" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {plan.turnaround && <p className="mt-5 text-xs font-medium leading-5 text-slate-400">Est. review: {plan.turnaround}</p>}

            <Link
              href={`/submit?plan=${encodeURIComponent(plan.id)}#submission-form`}
              onClick={(event) => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

                const url = new URL(window.location.href)
                if (url.pathname !== '/submit') return

                // Keep an in-progress submission mounted when choosing a card on /submit.
                event.preventDefault()
                url.searchParams.set('plan', plan.id)
                url.hash = 'submission-form'
                window.history.pushState(null, '', url)
                const form = document.getElementById('submission-form')
                form?.scrollIntoView()
                form?.querySelector('select')?.focus({ preventScroll: true })
              }}
              data-plan-id={plan.id}
              data-founder-event={founderEventForPlan(plan.id)}
              className={`mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border px-3 py-3 text-center text-sm font-bold leading-5 transition-colors ${featured
                ? 'border-cyan-400 bg-cyan-300 text-slate-950 hover:bg-cyan-200'
                : 'border-[var(--aibeat-border-strong)] bg-[var(--aibeat-surface)] text-white hover:border-cyan-500 hover:bg-cyan-500/[0.14]'}`}
            >
              {plan.ctaLabel}
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
            </Link>
          </article>
        )
      })}
    </div>
  )
}
