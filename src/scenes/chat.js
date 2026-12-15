import { Group } from 'three'
import { font, panel } from './project.js'

export { shipWorld as world } from './ship.js'

function bubble(width, height, message, user) {
  return panel(width, height, ctx => {
    ctx.beginPath()
    ctx.roundRect(1, 1, width - 2, height - 2, user ? [21, 21, 4, 21] : [21, 21, 21, 4])
    ctx.fillStyle = user ? '#345eff' : '#f9fbff'
    ctx.fill()
    ctx.fillStyle = user ? '#fff' : '#15203a'
    ctx.font = font(21, 550)
    const lines = ['']
    for (const word of message.split(' ')) {
      const line = (lines.at(-1) + ' ' + word).trim()
      if (ctx.measureText(line).width > width - 42) lines.push(word)
      else lines[lines.length - 1] = line
    }
    lines.forEach((line, i) => ctx.fillText(line, 21, height / 2 + (i - (lines.length - 1) / 2) * 25))
  })
}

export function create([joke]) {
  const group = new Group()
  const question = bubble(252, 52, joke.message, true)
  const answer = bubble(412, 106, joke.answer, false)
  const dots = panel(83, 46, ctx => {
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.roundRect(0, 0, 83, 46, [18, 18, 18, 4])
    ctx.fill()
    for (const x of [26, 42, 58]) {
      ctx.beginPath()
      ctx.arc(x, 23, 4, 0, Math.PI * 2)
      ctx.fillStyle = '#344571'
      ctx.fill()
    }
  })
  group.add(question, answer, dots)
  return {
    group,
    update(time) {
      const t = (time + 2) % 9
      const reveal = Math.min(1, Math.max(0, (t - 1.15) * 3), (9 - t) * 4)
      question.position.set(320, -26 + 3 * Math.sin(time * 1.4), 2)
      question.rotation.y = .055 * Math.sin(time)
      answer.position.set(206, -117 - 14 * (1 - reveal) + 2 * Math.sin(time * 1.4 + 2), 1)
      answer.userData.opacity = reveal
      dots.position.set(42, -92 + 3 * Math.sin(14 * t), 2)
      dots.visible = t > .12 && t < 1.15
    },
  }
}
