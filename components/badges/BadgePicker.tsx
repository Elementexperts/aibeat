'use client'

import { useState } from 'react'
import { BADGE_VARIANTS, badgeAssetPath, badgeEmbed, type BadgeVariant, type BadgeFormat } from '@/lib/aibeat-badges'
import styles from './BadgePicker.module.css'

type Listing = { slug: string; name: string }
export function BadgePicker({ listings, initialSlug = '' }: { listings: Listing[]; initialSlug?: string }) {
  const [slug, setSlug] = useState(listings.some(t => t.slug === initialSlug) ? initialSlug : '')
  const [variant, setVariant] = useState<BadgeVariant>('premium')
  const [format, setFormat] = useState<BadgeFormat>('svg')
  const [surface, setSurface] = useState<'dark' | 'light'>('dark')
  const [message, setMessage] = useState('')
  const [pageUrl, setPageUrl] = useState('')
  const [checking, setChecking] = useState(false)
  const selected = listings.find(t => t.slug === slug)
  const snippet = selected ? badgeEmbed(selected.slug, variant, format) : ''
  function reset() { setMessage('') }
  async function copy() {
    try { await navigator.clipboard.writeText(snippet); setMessage('HTML copied. Paste it into your website’s HTML block.') }
    catch { setMessage('Clipboard access is unavailable. Select and copy the HTML below manually.') }
  }
  async function verify() {
    setChecking(true); reset()
    try {
      const response = await fetch('/api/submissions/verify-aibeat-link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ listingSlug: slug, verificationPageUrl: pageUrl, verificationMethod: 'badge' }) })
      const result = await response.json()
      setMessage(result.ok ? 'Badge link found. This checks installation only; it is not a product verification award.' : result.reason || 'We could not confirm this badge. Check the public page and listing link, then try again.')
    } catch { setMessage('The installation check is unavailable. Please try again later; your listing is unaffected.') }
    finally { setChecking(false) }
  }
  return <section className={styles.picker} aria-label="AIBeat badge designer">
    <div className={styles.top}>
      <label className={styles.field}>Your published listing
        <select value={slug} onChange={e => { setSlug(e.target.value); setPageUrl(''); reset() }} disabled={checking}>
          <option value="">Choose a listing</option>
          {listings.map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}
        </select>
      </label>
      <label className={styles.field}>Preview background
        <select value={surface} onChange={e => setSurface(e.target.value as 'dark' | 'light')}><option value="dark">Dark</option><option value="light">Light</option></select>
      </label>
    </div>
    <fieldset className={styles.designs}>
      <legend>1. Choose your design</legend>
      <div className={styles.grid}>{BADGE_VARIANTS.map(v => <label key={v.id} className={styles.card}>
        <span className={styles.choice}><input type="radio" name="badge-design" value={v.id} checked={variant === v.id} onChange={() => { setVariant(v.id); reset() }} />{v.label}<span>{v.width} × {v.height}</span></span>
        <span className={styles.preview} data-surface={surface}>
          {/* Static SVG is the actual downloadable embed asset. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={badgeAssetPath(v.id, 'svg')} width={v.width} height={v.height} alt={`${v.label}: Listed on AIBeat`} />
        </span>
        <span className={styles.description}>{v.description}</span>
      </label>)}</div>
    </fieldset>
    <div className={styles.install}>
      <h2>2. Add it to your website</h2>
      <p>Use a footer, About page or press section. The badge links to your canonical AIBeat listing. It does not imply endorsement or verified ownership.</p>
      <label className={styles.field}>Embed image format
        <select value={format} onChange={e => { setFormat(e.target.value as BadgeFormat); reset() }}><option value="svg">SVG — sharp at every size</option><option value="png">PNG — compatibility fallback</option></select>
      </label>
      {selected ? <>
        <label className={styles.field}>HTML embed for {selected.name}<textarea readOnly rows={5} value={snippet} onFocus={e => e.target.select()} spellCheck={false} /></label>
        <div className={styles.actions}>
          <button type="button" onClick={copy}>Copy HTML</button>
          <a href={badgeAssetPath(variant, 'svg')} download>Download SVG</a>
          <a href={badgeAssetPath(variant, 'png')} download>Download PNG</a>
        </div>
        <p className={styles.destination}>Links to <a href={`https://www.aibeat.dev/tools/${selected.slug}`}>{`aibeat.dev/tools/${selected.slug}`}</a></p>
      </> : <p className={styles.notice}>Choose a published listing to enable copying and downloads. If your submission is still in review, wait until it is published before displaying a listing badge.</p>}
      <p>Keep the image proportions and link together. PNG downloads are supplied at 2× resolution; the embed retains the native display dimensions. Existing AIBeat badges still work—no replacement is required. New free submissions require an AIBeat image badge embedded on your site. Nofollow links are accepted. Existing listings and paid submissions are exempt.</p>
    </div>
    {selected && <div className={styles.install}>
      <h2>3. Check installation <span>(optional)</span></h2>
      <p>Enter the public HTTPS page on your product’s website where you placed the badge. We check the page HTML, so a JavaScript-only embed may require manual review.</p>
      <label className={styles.field}>Badge page URL<input type="url" value={pageUrl} onChange={e => { setPageUrl(e.target.value); reset() }} placeholder="https://your-product.com/about" disabled={checking} /></label>
      <div className={styles.actions}><button type="button" onClick={verify} disabled={checking || !pageUrl}>{checking ? 'Checking…' : 'Check badge installation'}</button></div>
    </div>}
    <p className={styles.feedback} role="status" aria-live="polite">{message}</p>
  </section>
}
