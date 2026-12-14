import { test, expect, type Page } from '@playwright/test'
import { existsSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import p from '../src/aster.json' with { type: 'json' }

const root = resolve('dist')
const rooms = p.scenes.model.links.filter((id) => id !== 'exterior')
const stage = (page: Page, id: string) =>
  expect(page.locator('main[data-scene="' + id + '"][data-ready=true]')).toBeVisible()
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const errors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const issues: string[] = []
  errors.set(page, issues)
  page.on('pageerror', (err) => issues.push(err.message))
  // Exercise the built distribution in isolation. No live endpoints or external services.
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    if (u.hostname !== 'aster.test') return route.abort()
    const file = join(root, u.pathname === '/' ? 'index.html' : u.pathname)
    if (!file.startsWith(root) || !existsSync(file)) return route.fulfill({ status: 404 })
    return route.fulfill({ path: file })
  })
})
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]))
test('enter all rooms using positioned controls and return', async ({ page, hasTouch }) => {
  await page.goto('/')
  await stage(page, 'exterior')
  const select = async (locator: ReturnType<typeof page.locator>) =>
    hasTouch ? locator.tap() : locator.click()
  await select(button(page, 'Explore residence'))
  await stage(page, 'model')
  for (const id of rooms) {
    await select(page.locator('[data-pin="' + id + '"]'))
    await stage(page, id)
    await expect(page.locator('.info dd')).toHaveCount(3)
    await expect(page).toHaveURL(new RegExp('#' + id + '$'))
    await select(page.locator('.card-toggle'))
    await expect(page.locator('.info-content')).toHaveCount(0)
    await select(page.locator('.back'))
    await stage(page, 'model')
  }
  await select(page.locator('.back'))
  await stage(page, 'exterior')
})
test('follow the connected tour, suite to terrace, history and direct URLs', async ({ page }) => {
  await page.goto('/#living')
  await stage(page, 'living')
  for (const id of ['dining', 'kitchen', 'hall', 'bedroom', 'bathroom', 'bedroom']) {
    await page.locator('.forward').click()
    await stage(page, id)
  }
  await button(page, 'Go to Balcony').click()
  await stage(page, 'balcony')
  await page.goBack()
  await stage(page, 'bedroom')
  await page.goForward()
  await stage(page, 'balcony')
  await page.reload()
  await stage(page, 'balcony')
  await page.locator('.forward').click()
  await stage(page, 'living')
})
test('keyboard, detail dialog, room menu and pending media', async ({ page }) => {
  await page.goto('/#bad-url')
  await stage(page, 'exterior')
  await button(page, 'View residence details').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await button(page, 'Close').click()
  await page.keyboard.press('ArrowRight')
  await stage(page, 'model')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await stage(page, 'living')
  await page.keyboard.press('Escape')
  await stage(page, 'model')
  await button(page, 'Rooms').click()
  await page.locator('.room-row').last().click()
  await stage(page, 'balcony')
  await page.locator('footer button').click()
  await page.locator('summary').click()
  await expect(page.locator('code')).toHaveCount(40)
})
test('an aborted image can be retried without losing position', async ({ page }) => {
  let fail = true
  await page.route('**/assets/living-*.jpg', (r) => (fail ? r.abort() : r.fallback()))
  await page.goto('/#model')
  await stage(page, 'model')
  await page.locator('[data-pin=living]').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL(/#model$/)
  fail = false
  await button(page, 'Retry').click()
  await stage(page, 'living')
  await expect(page).toHaveURL(/#living$/)
})
test('narrow and landscape layouts, hit testing and no scrolling', async ({ page }) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1024, 768],
    [1366, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    for (const id of ['exterior', 'model', 'bedroom']) {
      await page.goto('/#' + id)
      await stage(page, id)
      await page.evaluate(() => document.fonts.ready)
      const blocked = await page.evaluate(() => {
        const controls = Array.from(document.querySelectorAll<HTMLButtonElement>('main button'))
        return controls
          .filter((el) => {
            const b = el.getBoundingClientRect()
            if (!b.width || !b.height) return false
            const target = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
            return (
              b.x < -1 ||
              b.y < -1 ||
              b.right > innerWidth + 1 ||
              b.bottom > innerHeight + 1 ||
              !el.contains(target)
            )
          })
          .map((el) => el.className + ' ' + el.textContent)
      })
      expect(blocked, [width, height, id].join(' ')).toEqual([])
      expect(
        await page.evaluate(
          () =>
            document.body.scrollHeight <= innerHeight && document.body.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      if (process.env.CAPTURES && [390, 844, 1440, 320, 1366].includes(width))
        await page.screenshot({
          path: process.env.CAPTURES + '/' + width + '-' + id + '.jpg',
          quality: 85,
        })
    }
  }
})
const films = async (page: Page, fail = false) => {
  const file = (prefix: string) =>
    './assets/' + readdirSync(join(root, 'assets')).find((n) => n.startsWith(prefix))
  const stills = { living: { src: file('living-') }, dining: { src: file('dining-') } }
  const films = { 'living--dining': { src: './test.mp4', mobile: './small.mp4' } }
  await page.route('**/media.json', (r) =>
    r.fulfill({
      json: { property: p.id, version: 'test', approved: false, stills, films, ambient: null },
    }),
  )
  let requested = ''
  let body: Buffer | undefined
  if (!fail) {
    // One second of synthetic test bars. This fixture is never packaged or shown as a property shot.
    body = execFileSync('ffmpeg', [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'testsrc2=s=256x144:r=24:d=1',
      '-vcodec',
      'libx264',
      '-threads',
      '1',
      '-preset',
      'ultrafast',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      'frag_keyframe+empty_moov',
      '-f',
      'mp4',
      'pipe:1',
    ])
  }
  await page.route('**/*.mp4', (r) => {
    requested = r.request().url()
    if (!body || fail) return r.fulfill({ status: 404 })
    const range = r
      .request()
      .headers()
      .range?.match(/bytes=(\d+)-(\d*)/)
    if (!range) return r.fulfill({ contentType: 'video/mp4', body })
    const start = Number(range[1]),
      end = Math.min(Number(range[2] || body.length - 1), body.length - 1)
    return r.fulfill({
      status: 206,
      headers: {
        'Accept-Ranges': 'bytes',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + body.length,
        'Content-Type': 'video/mp4',
      },
      body: body.subarray(start, end + 1),
    })
  })
  return () => requested
}
test('plays HTML video once, commits automatically, ignores repeated input', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const requested = await films(page)
  await page.goto('/#living')
  await stage(page, 'living')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.flight video')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await stage(page, 'dining')
  await expect(page.locator('.flight video')).toHaveCount(0)
  await expect(page.locator('.toast')).toHaveCount(0)
  expect(requested()).toContain(page.viewportSize()!.width <= 800 ? 'small.mp4' : 'test.mp4')
})
test('film error is reported, with a usable destination', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await films(page, true)
  await page.goto('/#living')
  await stage(page, 'living')
  await page.keyboard.press('ArrowRight')
  await stage(page, 'dining')
  await expect(page.getByText(/Film unavailable/)).toBeVisible()
  await button(page, 'Dismiss').click()
  await page.keyboard.press('Escape')
  await stage(page, 'model')
})
test('reduced motion skips video download', async ({ page }) => {
  const requested = await films(page, true)
  await page.goto('/#living')
  await stage(page, 'living')
  await page.keyboard.press('ArrowRight')
  await stage(page, 'dining')
  expect(requested()).toBe('')
})
test('a URL change cancels an in-flight journey', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await films(page)
  await page.goto('/#living')
  await stage(page, 'living')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.flight video')).toBeVisible()
  await page.evaluate(() => {
    location.hash = 'bedroom'
  })
  await stage(page, 'bedroom')
  await expect(page.locator('.flight video')).toHaveCount(0)
  await expect(page).toHaveURL(/#bedroom$/)
})

test('explicit film skip completes the correct route once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await films(page)
  await page.goto('/#living')
  await stage(page, 'living')
  await page.keyboard.press('ArrowRight')
  await button(page, 'Skip film').click()
  await stage(page, 'dining')
  await expect(page.locator('.flight video')).toHaveCount(0)
  await page.goBack()
  await stage(page, 'living')
})
test('share fallback preserves the current scene URL', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  await page.goto('/#dining')
  await stage(page, 'dining')
  await button(page, 'Share scene').click()
  await expect(page.getByRole('textbox')).toHaveValue(/#dining$/)
})
test('SVG background and swipe gestures move between neighbours', async ({ page }) => {
  await page.goto('/#model')
  await stage(page, 'model')
  await page.locator('[data-region=dining]').dispatchEvent('click')
  await stage(page, 'dining')
  await page.evaluate(() => {
    for (const [type, x] of [
      ['touchstart', 245],
      ['touchend', 65],
    ] as const) {
      const event = new Event(type, { bubbles: true })
      Object.defineProperty(event, type === 'touchstart' ? 'touches' : 'changedTouches', {
        value: [{ clientX: x, clientY: 240 }],
      })
      document.querySelector('main')!.dispatchEvent(event)
    }
  })
  await stage(page, 'kitchen')
})
