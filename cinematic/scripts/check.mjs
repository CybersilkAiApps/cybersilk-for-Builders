import { readFileSync, existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const load = (path) => JSON.parse(readFileSync(path, 'utf8'))
const p = load('src/aster.json'),
  m = load('public/media.json'),
  plan = load('docs/higgsfield.json')
const strict = process.argv.includes('--release') || m.approved
assert.equal(m.property, p.id)
assert.equal(plan.project, p.id)
const ids = Object.keys(p.scenes)
const routes = []
for (const id of ids) {
  const s = p.scenes[id]
  assert(s.name && s.camera.view && s.camera.lens > 0 && Object.keys(s.specs).length === 3, id)
  assert.equal(new Set(s.links).size, s.links.length)
  if (!['model', 'exterior'].includes(id)) {
    const [x, y] = s.region.point
    assert(x >= 0 && y >= 0 && x < p.mapSize[0] && y < p.mapSize[1], id + ' outside map')
    assert(s.hotspot.length === 2 && s.hotspot.every((n) => n > 0 && n < 100))
    assert(s.links.includes('model') && p.scenes.model.links.includes(id))
  }
  for (const end of s.links) {
    assert(end !== id && p.scenes[end]?.links.includes(id), 'Missing reverse ' + id + ' to ' + end)
    routes.push(id + '--' + end)
  }
}
const frames = plan.frames.map((a) => a.id),
  shots = plan.shots.map((a) => a.id)
assert.equal(new Set(frames).size, frames.length)
assert.equal(new Set(shots).size, shots.length)
for (const f of plan.frames) assert(f.prompt && f.references.every((name) => frames.includes(name)))
for (const s of plan.shots)
  assert(
    frames.includes(s.start) &&
      frames.includes(s.end) &&
      s.prompt &&
      s.references.every((k) => frames.includes(k)),
  )
for (const id of ids) assert(frames.includes(id), 'No frame prompt for ' + id)
for (const route of routes) {
  const parts =
    route === 'exterior--model'
      ? ['exterior--approach', 'approach--model']
      : route === 'model--exterior'
        ? ['model--approach', 'approach--exterior']
        : [route]
  for (const part of parts) assert(shots.includes(part), 'Missing shot ' + part)
}
assert(shots.includes('exterior-loop'))
for (const id of Object.keys(m.stills)) assert(ids.includes(id), 'Unrecognised frame ' + id)
for (const key of Object.keys(m.films)) assert(routes.includes(key), 'Unrecognised film ' + key)
const absent = []
const probe = (path) =>
  JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', path], {
      encoding: 'utf8',
    }),
  ).streams
function checkAsset(asset, id, video = false) {
  if (!asset?.src) {
    absent.push(id)
    return
  }
  for (const file of [asset.src, asset.mobile].filter(Boolean)) {
    const path = resolve('public', file)
    assert(
      path.startsWith(resolve('public') + sep) && existsSync(path),
      'File missing or outside public directory ' + file,
    )
    if (strict) {
      const streams = probe(path)
      const v = streams.find((s) => s.codec_type === 'video')
      assert(v && v.width > 0 && v.height > 0, 'Unreadable asset ' + file)
      if (video) {
        assert(
          v.codec_name === 'h264' && v.pix_fmt === 'yuv420p' && +v.duration > 0,
          'Require H.264 yuv420p ' + file,
        )
        assert(!streams.some((s) => s.codec_type === 'audio'), 'Remove audio ' + file)
      }
      if (id === 'model')
        assert(
          Math.abs(v.width / v.height - p.mapSize[0] / p.mapSize[1]) < 0.005,
          'Recalibrate mapSize and map targets',
        )
    }
  }
}
for (const id of ids) checkAsset(m.stills[id], id)
for (const id of routes) {
  const film = m.films[id]
  if (film)
    assert(
      id.split('--').every((k) => m.stills[k]?.src),
      'Film missing a resting frame ' + id,
    )
  checkAsset(film, id, true)
}
checkAsset(m.ambient, 'exterior-loop', true)
console.log(
  ids.length +
    ' stops, ' +
    routes.length +
    ' directed journeys, ' +
    frames.length +
    ' frame prompts, ' +
    shots.length +
    ' shot prompts',
)
if (absent.length)
  console.log('Pending release media (' + absent.length + ')\n' + absent.join(', '))
if (strict) {
  if (absent.length || m.approved !== true) {
    console.error('Release held for media and editorial review.')
    process.exitCode = 1
  } else
    console.log(
      'Release inventory complete. Verify physical devices and continuity before distribution.',
    )
}
