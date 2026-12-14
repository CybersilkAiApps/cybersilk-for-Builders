import config from './aster.json'
import { review } from './review'

export type Asset = { src: string; mobile?: string }
export type Media = {
  property: string
  version: string
  approved: boolean
  stills: Record<string, Asset>
  films: Record<string, Asset>
  ambient: Asset | null
}
export type Scene = {
  id: string
  name: string
  title: string
  emphasis?: string
  description: string
  camera: { view: string; lens: number; focus: number; eye?: number }
  specs: Record<string, string>
  links: string[]
  region?: { point: number[]; polygon: string }
  hotspot?: number[]
  start: Asset
  end: Asset
  transitions: Record<string, Asset | undefined>
}

export const property = config
export const roomIds = Object.keys(config.scenes).filter(
  (id) => !['model', 'exterior'].includes(id),
)
export const valid = (id: string) => Object.hasOwn(config.scenes, id)
export const hashId = () => {
  const id = location.hash.slice(1)
  return valid(id) ? id : 'exterior'
}
export const light = () => {
  const n = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  return !!n.connection?.saveData || /2g/.test(n.connection?.effectiveType || '')
}
export const assetUrl = (a: Asset) =>
  (light() || innerWidth <= 800) && a.mobile ? a.mobile : a.src

export function assemble(media: Media) {
  if (media.property !== config.id || !media.stills || !media.films)
    throw new Error('Incompatible release')
  const scenes: Record<string, Scene> = {}
  const missing: string[] = []
  for (const [id, s] of Object.entries(config.scenes)) {
    const poster = media.stills[id] || review[id]
    if (!media.stills[id]?.src) missing.push('stills/' + id + '.webp')
    const transitions: Scene['transitions'] = {}
    for (const dest of s.links) {
      const key = id + '--' + dest
      const film = media.films[key]
      if (!film?.src || !media.stills[id]?.src || !media.stills[dest]?.src) {
        missing.push('film/' + key + '.mp4')
      } else transitions[dest] = film
    }
    // A stop has one calibrated resting viewpoint. Both directions use that same frame.
    scenes[id] = { ...s, id, start: poster, end: poster, transitions }
  }
  if (!media.ambient?.src) missing.push('film/exterior-loop.mp4')
  if (media.approved && missing.length) throw new Error('Incomplete approved release')
  if (missing.length) console.info('[Aster] Awaiting approved media', missing)
  return {
    scenes,
    missing,
    approved: media.approved === true && !missing.length,
    ambient: media.stills.exterior && media.ambient?.src ? media.ambient : null,
  }
}
export type Experience = ReturnType<typeof assemble>
