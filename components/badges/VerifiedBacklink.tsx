'use client'

import { useEffect, useState } from 'react'
import { BadgeCheck } from 'lucide-react'

let pending: Promise<Set<string>> | undefined
let expires = 0

function loadBadges() {
  if (!pending || Date.now() >= expires) {
    expires = Date.now() + 60_000
    pending = fetch('/api/verified-backlinks')
      .then(async response => new Set<string>(response.ok ? await response.json() : []))
      .catch(() => new Set<string>())
  }
  return pending
}

export function VerifiedBacklink({ slug }: { slug: string }) {
  const [verified, setVerified] = useState<Set<string>>()
  useEffect(() => {
    let active = true
    void loadBadges().then(result => { if (active) setVerified(result) })
    return () => { active = false }
  }, [])
  if (!verified?.has(slug)) return null
  return (
    <span title="AIBeat confirmed a link on this product’s site at submission. This is not an endorsement."
      className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-900">
      <BadgeCheck aria-hidden="true" size={14} /> Backlink verified
    </span>
  )
}
