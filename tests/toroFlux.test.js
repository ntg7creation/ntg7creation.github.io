import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4, Vector3 } from 'three'
import { createToroFlux, fluxPoint } from '../src/scenes/toroFlux.js'

test('ToroFlux keeps the original tilt, winding and closed centerline', () => {
  const start = fluxPoint(0, 13, .5)
  assert.ok(start.distanceTo(new Vector3(.5, Math.SQRT1_2, Math.SQRT1_2)) < 1e-10)
  assert.ok(start.distanceTo(fluxPoint(2 * Math.PI, 13, .5)) < 1e-10)
  for (let i = 0; i < 13; i++) {
    const angle = (i + .25) * 2 * Math.PI / 13
    const outer = fluxPoint(angle, 13, .5)
    const expected = new Vector3(1.5 * Math.cos(angle), 0, -1.5 * Math.sin(angle))
    assert.ok(outer.distanceTo(expected) < 1e-10)
    assert.ok(Math.abs(fluxPoint(angle + .1, 13, 0).y) < 1e-10)
  }
})

test('the strip reshapes in place and stays inside the portrait as it turns', t => {
  const flux = createToroFlux()
  t.after(flux.dispose)
  const { camera, scene } = flux
  const mesh = scene.children.find(item => item.isMesh)
  const positions = mesh.geometry.attributes.position
  flux.update(0, 1.38)
  const initial = new Vector3().fromBufferAttribute(positions, 0)
  const point = new Vector3(), projection = new Matrix4()
  for (const aspect of [1.38, 1.7]) {
    for (const time of [1.2, 5, 11, 14, 18, 26.2]) {
      flux.update(time, aspect)
      assert.equal(mesh.position.length(), 0)
      assert.equal(mesh.geometry.attributes.position, positions)
      mesh.updateMatrixWorld()
      camera.updateMatrixWorld()
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld)
      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).applyMatrix4(projection)
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && Math.abs(point.z) < 1)
      }
    }
  }
  assert.ok(initial.distanceTo(point.fromBufferAttribute(positions, 0)) > .01)
})
