import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TOOLS, getFeaturedTools, getPopularTools, getToolRatingLabel, getToolPopularityScore } from '../lib/data'
import { toolMetadata, toolSchema } from '../lib/tool-seo'
import { selectWeeklyTools } from '../lib/weekly-tools-newsletter'
import { catalogSitemapEntries } from '../lib/catalog-sitemap'
import { groupSubmissions } from '../lib/submission-automation'
import { mergeToolCatalog, productIdentity } from '../lib/automated-tool-catalog'
import { SUBMITTED_TOOLS } from '../data/submitted-tools'

test('reviewed submissions are unique listings with valid internal alternatives', () => {
  assert.equal(SUBMITTED_TOOLS.length, 738)
  assert.equal(new Set(TOOLS.map(t => t.slug)).size, TOOLS.length)
  for (const tool of SUBMITTED_TOOLS) {
    assert.equal(TOOLS.filter(t => t.slug === tool.slug).length, 1)
    assert.equal(TOOLS.filter(t => productIdentity(t.websiteUrl) === productIdentity(tool.websiteUrl)).length, 1)
    assert.equal(getFeaturedTools().some(t => t.slug === tool.slug), tool.featured)
    assert.equal(tool.affiliateUrl, tool.websiteUrl)
    assert.equal(new URL(tool.websiteUrl).protocol, 'https:')
    for (const slug of tool.alternatives) assert.ok(TOOLS.some(t => t.slug === slug), slug)
  }
  assert.deepEqual(getFeaturedTools().slice(0, 4).map(t => t.slug), SUBMITTED_TOOLS.filter(t => t.featured).slice(0, 4).map(t => t.slug))
  assert.equal(TOOLS.filter(t => t.slug === 'toolsvio').length, 1)
  assert.ok(getFeaturedTools().some(t => t.slug === 'toolsvio'))
  const preview = TOOLS.find(t => t.slug === 'removebgtools')!
  assert.match(preview.tagline, /still in development/)
  assert.match(preview.pricing, /not yet available/)
  assert.equal(TOOLS.find(t => t.slug === 'modelrush')?.pricingType, 'paid')
})

test('unscored listings display no invented score and keep ranking finite', () => {
  for (const tool of SUBMITTED_TOOLS) {
    assert.equal(tool.rating, null)
    assert.equal(getToolRatingLabel(tool), 'Not yet rated')
    assert.ok(Number.isFinite(getToolPopularityScore(tool)))
  }
  assert.equal(getToolRatingLabel({ rating: 4.5 }), 'AIBeat Score 4.5')
  assert.equal(getPopularTools().length, TOOLS.length)
})

test('requested featured listings and PawCinema identity are correct', () => {
  for (const slug of ['openfate', 'pregnancy-ai']) assert.ok(getFeaturedTools().some(t => t.slug === slug));
  assert.equal(TOOLS.find(t => t.slug === 'pawcinema')?.name, 'PawCinema');
  assert.ok(!TOOLS.some(t => t.slug === 'support-pawcinema-com'));
});

test('Currawong Web remains a standard unscored listing', () => {
  const tool = TOOLS.find(t => t.slug === 'currawong-web');
  assert.ok(tool);
  assert.equal(tool.featured, false);
  assert.equal(tool.rating, null);
  assert.equal(tool.name, 'Currawong Web');
});


test('ShopChief has one standard listing with factual signup credits and no invented score', () => {
  const tool = TOOLS.find(t => t.slug === 'shopchief')!
  assert.ok(tool)
  assert.equal(tool.featured, false)
  assert.equal(tool.rating, null)
  assert.match(tool.pricing, /1,500 free signup credits/)
  assert.equal(tool.websiteUrl, 'https://shopchief.ai/')
})

test('Clemta is an unscored business service linked directly without an affiliate offer', () => {
  const tool = TOOLS.find(tool => tool.slug === 'clemta')
  assert.ok(tool)
  assert.equal(tool.listingType, 'service')
  assert.equal(tool.category, 'Business')
  assert.equal(tool.rating, null)
  assert.equal(tool.featured, false)
  assert.equal(tool.websiteUrl, 'https://clemta.com/')
  assert.equal(tool.affiliateUrl, tool.websiteUrl)
  assert.equal(tool.affiliateOffer, undefined)
  assert.match(tool.description, /AIBeat partner/)
})


test('December 9 review adds four standard tools and updates Math AI without a duplicate', () => {
  for (const slug of ['mp4tosrt', 'juice-1', 'erpclimb', 'the-drive-ai']) {
    const tool = TOOLS.find(t => t.slug === slug)
    assert.ok(tool)
    assert.equal(tool.featured, false)
    assert.equal(SUBMITTED_TOOLS.find(t => t.slug === slug)?.rating, null)
    assert.equal(tool.logoUrl, '/tool-logos/' + slug + '.png')
  }
  assert.deepEqual(TOOLS.filter(t => ['mathai.io', 'math-gpt.ai'].includes(productIdentity(t.websiteUrl))).map(t => t.slug), ['homework-helper'])
  assert.equal(TOOLS.find(t => t.slug === 'homework-helper')?.websiteUrl, 'https://mathai.io/')
})

test('December 10 submissions are standard listings with official icon paths', () => {
  for (const slug of ['decorateyourtree', 'giftablesong', 'localena', 'trustmyip-gptbot-verifier']) {
    const tool = TOOLS.find(t => t.slug === slug)
    assert.ok(tool)
    assert.equal(tool.featured, false)
    assert.equal(tool.rating, null)
    assert.equal(tool.logoUrl, '/tool-logos/' + slug + '.png')
  }
  assert.match(TOOLS.find(t => t.slug === 'trustmyip-gptbot-verifier')?.description || '', /does not show whether a specific page is reachable/)
})


test('December submissions remain standard, private-contact-free and pricing-qualified', () => {
  const expected = [
    ['gmb-briefcase-ai-website-builder', 'https://gmbbriefcase.com/', 'paid'],
    ['doremi', 'https://www.doremi.ai/', 'freemium'],
    ['bpm-finder-online', 'https://bpmfinderonline.com/', 'freemium'],
    ['mashup-maker', 'https://mashup-maker.com/', 'freemium'],
  ] as const
  for (const [slug, url, pricingType] of expected) {
    const matches = SUBMITTED_TOOLS.filter(tool => tool.slug === slug)
    assert.equal(matches.length, 1)
    const tool = matches[0]
    assert.equal(tool.websiteUrl, url)
    assert.equal(tool.affiliateUrl, url)
    assert.equal(tool.directoryPublishedAt, '2026-12-11T13:07:04.822Z')
    assert.equal(tool.pricingType, pricingType)
    assert.equal(tool.featured, false)
    assert.equal(tool.rating, null)
    assert.equal('email' in tool, false)
    assert.equal(JSON.stringify(tool).includes('@'), false)
  }
  assert.match(TOOLS.find(t => t.slug === 'gmb-briefcase-ai-website-builder')!.pricing, /not confirmed/)
  assert.match(TOOLS.find(t => t.slug === 'doremi')!.pricing, /annual billing/)
  assert.match(TOOLS.find(t => t.slug === 'mashup-maker')!.pricing, /60-second/)
})

test('editorial scores apply to reviewed directory entries only', () => {
  for (const [slug, score] of [
    ['wordcraft-online', 4.1],
    ['sprites', 4.5],
    ['mytattoo', 4.1],
    ['rapvideogenerator-io', 4.2],
    ['seedance-ai', 4.4],
    ['vamireverse', 4.6],
    ['mingle', 4.5],
    ['qalam', 4.2],
    ['mindlyflow', 4.6],
    ['turnshift', 4.4],
    ['video-ai-maker', 4],
    ['imagetoimageai-dev', 4.1],
    ['daily-guess-games', 4.2],
    ['floorplan-chat', 4.3],
    ['ai-panel', 4.1],
    ['mybotmart', 4.3],
    ['blockposter-ai', 4.2],
    ['muse-image-2', 4.2],
    ['skydive-ai', 4.2],
    ['omnibarta', 4.3],
    ['hproxy-mcp', 4.5],
    ['sam-3d', 4.3],
    ['spritemo', 4.2],
    ['vamiguard', 4.6],
    ['kenoodl', 4.5],
    ['ai-minecraft-skin-creator', 4.2],
    ['nano-banana-net', 4.2],
    ['shuffle-ai', 4.2],
    ['stemtab', 4.2],
    ['max-video-ai', 4.5],
    ['haiper-ai', 4.4],
    ['tesla-wrap-gallery', 4.2],
    ['wav-ai', 4.2],
    ['coding-tools-mcp', 4.1],
    ['arteontools-mcp', 4.1],
    ['replyless', 4.5],
    ['china-care-atlas', 4.6],
    ['kitline', 4], ['emaildj', 4.2], ['notfair', 4.3], ['jevjob', 4.1],
    ['photo-background-changer', 4], ['coloringpage-ai', 4], ['hum-to-search', 4],
    ['topkaroge', 4.1], ['solveacross', 4.1], ['mojisuu', null],
  ] as const) {
    assert.equal(TOOLS.find(tool => tool.slug === slug)?.rating, score, slug)
  }
})


test('Riffwise offers iPhone and iPad support while retaining its standard desktop listing', () => {
  const tool = TOOLS.find(tool => tool.slug === 'riffwise')
  assert.ok(tool)
  assert.match(tool.tagline, /desktop Chrome, iPhone, and iPad/)
  assert.match(tool.description, /keyboard in compatible apps on iPhone and iPad/)
  assert.match(tool.demoDescription ?? '', /desktop Chrome demo on X/)
  assert.equal(tool.appStoreUrl, 'https://apps.apple.com/us/app/riffwise-ai-reply-assistant/id6835486695')
  assert.equal(new URL(tool.chromeWebStoreUrl!).searchParams.get('utm_campaign'), 'riffwise_202611')
  assert.equal(tool.featured, false)
  assert.equal(tool.rating, null)
  assert.deepEqual(TOOLS.filter(tool => tool.appStoreUrl).map(tool => tool.slug), ['riffwise'])
})


test('December 16 retry batch lists three distinct standard entries', () => {
  const entries = ['drawlesson', 'clean-voice-app', 'free-tools-ai'].map(slug => {
    const tool = TOOLS.find(tool => tool.slug === slug)
    assert.ok(tool)
    assert.ok(Number.isFinite(Date.parse(tool.directoryPublishedAt ?? '')))
    assert.equal(tool.featured, false)
    assert.equal(tool.editorialScoreOnly, true)
    return tool
  })
  assert.deepEqual(entries.map(tool => tool.pricingType), ['freemium', 'freemium', 'free'])
  assert.equal(entries[2].listingType, 'website')
  assert.match(entries[1].pricing, /10 signup credits/)
})


test('December 16 editorial batch keeps the new listings standard and distinct', () => {
  const slugs = ["editimgtext","newsongai","merchant-interview-system","free-ai-image-editor","vidbreak","maxrouter","openpond","coworking-price-index","zentor","allinvestview","multifate","ai-image-to-3d","massvai"]
  for (const slug of slugs) {
    const matches = TOOLS.filter(tool => tool.slug === slug)
    assert.equal(matches.length, 1, slug)
    assert.equal(matches[0].featured, false)
    assert.equal(matches[0].editorialScoreOnly, true)
    assert.equal(matches[0].affiliateUrl, matches[0].websiteUrl)
  }
  const merchant = TOOLS.find(tool => tool.slug === 'merchant-interview-system')!
  const launchOS = TOOLS.find(tool => tool.slug === 'launch-os')!
  assert.notEqual(productIdentity(merchant.websiteUrl), productIdentity(launchOS.websiteUrl))
  assert.equal(TOOLS.find(tool => tool.slug === 'coworking-price-index')?.listingType, 'website')
})

test('December 16 approved scores match all eighteen editorial submissions', () => {
  for (const [slug, score] of [
  ['drawlesson', 4.1],
  ['clean-voice-app', 4],
  ['free-tools-ai', 4],
  ['zentor', 4.1],
  ['allinvestview', 4.3],
  ['multifate', 4],
  ['ai-image-to-3d', 4.3],
  ['massvai', 4.1],
  ['lansy-desk', 4.5],
  ['maxrouter', 4.1],
  ['mp4tosrt', 4],
  ['openpond', 4.3],
  ['coworking-price-index', 4.3],
  ['vidbreak', 4.2],
  ['free-ai-image-editor', 4.2],
  ['merchant-interview-system', 4.2],
  ['newsongai', 4],
  ['editimgtext', 4],
  ] as const) {
    const tool = TOOLS.find(t => t.slug === slug)
    assert.ok(tool, slug)
    assert.equal(tool.rating, score, slug)
    assert.equal(tool.editorialScoreOnly, true, slug)
    assert.equal(getToolRatingLabel(tool), `AIBeat Score ${score}`, slug)
    assert.equal(SUBMITTED_TOOLS.find(t => t.slug === slug)?.rating, null, slug)
  }
})

test('listing-only editorial scores preserve overview titles and website markup', () => {
  assert.match(String(toolMetadata(TOOLS.find(t => t.slug === 'drawlesson')!).title), /Features, Pricing & Alternatives/)
  for (const slug of ['free-tools-ai', 'coworking-price-index']) {
    const site = TOOLS.find(t => t.slug === slug)!
    assert.equal(site.listingType, 'website')
    assert.equal(toolSchema(site)['@type'], 'WebPage')
    assert.equal('aggregateRating' in toolSchema(site), false)
  }
})


test('late December 16 batch adds three standard listings without duplicating Multifate', () => {
  for (const [slug, score] of [['asmrhooklab', 4.1], ['orzoni', 4.4], ['lumi', 4.3]] as const) {
    const tool = TOOLS.find(t => t.slug === slug)
    assert.ok(tool, slug)
    assert.equal(tool.featured, false)
    assert.equal(tool.rating, score)
    assert.equal(tool.logoUrl, `/tool-logos/${slug}.webp`)
  }
  assert.equal(TOOLS.find(t => t.slug === 'asmrhooklab')?.pricingType, 'paid')
  assert.equal(TOOLS.filter(t => t.slug === 'multifate').length, 1)
  assert.equal(TOOLS.find(t => t.slug === 'multifate')?.rating, 4)
})

test('Neko Arcade is a free website resource', () => {
  const tool = TOOLS.find(t => t.slug === 'neko-arcade')
  assert.ok(tool)
  assert.equal(tool.websiteUrl, 'https://nekoarcade.com/')
  assert.equal(tool.listingType, 'website')
  assert.equal(tool.pricingType, 'free')
  assert.equal(tool.rating, 4)
  assert.equal(tool.featured, false)
  assert.equal(tool.logoUrl, '/tool-logos/neko-arcade.webp')
})


test('December 17 reviews add standard unsponsored listings with local logos', () => {
  for (const [slug, score] of [
    ['kerox', 4.5],
    ['otobiz', 4.3],
    ['raphael-ai', 4.3],
    ['colorz', 4.2],
    ['ai-hairstyle-changer', 4.1],
    ['cleanyourtv-ai', 4.5],
    ['couple-video', 4],
    ['anyshare', 4.2],
    ['wordcraft-online', 4.1],
  ] as const) {
    const item = TOOLS.find(tool => tool.slug === slug)
    assert.ok(item, slug)
    assert.equal(item.rating, score)
    assert.equal(item.featured, false)
    assert.equal(item.logoUrl, '/tool-logos/' + slug + '.webp')
    assert.equal(readFileSync('public' + item.logoUrl).subarray(8, 12).toString(), 'WEBP')
    assert.ok(item.directoryPublishedAt)
  }
})


test('December 21 batch keeps distinct products, paid custom services and private contacts separate', () => {
  const slugs = [
  "outdoorops",
  "capitalops",
  "healthops",
  "fundingops",
  "learncircle",
  "coachcircle",
  "buildcircle",
  "legalcircle",
  "protectcircle",
  "estatecircle",
  "creatorcircle",
  "creditcircle",
  "mortgagecircle",
  "advisorycircle",
  "fundingcircle",
  "retailcircle",
  "portrait-to-skin",
  "video-grid",
  "creatememe",
  "bits-and-bobbers",
  "tudo",
  "tempboxy",
  "agenthivex",
  "nova-flex",
  "metar-ws-weather-data-api",
  "facia",
  "memeboing",
  "sheru-bhai-photo-generator",
  "cursive-signature",
  "feutex-mcp",
  "raprap",
  "pixzoo",
  "dentalcircle",
  "fitnesscircle",
  "propertycircle",
  "hospitalitycircle",
  "wellnesscircle",
  "taxcircle",
  "healthcircle",
  "wealthcircle",
  "insurance-agency-crm-launch-automation",
  "kixps",
  "physics-ai"
]
  const added = SUBMITTED_TOOLS.filter(tool => slugs.includes(tool.slug))
  assert.equal(added.length, 43)
  assert.equal(new Set(added.map(tool => productIdentity(tool.websiteUrl))).size, added.length)
  assert.equal(new Set(added.map(tool => tool.name.toLowerCase())).size, added.length)
  for (const tool of added) {
    assert.equal(tool.rating, null)
    assert.equal(tool.featured, false)
    assert.equal(tool.affiliateUrl, tool.websiteUrl)
    assert.equal(JSON.stringify(tool).includes('@'), false)
    assert.equal('submissionId' in tool, false)
    assert.equal(TOOLS.filter(other => productIdentity(other.websiteUrl) === productIdentity(tool.websiteUrl)).length, 1)
  }
  const services = added.filter(tool => new URL(tool.websiteUrl).hostname === 'launchautomation.ai')
  assert.equal(services.length, 25)
  for (const tool of services) {
    assert.equal(tool.listingType, 'service')
    assert.equal(tool.pricingType, 'paid')
    if (tool.slug === 'insurance-agency-crm-launch-automation') {
      assert.ok(tool.pricing.includes('$997 per month plus $97 per agent seat'))
    } else {
      assert.match(tool.pricing, /quote|scope/i)
    }
    assert.match(tool.description, /sample data|demonstrations/i)
  }
  for (const slug of ['raprap', 'creatememe', 'memeboing', 'sheru-bhai-photo-generator']) {
    assert.equal(added.find(tool => tool.slug === slug)?.pricingType, 'paid')
  }
  assert.ok(!SUBMITTED_TOOLS.some(tool => new URL(tool.websiteUrl).hostname.endsWith('16688.com.cn')))
})

test('Managed insurance service has its own listing and BlueVeta omits the old minimum', () => {
  const managed = TOOLS.find(t => t.slug === 'done-for-you-insurance-crm')!
  assert.equal(managed.websiteUrl, 'https://launchautomation.ai/dfy')
  assert.equal(managed.pricingType, 'paid')
  assert.equal(managed.listingType, 'service')
  assert.ok(managed.pricing.includes('$497 per month'))
  assert.equal(TOOLS.find(t => t.slug === 'insurance-agency-crm-launch-automation')!.websiteUrl, 'https://launchautomation.ai/agency')
  const blue = TOOLS.find(t => t.slug === 'bluevetaupright')!
  assert.ok(blue.pricing.includes('3\u00a2 per credit'))
  assert.doesNotMatch([blue.pricing, ...blue.cons].join(' '), /\$3 minimum/i)
})

test('editorial maintenance keeps retired product out of imports, sitemap and weekly selections', () => {
  const slug = 'shorts-creator-kit'
  const url = 'https://keizokoo.gumroad.com/l/' + slug + '/?utm_source=test'
  const renamed = { ...TOOLS[0], slug: 'another-slug', websiteUrl: url }
  assert.deepEqual(mergeToolCatalog([renamed], [{ ...TOOLS[0], slug }]), [])
  assert.deepEqual(groupSubmissions([{ id: 'removed', email: 'qa@example.org', created_at: '2027-01-01', status: 'NEW', payload: { url } }]), [])
  assert.throws(() => selectWeeklyTools({ slugs: [slug], limit: 1 }), /unknown tool/)
  const urls = catalogSitemapEntries(TOOLS).map(entry => entry.url)
  assert.ok(!urls.some(u => u.endsWith('/' + slug)))
  assert.ok(!TOOLS.some(t => t.alternatives.includes(slug)))
  for (const id of ['openfini', 'bitpont-mcp']) {
    assert.equal(urls.filter(u => u === 'https://www.aibeat.dev/tools/' + id).length, 1)
  }
  const product = TOOLS.find(t => t.slug === 'openfini')!
  for (const [slug, score] of [
    ['openfini', 4.2],
    ['tools-list-hq', 4.1],
    ['super-ai-boom', 4.1],
    ['lobbyclip', 4],
    ['tunemori', 4.2],
  ] as const) {
    const listing = TOOLS.find(t => t.slug === slug)!
    assert.equal(listing.rating, score, slug)
    assert.equal(listing.editorialScoreOnly, true, slug)
  }
  assert.equal(product.featured, false)
  assert.equal(product.pricingType, 'free')
  assert.equal(TOOLS.find(t => t.slug === 'bitpont-mcp')?.rating, 4.1)
})
