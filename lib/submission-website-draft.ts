// Website text is evidence for an editable draft, not for ownership, pricing or approval.
export const SUBMISSION_CATEGORIES = ['AI Agents', 'Developer Tools', 'Marketing', 'Sales', 'Education', 'Research', 'Design', 'Video', 'Image', 'Audio', 'Productivity', 'Customer Support', 'Enterprise', 'Open Source', 'Other'] as const

export function websiteAutofillEnabled(environment: string | undefined, dev: boolean, disabled: string | undefined) {
  return disabled !== '1' && (dev || environment === 'preview' || environment === 'production')
}

export type WebsiteDraft = Partial<Record<'name' | 'shortDescription' | 'description' | 'category' | 'logoUrl', string>>
export type WebsiteDraftResult = { draft: WebsiteDraft; websiteUrl: string; existing?: { slug: string; name: string } }
export const WEBSITE_DRAFT_FIELDS = ['name', 'shortDescription', 'description', 'category', 'logoUrl'] as const

export function parseDraftSite(input: string): URL | undefined {
  if (input.length > 1400 || !input.trim()) return
  try {
    const value = input.trim()
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : 'https://' + value)
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return
    if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/i.test(u.hostname)) return
    if (/\.(?:local|localhost|internal|test|invalid|example|onion)$/i.test(u.hostname)) return
    u.search = ''
    u.hash = ''
    return u
  } catch { return }
}

function clean(value: unknown, max: number) {
  if (typeof value !== 'string') return undefined
  const decoded = value.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|amp|quot|apos|lt|gt|nbsp);/gi, (src, entity: string) => {
    if (entity[0] === '#') {
      const hex = entity[1]?.toLowerCase() === 'x'
      const n = parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10)
      return n > 31 && n < 0x110000 && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ' '
    }
    return ({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' } as Record<string, string>)[entity.toLowerCase()] ?? src
  }).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!decoded || /^(?:just a moment|access denied|not found|attention required|sign in|coming soon|loading(?:[.! ]*)?)$/i.test(decoded)) return
  return decoded.slice(0, max)
}

function attributes(tag: string) {
  const values: Record<string, string> = Object.create(null)
  for (const match of Array.from(tag.replace(/^<[\w:-]+/, '').matchAll(/([^\s=<>/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))) {
    values[match[1].toLowerCase()] ??= match[2] ?? match[3] ?? match[4]
  }
  return values
}

function categoryFrom(value: unknown) {
  const valueText = clean(value, 80)?.toLowerCase()
  if (!valueText) return
  return SUBMISSION_CATEGORIES.find(x => x.toLowerCase() === valueText) ?? ({
    developerapplication: 'Developer Tools', educationalapplication: 'Education',
    designapplication: 'Design', multimediaapplication: undefined,
    productivityapplication: 'Productivity', businessapplication: undefined,
  } as Record<string, string | undefined>)[valueText]
}

type Application = { ['@type']?: unknown; name?: unknown; description?: unknown; logo?: unknown; applicationCategory?: unknown; ['@graph']?: unknown }
function findApplication(value: unknown, depth = 0): Application | undefined {
  if (depth > 3 || !value || typeof value !== 'object') return
  if (Array.isArray(value)) {
    for (const node of value.slice(0, 30)) {
      const found = findApplication(node, depth + 1)
      if (found) return found
    }
    return
  }
  const candidate = value as Application
  const types = Array.isArray(candidate['@type']) ? candidate['@type'] : [candidate['@type']]
  if (types.some(t => ['SoftwareApplication', 'WebApplication', 'MobileApplication'].includes(String(t)))) return candidate
  return findApplication(candidate['@graph'], depth + 1)
}

export function readWebsiteDraft(raw: string, source: URL): WebsiteDraft {
  const head = raw.slice(0, 48_000).split(/<\/head\s*>|<body\b/i, 1)[0].replace(/<!--[\s\S]*?-->/g, '')
  const script = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
  let application: Application | undefined
  for (const match of Array.from(head.matchAll(script))) {
    if (attributes('<script' + match[1]).type?.toLowerCase() !== 'application/ld+json' || match[2].length > 30_000) continue
    try { application ??= findApplication(JSON.parse(match[2])) } catch { /* Invalid markup is not a draft. */ }
  }
  const visible = head.replace(/<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  const meta: Record<string, string> = Object.create(null)
  let icon: string | undefined
  for (const tag of Array.from(visible.matchAll(/<(?:meta|link)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi))) {
    const a = attributes(tag[0])
    const key = (a.property || a.name)?.toLowerCase()
    if (key && a.content) meta[key] ??= a.content
    if (a.rel?.toLowerCase().split(/\s+/).includes('icon') && a.href) icon ??= a.href
  }
  const title = visible.match(/<title\b[^>]*>([^<]{1,240})<\/title\s*>/i)?.[1]
  const pageTitle = clean(title, 120)
  if (title && !pageTitle) return {}
  const name = clean(application?.name, 100) ?? clean(meta['og:site_name'], 100) ?? clean(meta['application-name'], 100) ?? clean(meta['og:title'], 100) ?? pageTitle
  const descriptions = [application?.description, meta.description, meta['og:description'], meta['twitter:description']]
    .map(value => clean(value, 1200)).filter((value): value is string => Boolean(value))
  const description = descriptions[0]
  const summary = descriptions.find(value => value.length <= 220) ?? description
  const shortDescription = summary && (summary.length <= 220 ? summary : (summary.slice(0, 219).replace(/\s+\S*$/, '') + '…'))
  const category = categoryFrom(application?.applicationCategory) ?? categoryFrom(meta['application-category'])
  let logoUrl: string | undefined
  const logo = application?.logo
  const image = typeof logo === 'string' ? logo : logo && typeof logo === 'object' && 'url' in logo ? logo.url : icon
  if (typeof image === 'string' && image.length <= 1400) {
    try {
      const resolved = new URL(image.replace(/&amp;/gi, '&'), source)
      if (parseDraftSite(resolved.href)) logoUrl = resolved.href
    } catch { /* Skip invalid images. */ }
  }
  return { name, shortDescription, description, category, logoUrl }
}

export function applyWebsiteDraft<T extends Record<typeof WEBSITE_DRAFT_FIELDS[number], string>>(form: T, draft: WebsiteDraft): T {
  const updated = { ...form }
  for (const field of WEBSITE_DRAFT_FIELDS) {
    const suggestion = draft[field]
    if (typeof suggestion === 'string' && suggestion.trim() && !updated[field].trim()
      && (field !== 'category' || SUBMISSION_CATEGORIES.some(c => c === suggestion))) {
      Object.assign(updated, { [field]: suggestion })
    }
  }
  return updated
}

// Keep a shared source blurb from being repeated in the editorial submission.
export function buildSubmissionDescription(shortDescription: string, description: string) {
  const intro = shortDescription.trim()
  const details = description.trim()
  if (!details || intro === details) return intro
  const prefix = intro.endsWith('…') ? intro.slice(0, -1) : intro
  if (!prefix || details.startsWith(prefix + ' ') || details.startsWith(prefix + '\n')) return details
  return [intro, details].join('\n\n')
}
