<template>
  <footer class="site-footer">
    <div class="footer-shell">
      <div class="footer-intro">
        <h2>Get in touch.</h2>
        <p>For research collaborations, scientific software, or a question about my work.</p>
        <a href="mailto:abhishek@ph.iitr.ac.in" class="text-link">abhishek@ph.iitr.ac.in <ArrowIcon /></a>
      </div>

      <div class="footer-links">
        <div>
          <span class="footer-label">Navigate</span>
          <router-link v-for="link in footerLinks" :key="link.path" :to="link.path">
            {{ link.name }}
          </router-link>
        </div>
        <div>
          <span class="footer-label">Elsewhere</span>
          <a href="https://www.linkedin.com/in/begood/" target="_blank" rel="noopener noreferrer">LinkedIn <ArrowIcon /></a>
          <a href="https://orcid.org/0000-0003-2226-3146" target="_blank" rel="noopener noreferrer">ORCID <ArrowIcon /></a>
          <a href="https://github.com/hyperfi" target="_blank" rel="noopener noreferrer">GitHub <ArrowIcon /></a>
        </div>
      </div>
    </div>

    <div class="footer-bottom">
      <span>© {{ currentYear }} Dr Abhishek</span>
      <span>Nuclear physics · quantum research · computation</span>
    </div>
  </footer>
</template>

<script setup>
import { computed } from 'vue'
import ArrowIcon from './ArrowIcon.vue'

const currentYear = computed(() => new Date().getFullYear())
const footerLinks = [
  { name: 'Home', path: '/' },
  { name: 'Research', path: '/research' },
  { name: 'Beyond the lab', path: '/hobbies' }
]
</script>
