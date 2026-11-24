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

    <section class="section-shell focus-section">
      <div class="section-heading">
        <div>
          <h2>Research</h2>
        </div>
        <p>
          I work on collective nuclear motion, linear response, and quantum algorithms for
          many-body systems. The record so far: {{ publicationCount }} publications and preprints.
        </p>
      </div>

      <div class="focus-list">
        <article v-for="area in focusAreas" :key="area.title" class="focus-item">
          <div>
            <h3>{{ area.title }}</h3>
          </div>
          <p>{{ area.description }}</p>
          <router-link to="/research" :aria-label="`Read about ${area.title}`"><ArrowIcon direction="right" /></router-link>
        </article>
      </div>
    </section>

    <section class="lab-section">
      <div class="section-shell">
        <div class="section-heading section-heading-light">
          <div>
            <h2>Theory you can<br>interact with.</h2>
          </div>
          <p>Browser-based scientific tools for exploring nuclear, quantum, and atmospheric systems.</p>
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
import { computed } from 'vue'
import ArrowIcon from '../components/ArrowIcon.vue'
import ParticleCollisionField from '../components/ParticleCollisionField.vue'
import publications from '../data/publications.json'

const publicationCount = computed(() => (
  (publications.journal_articles?.length || 0)
  + (publications.preprints?.length || 0)
  + (publications.conference_proceedings?.length || 0)
))

const focusAreas = [
  {
    title: 'Algorithms for nuclear dynamics',
    description: 'Designing quantum circuits to calculate nuclear linear-response observables.'
  },
  {
    title: 'Collective motion in deformed nuclei',
    description: 'Resolving giant resonances and fine structure with linear-response models, triaxial potentials, and wavelet analysis.'
  },
  {
    title: 'Many-body simulation',
    description: 'Extending tools such as Sky3D to connect three-dimensional time evolution with experimental strength functions.'
  }
]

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
