<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { mountAtmosphere } from '../lib/atmosphere'
import { bevelMap } from '../lib/glassOptics'

const canvas = ref(null)
const filters = ref([])
let stop
let preference
const sync = () => {
  stop?.()
  stop = preference.matches ? null : mountAtmosphere(canvas.value)
}
onMounted(() => {
  if (CSS.supports('backdrop-filter', 'blur(1px) url("#pane")')) {
    filters.value = [
      { id: 'pane', map: bevelMap(256, 224, 12), scale: 52 },
      { id: 'bar', map: bevelMap(640, 80, 12), scale: 38 }
    ]
  }
  preference = window.matchMedia('(prefers-reduced-transparency: reduce)')
  preference.addEventListener('change', sync)
  sync()
})
onBeforeUnmount(() => {
  preference.removeEventListener('change', sync)
  stop?.()
})
</script>

<template>
  <svg v-if="filters.length" width="0" height="0" class="absolute" aria-hidden="true">
    <defs>
      <filter v-for="filter in filters" :id="filter.id" :key="filter.id"
        x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
        <!-- Inherit the pane's filter region. Percentage image sizes resolve
             against the SVG viewport in Chromium and misalign the bevel. -->
        <feImage :href="filter.map" preserveAspectRatio="none" result="bevel" />
        <feDisplacementMap in="SourceGraphic" in2="bevel" :scale="filter.scale" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
  <!-- The space the whole site lives in: light and mist behind a frosted pane, fixed behind every page.
       Styles and the per-theme colours are in style.css (search "Atmosphere"). -->
  <div class="atmosphere" aria-hidden="true">
    <div class="atmosphere-scene">
      <canvas ref="canvas" class="atmosphere-flow"></canvas>
      <div class="atmosphere-light"></div>
      <div class="atmosphere-mist atmosphere-mist--far"></div>
      <div class="atmosphere-mist atmosphere-mist--near"></div>
    </div>
  </div>
</template>
