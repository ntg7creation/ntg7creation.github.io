<script setup>
import { computed, ref } from 'vue'
import Icon from '../Icon.vue'
import Screenshot from '../Screenshot.vue'
import clip from '../side-kick.json'

defineProps({ demoUrl: String, repoUrl: String })

const frame = ref(clip.highlight)
const notes = [
  'Watch the hips shift over the standing leg. I keep that movement in the export so the character’s weight shifts in the game, too.',
  'The knee comes up first. Holding this pose a little longer gives the player more time to see the kick coming.',
  'The leg straightens at frame 79. A separate recovery clip starts in exactly this pose, so I can switch clips here.',
  'The character pulls the foot back and settles into the starting pose. The full clip includes this part, too.',
]
const phase = computed(() => clip.markers.reduce((best, marker, index) =>
  Math.abs(frame.value - marker.frame) < Math.abs(frame.value - clip.markers[best].frame) ? index : best, 0))

// A slightly angled side view separates the limbs. The diagram shares its
// positions with the 3D scene but needs no renderer or animation loop.
function point(name, index) {
  const track = clip.tracks[name]
  const k = 3 * index
  return [74 + (track[k+2]*.97 + track[k]*.24)*.125, 237 - track[k+1]*.125]
}
const paths = [
  ['LeftHandMiddle1','LeftHand','LeftForeArm','LeftArm','Neck'],
  ['LeftToeBase','LeftFoot','LeftLeg','LeftUpLeg','Hips'],
  ['Hips','Spine2','Chest','Neck','Head'],
  ['RightHandMiddle1','RightHand','RightForeArm','RightArm','Neck'],
  ['Hips','RightUpLeg','RightLeg','RightFoot','RightToeBase'],
]
const anklePath = Array.from({length: clip.frameCount}, (_, i) => point('RightFoot', i)).join(' ')
const pose = computed(() => paths.map(path => path.map(name => point(name, frame.value))))
</script>

<template>
  <section>
    <h2>How long should a kick take?</h2>
    <p>A kick can look great in a preview and feel sluggish on a controller. I used to spend a lot
      of time searching Mixamo for a close match before I could even try the move in my game.</p>
    <p>Now I use AI to help me sketch out the move in TypeScript and preview it in Pivot.
      I can adjust how long the kick takes to land and how soon the character can move again.
      The generator coordinates the 61 joints in the skeleton, keeping one foot planted as the
      character’s weight shifts.</p>
  </section>
  <section>
    <h2>A side kick, frame by frame</h2>
    <p>Drag the slider or pick a moment in the kick. The dotted line shows where the ankle travels.
      Each frame lasts 1/60 of a second.</p>
    <div class="replay motion">
      <div id="kick-pose" class="pose">
        <svg viewBox="0 0 280 258" role="img" :aria-label="'Right side kick, frame ' + frame">
          <path v-for="n in 9" :key="n" :d="'M0 '+ (237 - (n-1)*28) +'h280'" stroke="#ffffff13" />
          <path d="M18 237H262" stroke="#93adea" />
          <polyline :points="anklePath" fill="none" stroke="#ffba78" stroke-width="2" stroke-dasharray="2 4" />
          <g v-for="(path, i) in pose" :key="i" :stroke="['#729be6','#729be6','#fff','#f5fbff','#ff985d'][i]">
            <polyline :points="path.join(' ')" stroke-linecap="round" stroke-linejoin="round" stroke-width="6" fill="none" />
            <circle v-for="([x,y], j) in path" :key="j" :cx="x" :cy="y" r="4.5" stroke-width="2" fill="#132855" />
          </g>
          <circle :cx="pose[2][4][0]" :cy="pose[2][4][1] - 6" r="12" fill="white" />
        </svg>
        <label>Frame {{ frame }} / {{ clip.frameCount - 1 }} <span>{{ (frame/clip.fps).toFixed(2) }} s</span>
          <input v-model.number="frame" type="range" min="0" :max="clip.frameCount-1" aria-label="Animation frame" />
        </label>
      </div>
      <div>
        <div class="eyebrow">Clip replay · 60 FPS</div>
        <h3>{{ clip.name }}</h3>
        <div class="prompts" role="group" aria-label="Jump to a motion marker">
          <button v-for="marker of clip.markers" :key="marker.frame" type="button"
            :aria-pressed="frame === marker.frame" aria-controls="kick-pose"
            @click="frame = marker.frame">{{ marker.label }} <small>{{ marker.frame }}</small></button>
        </div>
        <p aria-live="polite">{{ notes[phase] }}</p>
      </div>
    </div>
    <p>When I switch to the recovery clip at frame 79, the two poses match. That’s why I skip
      frame 0 and start at frame 1. Otherwise the character hangs in the air for an extra frame.</p>
  </section>
  <section>
    <h2>From the viewer to the game</h2>
    <p>Pivot comes with 37 clips you can try in the browser. I built the viewer in Three.js so I could
      slow a move down, look at it from another angle and follow a single joint through the whole animation.</p>
    <figure>
      <Screenshot src="/pivot-inspect.png" label="Pivot joint inspector" :width="1440" :height="900"
        alt="The Pivot viewer paused on the right roundhouse with the skeleton visible and the right foot selected." />
      <figcaption><Icon name="zoom" /> Here I’m tracking the right foot through a roundhouse kick.</figcaption>
    </figure>
    <p>I export a GLB when I want the character and animation together. BVH gives me just the skeletal
      motion, and JSON gives me the joint positions I used for the diagram above.</p>
    <p>When a move feels right in the game, I can spend time fitting it to the final character,
      checking where the feet land and smoothing out the transition back to a run.</p>
    <div class="links">
      <a :href="demoUrl + '?clip=' + clip.id" class="primary" target="_blank" rel="noopener noreferrer">Open side kick in Pivot <Icon name="open" /></a>
      <a :href="repoUrl" target="_blank" rel="noopener noreferrer"><Icon name="github" /> View on GitHub</a>
    </div>
  </section>
</template>

<style scoped>
.motion { display: grid; grid-template-columns: 42% 1fr; gap: 6%; align-items: center }
.pose { background: linear-gradient(#12204c,#273e87); border-radius: 14px; color: white; overflow: hidden }
.pose svg { display: block; width: 100% }
label { display: flex; justify-content: space-between; flex-wrap: wrap; font: 14px var(--mono); padding: 0 18px 10px }
input { width: 100%; cursor: ew-resize; accent-color: #ff985d; margin: 0; height: 40px }
.motion h3 { margin: 10px 0 0 }
.motion p { font-size: 16px; margin-top: 12px }
.motion .prompts { display: grid; grid-template-columns: 1fr 1fr; margin: 16px 0 0; gap: 8px }
.prompts button { display: flex; justify-content: space-between; align-items: center; gap: 4px; min-height: 44px; padding: 11px 14px }
.prompts small { font: 13px var(--mono) }
figure { width: min(100%, 720px); margin: 26px auto }
figure :deep(img) { display: block; width: 100%; height: auto; border-radius: 14px; border: 1px solid var(--line) }
figcaption { display: flex; justify-content: center; align-items: center; gap: 8px; color: var(--muted); margin-top: 10px; font-size: 15px }
figcaption svg { flex: none; color: var(--blue) }
.links { display: flex; gap: 20px; align-items: center; flex-wrap: wrap; margin-top: 24px }
.links a:last-child { display: flex; align-items: center; gap: 8px; font-weight: 600 }
.links a:last-child:hover { color: var(--blue) }
@media (max-width: 740px) {
  .motion { grid-template-columns: 1fr; gap: 22px }
  .pose { width: min(100%, 320px); justify-self: center }
  .prompts button { padding: 10px }
}
</style>
