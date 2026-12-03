export const TRANSCRIPTION_GUIDE_PATH = '/categories/ai-transcription-subtitles'
export const TRANSCRIPTION_GUIDE_TITLE = 'AI Transcription & Subtitle Tools'
export const TRANSCRIPTION_GUIDE_DESCRIPTION = 'Compare five AI transcription and subtitle tools for files, public video links, multilingual captions, podcast editing, and short clips.'
export const TRANSCRIPTION_PRICING_CHECKED = '2026-12-03'

export const TRANSCRIPTION_PICKS = {
  'video-transcriber': {
    fit: 'Transcribe a recording without opening a video editor',
    output: 'Editable transcript and SRT or VTT subtitles',
    plan: 'Free tier: 90 minutes monthly, one file daily, up to 30 minutes per file',
    caveat: 'Check whether link transcription is included in your plan, or upload a file you have permission to use.',
    source: 'https://videotranscriber.pro/pricing',
  },
  vidirelay: {
    fit: 'Batch public video links into editable transcripts',
    output: 'Timestamped text and SRT or VTT exports',
    plan: '50 welcome credits; pay-as-you-go packs from $9.99',
    caveat: 'Credit usage rounds up to each started ten-minute block.',
    source: 'https://vidirelay.com/pricing',
  },
  blablascribe: {
    fit: 'Prepare subtitles for a multilingual release',
    output: 'Editable transcripts, subtitle translation, and optional dubbing',
    plan: '30 starter minutes; Creator listed at $14 monthly or $132 yearly',
    caveat: 'The free plan limits long recordings; dubbing uses separate packs.',
    source: 'https://blablascribe.ai/pricing',
  },
  descript: {
    fit: 'Edit a podcast or video by editing the transcript',
    output: 'A text-based editing project with captions',
    plan: 'Free plan; paid plans expand media hours and export options',
    caveat: 'Check media-hour limits and watermark rules before starting a long project.',
    source: 'https://www.descript.com/pricing',
  },
  opusclip: {
    fit: 'Turn a long video into captioned social clips',
    output: 'Reframed, captioned short-form clips',
    plan: 'Free plan lists 60 credits monthly; clips carry a watermark',
    caveat: 'The free plan limits editing and how long clips stay exportable.',
    source: 'https://www.opus.pro/pricing',
  },
} as const

type PickSlug = keyof typeof TRANSCRIPTION_PICKS

export const TRANSCRIPTION_ALTERNATIVES: Record<PickSlug, readonly PickSlug[]> = {
  'video-transcriber': ['vidirelay', 'blablascribe'],
  vidirelay: ['video-transcriber', 'blablascribe'],
  blablascribe: ['video-transcriber', 'descript'],
  descript: ['blablascribe', 'opusclip'],
  opusclip: ['descript', 'vidirelay'],
}

export function isTranscriptionPick(slug: string): slug is PickSlug {
  return Object.prototype.hasOwnProperty.call(TRANSCRIPTION_PICKS, slug)
}
