import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HOME_LANGUAGES, HOME_LANGUAGE_ALTERNATES } from '../lib/home-locales'
import { localizedHomeResponse } from '../lib/localized-home-response'

test('localized homepage paths and hreflang defaults are stable', () => {
  assert.deepEqual(HOME_LANGUAGES.map(({ path }) => path), ['/', '/zh-hans', '/zh-hant', '/ja'])
  assert.equal(HOME_LANGUAGE_ALTERNATES['x-default'], 'https://www.aibeat.dev/')
  assert.equal(HOME_LANGUAGE_ALTERNATES.en, HOME_LANGUAGE_ALTERNATES['x-default'])
})

for (const { language, path } of HOME_LANGUAGES) {
  if (language === 'en') continue
  test(`serves a complete ${language} document, reciprocal links and clearly labelled English destinations`, async () => {
    const response = localizedHomeResponse(language)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('Content-Language'), language)
    assert.equal(response.headers.get('Content-Type'), 'text/html; charset=utf-8')
    const html = await response.text()
    assert.match(html, /<!doctype html>/i)
    assert.ok(html.includes(`<html lang="${language}">`))
    assert.ok(html.includes(`<link rel="canonical" href="https://www.aibeat.dev${path}">`))
    for (const [alt, href] of Object.entries(HOME_LANGUAGE_ALTERNATES)) {
      assert.ok(html.includes(`hreflang="${alt}" href="${href}"`))
    }
    for (const locale of HOME_LANGUAGES) {
      assert.ok(html.includes(`href="${locale.path}" lang="${locale.language}" hreflang="${locale.language}"`))
    }
    assert.equal(html.match(/aria-current="page"/g)?.length, 1)
    assert.equal(html.match(/\(English\)/g)?.length, 3)
    assert.match(html, /<h1>[^<]+<\/h1>/)
    assert.doesNotMatch(html, /<script/)
  })
}
