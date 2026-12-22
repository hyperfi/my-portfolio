<template>
  <div v-if="enabled" ref="field" class="quantum-field" aria-hidden="true">
    <canvas ref="canvas"></canvas>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { frameForScroll, nearestLoaded, progressiveOrder } from '../lib/frameSequence'
import { stateFrameUrl } from '../data/quantumStates'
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
const emit = defineEmits(['interactive', 'state'])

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
const idleHandles = new Set()
let offsetTurns = 0
let disposed = false
let lite = false
let motionQuery
let layoutQuery
let nearObserver
let generation = 0 // bumped when the frame set changes, so late loads from the old set are dropped

function rotate(delta) {
  offsetTurns = (offsetTurns + delta) % 1
  requestUpdate()
}
defineExpose({ rotate })

const storeFor = (state) => {
  if (!stores[state]) {
    const { count } = STATES[state][device]
    stores[state] = { count, frames: new Array(count), started: false, loaded: 0 }
  }
  return stores[state]
}

const loadFrame = (state, index) => new Promise((resolve) => {
  const set = generation
  const image = new Image()
  image.decoding = 'async'
  image.fetchPriority = 'low'
  image.src = stateFrameUrl(state, device, index)
  image.decode()
    .then(() => {
      if (disposed || set !== generation) return
      const store = storeFor(state)
      store.frames[index] = image
      store.loaded++
      if (state === 'main' && store.loaded === 2) emit('interactive', true)
      requestUpdate()
    })
    .catch(() => {})
    .finally(resolve)
})

const whenIdle = (callback) => {
  const run = () => {
    idleHandles.delete(handle)
    callback()
  }
  const handle = 'requestIdleCallback' in window
    ? window.requestIdleCallback(run, { timeout: 2500 })
    : window.setTimeout(run, 300)
  idleHandles.add(handle)
}

const resetFrames = () => {
  generation++
  stores = {}
  idleHandles.forEach((handle) => {
    if ('cancelIdleCallback' in window) window.cancelIdleCallback(handle)
    else window.clearTimeout(handle)
  })
  idleHandles.clear()
  emit('interactive', false)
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
      return slot ? { id, zone, slot, state: zone.dataset.quantumState, image: slot.querySelector('img') } : null
    })
    .filter(Boolean)
  nearObserver?.disconnect()
  nearObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!enabled.value || !entry.isIntersecting) return
      const anchor = anchors.find((candidate) => candidate.zone === entry.target)
      if (anchor) startLoading(anchor.state)
    })
  }, { rootMargin: '65% 0px' })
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
  if (zone?.dataset.quantumZone.startsWith('research-')) emit('state', zone.dataset.quantumState)
}

const currentFrame = (state, viewport, offset = 0) => {
  const store = storeFor(state)
  const target = frameForScroll(window.scrollY, viewport, store.count, TURNS_PER_VIEWPORT, offset)
  const index = nearestLoaded(target, (candidate) => Boolean(store.frames[candidate]), store.count)
  return store.frames[index]
}

// Stacked layouts can show two states at once. Turn each in its own slot so
// the model never crosses a paragraph or leaves a gap ahead of the next one.
const updateInline = (anchor, viewport) => {
  const rect = anchor.slot.getBoundingClientRect()
  if (rect.bottom <= 0 || rect.top >= viewport) return
  const frame = currentFrame(anchor.state, viewport)
  if (frame && frame.src !== anchor.image.src) anchor.image.src = frame.src
}

const update = () => {
  frameRequest = null
  if (!enabled.value || !field.value || !anchors.length) return
  runQuantumFrameHooks()

  const viewport = window.innerHeight
  const mobile = device === 'mobile'
  if (mobile) anchors.slice(1).forEach((anchor) => updateInline(anchor, viewport))
  const zones = (mobile ? anchors.slice(0, 1) : anchors).map((anchor) => anchor.zone.getBoundingClientRect())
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

  const frame = currentFrame(current.state, viewport, current.id === 'chapter' ? offsetTurns : 0)
  if (!frame) {
    field.value.style.opacity = '0'
    return
  }
  if (frame.src === drawn) return
  context.clearRect(0, 0, base, base)
  context.drawImage(frame, 0, 0, base, base)
  drawn = frame.src
}

function requestUpdate() {
  if (frameRequest === null && !disposed && enabled.value) frameRequest = requestAnimationFrame(update)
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
  resetFrames()
  if (!enabled.value || !canvas.value) return
  sizeCanvas()
  collectAnchors()
  requestUpdate()
}

const start = async () => {
  enabled.value = true
  await nextTick()
  if (disposed || !enabled.value || !canvas.value) return
  sizeCanvas()
  collectAnchors()
  window.addEventListener('scroll', requestUpdate, { passive: true })
  window.addEventListener('resize', requestUpdate, { passive: true })
  requestUpdate()
}

const stop = () => {
  enabled.value = false
  nearObserver?.disconnect()
  resetFrames()
  if (frameRequest !== null) cancelAnimationFrame(frameRequest)
  frameRequest = null
  setActiveZone(null)
  window.removeEventListener('scroll', requestUpdate)
  window.removeEventListener('resize', requestUpdate)
}

// Reduced motion: no travelling object; each section shows a still (see .quantum-still).
const onMotionChange = () => (motionQuery.matches ? stop() : start())

onMounted(() => {
  layoutQuery = window.matchMedia('(max-width: 860px)')
  layoutQuery.addEventListener('change', onLayoutChange)
  useDevice()
  const connection = navigator.connection
  lite = Boolean(connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || ''))
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce), (max-height: 599px)')
  motionQuery.addEventListener('change', onMotionChange)
  if (!motionQuery.matches) start()
})

onBeforeUnmount(() => {
  disposed = true
  stop()
  motionQuery?.removeEventListener('change', onMotionChange)
  layoutQuery?.removeEventListener('change', onLayoutChange)
})
</script>
