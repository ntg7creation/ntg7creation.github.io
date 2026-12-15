<script setup>
import { shallowRef } from 'vue'

const outcomes = [
  {
    label: 'Marker reached', state: 'ADMIRING', heading: 'A quick stop at green',
    detail: 'TurboPi reaches the green marker, pauses for a moment and starts looking for red.',
    position: 352, turn: 0,
  },
  {
    label: 'Marker lost', state: 'SEARCHING', heading: 'Where did green go?',
    detail: 'When the camera loses sight of green, TurboPi stops and turns in place. If it can’t find the marker in time, it moves on to red.',
    position: 225, turn: -32,
  },
  {
    label: 'Path blocked', state: 'SAFETY_STOP', heading: 'Something’s in the way',
    detail: 'The marker is still in view, but the ultrasonic sensor picks up an obstacle. TurboPi stops.',
    position: 184, turn: 0,
  },
]
const outcome = shallowRef(outcomes[0])
</script>

<template>
  <section>
    <h2>First green, then red</h2>
    <p>Say “green” and TurboPi looks for a green marker, drives up to it and stops.
      Select green and red on the dashboard and it keeps patrolling between the two.</p>
    <p>TurboPi turns in place until it spots green. A single flash of color could send it the wrong
      way, so it checks that the same patch stays in view for several frames before it starts driving.</p>
    <div class="replay patrol">
      <div class="eyebrow">Patrol illustration</div>
      <h3>What happens on the way to green?</h3>
      <div class="prompts" role="group" aria-label="Choose a patrol outcome">
        <button v-for="item of outcomes" :key="item.state" :aria-pressed="item === outcome"
          @click="outcome = item">{{ item.label }}</button>
      </div>
      <svg viewBox="0 0 480 144" aria-hidden="true">
        <path d="M50 60H430" stroke="#acbada" stroke-width="3" stroke-dasharray="7 8"/>
        <rect x="28" y="39" width="42" height="42" rx="8" fill="#ff5362"/>
        <rect x="410" y="39" width="42" height="42" rx="8" fill="#12df8c"
          :opacity="outcome.state === 'SEARCHING' ? .24 : 1"/>
        <text x="49" y="116">Red</text><text x="431" y="116">Green</text>
        <g v-if="outcome.state === 'SAFETY_STOP'">
          <rect x="254" y="21" width="20" height="78" rx="4" fill="#ffa833"/>
          <text x="264" y="126">Obstacle</text>
        </g>
        <g :transform="'translate(' + outcome.position + ' 60) rotate(' + outcome.turn + ')'">
          <path d="M-26 -26h52v52h-52z" fill="none" stroke="#ffbd30" stroke-width="14" stroke-dasharray="22 8 22 52"/>
          <rect x="-33" y="-23" width="66" height="46" rx="7" fill="#677594" stroke="#ccdbfb" stroke-width="2"/>
          <path d="M-6 -10L9 0 -6 10" fill="none" stroke="white" stroke-width="5"/>
          <rect x="28" y="-10" width="12" height="20" rx="3" fill="#54e7fd"/>
        </g>
      </svg>
      <div aria-live="polite" aria-atomic="true">
        <div class="step-title"><strong>{{ outcome.heading }}</strong><code>{{ outcome.state }}</code></div>
        <p>{{ outcome.detail }}</p>
      </div>
    </div>
  </section>
  <section>
    <h2>From the camera to the wheels</h2>
    <p>The Hiwonder TurboPi runs the whole patrol on a Raspberry Pi 5, including speech recognition.
      It works offline. I split the Python code into ROS 2 nodes and ran them in Docker.</p>
    <p>One node uses OpenCV to find the marker and sends its position and size over
      <code>/tracking/info</code>. A state machine decides whether to keep looking, check the reading
      or drive. A third node turns that decision into commands for the four Mecanum wheels.</p>
  </section>
  <section>
    <h2>Why the wheels stopped turning</h2>
    <p>The LEDs could stay lit even when the battery was too low to drive the motors. It looked like
      a bug in my code. I learned to check the battery first. I only got about an hour of testing
      per charge, and a full recharge took three to four hours.</p>
    <p>Storage caught me out, too. The operating system, Docker and ROS 2 took up most of a 32 GB card.
      Once it filled up, even a command that needed a temporary file could fail. I started backing up
      my code before each session so I could recover quickly after reinstalling the system.</p>
  </section>
</template>

<style scoped>
.patrol svg { display: block; width: 100%; background: #182340; border-radius: 14px; margin-bottom: 24px }
.patrol text { font: 600 20px "DM Sans", sans-serif; fill: white; text-anchor: middle }
.patrol .step-title { padding-left: 0 }
.patrol .prompts { margin: 18px 0 22px }
.patrol p { margin-top: 10px }
@media (max-width: 540px) {
  .patrol .prompts { display: grid; grid-template-columns: 1.27fr 1fr 1.1fr }
  .patrol button { padding: 8px 4px; border-radius: 15px }
  .patrol text { font-size: 22px }
}
</style>
