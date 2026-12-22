<script setup>
import { onBeforeUnmount, onMounted, watch } from 'vue'
import Navbar from './components/Navbar.vue'
import Footer from './components/Footer.vue'
import SiteAtmosphere from './components/SiteAtmosphere.vue'
import router, { navigationIssue, navigationPending, prefetchRoute, preloadPagesWhenIdle, supportsViewTransitions } from './router'

function prefetchFromLink(event) {
  const link = event.target.closest?.('a[href^="/"]')
  if (link && !link.target) prefetchRoute(link.getAttribute('href'))
}
const intentEvents = ['pointerover', 'focusin', 'touchstart']

watch(navigationPending, (pending) => {
  document.documentElement.classList.toggle('is-navigating', pending)
})

onBeforeUnmount(() => {
  intentEvents.forEach(type => document.removeEventListener(type, prefetchFromLink))
})

onMounted(() => {
  const storedTheme = localStorage.getItem('theme')
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  const theme = storedTheme || (prefersDark ? 'dark' : 'light')

  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.documentElement.style.colorScheme = theme

  intentEvents.forEach(type => document.addEventListener(type, prefetchFromLink, { passive: true }))
  router.isReady().then(() => preloadPagesWhenIdle(router.currentRoute.value.path))
})
</script>

<template>
  <SiteAtmosphere />
  <div class="site-shell">
    <div class="route-progress" :class="{ 'is-active': navigationPending }" aria-hidden="true"><span></span></div>
    <Navbar />
    <main :aria-busy="navigationPending ? 'true' : null">
      <div v-if="navigationIssue" class="navigation-notice" role="alert">
        <p>{{ navigationIssue.offline ? 'You’re offline. Reconnect, then open the page again.' : 'This page couldn’t load. Try opening it again.' }}</p>
        <a :href="navigationIssue.href">Open page again</a>
      </div>
      <router-view v-slot="{ Component, route }">
        <!-- Mount immediately so hash targets exist when the router scrolls and moves focus. -->
        <component :is="Component" :key="route.path" :class="{ 'page-fade-in': !supportsViewTransitions }" />
      </router-view>
    </main>
    <Footer />
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .page-fade-in { animation: fade-in 180ms ease; }
  @keyframes fade-in { from { opacity: 0; } }
}
/* Thin bar under the top edge while a page is loading: creeps towards 85%, then completes and fades. */
.route-progress { position: fixed; inset: 0 0 auto; z-index: 120; height: 2px; pointer-events: none; opacity: 0; transition: opacity 260ms ease 160ms; }
.route-progress span { display: block; height: 100%; background: var(--accent); transform: scaleX(1); transform-origin: left; transition: transform 200ms ease; }
.route-progress.is-active { opacity: 1; transition: opacity 120ms ease; }
.route-progress.is-active span { animation: route-progress-creep 8s cubic-bezier(.08,.82,.17,1) forwards; }
@keyframes route-progress-creep { from { transform: scaleX(.08); } to { transform: scaleX(.85); } }
:global(html.is-navigating), :global(html.is-navigating a) { cursor: progress; }
:global(::view-transition-old(root)), :global(::view-transition-new(root)) { animation-duration: 220ms; animation-timing-function: cubic-bezier(.2,.75,.25,1); }
:global(.site-header) { view-transition-name: site-header; }
:global(main h1:focus) { outline: none; }
:global(main h1:focus-visible) { outline: 2px solid var(--accent); outline-offset: 6px; }
.navigation-notice { position: sticky; top: 80px; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 20px 32px; color: var(--ink); background: var(--surface); border-bottom: 1px solid var(--line-strong); }
.navigation-notice p { margin: 0; }
.navigation-notice a { display: inline-flex; align-items: center; min-height: 44px; color: var(--accent); text-decoration: underline; text-underline-offset: 4px; }
</style>
