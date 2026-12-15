import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { profile } from '../src/profile.js'

let server, browser, origin
before(async () => {
  server = await preview({ preview: { port: 0 } })
  origin = 'http://127.0.0.1:' + server.httpServer.address().port
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
    args: ['--enable-unsafe-swiftshader'],
  })
})
after(async () => {
  await browser?.close()
  await server?.close()
})

async function visit(t, options = {}) {
  const page = await browser.newPage(options)
  const problems = []
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => problems.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') problems.push(message.text())
  })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === origin && !url.pathname.startsWith('/api/')) return route.continue()
    problems.push('Unexpected request to ' + url.origin + url.pathname)
    return route.abort()
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(problems, [])
  })
  return page
}

const expectedBackdrops = {
  'roniella-tours': 'contours',
  'warehouse-mas': 'isometric',
  'chat-wrapper': 'tide',
  'mcp-multi-agent': 'network',
  'turbopi-patrol': 'circuit',
  'pivot-motion-studio': 'trails',
}
const slugs = Object.keys(expectedBackdrops)

async function checkCenteredImage(image) {
  await image.scrollIntoViewIfNeeded()
  await image.evaluate(el => el.decode())
  const { centered, fits } = await image.evaluate(el => {
    const story = el.closest('.story').getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    return {
      centered: Math.abs(rect.left + rect.width / 2 - story.left - story.width / 2) < 1,
      fits: rect.width > 0 && rect.width <= story.width,
    }
  })
  assert.ok(centered && fits, 'Image should be centered inside the article')
  // Bring the cover back into view so the 3D tour can resume after the image check.
  await image.evaluate(el => el.closest('.case').scrollTop = 0)
}

async function checkStudy(page, slug, live = true) {
  await page.waitForURL('**/projects/' + slug)
  await page.waitForSelector('.case .replay')
  if (live) {
    const cover = page.locator('.case.live .cover')
    await cover.waitFor()
    assert.equal(await cover.evaluate(el => getComputedStyle(el).backgroundImage), 'none')
    await cover.getByRole('button', { name: 'Reset 3D view' }).waitFor()
  } else {
    assert.equal(await page.locator('.case.live').count(), 0)
  }
  assert.equal(await page.locator('.case').evaluate(el => el.scrollWidth <= el.clientWidth), true)
  if (slug === 'chat-wrapper' || slug === 'mcp-multi-agent') {
    const name = slug === 'chat-wrapper' ? 'chatwrapper' : 'mcp-multi-agent'
    const links = page.locator('.demo-links')
    const demo = links.getByRole('link', { name: name === 'chatwrapper' ? 'Try ChatWrapper' : 'Open rail planner' })
    const source = links.getByRole('link', { name: 'View on GitHub' })
    assert.equal(await demo.getAttribute('href'), 'https://' + name + '.vercel.app/')
    assert.equal(await source.getAttribute('href'), 'https://github.com/ntg7creation/' + name)
    for (const link of [demo, source]) {
      assert.equal(await link.getAttribute('target'), '_blank')
      assert.match(await link.getAttribute('rel'), /noopener/)
      assert.ok(await link.isVisible())
    }
    assert.match(await links.innerText(), /prewritten/)
    assert.equal(await page.locator('.case :is(#run, [href="#run"], [download], iframe)').count(), 0)
    assert.doesNotMatch(await page.locator('.case').innerText(), /run locally|try it on your machine|cd templates|npm ci|127\.0\.0\.1/i)
  }
  if (slug === 'chat-wrapper') {
    assert.equal(await page.locator('.chat-replay').evaluate(el => getComputedStyle(el).display), 'grid')
    assert.match(await page.locator('.quote').innerText(), /years at C/)
    await page.getByRole('button', { name: 'What products do you have?' }).click()
    assert.match(await page.locator('.trace').innerText(), /KB-002/)
    await page.getByRole('button', { name: 'How much is PB-100?' }).click()
    assert.match(await page.locator('.trace').innerText(), /unknown/)
  } else if (slug === 'warehouse-mas') {
    assert.equal(await page.locator('.cover .jump').getAttribute('href'), 'https://multi-agent-systems-engineering-war.vercel.app/3d')
    assert.equal(await page.locator('#run').count(), 0)
    assert.match(await page.locator('.crossing').innerText(), /Illustration.*1 \/ 5/)
    assert.match(await page.locator('figure').innerText(), /70\.83%.*94\.64%/s)
  } else if (slug === 'turbopi-patrol') {
    assert.equal(await page.locator('.case .jump, .case #run, .case a[target], .case video, .case iframe').count(), 0)
    const tags = await page.locator('.cover .tags span').allTextContents()
    for (const tag of ['Embedded', 'Embedded programming', 'Raspberry Pi', 'ROS 2', 'Python', 'OpenCV']) {
      assert.ok(tags.includes(tag), tag)
    }
    assert.match(await page.locator('.patrol').innerText(), /ADMIRING/)
    assert.match(await page.locator('.case-body').innerText(), /\/tracking\/info/)
  } else if (slug === 'roniella-tours') {
    assert.equal(await page.locator('.cover .eyebrow').textContent(), 'Tour company website')
    assert.equal(await page.getByRole('button', { name: 'Next destination' }).count(), 1)
    const site = page.getByRole('link', { name: 'Visit site' })
    assert.equal(await site.getAttribute('href'), 'https://roniella-web.vercel.app/')
    assert.equal(await site.getAttribute('target'), '_blank')
    await site.click({ trial: true })
    await checkCenteredImage(page.locator('.editor .banner img'))
    const story = await page.locator('.case-body').innerText()
    assert.match(story, /phone.*Google Drive.*search title/is)
    assert.doesNotMatch(story, /WordPress|migration/i)
    await page.getByRole('button', { name: 'Edit heading' }).waitFor()
  } else if (slug === 'pivot-motion-studio') {
    const studio = 'https://pivot-motion-studio.vercel.app/'
    assert.equal(await page.locator('.cover .jump').getAttribute('href'), studio)
    assert.equal(await page.locator('.links .primary').getAttribute('href'), studio + '?clip=side-kick-right')
    assert.equal(await page.getByRole('link', { name: 'View on GitHub' }).getAttribute('href'), 'https://github.com/ntg7creation/pivot-motion-studio')
    assert.match(await page.locator('.motion').innerText(), /Right side kick/)
    assert.equal(await page.locator('.motion').evaluate(el => getComputedStyle(el).display), 'grid')
    await checkCenteredImage(page.locator('figure .screenshot img'))
    assert.equal(await page.getByRole('button', { name: 'Pause clip' }).count(), live ? 1 : 0)
    if (!live) await page.locator('.cover').evaluate(async el => {
      const still = new Image()
      still.src = getComputedStyle(el).backgroundImage.split('"')[1]
      await still.decode()
    })
  } else {
    const log = await page.locator('.replay ol').innerText()
    assert.match(log, /tools\/list.*quote_fare.*tools\/call.*\$36.*find_train.*N42.*09:15.*10:40/s)
  }
}

async function swipe(page, dx, dy) {
  const session = await page.context().newCDPSession(page)
  for (let i = 0; i <= 6; i++) {
    await session.send('Input.dispatchTouchEvent', {
      type: i ? 'touchMove' : 'touchStart',
      touchPoints: [{ x: 210 + dx * i / 6, y: 315 + dy * i / 6 }],
    })
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await session.detach()
}

test('the profile shows the configured name, headline and contact links on a small phone', async t => {
  const page = await visit(t, { viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' })
  await page.goto(origin)
  const intro = page.locator('.intro')
  await intro.getByRole('heading', { name: profile.role + '.', exact: true }).waitFor()
  assert.equal(await intro.locator('#name').evaluate(el => el.lastChild.textContent), profile.name)
  assert.equal(await intro.locator('p').textContent(), profile.intro)
  const mail = profile.email ? 'mailto:' + profile.email : ''
  for (const [name, href] of [['LinkedIn', profile.linkedin], ['GitHub', profile.github], ['Email', mail]]) {
    const link = intro.getByRole('link', { name, exact: true })
    if (href) assert.equal(await link.getAttribute('href'), href)
    else assert.equal(await link.count(), 0)
  }
  const footer = page.locator('footer a[href^="mailto:"]')
  if (mail) {
    assert.equal(await footer.innerText(), profile.email)
    assert.equal(await footer.getAttribute('href'), mail)
  } else assert.equal(await footer.count(), 0)
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
})

test('dark is the first paint and only an explicit choice is saved across routes', async t => {
  const page = await visit(t, { colorScheme: 'light', reducedMotion: 'reduce' })
  // The previous release wrote "light" on every initial visit.
  await page.addInitScript(() => localStorage.setItem('theme', 'light'))
  const colors = () => page.evaluate(() => ({
    dark: document.documentElement.classList.contains('dark'),
    saved: localStorage.getItem('portfolio-theme'),
  }))
  let release
  const gate = new Promise(resolve => { release = resolve })
  await page.route('**/assets/index-*.js', async route => {
    await gate
    await route.continue()
  }, { times: 1 })
  await page.goto(origin, { waitUntil: 'commit' })
  try {
    await page.waitForSelector('#app', { state: 'attached' })
    assert.equal(await page.locator('.theme').count(), 0)
    assert.deepEqual(await colors(), { dark: true, saved: null })
    assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(13, 17, 28)')
  } finally {
    release()
  }
  await page.getByRole('button', { name: 'Use light theme' }).click()
  assert.deepEqual(await colors(), { dark: false, saved: 'light' })
  await page.goto(origin + '/projects/mcp-multi-agent/')
  await page.waitForSelector('.case .replay')
  assert.deepEqual(await colors(), { dark: false, saved: 'light' })
  await page.goto(origin)
  await page.getByRole('button', { name: 'Use dark theme' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Use light theme' }).waitFor()
  assert.deepEqual(await colors(), { dark: true, saved: 'dark' })
})

test('the theme switch works when storage is blocked', async t => {
  const page = await visit(t, { viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' })
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Storage disabled', 'SecurityError') },
  }))
  await page.goto(origin)
  await page.getByRole('button', { name: 'Use light theme' }).click()
  assert.equal(await page.locator('html.dark').count(), 0)
  await page.reload()
  await page.getByRole('button', { name: 'Use light theme' }).waitFor()
  assert.equal(await page.locator('html.dark').count(), 1)
})

test('email opens on this page, copies the address and still offers a mail app', async t => {
  if (!profile.email) return t.skip('Profile has no email')
  const page = await visit(t, { reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copied = text } },
    })
  })
  await page.goto(origin)
  const trigger = page.getByRole('link', { name: 'Email', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Get in touch' })
  assert.equal(await dialog.getByRole('link', { name: 'Open mail app' }).getAttribute('href'), 'mailto:' + profile.email)
  await dialog.getByRole('button', { name: 'Copy email' }).click()
  await dialog.getByText('Copied!').waitFor()
  assert.equal(await page.evaluate(() => window.copied), profile.email)
  await page.keyboard.press('Escape')
  assert.equal(await trigger.evaluate(el => el === document.activeElement), true)
  assert.equal(page.url(), origin + '/')
  await page.locator('footer a[href^="mailto:"]').click()
  await dialog.getByRole('button', { name: 'Copy email' }).waitFor()
  await dialog.getByRole('button', { name: 'Close email options' }).click()
  assert.equal(await dialog.count(), 0)
  assert.equal(await page.locator('script[data-sdkn^="@vercel/analytics"]').count(), 0)
})

test('a phone can select the address when clipboard access is denied', async t => {
  if (!profile.email) return t.skip('Profile has no email')
  const page = await visit(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async () => { throw new DOMException('Blocked', 'NotAllowedError') } },
    })
  })
  await page.goto(origin)
  await page.getByRole('link', { name: 'Email', exact: true }).tap()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Copy email' }).tap()
  await dialog.getByText(/Copy command/).waitFor()
  assert.equal(await page.evaluate(() => getSelection().toString()), profile.email)
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth))
  await page.touchscreen.tap(5, 5)
  await dialog.waitFor({ state: 'hidden' })
})

test('backgrounds are deferred, optional and still on a small reduced-motion screen', async t => {
  const page = await visit(t, { viewport: { width: 320, height: 568 }, reducedMotion: 'reduce', hasTouch: true })
  const { promise, resolve } = Promise.withResolvers()
  await page.route('**/assets/Background-*.js', async route => {
    await promise
    await route.continue()
  })
  try {
    await page.goto(origin, { waitUntil: 'domcontentloaded' })
    await page.locator('.intro h1').waitFor()
    assert.equal(await page.locator('.alternatives a').count(), slugs.length)
    assert.equal(await page.locator('.backdrop').count(), 0)
  } finally { resolve() }
  await page.waitForSelector('[data-pattern="water"]')
  const button = page.getByRole('button', { name: 'Background', exact: true })
  await button.tap()
  const picker = page.getByRole('group', { name: 'Background styles' })
  const rect = await picker.boundingBox()
  assert.ok(rect.x >= 0 && rect.x + rect.width <= 320 && rect.y + rect.height <= 568)
  assert.equal(await picker.getByRole('button', { name: 'Pause background' }).count(), 0)
  for (const label of ['Stars', 'By project', 'Depth', 'Glow', 'Wave mesh', 'Blueprint', 'Water']) {
    const choice = picker.getByRole('button', { name: label, exact: true })
    await choice.tap()
    assert.equal(await choice.getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('.backdrop').evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  }
  await picker.getByRole('button', { name: 'Plain' }).tap()
  assert.equal(await page.locator('.backdrop').count(), 0)
  await page.reload()
  await button.tap()
  assert.equal(await picker.getByRole('button', { name: 'Plain' }).getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('.backdrop').count(), 0)
})

test('the background intensity and pause setting survive a refresh', async t => {
  const page = await visit(t, { viewport: { width: 1100, height: 720 } })
  await page.goto(origin)
  const button = page.getByRole('button', { name: 'Background', exact: true })
  await button.click()
  await page.getByRole('slider', { name: 'Intensity' }).fill('35')
  await page.getByRole('button', { name: 'Pause background' }).click()
  await page.keyboard.press('Escape')
  assert.equal(await button.evaluate(el => el === document.activeElement), true)
  assert.equal(await button.getAttribute('aria-expanded'), 'false')
  await page.reload()
  const art = page.locator('.backdrop')
  assert.equal(await art.evaluate(el => getComputedStyle(el).opacity), '0.35')
  const states = () => art.evaluate(el => el.getAnimations({ subtree: true }).map(a => a.playState))
  assert.deepEqual(await states(), ['paused'])
  await button.click()
  await page.getByRole('button', { name: 'Play background' }).click()
  assert.deepEqual(await states(), ['running'])
  await page.getByRole('button', { name: 'Depth', exact: true }).click()
  await page.getByRole('button', { name: 'Close backgrounds' }).click()
  const layer = page.locator('[data-pattern="depth"] .art-layer').last()
  const start = await layer.evaluate(el => getComputedStyle(el).transform)
  await page.locator('#projects').evaluate(el => el.scrollIntoView())
  await page.waitForFunction(start => getComputedStyle(document.querySelector('[data-pattern="depth"] .art-layer:last-child')).transform !== start, start)
  assert.equal(await page.locator('canvas').count(), 1)
})

for (const mobile of [false, true]) {
  test((mobile ? 'phone' : 'desktop') + ' album, enter and Back on every project', async t => {
    const page = await visit(t, {
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      isMobile: mobile, hasTouch: mobile,
    })
    await page.goto(origin)
    await page.waitForSelector('.stage.ready')
    assert.equal(await page.locator('canvas').count(), 1)
    assert.equal(await page.locator('.current').getAttribute('href'), mobile ? '/projects/roniella-tours' : '/projects/warehouse-mas')
    if (!mobile) {
      assert.deepEqual(await page.locator('.stage .side').evaluateAll(cards => cards.map(card => card.getAttribute('aria-label'))),
        ['Focus Roniella Tours', 'Focus ChatWrapper'])
      await page.getByRole('button', { name: 'Background', exact: true }).click()
      await page.getByRole('button', { name: 'By project' }).click()
      await page.keyboard.press('Escape')
    }
    assert.equal(await page.locator('.portrait img, .portrait i').count(), 0)
    assert.ok(await page.locator('.current').evaluate(el => el.clientHeight > el.clientWidth))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.locator('#projects').evaluate(el => el.scrollIntoView())
    if (!mobile) {
      await page.getByRole('button', { name: 'Previous project' }).click()
      await page.waitForTimeout(850)
    }
    for (const slug of slugs) {
      if (slug !== slugs[0]) {
        if (mobile) await swipe(page, -135, 4)
        else {
          await page.mouse.move(800, 310)
          await page.mouse.down()
          await page.mouse.move(510, 313, { steps: 5 })
          await page.mouse.up()
        }
        await page.waitForSelector('.current[href$="' + slug + '"]')
        await page.waitForTimeout(850)
      }
      const motif = mobile ? 'water' : expectedBackdrops[slug]
      const art = '[data-pattern="' + motif + '"]'
      await page.locator('#about ' + art).waitFor()
      const y = await page.evaluate(() => scrollY)
      if (mobile) await page.locator('.current').tap()
      else await page.locator('.current').click()
      await checkStudy(page, slug)
      await page.locator('.case-body ' + art).waitFor()
      await page.locator('.case').evaluate(el => el.scrollTo(0, el.scrollHeight))
      await page.goBack()
      await page.waitForSelector('html:not(.locked) .stage.ready')
      await page.locator('#about ' + art).waitFor()
      assert.equal(await page.locator('.current').getAttribute('href'), '/projects/' + slug)
      assert.equal(await page.evaluate(() => scrollY), y)
    }
    if (mobile) {
      const y = await page.evaluate(() => scrollY)
      await swipe(page, 0, -130)
      await page.waitForFunction(y => scrollY > y, y)
    } else {
      await page.getByRole('button', { name: 'Previous project' }).click()
      await page.waitForSelector('.current[href$="' + slugs.at(-2) + '"]')
      await page.locator('.current').press('ArrowRight')
      await page.waitForSelector('.current[href$="' + slugs.at(-1) + '"]')
      await page.goForward()
      await checkStudy(page, slugs.at(-1))
      await page.reload()
      await checkStudy(page, slugs.at(-1))
      await page.locator('.case-body [data-pattern="trails"]').waitFor()
      await page.goBack()
      await page.waitForSelector('html:not(.locked) .stage.ready .current[href$="' + slugs.at(-1) + '"]')
    }
  })
}

test('phone scrolling moves each 3D view with the page before the next animation frame', async t => {
  const page = await visit(t, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await page.goto(origin)
  await page.waitForSelector('.stage.ready')
  const canvas = await page.locator('canvas').elementHandle()

  // Scroll and measure in a single task. A fixed overlay that catches up on the
  // next requestAnimationFrame would look correct if we waited between these reads.
  async function checkScroll(selector) {
    const result = await canvas.evaluate((layer, selector) => {
      const target = document.querySelector(selector)
      const scroller = target.closest('.case') ?? document.scrollingElement
      const start = target.getBoundingClientRect()
      const view = layer.getBoundingClientRect()
      scroller.scrollTop += 120
      return {
        content: start.top - target.getBoundingClientRect().top,
        canvas: view.top - layer.getBoundingClientRect().top,
        fits: view.top <= start.top + 1 && view.bottom >= start.bottom - 1,
      }
    }, selector)
    assert.ok(result.fits, selector + ' must fit in the shared canvas')
    assert.ok(Math.abs(result.content - 120) < 1)
    assert.ok(Math.abs(result.canvas - result.content) < 1, selector + ' moved ahead of the scene')
  }

  const pool = page.locator('#about [data-pattern="water"] svg').first()
  await pool.waitFor()
  await checkScroll('.portrait')
  const water = await pool.boundingBox()
  const portrait = await page.locator('.portrait').boundingBox()
  assert.ok(Math.abs(water.y + water.height / 2 - portrait.y - portrait.height) < 2)
  await page.evaluate(() => scrollTo(0, document.querySelector('#projects').offsetTop - 320))
  await checkScroll('.current')
  await page.locator('.current').tap()
  await page.waitForSelector('.case.live .cover')
  await checkScroll('.cover')
  await page.goBack()
  await page.waitForSelector('html:not(.locked) .stage.ready')
  await checkScroll('.current')
  assert.equal(await page.locator('canvas').count(), 1)
})

test('downward scrolling settles near Projects and keeps the carousel selection', async t => {
  const page = await visit(t, { viewport: { width: 1280, height: 720 } })
  await page.goto(origin)
  await page.waitForSelector('.stage.ready')
  const top = await page.locator('#projects').evaluate(el => el.offsetTop)
  await page.mouse.wheel(0, top - 70)
  await page.waitForFunction(y => Math.abs(scrollY - y) <= 1, top)
  assert.ok(await page.locator('.current').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
  await page.getByRole('button', { name: 'Next project' }).click()
  await page.mouse.wheel(0, 80)
  await page.waitForFunction(y => scrollY > y + 65, top)
  await page.waitForTimeout(400)
  assert.ok(await page.evaluate(y => scrollY > y + 65, top))
  assert.equal(await page.locator('.current').getAttribute('href'), '/projects/chat-wrapper')
  await page.mouse.wheel(0, -140)
  await page.waitForFunction(y => scrollY < y - 45, top)
  await page.waitForTimeout(400)
  assert.ok(await page.evaluate(y => scrollY < y - 45, top))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForSelector('.stage.fallback')
  await page.evaluate(() => scrollTo(0, 0))
  await page.mouse.wheel(0, top - 65)
  await page.waitForFunction(y => scrollY > y - 75, top)
  await page.waitForTimeout(400)
  assert.ok(await page.evaluate(y => scrollY < y - 55, top))
})

test('ChatWrapper screenshots and policy examples work without a running API', async t => {
  const page = await visit(t, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true, isMobile: true })
  await page.goto(origin + '/projects/chat-wrapper')
  await page.getByRole('link', { name: 'View screenshots' }).click()
  assert.equal(await page.evaluate(() => document.activeElement.id), 'screenshots')
  const pictures = page.locator('#screenshots img')
  assert.equal(await pictures.count(), 2)
  await pictures.evaluateAll(images => Promise.all(images.map(image => image.decode())))
  const dialog = page.getByRole('dialog')
  for (const picture of await pictures.all()) {
    await picture.tap()
    const large = dialog.locator('img')
    await large.evaluate(el => el.decode())
    assert.equal(await large.getAttribute('src'), await picture.getAttribute('src'))
    assert.ok(await large.evaluate(el => el.clientWidth) > await picture.evaluate(el => el.clientWidth))
    await page.touchscreen.tap(5, 400)
    await dialog.waitFor({ state: 'hidden' })
  }
  const seen = new Set()
  for (const [prompt, decision] of [
    ['Tell me a pirate joke', 'answer'], ['What products do you have?', 'KB-002'],
    ['How much is PB-100?', 'unknown'], ['Explain neural networks', 'out_of_scope'],
  ]) {
    await page.getByRole('button', { name: prompt }).click()
    const image = page.locator('.chat-shot img')
    const src = await image.getAttribute('src')
    await image.tap()
    assert.equal(await dialog.locator('img').getAttribute('src'), src)
    await dialog.getByRole('button', { name: 'Close enlarged screenshot' }).tap()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(page.url(), origin + '/projects/chat-wrapper')
    assert.equal(page.context().pages().length, 1)
    assert.ok((await image.getAttribute('alt')).includes(prompt))
    await image.evaluate(el => el.decode())
    assert.ok((await page.locator('.trace').innerText()).includes(decision))
    seen.add(src)
  }
  assert.equal(seen.size, 4)
  assert.equal(await page.locator('.case').evaluate(el => el.scrollWidth <= el.clientWidth), true)
})

test('ChatWrapper zoom keeps the same page, focus, prompt and scroll position', async t => {
  const page = await visit(t, { viewport: { width: 1280, height: 800 } })
  await page.goto(origin + '/projects/chat-wrapper')
  await page.getByRole('button', { name: 'What products do you have?' }).click()
  const before = await page.evaluate(() => [location.href, history.length])
  const trigger = page.locator('.chat-shot')
  await trigger.evaluate(el => el.scrollIntoView({ block: 'center' }))
  const scroll = await page.locator('.case').evaluate(el => el.scrollTop)
  const size = await trigger.locator('img').boundingBox()
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog')
  const zoomed = dialog.locator('img')
  await zoomed.evaluate(el => el.decode())
  assert.equal(await zoomed.getAttribute('src'), '/chatwrapper/catalog.png')
  assert.ok(await zoomed.evaluate(el => el.clientWidth) > size.width)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await trigger.evaluate(el => el === document.activeElement), true)
  assert.equal(await page.locator('.case').evaluate(el => el.scrollTop), scroll)
  assert.match(await page.locator('.trace').innerText(), /KB-002/)
  assert.deepEqual(await page.evaluate(() => [location.href, history.length]), before)
  assert.equal(page.context().pages().length, 1)
})

test('direct URLs, refresh and return links', async t => {
  const page = await visit(t, { viewport: { width: 375, height: 740 } })
  for (const slug of slugs) {
    await page.goto(origin + '/projects/' + slug)
    await checkStudy(page, slug)
    await page.reload()
    await checkStudy(page, slug)
    await page.locator('.back').click()
    await page.waitForSelector('html:not(.locked) .stage.ready .current[href$="' + slug + '"]')
  }
  await page.goto(origin + '/projects/not-a-project')
  await page.getByRole('heading', { name: 'Page not found' }).waitFor()
})

test('the illustrated intersection resolves the conflict and restarts offline', async t => {
  const page = await visit(t, { viewport: { width: 360, height: 790 }, reducedMotion: 'reduce' })
  await page.goto(origin + '/projects/warehouse-mas')
  const example = page.locator('.crossing')
  const next = example.getByRole('button', { name: 'Next step' })
  await next.click()
  await example.locator('.blocked').waitFor()
  assert.match(await example.innerText(), /rejects both moves/)
  await next.click()
  assert.equal(await example.locator('.blue').evaluate(el => el.style.gridColumn), '4')
  await next.click()
  assert.equal(await example.locator('.red').evaluate(el => el.style.gridRow), '4')
  await next.click()
  assert.match(await example.innerText(), /Both parcels delivered/)
  await example.getByRole('button', { name: 'Restart' }).click()
  assert.equal(await example.getByRole('button', { name: 'Previous' }).isDisabled(), true)
  assert.equal(await page.locator('.case').evaluate(el => el.scrollWidth <= el.clientWidth), true)
})

test('TurboPi Patrol explains all three outcomes without a robot or video', async t => {
  const page = await visit(t, { viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' })
  await page.goto(origin + '/projects/turbopi-patrol')
  await checkStudy(page, 'turbopi-patrol', false)
  const diagram = page.locator('.patrol')
  for (const [label, state] of [['Marker lost', 'SEARCHING'], ['Path blocked', 'SAFETY_STOP'], ['Marker reached', 'ADMIRING']]) {
    await diagram.getByRole('button', { name: label }).click()
    assert.equal(await diagram.locator('[aria-pressed=true]').innerText(), label)
    assert.equal(await diagram.locator('code').innerText(), state)
    assert.equal(await page.locator('.case').evaluate(el => el.scrollWidth <= el.clientWidth), true)
  }
})

test('the destination tour advances, pauses and resumes in the live cover', async t => {
  const page = await visit(t, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await page.goto(origin + '/projects/roniella-tours')
  await checkStudy(page, 'roniella-tours')
  const tour = page.getByRole('group', { name: 'Tour destinations' })
  assert.match(await tour.textContent(), /Samarkand.*Uzbekistan/)
  await tour.getByText('China').waitFor()
  await tour.getByRole('button', { name: 'Pause tour' }).tap()
  await tour.getByRole('button', { name: 'Next destination' }).tap()
  assert.match(await tour.textContent(), /Athens.*Greece/)
  await tour.getByRole('button', { name: 'Play tour' }).tap()
  await tour.getByText('Uzbekistan').waitFor()
  assert.equal(await page.locator('canvas').count(), 1)
})

test('the tour operator can try heading and photo edits without making a live change', async t => {
  const page = await visit(t, { viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' })
  await page.goto(origin + '/projects/roniella-tours')
  const editor = page.locator('.editor')
  const button = name => editor.getByRole('button', { name, exact: true })
  const title = editor.locator('.banner strong')
  const cover = editor.locator('.banner img')
  const original = await title.innerText()
  const input = editor.getByLabel('Homepage heading')
  await button('Edit heading').click()
  await input.fill(' ')
  assert.ok(await button('Save heading').isDisabled())
  await input.fill('Walk through history')
  await button('Save heading').click()
  assert.equal(await title.innerText(), 'Walk through history')
  await button('Edit heading').click()
  await input.fill('Discard this text')
  await input.press('Escape')
  assert.equal(await title.innerText(), 'Walk through history')
  await button('Replace photo').click()
  await button('Beijing').click()
  await button('Cancel').click()
  assert.equal(await cover.getAttribute('src'), '/roniella.webp')
  await button('Replace photo').click()
  await button('Athens').click()
  await button('Save photo').click()
  await cover.evaluate(el => el.decode())
  assert.equal(await cover.getAttribute('alt'), 'Athens, Greece')
  assert.equal(await title.innerText(), 'Walk through history')
  assert.equal(await page.locator('.case').evaluate(el => el.scrollWidth <= el.clientWidth), true)
  await page.reload()
  assert.equal(await title.innerText(), original)
  assert.equal(await cover.getAttribute('src'), '/roniella.webp')
})

test('Roniella Tours illustrates an itinerary edit and withdrawal offline', async t => {
  const page = await visit(t, { viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' })
  await page.goto(origin)
  const link = page.locator('.alternatives a[href$="roniella-tours"]')
  await link.waitFor()
  assert.match(await link.textContent(), /Tour company website/)
  assert.doesNotMatch(await link.textContent(), /Pre-launch/)
  await link.evaluate(async el => {
    const still = new Image()
    still.src = getComputedStyle(el).backgroundImage.split('"')[1]
    await still.decode()
  })
  await link.click()
  await checkStudy(page, 'roniella-tours', false)
  assert.equal(await page.getByRole('button', { name: 'Pause tour' }).count(), 0)
  for (const [country, file] of [['China', '-beijing'], ['Greece', '-athens'], ['Uzbekistan', '']]) {
    await page.getByRole('button', { name: 'Next destination' }).click()
    assert.ok((await page.locator('.tour').textContent()).includes(country))
    const path = await page.locator('.cover').evaluate(async el => {
      const image = new Image()
      image.src = getComputedStyle(el).backgroundImage.split('"')[1]
      await image.decode()
      return new URL(image.src).pathname
    })
    assert.equal(path, '/roniella' + file + '.webp')
  }
  await page.getByRole('button', { name: 'Previous destination' }).click()
  assert.match(await page.locator('.tour').textContent(), /Athens.*Greece/)
  await page.getByText('How a saved change reaches travelers').click()
  const example = page.locator('.publishing')
  assert.match(await example.innerText(), /Uzbekistan · 9 days.*X-Roniella-Render: static/s)
  for (const [label, days, mode] of [
    ['After an edit', 8, 'regenerated'], ['Repeat visit', 8, 'cached'],
    ['Trip removed', 0, '404'], ['First visit', 9, 'static'],
  ]) {
    await example.getByRole('button', { name: label }).click()
    assert.equal(await example.locator('[aria-pressed=true]').innerText(), label)
    assert.equal(await example.locator('.days span:not(.omitted)').count(), days)
    assert.equal(await example.locator('.step-title code').innerText(), days ? 'X-Roniella-Render: ' + mode : 'HTTP 404')
    if (days) assert.ok((await example.locator('[lang=he][dir=rtl]').innerText()).includes(days + ' ימים'))
    else assert.match(await example.locator('.itinerary').innerText(), /Tour unavailable/)
    assert.equal(await page.locator('.case').evaluate(el => el.scrollWidth <= el.clientWidth), true)
  }
})

test('desktop clicks update the active example, image, pose and timeline', async t => {
  const page = await visit(t, { viewport: { width: 1600, height: 900 }, colorScheme: 'dark' })
  await page.goto(origin + '/projects/chat-wrapper')
  const examples = page.locator('.chat-replay .prompts button')
  const screenshots = new Set()
  const responses = new Set()
  for (const index of [1, 2, 3, 0]) {
    const button = examples.nth(index)
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('.chat-replay [aria-pressed=true]').count(), 1)
    screenshots.add(await page.locator('.chat-shot img').getAttribute('src'))
    responses.add(await page.locator('.quote').innerText())
  }
  assert.equal(screenshots.size, 4)
  assert.equal(responses.size, 4)
  await page.goto(origin + '/projects/pivot-motion-studio')
  const markers = page.locator('.motion .prompts button')
  const poses = new Set()
  const notes = new Set()
  for (const [index, frame] of [[3, 100], [0, 33], [1, 56], [2, 79]]) {
    const marker = markers.nth(index)
    await marker.click()
    assert.equal(await marker.getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('.motion [aria-pressed=true]').count(), 1)
    assert.equal(await page.getByRole('slider', { name: 'Animation frame' }).inputValue(), String(frame))
    poses.add(await page.locator('.pose g:last-of-type polyline').getAttribute('points'))
    notes.add(await page.locator('.motion [aria-live]').innerText())
  }
  assert.equal(poses.size, 4)
  assert.equal(notes.size, 4)
})

test('Pivot plays the clip locally and the frame inspector works without WebGL', async t => {
  const page = await visit(t, { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })
  const url = origin + '/projects/pivot-motion-studio'
  await page.goto(url)
  await checkStudy(page, 'pivot-motion-studio')
  const button = name => page.getByRole('button', { name, exact: true })
  await button('Pause clip').tap()
  await button('Play clip').tap()
  await button('Pause clip').waitFor()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForSelector('.case:not(.live)')
  await checkStudy(page, 'pivot-motion-studio', false)
  const slider = page.getByRole('slider', { name: 'Animation frame' })
  assert.equal(await slider.inputValue(), '79')
  const leg = page.locator('.pose g:last-of-type polyline')
  const positions = new Set()
  for (const [label, frame] of [['Load',33], ['Chamber',56], ['Extension',79], ['Return',100]]) {
    await button(label + ' ' + frame).tap()
    assert.equal(await slider.inputValue(), String(frame))
    assert.equal(await button(label + ' ' + frame).getAttribute('aria-pressed'), 'true')
    positions.add(await leg.getAttribute('points'))
  }
  assert.equal(positions.size, 4)
  await slider.press('ArrowLeft')
  assert.equal(await slider.inputValue(), '99')
  await slider.press('Home')
  const start = await leg.getAttribute('points')
  await slider.press('End')
  assert.equal(await slider.inputValue(), '147')
  assert.equal(await leg.getAttribute('points'), start)
  await button('Enlarge Pivot joint inspector screenshot').tap()
  const dialog = page.getByRole('dialog')
  await dialog.locator('img').evaluate(img => img.decode())
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(page.url(), url)
  assert.equal(page.context().pages().length, 1)
  assert.equal(await slider.inputValue(), '147')
})

test('mouse and touch turn the 3D cameras and reset returns to the front', async t => {
  const page = await visit(t, { hasTouch: true })
  await page.addInitScript(() => {
    // Read the camera rotation from the sky or the floor at the world origin.
    const gl = WebGL2RenderingContext.prototype
    const get = gl.getUniformLocation, set = gl.uniformMatrix4fv
    const transforms = new WeakSet()
    gl.getUniformLocation = function (program, name) {
      const location = get.call(this, program, name)
      if (location && name === 'modelViewMatrix') transforms.add(location)
      return location
    }
    gl.uniformMatrix4fv = function (location, transpose, m, ...rest) {
      const sky = Math.hypot(m[12], m[13], m[14]) < .001
      // Floors have different heights in camera space and can be scaled meshes.
      const floor = Math.abs(m[12]) < .001 && m[14] < -7
      if (transforms.has(location) && (sky || floor)) {
        window.heading = m[0] / Math.hypot(m[0], m[1], m[2])
      }
      return set.call(this, location, transpose, m, ...rest)
    }
  })
  for (const slug of slugs) {
    const touch = slug !== slugs[0]
    if (touch) await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(origin + '/projects/' + slug)
    await page.waitForSelector('.case.live .cover')
    await page.waitForFunction(() => window.heading > .5)
    if (touch) {
      await swipe(page, -170, 0)
      await swipe(page, -170, 0)
    } else {
      await page.mouse.move(960, 265)
      await page.mouse.down()
      await page.mouse.move(610, 265, { steps: 3 })
      await page.mouse.up()
    }
    await page.waitForFunction(() => window.heading < -.5)
    await page.getByRole('button', { name: 'Reset 3D view' }).click()
    await page.waitForFunction(() => window.heading > .5)
    if (touch) {
      await swipe(page, 0, -135)
      await page.waitForFunction(() => document.querySelector('.case').scrollTop > 0)
    }
  }
})

test('a card opened during scene loading still gets a live project page', async t => {
  const page = await visit(t)
  const { promise, resolve } = Promise.withResolvers()
  const firstScene = '**/assets/warehouse-*.js'
  await page.route(firstScene, async route => {
    await promise
    await route.continue()
  })
  const loading = page.waitForRequest(firstScene)
  await page.goto(origin, { waitUntil: 'domcontentloaded' })
  await loading
  await page.locator('.current').click()
  await page.waitForSelector('.case')
  resolve()
  await checkStudy(page, 'warehouse-mas')
  await page.goBack()
  await page.waitForSelector('html:not(.locked) .stage.ready')
})

test('the introduction works before Three loads and offscreen rendering pauses', async t => {
  const page = await visit(t, { viewport: { width: 390, height: 300 } })
  await page.addInitScript(() => {
    window.draws = 0
    const gl = WebGL2RenderingContext.prototype
    const draw = gl.drawElements
    gl.drawElements = function (...args) {
      window.draws++
      return draw.apply(this, args)
    }
  })
  const bundles = []
  page.on('request', req => { if (/assets\/(album|project)-/.test(req.url())) bundles.push(req.url()) })
  await page.goto(origin)
  await page.getByRole('heading', { name: profile.role + '.', exact: true }).waitFor()
  await page.waitForTimeout(250)
  assert.deepEqual(bundles, [])
  await page.locator('.portrait').evaluate(el => el.scrollIntoView())
  await page.waitForFunction(() => window.draws > 2)
  assert.equal(await page.locator('.portrait img').count(), 0)
  const portraitDraws = await page.evaluate(() => window.draws)
  await page.locator('#projects').evaluate(el => el.scrollIntoView())
  await page.waitForFunction(count => window.draws > count + 40, portraitDraws)
  assert.ok(bundles.length)
  await page.evaluate(() => scrollTo(0, 0))
  await page.waitForTimeout(250)
  const paused = await page.evaluate(() => window.draws)
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => window.draws), paused)
  await page.locator('#projects').evaluate(el => el.scrollIntoView())
  await page.waitForFunction(count => window.draws > count, paused)
})

for (const mode of ['reduce', 'no WebGL']) {
  test(mode + ' uses ordinary links without the Three.js bundle', async t => {
    const page = await visit(t, { reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' })
    if (mode === 'no WebGL') await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : get.call(this, type, ...args)
      }
    })
    const scenes = []
    page.on('request', req => { if (/assets\/(album|project)-/.test(req.url())) scenes.push(req.url()) })
    await page.goto(origin)
    await page.waitForSelector('.alternatives a')
    assert.deepEqual(await page.locator('.alternatives a').evaluateAll(links => links.map(link => link.pathname)),
      slugs.map(slug => '/projects/' + slug))
    const still = page.locator('.portrait img[src="/toroflux.webp"]')
    await still.evaluate(img => img.decode())
    assert.ok(await still.evaluate(img => img.naturalWidth > 0))
    for (const slug of slugs) {
      await page.locator('.alternatives a[href$="' + slug + '"]').click()
      await checkStudy(page, slug, false)
      await page.goBack()
      await page.waitForSelector('html:not(.locked) .alternatives')
    }
    assert.deepEqual(scenes, [])
  })
}
