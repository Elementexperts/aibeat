// OFFLINE ONLY. Reads a private, freshly retrieved Stripe evidence JSON file.
// Prints a public proposal. Never writes the registry, calls Stripe, or deploys.
import { readFileSync } from 'node:fs'
import { getToolBySlug } from '../lib/data'
import { proposePlacement } from '../lib/placement-reconciliation'
import { appendPlacement, validatePaidPlacements } from '../lib/paid-placements'
import registry from '../data/paid-placements.json'

try {
  const path = process.argv[2]
  if (!path) throw new Error('Usage: node --import tsx scripts/prepare-paid-placement.ts <private-evidence.json>')
  const input = JSON.parse(readFileSync(path, 'utf8'))
  const tool = getToolBySlug(input.expected?.toolSlug)
  if (!tool || new URL(tool.websiteUrl).hostname.replace(/^www\./, '') !== input.expected.domain || tool.category !== input.expected.category) throw new Error('Catalog identity mismatch')
  const proposed = proposePlacement(input.session, input.expected, input.activation)
  appendPlacement(validatePaidPlacements(registry), proposed)
  console.log(JSON.stringify({ status: 'PROPOSAL_ONLY_REQUIRES_APPROVAL', proposed }, null, 2))
} catch {
  // Do not echo input content, paths, emails, or provider errors into logs.
  console.error('Placement preparation blocked. Check complete live payment evidence, exact catalog identity, approved timing, screenshot and existing registry conflicts.')
  process.exitCode = 1
}
