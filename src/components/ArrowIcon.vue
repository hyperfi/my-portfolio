<script setup>
// One arrow set for the whole site, drawn in the same stroke as the Creative practice icons.
// 'out' marks a link that leaves the site; 'right' and 'down' move within it.
defineProps({
  direction: { type: String, default: 'out', validator: value => ['out', 'right', 'down'].includes(value) }
})

const paths = {
  out: 'M7 17 17 7M8 7h9v9',
  right: 'M5 12h14m-6-6 6 6-6 6',
  down: 'M12 5v14m-6-6 6 6 6-6'
}
</script>

<template>
  <svg :class="['arrow-icon', `arrow-icon--${direction}`]" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path :d="paths[direction]" />
  </svg>
</template>
