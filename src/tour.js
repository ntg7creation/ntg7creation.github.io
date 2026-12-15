import { shallowReactive } from 'vue'

// Keep the card, its expanded scene and the destination controls on the same
// clock. The renderer supplies elapsed *visible* time, including during zoom.
export function createTour(stops) {
  const wrap = n => (n % stops.length + stops.length) % stops.length
  const ease = t => t >= 1 ? 1 : t*t*(3 - 2*t)
  let time = 0, start = 0, from = 0, target = 0, position = 0
  const tour = shallowReactive({
    stops, index: 0, playing: true,
    move(direction) {
      from = position
      target = (tour.playing ? Math.round(position) : target) + direction
      start = time
      tour.playing = false
      tour.index = wrap(target)
    },
    play() {
      if (tour.playing) return
      from = position
      start = time
      tour.playing = true
    },
    sample(seconds) {
      // A recreated renderer starts at zero, e.g. after leaving reduced motion.
      if (seconds < time) {
        start = seconds
        from = target = tour.index
      }
      time = seconds
      const elapsed = seconds - start
      position = from + (target - from) * ease(elapsed)
      if (tour.playing) {
        const leg = elapsed / 5.6
        const progress = Math.max(0, (leg % 1 - .72) / .28)
        position += Math.floor(leg) + ease(progress)
        tour.index = wrap(Math.round(position))
      }
      return position
    },
  })
  return tour
}
