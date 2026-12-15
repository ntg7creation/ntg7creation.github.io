import {
  CanvasTexture, DirectionalLight, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial,
  PlaneGeometry, SRGBColorSpace,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { crossing } from '../crossing.js'
import { captions } from './project.js'
import { model, randomSequence } from './world.js'

const blue = 0x2386ff, red = 0xff4152
const navy = 0x152747, steel = 0x58759b, white = 0xe4f6ff
const shell = new RoundedBoxGeometry(1, 1, 1, 2, .15)
const ease = MathUtils.smoothstep
const mix = MathUtils.lerp

function lighting(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  const glow = ctx.createRadialGradient(134, 120, 0, 134, 120, 186)
  glow.addColorStop(0, '#307787')
  glow.addColorStop(.62, '#173558')
  glow.addColorStop(1, '#0b1636')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 256, 256)
  scene.background = new CanvasTexture(canvas)
  scene.background.colorSpace = SRGBColorSpace
  const key = new DirectionalLight(0xffedd4, 2.8)
  key.position.set(-4, 8, 5)
  key.castShadow = true
  key.shadow.normalBias = .018
  key.shadow.radius = 2
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5 })
  key.shadow.camera.updateProjectionMatrix()
  const rim = new DirectionalLight(0x72dfff, 2.5)
  rim.position.set(3, 4, -6)
  scene.add(key, rim, new HemisphereLight(0xe8f4ff, 0x8ca1db, 1.75))
}

function box(parts, x, y, z, w, h, d, color) {
  parts.box(color, [x, y + h/2, z], [w, h, d])
  parts.box(0xffedbc, [x, y + h/2, z], [w*.18, h + .008, d + .012])
  parts.box(0xfffaf1, [x + w*.27, y + h*.58, z + d/2], [w*.22, h*.25, .016])
}

function warehouse(scene) {
  const floor = model(), racks = model()
  floor.add(shell, navy, [0,-.33,0], [7.52,.54,7.52])
  floor.add(shell, 0x50d6ef, [0,-.13,0], [7.55,.058,7.55])
  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      const aisle = !x || !z
      const station = aisle && Math.abs(x + z) === 3
      const tile = station ? (x + z < 0 ? 0x55dda3 : 0xffab49) : aisle ? 0xc5d6ed : 0x8398b6
      floor.box(tile, [x,-.054,z], [.971,.108,.971])
      if (!aisle || station || (!x && !z)) continue
      for (const side of [-.41, .41]) {
        floor.box(x ? blue : red, x ? [x,.008,side] : [side,.008,z], x ? [.91,.012,.064] : [.064,.012,.91])
      }
    }
  }

  const random = randomSequence(9)
  for (const x of [-2.35, 2.35]) {
    for (const z of [-2.52, 2.52]) {
      // Lower shelves on the near side keep the crossing visible from the initial view.
      const levels = z > 0 ? 1 : 3
      for (const dx of [-1.04, 1.04]) for (const dz of [-.49, .49]) {
        racks.box(navy,[x+dx,.44*levels,z+dz],[.09,.88*levels,.09])
        racks.box(0xffb32e,[x+dx,.13,z+dz],[.14,.26,.14])
      }
      for (let level = 0; level < levels; level++) {
        const h = .13 + level*.86
        racks.box(0xee7327,[x,h-.06,z],[2.14,.12,1.03])
        for (let j = -1; j <= 1; j++) {
          const color = [0xffad4d,0xc07648,0xf3c580,0x26a7ac][Math.floor(random()*4)]
          box(racks, x+j*.65,h,z,.58,.43+random()*.28,.79,color)
        }
      }
      racks.box(steel,[x,.065,Math.sign(z)*1.23],[2.18,.13,.1])
      for (let i = -2; i <= 2; i++) {
        racks.box(0xffbd39,[x+i*.41,.068,Math.sign(z)*1.23],[.2,.14,.11])
      }
    }
  }
  floor.mesh(scene).receiveShadow = true
  const shelves = racks.mesh(scene)
  shelves.castShadow = shelves.receiveShadow = true
  const crossingTile = new Mesh(new PlaneGeometry(.94,.94),new MeshBasicMaterial())
  crossingTile.rotation.x = -Math.PI/2
  crossingTile.position.y = .014
  scene.add(crossingTile)
  return crossingTile.material.color
}

function robot(scene, color, horizontal) {
  const body = model(), parcel = model()
  body.add(shell, navy,[0,.21,0],[.7,.27,.65])
  body.add(shell, color,[0,.46,0],[.69,.42,.55])
  body.add(shell, white,[0,.89,0],[.78,.49,.59])
  body.add(shell, navy,[0,.88,.258],[.67,.34,.144])
  body.add(shell, color,[0,1.146,0],[.52,.082,.42])
  for (const sign of [-1,1]) {
    body.add(shell,0x5df5ff,[sign*.153,.894,.335],[.073,.14,.024])
    body.add(shell,white,[sign*.33,.53,.24],[.14,.19,.45])
    body.beam(navy,[sign*.27,.16,0],[sign*.39,.16,0],.16)
    body.beam(steel,[sign*.39,.16,0],[sign*.402,.16,0],.08)
  }
  box(parcel,0,0,0,.5,.37,.43,0xec933d)
  const agent = body.mesh(scene), cargo = parcel.mesh(scene)
  agent.castShadow = cargo.castShadow = true
  const onLane = (object, distance, height) => {
    if (horizontal) object.position.set(distance,height,0)
    else object.position.set(0,height,distance)
  }
  return (time, distance) => {
    onLane(agent, distance, 0)
    const backwards = ease(time,9.2,10.1) - ease(time,14.3,15.2)
    agent.rotation.y = (horizontal ? Math.PI/2 : 0) + Math.PI * backwards
    // Place the box on the service tile, then reload at the next pickup.
    const unload = ease(time, 8, 8.95)
    const load = ease(time, 15.2, 16)
    const transfer = unload - load
    const station = time < 12 ? 3 : -3
    onLane(cargo, mix(distance+.41,station,transfer), mix(.4,.02,transfer) + .26*Math.sin(transfer*Math.PI))
    cargo.scale.setScalar(1 - ease(time,10,11) + ease(time,13,14))
  }
}

function phase(time) {
  return (time + .55) % 16
}

function distanceAt(t, lane) {
  if (t > 8) {
    const start = lane === 'blue' ? 10.1 : 11.15
    return mix(2, -2, MathUtils.clamp((t-start)/3, 0, 1))
  }
  const i = crossing.findLastIndex(step => step.time <= t)
  const current = crossing[i], next = crossing[i+1]
  if (!next || next[lane] === current[lane]) return current[lane]
  const start = next.time - (next[lane] - current[lane]) * .86
  return mix(current[lane], next[lane], MathUtils.clamp((t-start)/(next.time-start), 0, 1))
}

export function world(scene) {
  lighting(scene)
  const tile = warehouse(scene)
  const moveBlue = robot(scene,blue,true), moveRed = robot(scene,red,false)
  return {
    height: 14.1, wideHeight: 10.85, width: 10.9, center: .62, yaw: .61, pitch: .78, maxPitch: 1.27,
    update(time) {
      const t = phase(time)
      moveBlue(t, distanceAt(t,'blue'))
      moveRed(t, distanceAt(t,'red'))
      tile.set(t < 1.3 || t > 7 ? white : t < 3.14 ? 0xffb12b : t < 5 ? blue : red)
    },
  }
}

export function create() {
  return captions([...crossing.map(s => s.label), 'Back for the next parcel'], time => {
    const t = phase(time)
    return t >= 9.2 ? crossing.length : crossing.findLastIndex(step => step.time <= t)
  })
}
