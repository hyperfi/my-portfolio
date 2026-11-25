import { createRouter, createWebHistory } from 'vue-router'
import { ref } from 'vue'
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

const recoverRoute = createRouteRecovery({
  location: window.location,
  getStorage: () => window.sessionStorage,
  isOnline: () => navigator.onLine !== false,
  onFailure: (issue) => { navigationIssue.value = issue }
})
router.onError((error, to) => {
  finishNavigation()
  recoverRoute(error, to)
})

router.afterEach((to, from, failure) => {
  finishNavigation()
  if (failure) return
  navigationIssue.value = null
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
