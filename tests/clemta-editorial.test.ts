import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { TOOLS } from '../lib/data'
import { toolMetadata, toolSchema } from '../lib/tool-seo'
import { buildWeeklyToolsNewsletter, PICTORY_PARTNER_HTML } from '../lib/weekly-tools-newsletter'
const slugs = ['loraai-anime-lora-training','loomis-drawing','mock-interview-practice','walktru','deartale','astrodaivika','audio2text','clemta']
const disclaimer = 'Availability, eligibility and fees vary by service; bank account approval is not guaranteed.'
const disclosure = 'Partner disclosure: Clemta is an AIBeat partner.'
test('Clemta content and Batch 11 retain accurate scope and explicit disclosures', () => {
 const tool = TOOLS.find(t => t.slug === 'clemta')!
 const article = fs.readFileSync('content/articles/clemta-us-company-formation-for-international-founders.mdx','utf8')
 const n = buildWeeklyToolsNewsletter({slugs, now:new Date('2026-12-09T12:00:00Z')})
 for(const content of [tool.description, article, n.plainText, n.html]) {
  assert.ok(content.includes(disclaimer)); assert.ok(content.includes(disclosure))
  assert.match(content,/EIN application assistance/)
  assert.match(content,/support with applicable state and federal tax filing requirements/)
  assert.doesNotMatch(content,/EIN acquisition|20,000|pre.EIN|Mercury|automatic payment categorization|automated bookkeeping/i)
 }
 assert.equal(toolSchema(tool)['@type'],'Service')
 assert.equal(toolMetadata(tool).alternates?.canonical,'https://www.aibeat.dev/tools/clemta')
 assert.equal(tool.affiliateUrl,'https://clemta.com/')
 assert.match(n.subject,/tools and founder services/)
 assert.match(n.html, /Sponsored partner spotlight/)
 assert.match(n.subject, /and Clemta$/)
 assert.doesNotMatch(n.html, /Pictory/)
 const after = buildWeeklyToolsNewsletter({slugs, now:new Date('2026-12-18T16:00:00Z')})
 assert.ok(after.html.includes(PICTORY_PARTNER_HTML))
 assert.match(article,/slug: "clemta-us-company-formation-for-international-founders"/)
})
