import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ToolsPage, { metadata } from '../app/tools/page'
import { TOOLS } from '../lib/data'
import { filterDirectoryTools, parseDirectoryFilters } from '../lib/directory-filters'

const markup = renderToStaticMarkup(createElement(ToolsPage))
const reviewListings = TOOLS.filter(tool => tool.listingType !== 'website')
const categories = Array.from(new Set(reviewListings.map(tool => tool.category)))
const unescape = (value: string) => value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")

test('every category is a native link to its exact existing directory filter', () => {
  const nav = markup.match(/<nav\b[^>]*aria-label="Browse tool categories"[^>]*>([\s\S]*?)<\/nav>/)![1]
  const links = Array.from(nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g))
  assert.equal(links.length, categories.length)
  links.forEach((match, index) => {
    const url = new URL(unescape(match[1]), 'https://example.invalid')
    assert.equal(url.pathname, '/directory')
    assert.deepEqual(Array.from(url.searchParams.keys()), ['category'])
    const filters = parseDirectoryFilters(url.searchParams, categories)
    assert.equal(filters.category, categories[index])
    const results = filterDirectoryTools(TOOLS, filters)
    assert.ok(results.length)
    assert.ok(results.every(tool => tool.category === categories[index]))
  })
})

test('tool reviews provide a labelled native GET search using the existing q convention', () => {
  const form = markup.match(/<form\b[^>]*>([\s\S]*?)<\/form>/)!
  assert.match(form[0], /action="\/directory"/)
  assert.match(form[0], /method="get"/)
  assert.match(form[0], /role="search"/)
  assert.match(form[1], /<label[^>]*for="tools-search"/)
  assert.match(form[1], /<input[^>]*id="tools-search"[^>]*name="q"[^>]*type="search"/)
  assert.match(form[1], /<button[^>]*type="submit"/)
})

test('each review listing keeps one permanent detail link and a semantic product heading', () => {
  const cards = Array.from(markup.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g))
  assert.equal(cards.length, reviewListings.length)
  cards.forEach((card, index) => {
    const links = Array.from(card[1].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g))
    assert.equal(links.length, 1)
    assert.ok(links[0][1].includes(`href="/tools/${reviewListings[index].slug}"`))
    assert.match(links[0][1], /aria-label="View details for /)
    assert.match(links[0][2], /<h2\b/)
    assert.doesNotMatch(links[0][2], /<(?:a|button|input)\b/)
  })
})

test('review counts and cards come from the same catalog without changing its order', () => {
  assert.ok(markup.includes(`${reviewListings.length} tools listed.`))
  const cards = Array.from(markup.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g))
  const detailSlugs = cards.map(card => card[1].match(/href="\/tools\/([^"]+)"/)![1])
  assert.deepEqual(detailSlugs, reviewListings.map(tool => tool.slug))
  assert.equal(new Set(detailSlugs).size, reviewListings.length)
})

test('tools canonical stays permanent and category filtering stays on directory', () => {
  assert.deepEqual(metadata.alternates, { canonical: '/tools' })
  assert.doesNotMatch(markup, /href="\/tools\?category=/)
})
