<script setup>
import { computed, ref, watch, watchEffect } from 'vue'
import Icon from './Icon.vue'
import { patterns } from './backgrounds.js'

const props = defineProps({ open: Boolean, target: HTMLElement, portrait: HTMLElement, motif: String })
defineEmits(['close'])

const choices = [
  ['water', 'Water', 'M7 6q5-2 10 0M12 9c10 0 10 5 0 5S2 9 12 9M4 12q-6 6 8 6t8-6'],
  ['mesh', 'Wave mesh', 'M1 10q5-8 11 0t11 0M1 14q5-8 11 0t11 0M5 5l2 10m4-9 2 12m4-9 2 10'],
  ['stars', 'Stars', 'M4 14l5-9 11 5-5 10L4 14M9 5l6 15M3 14h2M8 5h2m9 5h2m-7 10h2'],
  ['project', 'By project', 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5'],
  ['blueprint', 'Blueprint', 'M8 2v20M16 2v20M2 8h20M2 16h20M2 22Q2 2 22 2'],
  ['depth', 'Depth', 'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5m-10 5v10'],
  ['glow', 'Glow', 'M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1'],
  ['plain', 'Plain', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 18 18 6'],
]
const mode = ref('water')
const intensity = ref(50)
const paused = ref(false)
const key = 'portfolio-background'
try {
  const prefs = JSON.parse(localStorage.getItem(key))
  if (choices.some(([id]) => id === prefs?.mode)) mode.value = prefs.mode
  if (Number.isFinite(prefs?.intensity) && prefs.intensity >= 10 && prefs.intensity <= 100) intensity.value = prefs.intensity
  paused.value = prefs?.paused === true
} catch {}
watch([mode, intensity, paused], ([mode, intensity, paused]) => {
  try { localStorage.setItem(key, JSON.stringify({ mode, intensity, paused })) } catch {}
})

const pattern = computed(() => mode.value === 'project' ? props.motif ?? 'glow' : mode.value)
const layers = computed(() => patterns[pattern.value]?.() ?? [])

// Align the ripples with the sculpture's shadow, even if the bio wraps to another line.
const pool = ref(null)
watchEffect(cleanup => {
  const el = props.portrait
  if (!el || pattern.value !== 'water' || props.target) return
  const observer = new ResizeObserver(() => {
    pool.value = { '--x': el.offsetLeft + el.offsetWidth / 2 + 'px', '--y': el.offsetTop + el.offsetHeight + 'px' }
  })
  observer.observe(el.parentElement)
  observer.observe(document.documentElement)
  cleanup(() => observer.disconnect())
})
</script>

<template>
  <div v-if="open" class="background-picker" role="group" aria-label="Background styles">
    <div class="styles">
      <button v-for="[id, label, icon] of choices" :key="id" :aria-pressed="mode === id" @click="mode = id">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path :d="icon" />
        </svg>
        {{ label }}
      </button>
    </div>
    <div class="settings">
      <label>Intensity
        <input v-model.number="intensity" type="range" min="10" max="100" step="5" :disabled="mode === 'plain'" />
      </label>
      <button class="motion-toggle" :aria-label="paused ? 'Play background' : 'Pause background'"
        :disabled="mode === 'plain' || mode === 'blueprint'" @click="paused = !paused">
        <Icon :name="paused ? 'play' : 'pause'" />
      </button>
      <button aria-label="Close backgrounds" @click="$emit('close')"><Icon name="close" /></button>
    </div>
  </div>

  <Teleport :to="target ?? '#about'">
    <div v-if="mode !== 'plain'" class="backdrop" aria-hidden="true"
      :class="{ still: paused }" :style="{ '--strength': intensity / 100 }">
      <div class="artwork">
        <Transition name="blend">
          <div :key="pattern" class="landscape" :data-pattern="pattern" :style="target ? null : pool">
            <div v-for="(paths, i) in layers" :key="i" class="art-layer">
              <svg :viewBox="pattern === 'water' ? '270 360 1500 360' : '0 0 1440 900'" preserveAspectRatio="none" fill="none"
                :stroke="'url(#ink-' + pattern + i + ')'" stroke-linecap="round" stroke-linejoin="round">
                <defs>
                  <radialGradient v-if="pattern === 'water'" :id="'ink-' + pattern + i">
                    <stop stop-color="var(--b)" stop-opacity=".53" />
                    <stop offset=".5" stop-color="var(--a)" stop-opacity=".37" />
                    <stop offset=".96" stop-color="var(--b)" stop-opacity="0" />
                  </radialGradient>
                  <linearGradient v-else :id="'ink-' + pattern + i" gradientUnits="userSpaceOnUse" x2="1440" y2="330">
                    <stop stop-color="var(--a)" stop-opacity=".43" />
                    <stop offset=".28" stop-color="var(--b)" stop-opacity=".065" />
                    <stop offset=".62" stop-color="var(--a)" stop-opacity=".38" />
                    <stop offset="1" stop-color="var(--b)" stop-opacity=".52" />
                  </linearGradient>
                </defs>
                <path v-for="(path, j) in paths" :key="j" v-bind="path" vector-effect="non-scaling-stroke" />
              </svg>
            </div>
          </div>
        </Transition>
      </div>
    </div>
  </Teleport>
</template>

<style>
/* Keep the art below home content or clipped to the paper below a project's live cover. */
.backdrop {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  overflow: clip;
  opacity: var(--strength);
  --a: #0098b5;
  --b: #5652ef;
}
.dark .backdrop { --a: #47def2; --b: #a28bff }
.artwork { position: sticky; top: 0; height: 100lvh }
.case-body .backdrop { position: absolute; opacity: calc(var(--strength) * .42) }
/* The pool belongs to the sculpture, so both travel with the introduction. */
#about { position: relative }
#about > .backdrop:has([data-pattern="water"]) { position: absolute }
#about .artwork:has([data-pattern="water"]) { position: relative; height: 100% }
#about [data-pattern="water"] { --level: var(--y) }
#about:has(> .backdrop) .portrait::before { opacity: .14 }
.landscape, .art-layer { position: absolute; inset: 0 }
.landscape {
  background:
    radial-gradient(ellipse 42% 48% at 78% 31%, color-mix(in srgb, var(--a) 16%, transparent), transparent),
    radial-gradient(ellipse 52% 58% at 98% 64%, color-mix(in srgb, var(--b) 17%, transparent), transparent),
    radial-gradient(ellipse 37% 42% at 2% 84%, color-mix(in srgb, var(--b) 11%, transparent), transparent);
}
.art-layer svg {
  position: absolute;
  width: max(100%, 780px);
  left: min(0px, calc((100% - 780px) * .7));
  height: 100%;
  overflow: visible;
}
.blend-enter-active, .blend-leave-active { transition: opacity .5s }
.blend-enter-from, .blend-leave-to { opacity: 0 }
[data-pattern="water"] {
  --a: #009dbd;
  --b: #4663e2;
  --x: 71%;
  --y: 60%;
  --level: min(var(--y), 92lvh);
  background:
    radial-gradient(ellipse 45% 18% at var(--x) var(--level), #427af436, transparent),
    radial-gradient(ellipse 54% 40% at var(--x) var(--level), #32cee923, transparent),
    radial-gradient(ellipse 40% 60% at 93% 27%, #8586ff25, transparent),
    radial-gradient(ellipse 40% 50% at 0% 89%, #96bafa2e, transparent);
}
[data-pattern="water"] svg {
  width: clamp(800px, 100vw, 1640px);
  height: clamp(220px, 24vw, 400px);
  top: var(--level);
  left: var(--x);
  translate: -50% -50%;
  overflow: hidden;
}
.dark [data-pattern="water"] { --a: #40d4f6; --b: #858eff }
[data-pattern="tide"] { --a: #187ccf; --b: #626bf5 }
[data-pattern="network"] { --a: #6f57f4; --b: #df65a9 }
[data-pattern="isometric"] { --a: #398def; --b: #506fdb }
[data-pattern="circuit"] { --a: #04b095; --b: #179bc7 }
[data-pattern="contours"] { --a: #009b9b; --b: #ac8d44 }
[data-pattern="trails"] { --a: #d061c9; --b: #8058f3 }
[data-pattern="depth"] svg { overflow: hidden }
[data-pattern="blueprint"] { --a: var(--blue); --b: var(--blue); background: none }
[data-pattern="glow"] {
  inset: -8%;
  background:
    radial-gradient(ellipse 35% 50% at 68% 28%, #0dd6df4f, transparent),
    radial-gradient(ellipse 41% 55% at 90% 55%, #9862ff4a, transparent),
    radial-gradient(ellipse 45% 45% at 8% 89%, #337cff42, transparent);
}
@media (max-width: 720px) {
  .landscape:not([data-pattern="water"]) .art-layer { opacity: .62 }
}
@media (prefers-reduced-motion: no-preference) {
  [data-pattern="water"] svg { animation: ripple 9.5s ease-in-out infinite alternate }
  [data-pattern="glow"], .landscape:not([data-pattern="water"], [data-pattern="blueprint"], [data-pattern="depth"]) svg {
    animation: drift 18s ease-in-out infinite alternate;
  }
  [data-pattern="stars"] .art-layer + .art-layer svg { animation-direction: alternate-reverse }
  @supports (animation-timeline: scroll()) {
    :is([data-pattern="stars"], [data-pattern="mesh"], [data-pattern="depth"]) .art-layer {
      --travel: 80px;
      animation: approach linear both;
      animation-timeline: scroll();
    }
    [data-pattern="depth"] .art-layer { --travel: 170px }
    [data-pattern] .art-layer + .art-layer { --travel: 320px }
  }
  .still :is(.landscape, .art-layer, svg) { animation-play-state: paused !important }
}
@keyframes ripple {
  from { transform: scale(.96, .93) }
  to { transform: scale(1.05, 1.11) }
}
@keyframes drift {
  from { transform: translate(-2%, 2%) rotate(-2deg) }
  to { transform: translate(3%, -3%) rotate(3deg) }
}
@keyframes approach {
  from { transform: perspective(760px) translateZ(0) }
  to { transform: perspective(760px) translateZ(var(--travel)) translateY(-6%) }
}

.background-picker {
  position: fixed;
  bottom: max(18px, env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 12px;
  padding: 9px;
  border: 1px solid var(--line);
  background: var(--paper);
  border-radius: 20px;
  box-shadow: 0 12px 48px #04143821, 0 1px 5px #0414380a;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
}
.styles { display: grid; grid-template-columns: repeat(8, 78px) }
.background-picker button { justify-content: center; border-radius: 11px; gap: 6px }
.background-picker button:focus-visible { outline-offset: -2px }
.styles button { flex-direction: column; height: 62px }
.background-picker button:enabled:hover { color: var(--blue) }
.styles button[aria-pressed="true"] { background: var(--wash); color: var(--blue); box-shadow: inset 0 0 0 1px currentColor }
.settings { display: flex; align-items: center; border-left: 1px solid var(--line); padding-left: 18px }
.settings button { width: 40px; height: 40px }
.settings label { display: flex; flex-direction: column; gap: 6px; margin-right: 10px }
.settings input { width: 94px; margin: 0; accent-color: var(--blue); cursor: pointer }
.settings :disabled { opacity: .35; cursor: default }
@media (max-width: 910px) {
  .background-picker { flex-direction: column; gap: 5px; width: min(440px, 100% - 24px) }
  .styles { grid-template-columns: repeat(4, minmax(0, 1fr)) }
  .styles button { height: 56px; gap: 3px; white-space: nowrap; padding: 4px }
  .settings { padding: 5px 0 0 10px; border-left: none; border-top: 1px solid var(--line) }
  .settings label { flex-direction: row; align-items: center; flex: 1; gap: 12px }
  .settings input { min-width: 0; width: 0; flex: 1 }
}
@media (max-width: 540px), (max-width: 910px) and (max-height: 500px) {
  .background-picker { padding: 6px; bottom: max(10px, env(safe-area-inset-bottom)) }
  .styles svg { display: none }
  .styles button { height: 38px }
}
@media (max-width: 365px) {
  .styles button { font-size: 11px }
}
@media (prefers-reduced-motion: reduce) {
  .background-picker .motion-toggle { display: none }
}
</style>
