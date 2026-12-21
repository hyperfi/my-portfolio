import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

// The mist that drifts behind the whole site: domain-warped value noise, as white wisps on transparency.
// It tiles, so it repeats across the viewport without a seam.
// Usage: node scripts/make-fog.mjs   (writes public/media/fog/mist.webp)
const SIZE = 512
let seed = 20161111
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

// Periodic value noise: the grid wraps, so the texture tiles without a seam.
const noise = (cells) => {
  const grid = Array.from({ length: cells * cells }, random)
  const at = (x, y) => grid[(((y % cells) + cells) % cells) * cells + (((x % cells) + cells) % cells)]
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10)
  return (u, v) => {
    const x = u * cells
    const y = v * cells
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    const fx = fade(x - ix)
    const fy = fade(y - iy)
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx
    const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx
    return top + (bottom - top) * fy
  }
}

const fbm = (octaves) => {
  const layers = octaves.map(([cells, weight]) => [noise(cells), weight])
  const total = octaves.reduce((sum, [, weight]) => sum + weight, 0)
  return (u, v) => layers.reduce((sum, [layer, weight]) => sum + layer(u, v) * weight, 0) / total
}

const base = fbm([[3, 1], [6, 0.6], [12, 0.34], [24, 0.18], [48, 0.09], [96, 0.04]])
const warpX = fbm([[2, 1], [4, 0.5]])
const warpY = fbm([[2, 1], [4, 0.5]])

const values = new Float32Array(SIZE * SIZE)
let low = Infinity
let high = -Infinity
for (let y = 0; y < SIZE; y += 1) {
  for (let x = 0; x < SIZE; x += 1) {
    const u = x / SIZE
    const v = y / SIZE
    // Warping the lookup turns round blobs into the long, torn wisps of real mist.
    const value = base(u + 0.45 * (warpX(u, v) - 0.5), v + 0.45 * (warpY(u + 0.4, v + 0.7) - 0.5))
    values[y * SIZE + x] = value
    low = Math.min(low, value)
    high = Math.max(high, value)
  }
}
// White wisps with clear gaps between them: the page tints them per theme through a mask, and the gaps
// give the frosted glass in front something to blur.
const alpha = Buffer.alloc(SIZE * SIZE)
values.forEach((value, index) => {
  const t = Math.min(1, Math.max(0, ((value - low) / (high - low) - 0.3) / 0.7))
  alpha[index] = Math.round(255 * t ** 1.35)
})
const softened = await sharp(alpha, { raw: { width: SIZE, height: SIZE, channels: 1 } }).blur(2.5).extractChannel(0).raw().toBuffer()
const pixels = Buffer.alloc(SIZE * SIZE * 4, 255)
softened.forEach((value, index) => {
  pixels[index * 4 + 3] = value
})

await mkdir('public/media/fog', { recursive: true })
await sharp(pixels, { raw: { width: SIZE, height: SIZE, channels: 4 } })
  .webp({ quality: 80, alphaQuality: 100, effort: 6 })
  .toFile('public/media/fog/mist.webp')
console.log('[fog] public/media/fog/mist.webp')
