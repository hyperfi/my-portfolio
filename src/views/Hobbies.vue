<template>
  <div class="inner-page beyond-page">
    <section class="page-hero section-shell">
      <div class="page-hero-grid">
        <div>
          <h1>A wider field<br>of view.</h1>
          <div class="page-hero-copy">
            <p>
              I photograph night skies and landscapes, build apps, and make physics visualizations.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section id="creative-practice" class="section-shell inner-section">
      <div class="inner-section-header">
        <h2>Creative practice</h2>
      </div>
      <div class="creative-work-grid">
        <a v-for="work in creativeWork" :key="work.title" :href="work.url" target="_blank" rel="noopener noreferrer" class="creative-work">
          <figure>
            <img :src="work.image" :srcset="`${work.image.replace('.png', '-640.webp')} 640w, ${work.image.replace('.png', '-1280.webp')} 1280w`" sizes="(max-width: 620px) calc(100vw - 28px), 600px" :alt="work.alt" loading="lazy" width="1280" height="720" />
            <figcaption><strong>{{ work.title }} <ArrowIcon /></strong><span>{{ work.caption }}</span></figcaption>
          </figure>
        </a>
      </div>
      <CreativePractice :practices="practices" />
    </section>

    <section class="app-section">
      <div class="section-shell">
        <div class="inner-section-header app-section-header">
          <div>
            <h2>Apps on Google Play</h2>
          </div>
          <span>Designed and built by Dr Abhishek</span>
        </div>

        <div class="app-grid">
          <article v-for="app in apps" :key="app.name" class="app-card">
            <a
              :href="app.url"
              target="_blank"
              rel="noopener noreferrer"
              class="app-media"
              :aria-label="`View ${app.name} on Google Play`"
            >
              <div class="app-media-gallery">
                <img
                  v-for="screenshot in app.screenshots"
                  :key="screenshot.src"
                  :src="screenshot.src"
                  :alt="screenshot.alt"
                  loading="lazy"
                />
              </div>
            </a>

            <div class="app-card-body">
              <div class="app-title-row">
                <img :src="app.icon" alt="" class="app-icon" loading="lazy" />
                <div>
                  <h3>{{ app.name }}</h3>
                </div>
              </div>
              <p>{{ app.description }}</p>
              <div class="app-facts" :aria-label="`${app.name} details`">
                <span>{{ app.category }}</span>
                <span v-for="fact in app.facts" :key="fact">{{ fact }}</span>
              </div>
              <a :href="app.url" target="_blank" rel="noopener noreferrer" class="app-store-link">
                View on Google Play <ArrowIcon />
              </a>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section id="quantum-volume" class="section-shell inner-section" aria-labelledby="addon-title">
      <div class="inner-section-header">
        <h2>Blender add-on</h2>
      </div>
      <div class="addon-feature">
        <div class="addon-stage" role="group" aria-label="Five harmonic-oscillator states rendered with Quantum Volume">
          <ul class="addon-states">
            <li v-for="state in addonStates" :key="state.key" class="addon-state">
              <button
                type="button"
                :aria-label="`Rotate state ${state.ket}`"
                :disabled="reducedMotion"
                @pointerenter="onStateHover($event, state.key)"
                @click="turnState(state.key)"
              >
                <GlassState class="addon-glass" :state="state.key" :turns="stateTurns[state.key]" />
                <span class="addon-ket">{{ state.ket }}</span>
              </button>
            </li>
          </ul>
          <p v-if="!reducedMotion" class="addon-hint addon-hint--mouse">Hover over a state or press Enter to turn it.</p>
          <p v-if="!reducedMotion" class="addon-hint addon-hint--touch">Tap a state to turn it.</p>
        </div>
        <div class="addon-body">
          <h3 id="addon-title">Quantum Volume</h3>
          <p>
            A Blender add-on that builds three-dimensional harmonic-oscillator wavefunctions from the quantum
            numbers n, l and m. Each state can be drawn as a density cloud, a cloud of particles or a glass
            surface. It is all Geometry Nodes, so every setting stays editable and can be animated. The glass
            on this site was rendered with it.
          </p>
          <div class="app-facts" aria-label="Quantum Volume details">
            <span v-for="fact in addonFacts" :key="fact">{{ fact }}</span>
          </div>
          <a :href="addonUrl" target="_blank" rel="noopener noreferrer" class="app-store-link">
            View on Gumroad <ArrowIcon />
          </a>
        </div>
      </div>
    </section>

    <section class="section-shell inner-section">
      <div class="inner-section-header">
        <h2>Elsewhere</h2>
      </div>
      <div class="channel-grid">
        <a
          v-for="channel in channels"
          :key="channel.name"
          :href="channel.url"
          target="_blank"
          rel="noopener noreferrer"
          class="channel-card"
        >
          <span>{{ channel.type }}</span>
          <strong>{{ channel.name }} <ArrowIcon /></strong>
        </a>
      </div>
    </section>

    <section class="section-shell inner-section">
      <div class="skill-layout">
        <h2>Tools I use</h2>
        <div class="skill-columns">
          <div class="skill-column">
            <h3>Scientific & technical</h3>
            <div class="skill-cloud">
              <span v-for="skill in technicalSkills" :key="skill">{{ skill }}</span>
            </div>
          </div>
          <div class="skill-column">
            <h3>Visual & creative</h3>
            <div class="skill-cloud">
              <span v-for="interest in creativeInterests" :key="interest">{{ interest }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onBeforeUnmount, reactive, ref } from 'vue'
import ArrowIcon from '../components/ArrowIcon.vue'
import CreativePractice from '../components/CreativePractice.vue'
import GlassState from '../components/GlassState.vue'
import { areaStates } from '../data/quantumStates'

const addonUrl = 'https://hyperfine3d.gumroad.com/l/quantum-volume'
const addonFacts = ['Blender 5.x', 'Geometry Nodes', 'Glass and volume materials', 'GPL v3']
// The research-area states, ordered by n, then l, then m.
const addonStates = Object.values(areaStates).slice().sort((a, b) => a.ket.localeCompare(b.ket))
// Each state turns a quarter on mouse hover, or on a click or tap.
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
const reducedMotion = ref(motionQuery.matches)
const updateMotion = () => { reducedMotion.value = motionQuery.matches }
motionQuery.addEventListener('change', updateMotion)
onBeforeUnmount(() => motionQuery.removeEventListener('change', updateMotion))
const stateTurns = reactive(Object.fromEntries(addonStates.map((state) => [state.key, 0])))
const turnState = (key) => {
  stateTurns[key] += 1
}
const onStateHover = (event, key) => {
  if (event.pointerType === 'mouse') turnState(key)
}

const creativeWork = [
  { title: 'Wave packets in motion', caption: 'An interactive teaching tool for scattering and tunnelling.', image: '/images/demos/tdse-1d.png', alt: 'My TDSE simulator displaying the evolution of a quantum wave packet', url: 'https://hyperfi.github.io/Time-Dependent-Schrodinger-Equation-1D/' },
  { title: 'Making nuclear landscapes visible', caption: 'Visual exploration of shell corrections and deformation.', image: '/images/demos/pes-visualizer.png', alt: 'My potential energy surface visualizer displaying a nuclear deformation landscape', url: 'https://hyperfi.github.io/PES-Visualizer/' }
]
const apps = [
  {
    name: 'EverMove: Video Live Wallpaper',
    category: 'Personalization',
    description: 'Turn videos from your gallery into live wallpapers. Trim and frame clips, save custom Looks, or rotate a collection of favorites. Videos stay on your device. The one-time Pro unlock includes per-video frame rate limits that preserve playback speed and audio timing.',
    facts: ['10K+ downloads', 'Updated Nov 8, 2026', 'One-time Pro unlock', 'No data collected'],
    url: 'https://play.google.com/store/apps/details?id=com.hyperfi.evermove',
    icon: '/images/apps/evermove-icon.png',
    screenshots: [
      {
        src: '/images/apps/evermove-interface.png',
        alt: 'EverMove phone interface showing a video live wallpaper and playback controls'
      },
      {
        src: '/images/apps/evermove-preview.png',
        alt: 'EverMove phone interface for choosing, previewing, and applying a video wallpaper'
      }
    ]
  },
  {
    name: 'EigenSpace: Quantum Physics 3D',
    category: 'Education',
    description: 'Solve the Schrödinger equation and explore energy levels, wavefunctions, probability densities, and basis contributions in 2D and 3D. The one-time Pro unlock adds custom potentials, imports from supported orbital CSV and KSHELL files, and exports of plots and data.',
    facts: ['500+ downloads', 'Updated Oct 15, 2026', 'Ad-free', 'No data collected'],
    url: 'https://play.google.com/store/apps/details?id=com.eigenspace.app',
    icon: '/images/apps/eigenspace-icon.png',
    screenshots: [
      {
        src: '/images/apps/eigenspace-interface.png',
        alt: 'EigenSpace phone interface showing a quantum potential and calculated energy eigenstates'
      },
      {
        src: '/images/apps/eigenspace-visualizer.png',
        alt: 'EigenSpace phone interface showing wavefunctions, probability density, and basis decomposition in 2D'
      }
    ]
  }
]

const practices = [
  {
    key: 'photography',
    label: 'Photography',
    href: 'https://www.instagram.com/hyperfinephotos',
    linkLabel: 'Explore my photography',
    title: 'Photography',
    description: 'I photograph night skies, landscapes, and urban scenes, using long exposures to make time and light visible.',
    tags: ['Astrophotography', 'Landscape', 'Long exposure']
  },
  {
    key: 'computation',
    label: 'Creative computation',
    href: 'https://github.com/hyperfi?tab=repositories',
    linkLabel: 'Explore my code',
    title: 'Creative computation',
    description: 'I build interactive simulations and data visualizations that let people explore an idea instead of only reading about it.',
    tags: ['WebGL', 'Data visualization', 'Open source']
  },
  {
    key: 'communication',
    label: 'Science communication',
    href: 'https://www.youtube.com/@abiuniverse',
    linkLabel: 'Visit Abi Universe',
    title: 'Making difficult physics accessible',
    description: 'I use teaching resources, writing, video, and 3D animation to explain physics.',
    tags: ['Teaching', '3D animation', 'Writing']
  },
  {
    key: 'outdoors',
    label: 'The outdoors',
    title: 'Hiking and the outdoors',
    description: 'Hiking gives me time outdoors and space to think.',
    tags: ['Mountains', 'Exploration', 'Landscape']
  },
  {
    key: 'astronomy',
    label: 'Amateur astronomy',
    title: 'Amateur astronomy',
    description: 'I enjoy stargazing and the sense of scale that comes with looking at the night sky.',
    tags: ['Night sky', 'Telescopes', 'Cosmos']
  }
]

const channels = [
  { type: 'Code', name: 'GitHub / hyperfi', url: 'https://github.com/hyperfi?tab=repositories' },
  { type: 'Photography', name: 'Hyperfine Photos', url: 'https://www.instagram.com/hyperfinephotos' },
  { type: '3D work', name: 'Hyperfine 3D', url: 'https://www.instagram.com/hyperfine3d' },
  { type: 'Video', name: 'Abi Universe', url: 'https://www.youtube.com/@abiuniverse' }
]

const technicalSkills = [
  'Python', 'Fortran', 'C++', 'MATLAB', 'R', 'NumPy', 'SciPy', 'Pandas',
  'Vue.js', 'JavaScript', 'Qiskit', 'Machine learning', 'HPC / MPI', 'Git', 'Linux', 'LaTeX'
]

const creativeInterests = [
  'Astrophotography', 'Blender', '3D animation', 'Creative coding',
  'Data visualization', 'Science writing', 'Educational design', 'DIY electronics'
]
</script>
