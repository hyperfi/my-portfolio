import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameForScroll, nearestLoaded, progressiveOrder } from '../src/lib/frameSequence.js'

test('progressive order covers every frame once, coarse frames first', () => {
  const order = progressiveOrder(96)
  assert.equal(order.length, 96)
  assert.equal(new Set(order).size, 96)
  assert.deepEqual(order.slice(0, 12), [0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88])
  assert.deepEqual(order.slice(12, 15), [4, 12, 20])
  assert.deepEqual(progressiveOrder(5, 8), [0, 4, 2, 1, 3])
})

test('scroll position maps to a wrapped frame index', () => {
  assert.equal(frameForScroll(0, 800, 96, 1), 0)
  assert.equal(frameForScroll(-50, 800, 96, 1), 0)
  assert.equal(frameForScroll(400, 800, 96, 1), 48)
  assert.equal(frameForScroll(800, 800, 96, 1), 0)
  assert.equal(frameForScroll(1000, 800, 96, 1), 24)
  assert.equal(frameForScroll(400, 800, 96, 0.5), 24)
  assert.equal(frameForScroll(100, 0, 96, 1), 0)
})

test('drag rotation wraps in either direction and stays relative to scroll', () => {
  assert.equal(frameForScroll(0, 800, 96, .5, -.125), 84)
  assert.equal(frameForScroll(0, 800, 48, .5, -2.125), 42)
  assert.equal(frameForScroll(400, 800, 96, .5, .875), 12)
  assert.equal(frameForScroll(400, 800, 96, .5, -.25), 0)
})

test('nearest loaded frame searches around the loop', () => {
  const loaded = new Set([0, 8, 90])
  const has = (index) => loaded.has(index)
  assert.equal(nearestLoaded(8, has, 96), 8)
  assert.equal(nearestLoaded(6, has, 96), 8)
  assert.equal(nearestLoaded(94, has, 96), 0)
  assert.equal(nearestLoaded(92, has, 96), 90)
  assert.equal(nearestLoaded(5, () => false, 96), -1)
})

test('keyframes interpolate with easing and hold at the ends', async () => {
  const { interpolateKeyframes } = await import('../src/lib/frameSequence.js')
  const keys = [[0, 0], [0.5, 10], [1, 10]]
  assert.equal(interpolateKeyframes(keys, -1), 0)
  assert.equal(interpolateKeyframes(keys, 0.25), 5)
  assert.ok(interpolateKeyframes(keys, 0.1) < 2, "eased start is slower than linear")
  assert.equal(interpolateKeyframes(keys, 0.5), 10)
  assert.equal(interpolateKeyframes(keys, 0.8), 10)
  assert.equal(interpolateKeyframes(keys, 2), 10)
})

test('fade window is 1 inside, 0 outside, eased at the edges', async () => {
  const { fadeWindow } = await import('../src/lib/frameSequence.js')
  assert.equal(fadeWindow(0.5, 0.3, 0.6, 0.1), 1)
  assert.equal(fadeWindow(0.1, 0.3, 0.6, 0.1), 0)
  assert.equal(fadeWindow(0.8, 0.3, 0.6, 0.1), 0)
  assert.ok(Math.abs(fadeWindow(0.25, 0.3, 0.6, 0.1) - 0.5) < 1e-9)
  assert.ok(Math.abs(fadeWindow(0.65, 0.3, 0.6, 0.1) - 0.5) < 1e-9)
})
