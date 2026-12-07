import { execFileSync } from 'node:child_process'
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { config as loadEnv } from 'dotenv'
import { processAcknowledgments, isExplicitFree, eligibleReceipt, type ReceiptLedger } from '../lib/acknowledgment-drafts'
import { createReceiptSources, detectCheckoutHistory } from '../lib/acknowledgment-sources'
import { EmailSuppressionService, normalizeEmail } from '../lib/email-suppression'
import { createGmailDraft, getGmailDraftConfig } from '../lib/gmail-newsletter-draft'

loadEnv({ path: '.env.local', quiet: true })
const ledgerPath = 'data/acknowledgments/draft-ledger.json'
const rollout = Date.parse('2026-12-06T15:00:00Z')
const sevenDays = 7 * 86400 * 1000

async function main() {
  const dryRun = process.env.ACKNOWLEDGMENTS_DRY_RUN !== 'false'
  const directCheckout = process.env.ACK_DIRECT_STRIPE_LINKS === 'true'
  console.log('AIBeat acknowledgment direct Checkout links:', directCheckout ? 'enabled' : 'disabled')
  // Never backfill the pre-release form backlog.
  const since = new Date(Math.max(rollout, Date.now() - sevenDays))
  const channels = createReceiptSources(process.env)
  const rows = await channels.newReceipts(since)
  if (!rows.length) { console.log('AIBeat acknowledgments: no new eligible form records.'); return }
  const conf = getGmailDraftConfig({ ...process.env, GMAIL_DRAFT_TO: 'hello@aibeat.dev' })
  if (conf.fromEmail !== 'hello@aibeat.dev') throw new Error('Unexpected acknowledgment sender address')
  if (!dryRun && process.env.GITHUB_ACTIONS !== 'true') throw new Error('Use GitHub Actions for persistent draft checkpoints')
  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as ReceiptLedger
  if (!ledger || Array.isArray(ledger) || Object.entries(ledger).some(([k, v]) => !/^aibeat-ack-v1-[a-f0-9]{64}$/.test(k) || !['reserved','complete'].includes(v))) {
    throw new Error('Invalid acknowledgment ledger')
  }
  const suppression = new EmailSuppressionService()
  const free = rows.filter(row => row.kind === 'tool_submission' && eligibleReceipt(row) && isExplicitFree(row))
  const candidates = new Set<string>()
  const submissions = new Map<string,string>()
  for (const row of free) {
    try { const email = normalizeEmail(row.email || ''); candidates.add(email); submissions.set(row.id, email) } catch { /* invalid recipient */ }
  }

  let evidence = { complete: false, avoidOffer: new Set<string>() }
  if (process.env.STRIPE_ACK_READ_KEY && candidates.size) {
    try {
      const previousSelections = await channels.avoidOffersForHistory(candidates)
      evidence = await detectCheckoutHistory(candidates, submissions, process.env.STRIPE_ACK_READ_KEY)
      Array.from(previousSelections).forEach(email => evidence.avoidOffer.add(email))
    } catch { console.warn('Payment or plan lookup could not be verified. Drafts will not include promotional offers.') }
  }
  if (candidates.size && !evidence.complete) console.log('Spotlight offers withheld because payment evidence is not fully verified.')

  const checkpoint = async () => {
    writeFileSync(ledgerPath + '.tmp', JSON.stringify(ledger, null, 2) + '\n')
    renameSync(ledgerPath + '.tmp', ledgerPath)
    const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    git('add', '--', ledgerPath)
    if (git('diff', '--cached', '--name-only').trim()) {
      git('commit', '-m', 'chore(outreach): checkpoint acknowledgment drafts')
      git('pull', '--rebase', '--autostash', 'origin', 'main')
      git('push', 'origin', 'HEAD:main')
    }
  }
  const counts = await processAcknowledgments({
    rows, ledger, secret: conf.clientSecret, suppression, evidence, limit: 12, dryRun, save: checkpoint,
    directCheckout,
    create: (message, lookupOnly, reserve) => createGmailDraft({ message, config: conf, suppression, lookupOnly, beforeCreate: reserve }),
  })
  console.log('AIBeat acknowledgment draft totals:', JSON.stringify({ dryRun, ...counts }))
  if (counts.failed) process.exitCode = 1
}

main().catch(() => {
  console.error('Acknowledgment drafting stopped safely. Check private Supabase, Gmail configuration and checkpoint permissions. No automatic sending.')
  process.exitCode = 1
})
