// Helpers for a scroll-scrubbed image sequence that loops (frame count wraps to 0).

// Coarse frames first so the whole turn is usable early, then fill in the gaps.
// For 96 frames: 0, 8, 16 … then 4, 12, 20 … then 2, 6, 10 … then the odd ones.
export function progressiveOrder(count, firstStep = 8) {
  const order = []
  const seen = new Set()
  for (let step = firstStep; step >= 1; step = Math.floor(step / 2)) {
    for (let index = 0; index < count; index += step) {
      if (!seen.has(index)) {
        seen.add(index)
        order.push(index)
      }
    }
    if (step === 1) break
  }
  return order
}

// Scroll distance (in viewport heights) maps to a wrapped frame index.
export function frameForScroll(scrollY, viewportHeight, count, turnsPerViewport, offsetTurns = 0) {
  if (!count || viewportHeight <= 0) return 0
  const turns = Math.max(0, scrollY) / viewportHeight * turnsPerViewport + offsetTurns
  return ((Math.floor(turns * count) % count) + count) % count
}

// Closest frame that has finished loading, searching both directions around the loop.
export function nearestLoaded(target, isLoaded, count) {
  if (isLoaded(target)) return target
  for (let offset = 1; offset <= count / 2; offset += 1) {
    const ahead = (target + offset) % count
    if (isLoaded(ahead)) return ahead
    const behind = (target - offset + count) % count
    if (isLoaded(behind)) return behind
  }
  return -1
}

export const clamp01 = (value) => Math.min(1, Math.max(0, value))

const smooth = (t) => t * t * (3 - 2 * t)

// Piecewise interpolation between [progress, value] keyframes, eased between each pair.
export function interpolateKeyframes(keyframes, progress) {
  if (progress <= keyframes[0][0]) return keyframes[0][1]
  for (let index = 1; index < keyframes.length; index += 1) {
    const [end, to] = keyframes[index]
    if (progress <= end) {
      const [start, from] = keyframes[index - 1]
      const span = end - start
      return span <= 0 ? to : from + (to - from) * smooth((progress - start) / span)
    }
  }
  return keyframes[keyframes.length - 1][1]
}

// 0 outside [start, end], 1 inside, with a fade of `fade` progress at each edge.
export function fadeWindow(progress, start, end, fade = 0.05) {
  if (progress <= start - fade || progress >= end + fade) return 0
  if (progress < start) return smooth((progress - (start - fade)) / fade)
  if (progress > end) return smooth(((end + fade) - progress) / fade)
  return 1
}
