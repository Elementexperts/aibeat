export const BADGE_ORIGIN = 'https://www.aibeat.dev'
export const BADGE_VARIANTS = [
  { id: 'premium', label: 'Premium', description: 'Navy with a violet-blue accent', width: 220, height: 64 },
  { id: 'light', label: 'Light', description: 'White with crisp dark typography', width: 220, height: 64 },
  { id: 'compact', label: 'Compact', description: 'A smaller footprint for footers', width: 170, height: 44 },
] as const
export type BadgeVariant = typeof BADGE_VARIANTS[number]['id']
export type BadgeFormat = 'svg' | 'png'
export const LEGACY_BADGE_PATHS = ['/badges/listed-on-aibeat.svg', '/badges/listed-on-aibeat-dark.svg', '/badges/listed-on-aibeat-light.svg']
export const V2_BADGE_PATHS = BADGE_VARIANTS.flatMap(v => ['svg', 'png'].map(f => `/badges/v2/listed-on-aibeat-${v.id}.${f}`))
export function isCanonicalToolSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}
export function badgeAssetPath(variant: BadgeVariant, format: BadgeFormat) {
  if (!BADGE_VARIANTS.some(v => v.id === variant) || !['svg', 'png'].includes(format)) throw new Error('Unknown badge design or format.')
  return `/badges/v2/listed-on-aibeat-${variant}.${format}`
}
export function badgeEmbed(slug: string, variant: BadgeVariant, format: BadgeFormat = 'svg') {
  if (!isCanonicalToolSlug(slug)) throw new Error('Choose a valid published listing.')
  const path = badgeAssetPath(variant, format)
  const size = BADGE_VARIANTS.find(v => v.id === variant)!
  // Only allowlisted values enter HTML; no free-form text, host or redirect target.
  return `<a href="${BADGE_ORIGIN}/tools/${slug}" target="_blank" rel="noopener noreferrer nofollow"><img src="${BADGE_ORIGIN}${path}" alt="Listed on AIBeat" width="${size.width}" height="${size.height}" loading="lazy" style="max-width:100%;height:auto;border:0;" /></a>`
}
