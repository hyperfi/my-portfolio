<template>
  <div class="glass-state" :class="{ 'is-live': live }" aria-hidden="true">
    <img class="glass-state-still" :src="stateFrameUrl(state, 'card', 0)" alt="" width="320" height="320" loading="lazy" decoding="async" />
    <canvas ref="canvas" width="320" height="320"></canvas>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { nearestLoaded, progressiveOrder } from '../lib/frameSequence'
import { stateFrameUrl } from '../data/quantumStates'

// A small glass state that rests on a still and turns a quarter each time `turns` increases
// (hover, focus or a tap on its card). Frames load on the first turn, never before.
const props = defineProps({
  state: { type: String, required: true },
  turns: { type: Number, default: 0 }
})

const COUNT = 48
const QUARTER = COUNT / 4
const SIZE = 320
const DURATION = 760
const CONCURRENCY = 4

const canvas = ref(null)
const live = ref(false)

const frames = new Array(COUNT)
let context
let position = 0
let drawnIndex = -1
let target = 0
let animation = null
let loading = false
let disposed = false
let motionQuery

const easeOut = (t) => 1 - (1 - t) ** 3

const draw = () => {
  const index = nearestLoaded(Math.round(position) % COUNT, (candidate) => Boolean(frames[candidate]), COUNT)
  if (index < 0 || !context || index === drawnIndex) return
  drawnIndex = index
  context.clearRect(0, 0, SIZE, SIZE)
  context.drawImage(frames[index], 0, 0, SIZE, SIZE)
  live.value = true
}

const loadFrame = (index) => new Promise((resolve) => {
  const image = new Image()
  image.decoding = 'async'
  image.src = stateFrameUrl(props.state, 'card', index)
  image.decode()
    .then(() => {
      if (disposed) return
      frames[index] = image
      if (!animation) draw()
    })
    .catch(() => {})
    .finally(resolve)
})

// The quarter about to play first, then the rest of the turn coarse-to-fine.
const loadFrames = async () => {
  if (loading) return
  loading = true
  const start = Math.round(position)
  const next = Array.from({ length: QUARTER + 1 }, (_, step) => (start + step) % COUNT)
  const queue = [...next, ...progressiveOrder(COUNT).filter((index) => !next.includes(index))]
  const worker = async () => {
    while (queue.length && !disposed) await loadFrame(queue.shift())
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
}

const animateTo = () => {
  if (animation) cancelAnimationFrame(animation.id)
  const from = position
  const started = performance.now()
  const step = (now) => {
    const t = Math.min(1, (now - started) / DURATION)
    position = from + (target - from) * easeOut(t)
    draw()
    if (t < 1 && !disposed) animation.id = requestAnimationFrame(step)
    else animation = null
  }
  animation = { id: requestAnimationFrame(step) }
}

watch(() => props.turns, (next, previous) => {
  if (disposed || motionQuery?.matches || next <= previous) return
  target += QUARTER * (next - previous)
  loadFrames()
  animateTo()
})

onMounted(() => {
  context = canvas.value.getContext('2d')
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
})

onBeforeUnmount(() => {
  disposed = true
  if (animation) cancelAnimationFrame(animation.id)
})
</script>
