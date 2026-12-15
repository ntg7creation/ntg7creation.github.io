<script setup>
import { ref } from 'vue'
import Icon from './Icon.vue'

defineOptions({ inheritAttrs: false })
defineProps({ src: String, alt: String, label: String, width: Number, height: Number })
const viewer = ref(null)
const enlarged = ref(false)

function open() {
  enlarged.value = true
  viewer.value.showModal()
}
</script>

<template>
  <button v-bind="$attrs" type="button" class="screenshot" aria-haspopup="dialog"
    :aria-label="'Enlarge ' + label + ' screenshot'" @click="open">
    <img :key="src" :src="src" :alt="alt" :width="width" :height="height" loading="lazy" />
    <slot />
  </button>
  <Teleport to="body">
    <dialog ref="viewer" class="image-viewer" :aria-label="label + ' screenshot'"
      @click.self="viewer.close()" @keydown.esc.stop @close="enlarged = false">
      <button type="button" aria-label="Close enlarged screenshot" autofocus @click="viewer.close()">
        <Icon name="close" />
      </button>
      <img v-if="enlarged" :src="src" :alt="alt" :width="width" :height="height" />
    </dialog>
  </Teleport>
</template>

<style scoped>
.screenshot { display: block; width: 100%; cursor: zoom-in; border-radius: 14px }
.image-viewer {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 48px 10px;
  border: 0;
  background: transparent;
  overscroll-behavior: contain;
  cursor: zoom-out;
}
.image-viewer[open] { display: flex }
.image-viewer::backdrop { background: #040c20bc; backdrop-filter: blur(3px) }
.image-viewer button {
  position: fixed;
  top: max(6px, 2dvh);
  right: max(10px, 2vw);
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border: 1px solid #ffffff61;
  border-radius: 50%;
  background: #0c1832eb;
  color: white;
  z-index: 1;
}
.image-viewer button:hover { background: #2649f5 }
.image-viewer img {
  margin: auto;
  width: auto;
  height: auto;
  max-width: min(100%, 840px);
  max-height: min(100%, 760px);
  border-radius: 12px;
  box-shadow: 0 20px 72px #0006;
  cursor: default;
  animation: enlarge .17s ease-out;
}
@media (min-width: 1000px) {
  .image-viewer { padding-block: 14px }
}
@keyframes enlarge { from { opacity: .6; transform: scale(.93) } }
</style>
