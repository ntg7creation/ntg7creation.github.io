<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { projectLabel, projectUrl } from './projects.js'
import Icon from './Icon.vue'

const props = defineProps({ projects: Array, portrait: Object, cover: Object, paused: Boolean, initial: String })
const emit = defineEmits(['open'])
const stage = ref(null)
const canvas = ref(null)
const ready = ref(false)
const rendering = ref(false)
const expanded = ref(false)
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const fallback = ref(reduce.matches)
const count = props.projects.length
const indexOf = slug => props.projects.findIndex(p => p.slug === slug)
const initial = indexOf(props.initial)
// With three cards in view, start with the first featured project on the left.
const firstFocus = count >= 3 && matchMedia('(min-width: 721px)').matches ? 1 : 0
const cursor = ref(initial >= 0 ? initial : firstFocus)
const at = n => (n % count + count) % count
const index = computed(() => at(cursor.value))
const direct = computed(() => !!props.cover && indexOf(props.cover.dataset.project) >= 0)
const pad = n => String(n).padStart(2,'0')

let engine, nearby, visible, resizing
let near = false, onscreen = false, hero = false, header = true
let loading = false, disposed = false, failed = false

function sync() {
  if (disposed || fallback.value || !canvas.value) return
  const portrait = hero && !props.paused ? props.portrait : null
  const wantScenes = direct.value ? !expanded.value : near && !props.paused && !ready.value
  if (!loading && ((!engine && portrait) || wantScenes)) load()
  const active = expanded.value ? !direct.value || header : !props.paused && (onscreen && ready.value || !!portrait)
  engine?.display(props.portrait, !!portrait, onscreen && ready.value, !!active && !document.hidden)
}

function stop() {
  engine?.dispose()
  engine = null
  ready.value = rendering.value = expanded.value = false
}
function useLinks() {
  failed = true
  fallback.value = true
  stop()
}
function onPreference() {
  fallback.value = reduce.matches || failed
  if (fallback.value) stop()
  else nextTick(sync)
}

async function load() {
  loading = true
  try {
    if (!engine) {
      if (!canvas.value.getContext('webgl2', { alpha: true, antialias: true })) return useLinks()
      const { createAlbum } = await import('./scenes/album.js')
      if (disposed || fallback.value) return
      engine = createAlbum(canvas.value,stage.value,useLinks)
      rendering.value = true
      sync()
    }
    const inStudy = direct.value
    if (inStudy || (near && !props.paused)) {
      const instance = engine
      const slot = cursor.value
      await instance.load(props.projects,slot,inStudy)
      // The visitor can open a link or go Back while a lazy scene import is pending.
      if (engine !== instance || inStudy !== direct.value || slot !== cursor.value) return
      expanded.value = inStudy
      ready.value = true
    }
  } catch (error) {
    console.warn('Using project links because the preview is unavailable.',error)
    useLinks()
  } finally {
    loading = false
    sync()
  }
}

function step(delta) {
  if (!ready.value || count < 2 || expanded.value) return
  cursor.value += delta
  engine.slide(cursor.value)
}

let drag, suppressClick = false
function begin(event) {
  if (!event.isPrimary || event.button !== 0 || !ready.value) return
  suppressClick = false
  drag = { x: event.clientX, y: event.clientY, id: event.pointerId }
}
function move(event) {
  if (!drag && event.pointerType === 'mouse' && ready.value) {
    const bounds = stage.value.getBoundingClientRect()
    engine.tilt((event.clientX / bounds.width - .5) * 3, (event.clientY - bounds.top) / bounds.height * 2 - 1)
  }
  if (event.pointerId !== drag?.id) return
  const dx = event.clientX - drag.x
  if (!suppressClick) {
    if (Math.abs(dx) < 7) return
    if (Math.abs(dx) < Math.abs(event.clientY - drag.y)) { drag = null; return }
    stage.value.setPointerCapture(event.pointerId)
    suppressClick = true
  }
  if (engine && count > 1) engine.drag(cursor.value, dx)
}
function end(event) {
  if (event.pointerId !== drag?.id) return
  const dx = event.clientX - drag.x
  drag = null
  if (!suppressClick) return
  if (event.type === 'pointerup' && Math.abs(dx) > Math.min(55, innerWidth * .1)) step(-Math.sign(dx))
  else engine?.slide(cursor.value)
}
function open(event, project) {
  if (event.detail && suppressClick) return
  if (ready.value && !engine.centered()) return
  emit('open', project)
}

defineExpose({
  ready, expanded, fallback,
  focused: computed(() => props.projects[index.value]),
  orbit(dx,dy) { engine?.orbit(dx,dy) },
  selected: () => count ? props.projects[index.value].slug : undefined,
  select(slug) {
    const next = indexOf(slug)
    if (next < 0) return
    cursor.value = next
    if (ready.value) engine.select(next)
  },
  async enter(slug) {
    if (!ready.value || indexOf(slug) !== index.value || !onscreen) return
    expanded.value = true
    await nextTick()
    sync()
    await engine?.zoom(1)
  },
  async leave() {
    if (!expanded.value) return
    sync()
    await engine?.zoom(0)
    expanded.value = false
    await nextTick()
    sync()
  },
})

watch(() => props.paused, sync)
watch(() => props.portrait, (element, previous) => {
  if (previous) {
    visible?.unobserve(previous)
    resizing?.unobserve(previous)
  }
  if (element) {
    visible?.observe(element)
    resizing?.observe(element)
  }
  sync()
})
watch(() => props.cover, (element, previous) => {
  if (previous) visible?.unobserve(previous)
  header = true
  if (element) visible?.observe(element)
  sync()
}, { flush: 'post' })

onMounted(() => {
  if (!stage.value) return
  nearby = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; sync() }, { rootMargin: '320px' })
  visible = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === props.portrait) hero = entry.isIntersecting
      if (entry.target === stage.value) onscreen = entry.isIntersecting
      if (entry.target === props.cover) header = entry.isIntersecting
    }
    sync()
  })
  resizing = new ResizeObserver(() => engine?.resize())
  nearby.observe(stage.value)
  visible.observe(stage.value)
  if (props.portrait) {
    visible.observe(props.portrait)
    resizing.observe(props.portrait)
  }
  if (props.cover) visible.observe(props.cover)
  resizing.observe(stage.value)
  resizing.observe(canvas.value)
  document.addEventListener('visibilitychange', sync)
  reduce.addEventListener('change', onPreference)
  sync()
})
onUnmounted(() => {
  disposed = true
  nearby?.disconnect()
  visible?.disconnect()
  resizing?.disconnect()
  reduce.removeEventListener('change', onPreference)
  document.removeEventListener('visibilitychange', sync)
  stop()
})
</script>

<template>
  <div class="wrap projects-heading">
    <h2 id="projects-title">Projects</h2>
    <div v-if="count > 1 && !fallback" class="controls" @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)">
      <span class="count" aria-hidden="true"><strong>{{ pad(index + 1) }}</strong> / {{ pad(count) }}</span>
      <button class="circle" aria-label="Previous project" :disabled="!ready" @click="step(-1)"><Icon name="left" /></button>
      <button class="circle" aria-label="Next project" :disabled="!ready" @click="step(1)"><Icon name="right" /></button>
    </div>
  </div>
  <div v-if="count" ref="stage" class="stage" :class="{ expanded, ready, rendering, fallback }"
    role="group" aria-label="Featured projects" @pointerdown="begin" @pointermove="move"
    @pointerleave="engine?.tilt(0,0)" @pointerup="end" @pointercancel="end" @dragstart.prevent
    @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)">
    <!-- Keep the same WebGL context in the element the browser is scrolling. -->
    <Teleport :to="cover" :disabled="!cover || !expanded">
      <canvas ref="canvas" class="scene-canvas" aria-hidden="true" @webglcontextlost="useLinks"></canvas>
    </Teleport>
    <div v-if="fallback" class="wrap alternatives">
      <a v-for="project of projects" :key="project.slug" :href="projectUrl(project)" class="static-card"
        :style="{ backgroundImage: 'url(' + project.art + ')' }" @click.exact.prevent="open($event, project)">
        <span v-if="projectLabel(project)" class="eyebrow">{{ projectLabel(project) }}</span>
        <strong>{{ project.title }}</strong><span>{{ project.tags.join(' · ') }}</span><Icon name="open" />
      </a>
    </div>
    <template v-else>
      <button v-if="count > 1" class="side" tabindex="-1" :aria-label="'Focus ' + projects[at(index - 1)].title" @click="step(-1)"></button>
      <a class="current" :href="projectUrl(projects[index])" @click.exact.prevent="open($event, projects[index])">
        <span v-if="ready" class="sr-only" aria-live="polite">{{ projects[index].title }}. {{ projectLabel(projects[index]) }} Open case study.</span>
        <span v-else class="static-card" :style="{ backgroundImage: 'url(' + projects[index].art + ')' }">
          <span v-if="projectLabel(projects[index])" class="eyebrow">{{ projectLabel(projects[index]) }}</span>
          <strong>{{ projects[index].title }}</strong><span>{{ projects[index].tags.join(' · ') }}</span><Icon name="open" />
        </span>
      </a>
      <button v-if="count > 1" class="side" tabindex="-1" :aria-label="'Focus ' + projects[at(index + 1)].title" @click="step(1)"></button>
    </template>
  </div>
</template>
