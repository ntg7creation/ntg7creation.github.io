import {
  CanvasTexture, DoubleSide, Group, Mesh, MeshLambertMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace,
} from 'three'
import { landscape, model, round, tau } from './world.js'

const brass = 0xffb443
const timber = 0x77321f
const dark = 0x2c1a2b
const trim = 0x193155

function hull(ship) {
  const wood = model()
  // Keel to gunwale. The ends pinch in and rise above the middle of the deck.
  const stations = [[-3.1, .04, .5], [-2.5,.58,.22], [-1.6,.89,.05], [-.5,1,0], [.9,.96,.03], [1.8,.81,.2], [2.5,.69,.38]]
  const bands = [[-.56,.42,timber],[.05,.82,dark],[.18,.92,brass],[.24,.94,timber],
    [.49,1,trim],[.55,1.01,brass],[.83,1,timber],[.95,.97,trim],[1,.99,brass]]
  const rings = bands.map(([y, width]) => {
    const edge = sign => stations.map(([x,z,lift]) => [x * (.87 + .13 * y), y + lift, sign * z * width])
    return [...edge(1), ...edge(-1).reverse()]
  })
  rings.forEach((ring,i) => ring.forEach((v,j) => {
    const k = (j + 1) % ring.length
    if (i) wood.quad(bands[i][2], rings[i-1][j], rings[i-1][k], ring[k], v)
    if (i !== rings.length - 1) return
    wood.triangle(0xc5844b, v, ring[k], [0,1,0])
    const raised = ([x,y,z]) => [x,y + .21,z]
    wood.beam(brass, v, raised(v), .024)
    wood.beam(timber, raised(v), raised(ring[k]), .035)
  }))
  for (const side of [-1,1]) {
    for (let i = -3; i <= 3; i++) {
      const x = i * .47
      const y = .705 + .065 * x * x
      const z = side * (1 - .052 * x * x)
      wood.beam(brass, [x,y,z - side * .08], [x,y,z + side * .045], .104)
      wood.beam(0xffdf78, [x,y,z + side * .045], [x,y,z + side * .055], .071)
    }
    for (let j = 0; j < 4; j++) {
      wood.box(0xffd76a, [1.56 + j * .22,1.43,side * .685], [.15,.25,.04])
    }
  }
  wood.box(dark, [1.94,1.29,0],[1,.76,1.36])
  wood.box(brass, [1.94,1.66,0],[1.08,.1,1.48])
  wood.box(trim, [1.94,1.76,0],[1.03,.13,1.42])
  for (let j = -2; j <= 2; j++) wood.box(0xffcf65,[2.45,1.46,j*.24],[.04,.21,.14])
  wood.beam(timber, [-2.34,1,0], [-4.08,2.03,0], .084,.04)
  wood.beam(dark, [-4.08,2.03,0], [-2.76,.72,0], .013)
  wood.mesh(ship)
}

// The emblem is printed on the curved sail, including its moving folds.
function sailcloth() {
  const cloth = document.createElement('canvas')
  cloth.width = cloth.height = 512
  const ctx = cloth.getContext('2d')
  ctx.fillStyle = '#152752'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 512; i += 64) {
    ctx.fillStyle = '#7596d824'
    ctx.fillRect(i, 0, 3, 512)
  }
  ctx.fillStyle = '#ffcb67'
  ctx.fillRect(0, 8, 512, 8)
  ctx.fillRect(0, 493, 512, 8)
  function oval(x,y,w,h) {
    ctx.beginPath()
    ctx.ellipse(x,y,w,h,0,0,tau)
    ctx.fill()
  }
  ctx.fillStyle = '#fff3cf'
  for (const tilt of [-.43,.43]) {
    ctx.save()
    ctx.translate(256,310)
    ctx.rotate(tilt)
    ctx.fillRect(-132,-12,264,24)
    for (const x of [-134,134]) for (const y of [-11,11]) oval(x,y,14,19)
    ctx.restore()
  }
  oval(256,182,102,87)
  ctx.fillRect(194,225,124,68)
  ctx.fillStyle = '#152752'
  for (const x of [215,297]) oval(x,185,29,29)
  oval(256,224,10,13)
  for (const x of [225,251,277]) ctx.fillRect(x,260,9,34)
  const map = new CanvasTexture(cloth)
  map.colorSpace = SRGBColorSpace
  return map
}

function rig(ship) {
  const spars = model()
  const cloths = []
  function sail(x, top, width, height, color, emblem = false, flag = false) {
    const fabric = new MeshLambertMaterial({
      color, side: DoubleSide, map: emblem ? sailcloth() : null,
    })
    const surface = new PlaneGeometry(1,1,18,10)
    const mesh = new Mesh(surface, fabric)
    mesh.position.set(x,top,0)
    mesh.rotation.y = flag ? 0 : -.86
    ship.add(mesh)
    const { position, uv } = surface.attributes
    cloths.push(time => {
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i), v = 1 - uv.getY(i)
        const ripple = Math.sin(8 * u + 2 * v - 4 * time + x)
        if (flag) {
          position.setXYZ(i, u * width, -v * height + .05 * u * ripple, .15 * u * ripple)
        } else {
          const belly = Math.sin(v * Math.PI * .91)
          position.setXYZ(i, (u - .5) * width * (.9 + .12 * v),
            -height * v + .095 * Math.sin(u * Math.PI) * v,
            .08 + belly * (.3 + .06 * Math.sin(2 * time + x) + .026 * ripple))
        }
      }
      position.needsUpdate = true
      surface.computeVertexNormals()
    })
    if (!flag) {
      const dx = width * .35, dz = width * .405
      spars.beam(timber,[x-dx,top,-dz],[x+dx,top,dz],.045)
    }
  }
  for (const [x,high,width] of [[-1.66,4.85,1.8],[.25,6.12,2.35],[1.9,4.22,1.26]]) {
    const main = x === .25
    spars.beam(timber,[x,1,0],[x,high,0],.089,.04)
    spars.beam(brass,[x,high-.08,0],[x,high+.04,0],.064)
    const bottom = main ? 3.85 : x < 0 ? 3.2 : 3.07
    sail(x,bottom,width, bottom - (x > 1 ? 1.95 : 1.48), main ? 0xffffff : 0xffd89c, main)
    sail(x,bottom + (main ? 1.34 : .98),width * .73,main ? 1.2 : .88,main ? 0xffefbc : 0x467bc6)
    for (const side of [-1,1]) {
      const z = side * .8
      for (const step of [-.37,.39]) spars.beam(dark,[x+step,1.1,z],[x,bottom+.23,0],.014)
    }
    if (main) {
      spars.beam(timber,[x,5.28,0],[x,5.48,0],.16,.29)
      spars.beam(brass,[x,5.45,0],[x,5.51,0],.3)
      sail(x,6.08,1.16,.44,0xf04b32,false,true)
    }
  }
  const stays = [[-4.08,2.03,0],[-1.66,4.83,0],[.25,5.88,0],[1.9,4.22,0],[2.4,1.82,0]]
  for (let i = 1; i < stays.length; i++) spars.beam(dark,stays[i-1],stays[i],.014)
  spars.triangle(0xffe8b3,[-3.83,2.08,0],[-1.85,4.48,0],[-2.34,1.76,0])
  spars.mesh(ship)
  return time => cloths.forEach(update => update(time))
}

function ocean(scene) {
  const water = new Mesh(new PlaneGeometry(78,78,176,176).rotateX(-Math.PI/2), new ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time;
      varying vec3 p;
      void main() {
        p = position;
        p.y = .12 * sin(1.68 * p.x - time * 1.37 + p.z) +
              .075 * sin(2.66 * p.z + 1.63 * time) +
              .054 * cos(3.6 * p.x - 4.2 * p.z - time * 2.4);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      varying vec3 p;
      uniform float time;
      void main() {
        vec3 n = normalize(cross(dFdx(p), dFdy(p)));
        vec3 d = normalize(p - cameraPosition);
        vec3 r = reflect(d,n);
        vec3 water = mix(vec3(.001,.006,.065),vec3(.008,.17,.54),clamp(.3 + p.y + r.x*.28,0.,1.));
        float glint = pow(max(0.,dot(r,normalize(vec3(.66,.22,-.75)))),65.);
        float sparkle = .55 + .3 * sin(14. * p.z + time * 2. + 2.*sin(5.*p.x + time));
        water += glint * sparkle * vec3(.95,.62,.16);
        float trail = abs(abs(p.z) - .98 - .19 * (p.x+1.7));
        float wake = (1. - smoothstep(.0,.5,trail)) * smoothstep(-3.,-1.,p.x) * (1.-smoothstep(2.,6.,p.x));
        water += vec3(.19,.65,.84) * wake * (.55 + .4*sin(p.x * 11. - time * 5.));
        water += vec3(.1,.42,.65) * smoothstep(.185,.27,p.y);
        water *= .55 + .45 * smoothstep(1.,2.,length(p.xz * vec2(.55,1.)));
        gl_FragColor = vec4(water,1.);
        #include <colorspace_fragment>
      }`,
  }))
  scene.add(water)
  return water.material.uniforms.time
}

export function shipWorld(scene) {
  const sky = landscape(scene, true)
  const clock = ocean(scene)
  const ship = new Group()
  scene.add(ship)
  hull(ship)
  const wind = rig(ship)
  const spray = model()
  for (const side of [-1,1]) {
    for (let i = 0; i < 25; i++) {
      const x = -2.9 + .19 * i
      spray.add(round, 0x90ecff, [x,.06,side * (.52 + .64 * Math.sin(i*.095))], [.2,.065 + .033 * Math.cos(i * 3),.12])
    }
  }
  const foam = spray.mesh(scene)
  return {
    height: 12.3, center: 2.62, yaw: -.62, pitch: .092,
    update(time,camera) {
      sky.position.copy(camera.position)
      clock.value = time
      wind(time)
      ship.position.y = .1 * Math.sin(1.37*time)
      ship.rotation.set(.048 * Math.sin(1.63*time), .03 * Math.sin(.6*time), .032 * Math.cos(1.37*time))
      foam.position.set(.19 * Math.sin(3*time),.065 * Math.sin(1.6*time),0)
    },
  }
}
