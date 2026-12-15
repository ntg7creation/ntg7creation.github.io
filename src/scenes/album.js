import {
  DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, MathUtils, Mesh, MeshPhongMaterial,
  PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Shape, SRGBColorSpace,
  Vector2, WebGLRenderer, WebGLRenderTarget,
} from 'three'
import { createToroFlux } from './toroFlux.js'
import { createScene } from './project.js'

const mix = MathUtils.lerp
const clamp = n => MathUtils.clamp(n, -1, 1)
const angle = .56

// Cut the corners in plane coordinates so they stay rounded as the card turns.
function surface(geometry) {
  return new Mesh(geometry, new ShaderMaterial({
    uniforms: {
      view: { value: null }, size: { value: new Vector2() },
      radius: { value: 0 }, brightness: { value: 1 },
    },
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D view;
      uniform vec2 size;
      uniform float radius;
      uniform float brightness;
      varying vec2 vUv;
      void main() {
        vec2 p = (abs(vUv - .5) - .5) * size + radius;
        float corner = length(max(p, 0.)) - radius;
        float alpha = radius < 1. ? 1. : 1. - smoothstep(-.8, .6, corner);
        gl_FragColor = vec4(texture2D(view, vUv).rgb * brightness, alpha);
        #include <colorspace_fragment>
      }`,
  }))
}

function cardBody() {
  const path = new Shape()
  path.moveTo(-.45,-.5)
  path.lineTo(.45,-.5)
  path.quadraticCurveTo(.5,-.5,.5,-.45)
  path.lineTo(.5,.45)
  path.quadraticCurveTo(.5,.5,.45,.5)
  path.lineTo(-.45,.5)
  path.quadraticCurveTo(-.5,.5,-.5,.45)
  path.lineTo(-.5,-.45)
  path.quadraticCurveTo(-.5,-.5,-.45,-.5)
  return new ExtrudeGeometry(path, {
    depth: .91, bevelEnabled: true, bevelSize: .003, bevelThickness: .043, bevelSegments: 3,
  }).translate(0,0,-1)
}

export function createAlbum(canvas, stage, onError) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.setClearColor(0x000000,0)
  const gallery = new Scene()
  const camera = new PerspectiveCamera()
  const geometry = new PlaneGeometry()
  const body = cardBody()
  const edge = new MeshPhongMaterial({ color: 0x435880, specular: 0xabcdef, shininess: 18 })
  const light = new DirectionalLight(0xffffff, 2)
  light.position.set(-3,5,4)
  gallery.add(light,new HemisphereLight(0xe8f5ff,0xaab6ff,1.4))
  const cards = Array.from({ length: 5 }, () => {
    const group = new Group()
    const face = surface(geometry)
    group.add(new Mesh(body,edge),face)
    gallery.add(group)
    return { group, face, target: new WebGLRenderTarget(1,1,{ colorSpace: SRGBColorSpace }) }
  })
  let flux
  const previews = new Map()
  const pointer = new Vector2(), tilt = new Vector2()
  const orbit = new Vector2(), destination = new Vector2()
  let width, height, cardW, cardH, distance
  let position = 0, goal = 0, progress = 0, transition
  let frame, previous, time = 0, running = false
  let projects = [], portrait, showPortrait = false, showAlbum = false, coverHeight
  let needsLayout = true, stageTop, portraitBox

  // Use canvas-local coordinates. A scroll moves the canvas with its content,
  // even when the browser presents several scroll frames between WebGL draws.
  function layout() {
    needsLayout = false
    const anchor = stage.querySelector('.current')
    cardW = anchor?.offsetWidth || 480
    cardH = anchor?.offsetHeight || 580
    const top = stage.getBoundingClientRect().top
    const art = portrait?.getBoundingClientRect()
    const space = art ? Math.ceil(top - art.top) : 0
    canvas.style.setProperty('--portrait-space', space + 'px')
    const bounds = canvas.getBoundingClientRect()
    stageTop = top - bounds.top
    portraitBox = art && {
      left: art.left - bounds.left, bottom: bounds.bottom - art.bottom,
      width: art.width, height: art.height,
    }

    const ratio = Math.min(2, devicePixelRatio, 2150 / Math.max(bounds.width, bounds.height))
    if (width !== canvas.clientWidth || height !== canvas.clientHeight || renderer.getPixelRatio() !== ratio) {
      width = canvas.clientWidth
      height = canvas.clientHeight
      renderer.setDrawingBufferSize(width,height,ratio)
    }
    const pixelRatio = Math.min(2, Math.max(1.5, devicePixelRatio), 1100 / cardH)
    distance = Math.max(770, width * .95)
    camera.position.z = distance
    camera.fov = 360 / Math.PI * Math.atan(height / (2 * distance))
    camera.near = distance * .1
    camera.far = distance * 4
    // The middle slot carries the small text. The angled views need fewer pixels.
    cards.forEach(({ target }, i) => {
      const scale = i === 2 ? pixelRatio : 1
      target.setSize(Math.ceil(cardW * scale), Math.ceil(cardH * scale))
    })
  }

  function prepare(project) {
    if (!previews.has(project)) {
      const preview = { time: 0 }
      previews.set(project, preview)
      preview.loading = createScene(project).then(view => {
        if (!previews.has(project)) view.dispose()
        else preview.view = view
      })
    }
    return previews.get(project).loading
  }

  const projectAt = slot => projects[(slot % projects.length + projects.length) % projects.length]
  function prepareAround(slot) {
    return Promise.all([-1,0,1].map(offset => prepare(projectAt(slot+offset))))
  }

  function drawPortrait() {
    flux ??= createToroFlux()
    const { left, bottom, width: w, height: h } = portraitBox
    flux.update(time,w/h)
    renderer.setViewport(left,bottom,w,h)
    renderer.setScissor(left,bottom,w,h)
    renderer.setScissorTest(true)
    renderer.render(flux.scene,flux.camera)
    renderer.setScissorTest(false)
    renderer.setViewport(0,0,width,height)
    renderer.clearDepth()
  }

  function drawCards(delta) {
    // Keep the perspective centered on the cards as the canvas changes size for zoom.
    const center = mix(stageTop + cardH/2, coverHeight/2, progress)
    camera.setViewOffset(width,height,0,height/2 - center,width,height)
    const gap = Math.min(42,width * .036)
    const stride = (cardW/2 + gap) * 1.1 + Math.cos(angle) * cardW/2
    const updated = new Set()
    const first = Math.round(position) - 2
    cards.forEach(({ group,face,target },i) => {
      const slot = first+i
      const offset = slot - position
      const away = Math.min(1, Math.abs(offset))
      const zoom = (1 - away) * progress
      const preview = previews.get(projectAt(slot))
      const neighbor = Math.abs(offset) > .5
      group.visible = !!preview?.view && Math.abs(offset) < 1.6 && (!neighbor || (projects.length > 1 && progress < .98))
      if (!group.visible) return

      const w = mix(cardW, width+2, zoom)
      const h = mix(cardH, coverHeight+2, zoom)
      const z = -.1 * distance * away - .5 * cardW * Math.sin(angle * away) + distance * .28 * zoom
      const scale = 1 - .28 * zoom
      const float = (1-progress) * Math.sin(time * 1.06 + slot)
      group.position.set(offset * stride,float*3,z)
      const lean = (1-away) * (1-progress)
      group.rotation.set(.026*float - tilt.y*.075*lean,
        angle*clamp(offset) + (.13 - away*.08)*float + tilt.x*.22*lean,0)
      group.scale.set(w*scale,h*scale,Math.min(16,cardW*.032)*(1-zoom))
      group.children[0].visible = zoom < .94
      face.renderOrder = Math.round(100 - 50 * Math.abs(offset))
      // On a two-item loop, both neighbors show the same world from different angles.
      // Advance its clock only once, then capture each view in its own card texture.
      if (!updated.has(preview)) {
        updated.add(preview)
        preview.time += delta
      }
      preview.view.update(preview.time,w/h,cardW/cardH,zoom,orbit,clamp(offset))
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(preview.view.scene,preview.view.camera)
      const uniforms = face.material.uniforms
      uniforms.view.value = target.texture
      uniforms.size.value.set(w,h)
      uniforms.radius.value = Math.min(27,cardW*.05) * (1-zoom)
      uniforms.brightness.value = 1 - .48 * away
    })
    renderer.setRenderTarget(null)
    renderer.render(gallery,camera)
  }

  function tick(now) {
    if (needsLayout) layout()
    const delta = previous ? Math.min(.1, (now-previous)/1000) : 0
    previous = now
    time += delta
    const follow = 1 - Math.exp(-delta * 12)
    position = mix(position,goal,follow)
    if (Math.abs(position-goal) < .001) position = goal
    tilt.lerp(pointer,follow)
    orbit.lerp(destination,follow)
    if (transition) {
      const t = MathUtils.smoothstep(now-transition.start,0,720)
      progress = mix(transition.from,transition.to,t)
      if (t === 1) {
        position = goal
        transition.resolve()
        transition = null
      }
    }

    renderer.setViewport(0,0,width,height)
    renderer.clear()
    if (showPortrait && portraitBox && progress < 1) drawPortrait()
    // Ease from the fullscreen zoom into the shorter header. Always fill a growing cover.
    const easeHeight = progress && (transition || coverHeight > height)
    coverHeight = easeHeight ? mix(coverHeight ?? height,height,follow) : height
    if (progress === 1) {
      // Keep the same world and clock. Draw directly at page resolution once the card fills the screen.
      const project = projectAt(goal)
      const preview = previews.get(project)
      if (preview?.view) {
        if (!project.playback?.paused) preview.time += delta
        preview.view.update(preview.time,width/coverHeight,cardW/cardH,1,orbit)
        renderer.setViewport(0,height - coverHeight,width,coverHeight)
        renderer.render(preview.view.scene,preview.view.camera)
      }
    } else if (showAlbum || transition) drawCards(delta)
    frame = requestAnimationFrame(tick)
  }

  function display(portraitElement, portraitVisible, stageVisible, active) {
    needsLayout = true
    portrait = portraitElement
    showPortrait = portraitVisible
    showAlbum = stageVisible
    if (running === active) return
    running = active
    if (running) {
      previous = undefined
      frame = requestAnimationFrame(tick)
    } else {
      // Leave the last frame in place for the first instant of a fast reverse scroll.
      cancelAnimationFrame(frame)
    }
  }
  function dispose() {
    display(null,false,false,false)
    transition?.resolve()
    flux?.dispose()
    for (const { view } of previews.values()) view?.dispose()
    previews.clear()
    geometry.dispose()
    body.dispose()
    edge.dispose()
    for (const { face,target } of cards) {
      face.material.dispose()
      target.dispose()
    }
    renderer.dispose()
  }

  return {
    display, dispose,
    resize() { needsLayout = true },
    async load(list,slot,direct) {
      projects = list
      position = goal = slot
      progress = direct ? 1 : 0
      if (direct) await prepare(projectAt(slot))
      else await prepareAround(slot)
    },
    select(slot) {
      position = goal = slot
      prepareAround(slot).catch(onError)
    },
    centered: () => Math.abs(position-goal) < .08,
    slide(slot) {
      goal = slot
      pointer.set(0,0)
      prepareAround(slot).catch(onError)
    },
    drag(slot,dx) { position = goal = slot - clamp(dx/cardW) },
    tilt(x,y) { pointer.set(clamp(x),clamp(y)) },
    orbit(dx,dy) {
      if (dx == null) destination.set(0,0)
      else {
        destination.x -= dx * .009
        destination.y = MathUtils.clamp(destination.y + dy * .004,-.095,.35)
      }
    },
    zoom(to) {
      pointer.set(0,0)
      destination.set(0,0)
      transition?.resolve()
      return new Promise(resolve => {
        transition = { start: performance.now(), from: progress, to, resolve }
      })
    },
  }
}
