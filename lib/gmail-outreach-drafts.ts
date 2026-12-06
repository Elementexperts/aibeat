import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { OutreachLead } from './outreach-types'

export type OutreachDraft = { to: string; subject: string; plainText: string; html: string; key: string }

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

const templateDirectory = new URL('../data/outreach/templates/', import.meta.url)
const spotlightText = readFileSync(new URL('spotlight-promo.txt', templateDirectory), 'utf8').trim()
const spotlightHtml = readFileSync(new URL('spotlight-promo.html', templateDirectory), 'utf8').trim()
const subject = 'Launch on AIBeat: 3 Spotlight packages, 20% off'

function cleanLeadField(value: string | undefined, limit: number) {
  return (value || '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, limit).trim()
}

function safeLeadLabel(value: string | undefined, limit: number) {
  const label = cleanLeadField(value, limit)
  return /https?:\/\/|www\.|[<>@]/i.test(label) ? '' : label
}

function shortOpening(lead: OutreachLead, toolName: string) {
  const discoverySource = lead.source || ''
  const detectedDiscovery = lead.discovery_run_id || /daily discovery/i.test(discoverySource)
  const supplied = cleanLeadField(lead.personalized_opening, 300)
  const firstSentence = supplied.match(/^.+?[.!?](?=\s|$)/)?.[0] || supplied
  // Do not echo scraped product copy, internal queue wording, or lead-supplied links.
  if (!detectedDiscovery && firstSentence && firstSentence.length <= 150 &&
    firstSentence.split(' ').length <= 24 && !/lead list|https?:\/\/|www\.|<[^>]*>|\S+@\S+/i.test(firstSentence)) {
    return /[.!?]$/.test(firstSentence) ? firstSentence : firstSentence + '.'
  }

  if (toolName && /product\s*hunt/i.test(discoverySource)) return `I spotted ${toolName} on Product Hunt.`
  if (toolName && /beta\s*list/i.test(discoverySource)) return `I came across ${toolName} on BetaList.`
  const category = cleanLeadField(lead.category, 45)
  if (toolName && category && !/^(ai startups?|ai products?|ai tools?|other|general)$/i.test(category) &&
      /^[A-Za-z0-9À-ž &/+()-]+$/.test(category)) {
    return `I came across ${toolName} while looking at products in ${category}.`
  }
  return toolName ? `I came across ${toolName} and wanted to share our Spotlight options.`
    : 'I wanted to share our Spotlight options with your team.'
}

export function buildOutreachDraft(lead: OutreachLead, _now = new Date()): OutreachDraft {
  if (!lead.approved_for_outreach || lead.status === 'suppressed') throw new Error(`Lead ${lead.email} is not approved for outreach.`)
  const name = safeLeadLabel(lead.first_name, 40) || safeLeadLabel(lead.founder_name, 80).split(' ')[0]
  const greeting = name ? `Hi ${name},` : 'Hi,'
  const opening = shortOpening(lead, safeLeadLabel(lead.tool_name, 65))
  const render = (template: string, escape: (s: string) => string) => template.replace(/{{(GREETING|LEAD_OPENING)}}/g,
    (_, slot) => escape(slot === 'GREETING' ? greeting : opening))
  const plainText = render(spotlightText, s => s)
  const html = render(spotlightHtml, escapeHtml)
  const emailKey = createHash('sha256').update(lead.email.trim().toLowerCase()).digest('hex')
  // This key identifies the outreach, not the template version. Preserve Gmail deduplication.
  return { to: lead.email, subject, plainText, html, key: `aibeat-outreach-spotlight-v1-${emailKey}` }
}

// New discoveries are reviewed first; unfinished queue entries remain eligible.
// Undated manual rows preserve their existing relative order.
export function selectOutreachLeads(leads: OutreachLead[], limit: number): OutreachLead[] {
  const timestamp = (lead: OutreachLead) => lead.discovered_at && Number.isFinite(Date.parse(lead.discovered_at)) ? Date.parse(lead.discovered_at) : 0
  return leads.filter(lead => lead.approved_for_outreach && lead.status !== 'suppressed')
    .sort((a, b) => timestamp(b) - timestamp(a)).slice(0, limit)
}
