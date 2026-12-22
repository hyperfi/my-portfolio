<template>
  <div class="inner-page research-page">
    <p class="visually-hidden" role="status">{{ citationAnnouncement }}</p>
    <section class="page-hero research-hero section-shell">
      <div class="page-hero-grid">
        <div class="research-hero-content">
          <div class="research-hero-heading research-reveal">
            <h1>Nuclear structure<br>and dynamics.</h1>
            <div class="page-hero-copy">
              <p>
                I combine microscopic many-body theory, time-dependent simulation, and quantum information
                science to study collective nuclear dynamics.
              </p>
              <div class="research-jumps">
                <a href="#publications" class="text-link publication-jump">Browse publications <ArrowIcon direction="down" /></a>
                <a href="#research-areas" class="text-link publication-jump">Research areas <ArrowIcon direction="down" /></a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <article v-if="featuredPaper" class="publication-spotlight research-reveal latest-publication">
        <div class="publication-spotlight-label">
          <span class="eyebrow">Latest journal article</span>
          <strong>{{ featuredPaper.year }}</strong>
        </div>
        <div class="publication-spotlight-body">
          <h2 v-html="renderTitle(featuredPaper)"></h2>
          <PublicationAuthors :authors="featuredPaper.author" />
          <div class="publication-meta"><span>{{ featuredPaper.journal }}</span></div>
        </div>
        <div class="publication-spotlight-actions">
          <a :href="featuredPaper.url" target="_blank" rel="noopener noreferrer">Read paper <ArrowIcon /></a>
          <button type="button" @click="copyCitation(featuredPaper)">{{ citationLabel(featuredPaper) }}</button>
        </div>
      </article>
      <ResearchResponseLab />
    </section>

    <section id="publications" class="publication-section">
      <div class="section-shell">
        <div class="inner-section-header research-reveal">
          <div>
            <h2>Publications</h2>
          </div>
          <div class="publication-controls" role="tablist" aria-label="Publication categories">
            <button
              v-for="tab in tabs"
              :key="tab.key"
              type="button"
              role="tab"
              :id="`tab-${tab.key}`"
              :aria-controls="`panel-${tab.key}`"
              :tabindex="activeTab === tab.key ? 0 : -1"
              :aria-selected="activeTab === tab.key"
              :class="{ active: activeTab === tab.key }"
              @click="setActiveTab(tab.key)"
              @keydown="handleTabKey($event, tab.key)"
            >
              {{ tab.label }} <span>{{ getTabCount(tab.key) }}</span>
            </button>
          </div>
        </div>

        <div :id="`panel-${activeTab}`" role="tabpanel" :aria-labelledby="`tab-${activeTab}`" tabindex="0">
        <div class="publication-tools research-reveal">
          <label class="publication-search">
            <span>Search this record</span>
            <input
              v-model="publicationQuery"
              type="search"
              placeholder="Title, author, journal, year, or DOI"
              autocomplete="off"
            >
          </label>
          <label class="publication-year-filter">
            <span>Year</span>
            <select v-model="yearFilter">
              <option value="all">All years</option>
              <option v-for="year in availableYears" :key="year" :value="String(year)">{{ year }}</option>
            </select>
          </label>
          <p>{{ filteredPublicationList.length }} {{ filteredPublicationList.length === 1 ? 'result' : 'results' }}</p>
        </div>

        <div v-if="filteredPublicationList.length" class="publication-list">
          <article v-for="(paper, index) in filteredPublicationList" :key="paper.key || index" class="publication-card">
            <span class="publication-year">{{ paper.year || 'Not dated' }}</span>
            <div class="publication-body">
              <h3 v-html="renderTitle(paper)"></h3>
              <PublicationAuthors :authors="paper.author" />
              <div class="publication-meta">
                <span v-if="paper.journal">{{ paper.journal }}</span>
                <span v-if="paper.volume">Vol. {{ paper.volume }}</span>
                <span v-if="paper.pages">{{ paper.pages }}</span>
                <span v-if="paper.doi">DOI available</span>
              </div>
            </div>
            <div class="publication-actions">
              <a v-if="paper.url" :href="paper.url" target="_blank" rel="noopener noreferrer">Read paper <ArrowIcon /></a>
              <button type="button" @click="copyCitation(paper)">
                {{ citationLabel(paper) }}
              </button>
              <button
                v-if="paper.abstract"
                type="button"
                :class="{ active: showAbstracts[paper.key] }"
                :aria-expanded="Boolean(showAbstracts[paper.key])"
                @click="toggleAbstract(paper.key)"
              >
                {{ showAbstracts[paper.key] ? 'Close abstract' : 'View abstract' }}
              </button>
            </div>
            <transition name="page">
              <p v-if="paper.abstract && showAbstracts[paper.key]" class="publication-abstract">
                {{ paper.abstract }}
              </p>
            </transition>
          </article>
        </div>
        <p v-else class="empty-state">No publications match the current search.</p>
        </div>
      </div>
    </section>

    <section class="section-shell inner-section research-domain-section" aria-labelledby="areas-heading">
      <div id="research-areas" class="inner-section-header research-reveal">
        <h2 id="areas-heading">Research areas</h2>
        <button type="button" class="domain-reset" :disabled="!activeDomain" @click="clearActiveDomain">Show all areas</button>
      </div>

      <div class="domain-grid" role="group" aria-label="Select a research area">
        <button
          v-for="area in researchAreas"
          :id="`area-${area.key}`"
          :key="area.key"
          type="button"
          class="domain-card"
          tabindex="0"
          :class="{ 'is-active': activeDomain === area.key }"
          :aria-label="`${area.signal}, ${area.title}`"
          :aria-pressed="activeDomain === area.key"
          aria-controls="area-details"
          @click="selectActiveDomain(area.key)"
          @mouseenter="onCardHover(area.key)"
          @focus="onCardFocus($event, area.key)"
        >
          <GlassState class="domain-glass" :state="areaStates[area.key].key" :turns="glassTurns[area.key]" />
          <span class="domain-signal">{{ area.signal }}</span>
          <span class="domain-ket" :title="areaStates[area.key].caption">{{ areaStates[area.key].ket }}</span>
        </button>
      </div>
      <div id="area-details" :class="{ 'is-overview': !activeDomain }" aria-live="polite">
        <article v-for="area in visibleAreas" :key="area.key" class="area-detail">
          <div>
            <p class="area-identity"><span class="focus-ket">{{ areaStates[area.key].ket }}</span>{{ area.signal }}</p>
            <h3>{{ area.title }}</h3>
            <p>{{ area.description }}</p>
            <ul class="domain-methods" aria-label="Methods">
              <li v-for="method in area.methods" :key="method">{{ method }}</li>
            </ul>
          </div>
          <div class="area-projects">
            <h4>Related projects</h4>
            <a v-for="project in projectsFor(area.key)" :key="project.id" :href="`#${project.id}`">
              {{ project.title }} <ArrowIcon direction="down" />
            </a>
          </div>
        </article>
      </div>
    </section>

    <section class="section-shell inner-section current-projects">
      <div class="inner-section-header research-reveal">
        <h2>Current projects</h2>
      </div>

      <div class="project-context research-reveal" aria-live="polite">
        <span>Research areas</span>
        <p>{{ activeDomainDescription }}</p>
        <button v-if="activeDomain" type="button" @click="clearActiveDomain">Show all</button>
      </div>

      <div class="project-list">
        <article
          v-for="(project, index) in currentProjects"
          :id="project.id"
          :key="project.title"
          class="project-row research-reveal"
          :class="{
            'is-related': activeDomain && project.domains.includes(activeDomain)
          }"
        >
          <span class="project-index">0{{ index + 1 }}</span>
          <div class="project-title-block">
            <h3>{{ project.title }}</h3>
            <div class="project-methods">
              <span v-for="method in project.methods" :key="method">{{ method }}</span>
            </div>
          </div>
          <p>{{ project.description }}</p>
          <span class="status-pill">{{ project.status }}</span>
        </article>
      </div>
    </section>


  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import 'katex/dist/katex.css'
import ArrowIcon from '../components/ArrowIcon.vue'
import GlassState from '../components/GlassState.vue'
import ResearchResponseLab from '../components/ResearchResponseLab.vue'
import PublicationAuthors from '../components/PublicationAuthors.vue'
import publications from '../data/publications.json'
import { areaStates } from '../data/quantumStates'

const activeTab = ref('journals')
const activeDomain = ref('quantum')
const showAbstracts = ref({})
const publicationQuery = ref('')
const yearFilter = ref('all')
const citationState = ref({ key: '', status: '' })
const citationAnnouncement = ref('')

let citationTimer

const tabs = [
  { key: 'journals', label: 'Journals' },
  { key: 'preprints', label: 'Preprints' },
  { key: 'conferences', label: 'Conferences' }
]

const researchAreas = [
  {
    key: 'quantum',
    signal: 'Response',
    title: 'Quantum linear response',
    description: 'Quantum algorithms for nuclear response using Jordan–Wigner mapping, time-dependent state preparation, SWAP tests, and resource-aware circuit design.',
    methods: ['Jordan–Wigner', 'SWAP test', 'Circuits']
  },
  {
    key: 'resonance',
    signal: 'Excitation',
    title: 'Giant resonances in deformed nuclei',
    description: 'Microscopic linear-response theory with triaxial Woods–Saxon potentials, wavelet analysis, and systematic comparison with experimental structure.',
    methods: ['GDR', 'Wavelets', 'Deformation']
  },
  {
    key: 'dynamics',
    signal: 'Evolution',
    title: 'TDHF and Sky3D',
    description: 'Three-dimensional time-dependent Hartree–Fock methods, external multipole boosts, and benchmarked strength-function calculations.',
    methods: ['TDHF', 'Sky3D', 'Multipoles']
  },
  {
    key: 'structure',
    signal: 'Structure',
    title: 'RPA and density functionals',
    description: 'Random Phase Approximation and Skyrme energy-density functionals for collective nuclear structure and dynamics.',
    methods: ['RPA', 'Skyrme EDF', 'Mean field']
  },
  {
    key: 'hybrid',
    signal: 'Computation',
    title: 'Hybrid quantum–classical methods',
    description: 'Connecting quantum subroutines with established microscopic models to improve the reach and precision of many-body calculations.',
    methods: ['VQE', 'Classical models', 'Qubits']
  }
]

const currentProjects = [
  {
    id: 'project-response',
    title: 'Quantum response algorithms',
    description: 'Extending the method to broader multipoles and open-shell systems while reducing circuit cost and improving noise resilience.',
    status: 'Active',
    methods: ['Quantum response', 'Noise resilience'],
    domains: ['quantum', 'hybrid']
  },
  {
    id: 'project-hybrid',
    title: 'Hybrid many-body frameworks',
    description: 'Bridging TDHF and density-functional workflows with quantum subroutines for response calculations.',
    status: 'Design',
    methods: ['TDHF', 'Density functional', 'Qubits'],
    domains: ['hybrid', 'dynamics', 'structure', 'quantum']
  },
  {
    id: 'project-sky3d',
    title: 'Sky3D extensions',
    description: 'Adding external fields, analysis tools, and validation pathways for reproducible strength-function studies.',
    status: 'Development',
    methods: ['Sky3D', 'External fields'],
    domains: ['dynamics', 'resonance']
  },
  {
    id: 'project-deformation',
    title: 'Deformation systematics',
    description: 'Resolving the fine structure of giant resonances in deformed nuclei through microscopic modelling and data comparison.',
    status: 'In progress',
    methods: ['GDR', 'Wavelets', 'Data'],
    domains: ['resonance', 'structure']
  }
]

const journals = computed(() => publications?.journal_articles || [])
const conferences = computed(() => publications?.conference_proceedings || [])
const preprints = computed(() => publications?.preprints || [])
const featuredPaper = computed(() => journals.value[0] || null)

const activeTabList = computed(() => {
  if (activeTab.value === 'preprints') return preprints.value
  if (activeTab.value === 'conferences') return conferences.value
  return journals.value
})

const availableYears = computed(() => {
  return [...new Set(activeTabList.value.map((paper) => paper.year).filter(Boolean))].sort((a, b) => b - a)
})

const filteredPublicationList = computed(() => {
  const query = publicationQuery.value.trim().toLowerCase()
  return activeTabList.value.filter((paper) => {
    const matchesYear = yearFilter.value === 'all' || String(paper.year) === yearFilter.value
    if (!matchesYear) return false
    if (!query) return true
    const record = [paper.title, paper.author, paper.journal, paper.year, paper.doi]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return record.includes(query)
  })
})

const visibleAreas = computed(() => activeDomain.value
  ? researchAreas.filter(area => area.key === activeDomain.value)
  : researchAreas)
const projectsFor = key => currentProjects.filter(project => project.domains.includes(key))
const activeDomainDescription = computed(() => activeDomain.value
  ? `Highlighted projects relate to ${visibleAreas.value[0].title}.`
  : 'Showing projects across all research areas.')

const getTabCount = (tab) => {
  if (tab === 'preprints') return preprints.value.length
  if (tab === 'conferences') return conferences.value.length
  return journals.value.length
}

const setActiveTab = (tab) => {
  activeTab.value = tab
  yearFilter.value = 'all'
}

const handleTabKey = (event, key) => {
  const index = tabs.findIndex((tab) => tab.key === key)
  const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key]
  if (next === undefined) return
  event.preventDefault()
  setActiveTab(tabs[next].key)
  document.getElementById(`tab-${tabs[next].key}`)?.focus()
}

// Each area's glass state turns a quarter when its card is chosen, hovered with a mouse,
// or reached with the keyboard. On phones a tap selects the card, so the tap turns it.
const glassTurns = reactive(Object.fromEntries(Object.keys(areaStates).map((key) => [key, 0])))
const turnGlass = (key) => {
  if (key in glassTurns) glassTurns[key] += 1
}
const onCardHover = (key) => {
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) turnGlass(key)
}
const onCardFocus = (event, key) => {
  if (event.target.matches(':focus-visible')) turnGlass(key)
}

const selectActiveDomain = (key) => {
  turnGlass(key)
  activeDomain.value = key
}

const clearActiveDomain = (event) => {
  const projects = event.currentTarget.closest('.current-projects')
  const top = projects?.getBoundingClientRect().top
  activeDomain.value = ''
  // Expanding the overview above should not move the projects out of view.
  if (projects) requestAnimationFrame(() => {
    window.scrollBy({ top: projects.getBoundingClientRect().top - top, behavior: 'instant' })
  })
}

const toggleAbstract = (key) => {
  showAbstracts.value[key] = !showAbstracts.value[key]
}

const normalizeDoi = (doi) => doi?.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '') || ''

const copyCitation = async (paper) => {
  const publicationDetails = [paper.journal, paper.volume ? `Vol. ${paper.volume}` : '', paper.pages || '']
    .filter(Boolean)
    .join(', ')
  const doi = normalizeDoi(paper.doi)
  const citation = `${paper.author} (${paper.year || 'Not dated'}). ${paper.title}. ${publicationDetails}.${doi ? ` https://doi.org/${doi}` : ''}`

  const copied = await writeToClipboard(citation)
  if (!copied) {
    // Clipboard blocked (older browser, insecure context): hand the text over to copy by hand.
    window.prompt('Copy this citation:', citation)
  }
  citationState.value = { key: paper.key, status: copied ? 'copied' : 'manual' }
  citationAnnouncement.value = copied ? 'Citation copied to the clipboard.' : 'Citation shown for copying.'
  window.clearTimeout(citationTimer)
  citationTimer = window.setTimeout(() => {
    citationState.value = { key: '', status: '' }
    citationAnnouncement.value = ''
  }, 2400)
}

async function writeToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    let copied = false
    try { copied = document.execCommand('copy') } catch { copied = false }
    textarea.remove()
    return copied
  }
}

const citationLabel = (paper) => (
  citationState.value.key === paper.key && citationState.value.status === 'copied' ? 'Citation copied' : 'Copy citation'
)

// Titles arrive as HTML rendered by scripts/build-publications.mjs (escaped text plus KaTeX),
// so the page needs KaTeX's stylesheet but none of its code.
const escapeHtml = text => String(text || '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])
const renderTitle = (paper) => paper?.titleHtml || escapeHtml(paper?.title)

// Arriving from a Home research row (/research#area-<key>) selects that area,
// so its connected projects are highlighted as well as scrolled to.
const route = useRoute()
onMounted(() => {
  const key = route.hash.replace(/^#area-/, '')
  if (route.hash.startsWith('#area-') && researchAreas.some(area => area.key === key)) selectActiveDomain(key)
})

onBeforeUnmount(() => {
  window.clearTimeout(citationTimer)
})
</script>
