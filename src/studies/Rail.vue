<script setup>
import Icon from '../Icon.vue'

const { replay } = defineProps({ replay: Object })
const { trip, call, fare, train, answer } = replay
const steps = [
  ['Dashboard', 'Route', 'POST /api/run', 'The dashboard asks for a train from Central to ' + trip.destination + ' for ' + trip.passengers + ' passengers.'],
  ['Route', 'Fare', 'tools/list', 'Route connects to Fare at /mcp and asks what tools it can use.'],
  ['Fare', 'Route', call.name, 'Fare can quote a price if Route supplies the destination and the number of passengers.'],
  ['Route', 'Fare', 'tools/call', 'Route sends those details to ' + call.name + '.', call.name + '(' + JSON.stringify(call.arguments, null, 2) + ')'],
  ['Fare', 'Route', 'Tool result', 'Fare replies, “' + fare.reply + '”', JSON.stringify(fare.result, null, 2)],
  ['Route', null, 'Local lookup', 'Route runs find_train on its own timetable and pairs the result with the fare.', JSON.stringify(train.result, null, 2)],
  ['Route', 'Dashboard', 'Itinerary', answer],
]
</script>

<template>
  <section>
    <h2>How Route gets a price</h2>
    <p>In the planner, the gold envelope is a question and the mint parcel is the reply.
      Pick <strong>Step by step</strong> to pause at each handoff. Watch for <code>tools/call</code>.
      That’s when Route asks Fare how much two tickets cost.</p>
    <p>I recorded the exchange below with the two Node.js agents from the GitHub project.
      They used the Model Context Protocol (MCP) to discover and call each other’s tools.
      The price came from a local fare table, so this run needed no AI key.</p>
    <div class="replay">
      <div class="eyebrow"><Icon name="replay" /> Replay · Mock mode</div>
      <h3>Central to {{ trip.destination }}</h3>
      <ol>
        <li v-for="([from, to, label, text, data], i) of steps" :key="i">
          <div class="step-title">
            <strong>{{ from }} <template v-if="to"><span class="sr-only">to</span><Icon name="right" /> {{ to }}</template></strong>
            <code>{{ label }}</code>
          </div>
          <p>{{ text }}</p>
          <code v-if="data" class="payload">{{ data }}</code>
          <details v-if="label === 'tools/list'">
            <summary>How Route connected to Fare</summary>
            <p class="note">Fare returned HTTP 400 on Route’s first request, <code>server/discover</code>.
              Route then sent <code>initialize</code> and got HTTP 200. Fare acknowledged
              <code>notifications/initialized</code> with HTTP 202. The client reported MCP version
              <code>2025-11-25</code>.</p>
          </details>
        </li>
      </ol>
    </div>
  </section>
  <section>
    <h2>What changes if Fare leads?</h2>
    <p>Fare can work out the price on its own. This time it calls Route’s <code>find_train</code>
      tool over MCP to get the timetable. Switch the lead to <strong>Fare agent</strong> in the
      demo and the train carries the question across the bridge in the opposite direction.</p>
    <p>When you run the project locally, both agents use the same two functions in <code>server/mcp.mjs</code>.
      <code>planTrip</code> finds the other agent’s tool over Streamable HTTP and <code>serveTool</code>
      answers the call. In live mode, the lead checks the model’s arguments against the original trip.
      Both agents stream their side of the exchange to the dashboard through <code>/api/events</code>.</p>
  </section>
</template>
