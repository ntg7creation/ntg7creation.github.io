<script setup>
defineProps({ name: String })
const paths = {
  left: 'M20 12H4m7 7-7-7 7-7',
  right: 'M4 12h16m-7-7 7 7-7 7',
  down: 'M12 4v16m7-7-7 7-7-7',
  up: 'M12 20V4m-7 7 7-7 7 7',
  open: 'M5 19 19 5M6 5h13v13',
  zoom: 'M16 16l5 5M10.5 7.5v6m-3-3h6M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
  waves: 'M2 7q2.5-3 5 0t5 0 5 0 5 0M2 12q2.5-3 5 0t5 0 5 0 5 0M2 17q2.5-3 5 0t5 0 5 0 5 0',
  moon: 'M20.6 14a9 9 0 0 1-10.5-10.6A9 9 0 1 0 20.6 14Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  email: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM3 6l9 7 9-7',
  github: 'M8 21.6V18c-4 .9-4-2-5.3-2.5M16 21.6v-4a3 3 0 0 0-1-2.3c3.2-.4 6-1.6 6-6.1a5 5 0 0 0-1.4-3.5A5 5 0 0 0 19.5 2c-1.7 0-3.6 1.3-4.2 1.7a13 13 0 0 0-6.6 0C8.1 3.3 6.2 2 4.5 2a5 5 0 0 0-.1 3.7A5 5 0 0 0 3 9.2c0 4.5 2.8 5.7 6 6.1a3 3 0 0 0-1 2.3V18',
  linkedin: 'M4 9v11m0-16v.1M10 20V9m0 5a5 5 0 0 1 10 0v6',
  replay: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4v16l13-8z',
  menu: 'M3 7h18M3 17h18',
  close: 'M5 5l14 14M19 5 5 19',
  edit: 'M14 5l5 5m-2-8 5 5L8 21l-6 1 1-6z',
  photo: 'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  copy: 'M8 8h13v13H8zM16 5V3H3v13h2',
  check: 'm4 12 5 5L20 6',
}
</script>

<template>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    :stroke-width="name === 'linkedin' ? 3.5 : 1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>
