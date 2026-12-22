<template>
  <div ref="card" class="glass-state" :class="{ 'is-live': live }" aria-hidden="true">
    <img class="glass-state-still" :src="stateFrameUrl(state, 'card', 0)" alt="" width="320" height="320" loading="lazy" decoding="async" />
    <canvas ref="canvas" width="320" height="320"></canvas>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { stateFrameUrl } from '../data/quantumStates'

const props = defineProps({
  state: { type: String, required: true },
  turns: { type: Number, default: 0 }
})

const COUNT = 48
const QUARTER = COUNT / 4
const SIZE = 320
const DURATION = 480

const card = ref(null)
const canvas = ref(null)
const live = ref(false)

const frames = new Map()
let context
let motionQuery
let nearObserver
let stillFrame = 0
let requestId
let generation = 0
let busy = false
let queued = false
let disposed = false
let canPrefetch = false

function loadFrame(index, priority) {
  const cached = frames.get(index)
  if (cached) {
    if (priority === 'high') cached.image.fetchPriority = priority
    return cached.ready
  }

  const image = new Image()
  image.decoding = 'async'
  image.fetchPriority = priority
  image.src = stateFrameUrl(props.state, 'card', index)
  const ready = image.decode().then(() => image, () => {
    frames.delete(index)
    return null
  })
  frames.set(index, { image, ready })
  return ready
}

function loadTurn(start, priority) {
  return Promise.all(Array.from({ length: QUARTER }, (_, step) =>
    loadFrame((start + step + 1) % COUNT, priority)
  ))
}

async function turn() {
  if (!context || disposed || motionQuery.matches) return
  if (busy) {
    queued = true
    return
  }

  busy = true
  const currentGeneration = generation
  const start = stillFrame
  const images = await loadTurn(start, 'high')
  if (currentGeneration !== generation) return

  if (images.some(image => !image)) {
    busy = queued = false
    return
  }

  // Start the clock only after the whole arc is decoded. A cold or slow
  // connection can delay the start, but cannot change the playback cadence.
  let started
  let drawn = 0
  const step = now => {
    started ??= now
    const next = Math.min(QUARTER, Math.floor((now - started) * QUARTER / DURATION))
    if (next !== drawn) {
      context.clearRect(0, 0, SIZE, SIZE)
      context.drawImage(images[next - 1], 0, 0, SIZE, SIZE)
      live.value = true
      drawn = next
    }

    if (next < QUARTER) {
      requestId = requestAnimationFrame(step)
      return
    }

    requestId = undefined
    stillFrame = (start + QUARTER) % COUNT
    busy = false
    if (queued) {
      queued = false
      turn()
    } else if (canPrefetch) {
      loadTurn(stillFrame, 'low')
    }
  }
  requestId = requestAnimationFrame(step)
}

function reset() {
  generation++
  if (requestId !== undefined) cancelAnimationFrame(requestId)
  requestId = undefined
  busy = queued = false
  stillFrame = 0
  live.value = false
}

function syncMotion() {
  nearObserver?.disconnect()
  if (motionQuery.matches) {
    reset()
  } else if (canPrefetch) {
    nearObserver.observe(card.value)
  }
}

watch(() => props.turns, (next, previous) => {
  if (next > previous) turn()
})

onMounted(() => {
  context = canvas.value.getContext('2d')
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionQuery.addEventListener('change', syncMotion)

  const connection = navigator.connection
  canPrefetch = Boolean(context && 'IntersectionObserver' in window
    && !connection?.saveData && !/2g$/.test(connection?.effectiveType || ''))
  if (canPrefetch) {
    nearObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || motionQuery.matches || disposed) return
      nearObserver.disconnect()
      if (!busy) loadTurn(stillFrame, 'low')
    }, { rootMargin: '700px 0px' })
  }
  syncMotion()
})

onBeforeUnmount(() => {
  disposed = true
  nearObserver?.disconnect()
  motionQuery.removeEventListener('change', syncMotion)
  reset()
})
</script>
