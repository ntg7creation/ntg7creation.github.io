import {
  CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry,
  Scene, SRGBColorSpace, TextureLoader,
} from 'three'

export const font = (size, weight = 600) => weight + ' ' + size + 'px "DM Sans", sans-serif'

// Draw type once at high resolution. Individual layers can move without repainting it.
export function panel(width, height, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = width * 2
  canvas.height = height * 2
  const ctx = canvas.getContext('2d')
  ctx.scale(2, 2)
  ctx.textBaseline = 'middle'
  paint(ctx)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  const plane = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({
    map, transparent: true, depthTest: false, depthWrite: false,
  }))
  plane.position.set(width / 2, -height / 2, 0)
  return plane
}

export function captions(lines, activeIndex) {
  const group = new Group()
  const labels = lines.map(label => {
    const caption = panel(395,60,ctx => {
      ctx.fillStyle = '#061633eb'
      ctx.beginPath()
      ctx.roundRect(0,0,395,60,30)
      ctx.fill()
      ctx.font = font(23)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fff'
      ctx.fillText(label,197,30)
    })
    caption.position.set(223,-137,1)
    group.add(caption)
    return caption
  })
  return {
    group,
    update(time) {
      const active = activeIndex(time)
      labels.forEach((label, i) => label.visible = i === active)
    },
  }
}

function title(project) {
  return panel(530, 164, ctx => {
    ctx.fillStyle = '#fff'
    ctx.shadowColor = '#00132a88'
    ctx.shadowBlur = 16
    ctx.font = font(56, 700)
    ctx.letterSpacing = '-1px'
    ctx.fillText(project.title, 0, 37, 526)
    ctx.letterSpacing = '0px'
    ctx.shadowBlur = 0
    ctx.font = font(18, 600)
    let x = 1, y = 79
    for (const tag of project.tags) {
      const width = ctx.measureText(tag).width + 29
      if (x + width > 529) {
        x = 1
        y += 42
      }
      ctx.beginPath()
      ctx.roundRect(x, y, width, 34, 17)
      ctx.fillStyle = '#253754a8'
      ctx.fill()
      ctx.strokeStyle = '#ffffff50'
      ctx.stroke()
      ctx.fillStyle = '#fff'
      ctx.fillText(tag, x + 14, y + 17)
      x += width + 9
    }
  })
}

function badge(project) {
  return panel(420, 36, ctx => {
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = '#00132a'
    ctx.shadowBlur = 10
    ctx.font = font(15, 650)
    ctx.letterSpacing = '1.8px'
    if (!project.replay) {
      const text = [project.category, project.status].filter(Boolean).join(' · ') || 'Illustration'
      ctx.fillText(text.toUpperCase(), 0, 19, 416)
      return
    }
    ctx.fillText('REPLAY', 28, 19)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.9
    ctx.beginPath()
    ctx.arc(10, 18, 7, -2.8, 2.38)
    ctx.moveTo(3, 11)
    ctx.lineTo(3, 16)
    ctx.lineTo(8, 16)
    ctx.stroke()
  })
}

function arrow() {
  return panel(60, 60, ctx => {
    ctx.beginPath()
    ctx.arc(30, 30, 28, 0, Math.PI * 2)
    ctx.fillStyle = '#09132750'
    ctx.fill()
    ctx.strokeStyle = '#ffffff88'
    ctx.stroke()
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#fff'
    ctx.beginPath()
    ctx.moveTo(20, 40)
    ctx.lineTo(40, 20)
    ctx.lineTo(21, 20)
    ctx.moveTo(40, 20)
    ctx.lineTo(40, 39)
    ctx.stroke()
  })
}

export async function createScene(project) {
  const [motion] = await Promise.all([project.scene?.(), document.fonts.load(font(20))])
  const scene = new Scene()
  const camera = new PerspectiveCamera(40, 1, .15, 120)
  scene.add(camera)
  const world = motion?.world?.(scene, project)
  if (!world) {
    scene.background = await new TextureLoader().loadAsync(project.art)
    scene.background.colorSpace = SRGBColorSpace
  }

  // Only the lettering is attached to the camera. The subject stays in world space.
  const labels = new Group()
  const shade = panel(2,225, ctx => {
    const gradient = ctx.createLinearGradient(0,0,0,225)
    gradient.addColorStop(0,'#021938a1')
    gradient.addColorStop(.43,'#02193880')
    gradient.addColorStop(1,'#02193800')
    ctx.fillStyle = gradient
    ctx.fillRect(0,0,2,225)
  })
  shade.scale.x = 272
  shade.position.set(270,-110,-1)
  const heading = title(project)
  const label = badge(project)
  const expand = arrow()
  const animation = world?.captions ?? motion?.create?.(project.replay)
  labels.add(shade,heading,expand)
  if (animation || project.category || project.status) labels.add(label)
  if (animation) labels.add(animation.group)
  labels.traverse(node => {
    if (!node.material) return
    node.renderOrder = 10 + node.position.z
    node.material.depthTest = false
    node.material.depthWrite = false
  })
  camera.add(labels)

  // Leave room below the model for the title in a portrait window.
  const stacked = matchMedia('(max-width: 720px), (max-aspect-ratio: 11/10)')
  function update(time, aspect, cardAspect, zoom, orbit, offset = 0) {
    const wide = stacked.matches ? 0 : MathUtils.smoothstep(aspect, .85, 1.55) * zoom
    const focusX = .5 + wide * .215
    const focusY = .49 - .122 * (zoom - wide)
    const frustum = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2))
    camera.setViewOffset(aspect, 1, aspect * (.5 - focusX), .5 - focusY, aspect, 1)
    if (world) {
      // A portrait cover reserves space below the model for the case study title.
      const extent = (world.cardHeight ?? world.height + .85) * (1 - zoom)
        + world.height * (zoom - wide) + (world.wideHeight ?? world.height * .7) * wide
      const distance = Math.max(extent, (world.width ?? 8.95) / aspect) / frustum
      const yaw = world.yaw + .15 * Math.sin(time * .5) + orbit.x * zoom + .59 * offset
      const pitch = MathUtils.clamp(world.pitch + .035 * Math.cos(time * .6) + orbit.y * zoom, .018, world.maxPitch ?? .52)
      camera.position.setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw)
      camera.position.y += world.center
      camera.lookAt(0,world.center,0)
      world.update(time,camera)
    }

    const opacity = (1 - MathUtils.smoothstep(Math.abs(offset),.28,.84)) * (1 - MathUtils.smoothstep(zoom,.03,.52))
    labels.visible = opacity > 0
    if (!labels.visible) return
    const width = 540
    const height = width / cardAspect
    const scale = frustum / Math.max(height, width / aspect)
    labels.scale.setScalar(scale)
    labels.position.set(-width * scale / 2, height * scale / 2, -1)
    label.position.set(241,-39,1)
    expand.scale.setScalar(.85)
    expand.position.set(width - 45,-47,1)
    heading.scale.setScalar(.83)
    heading.position.set(250,-119,1)
    if (animation) {
      animation.group.position.set(47,-height+201,3)
      animation.update(time)
    }
    labels.traverse(node => {
      if (node.material) node.material.opacity = (node.userData.opacity ?? 1) * opacity
    })
  }

  function dispose() {
    scene.background?.dispose()
    scene.traverse(object => {
      object.shadow?.dispose()
      object.geometry?.dispose()
      object.material?.map?.dispose()
      object.material?.dispose()
    })
  }
  return { scene, camera, update, dispose }
}
