<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Icon from './Icon.vue'
import Screenshot from './Screenshot.vue'
import { projectLabel } from './projects.js'

const props = defineProps({ project: Object, live: Boolean })
const emit = defineEmits(['back','orbit'])
const studyProps = computed(() => {
  const { demoUrl, repoUrl, replay, tour } = props.project
  if (tour) return { stops: tour.stops }
  if (replay) return { replay }
  if (repoUrl) return { demoUrl, repoUrl }
  if (demoUrl) return { demoUrl }
  return {}
})
const tour = props.project.tour
const stop = computed(() => tour?.stops[tour.index])
const playback = props.project.playback
onBeforeUnmount(() => {
  tour?.play()
  if (playback) playback.paused = false
})

const cover = ref(null)
const paper = ref(null)
defineExpose({ cover, paper })

let drag
function begin(event) {
  if (!props.live || !event.isPrimary || event.button !== 0 || event.target.closest('a,button')) return
  cover.value.setPointerCapture(event.pointerId)
  drag = event
}
function move(event) {
  if (event.pointerId !== drag?.pointerId) return
  emit('orbit',event.clientX - drag.clientX,event.clientY - drag.clientY)
  drag = event
}
const heading = ref(null)
const screenshots = ref(null)
function showScreenshots() {
  screenshots.value.focus({ preventScroll: true })
  screenshots.value.scrollIntoView({ block: 'start' })
}
onMounted(() => heading.value.focus({ preventScroll: true }))
</script>

<template>
  <main class="case" :class="{ live }" aria-labelledby="case-title">
    <div ref="cover" class="cover" :data-project="project.slug"
      :style="live ? null : { backgroundImage: 'url(' + (stop?.art ?? project.art) + ')' }"
      :tabindex="live ? 0 : undefined" :aria-label="live ? '3D view. Drag or use the arrow keys to orbit.' : undefined"
      @pointerdown="begin" @pointermove="move" @lostpointercapture="drag = null"
      @keydown.left.self.prevent="emit('orbit', -35, 0)" @keydown.right.self.prevent="emit('orbit', 35, 0)"
      @keydown.up.self.prevent="emit('orbit', 0, 18)" @keydown.down.self.prevent="emit('orbit', 0, -18)">
      <div class="story">
        <div class="cover-nav">
          <a class="back" href="/#projects" @click.exact.prevent="$emit('back')"><Icon name="left" /> All projects</a>
          <div v-if="tour" class="tour" role="group" aria-label="Tour destinations">
            <button aria-label="Previous destination" @click="tour.move(-1)"><Icon name="left" /></button>
            <span :aria-live="tour.playing ? 'off' : 'polite'">{{ stop.city }}<small>{{ stop.country }}</small></span>
            <button aria-label="Next destination" @click="tour.move(1)"><Icon name="right" /></button>
            <button v-if="live" :aria-label="tour.playing ? 'Pause tour' : 'Play tour'"
              @click="tour.playing ? tour.move(0) : tour.play()">
              <Icon :name="tour.playing ? 'pause' : 'play'" />
            </button>
          </div>
          <a v-if="project.screenshots?.length" class="jump" href="#screenshots" @click.prevent="showScreenshots">View screenshots ↓</a>
          <a v-else-if="project.demoUrl && !project.replay" class="jump" :href="project.demoUrl" target="_blank" rel="noopener noreferrer">{{ project.demoLabel || 'Visit site' }} ↗</a>
        </div>
        <div class="cover-title">
          <div class="eyebrow">{{ projectLabel(project) || 'Case study' }}</div>
          <h1 id="case-title" ref="heading" tabindex="-1">{{ project.title }}</h1>
          <div class="tags"><span v-for="tag of project.tags" :key="tag">{{ tag }}</span></div>
        </div>
        <div v-if="live" class="orbit-hint">
          <button v-if="playback" :aria-label="playback.paused ? 'Play clip' : 'Pause clip'"
            @click="playback.paused = !playback.paused">
            <Icon :name="playback.paused ? 'play' : 'pause'" />
          </button>
          <span>Drag to orbit</span>
          <button aria-label="Reset 3D view" title="Reset view" @click="emit('orbit')"><Icon name="replay" /></button>
        </div>
      </div>
    </div>
    <div ref="paper" class="case-body">
      <div class="story">
      <p class="lead">{{ project.summary }}</p>
      <div v-if="project.replay && project.demoUrl" class="demo-links">
        <div class="demo-actions">
          <a class="primary" :href="project.demoUrl" target="_blank" rel="noopener noreferrer">
            {{ project.demoLabel || 'Open demo' }} <Icon name="open" />
          </a>
          <a v-if="project.repoUrl" class="source-link" :href="project.repoUrl" target="_blank" rel="noopener noreferrer">
            <Icon name="github" /> View on GitHub
          </a>
        </div>
        <p v-if="project.demoHint" class="note">{{ project.demoHint }}</p>
      </div>
      <section v-if="project.screenshots?.length" id="screenshots" ref="screenshots" tabindex="-1" aria-labelledby="shots-label">
        <h2 id="shots-label" class="eyebrow">The widget in action</h2>
        <div class="screens">
          <figure v-for="shot of project.screenshots" :key="shot.src">
            <Screenshot :src="shot.src" :alt="shot.alt" :label="shot.title" :width="shot.width" :height="shot.height">
              <strong>{{ shot.title }} <Icon name="zoom" /></strong>
            </Screenshot>
            <figcaption>{{ shot.caption }}</figcaption>
          </figure>
        </div>
      </section>
      <component :is="project.study" v-bind="studyProps" />
      <a class="primary" href="/#projects" @click.exact.prevent="$emit('back')"><Icon name="left" /> All projects</a>
      </div>
    </div>
  </main>
</template>
