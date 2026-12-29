'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { findPublicFounderListings, founderListingRequestHref, type FounderPublicListing } from '@/lib/founder-listing-workspace'

export function ListingWorkspace({ listings }: { listings: readonly FounderPublicListing[] }) {
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState<string | null>(null)
  const [selected, setSelected] = useState<FounderPublicListing>()
  const results = search === null ? [] : findPublicFounderListings(listings, search)
  const requestClaim = selected && founderListingRequestHref(selected, 'claim')
  const requestCorrection = selected && founderListingRequestHref(selected, 'correction')

  function searchListings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    const matches = findPublicFounderListings(listings, term)
    setSearch(term || null)
    setSelected(matches.length === 1 ? matches[0] : undefined)
  }

  return (
    <section className="premium-card mt-8 max-w-4xl p-5 sm:p-8" aria-labelledby="find-listing">
      <h2 id="find-listing" className="text-2xl font-bold text-white">Find a published listing</h2>
      <form className="mt-5" onSubmit={searchListings}>
        <label className="block text-sm font-semibold text-white" htmlFor="listing-query">Tool name, slug, or AIBeat listing URL</label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input id="listing-query" className="min-w-0 flex-1 rounded-xl border border-white/30 bg-slate-950 p-3 text-white placeholder:text-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300" type="search" value={query} maxLength={240} onChange={event => {setQuery(event.target.value); setSearch(null); setSelected(undefined)}} required placeholder="e.g. Notion" aria-describedby="listing-search-help" />
          <button className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300" type="submit">Find listing</button>
        </div>
        <p id="listing-search-help" className="mt-2 text-sm text-slate-300">Search public pages only. Don’t enter an email or private details.</p>
      </form>

      <p role="status" className="mt-4 text-sm text-slate-300">
        {search !== null && (results.length === 0 ? 'No public listing found. This does not tell you whether a submission is pending.' : results.length === 1 ? 'One public listing found.' : `Showing ${results.length} public matches. Choose your tool or enter the exact AIBeat listing URL.`)}
      </p>

      {results.length > 1 && (
        <ul className="mt-2 grid gap-2">
          {results.map(listing => (
            <li key={listing.slug}>
              <button type="button" aria-pressed={selected?.slug === listing.slug} className="w-full rounded-lg border border-white/20 px-3 py-2 text-left text-sm font-semibold text-white aria-pressed:border-cyan-200" onClick={() => setSelected(listing)}>{listing.name} <span className="font-normal text-slate-300">· {listing.category}</span></button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <div className="mt-5 rounded-xl border border-white/20 p-4 sm:p-5" aria-labelledby="selected-listing">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-200">Published · public listing</p>
          <h3 id="selected-listing" className="mt-2 break-words text-xl font-bold text-white">{selected.name}</h3>
          <p className="mt-2 text-sm text-slate-300">Publication is not proof of ownership. AIBeat reviews ownership and changes manually; this page does not show private claim or submission status.</p>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3">
            <Link href={`/tools/${selected.slug}`} className="text-sm font-semibold text-cyan-200 underline underline-offset-4">View public listing</Link>
            {requestClaim && <a href={requestClaim} className="text-sm font-semibold text-cyan-200 underline underline-offset-4">Request ownership review by email</a>}
            {requestCorrection && <a href={requestCorrection} className="text-sm font-semibold text-cyan-200 underline underline-offset-4">Suggest a correction by email</a>}
          </div>
          <p className="mt-4 text-sm text-slate-300">Email links open a draft in your email app. Send it from your product’s domain email if possible. Nothing is sent automatically.</p>
        </div>
      )}
    </section>
  )
}
