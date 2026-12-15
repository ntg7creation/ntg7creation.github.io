<script setup>
import { ref } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({ email: String })
const dialog = ref(null)
const address = ref(null)
const status = ref('')

function open() {
  status.value = ''
  dialog.value.showModal()
}

async function copy() {
  try {
    await navigator.clipboard.writeText(props.email)
    status.value = 'copied'
  } catch {
    window.getSelection()?.selectAllChildren(address.value)
    status.value = 'manual'
  }
}

defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="email-dialog" aria-labelledby="email-title"
    @click.self="dialog.close()" @keydown.esc.stop>
    <div class="panel">
      <header>
        <h2 id="email-title">Get in touch</h2>
        <button aria-label="Close email options" @click="dialog.close()"><Icon name="close" /></button>
      </header>
      <div ref="address" class="address">{{ email }}</div>
      <div class="options">
        <button class="primary" autofocus @click="copy">
          <Icon :name="status === 'copied' ? 'check' : 'copy'" />
          <span aria-live="polite">{{ status === 'copied' ? 'Copied!' : 'Copy email' }}</span>
        </button>
        <a :href="'mailto:' + email"><Icon name="email" /> Open mail app</a>
      </div>
      <div role="status">
        <p v-if="status === 'manual'">Use your device’s Copy command to copy the selected address.</p>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
:global(html:has(.email-dialog[open])) { overflow: hidden }
.email-dialog {
  width: min(410px, 100% - 32px);
  max-width: none;
  padding: 0;
  color: var(--ink);
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 20px;
  box-shadow: 0 20px 64px #08153335;
}
.email-dialog::backdrop { background: #040c2070 }
.panel { padding: 24px }
header { display: flex; align-items: center; justify-content: space-between }
h2 { font-size: 28px }
header button { display: grid; place-items: center; width: 40px; height: 40px; margin: -4px -8px -4px 0 }
header button:hover { color: var(--blue) }
.address { margin: 12px 0 24px; font-size: 20px; letter-spacing: -.025em; overflow-wrap: anywhere; user-select: all }
.options { display: flex; flex-wrap: wrap; gap: 10px }
.options > * {
  display: flex;
  justify-content: center;
  align-items: center;
  flex: 1 0 156px;
  padding: 13px 6px;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  border-radius: 11px;
}
.options a { border: 1px solid var(--line) }
.options a:hover { background: var(--wash); color: var(--blue) }
p { color: var(--muted); margin-top: 14px; font-size: 15px }
</style>
