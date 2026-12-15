import {
  Group, Mesh, MeshBasicMaterial, SphereGeometry, TubeGeometry, Vector3, QuadraticBezierCurve3,
} from 'three'
import { font, panel } from './project.js'

export { trainWorld as world } from './train.js'
const light = '#fff49f'

export function create(trip) {
  const group = new Group()
  const path = new QuadraticBezierCurve3(
    new Vector3(65, -103, 0), new Vector3(221, -48, 15), new Vector3(376, -103, 0)
  )
  const wire = new Mesh(new TubeGeometry(path, 32, 1.4, 6), new MeshBasicMaterial({ color: '#83e2d9', transparent: true }))
  const packet = new Mesh(new SphereGeometry(9), new MeshBasicMaterial({ color: light, transparent: true }))
  group.add(wire, packet)
  for (const [x, name] of [[65, 'Route agent'], [376, 'Fare agent']]) {
    const label = panel(131, 53, ctx => {
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.roundRect(0, 0, 131, 53, 15)
      ctx.fill()
      ctx.fillStyle = '#052c34'
      ctx.font = font(20, 700)
      ctx.textAlign = 'center'
      ctx.fillText(name, 65, 27)
    })
    label.position.set(x, -103, 11)
    group.add(label)
  }
  const captions = ['tools/list  →', '←  tool schema', trip.call.name + '  →', '←  $' + trip.fare.result.total + ' total']
    .map(text => panel(292, 48, ctx => {
      ctx.fillStyle = '#053238'
      ctx.beginPath()
      ctx.roundRect(0, 0, 292, 48, 24)
      ctx.fill()
      ctx.strokeStyle = '#ffffff6b'
      ctx.stroke()
      ctx.fillStyle = light
      ctx.textAlign = 'center'
      ctx.font = 'bold 21px monospace'
      ctx.fillText(text, 146, 24)
    }))
  group.add(...captions)
  return {
    group,
    update(time) {
      const phase = (time / 2 + 2) % captions.length
      const step = Math.floor(phase)
      const t = (1 - Math.cos((phase - step) * Math.PI)) / 2
      path.getPoint(step % 2 ? 1 - t : t, packet.position)
      packet.scale.setScalar(1 + .15 * Math.sin(time * 10))
      captions.forEach((label, i) => {
        label.visible = step === i
        label.position.set(221, -23 + Math.sin(time * 2) * 3, 1)
      })
    },
  }
}
