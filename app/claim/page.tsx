import type { Metadata } from 'next'
import Link from 'next/link'
import { TOOLS } from '@/lib/data'
import { ListingWorkspace } from './ListingWorkspace'

export const metadata: Metadata = {
  alternates: { canonical: '/claim' },
  title: 'Claim or Update an AIBeat Listing',
  description: 'Find a published AIBeat listing and request manual ownership review or a correction.',
}

export default function ClaimPage() {
  const listings = TOOLS.map(({ slug, name, category }) => ({ slug, name, category }))
  return (
    <div className="dark-page">
      <section className="site-shell py-16 md:py-20">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-200">Founder listing workspace</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-black leading-tight text-white md:text-6xl">Claim or update a listing</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">Find your public page and ask AIBeat to review ownership or correct listing information. There is no account sign-in or instant edit access on this page.</p>

        <ListingWorkspace listings={listings} />

        <div className="mt-8 grid max-w-4xl gap-4 sm:grid-cols-2">
          <section className="premium-card p-5">
            <h2 className="text-lg font-bold text-white">Already submitted a tool?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">Reply to your submission confirmation if you have one. Otherwise, email <a href="mailto:info@aibeat.dev" className="text-cyan-200 underline">info@aibeat.dev</a> from the address you submitted with. Include the tool name and official website so the team can find your request.</p>
          </section>
          <section className="premium-card p-5">
            <h2 className="text-lg font-bold text-white">New to AIBeat?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">If you haven’t submitted this product yet, use <Link href="/submit" className="text-cyan-200 underline">Submit a Tool</Link>. Free submissions still go through editorial review.</p>
          </section>
        </div>
      </section>
    </div>
  )
}
