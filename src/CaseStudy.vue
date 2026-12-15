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
  if (repoUrl) return { demoUrl, repoUrl }
  if (demoUrl) return { demoUrl }
  return replay ? { replay } : {}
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
const run = ref(null)
const launch = ref(null)
const screenshots = ref(null)
function showScreenshots() {
  screenshots.value.focus({ preventScroll: true })
  screenshots.value.scrollIntoView({ block: 'start' })
}
const copied = ref(false)
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const commands = computed(() => [
  'cd ' + props.project.source,
  'npm ci',
  props.project.start,
].join('\n'))
async function copy() {
  try {
    await navigator.clipboard.writeText(commands.value)
    copied.value = true
    setTimeout(() => copied.value = false, 2000)
  } catch {
    const range = document.createRange()
    range.selectNodeContents(run.value)
    const selection = getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
  }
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
          <a v-else-if="project.start" class="jump" href="#run" @click.prevent="launch.focus()">Run locally ↓</a>
          <a v-else-if="project.demoUrl" class="jump" :href="project.demoUrl" target="_blank" rel="noopener noreferrer">{{ project.demoLabel || 'Visit site' }} ↗</a>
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
      <section v-if="project.start" id="run" ref="launch" class="launch" tabindex="-1">
        <h2>Try it on your machine</h2>
        <p>You’ll need Node.js 22.12 or later and a copy of the templates repository.
          The default setting, <code>{{ project.mode }}</code>, lets you try the demo without an API key.
          Start in the root of the repository.</p>
        <div class="commands">
          <pre><code ref="run">{{ commands }}</code></pre>
          <button class="circle" :aria-label="copied ? 'Copied' : 'Copy commands'" @click="copy"><Icon :name="copied ? 'check' : 'copy'"/></button>
        </div>
        <p>When the server is ready, open
          <a v-if="local" :href="project.url" target="_blank" rel="noopener">{{ project.url }} <Icon name="open"/></a>
          <code v-else>{{ project.url }}</code>.
          {{ project.tryIt }}</p>
        <p class="note">If PowerShell blocks npm, use <code>npm.cmd</code>. To connect a live model, follow the demo’s README and put your API key in <code>server/.env</code>.</p>
      </section>
      <a class="primary" href="/#projects" @click.exact.prevent="$emit('back')"><Icon name="left" /> All projects</a>
      </div>
    </div>
  </main>
</template>
