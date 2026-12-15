<script setup>
import { nextTick, ref } from 'vue'
import Icon from '../Icon.vue'

const props = defineProps({ stops: Array })
const title = ref('Where will you go next?')
const photo = ref(props.stops[0])
const editing = ref('')
const draft = ref('')
const choice = ref(null)
const feedback = ref('')
const controls = ref(null)
const form = ref(null)

async function edit(field) {
  feedback.value = ''
  draft.value = title.value
  choice.value = photo.value
  editing.value = field
  await nextTick()
  form.value.querySelector('input, [aria-pressed="true"]').focus({ preventScroll: true })
}

async function finish(save) {
  const field = editing.value
  if (save) {
    if (field === 'heading') title.value = draft.value.trim()
    else photo.value = choice.value
    feedback.value = field === 'heading' ? 'Heading updated.' : 'Cover photo updated.'
  }
  editing.value = ''
  await nextTick()
  controls.value?.querySelector('[data-edit="' + field + '"]').focus({ preventScroll: true })
}
</script>

<template>
  <div class="replay editor">
    <div class="eyebrow">Interactive example</div>
    <h3>Try editing the homepage</h3>
    <p class="note">Change the headline or choose a new cover image. Your edits stay here and reset when you leave.</p>
    <div class="banner">
      <img :src="photo.art" :alt="photo.city + ', ' + photo.country" loading="lazy" />
      <strong dir="auto">{{ title }}</strong>
    </div>
    <div v-if="!editing" ref="controls" class="prompts">
      <button data-edit="heading" @click="edit('heading')"><Icon name="edit" /> Edit heading</button>
      <button data-edit="photo" @click="edit('photo')"><Icon name="photo" /> Replace photo</button>
    </div>
    <form v-else ref="form" @submit.prevent="finish(true)" @keydown.esc.stop.prevent="finish(false)">
      <label v-if="editing === 'heading'">Homepage heading
        <input v-model="draft" maxlength="56" dir="auto" required />
      </label>
      <div v-else class="choices" role="group" aria-label="Choose a cover photo">
        <button v-for="stop in stops" :key="stop.city" type="button" :aria-pressed="choice.city === stop.city"
          @click="choice = stop">
          <img :src="stop.art" alt="" />
          {{ stop.city }}
        </button>
      </div>
      <div class="prompts">
        <button class="save" type="submit" :disabled="editing === 'heading' && !draft.trim()">Save {{ editing }}</button>
        <button type="button" @click="finish(false)">Cancel</button>
      </div>
    </form>
    <span role="status">{{ feedback }}</span>
  </div>
</template>

<style scoped>
.editor h3 { margin: 12px 0 0 }
.editor .note { margin: 6px 0 20px }
.banner { position: relative; isolation: isolate; display: grid; align-items: center; padding: 5%; min-height: clamp(180px, 32vw, 280px); overflow: hidden; border-radius: 14px; background: #132645 }
.banner img, .banner::before { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -2; object-fit: cover; object-position: center }
.banner::before { content: ''; background: linear-gradient(90deg, #061429ec, transparent 76%); z-index: -1 }
.banner strong { color: white; font-size: clamp(26px, 4vw, 40px); line-height: 1.1; letter-spacing: -.035em; max-width: 55%; text-wrap: balance; overflow-wrap: anywhere }
.editor .prompts { margin: 16px 0 0; gap: 8px }
.prompts button { display: inline-flex; align-items: center; gap: 7px }
.prompts svg { width: 17px }
.prompts .save { color: white; background: #2649f5; border-color: transparent }
.prompts .save:disabled { opacity: .55; cursor: default }
form { margin-top: 16px }
label { display: grid; gap: 8px; font-weight: 600 }
input { width: 100%; border-radius: 10px; padding: 12px; font: inherit; font-weight: 400; color: var(--ink); background: var(--paper); border: 1px solid var(--line) }
.choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px }
.choices button { display: grid; gap: 6px; padding: 4px 4px 8px; border: 2px solid var(--line); background: var(--paper); border-radius: 12px; font-weight: 600 }
.choices button:is(:hover,[aria-pressed=true]) { border-color: var(--blue); color: var(--blue) }
.choices img { width: 100%; height: clamp(50px, 12vw, 92px); object-fit: cover; object-position: center; border-radius: 7px }
[role=status]:not(:empty) { display: block; margin-top: 12px; color: var(--muted); font-size: 14px }
@media (max-width: 500px) {
  .banner { align-items: end; min-height: 224px }
  /* The landmark is on the right of each wide illustration, beside the desktop headline. */
  .banner img { object-position: 95% center }
  .banner::before { background: linear-gradient(transparent 20%, #061429f5) }
  .banner strong { max-width: 100% }
  .editor .prompts button { padding: 10px; gap: 4px }
  .choices { gap: 4px }
  .choices button { font-size: 12px; padding: 3px 3px 6px }
}
@media (max-width: 360px) {
  .prompts svg { display: none }
}
</style>
