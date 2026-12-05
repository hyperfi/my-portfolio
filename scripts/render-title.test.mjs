import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderTitleHtml } from './render-title.mjs'

test('renders inline maths with KaTeX and leaves the rest as text', () => {
  const html = renderTitleHtml('Collective excitations in $^{150}\\mathrm{Gd}$')
  assert.ok(html.startsWith('Collective excitations in <span class="katex">'))
  assert.ok(html.includes('150'))
  assert.ok(!html.includes('$'))
})

test('renders several expressions in one title', () => {
  const html = renderTitleHtml('Across the $Z=64$ chain: $\\mathrm{B(E3)}$ values')
  assert.equal(html.match(/class="katex"/g).length, 2)
  assert.ok(html.endsWith(' values'))
})

test('escapes HTML in plain text', () => {
  assert.equal(renderTitleHtml('Spin <3 & "pairs"'), 'Spin &lt;3 &amp; &quot;pairs&quot;')
})

test('keeps lone, escaped or unclosed dollar signs as text', () => {
  assert.equal(renderTitleHtml('Costs $ 5 and $10'), 'Costs $ 5 and $10')
  assert.equal(renderTitleHtml('Price \\$5'), 'Price $5')
  assert.equal(renderTitleHtml(''), '')
  assert.equal(renderTitleHtml(null), '')
})

test('never throws on invalid TeX', () => {
  assert.doesNotThrow(() => renderTitleHtml('Broken $\\frac{1$ title'))
})
