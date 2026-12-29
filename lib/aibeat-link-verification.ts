import { LEGACY_BADGE_PATHS, V2_BADGE_PATHS, isCanonicalToolSlug } from '@/lib/aibeat-badges'
import { readPublicWebsiteHtml } from './public-website-html'
import { TOOLS } from '@/lib/data'

export type VerificationMethod = 'badge' | 'text'
export type VerificationStatus = 'not_required' | 'pending' | 'verified' | 'failed' | 'manual_review' | 'expired'

export type VerificationEvidence = {
  matchedHref: string
  matchedBadgeSrc?: string
  pageTitle?: string
  checkedAt: string
}

export type VerificationResult = {
  ok: boolean
  status: VerificationStatus
  reason?: string
  evidence?: VerificationEvidence
}

type VerifyInput = {
  websiteUrl: string
  verificationPageUrl: string
  verificationMethod: VerificationMethod
  listingSlug?: string
  fetchImpl?: typeof fetch
  timeoutMs?: number
  maxBytes?: number
  maxRedirects?: number
}

const APPROVED_HOSTS = new Set(['aibeat.dev', 'www.aibeat.dev'])
const APPROVED_PATHS = new Set(['/', '/tools', '/submit'])
const BLOCKED_HOSTS = ['localhost', '127.0.0.1', '0.0.0.0', '::1']
const PRIVATE_IPV4 = [
  /^10\./,
  /^127\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^192\.168\./,
]

function parseHttpsUrl(value: string, allowLocalhost = false): URL | undefined {
  try {
    const url = new URL(value)
    if (url.username || url.password || url.port) return undefined
    if (url.protocol !== 'https:' && !(allowLocalhost && url.protocol === 'http:' && url.hostname === 'localhost')) return undefined
    return url
  } catch {
    return undefined
  }
}

function isUnsafeHost(hostname: string) {
  const host = hostname.toLowerCase()
  if (BLOCKED_HOSTS.includes(host)) return true
  if (PRIVATE_IPV4.some((pattern) => pattern.test(host))) return true
  return host.includes(':') || /^\d+\.\d+\.\d+\.\d+$/.test(host)
}

function sameOrSubdomain(pageHost: string, websiteHost: string) {
  const page = pageHost.toLowerCase().replace(/^www\./, '')
  const website = websiteHost.toLowerCase().replace(/^www\./, '')
  return page === website || page.endsWith(`.${website}`)
}

export function normalizeAibeatDestination(raw: string) {
  try {
    const url = new URL(raw.startsWith('//') ? `https:${raw}` : raw)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return undefined
    const host = url.hostname.toLowerCase()
    const pathname = url.pathname.replace(/\/$/, '') || '/'
    if (!APPROVED_HOSTS.has(host)) return undefined
    if (!APPROVED_PATHS.has(pathname) && !(pathname.startsWith('/tools/') && isCanonicalToolSlug(pathname.slice(7)))) return undefined
    return `https://aibeat.dev${pathname === '/' ? '' : pathname}`
  } catch {
    return undefined
  }
}

function visibleHtml(fragment: string) {
  const lower = fragment.toLowerCase()
  return ![
    'display:none',
    'visibility:hidden',
    'opacity:0',
    'font-size:0',
    'width:0',
    'height:0',
    'hidden',
    'aria-hidden="true"',
    "aria-hidden='true'",
  ].some((marker) => lower.replace(/\s+/g, '').includes(marker.replace(/\s+/g, '')))
}

function attr(fragment: string, name: string) {
  // Consume complete attributes so strings inside another attribute cannot spoof href/src.
  const attributes = fragment.replace(/^<[a-z0-9]+\b/i, '')
  for (const match of Array.from(attributes.matchAll(/([^\s=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))) {
    if (match[1].toLowerCase() === name) return match[2] ?? match[3] ?? match[4] ?? ''
  }
  return undefined
}
function pageTitle(html: string) {
  return html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, ' ').trim().slice(0, 160)
}

export function inspectAibeatLink(html: string, method: VerificationMethod, checkedAt = new Date().toISOString(), expectedSlug?: string): VerificationResult {
  if (expectedSlug !== undefined && !isCanonicalToolSlug(expectedSlug)) return { ok: false, status: 'failed', reason: 'Invalid listing identity.' }
  // Ignore comments and inert markup, rather than finding examples inside scripts.
  const source = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  const stack: Array<{ tag: string; hidden: boolean }> = []
  let anchor: { href?: string; visible: boolean; image?: string; text: string } | undefined
  const tokens = source.match(/<(?:(?:"[^"]*"|'[^']*'|[^'">])*)>|[^<]+/g) || []
  for (const token of tokens) {
    const closing = token.match(/^<\/([a-z0-9]+)/i)?.[1]?.toLowerCase()
    if (closing) {
      if (closing === 'a' && anchor) {
        const { href, visible, image, text } = anchor
        anchor = undefined
        if (visible && href) {
          const isGeneral = APPROVED_PATHS.has(new URL(href).pathname)
          const exactListing = expectedSlug && href === `https://aibeat.dev/tools/${expectedSlug}`
          if (method === 'text' && text.trim() && (isGeneral || exactListing)) return { ok: true, status: 'verified', evidence: { matchedHref: href, pageTitle: pageTitle(html), checkedAt } }
          if (method === 'badge' && image) {
            const url = new URL(image.startsWith('//') ? 'https:' + image : image)
            const legacy = LEGACY_BADGE_PATHS.includes(url.pathname) || url.pathname === '/badges/discover-aibeat.svg'
            if ((legacy && (isGeneral || exactListing)) || (V2_BADGE_PATHS.includes(url.pathname) && exactListing)) return { ok: true, status: 'verified', evidence: { matchedHref: href, matchedBadgeSrc: image, pageTitle: pageTitle(html), checkedAt } }
          }
        }
      }
      const index = stack.map(s => s.tag).lastIndexOf(closing)
      if (index >= 0) stack.splice(index)
      continue
    }
    const tag = token.match(/^<([a-z0-9]+)/i)?.[1]?.toLowerCase()
    if (!tag) { if (anchor && !stack.some(s => s.hidden)) anchor.text += token; continue }
    const hidden = stack.some(s => s.hidden) || !visibleHtml(token)
    if (tag === 'a') anchor = { href: normalizeAibeatDestination(attr(token, 'href') || ''), visible: !hidden, text: '' }
    if (tag === 'img' && anchor && !hidden && attr(token, 'srcset') === undefined && !stack.some(s => s.tag === 'picture')) {
      const src = attr(token, 'src')
      try {
        const url = new URL(src?.startsWith('//') ? 'https:' + src : src || '')
        const legacy = LEGACY_BADGE_PATHS.includes(url.pathname) || url.pathname === '/badges/discover-aibeat.svg'
        if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && !url.port && APPROVED_HOSTS.has(url.hostname) && (legacy || (V2_BADGE_PATHS.includes(url.pathname) && !url.search && !url.hash))) anchor.image = src
      } catch { /* Invalid or unrelated images cannot prove installation. */ }
    }
    if (!['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'].includes(tag)) stack.push({ tag, hidden })
  }
  return { ok: false, status: 'failed', reason: expectedSlug ? 'No visible approved badge or text link to this listing was found. Keep the badge inside the correct listing link; existing legacy homepage badges remain supported.' : 'No visible AIBeat badge or text link was found. For a V2 badge, select its published listing before checking.' }
}

async function readLimitedText(response: Response, maxBytes: number) {
  if (!response.body) return ''
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let size = 0, text = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) { await reader.cancel(); throw new Error('The verification page response is too large.') }
      text += decoder.decode(value, { stream: true })
    }
    return text + decoder.decode()
  } finally { reader.releaseLock() }
}

export async function verifyAibeatLink(input: VerifyInput): Promise<VerificationResult> {
  const websiteUrl = parseHttpsUrl(input.websiteUrl)
  const pageUrl = parseHttpsUrl(input.verificationPageUrl)
  if (!websiteUrl || !pageUrl) return { ok: false, status: 'failed', reason: 'Both URLs must use HTTPS.' }
  if (isUnsafeHost(websiteUrl.hostname) || isUnsafeHost(pageUrl.hostname)) return { ok: false, status: 'failed', reason: 'Unsafe internal or IP hostnames are not allowed.' }
  if (!sameOrSubdomain(pageUrl.hostname, websiteUrl.hostname)) return { ok: false, status: 'failed', reason: 'Verification page must be on the official website domain or an allowed subdomain.' }

  const identity = (value: string) => { const url = new URL(value); return url.hostname.replace(/^www\./, '') + url.pathname.replace(/\/$/, '') }
  const listing = input.listingSlug ? TOOLS.find(t => t.slug === input.listingSlug) : TOOLS.find(t => identity(t.websiteUrl) === identity(input.websiteUrl))
  if (input.listingSlug && (!listing || identity(listing.websiteUrl) !== identity(input.websiteUrl))) return { ok: false, status: 'failed', reason: 'The listing does not match the official product website.' }
  if (!input.fetchImpl) {
    try {
      const { html } = await readPublicWebsiteHtml(pageUrl, websiteUrl.hostname)
      return inspectAibeatLink(html, input.verificationMethod, undefined, listing?.slug)
    } catch {
      return { ok: false, status: 'failed', reason: 'Could not verify the public HTML. Check the HTTPS page and try again.' }
    }
  }
  const fetchImpl = input.fetchImpl
  const timeoutMs = input.timeoutMs || 8000
  const maxBytes = input.maxBytes || 250000
  const maxRedirects = input.maxRedirects ?? 3
  let current = pageUrl.toString()

  for (let redirects = 0; redirects <= maxRedirects; redirects += 1) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const response = await fetchImpl(current, { redirect: 'manual', signal: controller.signal, headers: { Accept: 'text/html' } })
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location')
        if (!location) return { ok: false, status: 'failed', reason: 'Redirect response did not include a destination.' }
        const next = new URL(location, current)
        if (!parseHttpsUrl(next.toString()) || !sameOrSubdomain(next.hostname, websiteUrl.hostname) || isUnsafeHost(next.hostname)) return { ok: false, status: 'failed', reason: 'Redirect points to an unsafe host.' }
        current = next.toString()
        continue
      }

      if (!response.ok) return { ok: false, status: 'failed', reason: 'We could not access the supplied page.' }
      const type = response.headers.get('content-type') || ''
      if (!type.includes('text/html')) return { ok: false, status: 'failed', reason: 'The verification page must return HTML content.' }
      const html = await readLimitedText(response, maxBytes)
      return inspectAibeatLink(html, input.verificationMethod, undefined, listing?.slug)
    } catch (err) {
      return { ok: false, status: 'failed', reason: err instanceof Error && err.name === 'AbortError' ? 'Verification timed out. Please try again.' : err instanceof Error ? err.message : 'Verification failed.' }
    } finally {
      clearTimeout(timeout)
    }
  }

  return { ok: false, status: 'failed', reason: 'Redirect limit exceeded.' }
}
