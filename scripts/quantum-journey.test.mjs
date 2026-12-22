import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blendSlots, collapse, resolveJourney } from '../src/lib/quantumJourney.js'

const zones = [{ bottom: 1000 }, { bottom: 1600 }, { bottom: 2200 }]

test('the active zone is the first whose bottom is below the line', () => {
  assert.deepEqual(resolveJourney(zones, 400, 100), { from: 0, to: 0, t: 0 })
  assert.deepEqual(resolveJourney(zones, 1300, 100), { from: 1, to: 1, t: 0 })
  assert.deepEqual(resolveJourney(zones, 5000, 100), { from: 2, to: 2, t: 0 })
  assert.equal(resolveJourney([], 10, 100), null)
})

test('near a boundary the object travels between neighbours', () => {
  assert.deepEqual(resolveJourney(zones, 900, 100), { from: 0, to: 1, t: 0 })
  assert.deepEqual(resolveJourney(zones, 1000, 100), { from: 0, to: 1, t: 0.5 })
  assert.deepEqual(resolveJourney(zones, 1100, 100), { from: 0, to: 1, t: 1 })
  assert.deepEqual(resolveJourney(zones, 1650, 100), { from: 1, to: 2, t: 0.75 })
})

test('slots blend centre and size with easing', () => {
  const a = { left: 0, top: 0, width: 100, height: 100 }
  const b = { left: 200, top: 400, width: 300, height: 300 }
  assert.deepEqual(blendSlots(a, b, 0), { x: 50, y: 50, size: 100 })
  assert.deepEqual(blendSlots(a, b, 1), { x: 350, y: 550, size: 300 })
  assert.deepEqual(blendSlots(a, b, 0.5), { x: 200, y: 300, size: 200 })
})

test('a state change collapses toward a point and swaps at the midpoint', () => {
  assert.deepEqual(collapse(0), { scale: 1, opacity: 1, useTarget: false })
  const middle = collapse(0.5)
  assert.ok(Math.abs(middle.scale - 0.1) < 1e-9)
  assert.equal(middle.useTarget, true)
  assert.ok(collapse(0.25).scale > .65)
  assert.ok(Math.abs(collapse(0.25).scale - collapse(0.75).scale) < 1e-9)
  assert.ok(collapse(1).scale > 0.999)
})
