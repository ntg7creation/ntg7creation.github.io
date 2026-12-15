import {
  BackSide, Color, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight, Mesh,
  ShaderMaterial, SphereGeometry,
} from 'three'
import { athens, beijing } from './landmarks.js'
import { captions } from './project.js'
import { model, randomSequence, rock, round, tau } from './world.js'

const sand = 0xffc487, clay = 0xc57248, gold = 0xffba3d, ivory = 0xffebb6
const lapis = 0x133585, ink = 0x171d49, blue = 0x1262b7, jade = 0x05c4bd
const cylinder = new CylinderGeometry(1, 1, 1, 32)

const palette = [
  // Horizon, lower sky, zenith, haze, paving, sunlight and rim light.
  [0xffa668,0xf35a6f,0x3b2e8c,0xff917b,0xe69b6d,0xffd18a,0xff9861],
  [0xffdb98,0xf2986a,0x487c9f,0xffdbad,0xc1aaa0,0xffe2af,0xffae76],
  [0x97ecff,0x39b4fc,0x124db8,0xa1ddfa,0xd59465,0xffedc9,0xc5e4ff],
].map(row => row.map(color => new Color(color)))

function daylight(scene) {
  const sun = new DirectionalLight(0xffd18a, 3.15)
  sun.position.set(-8, 7, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, far: 28 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .018
  // Refresh the shadow map only when changing destination.
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  const rim = new DirectionalLight(0xff9861, 2.2)
  rim.position.set(2, 5, -6)
  scene.add(sun, rim, new HemisphereLight(0xd8e7ff, 0x98659c, 1.95))
  scene.fog = new Fog(0xff917b)

  const uniforms = { low: { value: new Color() }, middle: { value: new Color() }, high: { value: new Color() } }
  const sky = new Mesh(new SphereGeometry(92, 32, 16), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 low, middle, high;
      void main() {
        vec3 d = normalize(ray);
        vec3 sky = mix(low,middle,smoothstep(-.03,.097,d.y));
        sky = mix(sky,high,smoothstep(.04,.243,d.y));
        float r = distance(d,normalize(vec3(-.46,.026,-.888)));
        sky += vec3(1.,.48,.085) * .75 * exp(-10.*r);
        sky = mix(sky,vec3(1.,.95,.61),1. - smoothstep(.055,.057,r));
        gl_FragColor = vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  }))
  sky.renderOrder = -10
  scene.add(sky)
  const ground = paving(scene)
  const colors = [uniforms.low.value,uniforms.middle.value,uniforms.high.value,scene.fog.color,ground.material.color,sun.color,rim.color]
  let last
  return (camera,position) => {
    sky.position.copy(camera.position)
    if (position === last) return
    last = position
    const a = Math.floor(position)
    const b = (a+1)%palette.length
    colors.forEach((c,i) => c.lerpColors(palette[a][i],palette[b][i],position-a))
    sun.shadow.needsUpdate = true
  }
}

// A rib is two facets meeting at a raised seam. Vary the radius at each height
// so the tiled surface bulges out above the drum and pinches in under the finial.
function dome(stone, x, y, z, size) {
  const profile = [[.83,0],[.96,.19],[1,.43],[.96,.65],[.86,.85],[.67,1.04],[.41,1.19],[.14,1.31],[0,1.43]]
  const count = size > 1 ? 64 : 24
  function point(i, [r,h]) {
    const radius = r * size * (i % 2 ? .954 : 1)
    return [x + radius*Math.sin(tau*i/count), y + size*h, z + radius*Math.cos(tau*i/count)]
  }
  for (let i = 0; i < count; i++) {
    const color = i%2 ? 0x05b4bb : 0x0097b6
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j-1], b = profile[j]
      stone.quad(j === 1 ? blue : color,point(i,a),point(i+1,a),point(i+1,b),point(i,b))
    }
  }
  stone.beam(gold,[x,y+size*1.3,z],[x,y+size*1.73,z],.044*size,0)
  stone.add(round,gold,[x,y+size*1.46,z],[.065*size,.08*size,.065*size])
}

function minaret(stone, x, z, top) {
  const band = (color,h,r,depth) => stone.add(cylinder,color,[x,top+h,z],[r,depth,r])
  const shaft = new CylinderGeometry(.32,.5,top+1.75,24)
  stone.add(shaft,sand,[x,(top-3.05)/2,z],[1,1,1])
  for (let i = 0; i < 4; i++) {
    const y = -.98 - i*.83
    const radius = .34 + .18*(-y-.65)/(top+1.75)
    band(lapis,y,radius,.23)
    band(jade,y,radius+.008,.087)
    band(gold,y+.145,radius+.01,.036)
  }
  stone.beam(clay,[x,top-.76,z],[x,top-.55,z],.32,.51)
  band(lapis,-.52,.52,.11)
  band(ink,-.24,.345,.49)
  for (let i = 0; i < 10; i++) {
    const a = tau*i/10
    stone.box(ivory,[x+.36*Math.sin(a),top-.24,z+.36*Math.cos(a)],[.095,.46,.1],a)
  }
  band(gold,0,.455,.08)
  dome(stone,x,top,z,.44)
}

// Build a recessed pointed arch in strips, with a narrow band of mosaic tiles.
function portal() {
  const wall = model()
  wall.box(lapis,[0,-.79,1.68],[2.75,2.97,.34])
  wall.box(sand,[0,.76,1.69],[2.86,.13,.45])
  wall.box(jade,[0,.6,1.87],[2.69,.078,.04])
  const curve = [[1,0],[1,1.24],[.98,1.53],[.88,1.76],[.72,1.98],[.5,2.16],[0,2.51]]
  const layers = [[1.02,1.86,ivory],[.96,1.97,jade],[.84,1.97,blue],[.80,1.98,ink],[.67,1.87,0x3d2145],[.43,1.88,gold],[.39,1.89,clay]]
  for (const s of [-1,1]) {
    wall.box(gold,[s*1.31,-.8,1.87],[.055,3,.06])
    for (let i = 0; i < 10; i++) {
      const x = s*1.15, y = -2.09+i*.276
      wall.quad(i%2 ? jade : ivory,[x-.1,y,1.88],[x,y+.138,1.88],[x+.1,y,1.88],[x,y-.138,1.88])
    }
    // Eight-point rosettes in the spandrels above the arch.
    for (let i = 0; i < 8; i++) {
      const x = s*.765, y = .17, a = i*tau/8
      const petal = (angle,r) => [x+r*Math.sin(angle),y+r*Math.cos(angle),1.87]
      wall.quad(i%2 ? gold : jade,[x,y,1.87],petal(a-.393,.16),petal(a,.275),petal(a+.393,.16))
    }
    layers.forEach(([scale,z,color], i) => {
      const point = (j,w,d) => [s*w*curve[j][0],-2.25+curve[j][1]*w,d]
      const [w,d] = layers[i+1] ?? [0,z]
      for (let j = 1; j < curve.length; j++) {
        const a = point(j-1,scale,z), b = point(j,scale,z)
        if (w) wall.quad(color,a,b,point(j,w,d),point(j-1,w,d))
        else wall.triangle(color,a,b,[0,-2.25,d])
      }
    })
    wall.box(ink,[s*.025,-1.79,1.91],[.046,.9,.03])
    wall.box(gold,[s*.13,-1.86,1.91],[.07,.07,.04])
  }
  return wall
}

function courtyard(scene) {
  const stone = model()
  stone.box(sand,[0,-1,0],[3.32,2.55,3.32])
  stone.box(blue,[0,.25,0],[3.44,.14,3.44])
  stone.box(ivory,[0,.35,0],[3.53,.08,3.53])
  const gate = portal().mesh(scene)
  gate.castShadow = gate.receiveShadow = true
  for (let i = 1; i < 4; i++) {
    const copy = gate.clone()
    copy.rotation.y = i*tau/4
    scene.add(copy)
  }
  stone.add(cylinder,lapis,[0,.7,0],[1.25,.74,1.25])
  stone.add(cylinder,gold,[0,.95,0],[1.28,.05,1.28])
  for (let i = 0; i < 32; i++) {
    const a = i*tau/32
    stone.box(i%2 ? jade : ivory,[1.25*Math.sin(a),.66,1.25*Math.cos(a)],[.105,.42,.04],a)
  }
  dome(stone,0,1,0,1.42)
  minaret(stone,-3.12,-.98,1.09)
  minaret(stone,3.05,.63,1.47)
  for (const s of [-1,1]) {
    stone.box(clay,[s*2.44,-1.29,0],[1.57,1.94,1.69])
    stone.box(ivory,[s*2.44,-.3,0],[1.62,.12,1.8])
    stone.box(lapis,[s*2.44,-.38,0],[1.64,.085,1.81])
    for (const z of [-.85,.85]) for (let i = 0; i < 3; i++) {
      const x = s*(1.89+i*.49)
      stone.box(sand,[x,-1.32,z],[.45,1.64,.02])
      stone.box(blue,[x,-1.44,z],[.35,1.26,.05])
      stone.box(ink,[x,-1.5,z],[.26,1.1,.065])
      stone.add(rock,ink,[x,-.95,z],[.17,.27,.05])
    }
  }
  // Sandstone steps, a reflecting pool and pairs of cypress trees.
  for (let i = 0; i < 3; i++) stone.box(i === 1 ? clay : sand,[0,-2.31-i*.12,0],[7.68+i*.35,.13,4.35+i*.38])
  stone.box(blue,[0,-2.65,5.83],[2.58,.18,6])
  stone.box(0x118f9c,[0,-2.55,5.83],[2.35,.05,5.84])
  const random = randomSequence(18)
  for (let i = 0; i < 75; i++) {
    stone.box(i%4 ? jade : ivory,[random()*2-.98,-2.52,3+random()*5.55],[.035+random()*.26,.004,.023])
  }
  for (const s of [-1,1]) {
    stone.box(ivory,[s*1.28,-2.51,5.83],[.16,.12,6])
    for (let i = 0; i < 5; i++) {
      const x = s*(i%2 ? 3.96 : 4.47), z = -3+i*1.55
      const height = 1.25+random()
      stone.beam(clay,[x,-2.77,z],[x,-2,z],.088)
      stone.add(round,i%2 ? 0x145364 : 0x086262,[x,-2.32+height*.45,z],[.37,height*.66,.39])
      stone.beam(0x124658,[x,-2.06+height*.46,z],[x,-2.3+height*1.36,z],.344,0)
    }
  }
  const monument = stone.mesh(scene)
  monument.castShadow = monument.receiveShadow = true
}

function paving(scene) {
  const square = model()
  square.box(0xffffff,[0,-2.85,0],[84,.3,84])
  for (let i = 0; i < 12; i++) {
    square.box(0xdedede,[i-5.5,-2.695,0],[.026,.01,16])
    square.box(0xdedede,[0,-2.695,i-5.5],[16,.01,.026])
  }
  const ground = square.mesh(scene)
  ground.receiveShadow = true
  return ground
}

function oldTown(scene) {
  const town = model()
  const random = randomSequence(88)
  for (let i = 0; i < 90; i++) {
    const angle = i*tau/90
    const distance = 14+random()*9
    const x = distance*Math.sin(angle), z = distance*Math.cos(angle)
    const h = 1.64+random()*1.6
    town.box(i%3 ? clay : sand,[x,h/2-2.7,z],[2.5,h,2.3],angle)
    town.box(sand,[x,h-2.7,z],[2.58,.13,2.4],angle)
    for (let j = -1; j <= 1; j++) {
      town.box(ink,[x-1.16*Math.sin(angle)+j*.7*Math.cos(angle),h-3.4,z-1.16*Math.cos(angle)-j*.7*Math.sin(angle)],[.3,.59,.04],angle)
    }
    if (i%7 === 0) dome(town,x,h-2.67,z,.62+random()*.38)
    if (i%3 === 0) {
      const y = .4+random()*2.5
      town.add(rock,0x6c5377,[28*Math.sin(angle),-3,28*Math.cos(angle)],[6,y+4,5])
    }
  }
  return town.mesh(scene)
}

function hills(scene, coastal) {
  const mountain = model()
  const random = randomSequence(65)
  for (let i = 0; i < 48; i++) {
    const a = tau*i/48
    const x = Math.sin(a), z = Math.cos(a)
    const h = (coastal ? 3 : 6)+random()*3.8
    mountain.add(rock,coastal ? 0x437aa4 : 0x135766,[x*26,-3,z*26],[6,h,6])
    if (coastal) {
      // Rows of white houses below the Acropolis.
      for (let j = 0; j < 5; j++) {
        const r = 14+random()*6, y = random()*.9-.96
        const px = x*r+j*.44*z, pz = z*r-j*.44*x
        mountain.box(0xffefd7,[px,y-1.4,pz],[1.4,2.8,1.4],a)
        mountain.box(j%2 ? 0xce6943 : 0xe1c3ab,[px,y,pz],[1.48,.13,1.48],a)
      }
    } else {
      for (let j = 0; j < 5; j++) {
        const r = 14+random()*5
        mountain.add(round,j%2 ? 0x13594f : 0x327550,[x*r+j*.43*z,-1.5,z*r-j*.43*x],[1.18,1+random()*1.74,1.16])
      }
    }
  }
  return mountain.mesh(scene)
}

function flock(scene) {
  const group = new Group()
  const wing = model()
  wing.quad(ink,[0,0,.04],[.21,.16,.04],[.2,.087,-.08],[0,-.057,-.08])
  wing.triangle(ink,[.21,.16,.04],[.2,.087,-.08],[.5,.105,-.135])
  const shape = wing.mesh(group)
  const body = model()
  body.add(rock,ink,[0,-.025,0],[.055,.071,.205])
  const swallow = body.mesh(group)
  const birds = Array.from({length: 6}, (_,i) => {
    const bird = swallow.clone()
    const left = shape.clone(), right = shape.clone()
    left.scale.x = -1
    bird.add(left,right)
    bird.position.set(-6.7-i*.43,0,.68*i*(i%2 ? 1 : -1))
    bird.rotation.y = Math.atan2(-bird.position.z,bird.position.x)
    group.add(bird)
    return bird
  })
  group.remove(shape,swallow)
  scene.add(group)
  return time => {
    group.rotation.y = -time*.26 - 1.13
    // Gain altitude on the near side of the circle, clear of the card title.
    group.position.y = 3.8 * Math.max(0,Math.sin(group.rotation.y))
    birds.forEach((bird,i) => {
      const flap = Math.sin(time*5.3+i*1.42)
      bird.children[0].rotation.z = -.24*flap
      bird.children[1].rotation.z = .24*flap
      bird.position.y = 2.83+.25*(i%3)+.29*Math.sin(time*1.4+i)
    })
  }
}

export function world(scene, { tour }) {
  const illuminate = daylight(scene)
  const fly = flock(scene)
  const skylines = [oldTown(scene), hills(scene,false), hills(scene,true)]
  const monuments = [courtyard, beijing, athens].map(build => {
    const group = new Group()
    build(group)
    scene.add(group)
    return group
  })
  const count = monuments.length
  return {
    height: 10.65, wideHeight: 8.64, width: 8.85, center: .68, yaw: .29, pitch: .11, maxPitch: .8,
    captions: captions(tour.stops.map(stop => stop.city + ', ' + stop.country), () => tour.index),
    update(time,camera) {
      const position = (tour.sample(time)%count+count)%count
      const distance = camera.position.length()
      const scale = Math.max(1,distance/11.5)
      const yaw = Math.atan2(camera.position.x,camera.position.z)
      scene.fog.near = distance+2
      scene.fog.far = distance+30*scale
      illuminate(camera,position)
      fly(time)

      // Swing the landmarks along an arc in front of the viewer, even when
      // orbiting from behind. Distant scenery moves more slowly for parallax.
      monuments.forEach((group,i) => {
        const offset = (i-position+count*1.5)%count-count*.5
        const away = Math.abs(offset)
        const skyline = skylines[i]
        group.visible = skyline.visible = away < 1
        if (!group.visible) return
        const angle = offset*tau/count
        const x = 5.18*Math.sin(angle), z = 5.18*(Math.cos(angle)-1)
        const sink = 7.6*Math.max(0,(away-.57)/.43)**2
        group.position.set(x*Math.cos(yaw)+z*Math.sin(yaw),-sink,z*Math.cos(yaw)-x*Math.sin(yaw))
        group.rotation.y = angle*.82
        skyline.scale.set(scale,1,scale)
        skyline.position.y = -10*away**2
        skyline.rotation.y = offset*.5
      })
    },
  }
}
