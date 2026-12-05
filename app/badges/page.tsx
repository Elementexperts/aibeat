import type { Metadata } from 'next'
import Link from 'next/link'
import { TOOLS } from '@/lib/data'
import { BadgePicker } from '@/components/badges/BadgePicker'
export const metadata: Metadata = { title: 'AIBeat listing badges', description: 'Choose a badge for your published AIBeat listing.', robots: { index: false, follow: true }, alternates: { canonical: 'https://www.aibeat.dev/badges' } }
export default function BadgesPage({ searchParams }: { searchParams: { tool?: string } }) {
  const listings = TOOLS.map(({ slug, name }) => ({ slug, name })).sort((a,b) => a.name.localeCompare(b.name))
  return <div className="editorial-page mx-auto max-w-6xl px-6 py-10"><Link href="/directory" className="text-sm underline">← Back to the directory</Link><p className="mt-8 text-sm uppercase tracking-widest">For the builders behind the listing</p><h1 className="my-4 font-serif text-4xl">A small badge. A clear connection.</h1><p className="mb-8 max-w-2xl text-sm leading-7">Show visitors where to find your product on AIBeat. Choose a design that fits your site, then copy a ready-to-use embed.</p><BadgePicker listings={listings} initialSlug={searchParams.tool} /></div>
}

