// Local-only conform for already reviewed source material. This never calls a generation service.
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const [source, out] = process.argv.slice(2)
if (!source || !out) throw new Error('Pass an input directory and a fresh review directory.')
const input = resolve(source),
  dest = resolve(out)
assert(
  input !== dest && existsSync(input) && !existsSync(dest),
  'Input must exist and output must be new',
)
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const plan = read('docs/higgsfield.json')
const p = read('src/aster.json')
const m = {
  property: p.id,
  version: 'candidate',
  approved: false,
  stills: {},
  films: {},
  ambient: null,
}
const conform = (args) =>
  execFileSync('ffmpeg', ['-n', '-hide_banner', '-loglevel', 'error', '-threads', '2', ...args], {
    stdio: 'inherit',
  })
for (const dir of ['stills', 'film']) mkdirSync(join(dest, dir), { recursive: true })
for (const f of plan.frames.filter((f) => f.role === 'stop')) {
  const src = join(input, f.output)
  if (!existsSync(src)) continue
  const a = { src: 'stills/' + f.output, mobile: 'stills/' + f.id + '-small.webp' }
  for (const [url, w] of [
    [a.src, 2048],
    [a.mobile, 1280],
  ]) {
    conform([
      '-i',
      src,
      '-vf',
      "scale=w='min(iw," + w + ")':h=-2:flags=lanczos",
      '-frames:v',
      '1',
      '-c:v',
      'libwebp',
      '-quality',
      '88',
      join(dest, url),
    ])
  }
  m.stills[f.id] = a
}
// Include a reverse only when it has been specifically selected for a local reverse pass.
const reverseFile = join(input, 'reverse.json')
const reverse = existsSync(reverseFile) ? read(reverseFile) : []
assert(
  Array.isArray(reverse) &&
    reverse.every((id) => plan.shots.some((s) => s.id === id && s.key === 'reverse-first')),
  'Invalid reverse request',
)
const sources = new Map()
for (const s of plan.shots) {
  const video = join(input, s.output)
  const inverse = join(input, s.end + '--' + s.start + '.mp4')
  const rev = !existsSync(video) && reverse.includes(s.id) && existsSync(inverse)
  if (!existsSync(video) && !rev) continue
  const file = rev ? inverse : video
  const duration = Number(
    execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file],
      { encoding: 'utf8' },
    ).trim(),
  )
  assert(duration > 0 && duration <= 12, 'Expected a short camera take ' + file)
  sources.set(s.id, { file, rev, factor: s.targetSeconds / duration })
}
function encode(id, parts) {
  if (!parts.every((k) => sources.has(k))) return
  const inputs = parts.map((k) => sources.get(k))
  const asset = { src: 'film/' + id + '.mp4', mobile: 'film/' + id + '-small.mp4' }
  for (const [url, w] of [
    [asset.src, 1920],
    [asset.mobile, 1280],
  ]) {
    const filters = inputs.map(
      ({ rev, factor }, i) =>
        '[' +
        i +
        ':v]' +
        (rev ? 'reverse,' : '') +
        'setpts=' +
        factor +
        '*(PTS-STARTPTS),fps=30,scale=' +
        w +
        ':' +
        (w * 9) / 16 +
        ':force_original_aspect_ratio=decrease,pad=' +
        w +
        ':' +
        (w * 9) / 16 +
        ':(ow-iw)/2:(oh-ih)/2,setsar=1[v' +
        i +
        ']',
    )
    const last = inputs.length > 1 ? '[joined]' : '[v0]'
    if (inputs.length > 1) filters.push('[v0][v1]concat=n=2:v=1:a=0[joined]')
    conform([
      ...inputs.flatMap((x) => ['-i', x.file]),
      '-filter_complex',
      filters.join(';'),
      '-map',
      last,
      '-an',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      w === 1920 ? '18' : '21',
      '-g',
      '30',
      '-movflags',
      '+faststart',
      join(dest, url),
    ])
  }
  return asset
}
for (const [id, s] of Object.entries(p.scenes))
  for (const next of s.links) {
    if (!m.stills[id] || !m.stills[next]) continue
    const key = id + '--' + next
    const parts =
      key === 'exterior--model'
        ? ['exterior--approach', 'approach--model']
        : key === 'model--exterior'
          ? ['model--approach', 'approach--exterior']
          : [key]
    const asset = encode(key, parts)
    if (asset) m.films[key] = asset
  }
if (m.stills.exterior) m.ambient = encode('exterior-loop', ['exterior-loop']) || null
writeFileSync(join(dest, 'media.json'), JSON.stringify(m, null, 2) + '\n')
console.log(
  'Candidate only. ' +
    Object.keys(m.stills).length +
    ' stops, ' +
    Object.keys(m.films).length +
    ' directed films. Review both sizes before integrating.',
)
