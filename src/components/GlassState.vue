<template>
  <div class="glass-state" :class="{ 'is-live': live }" aria-hidden="true">
    <img class="glass-state-still" :src="stateFrameUrl(state, 'card', 0)" alt="" width="320" height="320" loading="lazy" decoding="async" />
    <canvas ref="canvas" width="320" height="320"></canvas>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { nearestLoaded } from '../lib/frameSequence'
import { stateFrameUrl } from '../data/quantumStates'

// A small glass state that rests on a still and turns a quarter each time `turns` increases
// (hover, focus or a tap on its card). Fetch only the arc the visitor requested.
const props = defineProps({
  state: { type: String, required: true },
  turns: { type: Number, default: 0 }
})

const COUNT = 48
const QUARTER = COUNT / 4
const SIZE = 320
const DURATION = 480
const CONCURRENCY = 4

const canvas = ref(null)
const live = ref(false)

const frames = new Array(COUNT)
let context
let position = 0
let drawnIndex = -1
let target = 0
let animation = null
let nextFrame = 0
let workers = 0
let disposed = false
let motionQuery

const ease = (t) => t * t * (3 - 2 * t)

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
      if (!animation && !motionQuery.matches) draw()
    })
    .catch(() => {})
    .finally(resolve)
})

// A second interaction can extend the current turn while the first frames decode.
const loadFrames = async () => {
  workers++
  while (nextFrame <= target && !disposed && !motionQuery.matches) {
    const index = nextFrame++ % COUNT
    if (!frames[index]) await loadFrame(index)
  }
  workers--
}

const animateTo = () => {
  if (animation) cancelAnimationFrame(animation.id)
  const from = position
  const started = performance.now()
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - started) / DURATION))
    position = from + (target - from) * ease(t)
    draw()
    if (t < 1 && !disposed) animation.id = requestAnimationFrame(step)
    else animation = null
  }
  animation = { id: requestAnimationFrame(step) }
}

watch(() => props.turns, (next, previous) => {
  if (disposed || motionQuery?.matches || next <= previous) return
  target += QUARTER * (next - previous)
  while (workers < CONCURRENCY && nextFrame <= target) loadFrames()
  animateTo()
})

const onMotionChange = () => {
  if (!motionQuery.matches) return
  if (animation) cancelAnimationFrame(animation.id)
  animation = null
  position = target = nextFrame = 0
  drawnIndex = -1
  live.value = false
}

onMounted(() => {
  context = canvas.value.getContext('2d')
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionQuery.addEventListener('change', onMotionChange)
})

onBeforeUnmount(() => {
  disposed = true
  motionQuery?.removeEventListener('change', onMotionChange)
  if (animation) cancelAnimationFrame(animation.id)
})
</script>
