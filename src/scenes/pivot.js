import {
  CanvasTexture, DirectionalLight, Group, HemisphereLight, LatheGeometry, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry,
  SRGBColorSpace, Vector2, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import clip from '../side-kick.json'

// The source faces +Z. Keep the exported floor space and rotate the whole
// performance for a three-quarter view of the leg travelling across the card.
const up = new Vector3(0, 1, 0)
const sphere = new SphereGeometry(1, 24, 16)

function part(parent, shape, material, size, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(shape, material)
  mesh.scale.set(...size)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function shell(profile) {
  return new LatheGeometry(profile.map(([y, r]) => new Vector2(r, y)), 24)
}

// A lightweight articulated mannequin. Each shell follows two sampled joints.
// The torso also uses the shoulder line to preserve the twist of the spine.
function mannequin(parent, pose, rotations) {
  const enamel = new MeshStandardMaterial({ color: 0xe8f3ff, roughness: .32, metalness: .12 })
  const joint = new MeshStandardMaterial({ color: 0x202943, roughness: .4, metalness: .26 })
  const orange = new MeshStandardMaterial({ color: 0xff692a, emissive: 0x7c1b03, roughness: .34 })
  const light = new MeshBasicMaterial({ color: 0x95ffff })
  const sole = new RoundedBoxGeometry(1,1,1,3,.22)
  const basis = new Matrix4()
  const pieces = []
  const axis = new Vector3(), across = new Vector3(), front = new Vector3()
  function bone(start, end, left, right) {
    const group = new Group()
    parent.add(group)
    pieces.push(() => {
      group.position.copy(pose[start])
      axis.subVectors(pose[end], pose[start])
      group.scale.y = axis.length()
      axis.normalize()
      if (left) {
        across.subVectors(pose[left], pose[right])
        front.crossVectors(across, axis).normalize()
        across.crossVectors(axis, front)
        group.quaternion.setFromRotationMatrix(basis.makeBasis(across, axis, front))
      } else group.quaternion.setFromUnitVectors(up, axis)
    })
    return group
  }

  const hip = bone('Hips','Spine2','LeftUpLeg','RightUpLeg')
  part(hip, sphere, joint, [.16,.44,.107], 0,.09)
  part(hip, sphere, enamel, [.165,.2,.119], 0,.25)
  part(hip, sphere, joint, [.103,.64,.094], 0,.73)
  const torso = bone('Spine2','Neck','LeftArm','RightArm')
  const chest = shell([[-.09,0],[-.06,.53],[.08,.65],[.49,.9],[.7,1],[.82,.91],[.95,.55],[1,0]])
  part(torso, chest, enamel, [.183,1,.118])
  part(torso, sphere, joint, [.08,.24,.017], 0,.65,.109)
  part(torso, sphere, light, [.048,.031,.008], 0,.65,.126)
  const neck = bone('Neck','Head','LeftEye','RightEye')
  part(neck, sphere, joint, [.064,.96,.06], 0,.18)
  // The eyes and head define the forward direction even when the chin drops.
  const head = bone('Head','Gaze','LeftEye','RightEye')
  part(head, sphere, enamel, [.101,1.17,.126], 0,-.04,.015)
  part(head, sphere, joint, [.101,.77,.075], 0,.559,.002)
  part(head, sphere, light, [.076,.4,.013], 0,.99,-.005)

  const limb = shell([[0,0],[.055,.66],[.16,.93],[.32,1],[.63,.92],[.88,.74],[.95,.59],[1,0]])
  const trim = shell([[.63,.913],[.695,.888]])
  for (const side of ['Left','Right']) {
    const active = side === 'Right'
    for (const [from, to, radius, color] of [
      ['Arm','ForeArm',.063,enamel], ['ForeArm','Hand',.058,enamel],
      ['UpLeg','Leg',.091,enamel], ['Leg','Foot',.073,active ? orange : enamel],
    ]) {
      const link = bone(side+from,side+to)
      part(link, sphere, joint, [radius*.84,.19,radius*.84])
      part(link, limb, color, [radius,1,radius])
      part(link, trim, from === 'ForeArm' ? orange : joint, [radius*1.025,1,radius*1.025])
    }
    const glove = bone(side+'Hand',side+'HandMiddle1')
    part(glove, sphere, joint, [.052,.48,.052])
    part(glove, sphere, orange, [.069,.76,.063], 0,.75)
    // Respect the toe hinge. When the heel lifts the sole stays on the floor.
    const heel = new Group(), toe = new Group()
    parent.add(heel, toe)
    const shoe = active ? orange : enamel
    part(heel, sphere, joint, [.059,.056,.062])
    part(heel, sole, joint, [.115,.039,.184], 0,-.056,.028)
    part(heel, sole, shoe, [.12,.069,.17], 0,-.022,.024)
    part(heel, sole, light, [.122,.008,.052], 0,-.026,-.009)
    part(toe, sole, joint, [.126,.036,.128], 0,-.013,.019)
    part(toe, sole, shoe, [.124,.048,.125], 0,.019,.015)
    pieces.push(() => {
      heel.position.copy(pose[side+'Foot'])
      heel.quaternion.copy(rotations[side+'Foot'])
      toe.position.copy(pose[side+'ToeBase'])
      toe.quaternion.copy(rotations[side+'ToeBase'])
    })
  }
  return () => {
    pose.Gaze.lerpVectors(pose.LeftEye, pose.RightEye, .5)
    for (const update of pieces) update()
  }
}

function texture(size, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.translate(size/2, size/2)
  ctx.scale(size/2, size/2)
  paint(ctx)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

function stage(scene, root) {
  scene.background = texture(256, ctx => {
    const sky = ctx.createLinearGradient(0,-1,0,1)
    sky.addColorStop(0,'#0b1132')
    sky.addColorStop(.4,'#28268a')
    sky.addColorStop(.66,'#3474eb')
    sky.addColorStop(1,'#121942')
    ctx.fillStyle = sky
    ctx.fillRect(-1,-1,2,2)
    const light = ctx.createRadialGradient(.1,.12,0,.1,.12,1.1)
    light.addColorStop(0,'#58e8ff88')
    light.addColorStop(1,'#5577ff00')
    ctx.fillStyle = light
    ctx.fillRect(-1,-1,2,2)
  })
  const key = new DirectionalLight(0xfff2dc, 2.5)
  key.position.set(3, 5, 4)
  const rim = new DirectionalLight(0x51eaff, 4)
  rim.position.set(-2, 3, -4)
  scene.add(key, rim, new HemisphereLight(0xf1f5ff,0x8ea3ed,1.75))

  const plane = new PlaneGeometry()
  const map = texture(1536, ctx => {
    const pool = ctx.createRadialGradient(0,0,0,0,0,1)
    pool.addColorStop(0,'#2769bd')
    pool.addColorStop(.2,'#192661')
    pool.addColorStop(.5,'#111a44')
    pool.addColorStop(1,'#1e338000')
    ctx.fillStyle = pool
    ctx.fillRect(-1,-1,2,2)
    for (let i = -14; i <= 14; i++) {
      ctx.fillStyle = '#88c5ff2e'
      ctx.fillRect(i/24,-.6,.0012,1.2)
      ctx.fillRect(-.6,i/24,1.2,.0012)
    }
    for (const r of [.155,.184,.19]) {
      ctx.beginPath()
      ctx.arc(0,0,r,0,Math.PI*2)
      ctx.strokeStyle = r === .184 ? '#9dfcff' : '#6accff85'
      ctx.lineWidth = r === .184 ? .0023 : .001
      ctx.stroke()
    }
    for (let i = 0; i < 120; i++) {
      ctx.rotate(Math.PI/60)
      ctx.fillStyle = '#a7faff'
      ctx.fillRect(-.0008,.178,.0016,i%10 ? -.004 : -.016)
    }
  })
  const floor = part(root, plane, new MeshBasicMaterial({map, transparent:true, depthWrite:false}), [12,12,1])
  floor.rotation.x = -Math.PI/2
  floor.renderOrder = -2
  const shade = texture(64, ctx => {
    const gradient = ctx.createRadialGradient(0,0,0,0,0,1)
    gradient.addColorStop(0,'#040728dd')
    gradient.addColorStop(1,'#04072800')
    ctx.fillStyle = gradient
    ctx.fillRect(-1,-1,2,2)
  })
  return ['Left','Right'].map(side => {
    const shadow = part(root, plane, new MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}), [.48,.26,1])
    shadow.rotation.x = -Math.PI/2
    shadow.renderOrder = -1
    return shadow
  })
}

export function world(scene) {
  const root = new Group()
  root.scale.setScalar(4)
  scene.add(root)
  const shadows = stage(scene, root)
  const actor = new Group()
  actor.rotation.y = Math.PI/2
  actor.position.x = -.415
  root.add(actor)
  const pose = { Gaze: new Vector3() }
  const channels = Object.entries(clip.tracks).map(([name, track]) => {
    pose[name] = new Vector3()
    return [pose[name], track]
  })
  const next = new Vector3()
  const rotations = Object.fromEntries(Object.keys(clip.rotations).map(name => [name, new Quaternion()]))
  const rotationTracks = Object.entries(clip.rotations)
  const target = new Quaternion()
  const align = mannequin(actor, pose, rotations)
  const bead = new SphereGeometry(1,8,6)
  const trail = Array.from({ length: 22 }, (_,i) => {
    const strength = 1-i/22
    const dot = new Mesh(bead, new MeshBasicMaterial({
      color: i%4 ? 0xff9954 : 0xffebb2, transparent: true, opacity: strength, depthWrite: false,
    }))
    dot.scale.setScalar((i%4 ? .013 : .024)*strength)
    actor.add(dot)
    return dot
  })
  return {
    height: 15.4, cardHeight: 11.55, wideHeight: 10.6, width: 9.25,
    center: 4.25, yaw: .34, pitch: .115,
    update(time) {
      // Frame 147 repeats the starting pose. Sample the 147 intervals once per loop.
      const frame = (clip.highlight + time*clip.fps) % (clip.frameCount-1)
      const i = Math.floor(frame)
      for (const [point, track] of channels) {
        point.fromArray(track, 3*i).lerp(next.fromArray(track, 3*i+3), frame-i).multiplyScalar(.001)
      }
      for (const [name, track] of rotationTracks) {
        target.fromArray(track, 4*i+4).normalize()
        rotations[name].fromArray(track, 4*i).normalize().slerp(target, frame-i)
      }
      align()
      shadows.forEach((shadow, index) => {
        const toe = index ? pose.RightToeBase : pose.LeftToeBase
        const foot = index ? pose.RightFoot : pose.LeftFoot
        shadow.position.set((foot.z+toe.z)*.5+actor.position.x,.005,-(toe.x+foot.x)*.5)
        shadow.rotation.z = Math.atan2(toe.x-foot.x, toe.z-foot.z)
        shadow.material.opacity = Math.max(0,1-toe.y*1.7)
      })
      // Trace the moving ankle, fading the trail as the foot comes to rest.
      const ankle = clip.tracks.RightFoot
      const fade = MathUtils.smoothstep(frame,33,48) * (1-MathUtils.smoothstep(frame,115,135))
      trail.forEach((dot, j) => {
        dot.visible = fade > 0
        if (!dot.visible) return
        const k = (i-j-1)*3
        dot.position.fromArray(ankle,k).lerp(next.fromArray(ankle,k+3),frame-i).multiplyScalar(.001)
        dot.material.opacity = (1-j/trail.length) * fade
      })
    },
  }
}
