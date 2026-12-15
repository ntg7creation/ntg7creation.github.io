import { Group } from 'three'
import { landscape, model, randomSequence, rock, round, tau } from './world.js'

const radius = 17
const orange = 0xff6518
const gold = 0xffc452
const cream = 0xffefc7
const dark = 0x122839
const glass = 0x104463

// Local coordinates along a circular track. The camera follows the locomotive.
function onTrack(angle, y, z) {
  return [Math.sin(angle) * (radius + z), y, Math.cos(angle) * (radius + z)]
}

function viaduct(track) {
  const bridge = model()
  const spans = 24
  for (let i = 0; i < spans; i++) {
    const turn = i * tau / spans
    const point = (x,y,z) => onTrack(turn + (x - .5) * tau / spans, y, z)
    bridge.box(0x526069, point(.5,-.27,0), [4.72,.39,1.64],turn)
    bridge.box(0xd7b788, point(.5,-.19,0), [4.73,.13,1.74],turn)
    const pillar = turn - Math.PI / spans
    bridge.box(0x997f65,point(0,-4.27,0),[.77,7.7,1.43],pillar)
    bridge.box(0xe1b77a,point(0,-2.37,0),[.92,.18,1.61],pillar)
    for (let j = 0; j < 12; j++) {
      const arc = t => [.5 - .42 * Math.cos(t), -2.35 + 1.71 * Math.sin(t)]
      const [x,y] = arc(j * Math.PI / 12)
      const [u,v] = arc((j+1) * Math.PI / 12)
      for (const side of [-.7,.7]) {
        bridge.quad(0xbd9d74,point(x,y,side),point(u,v,side),point(u,-.4,side),point(x,-.4,side))
        const z = side * 1.035
        bridge.quad(j % 2 ? 0xe7c08f : 0xd9b687,point(x,y,z),point(u,v,z),point(u,v+.21,z),point(x,y+.21,z))
      }
      bridge.quad(0x52494a,point(x,y,.7),point(x,y,-.7),point(u,v,-.7),point(u,v,.7))
    }
    for (const side of [-1,1]) {
      for (let j = 0; j < 4; j++) {
        const x = j / 4
        bridge.beam(dark,point(x,0,side*.38),point(x+.25,0,side*.38),.04)
        bridge.beam(dark,point(x,-.13,side*.8),point(x,.27,side*.8),.022)
        bridge.beam(dark,point(x,.27,side*.8),point(x+.25,.27,side*.8),.025)
      }
    }
    for (let j = 0; j < 10; j++) {
      bridge.box(0x4b3f36,point(j/10,-.05,0),[.22,.1,1.26],turn + (j/10 - .5)*tau/spans)
    }
  }
  bridge.mesh(track)
}

function carriage(train, lead, number) {
  const car = model()
  car.box(dark,[0,.34,0],[3.88,.21,1.05])
  for (const x of [-1.38,-.94,.94,1.38]) {
    car.beam(0x152336,[x,.2,-.54],[x,.2,.54],.18)
    car.beam(0x88796a,[x,.2,-.56],[x,.2,.56],.088)
  }
  // Sweep elliptical sections along the car to round the roof and taper the nose.
  const sections = [[-1.97,.95,1.58],[-1.83,1,1.69], [lead ? 1.33 : 1.8,1,1.69],
    ...(lead ? [[1.62,.99,1.6],[1.85,.96,1.38],[2.04,.86,1.2],[2.13,.73,1.03]] : [[1.97,.94,1.58]])]
  const rings = sections.map(([x,w,h]) => {
    const side = sign => [[.48,.42],[.61,.54],[.61,.79],[.61,.88],[.61,1],[.6,h-.34],[.57,h-.15],[.44,h-.04],[.23,h]]
      .map(([z,y]) => [x,Math.min(y,h),z*w*sign])
    return [...side(1),...side(-1).reverse()]
  })
  const paint = [dark,orange,gold,orange,orange,orange,cream,cream,cream,cream,cream,orange,orange,orange,gold,orange,dark,dark]
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i]
    ring.forEach((p,j) => {
      const k = (j+1)%ring.length
      if (i) car.quad(paint[j], rings[i-1][j],p,ring[k],rings[i-1][k])
      if (i === 0 || i === rings.length-1) car.triangle(orange,p,ring[k],[p[0],.72,0])
    })
  }
  for (const side of [-1,1]) {
    const z = side * .617
    const count = lead ? 5 : 8
    for (let i = 0; i < count; i++) {
      const x = -1.56 + i * .45
      car.box(cream,[x,1.208,z],[.39,.449,.025])
      car.box(glass,[x,1.21,z*1.026],[.34,.384,.023])
      car.box(0x48a8b7,[x,1.34,z*1.048],[.32,.055,.012])
    }
    if (lead) {
      car.box(dark,[1.12,1.2,z],[.69,.44,.03])
      car.box(0x25738b,[1.12,1.2,z*1.03],[.61,.37,.02])
      const cab = (x,y,w) => [x,y,w*side]
      const top = cab(1.68,1.61,.435), bottom = cab(2.095,1.19,.399)
      car.quad(glass,cab(1.68,1.61,.018),top,bottom,cab(2.095,1.19,.018))
      car.quad(0x4096ac,cab(1.72,1.58,.05),cab(1.72,1.58,.41),cab(1.8,1.5,.40),cab(1.8,1.5,.05))
      car.beam(dark,top,bottom,.036)
      car.beam(dark,cab(1.68,1.61,0),top,.025)
      car.beam(cream,cab(2.095,1.19,0),bottom,.027)
      car.box(cream,[.59,1.05,z],[.06,.81,.04])
      car.box(cream,[.62,.9,z*1.045],[.11,.026,.02])
      car.beam(dark,cab(2.02,.73,.3),cab(2.15,.73,.3),.113)
      car.beam(0xfff5ad,cab(2.15,.73,.3),cab(2.17,.73,.3),.088)
    }
  }
  if (lead) {
    car.beam(dark,[1.68,1.61,0],[2.095,1.19,0],.03)
    car.box(dark,[2.1,.51,0],[.21,.13,.94])
    car.beam(gold,[2.12,.93,0],[2.17,.93,0],.13)
    car.beam(0xffface,[2.17,.93,0],[2.19,.93,0],.1)
    car.box(0x45585a,[0,1.7,0],[1.32,.17,.59])
    for (let i = -3; i <= 3; i++) car.box(dark,[i*.16,1.79,0],[.055,.025,.52])
  }
  car.box(dark,[-2.05,.96,0],[.23,.96,.78])
  const mesh = car.mesh(train)
  const angle = (.18 - number * 4.21) / radius
  mesh.rotation.y = angle
  mesh.position.set(...onTrack(angle,0,-.08))
}

function valley(track) {
  const random = randomSequence(12)
  const forest = model()
  forest.box(0x308d91,[0,-5.4,0],[100,.3,100])
  for (let i = 0; i < 96; i++) {
    const angle = tau * i / 96
    for (const near of [true, false]) {
      const offset = near ? 5 + random() * 4 : -5 - random() * 7
      const bank = -5.2 + random() * (near ? 1.6 : 3)
      const size = 2 + random()
      forest.add(rock, near ? 0x176056 : 0x33805a, onTrack(angle, bank, offset),[size,size*.86,size])
      for (let j = 0; j < 2; j++) {
        const base = bank + size * .46
        const height = (near ? 1.2 : 2) + random() * (near ? 1.65 : 2.8)
        const p = onTrack(angle + (random()-.5)*.08,base,offset + random()-.5)
        const at = dy => [p[0],base + height * dy,p[2]]
        forest.beam(0x603e28, at(0),at(.35),.062)
        forest.beam(near ? 0x083d40 : 0x135247,at(.12),at(.78),height*.23,0)
        forest.beam(near ? 0x0e6158 : 0x22805e,at(.39),at(1),height*.19,0)
      }
    }
  }
  forest.mesh(track)
}

export function trainWorld(scene) {
  const sky = landscape(scene, false)
  const track = new Group(), train = new Group()
  track.position.z = train.position.z = -radius
  scene.add(track,train)
  viaduct(track)
  valley(track)
  for (let i = 0; i < 5; i++) carriage(train,i === 0,i)
  const clouds = model()
  const random = randomSequence(45)
  for (let i = 0; i < 13; i++) {
    const a = (i + random() * .6) * tau / 13
    const y = 5.5 + random() * 3.5
    for (let j = -3; j <= 3; j++) {
      const size = (1.1 + random()) * (1 - .18 * Math.abs(j))
      const turn = a + .046 * j
      clouds.add(round,0xfffbeb,[Math.sin(turn)*21,y + size*.22,Math.cos(turn)*21],[size*1.32,size*.49,size])
    }
  }
  const wisps = clouds.mesh(scene)
  wisps.material.emissive.set(0x93c2cf)
  return {
    height: 10.4, center: .14, yaw: .68, pitch: .16,
    update(time,camera) {
      sky.position.copy(camera.position)
      // In the moving train's reference frame the bridge passes underneath it.
      track.rotation.y = -time * .16
      train.rotation.y = .05 * Math.sin(time * .48)
      train.position.y = .009 * Math.sin(time * 10)
      wisps.rotation.y = time * .008
    },
  }
}
