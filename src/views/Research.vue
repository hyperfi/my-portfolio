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
              <a href="#publications" class="text-link publication-jump">Browse publications <ArrowIcon direction="down" /></a>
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

    <section class="section-shell inner-section research-domain-section">
      <div class="inner-section-header research-reveal">
        <h2>Research areas</h2>
      </div>

      <div class="research-flow research-reveal" aria-label="Research workflow">
        <span class="research-flow-label">Research flow</span>
        <div class="research-flow-track">
          <button
            v-for="stage in flowStages"
            :key="stage.key"
            type="button"
            :class="{ active: activeDomain === stage.key }"
            :aria-pressed="activeDomain === stage.key"
            @click="selectActiveDomain(stage.key)"
          >
            {{ stage.label }}
          </button>
        </div>
        <button type="button" class="domain-reset" :disabled="!activeDomain" @click="clearActiveDomain">Show all domains</button>
      </div>

      <div class="domain-grid research-domain-grid">
        <article
          v-for="area in researchAreas"
          :id="`area-${area.key}`"
          :key="area.title"
          class="domain-card research-reveal"
          :class="{
            'is-active': activeDomain === area.key
          }"
          role="button"
          tabindex="0"
          :aria-pressed="activeDomain === area.key"
          @click="selectActiveDomain(area.key)"
          @keydown.enter.prevent="selectActiveDomain(area.key)"
          @keydown.space.prevent="selectActiveDomain(area.key)"
          @mouseenter="onCardHover(area.key)"
          @focus="onCardFocus($event, area.key)"
        >
          <div class="domain-card-top">
            <span>{{ area.signal }}</span>
            <span class="domain-ket" :title="areaStates[area.key].caption">{{ areaStates[area.key].ket }}</span>
          </div>
          <GlassState class="domain-glass" :state="areaStates[area.key].key" :turns="glassTurns[area.key]" />
          <h3>{{ area.title }}</h3>
          <p>{{ area.description }}</p>
          <div class="domain-methods" aria-label="Methods">
            <span v-for="method in area.methods" :key="method">{{ method }}</span>
          </div>
        </article>
      </div>
    </section>

    <section class="section-shell inner-section">
      <div class="inner-section-header research-reveal">
        <h2>Current projects</h2>
      </div>

      <div class="project-context research-reveal" aria-live="polite">
        <span>{{ activeDomain ? 'Connected programme' : 'Research connections' }}</span>
        <p>{{ activeDomainDescription }}</p>
        <button v-if="activeDomain" type="button" @click="clearActiveDomain">Show all</button>
      </div>

      <div class="project-list">
        <article
          v-for="(project, index) in currentProjects"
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
const activeDomain = ref('')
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

const flowStages = [
  { key: 'structure', label: 'Structure' },
  { key: 'resonance', label: 'Excitation' },
  { key: 'dynamics', label: 'Evolution' },
  { key: 'quantum', label: 'Response' },
  { key: 'hybrid', label: 'Computation' }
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
    title: 'Quantum response algorithms',
    description: 'Extending the method to broader multipoles and open-shell systems while reducing circuit cost and improving noise resilience.',
    status: 'Active',
    methods: ['Quantum response', 'Noise resilience'],
    domains: ['quantum', 'hybrid']
  },
  {
    title: 'Hybrid many-body frameworks',
    description: 'Bridging TDHF and density-functional workflows with quantum subroutines for response calculations.',
    status: 'Design',
    methods: ['TDHF', 'Density functional', 'Qubits'],
    domains: ['hybrid', 'dynamics', 'structure', 'quantum']
  },
  {
    title: 'Sky3D extensions',
    description: 'Adding external fields, analysis tools, and validation pathways for reproducible strength-function studies.',
    status: 'Development',
    methods: ['Sky3D', 'External fields'],
    domains: ['dynamics', 'resonance']
  },
  {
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

const activeDomainDescription = computed(() => {
  if (!activeDomain.value) return 'Select a domain above to trace how it connects to the current programme.'
  const domain = researchAreas.find((area) => area.key === activeDomain.value)
  return `Projects connected to ${domain?.title || 'this domain'} are highlighted below.`
})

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
  if (activeDomain.value !== key) turnGlass(key)
  activeDomain.value = key
}

const clearActiveDomain = () => {
  activeDomain.value = ''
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
