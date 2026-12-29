import { Resolver } from 'node:dns/promises'
import { request } from 'node:https'
import { isIPv4 } from 'node:net'
import { parseDraftSite } from './submission-website-draft'

const MAX_HTML_BYTES = 250_000
const REDIRECTS = new Set([301, 302, 303, 307, 308])
export function isPublicWebsiteIpv4(value: string) {
  if (!isIPv4(value)) return false
  const [a, b, c] = value.split('.').map(Number)
  return !(a === 0 || a === 10 || a === 127 || a >= 224
    || a === 100 && b >= 64 && b <= 127
    || a === 169 && b === 254
    || a === 172 && b >= 16 && b <= 31
    || a === 192 && (b === 168 || b === 0 && (c === 0 || c === 2) || b === 88 && c === 99)
    || a === 198 && (b === 18 || b === 19 || b === 51 && c === 100)
    || a === 203 && b === 0 && c === 113)
}

type PageResponse = { redirect: string } | { html: string }
function getPinnedPage(url: URL, address: string, signal: AbortSignal): Promise<PageResponse> {
  return new Promise((resolve, reject) => {
    const req = request({
      protocol: 'https:', hostname: address, servername: url.hostname, port: 443,
      path: url.pathname + url.search, method: 'GET', signal, agent: false,
      headers: { Host: url.hostname, Accept: 'text/html', 'Accept-Encoding': 'identity', 'User-Agent': 'AIBeat-Submission-Preview/1.0' },
    }, response => {
      response.on('error', reject)
      const location = response.headers.location
      if (REDIRECTS.has(response.statusCode ?? 0) && location) {
        resolve({ redirect: location }); response.destroy(); return
      }
      if (response.statusCode !== 200 || !/^text\/html\b/i.test(response.headers['content-type'] ?? '')
        || response.headers['content-encoding'] && response.headers['content-encoding'] !== 'identity') {
        reject(new Error('Unsupported page response')); response.destroy(); return
      }
      const buffers: Buffer[] = []
      let total = 0
      response.on('data', (chunk: Buffer) => {
        const remaining = MAX_HTML_BYTES - total
        buffers.push(chunk.subarray(0, remaining))
        total += Math.min(chunk.length, remaining)
        if (total >= MAX_HTML_BYTES) {
          resolve({ html: Buffer.concat(buffers).toString('utf8') })
          response.destroy()
        }
      })
      response.on('end', () => resolve({ html: Buffer.concat(buffers).toString('utf8') }))
    })
    req.on('error', reject)
    req.end()
  })
}

export async function readPublicWebsiteHtml(start: URL, verificationHost?: string): Promise<{ html: string; url: URL }> {
  const resolver = new Resolver({ timeout: 1500, tries: 1 })
  const signal = AbortSignal.timeout(6500)
  const cancel = () => resolver.cancel()
  signal.addEventListener('abort', cancel, { once: true })
  let current = start
  try {
    for (let hop = 0; hop <= 2; hop++) {
      signal.throwIfAborted()
      const checked = parseDraftSite(current.href)
      if (!checked) throw new Error('Unsupported website')
      if (verificationHost) {
        const domain = verificationHost.replace(/^www\./, '')
        if (checked.hostname !== domain && !checked.hostname.endsWith('.' + domain)) throw new Error('Unrelated redirect')
        checked.search = current.search
      }
      const addresses = await resolver.resolve4(checked.hostname)
      if (!addresses.length || addresses.some(ip => !isPublicWebsiteIpv4(ip))) throw new Error('Unsupported website network')
      // Connect only to the validated IPv4 address. SNI, TLS name verification and Host retain the domain.
      const result = await getPinnedPage(checked, addresses[0], signal)
      if ('html' in result) return { html: result.html, url: checked }
      current = new URL(result.redirect, checked)
    }
    throw new Error('Too many redirects')
  } finally { signal.removeEventListener('abort', cancel) }
}
