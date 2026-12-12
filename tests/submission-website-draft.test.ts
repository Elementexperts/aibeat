import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyWebsiteDraft, buildSubmissionDescription, parseDraftSite, readWebsiteDraft, websiteAutofillEnabled } from '../lib/submission-website-draft'
import { isPublicWebsiteIpv4 } from '../lib/public-website-html'

test('accepts a public HTTPS domain, discards queries and rejects unsupported destinations', () => {
  assert.equal(parseDraftSite('toolsite.com/product?draft=1#reviews')?.href, 'https://toolsite.com/product')
  for (const value of ['http://toolsite.com', 'https://localhost', 'https://toolsite.internal', 'https://192.168.1.1', 'https://[::1]', 'https://user@toolsite.com', 'https://toolsite.com:444']) {
    assert.equal(parseDraftSite(value), undefined, value)
  }
})

test('only public unicast IPv4 addresses pass the connection guard', () => {
  for (const ip of ['0.0.0.0','10.0.0.8','127.0.0.1','100.64.1.0','169.254.169.254','172.20.0.1','192.168.0.1','192.0.2.1','198.18.1.1','198.51.100.1','203.0.113.1','224.1.1.1','255.255.255.255','::1']) assert.equal(isPublicWebsiteIpv4(ip), false, ip)
  assert.equal(isPublicWebsiteIpv4('1.1.1.1'), true)
})

test('extracts editable details from structured data and resolves an HTTPS logo', () => {
  const html = '<head><script type="application/ld+json">{"@type":"SoftwareApplication","name":"Example &amp; Co","description":"Turn notes into searchable documents.","applicationCategory":"ProductivityApplication","logo":"/logo.svg"}</script></head>'
  assert.deepEqual(readWebsiteDraft(html, new URL('https://toolsite.com/launch')), {
    name: 'Example & Co', shortDescription: 'Turn notes into searchable documents.', description: 'Turn notes into searchable documents.', category: 'Productivity', logoUrl: 'https://toolsite.com/logo.svg',
  })
})

test('does not use hidden markup, browser-check pages, guessed categories or unsafe logos', () => {
  const url = new URL('https://toolsite.com')
  assert.deepEqual(readWebsiteDraft('<title>Just a moment</title><meta name="description" content="Challenge">', url), {})
  const draft = readWebsiteDraft('<head><!-- <meta name="description" content="ignored"> --><title>Tool</title><link rel="icon" href="data:image/svg+xml,abc"><meta name="application-category" content="Unclear"></head>', url)
  assert.equal(draft.name, 'Tool')
  assert.equal(draft.shortDescription, undefined)
  assert.equal(draft.category, undefined)
  assert.equal(draft.logoUrl, undefined)
})

test('autofill never overwrites a founder’s values or touches price, status or email', () => {
  const draft = { name: 'Imported', shortDescription: 'Public description', description: 'Imported details', category: 'Research', logoUrl: 'https://toolsite.com/icon.png' }
  assert.deepEqual(applyWebsiteDraft({ name: 'My title', shortDescription: '', description: 'My own details', category: 'Design', logoUrl: '', email: 'founder@toolsite.com', pricingModel: 'Free', productStatus: 'Live' }, draft), {
    name: 'My title', shortDescription: 'Public description', description: 'My own details', category: 'Design', logoUrl: 'https://toolsite.com/icon.png', email: 'founder@toolsite.com', pricingModel: 'Free', productStatus: 'Live',
  })
})

test('release enables autofill on Vercel without lifting the emergency off switch', () => {
  for (const environment of ['production', 'preview']) {
    assert.equal(websiteAutofillEnabled(environment, false, undefined), true)
    assert.equal(websiteAutofillEnabled(environment, false, '1'), false)
  }
  assert.equal(websiteAutofillEnabled(undefined, false, undefined), false)
  assert.equal(websiteAutofillEnabled(undefined, true, undefined), true)
})

test('fills both description fields from public metadata without repeating content on submission', () => {
  const details = 'A collaborative workspace for editors. '.repeat(10).trim()
  const draft = readWebsiteDraft('<meta name="twitter:description" content="' + details + '">', new URL('https://toolsite.com'))
  assert.equal(draft.description, details)
  assert.ok(draft.shortDescription && draft.shortDescription.length <= 220)
  const filled = applyWebsiteDraft({ name: '', shortDescription: '', description: '', category: '', logoUrl: '' }, draft)
  assert.equal(filled.description, details)
  assert.equal(buildSubmissionDescription(filled.shortDescription, filled.description), details)
  assert.equal(buildSubmissionDescription('Same blurb.', 'Same blurb.'), 'Same blurb.')
  assert.equal(buildSubmissionDescription('My summary.', 'Separate details.'), 'My summary.\n\nSeparate details.')
})
