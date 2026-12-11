'use client'

import { useState } from 'react'
import { ArrowUpRight, CirclePlay } from 'lucide-react'

const video = 'https://drive.google.com/file/d/1AahwC_uSrZ1eVV5wYty5spW4FMJ2cY1_'

export function SubmissionTutorial() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <section id="submission-tutorial" aria-labelledby="submission-tutorial-heading" className="mt-6 scroll-mt-28 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
      <h2 id="submission-tutorial-heading" className="text-lg font-bold text-white">How to submit your tool</h2>
      <p className="mt-1 text-sm leading-6 text-[var(--aibeat-text-secondary)]">
        A 57-second walkthrough of the form and your listing options.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="submission-tutorial-player"
          onClick={() => setIsOpen((open) => !open)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-black hover:bg-cyan-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          <CirclePlay aria-hidden="true" className="h-4 w-4" />
          {isOpen ? 'Hide tutorial' : 'Watch tutorial'}
        </button>
        <a href="#submission-form" className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--aibeat-link-accent)] hover:underline">
          Go straight to the form
        </a>
      </div>
      <div id="submission-tutorial-player" hidden={!isOpen}>
        {isOpen && (
          <>
            <iframe
              src={video + '/preview'}
              title="AIBeat tool submission video tutorial"
              allow="fullscreen"
              allowFullScreen
              referrerPolicy="no-referrer"
              className="mt-4 block aspect-video w-full rounded-lg border-0 bg-black"
            />
            <a href={video + '/view'} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm text-[var(--aibeat-link-accent)] hover:underline">
              Open in Google Drive <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </a>
          </>
        )}
      </div>
    </section>
  )
}
