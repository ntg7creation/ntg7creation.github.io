import {
  CanvasTexture, CylinderGeometry, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh,
  MeshBasicMaterial, Quaternion, RingGeometry, SRGBColorSpace, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { captions } from './project.js'
import { model, round, tau } from './world.js'

const yellow = 0xffb414, rubber = 0x19192b, graphite = 0x303149, slate = 0x505674, steel = 0xb5c4e3
const markers = [0x0bdd78, 0xff2544]
const rounded = new RoundedBoxGeometry(1, 1, 1, 1, .12)
const drum = new CylinderGeometry(1, 1, 1, 64)
// Leave room for the outer wheels to turn past the corner of each marker.
const radius = .59, axle = 1.27, travel = 1.72

function studio(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 2
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  const sky = ctx.createLinearGradient(0, 0, 0, 512)
  sky.addColorStop(0, '#201841')
  sky.addColorStop(.29, '#a94470')
  sky.addColorStop(.48, '#ff9360')
  sky.addColorStop(.62, '#ffc575')
  sky.addColorStop(.86, '#5d315c')
  sky.addColorStop(1, '#211d3a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 2, 512)
  scene.background = new CanvasTexture(canvas)
  scene.background.colorSpace = SRGBColorSpace

  const sun = new DirectionalLight(0xfff3e0, 2.6)
  sun.position.set(-3, 6, 4)
  sun.castShadow = true
  sun.shadow.normalBias = .013
  sun.shadow.radius = 2
  const rim = new DirectionalLight(0xffb351, 3.1)
  rim.position.set(1, 3, -5)
  const fill = new DirectionalLight(0x92cfff, 1.55)
  fill.position.set(4, 1, 2)
  scene.add(sun, rim, fill, new HemisphereLight(0xfffaff, 0xa094df, 1.9))
}

function stage(scene) {
  const deck = model(), blocks = model()
  deck.add(drum, graphite, [0,-.26,0], [3.98,.30,3.98])
  deck.add(drum, yellow, [0,-.19,0], [4.01,.06,4.01])
  deck.add(drum, 0xb9bad6, [0,-.06,0], [4,.12,4])
  for (let i = 0; i < 80; i++) {
    const angle = i*tau/80
    deck.box(slate, [3.86*Math.sin(angle),.002,3.86*Math.cos(angle)], [.035,.008,i%5 ? .083 : .2], angle)
  }
  const rings = markers.map((color, i) => {
    const z = i ? -3.25 : 3.25
    deck.add(drum, slate, [0,.02,z], [.54,.04,.54])
    blocks.add(rounded, color, [0,.42,z], [.76,.76,.76])
    const ring = new Mesh(new RingGeometry(.55,.61,48), new MeshBasicMaterial({ color }))
    ring.rotation.x = -Math.PI/2
    ring.position.set(0,.014,z)
    scene.add(ring)
    return ring
  })
  deck.mesh(scene).receiveShadow = true
  blocks.mesh(scene).castShadow = true
  return rings
}

// The front and rear Mecanum rollers slope in opposite directions on each side.
function wheel(parent, side, end) {
  const tire = model()
  tire.beam(yellow, [-.2,0,0], [.2,0,0], .44)
  tire.beam(graphite, [side*.2,0,0], [side*.23,0,0], .25)
  tire.beam(steel, [side*.23,0,0], [side*.245,0,0], .074)
  for (let i = 0; i < 8; i++) {
    const angle = tau*i/8
    const y = Math.cos(angle), z = Math.sin(angle)
    const tilt = side*end
    const rotation = new Quaternion().setFromUnitVectors(new Vector3(1,0,0), new Vector3(1,-tilt*z,tilt*y).normalize())
    tire.add(round,rubber,[0,.455*y,.455*z],[.363,.145,.145],rotation)
    tire.beam(slate,[side*.235,.08*y,.08*z],[side*.235,.215*y,.215*z],.022)
    tire.beam(yellow,[side*.19,.35*y,.35*z],[side*.19,.475*y,.475*z],.068)
  }
  const mesh = tire.mesh(parent)
  mesh.castShadow = true
  mesh.position.set(side*axle, radius, end*.95)
  return { mesh, side }
}

function rover(parent) {
  const body = model()
  body.add(rounded, graphite, [0,.63,0], [1.96,.68,3.04])
  body.box(rubber, [0,.96,0], [1.97,.092,3.12])
  body.add(rounded, slate, [0,.57,1.535], [1.83,.45,.13])
  body.box(yellow, [0,.69,1.61], [1.36,.036,.015])
  // Stacked boards and connectors sit behind the camera assembly.
  body.box(0x009773,[0,1.25,-.69],[1.49,.09,1.32])
  body.add(rounded,graphite,[0,1.84,-.72],[1.71,.15,1.5])
  body.add(rounded,rubber,[0,2.065,-.72],[1.26,.34,1.01])
  for (let i = -3; i <= 3; i++) body.box(slate,[i*.135,2.24,-.72],[.055,.024,.62])
  for (const side of [-1,1]) {
    for (const z of [-1.29,-.13]) {
      body.beam(yellow,[side*.69,1,z],[side*.69,1.85,z],.053)
      body.beam(steel,[side*.69,1.91,z],[side*.69,1.945,z],.052)
    }
    body.box(steel,[side*.48,1.46,-1.24],[.38,.29,.42])
    body.box(rubber,[side*.48,1.46,-1.46],[.32,.18,.02])
    body.box(slate,[side*.68,1.4,-.61],[.24,.21,.32])
    body.beam(steel,[side*.74,.53,1.59],[side*.74,.53,1.615],.048)
  }
  body.add(rounded,graphite,[0,1.325,.86],[1.39,.7,1.35])
  body.box(rubber,[0,1.337,1.54],[1.31,.58,.055])
  for (const x of [-.33,.33]) {
    body.beam(slate,[x,1.34,1.56],[x,1.34,1.68],.206)
    body.beam(0x54ffff,[x,1.34,1.68],[x,1.34,1.7],.177)
    body.beam(rubber,[x,1.34,1.7],[x,1.34,1.71],.125)
  }
  body.beam(rubber,[0,1.67,.91],[0,1.84,.91],.28)
  const chassis = body.mesh(parent)
  chassis.castShadow = chassis.receiveShadow = true

  const head = model()
  head.add(rounded,slate,[0,-.36,0],[1.19,.13,.65])
  for (const side of [-1,1]) {
    head.box(graphite,[side*.54,-.03,0],[.108,.81,.55])
    head.beam(steel,[side*.58,0,0],[side*.62,0,0],.085)
  }
  head.add(rounded,rubber,[0,0,0],[.95,.72,.52])
  for (const x of [-.385,.385]) for (const y of [-.28,.28]) {
    head.beam(steel,[x,y,.25],[x,y,.28],.035)
  }
  head.beam(graphite,[0,0,.26],[0,0,.48],.3)
  head.beam(0x3ed7ff,[0,0,.48],[0,0,.51],.245)
  head.beam(0x111232,[0,0,.51],[0,0,.53],.212)
  head.add(round,0x4376d9,[0,0,.524],[.14,.14,.042])
  head.add(round,0xffffff,[-.06,.057,.57],[.045,.045,.018])
  const camera = head.mesh(parent)
  camera.position.set(0,2.235,.91)
  camera.castShadow = true
  return camera
}

// Each leg starts with a half-turn and ends at rest. The timing is illustrative.
function patrol(time) {
  const elapsed = time + 2.32
  const leg = Math.floor(elapsed / 7.5)
  const t = elapsed - leg*7.5
  const phase = t < 2.15 ? 0 : t < 3.4 ? 1 : t < 6 ? 2 : 3
  return { leg, t, phase }
}

export function world(scene) {
  studio(scene)
  const rings = stage(scene)
  const robot = new Group()
  scene.add(robot)
  const camera = rover(robot)
  const wheels = [-1,1].flatMap(side => [-1,1].map(end => wheel(robot,side,end)))
  return {
    height: 10.25, wideHeight: 8.65, width: 8.55, center: .54, yaw: .81, pitch: .39, maxPitch: .9,
    update(time) {
      const { leg, t, phase } = patrol(time)
      const turn = MathUtils.smoothstep(t,0,2.15)
      const drive = MathUtils.smoothstep(t,3.4,6)
      const yaw = (leg - 1 + turn)*Math.PI
      robot.rotation.y = yaw
      robot.position.z = (leg%2 ? -1 : 1)*(drive-.5)*travel
      // Integrate forward travel and each wheel's arc about the turning center.
      for (const { mesh, side } of wheels) mesh.rotation.x = ((leg+drive)*travel - side*axle*yaw) / radius
      camera.rotation.y = .58*Math.sin(turn*Math.PI)
      camera.rotation.x = .16 + .42*(1 - turn + drive)
      rings.forEach((ring, i) => {
        ring.visible = leg%2 === i && phase > 0
        ring.scale.setScalar(1.055 + .055*Math.sin(t*6))
      })
    },
  }
}

export function create() {
  const lines = ['green','red'].flatMap(color => [
    'Looking for ' + color, 'Checking for ' + color, 'Driving toward ' + color, 'Stopped at ' + color,
  ])
  return captions(lines, time => {
    const { leg, phase } = patrol(time)
    return leg%2*4 + phase
  })
}
