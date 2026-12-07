// Additional founder-authorized newsletter promotion, separate from category placement.
// Through December 8 inclusive in the founder's UTC+5 timezone.
export function isDeliboraNewsletterWindow(now: Date): boolean {
  const time = now.getTime()
  return time >= Date.parse('2026-11-29T00:00:00+05:00') && time < Date.parse('2026-12-09T00:00:00+05:00')
}

const url = 'https://www.aibeat.dev/tools/delibora?utm_source=aibeat_newsletter&utm_medium=email&utm_campaign=delibora_dec2026&utm_content=sponsored_feature'
export const DELIBORA_SPONSOR_TEXT = `Sponsored spotlight
Delibora — put your idea through a structured AI discussion
Explore debates, expert panels and pitch critiques with AI participants, then inspect the transcript and compare perspectives.
Useful for challenging assumptions, exploring objections and refining a proposal. AI participants simulate perspectives; they are not real customers or a substitute for market research.
Explore Delibora on AIBeat: ${url}`
export const DELIBORA_SPONSOR_HTML = `<div style="margin:0 20px 24px;border:2px solid #111;background:#fff7e8;padding:24px"><div style="font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#d12f2f;font-weight:800">Sponsored spotlight</div><img src="https://www.aibeat.dev/tool-logos/delibora.png" width="52" height="52" alt="Delibora logo" style="display:block;margin:14px 0;border-radius:10px;background:#fff"><div style="font-family:Georgia,serif;font-size:25px;font-weight:700;line-height:1.2">Delibora — put your idea through a structured AI discussion</div><p style="font-size:14px;line-height:1.6;color:#444">Explore debates, expert panels and pitch critiques with AI participants, then inspect the transcript and compare perspectives.</p><p style="font-size:14px;line-height:1.6;color:#444">Useful for challenging assumptions, exploring objections and refining a proposal.</p><p style="font-size:12px;line-height:1.6;color:#666">AI participants simulate perspectives; they are not real customers or a substitute for market research.</p><a href="${url.replace(/&/g, '&amp;')}" style="display:inline-block;background:#d12f2f;color:#fff;text-decoration:none;padding:13px 20px;font-size:14px;font-weight:700" target="_blank">Explore Delibora on AIBeat →</a></div>`

// One sponsored issue for the campaign starting December 9, Tashkent time.
// Manual drafts within this window use the same issue identity as the Friday run.
export const CLEMTA_NEWSLETTER_KEY = 'aibeat-weekly-tools-clemta-2026-12-11'

export function isClemtaNewsletterWindow(now: Date): boolean {
  const time = now.getTime()
  return time >= Date.parse('2026-12-09T00:00:00+05:00') && time < Date.parse('2026-12-14T00:00:00+05:00')
}

const clemtaUrl = 'https://www.aibeat.dev/tools/clemta'
const clemtaHeadline = 'Clemta — U.S. company formation support for international founders'
const clemtaSummary = 'Clemta helps founders form a U.S. LLC or C corporation and offers EIN application assistance, bookkeeping, and support with applicable tax filings. Services and fees vary by plan.'
export const CLEMTA_SPONSOR_TEXT = `Sponsored partner spotlight
${clemtaHeadline}
${clemtaSummary}
Explore Clemta on AIBeat: ${clemtaUrl}`
export const CLEMTA_SPONSOR_HTML = `<div style="margin:0 20px 24px;border:2px solid #111;background:#fff7e8;padding:24px"><div style="font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#d12f2f;font-weight:800">Sponsored partner spotlight</div><img src="https://www.aibeat.dev/images/partners/clemta/icon-blue.png" width="52" height="52" alt="Clemta logo" style="display:block;margin:14px 0;border-radius:10px;background:#fff"><div style="font-family:Georgia,serif;font-size:25px;font-weight:700;line-height:1.2">${clemtaHeadline}</div><p style="font-size:14px;line-height:1.6;color:#444">${clemtaSummary}</p><a href="${clemtaUrl}" style="display:inline-block;background:#a71e1e;color:#fff;text-decoration:none;padding:13px 20px;font-size:14px;font-weight:700" target="_blank">Explore Clemta on AIBeat →</a></div>`
