import type { Metadata } from 'next'
import Link from 'next/link'
import { DirectoryDiscoveryAnalytics } from '@/components/analytics/DirectoryDiscoveryAnalytics'
import { getToolBySlug } from '@/lib/data'
import { breadcrumbs, canonicalUrl, jsonLd } from '@/lib/site-seo'
import {
  TRANSCRIPTION_GUIDE_DESCRIPTION, TRANSCRIPTION_GUIDE_PATH, TRANSCRIPTION_GUIDE_TITLE,
  TRANSCRIPTION_PICKS, TRANSCRIPTION_PRICING_CHECKED,
} from '@/lib/transcription-guide'

const url = canonicalUrl(TRANSCRIPTION_GUIDE_PATH)
export const metadata: Metadata = {
  title: TRANSCRIPTION_GUIDE_TITLE,
  description: TRANSCRIPTION_GUIDE_DESCRIPTION,
  alternates: { canonical: url },
  twitter: { card: 'summary_large_image', title: TRANSCRIPTION_GUIDE_TITLE, description: TRANSCRIPTION_GUIDE_DESCRIPTION },
  openGraph: { type: 'website', url, title: TRANSCRIPTION_GUIDE_TITLE, description: TRANSCRIPTION_GUIDE_DESCRIPTION },
}

export default function TranscriptionGuidePage() {
  return (
    <article className="mx-auto max-w-5xl bg-[var(--aibeat-bg)] px-5 py-10 text-[color:var(--aibeat-text)] sm:px-8 sm:py-14">
      <DirectoryDiscoveryAnalytics source="transcription_guide" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([
        { name: 'Directory', path: '/directory' }, { name: 'Categories', path: '/categories' },
        { name: TRANSCRIPTION_GUIDE_TITLE, path: TRANSCRIPTION_GUIDE_PATH },
      ])) }} />
      <nav aria-label="Breadcrumb" className="mb-8 text-sm text-[color:var(--aibeat-text-secondary)]">
        <Link href="/directory" className="underline">Directory</Link> / <Link href="/categories" className="underline">Categories</Link> / Transcription &amp; subtitles
      </nav>
      <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[color:var(--aibeat-link-accent)]">AIBeat workflow guide</p>
      <h1 className="display-section">{TRANSCRIPTION_GUIDE_TITLE}</h1>
      <p className="mt-4 max-w-3xl text-[color:var(--aibeat-text-secondary)]">Start with the file you need at the end. A searchable transcript, a timed subtitle file, and a finished captioned clip call for different tools. This shortlist compares five options by input, output, and the limits that matter before you upload.</p>
      <p className="mt-3 text-sm text-[color:var(--aibeat-text-secondary)]">Editorial comparison of published features and plans; not a hands-on accuracy test. Pricing sources checked <time dateTime={TRANSCRIPTION_PRICING_CHECKED}>December 3, 2026</time>.</p>
      <section aria-labelledby="choose-output" className="my-9 border border-[color:var(--aibeat-border-strong)] bg-[var(--aibeat-surface)] p-5 sm:p-6">
        <h2 id="choose-output" className="font-serif text-2xl font-bold">Choose by what you need to deliver</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[color:var(--aibeat-text-secondary)]">
          <li><strong>Readable notes:</strong> Check for speaker labels and editable text before committing to a long interview.</li>
          <li><strong>Subtitles for another editor:</strong> Look for SRT or VTT exports and confirm they’re included in your plan.</li>
          <li><strong>A finished social clip:</strong> Check aspect ratios, edit controls, watermark rules, and download limits.</li>
        </ul>
      </section>
      <section aria-labelledby="shortlist">
        <h2 id="shortlist" className="mb-4 font-serif text-2xl font-bold">Five tools, five reasons to choose them</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {Object.entries(TRANSCRIPTION_PICKS).map(([slug, pick]) => {
            const tool = getToolBySlug(slug)
            if (!tool) return null
            return (
              <li key={slug} className="flex flex-col gap-3 border border-[color:var(--aibeat-border-strong)] bg-[var(--aibeat-bg-elevated)] p-5">
                <h3 className="font-serif text-xl font-bold">{tool.name}</h3>
                <p className="font-semibold text-[color:var(--aibeat-text-secondary)]">{pick.fit}</p>
                <dl className="space-y-2 text-sm text-[color:var(--aibeat-text-secondary)]">
                  <div><dt className="inline font-bold">Output: </dt><dd className="inline">{pick.output}</dd></div>
                  <div><dt className="inline font-bold">Plan: </dt><dd className="inline">{pick.plan}</dd></div>
                  <div><dt className="inline font-bold">Watch for: </dt><dd className="inline">{pick.caveat}</dd></div>
                </dl>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-sm">
                  <Link href={`/tools/${slug}`} data-directory-tool={slug} className="font-bold text-[color:var(--aibeat-link-accent)] underline">Explore {tool.name}</Link>
                  <a href={pick.source} className="underline text-[color:var(--aibeat-text-secondary)]">Pricing source</a>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
      <section aria-labelledby="workflow-example" className="mt-9 border-t border-[color:var(--aibeat-border-strong)] pt-7">
        <h2 id="workflow-example" className="font-serif text-2xl font-bold">Example: subtitle a ten-minute interview</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[color:var(--aibeat-text-secondary)]">
          <li>Choose a tool that accepts your source and exports the subtitle format your editor uses.</li>
          <li>Spot-check speaker changes, names, and hard-to-hear words against the audio.</li>
          <li>Open the exported file with the video to check timing and line breaks before publishing.</li>
        </ol>
        <p className="mt-4 text-sm text-[color:var(--aibeat-text-secondary)]">Use recordings you have permission to process. For sensitive interviews, check the provider’s storage and deletion terms before uploading.</p>
      </section>
    </article>
  )
}
