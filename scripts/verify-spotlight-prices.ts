import Stripe from 'stripe'
import { CHECKOUT_TIERS, matchesCheckoutListingPrice, STRIPE_LISTING_PACKAGES, TIER_TO_PLAN } from '../lib/stripe'

async function main() {
  if (process.env.STRIPE_VERIFY_SPOTLIGHT_PRICE_BUILD !== '1') return

  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('Stripe verification requires a configured server key')
  const stripe = new Stripe(key, { timeout: 8000, maxNetworkRetries: 0 })
  await Promise.all(CHECKOUT_TIERS.map(async (tier) => {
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
  }))
  console.log('Spotlight checkout: verified all three live Stripe prices (read-only).')
}

main().catch((error: Error) => {
  console.error(error.message)
  process.exitCode = 1
})
