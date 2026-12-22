// A circular bevel, viewed straight on. Snell's law gives the transmitted
// angle inside glass (n ≈ 1.5). The flat interior has no lateral offset.
export function bevelOffset(distance) {
  if (distance >= 1) return 0
  const angle = Math.asin(1 - Math.max(0, distance))
  const refracted = Math.asin(Math.sin(angle) / 1.5)
  return Math.tan(angle - refracted) / Math.sqrt(1.25)
}

// SVG displacement maps encode the source coordinates in red and green.
// Sample inward at each edge and preserve a neutral centre. One small map
// is stretched to each pane, so neither scrolling nor resizing needs JS.
export function bevelMap(width, height, rim) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const pixels = ctx.createImageData(width, height)
  const axis = (length) => Uint8ClampedArray.from({ length }, (_, i) => {
    const distance = Math.min(i, length - 1 - i) / rim
    return 127.5 + Math.sign(length / 2 - i) * 127.5 * bevelOffset(distance)
  })
  const red = axis(width)
  const green = axis(height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = 4 * (y * width + x)
      pixels.data[offset] = red[x]
      pixels.data[offset + 1] = green[y]
      pixels.data[offset + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas.toDataURL()
}
