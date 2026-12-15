<script setup>
import { computed, ref } from 'vue'
import Icon from '../Icon.vue'
import Screenshot from '../Screenshot.vue'

const props = defineProps({ replay: Array })
const selected = ref(0)
const turn = computed(() => props.replay[selected.value])
const bot = computed(() => turn.value.botId === 'pirate-general' ? 'Pirate Chat' : 'Pipebeard Support')
</script>

<template>
  <section>
    <h2>What if the catalog leaves out the price?</h2>
    <p>Captain Pipebeard has two jobs in this demo. In Pirate Chat he can tell jokes and answer general
      questions. In the shop he can only use the catalog. It lists the PB-100 elbow, but there’s no
      price. Ask how much it costs and you’ll see how the wrapper handles a missing detail.</p>
    <p>Pick a question to see the reply and the rule behind it. I recorded these examples in demo mode,
      with simulated answers.</p>
    <div class="replay chat-replay">
      <div>
        <div class="eyebrow"><Icon name="replay" /> Demo replay</div>
        <div class="prompts" role="group" aria-label="Choose a chat example">
          <button v-for="(example, i) of replay" :key="example.message" type="button"
            :aria-pressed="i === selected" aria-controls="chat-response" @click="selected = i">
            {{ example.message }}<Icon :name="i === selected ? 'check' : 'right'" />
          </button>
        </div>
      </div>
      <div id="chat-response" class="outcome" aria-live="polite" aria-atomic="true">
        <h3>{{ bot }}</h3>
        <p class="quote">{{ turn.answer }}</p>
        <div class="trace"><code>decision = {{ turn.decision }}</code><code>sources = {{ turn.sources.join(', ') || 'none' }}</code></div>
        <p class="note">{{ turn.note }}</p>
      </div>
      <Screenshot class="chat-shot" :src="turn.screenshot" :label="bot" :width="768" :height="1122"
        :alt="bot + ' conversation showing the simulated reply to “' + turn.message + '”'">
        <span>Enlarge screenshot <Icon name="zoom" /></span>
      </Screenshot>
    </div>
  </section>
  <section>
    <h2>What the wrapper handles</h2>
    <p>The online playground and the embedded chat use the same React component. Both match questions
      to saved replies in the browser, so you can try the two bots without an API key.</p>
    <p>In the version on GitHub, you can also run the Express server. The widget sends a message and
      a bot ID, then includes a session ID on follow-up questions. The server chooses the instructions,
      assigns the user’s role and keeps each bot’s conversation separate.</p>
    <p>If you enable live AI with your own key on the server, the wrapper asks the model for an answer,
      a decision and the IDs of any sources it used.</p>
    <p>Before a shop answer reaches the customer, the wrapper checks those IDs against the catalog.
      If a citation is missing or points to an entry that doesn’t exist, the customer gets the
      “I don’t know” reply. A valid ID tells me the entry exists. I still need to check that it supports what the bot said.</p>
  </section>
</template>

<style scoped>
.chat-replay { display: grid; grid-template-columns: 1fr 1fr; gap: 24px 32px; align-items: center }
.prompts { margin: 18px 0 0; gap: 8px }
.prompts button { display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%; min-height: 44px; text-align: left; border-radius: 12px }
.prompts svg { flex: none; width: 17px }
.chat-replay :deep(.chat-shot) { grid-area: 1 / 2 / 3; width: min(100%, 384px); justify-self: center }
.chat-replay :deep(.chat-shot img) { display: block; width: 100%; height: auto; border-radius: 5% / 3.43%; box-shadow: 0 8px 24px #0a23491a }
.chat-shot span { display: flex; align-items: center; justify-content: center; gap: 4px; margin-top: 12px; font-size: 14px; font-weight: 600; color: var(--blue) }
.chat-shot:hover span { text-decoration: underline; text-underline-offset: 4px }
.outcome { align-self: start }
.outcome h3 { margin-top: 0 }
.outcome .quote { font-size: 17px; margin: 8px 0 14px; line-height: 1.5 }
.trace { font-size: 15px; flex-direction: column; align-items: start; gap: 2px }
@media (max-width: 720px) {
  .chat-replay { grid-template-columns: 1fr }
  .prompts { display: grid; grid-template-columns: 1fr 1fr; align-items: stretch }
  .prompts button { text-align: center; text-wrap: balance; justify-content: center; padding-inline: 8px }
  .prompts svg { display: none }
  .chat-replay :deep(.chat-shot) { grid-area: auto }
}
</style>
