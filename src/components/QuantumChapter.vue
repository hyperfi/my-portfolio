<template>
  <section
    ref="root"
    class="quantum-chapter"
    aria-labelledby="quantum-chapter-title"
    data-quantum-zone="chapter"
    data-quantum-state="main"
  >
    <div class="quantum-stage">
      <div ref="glow" class="quantum-glow" aria-hidden="true"></div>
      <div ref="slot" class="quantum-object quantum-slot" data-quantum-slot="chapter" aria-hidden="true">
        <img class="quantum-still" src="/media/wavefunction/main/desktop/000.avif" alt="" width="800" height="800" loading="lazy" decoding="async" />
      </div>

      <div ref="intro" class="quantum-beat quantum-beat--intro">
        <p class="quantum-kicker">Rendered with Quantum Volume, my Blender add-on</p>
        <h2 id="quantum-chapter-title">Probability, made visible.</h2>
      </div>

      <div ref="beatState" class="quantum-beat quantum-beat--left">
        <p class="quantum-kicker"><span class="quantum-ket">|0 6 0⟩</span> What you are looking at</p>
        <h3>One quantum state, in glass.</h3>
        <p>
          Each surface marks where a particle in a three-dimensional harmonic oscillator reaches the same
          probability density. This state has no radial node and six angular ones. The rings and the caps
          at each end are lobes of |<em>ψ</em>|²; the gaps between them follow the nodes, where the
          wavefunction passes through zero.
        </p>
        <a class="quantum-link" :href="addonUrl" target="_blank" rel="noopener noreferrer">
          Quantum Volume for Blender <ArrowIcon />
        </a>
      </div>

      <div ref="beatNuclei" class="quantum-beat quantum-beat--right">
        <p class="quantum-kicker">Why it matters for nuclei</p>
        <h3>The shape behind the shell model.</h3>
        <p>
          The harmonic oscillator is the starting basis of the nuclear shell model. Deform it and you reach
          the Nilsson model, the potential my level-diagram tool lets you explore.
        </p>
        <a class="quantum-link" :href="nilssonUrl" target="_blank" rel="noopener noreferrer">
          Open Nilsson Live <ArrowIcon />
        </a>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import ArrowIcon from './ArrowIcon.vue'
import { clamp01, fadeWindow, interpolateKeyframes } from '../lib/frameSequence'
import { onQuantumFrame } from '../lib/quantumJourney'

const nilssonUrl = 'https://hyperfi.github.io/Nilsson-Model-Interactive/'
const addonUrl = 'https://hyperfine3d.gumroad.com/l/quantum-volume'

// Choreography over the pinned stretch (0 = stage pinned, 1 = about to unpin). The glass itself is
// drawn by QuantumField, which follows this section's slot; here we only move the slot and the text.
const BEATS = [
  { el: 'intro', start: -1, end: 0.18 },
  { el: 'beatState', start: 0.3, end: 0.5 },
  { el: 'beatNuclei', start: 0.62, end: 0.82 }
]
const SHIFT_X = [[0, 0], [0.2, 0], [0.3, 0.22], [0.5, 0.22], [0.62, -0.22], [0.82, -0.22], [0.94, 0]]
const LIFT_Y = [[0, -0.06], [0.2, -0.06], [0.3, 0], [1, 0]]
const EXIT_SCALE = [[0, 1], [0.84, 1], [1, 0.84]]
const SIDE_GAP = 24 // px kept clear between the glass and a side beat's text

const root = ref(null)
const slot = ref(null)
const glow = ref(null)
const intro = ref(null)
const beatState = ref(null)
const beatNuclei = ref(null)
const beatRefs = { intro, beatState, beatNuclei }

let removeHook = null
let motionQuery
let layoutQuery // phones stack the text under the glass; read live so a resize or rotation is followed

const motionAllowed = () => !motionQuery.matches

const update = () => {
  if (!root.value || !motionAllowed()) return
  const rect = root.value.getBoundingClientRect()
  const viewport = window.innerHeight
  if (rect.bottom < -viewport || rect.top > viewport * 2) return

  const entry = clamp01((viewport - rect.top) / viewport)
  const pinned = clamp01(-rect.top / Math.max(rect.height - viewport, 1))
  const visibilities = BEATS.map((beat) => (beat.start < 0
    ? clamp01((entry - 0.55) / 0.35) * fadeWindow(pinned, 0, beat.end, 0.06)
    : fadeWindow(pinned, beat.start, beat.end, 0.06)))

  // Phones stack text under the glass. While a beat shows, shrink the glass to the space above it,
  // keeping its top edge fixed, so short screens never put the object over the words.
  const mobile = layoutQuery.matches
  let fit = 1
  let fitShift = 0
  if (mobile) {
    const size = slot.value.offsetHeight
    const top = slot.value.offsetTop
    const shrink = BEATS.reduce((most, beat, index) => {
      const room = beatRefs[beat.el].value.offsetTop - 16 - top
      return Math.max(most, visibilities[index] * Math.max(0, size - room))
    }, 0)
    fit = Math.max(0.45, (size - shrink) / size)
    fitShift = (size * fit - size) / 2
  }

  // Narrow desktops: the glass is sized by the screen's height, so it can be wider than the space
  // beside a side beat. While that beat shows, shrink the glass and centre it in the space left.
  const width = root.value.clientWidth
  let x = mobile ? 0 : interpolateKeyframes(SHIFT_X, pinned) * width
  if (!mobile) {
    const size = slot.value.offsetWidth
    BEATS.forEach((beat, index) => {
      const visibility = visibilities[index]
      if (beat.start < 0 || visibility <= 0) return
      const text = beatRefs[beat.el].value
      const textOnLeft = text.offsetLeft + text.offsetWidth / 2 < width / 2
      const room = textOnLeft ? width - (text.offsetLeft + text.offsetWidth) - 2 * SIDE_GAP : text.offsetLeft - 2 * SIDE_GAP
      if (room >= size) return
      const roomCentre = textOnLeft ? width - SIDE_GAP - room / 2 : SIDE_GAP + room / 2
      fit = Math.min(fit, 1 - visibility * (1 - Math.max(0.5, room / size)))
      x += visibility * (roomCentre - width / 2 - x)
    })
  }

  const rise = clamp01((entry - 0.1) / 0.75)
  const y = (1 - rise) * viewport * 0.16 + (mobile ? fitShift : interpolateKeyframes(LIFT_Y, pinned) * viewport)
  const scale = (0.62 + 0.38 * rise) * interpolateKeyframes(EXIT_SCALE, pinned) * fit
  const transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
  slot.value.style.transform = `${transform} scale(${scale.toFixed(4)})`
  slot.value.style.opacity = rise.toFixed(3)
  glow.value.style.transform = `${transform} scale(${fit.toFixed(4)})`
  glow.value.style.opacity = rise.toFixed(3)

  BEATS.forEach((beat, index) => {
    const element = beatRefs[beat.el].value
    const visibility = visibilities[index]
    element.style.opacity = visibility.toFixed(3)
    element.style.transform = `translate3d(0, ${((1 - visibility) * 28).toFixed(1)}px, 0)`
    element.style.pointerEvents = visibility > 0.5 ? 'auto' : 'none'
  })
}

// Keyboard users tabbing to the link scroll the page to the beat that holds it.
const onFocusIn = (event) => {
  if (!motionAllowed()) return
  const beat = BEATS.find((candidate) => beatRefs[candidate.el].value?.contains(event.target))
  if (!beat || beat.start < 0) return
  const rect = root.value.getBoundingClientRect()
  const travel = rect.height - window.innerHeight
  window.scrollTo({ top: window.scrollY + rect.top + travel * ((beat.start + beat.end) / 2), behavior: 'instant' })
}

onMounted(() => {
  layoutQuery = window.matchMedia('(max-width: 860px)')
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  removeHook = onQuantumFrame(update)
  root.value.addEventListener('focusin', onFocusIn)
})

onBeforeUnmount(() => {
  removeHook?.()
  root.value?.removeEventListener('focusin', onFocusIn)
})
</script>
