import {
  BackSide, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Fog, HemisphereLight, IcosahedronGeometry, Mesh, MeshLambertMaterial,
  Quaternion, ShaderMaterial, SphereGeometry, Vector3,
} from 'three'

export const tau = Math.PI * 2
export function randomSequence(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

// Batch a rigid assembly into one vertex-colored mesh, including the small trim pieces.
export function model() {
  const vertices = [], colors = []
  const tint = new Color()
  function triangle(color, a, b, c) {
    tint.set(color)
    vertices.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b)
  }
  function quad(color, a, b, c, d) {
    triangle(color, a, b, c)
    triangle(color, c, d, a)
  }
  function add(shape, color, center, size, rotation) {
    const pos = shape.attributes.position
    const scaled = new Vector3(...size), offset = new Vector3(...center)
    const points = []
    for (let i = 0; i < pos.count; i++) {
      const point = new Vector3().fromBufferAttribute(pos, i).multiply(scaled)
      if (rotation) point.applyQuaternion(rotation)
      points.push(point.add(offset).toArray())
    }
    const indices = shape.index?.array
    const at = i => points[indices ? indices[i] : i]
    for (let i = 0; i < (indices?.length ?? pos.count); i += 3) {
      triangle(color, at(i), at(i + 1), at(i + 2))
    }
  }
  function box(color, center, size, turn = 0) {
    add(cube, color, center, size, turn && new Quaternion().setFromAxisAngle(up, turn))
  }
  function beam(color, a, b, r, endRadius = r) {
    const va = new Vector3(...a), vb = new Vector3(...b)
    const delta = vb.clone().sub(va)
    const shape = endRadius === 0 ? cone : r === endRadius ? rod : new CylinderGeometry(endRadius / r, 1, 1, 8)
    const size = [r, delta.length(), r]
    add(shape, color, va.lerp(vb, .5).toArray(), size, new Quaternion().setFromUnitVectors(up, delta.normalize()))
  }
  function mesh(parent) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    geometry.computeVertexNormals()
    const object = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }))
    parent.add(object)
    return object
  }
  return { triangle, quad, box, beam, add, mesh }
}

const up = new Vector3(0, 1, 0)
const cube = new BoxGeometry()
const rod = new CylinderGeometry(1, 1, 1, 8)
const cone = new CylinderGeometry(0, 1, 1, 7)
export const rock = new IcosahedronGeometry(1, 0)
export const round = new IcosahedronGeometry(1, 1)

export function landscape(scene, night) {
  const random = randomSequence(37)
  scene.fog = new Fog(night ? '#204699' : '#b6e4df', 15, night ? 62 : 72)
  const fill = new HemisphereLight(night ? 0xa5caff : 0xfffbea, night ? 0x4854a9 : 0x709fc5, 2.1)
  const sun = new DirectionalLight(night ? 0xffe6af : 0xffe3a2, 2.05)
  sun.position.set(-6, 8, 6)
  const rim = new DirectionalLight(night ? 0x599eff : 0xffc574, 2.7)
  rim.position.set(4, 5, -7)
  scene.add(fill, sun, rim)

  // A distant sky surrounds the camera, so orbiting changes the horizon and the light's bearing.
  const sky = new Mesh(new SphereGeometry(94, 32, 18), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: { night: { value: night } },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform bool night;
      void main() {
        vec3 d = normalize(ray);
        float altitude = smoothstep(-.065, .24, d.y);
        vec3 horizon = night ? vec3(.032,.15,.54) : vec3(1.,.89,.54);
        vec3 zenith = night ? vec3(.002,.006,.064) : vec3(.001,.225,.34);
        vec3 sky = mix(horizon, zenith, pow(altitude,.73));
        float a = night ? .716 : -.64;
        vec3 sun = normalize(vec3(sin(a), night ? .095 : .142, -cos(a)));
        float r = distance(d, sun);
        vec3 glow = night ? vec3(1.,.84,.5) : vec3(1.,.76,.29);
        sky += glow * (.18 * exp(-10.*r) + .28 * exp(-45.*abs(r-.065)));
        sky = mix(sky, vec3(1.,.91,.59), 1. - smoothstep(.065,.067,r));
        if (night && d.y > 0.) {
          vec2 p = vec2(atan(d.x,d.z),d.y) * 73.;
          float hash = fract(sin(dot(floor(p),vec2(41.34,13.79)))*1368.7);
          sky += step(.94, hash) * (1. - smoothstep(.01,.12,length(fract(p)-.5)));
        }
        gl_FragColor = vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  }))
  sky.renderOrder = -10
  scene.add(sky)

  const peaks = model()
  for (let i = 0; i < 52; i++) {
    const angle = i * tau / 52
    const distance = 23 + random() * 15
    const x = Math.sin(angle) * distance, z = Math.cos(angle) * distance
    const h = night ? .36 + random() * 3.55 : 3 + random() * 5.2
    const size = night ? 1.3 + random() * 3 : 5 + random() * 6
    const peak = [x + (random() - .5) * size, h, z + (random() - .5) * size]
    const corners = Array.from({ length: 7 }, (_, j) => {
      const radius = size * (.72 + .54 * random())
      return [x + Math.cos(j * tau / 7) * radius, night ? -.6 : -5, z + Math.sin(j * tau / 7) * radius]
    })
    const snow = corners.map(c => c.map((v, j) => peak[j] + (v - peak[j]) * (.12 + random() * .18)))
    const ridge = corners.map(c => c.map((v, j) => peak[j] + (v - peak[j]) * (.34 + random() * .34)))
    corners.forEach((c, j) => {
      const k = (j + 1) % corners.length
      peaks.quad(night ? 0x091748 : 0x145361,c,corners[k],ridge[k],ridge[j])
      if (night) peaks.triangle(0x0a2055, ridge[j], ridge[k], peak)
      else {
        peaks.quad(0x196178, ridge[j], ridge[k], snow[k], snow[j])
        peaks.triangle(0xfff8da, snow[j], snow[k], peak)
      }
    })
  }
  peaks.mesh(scene)
  return sky
}
