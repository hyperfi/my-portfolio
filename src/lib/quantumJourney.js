// One glass wavefunction travels down the home page. Sections mark *zones* (where a state is
// active) and *slots* (where the object should sit). These helpers decide where it is between them.

// Zones are consecutive; the boundary between zone i and i + 1 is zone i's bottom edge.
// Within `blend` pixels of a boundary (measured at `line`, usually mid-viewport) the object is
// travelling, with t running 0 → 1 from the earlier anchor to the later one.
export function resolveJourney(zones, line, blend) {
  if (!zones.length) return null
  for (let index = 0; index < zones.length - 1; index += 1) {
    const boundary = zones[index].bottom
    if (line >= boundary - blend && line <= boundary + blend) {
      return { from: index, to: index + 1, t: (line - (boundary - blend)) / (2 * blend) }
    }
  }
  const active = zones.findIndex((zone) => line < zone.bottom)
  const index = active === -1 ? zones.length - 1 : active
  return { from: index, to: index, t: 0 }
}

const smooth = (t) => t * t * (3 - 2 * t)

// Square placement (centre and size) part way between two slot rects.
export function blendSlots(a, b, t) {
  const e = smooth(Math.min(1, Math.max(0, t)))
  const ax = a.left + a.width / 2
  const ay = a.top + a.height / 2
  const bx = b.left + b.width / 2
  const by = b.top + b.height / 2
  return {
    x: ax + (bx - ax) * e,
    y: ay + (by - ay) * e,
    size: a.width + (b.width - a.width) * e
  }
}

// A state change reads as a collapse: the object shrinks toward a point, swaps state at the
// midpoint, and re-forms. Returns the size multiplier and which side's state to show.
export function collapse(t) {
  // Keep the lobes readable for most of the trip and shorten the small midpoint.
  const dip = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 3
  return { scale: 1 - 0.9 * dip, opacity: 1 - 0.45 * dip, useTarget: t >= 0.5 }
}

// Per-frame hooks: sections that move their own slots (the pinned chapter) update first,
// so the object reads their new positions in the same frame.
const hooks = new Set()
export function onQuantumFrame(hook) {
  hooks.add(hook)
  return () => hooks.delete(hook)
}
export function runQuantumFrameHooks() {
  hooks.forEach((hook) => hook())
}
