<template>
  <div v-if="enabled" ref="field" class="quantum-field" aria-hidden="true">
    <canvas ref="canvas"></canvas>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { nearestLoaded, progressiveOrder } from '../lib/frameSequence'
import { blendSlots, collapse, resolveJourney, runQuantumFrameHooks } from '../lib/quantumJourney'

// Pre-rendered Cycles glass, one full turn per state (see scripts/blender/).
const STATES = {
  main: { desktop: { count: 96, size: 800 }, mobile: { count: 48, size: 600 } },
  s020: { desktop: { count: 48, size: 640 }, mobile: { count: 48, size: 400 } },
  s120: { desktop: { count: 48, size: 640 }, mobile: { count: 48, size: 400 } },
  s142: { desktop: { count: 48, size: 640 }, mobile: { count: 48, size: 400 } }
}
const TURNS_PER_VIEWPORT = 0.5
const BLEND = 0.22 // of the viewport height, either side of a zone boundary
const CONCURRENCY = 4

const enabled = ref(false)
const field = ref(null)
const canvas = ref(null)

let device = 'desktop'
let base = 800
let context
let anchors = []
let stores = {}
let drawn = ''
let activeZone = null
let frameRequest = null
let idleHandle = null
let disposed = false
let lite = false
let motionQuery
let layoutQuery
let nearObserver
let generation = 0 // bumped when the frame set changes, so late loads from the old set are dropped

const frameUrl = (state, index) => `/media/wavefunction/${state}/${device}/${String(index).padStart(3, '0')}.avif`

const storeFor = (state) => {
  if (!stores[state]) {
    const { count } = STATES[state][device]
    stores[state] = { count, frames: new Array(count), started: false }
  }
  return stores[state]
}

const loadFrame = (state, index) => new Promise((resolve) => {
  const set = generation
  const image = new Image()
  image.decoding = 'async'
  image.fetchPriority = 'low'
  image.src = frameUrl(state, index)
  image.decode()
    .then(() => {
      if (disposed || set !== generation) return
      storeFor(state).frames[index] = image
      requestUpdate()
    })
    .catch(() => {})
    .finally(resolve)
})

const whenIdle = (callback) => {
  if ('requestIdleCallback' in window) idleHandle = window.requestIdleCallback(callback, { timeout: 2500 })
  else idleHandle = window.setTimeout(callback, 300)
}

// A state's first frame when its section comes near; the rest of the turn when the browser is idle.
const startLoading = async (state) => {
  const store = storeFor(state)
  if (store.started) return
  store.started = true
  const set = generation
  await loadFrame(state, 0)
  if (disposed || lite || set !== generation) return
  whenIdle(async () => {
    idleHandle = null
    const queue = progressiveOrder(store.count).filter((index) => !store.frames[index])
    const worker = async () => {
      while (queue.length && !disposed && set === generation) await loadFrame(state, queue.shift())
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  })
}

const isRendered = (element) => element.getClientRects().length > 0

// Zones in page order; each uses whichever of its slots the current layout shows.
const collectAnchors = () => {
  const zones = [...document.querySelectorAll('[data-quantum-zone]')]
  anchors = zones
    .map((zone) => {
      const id = zone.dataset.quantumZone
      const slot = [...document.querySelectorAll(`[data-quantum-slot~="${id}"]`)].find(isRendered)
      return slot ? { id, zone, slot, state: zone.dataset.quantumState } : null
    })
    .filter(Boolean)
  nearObserver?.disconnect()
  nearObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      const anchor = anchors.find((candidate) => candidate.zone === entry.target)
      if (anchor) startLoading(anchor.state)
    })
  }, { rootMargin: '150% 0px' })
  anchors.forEach((anchor) => nearObserver.observe(anchor.zone))
}

const slotOpacity = (slot) => {
  const value = parseFloat(slot.style.opacity)
  return Number.isFinite(value) ? value : 1
}

const setActiveZone = (zone) => {
  if (zone === activeZone) return
  activeZone?.classList.remove('is-quantum-active')
  zone?.classList.add('is-quantum-active')
  activeZone = zone
}

const update = () => {
  frameRequest = null
  if (!enabled.value || !field.value || !anchors.length) return
  runQuantumFrameHooks()

  const viewport = window.innerHeight
  const zones = anchors.map((anchor) => anchor.zone.getBoundingClientRect())
  const journey = resolveJourney(zones, viewport * 0.5, viewport * BLEND)
  const from = anchors[journey.from]
  const to = anchors[journey.to]
  const fromRect = from.slot.getBoundingClientRect()
  const toRect = to.slot.getBoundingClientRect()
  const travelling = journey.from !== journey.to
  const change = travelling && from.state !== to.state ? collapse(journey.t) : { scale: 1, opacity: 1, useTarget: journey.t >= 0.5 }
  const current = change.useTarget ? to : from
  setActiveZone(current.zone)

  const place = travelling ? blendSlots(fromRect, toRect, journey.t) : blendSlots(fromRect, fromRect, 0)
  const size = place.size * change.scale
  const opacity = (travelling
    ? slotOpacity(from.slot) + (slotOpacity(to.slot) - slotOpacity(from.slot)) * journey.t
    : slotOpacity(from.slot)) * change.opacity
  const onScreen = place.y + size / 2 > 0 && place.y - size / 2 < viewport

  field.value.style.opacity = onScreen ? opacity.toFixed(3) : '0'
  if (!onScreen || opacity <= 0.001) return
  field.value.style.transform = `translate3d(${(place.x - size / 2).toFixed(1)}px, ${(place.y - size / 2).toFixed(1)}px, 0) scale(${(size / base).toFixed(4)})`

  const store = storeFor(current.state)
  const target = Math.floor(Math.max(0, window.scrollY) / viewport * TURNS_PER_VIEWPORT * store.count) % store.count
  const index = nearestLoaded(target, (candidate) => Boolean(store.frames[candidate]), store.count)
  const key = `${current.state}:${index}`
  if (index < 0 || key === drawn) return
  context.clearRect(0, 0, base, base)
  context.drawImage(store.frames[index], 0, 0, base, base)
  drawn = key
}

function requestUpdate() {
  if (frameRequest === null && !disposed && enabled.value) frameRequest = requestAnimationFrame(update)
}

const onResize = () => {
  collectAnchors()
  requestUpdate()
}

// Phones and desktops use different frame sets; pick by the current width.
const useDevice = () => {
  device = layoutQuery.matches ? 'mobile' : 'desktop'
  base = device === 'mobile' ? 600 : 800
}

const sizeCanvas = () => {
  canvas.value.width = base
  canvas.value.height = base
  field.value.style.width = `${base}px`
  field.value.style.height = `${base}px`
  context = canvas.value.getContext('2d')
  drawn = ''
}

// Crossing the breakpoint (a rotated tablet, a resized window): switch frame sets and slots.
const onLayoutChange = () => {
  const previous = device
  useDevice()
  if (device === previous) return
  generation += 1
  stores = {}
  if (!enabled.value || !canvas.value) return
  sizeCanvas()
  collectAnchors()
  requestUpdate()
}

const start = async () => {
  enabled.value = true
  document.documentElement.classList.add('quantum-journey-on')
  await nextTick()
  if (disposed || !canvas.value) return
  sizeCanvas()
  collectAnchors()
  window.addEventListener('scroll', requestUpdate, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
  requestUpdate()
}

const stop = () => {
  enabled.value = false
  document.documentElement.classList.remove('quantum-journey-on')
  if (frameRequest !== null) cancelAnimationFrame(frameRequest)
  frameRequest = null
  setActiveZone(null)
  window.removeEventListener('scroll', requestUpdate)
  window.removeEventListener('resize', onResize)
}

// Reduced motion: no travelling object; each section shows a still (see .quantum-still).
const onMotionChange = () => (motionQuery.matches ? stop() : start())

onMounted(() => {
  layoutQuery = window.matchMedia('(max-width: 860px)')
  layoutQuery.addEventListener('change', onLayoutChange)
  useDevice()
  const connection = navigator.connection
  lite = Boolean(connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || ''))
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionQuery.addEventListener('change', onMotionChange)
  if (!motionQuery.matches) start()
})

onBeforeUnmount(() => {
  disposed = true
  stop()
  if (idleHandle !== null) {
    if ('cancelIdleCallback' in window) window.cancelIdleCallback(idleHandle)
    else window.clearTimeout(idleHandle)
  }
  nearObserver?.disconnect()
  motionQuery?.removeEventListener('change', onMotionChange)
  layoutQuery?.removeEventListener('change', onLayoutChange)
})
</script>
