import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bevelOffset } from '../src/lib/glassOptics.js'

test('glass bends the background most at the rim and leaves the flat interior aligned', () => {
  assert.ok(Math.abs(bevelOffset(0) - 1) < 1e-10)
  let previous = 1
  for (let i = 1; i <= 100; i++) {
    const offset = bevelOffset(i / 100)
    assert.ok(offset >= 0 && offset < previous)
    previous = offset
  }
  assert.equal(bevelOffset(1), 0)
  assert.equal(bevelOffset(2), 0)
})
