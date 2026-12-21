import { createRouter, createWebHistory } from 'vue-router'
import { nextTick, ref } from 'vue'
import { createRouteRecovery } from '../lib/routeRecovery'
import Home from '../views/Home.vue'
import pageMeta from '../data/page-meta.json'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/research',
    name: 'Research',
    component: () => import('../views/Research.vue')
  },
  {
    path: '/hobbies',
    name: 'Hobbies',
    component: () => import('../views/Hobbies.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (to.hash) return { el: to.hash, top: 96, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }
    return savedPosition || { top: 0 }
  }
})

export const navigationIssue = ref(null)

// Lazy pages (Research carries KaTeX) can take a moment on a slow connection.
// Show progress only when a navigation is actually slow, so cached pages never flash a bar.
export const navigationPending = ref(false)
const PROGRESS_DELAY_MS = 120
let progressTimer

function finishNavigation() {
  clearTimeout(progressTimer)
  navigationPending.value = false
}

router.beforeEach((to, from) => {
  if (to.path === from.path) return
  clearTimeout(progressTimer)
  progressTimer = setTimeout(() => { navigationPending.value = true }, PROGRESS_DELAY_MS)
})

// Start downloading a page's code as soon as a visitor points at, focuses or touches its link.
const prefetched = new Set()
export function prefetchRoute(href) {
  let resolved
  try { resolved = router.resolve(href) } catch { return }
  if (prefetched.has(resolved.path)) return
  prefetched.add(resolved.path)
  for (const record of resolved.matched) {
    const load = record.components?.default
    if (typeof load === 'function' && !load.prototype) load().catch(() => prefetched.delete(resolved.path))
  }
}

// Preload the other pages once the current one has settled, unless the visitor saves data.
export function preloadPagesWhenIdle(currentPath) {
  const connection = navigator.connection
  if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return
  const run = () => routes.forEach(route => { if (route.path !== currentPath) prefetchRoute(route.path) })
  const whenIdle = () => (window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 2000))
  if (document.readyState === 'complete') whenIdle()
  else window.addEventListener('load', whenIdle, { once: true })
}

// Cross-fade between pages with the View Transitions API where the browser has it.
// The swap starts after the next page's code has loaded, so the progress bar still covers the wait.
export const supportsViewTransitions = typeof document !== 'undefined'
  && typeof document.startViewTransition === 'function'
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
let finishViewTransition = null

if (supportsViewTransitions) {
  router.beforeResolve((to, from) => {
    if (to.path === from.path || !from.matched.length) return
    return new Promise(resolve => {
      const transition = document.startViewTransition(() => new Promise(done => {
        finishViewTransition = done
        setTimeout(done, 1500) // never hold the page frozen if the swap stalls
        resolve()
      }))
      // A quick second navigation skips this one; that is expected, not an error.
      transition.ready.catch(() => {})
      transition.finished.catch(() => {})
    })
  })
}

async function settleViewTransition() {
  if (!finishViewTransition) return
  const done = finishViewTransition
  finishViewTransition = null
  await nextTick()
  done()
}

// After moving to another page, put keyboard and screen-reader focus on its main heading,
// so the new page is announced instead of focus staying on the link that was clicked.
// A link to a section (#area-quantum) focuses that section instead.
async function focusPageHeading(hash) {
  await nextTick()
  const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
  const heading = target || document.querySelector('main h1') || document.querySelector('main')
  if (!heading) return
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
  heading.focus({ preventScroll: true })
}

const recoverRoute = createRouteRecovery({
  location: window.location,
  getStorage: () => window.sessionStorage,
  isOnline: () => navigator.onLine !== false,
  onFailure: (issue) => { navigationIssue.value = issue }
})
router.onError((error, to) => {
  finishNavigation()
  settleViewTransition()
  recoverRoute(error, to)
})

router.afterEach((to, from, failure) => {
  finishNavigation()
  settleViewTransition()
  if (failure) return
  navigationIssue.value = null
  if (from.matched.length && to.path !== from.path) focusPageHeading(to.hash)
  const meta = pageMeta[to.path] || pageMeta['/']
  document.title = meta.title
  const canonical = `https://www.dr-abhishek.com${to.path}`
  document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description)
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', meta.title)
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', meta.description)
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical)
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonical)
})

export default router
