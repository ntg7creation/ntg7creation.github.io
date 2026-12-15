<script setup>
import { computed, ref } from 'vue'
import { crossing } from '../crossing.js'

defineProps({ demoUrl: String })
const step = ref(0)
const pose = computed(() => crossing[step.value])
const results = [
  { name: 'Shortest route', rate: 70.83 },
  { name: 'Traffic-aware routing', rate: 94.64 },
]
</script>

<template>
  <section>
    <h2>What each robot knows</h2>
    <p>When a parcel is ready, the task manager compares the cost of reaching it for each available
      robot. The robot that gets the job has to plan a route with only a partial map.
      It fills in the gaps as it explores and shares what it learns with nearby robots.</p>
    <p>Each robot estimates the distance left by counting the horizontal and vertical steps to its goal.
      Before anyone moves, the Python engine checks all the requests together. That’s how it spots
      two robots trying to squeeze onto the same tile or swap places.</p>
  </section>

  <section>
    <h2>Who goes first?</h2>
    <p>Follow the blue robot (B) and the red robot (R) through the crossing.
      Here’s one way they can get past each other.</p>
    <div class="replay crossing">
      <div class="floor" aria-hidden="true">
        <span v-for="i in 49" :key="i" :style="{ gridColumn: (i - 1) % 7 + 1, gridRow: Math.ceil(i / 7) }" :class="{
          road: i % 7 === 4 || (i >= 22 && i <= 28),
          pickup: i === 4 || i === 22, delivery: i === 28 || i === 46, blocked: i === 25 && step === 1,
        }"></span>
        <b class="blue" :style="{ gridColumn: 4 + pose.blue, gridRow: 4 }">B</b>
        <b class="red" :style="{ gridColumn: 4, gridRow: 4 + pose.red }">R</b>
      </div>
      <div>
        <div aria-live="polite" aria-atomic="true">
          <span class="progress">Illustration · {{ step + 1 }} / {{ crossing.length }}</span>
          <h3>{{ pose.label }}</h3>
          <p>{{ pose.detail }}</p>
        </div>
        <div class="prompts">
          <button :disabled="step === 0" @click="step--">Previous</button>
          <button @click="step = (step + 1) % crossing.length">{{ step === crossing.length - 1 ? 'Restart' : 'Next step' }}</button>
        </div>
      </div>
    </div>
  </section>

  <section>
    <h2>When a longer route pays off</h2>
    <p>When the robots chose routes by distance alone, they delivered every parcel within the step
      limit in about 71% of runs. Once they started routing around traffic, that rose to 95%.</p>
    <figure aria-label="Share of runs that completed every delivery on time">
      <div v-for="result in results" :key="result.name" class="result">
        <span>{{ result.name }}</span><strong>{{ result.rate }}%</strong>
        <div aria-hidden="true"><i :style="{width: result.rate + '%'}"></i></div>
      </div>
      <figcaption>Each strategy ran 504 times, with the same 21 random seeds for each of the 24 layouts.</figcaption>
    </figure>
    <p>The second strategy weighs recent traffic, failed moves and uncertainty about the route.
      It still struggled in one narrow corridor. Even with places to pull over, robots sometimes
      got stuck waiting for each other.</p>
  </section>

  <section>
    <h2>Running Python in the browser</h2>
    <p>In the simulator, pause the robots and select <strong>Step</strong> to see one decision at a time.
      Switch between the 2D map and the 3D view to see what that decision looks like on the floor.</p>
    <p>Both views use the same simulation. Pyodide runs the Python code in a Web Worker so the React
      dashboard stays responsive. React Three Fiber draws the warehouse in 3D.</p>
    <a class="primary" :href="demoUrl" target="_blank" rel="noopener noreferrer">Open 3D simulator ↗</a>
  </section>
</template>

<style scoped>
.crossing { display: grid; grid-template-columns: 34% 1fr; gap: 7%; align-items: center }
.floor { display: grid; grid-template: repeat(7,1fr) / repeat(7,1fr); gap: 3px; aspect-ratio: 1 }
.floor span { background: #556785; border-radius: 14% }
.floor .road { background: #cad7ea }
.floor .pickup { background: #42c798 }
.floor .delivery { background: #fa9142 }
.floor .blocked { background: #f4b530; box-shadow: inset 0 0 0 2px #704409 }
.floor b { display: grid; place-items: center; color: white; font-size: 14px; border-radius: 50%; z-index: 1 }
.blue { background: #204bea }
.red { background: #c52247 }
.progress { color: var(--blue); font: 14px var(--mono) }
.crossing h3 { margin: 10px 0 0 }
.crossing p { margin-top: 8px; font-size: 16px }
.prompts { margin: 18px 0 0 }
button:disabled { opacity: .5; cursor: default }
.prompts button:last-child { background: #2649f5; color: white }
figure { margin: 26px 0 }
.result { display: grid; grid-template-columns: 1fr auto; gap: 8px; margin: 18px 0 }
.result div { grid-column: 1/-1; border-radius: 6px; background: var(--wash) }
.result i { display: block; height: 12px; border-radius: inherit; background: #8695b0 }
.result + .result i { background: var(--blue) }
figcaption { color: var(--muted); font-size: 14px }
.primary { margin-top: 24px }
@media (max-width: 670px) {
  .crossing { grid-template-columns: 1fr; gap: 22px }
  .floor { width: min(100%, 210px); justify-self: center }
}
</style>
