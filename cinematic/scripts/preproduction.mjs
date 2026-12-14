// Offline authoring only. No credential, HTTP call, media upload or charge.
import { readFileSync, writeFileSync } from 'node:fs'
const p = JSON.parse(readFileSync('src/aster.json', 'utf8'))
const frames = [],
  shots = []
const design = [
  'Aster 18.01, fictional coastal penthouse at Port Melbourne, Australia. Original architectural photography, full-bleed 16:9, natural highlight roll-off, clean level verticals, fine believable material grain, restrained contrast. No people, lettering, graphics, interface, watermarks or logos.',
  'Lock the southern bay elevation, champagne-bronze mullions on 1.5 m centres, deep curved travertine slab, slender bronze fins, one potted olive and glass balustrade. Low distant shore on a level horizon, open bay south, no invented nearby towers.',
  'One 180 m² interior plus a 34 m² southern terrace. Living southeast, dining immediately west, kitchen north of table with a passage on its east. Passage turns west to southwest primary bedroom. Its dressing area leads north to the en suite. Living and suite have separate terrace sliders. Two secondary bedrooms and a shared bathroom stay on the north side.',
  'Keep 3.1 m ceilings, 2.8 m hall soffit, smoked white oak plank in dry rooms, cream plaster, dark walnut joinery, pale vein-cut stone, honed stone wet areas, blackened bronze hardware, no changes of finish across shots.',
].join(' ')
const light =
  'Late blue hour. Soft apricot afterglow in the west, muted slate-blue bay, warm 2700 K lamps. Lock white balance, sun direction and the outside view.'
const brief = {
  model:
    'Entire roofless furnished apartment seen as a crafted architectural maquette suspended on a seamless pale warm-grey studio field, high oblique view, parallel walls, soft contact shadow, no vignette. Leave 6% clear all around. Show cream L sofa facing a bookmatched stone fireplace, two armchairs, oval walnut table and eight chairs, four stools at a 3.2 m waterfall island, linen king bed, double vanity, freestanding bath, olive and recessed terrace dining. Reveal every doorway and all seven navigation targets. No labels or compass.',
  living:
    'Frame the ivory L sofa in the lower third, stone hearth at right, paired saddle chairs on an oatmeal rug and a low square travertine table. Keep the walnut dining table visible to the left. South glazing reveals the olive and water. Preserve the breathing space above the card area at lower left.',
  dining:
    'Hero the exact eight-seat oval walnut table under a suspended bronze line pendant. One matte ivory vase with olive stems. Keep the glazing and olive to the south, island and four tan counter stools to the north. Show the same cabinetry reveal as the living-room view.',
  kitchen:
    'A 3.2 m honed cream waterfall island with four cognac stools, dark bronze tap, concealed flush walnut pantry wall, uninterrupted planks, gap into hall on camera right. Keep the table edge in the foreground. Do not introduce a second kitchen or island.',
  hall: 'Axial view along the 1.5 m wide corridor. Low walnut console and single rust-coloured abstract work on the right, soft recessed wall wash. A flush open portal to the main bedroom at the far end, glimpse of linen headboard beyond. Avoid a mirror at the end.',
  bedroom:
    'Low king bed with oatmeal upholstered headboard, two walnut shelves and two frosted globe lamps. Matte ivory linen, one rust throw. Full-height bay-side curtains and open bronze terrace slider on left. Dressing passage on right leads only to the en suite.',
  bathroom:
    'Warm vein-cut travertine floor and walls, double basin oak vanity with a single backlit rectangular mirror, one oval freestanding bath to the left, satin bronze spout. No ocean-facing door here. Keep an unobstructed entrance through the dressing portal.',
  balcony:
    'A protected stone terrace outside the two open sliders. One potted olive at the curved southeast parapet, low ivory chairs and the same walnut outdoor dining set. Look along the bronze frames and uninterrupted clear glass balustrade to the bay. Never show a garden at ground level.',
  exterior:
    'Entire slender 18-storey residential tower, roof visible, signature rounded southeast edge and warm recessed top-floor living bay. Compose at 64% of frame width with a readable silhouette, quiet dark water and sky on left third for live type. Level 18 is the penthouse. No number painted on the glass.',
  approach:
    'Close view from three metres off the level 18 terrace, glass guard bottom third, open living slider and ivory L sofa precisely centred. Match the final tower bay and interior reference, olive on camera right. Leave the camera path through the opening clear. Straight-on, 32 mm lens.',
}
const order = [
  'model',
  'living',
  'dining',
  'kitchen',
  'hall',
  'bedroom',
  'bathroom',
  'balcony',
  'exterior',
  'approach',
]
const refs = {
  model: [],
  living: ['model'],
  dining: ['model', 'living'],
  kitchen: ['model', 'dining'],
  hall: ['model', 'kitchen'],
  bedroom: ['model', 'hall'],
  bathroom: ['model', 'bedroom'],
  balcony: ['model', 'living', 'bedroom'],
  exterior: ['model', 'balcony'],
  approach: ['exterior', 'living', 'balcony'],
}
function frame(id, day = false) {
  const cam = p.scenes[id]?.camera
  const camera = cam
    ? [cam.view, cam.lens + ' mm equivalent.', cam.eye ? 'Eye ' + cam.eye + ' m.' : ''].join(' ')
    : ''
  const name = id + (day ? '-day' : '')
  const time = day
    ? 'Alternative only. Soft midday with light cloud and neutral daylight. Preserve all object placements, lens and framing of the approved evening original.'
    : light
  frames.push({
    id: name,
    role: day ? 'optional' : id === 'approach' ? 'splice' : 'stop',
    references: day ? [id, ...refs[id]] : refs[id],
    output: name + '.webp',
    prompt: [
      design,
      time,
      brief[id],
      camera,
      'Treat every supplied approved reference as a geometry and material constraint. Never mirror the layout.',
    ].join(' '),
  })
}
for (const id of order) frame(id)
for (const id of ['exterior', 'living', 'balcony']) frame(id, true)

function shot(start, end, move, targetSeconds, derived = false) {
  const id = start === end ? 'exterior-loop' : start + '--' + end
  const references = [
    ...new Set(['model', start === 'exterior' || end === 'exterior' ? 'balcony' : 'living']),
  ].filter((k) => k !== start && k !== end)
  const key = derived ? 'reverse-first' : 'generate'
  const guide =
    'One continuous stabilised architectural camera take. Start exactly at supplied ' +
    start +
    '.webp and finish exactly at ' +
    end +
    '.webp. Keep endpoints steady and use smooth acceleration and braking, no editorial cuts, dissolve, lens pumping, wall collisions, furniture interpolation, texture crawling or exposure steps. Keep openings fixed. Only the specified cutaway reveal may remove roof or façade. No people, text, logos, sound or graphics.'
  shots.push({
    id,
    key,
    start,
    end,
    references,
    generateSeconds: 4,
    targetSeconds,
    output: id + '.mp4',
    prompt: [guide, move, light, design].join(' '),
  })
}
function pair(a, b, forward, back, seconds, backSeconds = seconds) {
  shot(a, b, forward, seconds)
  shot(b, a, back, backSeconds, true)
}
shot(
  'exterior',
  'exterior',
  'Hold the level-18 penthouse steady within its centre-right framing. A nearly imperceptible lateral camera drift eases home. Reflected lights ripple gently in the bay. Perfect loop with no directional jump.',
  4,
)
pair(
  'exterior',
  'approach',
  'Drive offshore toward the warm level-18 opening, a restrained rise following the bronze fins, then settle parallel to the glass beyond the guard. Keep the same tower silhouette and do not enter a different floor.',
  'Ease back out over the water from the open penthouse terrace, restoring the precise 18-storey silhouette and quiet left sky of the title frame.',
  1.4,
  1.6,
)
pair(
  'approach',
  'model',
  'Cross the open living slider, pass the olive without clipping it, then crane up and out as the roof and near façade separate cleanly to reveal the furnished model on the studio field. Preserve the bed and island positions.',
  'Descend from the model to the south living edge as the roof, window frame and harbour context return. Ease backwards through the open slider to the balcony approach frame.',
  1.45,
)
const paths = {
  living: [
    'the lounge rug between the two chairs and the L sofa',
    'the limestone hearth on the right and the dining table on the left',
  ],
  dining: [
    'the free side of the oval table, clear of the pendant',
    'the vase and eight chairs, with the island visible beyond',
  ],
  kitchen: [
    'the passage in front of the island, on the stool side',
    'the stone waterfall edge, four stools and hall opening to the right',
  ],
  hall: [
    'the clear end of the gallery nearest the kitchen',
    'the lit abstract work and open bedroom door',
  ],
  bedroom: [
    'the foot of the main bed, clear of both bedside lights',
    'the headboard between two globe lamps, south balcony left',
  ],
  bathroom: [
    'the dressing threshold just inside the en suite',
    'the backlit double vanity and tub on the left',
  ],
  balcony: [
    'the clear strip of stone outside the bedroom slider',
    'the olive, dining set and south guard, maintaining the horizon',
  ],
}
for (const [id, [target, anchor]] of Object.entries(paths)) {
  pair(
    'model',
    id,
    'Select ' +
      target +
      '. Rotate no more than a quarter turn in plan as the lens descends into that exact space. Reintroduce ceiling and context outside the camera path, level at 1.53 m and settle on ' +
      anchor +
      '.',
    'Begin with ' +
      anchor +
      '. Move backwards to ' +
      target +
      '. Lift smoothly as the roof retracts, keep near furniture fixed, then orbit out to the exact furnished overview. Do not fly through an adjoining wall.',
    2.05,
    2.2,
  )
}
pair(
  'living',
  'dining',
  'Truck west across the seating edge, panning with the window mullions. Let the oval table enter from the left and finish beside the vase.',
  'Arc from the vase along the glass, east toward the cream sectional, keeping the hearth stationary on the far wall.',
  1.55,
)
pair(
  'dining',
  'kitchen',
  'Pivot north past the end chair and push to the island. Keep the pendant above the sight line.',
  'Back away from the island, turn west at the table edge. Land with the vase just off centre and all chairs unchanged.',
  1.25,
)
pair(
  'kitchen',
  'hall',
  'Glide right around the island corner and pass the pantry reveal. Let the walnut jamb briefly occlude the side, turning west to the lit gallery.',
  'Return along the corridor, pivot around the pantry jamb into the kitchen and coast back to face the four stools.',
  1.9,
)
pair(
  'hall',
  'bedroom',
  'Follow the console to the open suite doorway, pass the timber jamb and drift to the foot of the bed, balcony on the left.',
  'Back through the actual suite doorway, track along the gallery and restore the axial view of the console and bedroom door.',
  2.15,
)
pair(
  'bedroom',
  'bathroom',
  'Turn right along the foot of the bed, track through the dressing portal, reveal the tub and settle facing the illuminated vanity.',
  'Retreat from the vanity through the dressing opening, turn at the bedside lamp, then settle at the foot of the bed. No wall crossing.',
  1.8,
)
pair(
  'bedroom',
  'balcony',
  'Pivot left and move through the open south slider to the stone terrace. Turn east along the glass guard, with water at the right.',
  'Travel west along the terrace to the open bedroom slider. Turn inside past the sheer curtain and settle on the headboard.',
  1.95,
)
pair(
  'balcony',
  'living',
  'Follow the stone terrace east past the dining chairs, turn left through the open living slider and stabilise above the rug facing the fireplace.',
  'Back away through the living slider without crossing the guard, retreat to the bedroom opening and turn east to frame the olive and bay.',
  2.1,
)

const costs = { still2k: 2, film480: 12, film720: 28, film1080: 64 }
const build = {
  project: p.id,
  stage: 'Preproduction only',
  quoteDate: '2026-12-15 Australia/Melbourne',
  still: {
    model: 'gpt_image_2_6',
    aspect_ratio: '16:9',
    resolution: '2k',
    quality: 'high',
    count: 1,
  },
  video: {
    model: 'seedance_2_5',
    mode: 'omni_reference',
    aspect_ratio: '16:9',
    duration: 4,
    generate_audio: false,
    count: 1,
    resolution: '720p',
  },
  estimatedCredits: costs,
  frames,
  shots,
}
writeFileSync('docs/higgsfield.json', JSON.stringify(build, null, 2) + '\n')
const notes = [
  '# Aster production book',
  '',
  'All shots are awaiting approval. The identifiers below are planned filenames. No generation jobs were submitted.',
  '',
  'Use the [budget and continuity checklist](budget.md) before rendering. The [machine-readable manifest](higgsfield.json) contains full copy-ready prompts including shared locks. This book splits out the common prompt to keep each individual camera instruction readable.',
  '',
  '## Architectural lock',
  '',
  design,
  '',
  light,
  '',
  '## Approved frames first',
  '',
  'Use GPT Image 2.6, high, 2K, 16:9. Append the architecture and lighting lock to each frame request. Sign off the maquette and match every later frame to that approved master. The interim review photos are deliberately excluded.',
  '',
]
for (const f of frames) {
  notes.push(
    '### ' + f.output + ' · ' + f.role,
    '',
    'Reference frames — ' + (f.references.join(', ') || 'none, this is the first master') + '.',
    '',
    f.prompt.replace(design + ' ', '').replace(light + ' ', ''),
    '',
  )
}
notes.push(
  '## Camera masters',
  '',
  'Use Seedance 2.5 in omni-reference mode. Supply the named stills in the exact start_image and end_image slots. Use the remaining named images as references, never as additional stops. Generate four seconds with sound off. Retiming is editorial, not a lower quoted duration. The reverse instructions apply only when the local reverse fails review.',
  '',
)
for (const s of shots) {
  notes.push(
    '### ' + s.output + ' · ' + (s.key === 'generate' ? 'Original' : 'Reverse first'),
    '',
    'From ' +
      s.start +
      ' → ' +
      s.end +
      '. Reference ' +
      s.references.join(', ') +
      '. Target edit ' +
      s.targetSeconds +
      ' s.',
    '',
    s.prompt.split('No people, text, logos, sound or graphics. ')[1].split(light)[0].trim(),
    '',
  )
}
writeFileSync('docs/production.md', notes.join('\n').trimEnd() + '\n')
console.log(frames.length + ' frame prompts and ' + shots.length + ' shot prompts')
