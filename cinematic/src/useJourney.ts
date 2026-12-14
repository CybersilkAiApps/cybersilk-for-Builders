import { useCallback, useEffect, useRef, useState } from 'react'
import { assetUrl, hashId, light, valid, type Experience } from './property'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
const deadline = 12000

// Never discard the previous complete still until its replacement has decoded.
function decode(src: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const image = new Image()
    let done = false
    function finish(ok: boolean) {
      if (done) return
      done = true
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      image.onload = image.onerror = null
      if (ok) resolve()
      else {
        image.removeAttribute('src')
        reject(new Error('Cannot load ' + src))
      }
    }
    function cancel() {
      finish(false)
    }
    const timer = window.setTimeout(cancel, deadline)
    signal.addEventListener('abort', cancel, { once: true })
    image.onload = () =>
      image.decode
        ? image.decode().then(
            () => finish(true),
            () => finish(image.naturalWidth > 0),
          )
        : finish(true)
    image.onerror = cancel
    image.src = src
  })
}

type Move = { id: string; controller: AbortController; skip?: () => void }
type Failure = { id: string; history: boolean }
type View = {
  id: string
  src: string
  loading: string
  playing: boolean
  failure?: Failure
  warning?: string
}

export function useJourney(experience: Experience) {
  const { scenes } = experience
  const filmLayer = useRef<HTMLDivElement>(null)
  const current = useRef('')
  const move = useRef<Move | null>(null)
  const [view, setView] = useState<View>({
    id: hashId(),
    src: '',
    loading: hashId(),
    playing: false,
  })
  const [reduced, setReduced] = useState(motion.matches)
  const [revision, setRevision] = useState(0)
  const navigate = useCallback(
    (id: string, historyMove = false) => {
      if (!valid(id)) return
      const from = current.current
      if (
        !historyMove &&
        (move.current || id === from || (from && !scenes[from].links.includes(id)))
      )
        return
      move.current?.controller.abort()
      const token: Move = { id, controller: new AbortController() }
      move.current = token
      const { signal } = token.controller
      const dest = scenes[id]
      const src = assetUrl(dest.start)
      setView((old) => ({
        ...old,
        loading: id,
        playing: false,
        failure: undefined,
        warning: undefined,
      }))
      const film = scenes[from]?.transitions[id]
      // Synchronous play during the initiating gesture is important on iOS.
      const journey =
        film && !motion.matches && !light() && filmLayer.current
          ? play(
              filmLayer.current,
              assetUrl(film),
              token,
              from,
              scenes[from].camera.focus,
              dest.camera.focus,
              () => setView((old) => ({ ...old, playing: true })),
            )
          : Promise.resolve('')
      Promise.all([decode(src, signal), journey])
        .then(([, warning]) => {
          if (signal.aborted || move.current !== token) return
          move.current = null
          current.current = id
          if (!historyMove && location.hash !== '#' + id) history.pushState(null, '', '#' + id)
          else if (historyMove && hashId() !== id) history.replaceState(null, '', '#' + id)
          setView({ id, src, playing: false, loading: '', warning })
          setRevision((n) => n + 1)
          // Retain the last decoded film frame through the React paint.
          requestAnimationFrame(() => requestAnimationFrame(() => token.controller.abort()))
        })
        .catch(() => {
          if (signal.aborted || move.current !== token) return
          move.current = null
          token.controller.abort()
          if (from && historyMove) history.replaceState(null, '', '#' + from)
          setView((old) => ({
            ...old,
            loading: '',
            playing: false,
            failure: { id, history: historyMove },
          }))
        })
    },
    [scenes],
  )

  useEffect(() => {
    const route = () => navigate(hashId(), true)
    const change = () => {
      setReduced(motion.matches)
      if (motion.matches) move.current?.skip?.()
    }
    route()
    window.addEventListener('hashchange', route)
    motion.addEventListener('change', change)
    return () => {
      move.current?.controller.abort()
      window.removeEventListener('hashchange', route)
      motion.removeEventListener('change', change)
    }
  }, [navigate])

  useEffect(() => {
    if (view.loading || !view.src || light() || view.failure) return
    const s = scenes[view.id]
    const cache: HTMLImageElement[] = []
    let pre: HTMLVideoElement | undefined
    const timer = window.setTimeout(() => {
      for (const id of s.links.slice(0, innerWidth < 800 ? 2 : 4)) {
        const img = new Image()
        img.fetchPriority = 'low'
        img.src = assetUrl(scenes[id].start)
        cache.push(img)
      }
      const first = s.transitions[s.links[0]]
      if (!reduced && first) {
        pre = document.createElement('video')
        pre.preload = 'metadata'
        pre.muted = true
        pre.playsInline = true
        pre.src = assetUrl(first)
      }
    }, 250)
    return () => {
      clearTimeout(timer)
      if (pre) {
        pre.removeAttribute('src')
        pre.load()
      }
    }
  }, [view, scenes, reduced])

  return {
    view,
    navigate,
    filmLayer,
    reduced,
    revision,
    skip: () => move.current?.skip?.(),
    retry: () => {
      if (view.failure) navigate(view.failure.id, view.failure.history)
    },
    dismiss: () => setView((v) => ({ ...v, warning: undefined, failure: undefined })),
  }
}

// A fresh element owns each trip. Events from a cancelled film cannot finish its successor.
function play(
  layer: HTMLElement,
  src: string,
  token: Move,
  from: string,
  x0: number,
  x1: number,
  onStart: () => void,
) {
  return new Promise<string>((resolve) => {
    const el = document.createElement('video')
    let finished = false,
      raf = 0
    let watchdog = window.setTimeout(() => finish(true), 8000)
    const { signal } = token.controller
    const finish = (failed = false, hide = false) => {
      if (finished) return
      finished = true
      cancelAnimationFrame(raf)
      clearTimeout(watchdog)
      el.pause()
      if (failed || hide) el.remove()
      if (failed) console.warn('[Aster] Film unavailable', src)
      resolve(failed ? 'Film unavailable. Opened the destination view.' : '')
    }
    token.skip = () => finish(false, true)
    signal.addEventListener(
      'abort',
      () => {
        finish(false, true)
        el.remove()
        el.removeAttribute('src')
        el.load()
      },
      { once: true },
    )
    const tick = () => {
      if (finished) return
      const t =
        Number.isFinite(el.duration) && el.duration > 0
          ? Math.min(el.currentTime / el.duration, 1)
          : 0
      const f = t * t * (3 - 2 * t)
      el.style.objectPosition = x0 + (x1 - x0) * f + '% 50%'
      if (from === 'model' || token.id === 'model') {
        // Align the contained model end of a 16:9 master with its resting rectangle.
        const edge = from === 'model' ? f : 1 - f
        const model = document.querySelector<HTMLElement>('[data-model-box]')
        if (model) {
          const w = model.offsetWidth,
            h = model.offsetHeight
          const ratio = el.videoWidth / el.videoHeight || w / h
          const width = Math.min(w, h * ratio)
          const height = width / ratio
          const mid = model.getBoundingClientRect()
          el.style.transform =
            'translate(' +
            (mid.x + w / 2 - layer.clientWidth / 2) * (1 - edge) +
            'px,' +
            (mid.y + h / 2 - layer.clientHeight / 2) * (1 - edge) +
            'px)'
          el.style.width = width + (layer.clientWidth - width) * edge + 'px'
          el.style.height = height + (layer.clientHeight - height) * edge + 'px'
        }
      }
      raf = requestAnimationFrame(tick)
    }
    el.muted = true
    el.defaultMuted = true
    el.playsInline = true
    el.preload = 'auto'
    el.addEventListener('playing', () => {
      if (finished || signal.aborted) return
      clearTimeout(watchdog)
      watchdog = window.setTimeout(
        () => finish(true),
        Math.min(25000, Math.max(10000, (el.duration || 6) * 1000 + 5000)),
      )
      cancelAnimationFrame(raf)
      tick()
      el.style.visibility = 'visible'
      onStart()
    })
    el.addEventListener('error', () => finish(true), { once: true })
    el.addEventListener('ended', () => finish(), { once: true })
    layer.replaceChildren(el)
    el.src = src
    el.play().catch(() => finish(true))
  })
}
