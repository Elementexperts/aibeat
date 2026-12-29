import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
import { badgeEmbed, badgeAssetPath, BADGE_VARIANTS, LEGACY_BADGE_PATHS } from '../lib/aibeat-badges'
import { inspectAibeatLink, verifyAibeatLink } from '../lib/aibeat-link-verification'
const check = (html: string, slug = 'clemta') => inspectAibeatLink(html, 'badge', undefined, slug)
const htmlResponse = (body: string) => new Response(body, { headers: { 'content-type': 'text/html' } })

test('all six V2 embeds retain dimensions, nofollow, exact listing and valid raster fallbacks', async () => {
  for (const v of BADGE_VARIANTS) {
    const svg = fs.readFileSync('public' + badgeAssetPath(v.id, 'svg'), 'utf8')
    assert.match(svg, /<title id="title">Listed on AIBeat<\/title>/)
    assert.doesNotMatch(svg, /<script|<foreignObject|<animate|https?:\/\/(?!www.w3.org)/)
    for (const format of ['svg','png'] as const) {
      const embed = badgeEmbed('clemta', v.id, format)
      assert.match(embed, /rel="noopener noreferrer nofollow"/)
      assert.ok(check(embed).ok)
      assert.equal(check(embed).evidence?.matchedHref, 'https://aibeat.dev/tools/clemta')
      assert.equal(check(embed, 'inwista').ok, false)
      assert.equal(inspectAibeatLink(embed, 'badge').ok, false)
      const metadata = await sharp('public' + badgeAssetPath(v.id, format)).metadata()
      assert.equal(metadata.width, v.width * (format === 'png' ? 2 : 1))
      assert.equal(metadata.height, v.height * (format === 'png' ? 2 : 1))
    }
  }
})

test('legacy assets and home backlinks remain accepted with listing context', () => {
  for (const path of LEGACY_BADGE_PATHS) assert.ok(check(`<a href="https://aibeat.dev" rel="nofollow sponsored"><img src="https://aibeat.dev${path}" alt="Listed on AIBeat"></a>`).ok)
  assert.ok(check('<a href="https://aibeat.dev"><img src="https://aibeat.dev/badges/listed-on-aibeat.svg?v=1"></a>').ok)
})

test('unsafe embed inputs fail closed', () => {
  for (const slug of ['', '../clemta', 'Clemta', 'clemta?next=evil', 'clemta" onclick="x', 'https://evil.test', 'a%2fb']) assert.throws(() => badgeEmbed(slug, 'premium'))
  assert.throws(() => badgeEmbed('clemta', 'unknown' as never))
  assert.throws(() => badgeEmbed('clemta', 'premium', 'exe' as never))
})

test('inert, hidden, spoofed and unrelated images cannot satisfy verification', () => {
  const good = badgeEmbed('clemta', 'premium')
  for (const markup of [
    `<!-- ${good} -->`, `<script>${good}</script>`, `<template>${good}</template>`, `<div hidden>${good}</div>`, `<div style="display:none">${good}</div>`,
    good.replace('href=', 'data-href='), good.replace('src=', 'data-src='), good.replace('src=', 'data-note=" src=\'https://www.aibeat.dev/badges/v2/listed-on-aibeat-premium.svg\'" data-src='),
    good.replace('/badges/v2/listed-on-aibeat-premium.svg', '/tool-logos/clemta.png'), good.replace('https://www.aibeat.dev/tools/', 'https://evil.test/tools/'),
    good.replace('https://www.aibeat.dev/badges/', '/badges/'), good.replace('<img ', '<img srcset="https://evil.test/other.png 1x" '),
    good.replace('<img ', '<picture><source srcset="https://evil.test/x.png"><img ').replace(' /></a>', ' /></picture></a>'),
    good.replace('https://www.aibeat.dev/tools/clemta', 'javascript://www.aibeat.dev/tools/clemta'),
  ]) assert.equal(check(markup).ok, false, markup)
  assert.ok(check('<a href="https://aibeat.dev"><img src="https://example.com/unrelated.png"></a>' + good).ok)
})

test('server resolves website identity and rejects a mismatched listing before fetching', async () => {
  let calls = 0
  const fetchImpl = async () => { calls++; return htmlResponse(badgeEmbed('clemta', 'light', 'png')) }
  assert.ok((await verifyAibeatLink({ websiteUrl:'https://clemta.com/', verificationPageUrl:'https://clemta.com/about', verificationMethod:'badge', fetchImpl })).ok)
  assert.equal((await verifyAibeatLink({ websiteUrl:'https://clemta.com/', verificationPageUrl:'https://clemta.com/about', listingSlug:'inwista', verificationMethod:'badge', fetchImpl })).ok, false)
  assert.equal(calls, 1)
})

test('redirects cannot downgrade HTTPS or leave the official domain', async () => {
  for (const location of ['http://clemta.com/about','https://evil.test','https://[::1]/','https://user:pass@clemta.com/']) {
    let calls = 0
    const result = await verifyAibeatLink({ websiteUrl:'https://clemta.com/', verificationPageUrl:'https://clemta.com/about', verificationMethod:'badge', fetchImpl:async()=>{ calls++; return new Response('', { status:302, headers:{location} }) } })
    assert.equal(result.ok,false); assert.equal(calls,1)
  }
  assert.equal((await verifyAibeatLink({ websiteUrl:'https://one.co.uk/', verificationPageUrl:'https://other.co.uk/', verificationMethod:'badge', fetchImpl:async()=>{ throw Error('must not fetch') } })).ok,false)
})
