import { allowMarketing } from './helpers/suppression'
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { parseDailyManualLeads } from '../lib/daily-manual-outreach-leads'
import { buildGenericMimeMessage, createUnaddressedNewsletterDraft, createGmailDraft, validateWeeklyReviewRecipient } from '../lib/gmail-newsletter-draft'
import { buildOutreachDraft } from '../lib/gmail-outreach-drafts'
import { buildWeeklyToolsNewsletter, PICTORY_PARTNER_HTML, selectWeeklyTools } from '../lib/weekly-tools-newsletter'
import { TOOLS, type Tool } from '../lib/data'

function tool(index: number): Tool {
  return { slug: `tool-${index}`, name: `Tool ${index}`, tagline: `Useful workflow ${index}`, description: '', category: 'AI Tools', logo: '#000', logoInitials: 'T', logoUrl: `https://example.com/${index}.png`, rating: 4, pricing: 'Free', pricingType: 'free', affiliateUrl: `https://tool${index}.example`, websiteUrl: `https://tool${index}.example`, featured: true, pros: [], cons: [], alternatives: [] }
}

test('Delibora replaces the partner slot through December 8 UTC+5 before Clemta takes the next issue', () => {
  const tools = Array.from({ length: 8 }, (_, i) => tool(i + 1))
  for (const date of ['2026-11-28T19:00:00Z', '2026-12-04T16:00:00Z', '2026-12-08T18:59:59.999Z']) {
    const n = buildWeeklyToolsNewsletter({ tools, now: new Date(date) })
    assert.match(n.subject, /Delibora/)
    assert.match(n.html, /Sponsored spotlight/)
    assert.match(n.html, /tool-logos\/delibora.png/)
    assert.match(n.plainText, /utm_campaign=delibora_dec2026/)
    assert.doesNotMatch(n.html + n.plainText + n.subject, /Pictory|Cpiabd20|20% OFF/)
    assert.equal(n.selectedTools.length, 8)
    assert.match(n.plainText, /Unsubscribe/)
  }
  for (const date of ['2026-11-28T18:59:59.999Z', '2026-12-13T19:00:00Z']) {
    const n = buildWeeklyToolsNewsletter({ tools, now: new Date(date) })
    assert.ok(n.html.includes(PICTORY_PARTNER_HTML))
    assert.match(n.subject, /Pictory discount/)
    assert.doesNotMatch(n.html + n.plainText, /Delibora/)
  }
})

test('Clemta has one separately keyed sponsored issue with untracked links', () => {
  const tools = Array.from({ length: 8 }, (_, i) => tool(i + 1))
  const prior = buildWeeklyToolsNewsletter({ tools, now: new Date('2026-12-08T18:59:59.999Z') })
  assert.match(prior.key, /^aibeat-weekly-tools-2026-W50-[a-f0-9]{24}$/)
  for (const date of ['2026-12-08T19:00:00Z', '2026-12-11T16:00:00Z', '2026-12-13T18:59:59.999Z']) {
    const n = buildWeeklyToolsNewsletter({ tools, now: new Date(date) })
    assert.match(n.key, /^aibeat-weekly-tools-clemta-2026-12-11-2026-W5[01]-[a-f0-9]{24}$/)
    assert.notEqual(n.key, prior.key)
    assert.match(n.subject, /and Clemta$/)
    assert.match(n.html, /images\/partners\/clemta\/icon-blue.png/)
    for (const body of [n.html, n.plainText]) {
      assert.ok(body.includes('https://www.aibeat.dev/tools/clemta'))
      assert.match(body, /Sponsored partner spotlight/)
      assert.match(body, /Partner disclosure/)
      assert.doesNotMatch(body, /Pictory|Delibora|utm_|[?&]fpr=|Cpiabd20/)
    }
    assert.equal(n.selectedTools.length, 8)
  }
  const next = buildWeeklyToolsNewsletter({ tools, now: new Date('2026-12-15T16:00:00Z') })
  assert.match(next.subject, /Pictory discount/)
  assert.notEqual(next.key, prior.key)
})

test('the eight-tool Packt issue switches back to Pictory at workshop start', () => {
  const slugs = ['lansy-desk', 'maxrouter', 'mp4tosrt', 'openpond', 'coworking-price-index', 'vidbreak', 'free-ai-image-editor', 'merchant-interview-system']
  const before = buildWeeklyToolsNewsletter({ slugs, now: new Date('2026-12-16T15:59:59.999Z') })
  assert.ok(before.html.includes(PICTORY_PARTNER_HTML))
  for (const date of ['2026-12-16T16:00:00Z', '2026-12-18T16:00:00Z', '2026-12-19T14:29:59.999Z']) {
    const issue = buildWeeklyToolsNewsletter({ now: new Date(date) })
    assert.match(issue.subject, /a Packt workshop$/)
    assert.deepEqual(issue.selectedTools.map(tool => tool.slug), slugs)
    assert.equal(issue.key, before.key, 'regenerating the same batch updates the draft')
    assert.match(issue.html, /aff=aibeat&amp;discount=AIBEAT20/)
    assert.match(issue.plainText, /aff=aibeat&discount=AIBEAT20/)
    for (const body of [issue.html, issue.plainText]) {
      assert.match(body, /Affiliate partner feature · Packt/)
      assert.match(body, /AIBeat may earn a commission/)
      assert.doesNotMatch(body, /Pictory|Clemta|Delibora/)
    }
  }
  const after = buildWeeklyToolsNewsletter({ slugs, now: new Date('2026-12-19T14:30:00Z') })
  assert.ok(after.html.includes(PICTORY_PARTNER_HTML))
  assert.match(after.subject, /Pictory discount$/)
  assert.doesNotMatch(after.html + after.plainText, /Packt|AIBEAT20/)
})

test('weekly tools draft contains exactly eight current tools and preserves Pictory promotion verbatim', () => {
  const tools = Array.from({ length: 10 }, (_, index) => tool(index + 1))
  const newsletter = buildWeeklyToolsNewsletter({ tools, now: new Date('2026-09-04T16:00:00Z') })
  assert.deepEqual(newsletter.selectedTools.map((item) => item.slug), ['tool-1', 'tool-2', 'tool-3', 'tool-4', 'tool-5', 'tool-6', 'tool-7', 'tool-8'])
  assert.equal(newsletter.html.includes(PICTORY_PARTNER_HTML), true)
  assert.match(newsletter.html, /Cpiabd20/)
  assert.match(newsletter.html, /Affiliate disclosure/)
  assert.match(newsletter.key, /2026-W36/)
})

test('weekly tool slug override is explicit and rejects missing or incomplete selections', () => {
  const tools = Array.from({ length: 8 }, (_, index) => tool(index + 1))
  assert.deepEqual(selectWeeklyTools({ tools, slugs: tools.map((item) => item.slug) }).map((item) => item.slug), tools.map((item) => item.slug))
  assert.throws(() => selectWeeklyTools({ tools, slugs: ['missing', ...tools.slice(1).map((item) => item.slug)] }), /unknown tool slug/)
  assert.throws(() => selectWeeklyTools({ tools, slugs: tools.slice(0, 7).map((item) => item.slug) }), /exactly 8/)
})

test('weekly newsletter includes a visible unsubscribe route in both alternatives', () => {
  const newsletter = buildWeeklyToolsNewsletter()
  assert.match(newsletter.html, /href="https:\/\/www.aibeat.dev\/unsubscribe"[^>]*>Unsubscribe from AIBeat Weekly/)
  assert.match(newsletter.plainText, /Unsubscribe from AIBeat Weekly: https:\/\/www.aibeat.dev\/unsubscribe/)
  assert.doesNotMatch(newsletter.subject, /Gift|^Fwd:|^Re:/)
})

test('MIME preserves Unicode bodies, folds encoded headers, and uses bounded lines and boundaries', () => {
  const body = 'Useful tools — 世界 🎵\n'.repeat(200)
  const raw = buildGenericMimeMessage({ to: 'review@example.com', subject: '世界 🎵 '.repeat(40), plainText: body, html: `<p>${body}</p>`, key: 'k'.repeat(180) }, { fromName: 'AIBeat, Weekly', fromEmail: 'hello@aibeat.dev' })
  assert.match(raw, /Date: .+ GMT\r\n/)
  assert.match(raw, /Message-ID: <[^>]+@aibeat.dev>/)
  assert.ok(raw.split('\r\n').every((line) => line.length <= 998))
  const boundary = raw.match(/boundary="([^"]+)"/)![1]
  assert.ok(boundary.length <= 70)
  const textPart = raw.split(`--${boundary}`)[1].split('\r\n\r\n')[1].trim()
  assert.ok(textPart.split('\r\n').every((line) => line.length <= 76))
  assert.equal(Buffer.from(textPart, 'base64').toString('utf8'), body)
  assert.doesNotMatch(raw, /List-Unsubscribe-Post:/)
})

test('weekly draft recipient must be one reviewer, with no header injection or lists', () => {
  validateWeeklyReviewRecipient('editor@example.com')
  for (const address of ['a@example.com,b@example.com', 'a@example.com\r\nBcc: b@example.com', 'Editor <a@example.com>', 'a@example.com.']) {
    assert.throws(() => validateWeeklyReviewRecipient(address), /one bare review email/)
  }
})

test('outreach draft uses approved spreadsheet facts, qualified metrics, and no guarantees', () => {
  const imported = parseDailyManualLeads('website,email,source,tool_name,category,personalized_opening\nexample.ai,hello@example.ai,Product Hunt,Example AI,Productivity,Saw your workflow launch on Product Hunt.', new Date('2026-09-07T16:00:00Z'))
  const draft = buildOutreachDraft(imported.leads[0], new Date('2026-09-07T16:00:00Z'))
  assert.equal(draft.to, 'hello@example.ai')
  for (const body of [draft.plainText, draft.html]) {
    assert.ok(body.includes('submit your tool for free'))
    assert.ok(body.includes('https://www.aibeat.dev/submit?plan=free'))
    assert.ok(body.includes('For a limited time, you can also save 20% on Featured Placement with SPOTWELCOME20 or on Spotlight Pro with SPOTPRO20.'))
    assert.ok(body.includes('AIBeat this past month'))
    assert.ok(body.includes('10K+ new users, 700+ tool submissions and 925.4K total queries.'))
    assert.ok(body.includes('Our directory lists 707 tools.'))
    assert.doesNotMatch(body, /November|3,300 active users|111 tools|1,000 subscribers/)
  }
  assert.doesNotMatch(draft.plainText, /100,000|150,000/)
  assert.match(draft.plainText, /14 days/)
  assert.match(draft.plainText, /aren’t guaranteed/)
  assert.match(draft.key, /^aibeat-outreach-spotlight-v1-/)
  assert.doesNotMatch(buildGenericMimeMessage(draft, { fromName: 'AIBeat', fromEmail: 'hello@aibeat.dev' }), /drafts\/send/)
})

test('suppressed contacts cannot produce outreach drafts', () => {
  const imported = parseDailyManualLeads('website,email,source,tool_name\nexample.ai,privacy@example.ai,Manual,Example AI')
  assert.throws(() => buildOutreachDraft(imported.leads[0]), /not approved/)
})

test('spreadsheet import rejects malformed addresses before any Gmail draft can be built', () => {
  const imported = parseDailyManualLeads('website,email,source,tool_name\nexample.ai,hello@example.ai.,Manual,Example AI\nexample.ai,�admin@example.ai,Manual,Example AI')
  assert.equal(imported.leads.length, 0)
  assert.deepEqual(imported.errors.map((item) => item.row), [2, 3])
})

test('daily Gmail outreach has no fixed draft cap and Monday schedule is retired', () => {
  const script = readFileSync('scripts/create-gmail-outreach-drafts.ts', 'utf8')
  const daily = readFileSync('.github/workflows/daily-lead-discovery.yml', 'utf8')
  const monday = readFileSync('.github/workflows/monday-gmail-outreach-drafts.yml', 'utf8')
  assert.match(script, /Number.POSITIVE_INFINITY/)
  assert.match(daily, /npm run outreach:gmail-drafts/)
  assert.doesNotMatch(monday, /schedule:|outreach:gmail-drafts/)
})

test('weekly selection includes newly prepended featured tools and excludes nonfeatured entries', () => {
  const tools = [tool(99), { ...tool(98), featured: false }, ...Array.from({ length: 9 }, (_, i) => tool(i + 1))]
  assert.deepEqual(selectWeeklyTools({ tools }).map((t) => t.slug), ['tool-99', 'tool-1', 'tool-2', 'tool-3', 'tool-4', 'tool-5', 'tool-6', 'tool-7'])
  assert.throws(() => selectWeeklyTools({ tools, slugs: Array(8).fill('tool-1') }), /duplicate/)
})

test('weekly tool images use absolute URLs and copy does not invent launch dates', () => {
  const tools = Array.from({ length: 8 }, (_, i) => ({ ...tool(i + 1), logoUrl: '/tool-logos/example.png' }))
  const newsletter = buildWeeklyToolsNewsletter({ tools })
  assert.match(newsletter.html, /src="https:\/\/www.aibeat.dev\/tool-logos\/example.png"/)
  assert.doesNotMatch(newsletter.html + newsletter.plainText, /last 10 days/)
})


test('batch identity follows the selected set and ISO week, preserving display order', () => {
  const slugs = selectWeeklyTools().map(t => t.slug)
  const build = (selection: string[], day = 14) => buildWeeklyToolsNewsletter({ slugs: selection, now: new Date(Date.UTC(2026, 11, day)) })
  const original = build(slugs)
  const reversed = build([...slugs].reverse(), 18)
  assert.equal(original.key, reversed.key)
  assert.deepEqual(reversed.selectedTools.map(t => t.slug), [...slugs].reverse())
  assert.notEqual(original.key, build(slugs, 21).key)
  const replacement = TOOLS.find(t => !slugs.includes(t.slug))!
  assert.notEqual(original.key, build([replacement.slug, ...slugs.slice(1)]).key)
})

test('only an exact weekly batch updates a draft, preserving other and legacy drafts', async () => {
  const key = buildWeeklyToolsNewsletter({ now: new Date('2026-09-11') }).key
  for (const stored of [key, key + '-other', key.slice(0, -25), key.slice(0, -24) + 'another-batch']) {
    const calls: Array<{ url: string; init?: RequestInit }> = []
    const result = await createGmailDraft({ suppression: allowMarketing,
      message: { key, to: 'hello@aibeat.dev', subject: 'Updated tools', plainText: 'Astrea and Sistava', html: '<p>Astrea and Sistava</p>' },
      config: { clientId: 'client', clientSecret: 'secret', refreshToken: 'refresh', to: 'hello@aibeat.dev', fromEmail: 'hello@aibeat.dev' },
      updateExisting: true,
      fetchImpl: async (url, init) => {
        calls.push({ url: String(url), init })
        if (String(url).includes('oauth2')) return Response.json({ access_token: 'token' })
        if (String(url).includes('/drafts?')) return String(url).includes('pageToken=next') ? Response.json({ drafts: [{ id: 'existing' }] }) : Response.json({ drafts: [], nextPageToken: 'next' })
        if (init?.method === 'POST') return Response.json({ id: 'new' })
        if (init?.method === 'PUT') return Response.json({ id: 'existing' })
        return Response.json({ message: { payload: { headers: [{ name: 'X-AIBeat-Newsletter-Key', value: stored }] } } })
      },
    })
    assert.equal(result.created, stored !== key)
    assert.equal(result.duplicate, false)
    assert.equal(calls.at(-1)?.init?.method, stored === key ? 'PUT' : 'POST')
    assert.match(calls.at(-1)!.url, stored === key ? /drafts\/existing$/ : /drafts$/)
    assert.ok(calls.every(({ url }) => !url.includes('/send')))
    const mime = Buffer.from(JSON.parse(String(calls.at(-1)?.init?.body)).message.raw, 'base64url').toString()
    assert.match(mime, /Subject: =\?UTF-8/)
    assert.ok(mime.includes(Buffer.from('Astrea and Sistava').toString('base64')))
  }
})

test('daily draft keeps the approved branded offer static and only personalizes the short intro', () => {
  const imported = parseDailyManualLeads('website,email,source,tool_name,category,personalized_opening,product_benefit\nexample.ai,hello@example.ai,Manual,Example & AI,Productivity,Your document workflow caught my eye. This old sentence should not appear.,An old benefit note')
  const draft = buildOutreachDraft({ ...imported.leads[0], first_name: 'Ada' })
  assert.match(draft.plainText, /Hi Ada,\s+Your document workflow caught my eye\./)
  assert.doesNotMatch(draft.plainText, /old benefit note|old sentence/)
  const other = buildOutreachDraft({
    ...imported.leads[0], first_name: 'Jo & Team', tool_name: 'Launch & Learn', source: 'BetaList daily discovery',
    personalized_opening: 'Scraped source prose should not be pasted into the message.', discovery_run_id: 'fixture-run',
  })
  assert.match(other.plainText, /I came across Launch & Learn on BetaList\./)
  assert.match(other.html, /Hi Jo &amp; Team,.*Launch &amp; Learn on BetaList/)
  assert.doesNotMatch(other.plainText, /Scraped source prose/)
  assert.equal(other.subject, draft.subject)
  assert.equal(other.key, draft.key)
  assert.equal(other.plainText.slice(other.plainText.indexOf('AIBeat this past month')), draft.plainText.slice(draft.plainText.indexOf('AIBeat this past month')))
  for (const body of [draft.plainText, draft.html]) {
    for (const token of ['Simple Placement', 'Featured Placement', 'Spotlight Pro', 'SPOTWELCOME20', 'SPOTPRO20',
      '$3.99', '$15.96', '$39.99', 'https://www.aibeat.dev/submit#submission-form',
      'https://www.linkedin.com/company/aibeatnews/', '15%', 'opt out', 'Delibora', 'Clemta']) {
      assert.ok(body.includes(token), `Missing ${token}`)
    }
    assert.match(body, /Already submitted\?/)
    assert.doesNotMatch(body, /SPOTPARTNER15|{{GREETING}}|{{LEAD_OPENING}}|buy\.stripe\.com/)
  }
})

test('minimal or unsafe daily lead fields still produce a short, clean introduction', () => {
  const minimal = parseDailyManualLeads('website,email,source\nminimal.ai,hello@minimal.ai,Manual').leads[0]
  assert.match(buildOutreachDraft(minimal).plainText, /I came across Minimal and wanted to share our Spotlight options/)
  const untrusted = buildOutreachDraft({
    ...minimal, source: 'Product Hunt daily discovery', tool_name: 'https://other.example',
    first_name: '<img onerror=alert(1)>', personalized_opening: '<a href="https://other.example">Open me</a>',
  })
  assert.match(untrusted.plainText, /Hi,\s+I wanted to share our Spotlight options with your team\./)
  assert.doesNotMatch(untrusted.html, /onerror|other\.example/)
})

test('news and tool drafts omit recipients and preserve manually addressed drafts', async () => {
  const env = { GMAIL_CLIENT_ID: 'mock', GMAIL_CLIENT_SECRET: 'mock', GMAIL_REFRESH_TOKEN: 'mock', GMAIL_FROM_EMAIL: 'editor@example.org', GMAIL_DRAFT_TO: 'blocked@example.org' }
  for (const key of ['aibeat-weekly-news', 'aibeat-weekly-tools-batch']) {
    const message = { subject: 'Preview', key, html: '<p>News</p>', plainText: 'News' }
    for (const header of ['', 'To', 'Cc', 'Bcc']) {
      let writes = 0
      const mock: typeof fetch = async (url, init) => {
        if (String(url).endsWith('/token')) return Response.json({ access_token: 'mock' })
        if (String(url).includes('/drafts?')) return Response.json({ drafts: header ? [{ id: 'item' }] : [] })
        if (String(url).includes('/drafts/item?')) {
          assert.ok(String(url).includes('metadataHeaders=' + header))
          return Response.json({ message: { payload: { headers: [{ name: 'X-AIBeat-Newsletter-Key', value: key }, { name: header, value: 'manual@example.org' }] } } })
        }
        assert.ok(String(url).endsWith('/drafts'))
        assert.equal(init?.method, 'POST')
        const raw = Buffer.from(JSON.parse(String(init.body)).message.raw, 'base64url').toString()
        assert.doesNotMatch(raw, /^(To|Cc|Bcc):|blocked@example.org/im)
        assert.ok(raw.includes('X-AIBeat-Newsletter-Key: ' + key))
        writes++
        return Response.json({ id: 'new' })
      }
      const result = createUnaddressedNewsletterDraft(message, env, mock)
      if (header) await assert.rejects(result, /already has recipients/)
      else assert.ok((await result).created)
      assert.equal(writes, header ? 0 : 1)
    }
  }
})
