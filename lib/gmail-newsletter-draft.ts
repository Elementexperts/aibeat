import { EmailSuppressionService, type SuppressionGuard } from './email-suppression'
import { randomUUID } from 'node:crypto'
import type { LatestNewsNewsletter } from './latest-news-newsletter'

const GMAIL_COMPOSE_SCOPE = 'https://www.googleapis.com/auth/gmail.compose'

export interface GmailDraftConfig {
  clientId: string
  clientSecret: string
  refreshToken: string
  to: string
  fromName?: string
  fromEmail: string
}

export interface GmailDraftMessage {
  to: string
  subject: string
  plainText: string
  html: string
  key: string
}

export async function createGmailNewsletterDraft(input: { newsletter: LatestNewsNewsletter; config: GmailDraftConfig; suppression?: SuppressionGuard; fetchImpl?: typeof fetch }) {
  const key = newsletterDraftKey(input.newsletter)
  return createGmailDraft({
    message: { to: input.config.to, subject: input.newsletter.subject, plainText: input.newsletter.plainText, html: input.newsletter.html, key },
    config: input.config,
    fetchImpl: input.fetchImpl,
    suppression: input.suppression,
  })
}

export async function createGmailDraft(input: { message: GmailDraftMessage; config: GmailDraftConfig; suppression?: SuppressionGuard; fetchImpl?: typeof fetch; updateExisting?: boolean; lookupOnly?: boolean; beforeCreate?: () => Promise<void> }) {
  validateWeeklyReviewRecipient(input.message.to)
  return saveDraft(input, false)
}

// The editorial path always constructs an empty envelope, even with legacy environment variables.
export async function createUnaddressedNewsletterDraft(message: Omit<GmailDraftMessage, 'to'>, env: Readonly<Record<string, string | undefined>> = process.env, fetchImpl: typeof fetch = fetch) {
  if (!message.key.startsWith('aibeat-weekly-')) throw new Error('Expected a weekly newsletter key.')
  const config = readDraftConfig(env, true)
  return saveDraft({ message: { ...message, to: '' }, config, fetchImpl, updateExisting: message.key.startsWith('aibeat-weekly-tools-') }, true)
}

async function saveDraft(input: Parameters<typeof createGmailDraft>[0], editorial: boolean) {
  const fetchImpl = input.fetchImpl ?? fetch
  const suppression = editorial ? undefined : input.suppression ?? new EmailSuppressionService({ fetchImpl })
  await suppression?.assertAllowed([input.message.to])
  const accessToken = await refreshGmailAccessToken(input.config, fetchImpl)
  const existingDraftId = await findExistingDraft(accessToken, input.message.key, fetchImpl, input.updateExisting, input.message.to)
  if (existingDraftId && !input.updateExisting) return { created: false as const, draftId: existingDraftId, duplicate: true as const }
  if (input.lookupOnly) throw new Error('Previous draft outcome is uncertain; manual reconciliation required.')

  const raw = buildGenericMimeMessage(input.message, input.config)
  const draftUrl = 'https://gmail.googleapis.com/gmail/v1/users/me/drafts'
  await input.beforeCreate?.()
  await suppression?.assertAllowed([input.message.to])
  const response = await fetchImpl(existingDraftId ? `${draftUrl}/${encodeURIComponent(existingDraftId)}` : draftUrl, {
    method: existingDraftId ? 'PUT' : 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: { raw: base64UrlEncode(raw) } }),
  })
  if (!response.ok) throw new Error(`Gmail draft creation failed (${response.status}): ${(await response.text()).slice(0, 240)}`)
  const result = await response.json() as { id?: string }
  if (!result.id) throw new Error('Gmail draft creation response did not include a draft ID.')
  return { created: !existingDraftId, ...(existingDraftId ? { updated: true as const } : {}), draftId: result.id, duplicate: false as const }
}

export function getGmailDraftConfig(env: Readonly<Record<string, string | undefined>> = process.env): GmailDraftConfig {
  return readDraftConfig(env, false)
}

function readDraftConfig(env: Readonly<Record<string, string | undefined>>, editorial: boolean) {
  const config = {
    clientId: env.GMAIL_CLIENT_ID?.trim() ?? '',
    clientSecret: env.GMAIL_CLIENT_SECRET?.trim() ?? '',
    refreshToken: env.GMAIL_REFRESH_TOKEN?.trim() ?? '',
    to: editorial ? '' : env.GMAIL_DRAFT_TO?.trim() ?? '',
    fromName: env.GMAIL_FROM_NAME?.trim() || 'AIBeat',
    fromEmail: env.GMAIL_FROM_EMAIL?.trim() ?? '',
  }
  const missing = Object.entries(config).filter(([key, value]) => key !== 'fromName' && !(editorial && key === 'to') && !value).map(([key]) => key)
  if (missing.length) throw new Error(`Missing Gmail draft configuration: ${missing.join(', ')}`)
  return config
}

export function newsletterDraftKey(newsletter: LatestNewsNewsletter) {
  return `aibeat-weekly-${newsletter.selectedArticles.map((article) => article.slug).join('-')}`.slice(0, 180)
}

export function buildMimeMessage(newsletter: LatestNewsNewsletter, config: Pick<GmailDraftConfig, 'to' | 'fromName' | 'fromEmail'>, newsletterKey = newsletterDraftKey(newsletter)) {
  return buildGenericMimeMessage({ to: config.to, subject: newsletter.subject, plainText: newsletter.plainText, html: newsletter.html, key: newsletterKey }, config)
}

export function buildGenericMimeMessage(message: GmailDraftMessage, config: Pick<GmailDraftConfig, 'fromName' | 'fromEmail'>) {
  const boundary = `aibeat_${randomUUID()}`
  return [
    ...(message.to ? [`To: ${sanitizeHeader(message.to)}`] : []),
    `From: ${encodeMimeHeader(config.fromName || 'AIBeat')} <${sanitizeHeader(config.fromEmail)}>`,
    `Subject: ${encodeMimeHeader(message.subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${randomUUID()}@${sanitizeHeader(config.fromEmail).split('@')[1]}>`,
    `X-AIBeat-Newsletter-Key: ${sanitizeHeader(message.key)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    encodeMimeBody(message.plainText),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    encodeMimeBody(message.html),
    `--${boundary}--`,
    '',
  ].join('\r\n')
}

async function refreshGmailAccessToken(config: GmailDraftConfig, fetchImpl: typeof fetch) {
  const body = new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, refresh_token: config.refreshToken, grant_type: 'refresh_token' })
  const response = await fetchImpl('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
  if (!response.ok) throw new Error(`Gmail OAuth refresh failed (${response.status}): ${(await response.text()).slice(0, 240)}`)
  const result = await response.json() as { access_token?: string; scope?: string }
  if (!result.access_token) throw new Error('Gmail OAuth refresh response did not include an access token.')
  if (result.scope && !result.scope.split(' ').includes(GMAIL_COMPOSE_SCOPE)) throw new Error('Gmail OAuth token is missing the gmail.compose scope.')
  return result.access_token
}

async function findExistingDraft(accessToken: string, newsletterKey: string, fetchImpl: typeof fetch, matchLegacySuffix = false, recipient = '') {
  let pageToken: string | undefined
  do {
    const query = new URLSearchParams({ maxResults: '50' })
    if (pageToken) query.set('pageToken', pageToken)
    const list = await fetchImpl(`https://gmail.googleapis.com/gmail/v1/users/me/drafts?${query}`, { headers: { Authorization: `Bearer ${accessToken}` } })
    if (!list.ok) throw new Error(`Gmail draft list failed (${list.status}).`)
    const listed = await list.json() as { drafts?: Array<{ id?: string }>; nextPageToken?: string }
    for (const draft of listed.drafts ?? []) {
      if (!draft.id) continue
      const response = await fetchImpl(`https://gmail.googleapis.com/gmail/v1/users/me/drafts/${encodeURIComponent(draft.id)}?format=metadata&metadataHeaders=X-AIBeat-Newsletter-Key&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Bcc`, { headers: { Authorization: `Bearer ${accessToken}` } })
      if (response.status === 404) continue // A draft can be deleted while scanning.
      if (!response.ok) throw new Error(`Gmail draft inspection failed (${response.status}).`)
      const detail = await response.json() as { message?: { payload?: { headers?: Array<{ name?: string; value?: string }> } } }
      const match = detail.message?.payload?.headers?.some((header) => header.name?.toLowerCase() === 'x-aibeat-newsletter-key' && (header.value === newsletterKey || (matchLegacySuffix && !newsletterKey.startsWith('aibeat-weekly-tools-') && header.value?.startsWith(`${newsletterKey}-`))))
      if (match && !recipient && detail.message?.payload?.headers?.some(h => /^(to|cc|bcc)$/i.test(h.name ?? '') && h.value?.trim())) {
        throw new Error('Matching draft already has recipients. Review it in Gmail before regenerating. No draft changed.')
      }
      if (match) return draft.id
      // Migrate earlier weekly outreach drafts without creating another message.
      const headers = detail.message?.payload?.headers || []
      const oldKey = headers.find(h => h.name?.toLowerCase() === 'x-aibeat-newsletter-key')?.value || ''
      const to = headers.find(h => h.name?.toLowerCase() === 'to')?.value?.trim().toLowerCase()
      if (newsletterKey.startsWith('aibeat-outreach-spotlight-v1-') && /^aibeat-gmail-outreach-\d{4}-W\d{2}-/.test(oldKey) && to === recipient.trim().toLowerCase()) return draft.id
    }
    pageToken = listed.nextPageToken
  } while (pageToken)
  return undefined
}

function sanitizeHeader(value: string) { return value.replace(/[\r\n]+/g, ' ').trim() }
function encodeMimeHeader(value: string) {
  // Keep encoded words below 75 characters without splitting UTF-8 code points.
  const chunks: string[] = []
  let chunk = ''
  for (const character of sanitizeHeader(value)) {
    if (Buffer.byteLength(chunk + character, 'utf8') > 42) { chunks.push(chunk); chunk = '' }
    chunk += character
  }
  if (chunk) chunks.push(chunk)
  return chunks.map((part) => `=?UTF-8?B?${Buffer.from(part, 'utf8').toString('base64')}?=`).join('\r\n ')
}
function encodeMimeBody(value: string) { return Buffer.from(value, 'utf8').toString('base64').match(/.{1,76}/g)?.join('\r\n') ?? '' }

export function validateWeeklyReviewRecipient(value: string) {
  if (!/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/.test(value)) {
    throw new Error('GMAIL_DRAFT_TO must be one bare review email address, not a recipient list.')
  }
}
function base64UrlEncode(value: string) { return Buffer.from(value, 'utf8').toString('base64url') }
