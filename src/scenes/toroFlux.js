import {
  BufferAttribute, BufferGeometry, DirectionalLight, DynamicDrawUsage, HemisphereLight,
  MathUtils, Mesh, MeshPhysicalMaterial, PerspectiveCamera, Scene, Sphere, Vector3,
} from 'three'

// Adapted from Natai's https://github.com/ntg7creation/Portfolio/blob/master/src/THREE/toroFlux.js
const tau = 2 * Math.PI
const settings = {
  rings: 13, samplesPerRing: 88, sides: 16,
  waist: .042, width: .139, thickness: .44,
  proximity: .53, travel: .17, spin: .17,
}

// Tilt the inner circle as it opens, then revolve its offset center around Y.
// The curve completes an integer number of loops in one revolution.
export function fluxPoint(angle, rings, proximity, point = new Vector3()) {
  const loop = angle * rings
  const turn = (1 - proximity) * Math.PI / 2
  const x = Math.sin(loop) + proximity
  const y = Math.cos(loop)
  return point.set(x, y * Math.cos(turn), y * Math.sin(turn))
    .applyAxisAngle(up, angle)
}

const up = new Vector3(0, 1, 0)

function ribbon({ rings, samplesPerRing, sides, waist, width, thickness }) {
  const count = rings * samplesPerRing
  const geometry = new BufferGeometry()
  function attribute(name) {
    const data = new BufferAttribute(new Float32Array(count * sides * 3), 3)
    geometry.setAttribute(name, data.setUsage(DynamicDrawUsage))
    return data
  }
  const positions = attribute('position'), normals = attribute('normal'), colors = attribute('color')
  geometry.boundingSphere = new Sphere(new Vector3(), 2.3)

  // Share vertices across both seams so the strip stays closed at every opening.
  const indices = []
  const section = Array.from({ length: sides }, (_, j) => {
    const a = tau * j / sides
    const x = Math.cos(a), y = Math.sin(a)
    const length = Math.hypot(x, thickness * y)
    // The ellipse gives us a rounded edge and its surface normal in the same frame.
    const edge = Math.pow(y, 12)
    return { x: thickness * x, y, nx: x / length, ny: thickness * y / length, edge }
  })
  const samples = Array.from({ length: count }, (_, i) => {
    const angle = i * tau / count
    const next = ((i + 1) % count) * sides
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides
      const a = i * sides + j, b = i * sides + k
      indices.push(a, b, next + j, b, next + k, next + j)
    }
    // Taper the band on its way into the tightly woven center.
    const size = MathUtils.lerp(waist, width, MathUtils.smoothstep(Math.sin(angle * rings), -.26, 1))
    return { angle, size, point: new Vector3(), radial: new Vector3(Math.cos(angle), 0, -Math.sin(angle)) }
  })
  geometry.setIndex(indices)

  const tangent = new Vector3(), normal = new Vector3(), across = new Vector3(), vertex = new Vector3()
  function reshape(proximity, rotation) {
    for (const { angle, point } of samples) fluxPoint(angle, rings, proximity, point)
    for (let i = 0; i < count; i++) {
      const { point, radial, size } = samples[i]
      tangent.subVectors(samples[(i + 1) % count].point, samples[(i + count - 1) % count].point).normalize()
      // The local ring center keeps the ribbon oriented through the whole motion.
      normal.copy(point).addScaledVector(radial, -proximity)
      across.crossVectors(tangent, normal).normalize()
      normal.crossVectors(across, tangent)
      // Dim the back and the narrow throat so the crossings separate at thumbnail size.
      const depth = vertex.copy(point).applyQuaternion(rotation).z
      const top = MathUtils.smoothstep(vertex.y, -.98, 1.12)
      const shade = (.15 + .85 * MathUtils.smoothstep(depth, -1.25, 1.15)) * (.48 + .52 * size / width)
      for (let j = 0; j < sides; j++) {
        const { x, y, nx, ny, edge } = section[j]
        const index = i * sides + j
        vertex.copy(point).addScaledVector(normal, size * x).addScaledVector(across, size * y)
        positions.setXYZ(index, vertex.x, vertex.y, vertex.z)
        vertex.copy(normal).multiplyScalar(nx).addScaledVector(across, ny)
        normals.setXYZ(index, vertex.x, vertex.y, vertex.z)
        colors.setXYZ(index, shade * (.87 + 1.2 * edge), shade * (.74 + .24 * top + .86 * edge), shade)
      }
    }
    positions.needsUpdate = normals.needsUpdate = colors.needsUpdate = true
  }
  return { geometry, reshape }
}

export function createToroFlux() {
  const scene = new Scene()
  const camera = new PerspectiveCamera(20, 1, .1, 22)
  const { geometry, reshape } = ribbon(settings)
  const metal = new MeshPhysicalMaterial({
    color: 0xb2bcff, metalness: .73, roughness: .35, clearcoat: .36, clearcoatRoughness: .31,
    vertexColors: true,
  })
  const mesh = new Mesh(geometry, metal)
  scene.add(mesh, new HemisphereLight(0x849aff, 0x4a3696, 1.1))

  function light(color, intensity, x, y, z) {
    const lamp = new DirectionalLight(color, intensity)
    lamp.position.set(x, y, z)
    scene.add(lamp)
    return lamp
  }
  // Turquoise and violet reflections alternate as the strip turns between fixed lights.
  const key = light(0x25edff, 5.6, -5, 4, 3)
  mesh.castShadow = mesh.receiveShadow = key.castShadow = true
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 4, far: 11 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = .015
  key.shadow.radius = 4
  light(0xbc52ff, 5.7, 5, -.5, 3)
  light(0xc2bfff, 3.25, 3, 5, -4)
  light(0x528eff, 2.8, -4, -3, -2)

  return {
    scene, camera,
    update(time, aspect) {
      const proximity = settings.proximity + settings.travel * Math.sin(time * .51 + .85)
      const pitch = .76 + .54 * Math.sin(time * .34 - .32)
      mesh.rotation.set(
        pitch, time * settings.spin,
        .34 + .12 * Math.sin(time * .29 + .7), 'ZXY'
      )
      reshape(proximity, mesh.quaternion)
      camera.aspect = aspect
      camera.position.z = Math.max(8.58 + 2.4 * (proximity - .4) + 1.6 * (pitch - .4), 11.55 / aspect)
      camera.updateProjectionMatrix()
    },
    dispose() { geometry.dispose(); metal.dispose(); key.shadow.dispose() },
  }
}
