<script setup>
import { shallowRef } from 'vue'
import TourEditor from './TourEditor.vue'

defineProps({ stops: Array })

const visits = [
  {
    label: 'First visit', days: 9, mode: 'static',
    heading: 'A traveler opens the nine-day trip',
    detail: 'The itinerary hasn’t changed since the site was built. The server sends the page it already has, including the flight home on day nine.',
  },
  {
    label: 'After an edit', days: 8, mode: 'regenerated',
    heading: 'The flight home moves up a day',
    detail: 'The owner saves the new date. When the next traveler opens the link, React Router builds an eight-day itinerary. Day nine stays in the editor.',
  },
  {
    label: 'Repeat visit', days: 8, mode: 'cached',
    heading: 'Another traveler opens the same link',
    detail: 'The same server checks for changes. Since the dates are still the same, it can send the eight-day page again.',
  },
  {
    label: 'Trip removed', days: 0, mode: '404',
    heading: 'The owner takes the trip off the site',
    detail: 'The trip disappears from the listings and the old link returns a 404. The owner can still restore the itinerary from his private copy.',
  },
]
const visit = shallowRef(visits[0])
</script>

<template>
  <section>
    <h2>Editing a trip on the go</h2>
    <p>Even a small correction used to send the owner back and forth between sites. He already knew
      where to find each trip, so I put an <strong>Edit</strong> button beside the text on the page.
      It appears when he signs in. Travelers see the update the next time they open the itinerary.</p>
    <p>His photos are in Google Drive, so I connected the site’s photo picker to a shared folder.
      To change a cover photo, he uploads the picture from his phone, refreshes the picker and
      selects it. He can add a description before saving.</p>
    <TourEditor :stops="stops" />
  </section>
  <section>
    <h2>What happens if a flight changes?</h2>
    <p>Imagine the flight home from Uzbekistan moves up a day. With schedule sync on, the owner only
      needs to change the return date. The listing now says eight days, and day nine disappears from
      the itinerary. If the flight changes back, the text and photos for that day are still there.</p>
    <p>The front end puts the editing tools right on the itinerary. The server checks each change
      before saving it to PostgreSQL on Supabase. Both the listing and the trip page read from
      the same record, so the owner only has to make the change once.</p>
    <details>
      <summary>How a saved change reaches travelers</summary>
      <p>React Router builds the tour pages ahead of time. When someone opens a trip, the server uses
        the Express API to check the latest published version in Supabase. If it’s newer, the server
        rebuilds that page on the spot. The owner can publish a correction without waiting for me
        to deploy the site again.</p>
      <div class="replay publishing">
        <div class="eyebrow">Publishing example</div>
        <h3>Follow the Uzbekistan tour link</h3>
        <div class="prompts" role="group" aria-label="Choose a visit">
          <button v-for="item in visits" :key="item.mode" :aria-pressed="visit === item"
            @click="visit = item">{{ item.label }}</button>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div class="itinerary">
            <code>/tours/uzbekistan-march-2027/</code>
            <div v-if="visit.days" class="destination">
              <strong>Uzbekistan · {{ visit.days }} days</strong>
              <span lang="he" dir="rtl">אוזבקיסטן · {{ visit.days }} ימים</span>
            </div>
            <strong v-else>404 · Tour unavailable</strong>
            <div class="days" aria-hidden="true">
              <span v-for="day in 9" :key="day" :class="{ omitted: day > visit.days }">{{ day }}</span>
            </div>
          </div>
          <div class="step-title">
            <strong>{{ visit.heading }}</strong>
            <code>{{ visit.days ? 'X-Roniella-Render: ' + visit.mode : 'HTTP 404' }}</code>
          </div>
          <p>{{ visit.detail }}</p>
        </div>
      </div>
    </details>
  </section>
  <section>
    <h2>What travelers see when they share a trip</h2>
    <p>Someone might save a link to a tour and send it to a friend weeks later. The address stays
      the same when the dates change, so both of them see the latest itinerary.</p>
    <p>I built the SEO and sharing controls into the same editor. The owner can write a search title
      and description, then pick a different headline and photo for the link preview. The server
      includes those details in the HTML, along with the canonical URL and structured data about the trip.</p>
  </section>
</template>

<style scoped>
.publishing .prompts { margin: 18px 0 22px }
.itinerary { display: grid; gap: 18px; padding: clamp(16px, 3vw, 30px); border-radius: 15px; color: white; background: #102d46 }
.itinerary code { color: #94e5e3; font-size: clamp(12px, 2.6vw, 15px); overflow-wrap: anywhere }
.destination { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px }
.itinerary strong, .destination span { font-size: clamp(18px, 3vw, 23px); letter-spacing: -.025em }
.days { display: flex; align-items: center; justify-content: space-between; background: linear-gradient(#488191,#488191) center / 100% 2px no-repeat }
.days span { background: #99efe3; color: #102d46; display: grid; place-items: center; font-weight: 700; width: min(10%, 36px); aspect-ratio: 1; border-radius: 50% }
.days .omitted { color: #bfced9; border: 1px dashed #bfced9; background: #102d46; text-decoration: line-through }
.publishing .step-title { margin-top: 24px; padding: 0 }
.publishing .step-title code { font-size: 14px }
.publishing p { margin-top: 10px }
@media (max-width: 740px) {
  .publishing .prompts { display: grid; grid-template-columns: 1fr 1fr }
  .publishing button { padding: 9px 3px }
  .days span { font-size: 13px }
}
@media (max-width: 420px) {
  .destination { display: grid }
  .destination span { text-align: start }
}
</style>
