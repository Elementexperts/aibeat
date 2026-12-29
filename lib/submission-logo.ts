import { Resolver } from 'node:dns/promises'
import { request } from 'node:https'
import sharp from 'sharp'
import { verifyAibeatLink } from './aibeat-link-verification'
import { isPublicWebsiteIpv4 } from './public-website-html'
import { parseDraftSite } from './submission-website-draft'
import type { Submission } from './submission-automation'

export function eligibleForAutomation(row: Submission) {
  const p = row.payload
  return ['NEW', 'IN_REVIEW'].includes(row.status) && p.type === 'free'
    && !!row.backlink_verified_at && Number.isFinite(Date.parse(row.backlink_verified_at))
    && p.verificationStatus === 'Verified' && p.verificationMethod === 'badge'
    && typeof p.verificationPageUrl === 'string' && !!p.verificationPageUrl.trim()
    && typeof p.logoUrl === 'string' && /^https:\/\//i.test(p.logoUrl) && !!parseDraftSite(p.logoUrl)
}

// Fetch only direct public HTTPS assets. Never pass an untrusted URL to the image decoder.
async function readLogo(url: URL): Promise<Buffer> {
  const addresses = await new Resolver({ timeout: 1500, tries: 1 }).resolve4(url.hostname)
  if (!addresses.length || !addresses.every(isPublicWebsiteIpv4)) throw Error('Unsafe logo host')
  return new Promise((resolve, reject) => {
    const req = request({
      hostname: addresses[0], servername: url.hostname, agent: false, signal: AbortSignal.timeout(8000),
      path: url.pathname + url.search, headers: { Host: url.hostname, Accept: 'image/png,image/jpeg,image/webp' },
    }, res => {
      res.on('error', reject)
      if (res.statusCode !== 200 || !/^image\/(png|jpeg|webp)(;|$)/i.test(res.headers['content-type'] || '')) {
        reject(Error('Invalid logo response'))
        res.destroy()
        return
      }
      const chunks: Buffer[] = []
      let size = 0
      res.on('data', (chunk: Buffer) => {
        size += chunk.length
        if (size > 2 * 1024 * 1024) return res.destroy(Error('Logo too large'))
        chunks.push(chunk)
      })
      res.on('end', () => resolve(Buffer.concat(chunks)))
    })
    req.on('error', reject)
    req.end()
  })
}

export async function prepareLogo(row: Submission, verify = verifyAibeatLink, download = readLogo) {
  if (!eligibleForAutomation(row)) throw Error('Requires a verified free badge and public logo')
  const badge = await verify({ websiteUrl: String(row.payload.url), verificationPageUrl: String(row.payload.verificationPageUrl), verificationMethod: 'badge' })
  if (!badge.ok || badge.status !== 'verified' || !badge.evidence?.matchedBadgeSrc) throw Error('Could not reconfirm the visual badge')
  const bytes = await download(new URL(String(row.payload.logoUrl)))
  if (!(bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' || bytes.subarray(0, 3).toString('hex') === 'ffd8ff'
    || (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'))) throw Error('Unsupported logo format')
  const image = sharp(bytes, { limitInputPixels: 16000000 })
  const meta = await image.metadata()
  if (Math.min(meta.width, meta.height) < 16 || (meta.pages || 1) > 1) throw Error('Invalid logo dimensions')
  return image.resize(256, 256, { fit: 'inside', withoutEnlargement: true }).webp().toBuffer()
}
