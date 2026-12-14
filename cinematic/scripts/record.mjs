// Captures actual pointer interactions. Do not send a review cut as a client film.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { tmpdir } from 'node:os'
const root = resolve('dist')
const release = JSON.parse(readFileSync(join(root, 'media.json'), 'utf8'))
const file = resolve(
  process.argv[2] || (release.approved ? 'Aster-tour.mp4' : 'Aster-interaction-review.mp4'),
)
const work = mkdtempSync(join(tmpdir(), 'aster-recording-'))
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined })
const size = { width: 1600, height: 900 }
const page = await browser.newPage({ viewport: size, recordVideo: { dir: work, size } })
const video = page.video()
const hold = (ms) => new Promise((done) => setTimeout(done, ms))
async function stop(id, ms) {
  await page.locator('main[data-scene="' + id + '"][data-ready=true]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  if (await page.locator('.error,.toast').count()) throw new Error('Playback issue at ' + id)
  await hold(ms)
}
async function visit(target, id, time = 1700) {
  const el = page.locator(target)
  await el.hover()
  await hold(350)
  await el.click()
  await page.mouse.move(100, 500)
  await stop(id, time)
}
try {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const path = join(root, url.pathname === '/' ? 'index.html' : url.pathname)
    if (url.hostname !== 'aster.test' || !path.startsWith(root) || !existsSync(path))
      return route.abort()
    return route.fulfill({ path })
  })
  await page.goto('https://aster.test/')
  await stop('exterior', 2400)
  await visit('.intro .primary', 'model', 1900)
  await visit('[data-pin=living]', 'living', 2000)
  for (const id of ['dining', 'kitchen', 'hall', 'bedroom', 'bathroom', 'bedroom'])
    await visit('.forward', id, id === 'hall' || id === 'bedroom' ? 1300 : 1600)
  await visit('.directions button:last-child', 'balcony')
  await visit('.mini-map', 'model')
  await visit('.back', 'exterior', 1800)
  await page.close()
  const source = await video.path()
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-ss',
    '0.42',
    '-i',
    source,
    '-vf',
    'fps=25',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '17',
    '-preset',
    'fast',
    '-an',
    '-movflags',
    '+faststart',
    file,
  ])
  console.log(file)
} finally {
  await browser.close()
  rmSync(work, { recursive: true, force: true })
}
