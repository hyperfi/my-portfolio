<template>
  <div class="home-page">
    <section class="home-hero">
      <div class="hero-stage reveal">
        <ParticleCollisionField />

        <div class="hero-stage-grid">
          <div class="hero-copy">
            <p class="hero-identity">
              <strong>Dr Abhishek</strong>
              <span>Nuclear physicist and quantum researcher</span>
            </p>
            <h1>Mapping the nucleus.</h1>
            <p class="hero-lede">
              I study collective motion in atomic nuclei and build computational methods, from many-body models
              to quantum algorithms, to understand their dynamics.
            </p>
            <div class="hero-actions">
              <router-link to="/research" class="button button-primary">Explore research</router-link>
              <a href="mailto:abhishek@ph.iitr.ac.in" class="button button-quiet">Get in touch</a>
            </div>
          </div>

          <figure class="hero-portrait">
            <picture>
              <source media="(max-width: 860px)" srcset="/images/Abhishek-mobile.webp" />
              <img src="/images/Abhishek-desktop.webp" alt="Portrait of Dr Abhishek" width="900" height="900" fetchpriority="high" />
            </picture>
          </figure>
        </div>
      </div>
    </section>

    <QuantumChapter :interactive="canRotate" @rotate="field?.rotate($event)" />
    <QuantumField ref="field" @interactive="canRotate = $event" @state="currentState = $event" />

    <section class="focus-section quantum-research" aria-labelledby="research-title">
      <div class="section-shell quantum-research-grid">
        <div class="quantum-research-visual">
          <figure class="quantum-research-sticky">
            <div class="quantum-slot quantum-research-slot" data-quantum-slot="research-0 research-1 research-2"></div>
            <figcaption class="focus-state">
              <span class="focus-ket">{{ figureState.ket }}</span> {{ figureState.caption }}
            </figcaption>
          </figure>
        </div>

        <div class="quantum-research-content">
          <div class="quantum-research-heading">
            <h2 id="research-title">Research</h2>
            <p>I study collective motion in nuclei using linear response, many-body simulations and quantum algorithms.</p>
            <router-link to="/research#publications" class="text-link">
              {{ publicationCount }} publications and preprints <ArrowIcon direction="right" />
            </router-link>
          </div>

          <div class="focus-list">
            <article
              v-for="(area, index) in focusAreas"
              :key="area.title"
              class="focus-item"
              :data-quantum-zone="`research-${index}`"
              :data-quantum-state="area.state.key"
            >
              <figure class="focus-figure">
                <div class="quantum-slot quantum-inline-slot" :data-quantum-slot="`research-${index}`">
                  <img class="quantum-still" :src="`/media/wavefunction/${area.state.key}/mobile/000.avif`" alt="" width="400" height="400" loading="lazy" decoding="async" />
                </div>
                <figcaption class="focus-state"><span class="focus-ket">{{ area.state.ket }}</span> {{ area.state.caption }}</figcaption>
              </figure>
              <h3>{{ area.title }}</h3>
              <p class="focus-description">{{ area.description }}</p>
              <router-link :to="`/research#area-${area.area}`" class="focus-link">
                {{ area.link }} <ArrowIcon direction="right" />
              </router-link>
            </article>
          </div>
        </div>
      </div>
    </section>

    <section class="lab-section" data-quantum-zone="tools" data-quantum-state="main">
      <div class="section-shell">
        <div class="section-heading section-heading-light lab-heading">
          <div>
            <h2>Interactive tools</h2>
            <p>
              The states above are frozen in glass. These browser-based tools put the parameters in your hands,
              across nuclear, quantum, and atmospheric systems.
            </p>
          </div>
          <div class="quantum-slot lab-slot" data-quantum-slot="tools" aria-hidden="true">
            <img class="quantum-still" src="/media/wavefunction/main/mobile/000.avif" alt="" width="600" height="600" loading="lazy" decoding="async" />
          </div>
        </div>

        <div class="simulation-grid">
          <a
            v-for="simulation in simulations"
            :key="simulation.title"
            :href="simulation.url"
            target="_blank"
            rel="noopener noreferrer"
            class="simulation-card"
          >
            <p class="simulation-topline">{{ simulation.domain }}</p>
            <figure class="simulation-preview">
              <img
                :src="simulation.thumbnail"
                :srcset="`${simulation.thumbnail.replace('.png', '-640.webp')} 640w, ${simulation.thumbnail.replace('.png', '-1280.webp')} 1280w`"
                sizes="(max-width: 860px) calc(100vw - 80px), 560px"
                :alt="simulation.thumbnailAlt"
                loading="lazy"
              />
            </figure>
            <h3>{{ simulation.title }}</h3>
            <p>{{ simulation.description }}</p>
            <span class="card-link">{{ simulation.cta || 'Launch simulation' }} <ArrowIcon /></span>
          </a>
        </div>
      </div>
    </section>

  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import ArrowIcon from '../components/ArrowIcon.vue'
import ParticleCollisionField from '../components/ParticleCollisionField.vue'
import QuantumChapter from '../components/QuantumChapter.vue'
import QuantumField from '../components/QuantumField.vue'
import { total as publicationTotal } from '../data/publication-count.json'
import { areaStates } from '../data/quantumStates'

const field = ref(null)
const canRotate = ref(false)
const publicationCount = publicationTotal

const focusAreas = [
  {
    area: 'quantum',
    state: areaStates.quantum,
    link: 'Explore quantum response',
    title: 'Algorithms for nuclear dynamics',
    description: 'Designing quantum circuits to calculate nuclear linear-response observables.'
  },
  {
    area: 'resonance',
    state: areaStates.resonance,
    link: 'Explore giant resonances',
    title: 'Collective motion in deformed nuclei',
    description: 'Resolving giant resonances and fine structure with linear-response models, triaxial potentials, and wavelet analysis.'
  },
  {
    area: 'dynamics',
    state: areaStates.dynamics,
    link: 'Explore TDHF and Sky3D',
    title: 'Many-body simulation',
    description: 'Extending tools such as Sky3D to connect three-dimensional time evolution with experimental strength functions.'
  }
]

const currentState = ref()
const figureState = computed(() => focusAreas.find(area => area.state.key === currentState.value)?.state ?? focusAreas[0].state)

const simulations = [
  {
    domain: 'Nuclear structure',
    title: 'Nilsson Live: Level Diagram',
    description: 'Trace how deformation, spin–orbit coupling, and shell structure reshape single-particle energy levels.',
    url: 'https://hyperfi.github.io/Nilsson-Model-Interactive/',
    thumbnail: '/images/demos/nilsson-model.png',
    thumbnailAlt: 'Live Nilsson level diagram with proton and neutron energy states'
  },
  {
    domain: 'Quantum mechanics',
    title: 'Quantum TDSE Simulator',
    description: 'Create potentials and observe wave packets propagate, scatter, bind, and tunnel in real time.',
    url: 'https://hyperfi.github.io/Time-Dependent-Schrodinger-Equation-1D/',
    thumbnail: '/images/demos/tdse-1d.png',
    thumbnailAlt: 'Quantum TDSE simulator showing a wave packet and potential barrier'
  },
  {
    domain: 'Computational physics',
    title: 'Shell Correction & PES Visualizer',
    description: 'Explore deformation landscapes, shell corrections, and predicted nuclear ground-state shapes.',
    url: 'https://hyperfi.github.io/PES-Visualizer/',
    thumbnail: '/images/demos/pes-visualizer.png',
    thumbnailAlt: 'Strutinsky shell correction and potential energy surface dashboard'
  },
  {
    domain: 'Atmospheric modeling',
    title: 'WRF Code Atlas',
    description: 'Trace namelist options into Registry rules, runtime branches, routines, state fields, and the exact WRF source behind each claim.',
    url: 'https://hyperfi.github.io/WRF_Atlas/#/',
    thumbnail: '/images/demos/wrf-atlas.png',
    thumbnailAlt: 'WRF Code Atlas overview showing source navigation, configuration questions, and a canonical physics trace',
    cta: 'Open source atlas'
  }
]
</script>
