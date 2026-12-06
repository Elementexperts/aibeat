import Stripe from 'stripe'
import { CHECKOUT_TIERS, matchesCheckoutListingPrice, STRIPE_LISTING_PACKAGES, TIER_TO_PLAN } from '../lib/stripe'

async function main() {
  if (process.env.STRIPE_VERIFY_SPOTLIGHT_PRICE_BUILD !== '1') return

  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('Stripe verification requires a configured server key')
  const stripe = new Stripe(key, { timeout: 8000, maxNetworkRetries: 0 })
  const prices = await Promise.all(CHECKOUT_TIERS.map(async (tier) => {
    const plan = TIER_TO_PLAN[tier]
    const { envVar } = STRIPE_LISTING_PACKAGES[plan]
    const id = process.env[envVar]
    if (!id?.startsWith('price_')) throw new Error(`${envVar} is missing or invalid`)
    const price = await stripe.prices.retrieve(id).catch(() => {
      throw new Error(`Stripe could not verify the configured ${tier} Price`)
    })
    if (!price.livemode || !matchesCheckoutListingPrice(plan, price)) {
      throw new Error(`The configured ${tier} Price does not match the live USD package`)
    }
    return { tier, product: typeof price.product === 'string' ? price.product : price.product.id }
  }))
  console.log('Spotlight checkout: verified all three live Stripe prices (read-only).')
  const audit = process.env.STRIPE_SPOTLIGHT_PROMOTION_AUDIT
  // Promotion codes can expire. Report audit results without blocking unrelated deploys.
  if (audit) await auditPromotions(stripe, prices, audit).catch(() => {
    console.warn('Spotlight promotions: could not complete the read-only audit.')
  })
}

async function auditPromotions(
  stripe: Stripe,
  prices: Array<{ tier: string; product: string }>,
  audit: string,
) {
  const checks = JSON.parse(audit) as Array<{ code: string; percent: number }>
  const now = Math.floor(Date.now() / 1000)

  for (let index = 0; index < checks.length; index++) {
    const check = checks[index]
    try {
      const promotions = await stripe.promotionCodes.list({ code: check.code, active: true, limit: 100 })
      const eligibleTiers = new Set<string>()
      let matches = 0
      let restricted = false
      for (const promotion of promotions.data) {
        if (!promotion.livemode || (promotion.expires_at && promotion.expires_at <= now) ||
          (promotion.max_redemptions != null && promotion.times_redeemed >= promotion.max_redemptions)) continue
        const source = promotion.promotion.coupon
        const id = typeof source === 'string' ? source : source?.id
        if (!id) continue
        const coupon = await stripe.coupons.retrieve(id, { expand: ['applies_to'] })
        if (!coupon.valid || coupon.duration !== 'once' || coupon.percent_off !== check.percent) continue
        matches++
        const products = coupon.applies_to?.products
        for (const { tier, product } of prices) {
          if (!products || products.includes(product)) eligibleTiers.add(tier)
        }
        if (promotion.customer || promotion.restrictions.first_time_transaction ||
          promotion.restrictions.minimum_amount != null || coupon.max_redemptions != null ||
          promotion.max_redemptions != null) restricted = true
      }
      const result = matches === 0 ? 'no active live code matching the expected discount'
        : eligibleTiers.size === 0 ? 'active, but not eligible for any Spotlight product'
        : `active and product-eligible for ${Array.from(eligibleTiers).join(', ')}${restricted ? ' (restrictions apply)' : ''}`
      console.log(`Spotlight promotion ${index + 1}: ${result}.`)
    } catch {
      console.warn(`Spotlight promotion ${index + 1}: could not verify in Stripe.`)
    }
  }
}

main().catch((error: Error) => {
  console.error(error.message)
  process.exitCode = 1
})
