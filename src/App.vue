<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { inject, pageview } from '@vercel/analytics'
import { profile } from './profile.js'
import { featured, projects, projectUrl, findProject } from './projects.js'
import Album from './Album.vue'
import CaseStudy from './CaseStudy.vue'
import EmailDialog from './EmailDialog.vue'
import Icon from './Icon.vue'

const sections = [
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects', items: projects },
  { id: 'education', label: 'Education', items: profile.education },
  { id: 'blog', label: 'Blog', items: profile.blog },
  { id: 'tech', label: 'Tech', items: profile.tech },
].filter(section => !section.items || section.items.length)
const socials = [
  { name: 'linkedin', label: 'LinkedIn', href: profile.linkedin },
  { name: 'github', label: 'GitHub', href: profile.github },
].filter(link => link.href)
const contact = ref(null)
const photo = ref(profile.photo)
const dark = ref(false)
const menu = ref(false)
const Background = shallowRef(null)
const backgroundButton = ref(null)
const comparing = ref(false)
function closeBackgrounds() {
  comparing.value = false
  backgroundButton.value?.focus({ preventScroll: true })
}
const section = ref('about')
const album = ref(null)
const portrait = ref(null)
const study = ref(null)
const initialSelection = history.state?.selected
const detail = shallowRef(findProject(location.pathname))
const missing = ref(!detail.value && location.pathname !== '/')
const moving = ref(false)
const covered = computed(() => !!detail.value || missing.value)
const locked = computed(() => moving.value || covered.value)
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
history.scrollRestoration = 'manual'

// This app uses the History API. Count each page once, including Back and direct links.
if (import.meta.env.PROD && import.meta.env.VERCEL_PRODUCTION) {
  inject({ framework: 'vue', disableAutoTrack: true })
  watch([detail, missing], () => pageview({ path: location.pathname }), { immediate: true })
}

try { dark.value = localStorage.getItem('theme') === 'dark' } catch {}
watch(dark, value => {
  document.documentElement.classList.toggle('dark', value)
  try { localStorage.setItem('theme', value ? 'dark' : 'light') } catch {}
}, { immediate: true })
watch(locked, value => {
  document.documentElement.classList.toggle('locked', value)
  if (value) comparing.value = false
}, { immediate: true })
watch([detail, missing], () => {
  const title = missing.value ? 'Page not found' : detail.value?.title
  document.title = title ? title + ' — ' + profile.name : profile.name + ' Portfolio — ' + profile.role
}, { immediate: true })

// Finish a downward scroll only when a section is just ahead. Never pull
// the reader back to a heading they have already scrolled past.
let previousY = window.scrollY
let snapTimer
function settleScroll() {
  const y = window.scrollY
  const distance = y - previousY
  previousY = y
  if (locked.value || reduced.matches || distance <= 0 || window.visualViewport?.scale > 1) return
  const limit = Math.min(160, innerHeight * .2, distance * 1.5)
  const bottom = document.documentElement.scrollHeight - innerHeight
  for (const { id } of sections) {
    const top = Math.min(bottom, document.getElementById(id).offsetTop)
    if (top <= y + 1) continue
    if (top - y <= limit) {
      previousY = top
      window.scrollTo({ top, behavior: 'smooth' })
    }
    break
  }
}

function trackSection() {
  if (locked.value) return
  if (!('onscrollend' in window)) {
    clearTimeout(snapTimer)
    snapTimer = setTimeout(settleScroll, 180)
  }
  const last = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  section.value = (last ? sections.at(-1) : sections.findLast(item =>
    document.getElementById(item.id)?.getBoundingClientRect().top <= innerHeight * .3
  ))?.id ?? 'about'
}

function goTo(id) {
  menu.value = false
  const hash = id === 'about' ? '' : '#' + id
  history.replaceState(null, '', '/' + hash)
  document.getElementById(id)?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' })
}

// Preserve the home entry itself, so refresh, Back and Forward all agree on selection.
let navigation = 0
async function open(project, push = true) {
  const current = ++navigation
  if (push) {
    const selected = project.featured ? project.slug : album.value?.selected()
    history.replaceState({ y: window.scrollY, selected }, '', location.href)
  } else if (project.featured) album.value?.select(project.slug)
  moving.value = true
  if (project.featured && !covered.value) await album.value?.enter(project.slug)
  if (current !== navigation) return
  if (push) history.pushState({ fromHome: true }, '', projectUrl(project))
  detail.value = project
  missing.value = false
  moving.value = false
}

async function returnHome(state) {
  const current = ++navigation
  const source = detail.value && projectUrl(detail.value)
  const slug = state?.selected ?? detail.value?.slug
  moving.value = true
  album.value?.select(slug)
  if (state?.y != null) window.scrollTo(0, state.y)
  else document.getElementById('projects')?.scrollIntoView()
  detail.value = undefined
  missing.value = false
  await nextTick()
  await album.value?.leave()
  if (navigation !== current) return
  moving.value = false
  await nextTick()
  const origin = Array.from(document.querySelectorAll('#projects a')).find(link => link.getAttribute('href') === source)
  const focus = origin ?? document.querySelector('#projects a')
  focus?.focus({ preventScroll: true })
  previousY = window.scrollY
  trackSection()
}

function back() {
  if (history.state?.fromHome) history.back()
  else {
    history.replaceState(null, '', '/#projects')
    returnHome()
  }
}

function onHistory() {
  const project = findProject(location.pathname)
  if (project) open(project, false)
  else returnHome(history.state)
}
function onKey(event) {
  if (event.key !== 'Escape') return
  if (comparing.value) closeBackgrounds()
  else if (covered.value) back()
  else menu.value = false
}
onMounted(() => {
  // Keep the optional styles out of the initial render and the Three.js bundle.
  requestAnimationFrame(() => {
    const load = async () => { Background.value = (await import('./Background.vue')).default }
    if (window.requestIdleCallback) window.requestIdleCallback(load, { timeout: 600 })
    else setTimeout(load, 50)
  })
  window.addEventListener('popstate', onHistory)
  window.addEventListener('scroll', trackSection, { passive: true })
  window.addEventListener('scrollend', settleScroll)
  window.addEventListener('keydown', onKey)
  if (!covered.value) {
    if (history.state?.y != null) window.scrollTo(0, history.state.y)
    else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
    previousY = window.scrollY
    trackSection()
  }
})
onUnmounted(() => {
  window.removeEventListener('popstate', onHistory)
  clearTimeout(snapTimer)
  window.removeEventListener('scroll', trackSection)
  window.removeEventListener('scrollend', settleScroll)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div id="about" :inert="locked">
    <header class="wrap site-header">
      <a class="brand" href="#about" :aria-label="profile.name + ' home'" @click.prevent="goTo('about')">
        <img src="/monogram.svg" alt="" width="60" height="33" />
      </a>
      <nav id="navigation" aria-label="Main" :class="{ expanded: menu }">
        <a v-for="item of sections" :key="item.id" :href="'#' + item.id"
          :aria-current="item.id === section ? 'location' : undefined"
          @click.prevent="goTo(item.id)">{{ item.label }}</a>
      </nav>
      <button ref="backgroundButton" class="background-trigger" :disabled="!Background"
        :aria-expanded="comparing" @click="menu = false; comparing = !comparing">
        <Icon name="waves" /> Background
      </button>
      <component :is="Background" v-if="Background" :open="comparing" :target="study?.paper" :portrait="portrait"
        :motif="(detail ?? album?.focused)?.backdrop" @close="closeBackgrounds" />
      <button class="theme" :aria-label="dark ? 'Use light theme' : 'Use dark theme'" @click="dark = !dark">
        <Icon :name="dark ? 'sun' : 'moon'" />
      </button>
      <button class="menu" aria-controls="navigation" :aria-expanded="menu" aria-label="Toggle navigation" @click="comparing = false; menu = !menu">
        <Icon :name="menu ? 'close' : 'menu'" />
      </button>
    </header>
    <main>
      <section class="wrap intro" aria-labelledby="name">
        <div class="bio">
          <div id="name" class="signature"><span aria-hidden="true">&gt;_</span>{{ profile.name }}</div>
          <h1>{{ profile.role }}<span>.</span></h1>
          <p>{{ profile.intro }}</p>
          <div class="actions">
            <a v-if="projects.length" class="primary" href="#projects" @click.prevent="goTo('projects')">Explore projects <Icon name="down" /></a>
            <a v-for="link of socials" :key="link.name" :href="link.href" :aria-label="link.label" :title="link.label" class="social">
              <Icon :name="link.name" />
            </a>
            <a v-if="profile.email" :href="'mailto:' + profile.email" class="social" aria-label="Email"
              aria-haspopup="dialog" title="Email options" @click.exact.prevent="contact.open()">
              <Icon name="email" />
            </a>
          </div>
        </div>
        <div ref="portrait" class="portrait" :class="{ personal: photo }">
          <img v-if="photo" :src="photo" :alt="profile.name" @error="photo = ''" />
          <img v-else-if="album?.fallback || !featured.length" src="/toroflux.webp" alt="" width="1200" height="800" />
        </div>
      </section>
      <section v-if="projects.length" id="projects" aria-labelledby="projects-title">
        <Album ref="album" :projects="featured" :portrait="photo ? null : portrait" :cover="study?.cover" :paused="covered"
          :initial="detail?.slug ?? initialSelection" @open="open" />
        <div v-if="projects.some(p => !p.featured)" class="wrap">
          <a v-for="project of projects.filter(p => !p.featured)" :key="project.slug"
            class="entry" :href="projectUrl(project)" @click.exact.prevent="open(project)">
            <h3>{{ project.title }}</h3><p>{{ project.summary }}</p><Icon name="open"/>
          </a>
        </div>
      </section>
      <section v-for="item of sections.filter(s => s.items && s.id !== 'projects')" :key="item.id" :id="item.id" class="wrap more">
        <h2>{{ item.label }}</h2>
        <component :is="row.href ? 'a' : 'div'" v-for="row of item.items" :key="row.title" class="entry"
          :href="row.href" :target="row.href ? '_blank' : undefined" :rel="row.href ? 'noopener noreferrer' : undefined">
          <h3>{{ row.title }}</h3>
          <p>{{ row.detail }}</p>
          <span v-if="row.href" class="entry-link">{{ row.linkLabel || row.period }}<Icon name="open" /></span>
          <span v-else-if="row.period">{{ row.period }}</span>
        </component>
      </section>
    </main>
    <footer class="wrap">
      <div class="credit">
        <span>© {{ new Date().getFullYear() }} {{ profile.name }}</span>
        <a v-if="profile.email" :href="'mailto:' + profile.email" aria-haspopup="dialog"
          @click.exact.prevent="contact.open()">{{ profile.email }}</a>
      </div>
      <a href="#about" @click.prevent="goTo('about')">Back to top <Icon name="up" /></a>
    </footer>
    <EmailDialog v-if="profile.email && !locked" ref="contact" :email="profile.email" />
  </div>
  <Transition name="reveal">
    <CaseStudy v-if="detail" ref="study" :key="detail.slug" :project="detail"
      :live="!!(album?.ready && album?.expanded && detail.featured && detail.scene)"
      @orbit="(x,y) => album.orbit(x,y)" @back="back" />
    <main v-else-if="missing" class="case missing">
      <h1>Page not found</h1>
      <a class="primary" href="/#projects" @click.prevent="back">Browse projects <Icon name="right"/></a>
    </main>
  </Transition>
</template>
