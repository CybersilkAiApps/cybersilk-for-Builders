import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { property as p, roomIds, light, assetUrl, type Scene, type Experience } from './property'
import { useJourney } from './useJourney'
import { Icon, Mark } from './icons'

type Go = (id: string) => void
type Panel = 'about' | 'rooms' | 'share' | 'review'
const specs = p.scenes.exterior.specs
const pageUrl = () => new URL(location.href).toString()

function Facts() {
  return (
    <ul className="facts" aria-label="Residence specifications">
      <li>
        <Icon name="bedroom" />
        {specs.Bedrooms} bedrooms
      </li>
      <li>
        <Icon name="bath" />
        {specs.Bathrooms} bathrooms
      </li>
      <li>
        <Icon name="area" size={17} />
        {specs['Total area']}
      </li>
    </ul>
  )
}
function Overview({ go, detail }: { go: Go; detail: () => void }) {
  return (
    <>
      <section className="intro" aria-label="Development introduction">
        <p className="eyebrow reveal">
          <i />
          {p.location}
        </p>
        <h1 className="reveal">
          {p.scenes.exterior.title}
          <br />
          <em>{p.scenes.exterior.emphasis}</em>
        </h1>
        <div className="reveal">
          <Facts />
        </div>
        <div className="reveal">
          <button className="primary" onClick={() => go('model')}>
            <Icon name="model" size={21} />
            Explore residence
          </button>
        </div>
      </section>
      <button
        className="level reveal"
        style={
          {
            '--floor-y': p.scenes.exterior.hotspot[1] + '%',
            '--floor-x': p.scenes.exterior.hotspot[0] + '%',
          } as React.CSSProperties
        }
        onClick={detail}
        aria-label="View residence details"
      >
        <span className="reticle">
          <b />
        </span>
        <span className="leader" />
        <span className="level-title">
          <small>Level {p.level}</small>
          <strong>Residence {p.number}</strong>
        </span>
      </button>
    </>
  )
}

function MapTargets({ scenes, go }: { scenes: Experience['scenes']; go: Go }) {
  const [hover, setHover] = useState('')
  const [w, h] = p.mapSize
  return (
    <>
      <svg className="regions" viewBox={'0 0 ' + w + ' ' + h} aria-hidden="true">
        {roomIds.map((id) => (
          <polygon
            key={id}
            points={scenes[id].region!.polygon}
            data-region={id}
            className={hover === id ? 'selected' : ''}
            onClick={() => go(id)}
            onPointerEnter={() => setHover(id)}
            onPointerLeave={() => setHover('')}
          />
        ))}
      </svg>
      {roomIds.map((id) => {
        const [x, y] = scenes[id].region!.point
        return (
          <button
            key={id}
            data-pin={id}
            aria-label={'Enter ' + scenes[id].name}
            className={'pin ' + (hover === id ? 'active' : '')}
            style={{ left: (100 * x) / w + '%', top: (100 * y) / h + '%' }}
            onFocus={() => setHover(id)}
            onBlur={() => setHover('')}
            onPointerEnter={() => setHover(id)}
            onPointerLeave={() => setHover('')}
            onClick={() => go(id)}
          >
            <span className="pin-mark">
              <Icon name="plus" size={16} />
            </span>
            <span className="pin-name">{scenes[id].name}</span>
          </button>
        )
      })}
    </>
  )
}
function Information({ s }: { s: Scene }) {
  const [open, setOpen] = useState(true)
  return (
    <section
      className={'info reveal ' + (open ? '' : 'compact')}
      aria-label={s.name + ' specifications'}
    >
      <button className="card-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span>{s.name}</span>
        <Icon name={open ? 'minus' : 'plus'} size={16} />
      </button>
      {open && (
        <div className="info-content">
          <h1>{s.title}</h1>
          <p>{s.description}</p>
          <dl>
            {Object.entries(s.specs).map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}

function Interior({ s, experience, go }: { s: Scene; experience: Experience; go: Go }) {
  const { scenes } = experience
  const [next, prev, other] = s.links.filter((id) => id !== 'model')
  const [x, y] = s.hotspot!
  // The stop is object-fit:cover. Anchor to the source plate, then keep the control in reach.
  const anchor = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const plate = document.querySelector<HTMLImageElement>('img.plate')
    if (!plate || !anchor.current) return
    function position() {
      if (!plate || !anchor.current || !plate.naturalWidth) return
      const w = plate.clientWidth,
        h = plate.clientHeight
      const scale = Math.max(w / plate.naturalWidth, h / plate.naturalHeight)
      const actualW = plate.naturalWidth * scale,
        actualH = plate.naturalHeight * scale
      const cx = (actualW * x) / 100 - ((actualW - w) * s.camera.focus) / 100
      const cy = (actualH * y) / 100 - (actualH - h) / 2
      anchor.current.style.left = Math.min(w - 92, Math.max(92, cx)) + 'px'
      anchor.current.style.top = Math.min(h * 0.54, Math.max(h * 0.28, cy)) + 'px'
    }
    const observer = new ResizeObserver(position)
    observer.observe(plate)
    plate.addEventListener('load', position)
    position()
    return () => {
      observer.disconnect()
      plate.removeEventListener('load', position)
    }
  }, [s, x, y])
  return (
    <>
      <button
        ref={anchor}
        className="forward reveal"
        style={{ left: x + '%', top: y + '%' }}
        aria-label={'Go to ' + scenes[next].name}
        onClick={() => go(next)}
      >
        <span className="reticle">
          <Icon name="up" size={18} />
        </span>
        <span className="target-name">{scenes[next].name}</span>
      </button>
      <Information s={s} />
      <div className="locator reveal">
        <button className="mini-map" onClick={() => go('model')} aria-label="Return to dollhouse">
          <span>
            <img src={assetUrl(scenes.model.start)} alt="" />
            <b
              style={{
                left: (100 * s.region!.point[0]) / p.mapSize[0] + '%',
                top: (100 * s.region!.point[1]) / p.mapSize[1] + '%',
              }}
            />
          </span>
          <span>Residence view</span>
        </button>
        <div className="directions">
          {prev && (
            <button
              aria-label={'Visit ' + scenes[prev].name}
              title={scenes[prev].name}
              onClick={() => go(prev)}
            >
              <Icon name="left" size={16} />
              {scenes[prev].name}
            </button>
          )}
          {other && (
            <button aria-label={'Go to ' + scenes[other].name} onClick={() => go(other)}>
              {scenes[other].name}
              <Icon name="right" size={16} />
            </button>
          )}
        </div>
      </div>
    </>
  )
}

export default function App({ experience }: { experience: Experience }) {
  const { view, navigate, filmLayer, reduced, revision, skip, retry, dismiss } =
    useJourney(experience)
  const { scenes, approved, missing } = experience
  const s = scenes[view.id]
  const exterior = s.id === 'exterior',
    model = s.id === 'model'
  const busy = !!view.loading
  const back = exterior ? '' : model ? 'exterior' : 'model'
  const [panel, setPanel] = useState<Panel | null>(null)
  const [full, setFull] = useState(false)
  const [notice, setNotice] = useState('')
  const [ambientFailed, setAmbientFailed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const ui = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const touch = useRef<[number, number] | null>(null)
  const go: Go = (id) => navigate(id)
  const close = () => {
    dialog.current?.close()
    setPanel(null)
  }
  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal()
  }, [panel])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2800)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    return () => document.removeEventListener('fullscreenchange', onFull)
  }, [])
  useLayoutEffect(() => {
    if (!view.src) return
    close()
    main.current?.focus({ preventScroll: true })
    if (reduced || !ui.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.reveal',
        { opacity: 0, y: 9 },
        {
          opacity: 1,
          y: 0,
          duration: 0.44,
          stagger: 0.047,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
        },
      )
    }, ui)
    return () => ctx.revert()
  }, [revision, reduced])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (panel || dialog.current?.open || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (busy) {
        if (e.key === 'Escape') skip()
        return
      }
      const index = Number(e.key) - 1
      const active = (document.activeElement as HTMLElement)?.dataset.pin
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && model) {
        const dir = e.key === 'ArrowLeft' ? -1 : 1
        const next = active ? (roomIds.indexOf(active) + dir + roomIds.length) % roomIds.length : 0
        document.querySelector<HTMLButtonElement>('[data-pin="' + roomIds[next] + '"]')?.focus()
        e.preventDefault()
        return
      }
      if (e.target instanceof HTMLButtonElement && e.key === 'Enter') return
      if (e.key === 'Escape' && back) go(back)
      else if (model && roomIds[index]) go(roomIds[index])
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') go(s.links[0])
      else if (e.key === 'ArrowDown' && back) go(back)
      else if (e.key === 'ArrowLeft' && !exterior)
        go(s.links[1] === 'model' ? s.links[0] : s.links[1])
      else if (e.key === 'Enter' && e.target === main.current) go(s.links[0])
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  async function share() {
    const url = pageUrl()
    try {
      if (navigator.share) {
        await navigator.share({ title: p.brand + ' · ' + s.name, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setNotice('Scene link copied')
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setPanel('share')
    }
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setNotice('Full screen is unavailable in this browser.')
    }
  }
  const ambient = exterior && !busy && !reduced && !light() && !ambientFailed && experience.ambient
  return (
    <main
      ref={main}
      tabIndex={-1}
      className={exterior ? 'exterior' : model ? 'model' : 'interior'}
      data-cutaway={experience.missing.includes('stills/model.webp') ? 'study' : 'daylight'}
      data-scene={s.id}
      data-ready={!!view.src && !busy}
      aria-busy={busy}
      aria-label={p.brand + ' · ' + s.name}
      onTouchStart={(e) => {
        touch.current = null
        if (
          busy ||
          panel ||
          model ||
          e.touches.length !== 1 ||
          (e.target as HTMLElement).closest('button,dialog')
        )
          return
        touch.current = [e.touches[0].clientX, e.touches[0].clientY]
      }}
      onTouchCancel={() => {
        touch.current = null
      }}
      onTouchEnd={(e) => {
        if (!touch.current || busy || panel || model) return
        const [x, y] = touch.current
        touch.current = null
        const dx = e.changedTouches[0].clientX - x,
          dy = e.changedTouches[0].clientY - y
        if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.55) {
          if (dx < 0) go(s.links[0])
          else if (!exterior) go(s.links[1] === 'model' ? s.links[0] : s.links[1])
        }
      }}
    >
      {view.src && !model && (
        <img
          className="plate"
          src={view.src}
          style={{ objectPosition: s.camera.focus + '% 50%' }}
          alt={s.name}
          draggable="false"
        />
      )}
      {ambient && (
        <video
          className="plate"
          style={{ objectPosition: s.camera.focus + '% 50%' }}
          src={assetUrl(ambient)}
          muted
          autoPlay
          playsInline
          loop
          onError={() => {
            setAmbientFailed(true)
            setNotice('Exterior film unavailable. Showing the still.')
          }}
        />
      )}
      <div className="shade" />
      <div
        data-model-box
        className="model-box"
        style={{ '--ratio': p.mapSize[0] / p.mapSize[1] } as React.CSSProperties}
      >
        {model && view.src && (
          <>
            <img src={view.src} alt="Furnished cutaway of the residence" draggable="false" />
            {!busy && <MapTargets scenes={scenes} go={go} />}
          </>
        )}
      </div>
      <div ref={filmLayer} className="flight" aria-hidden="true" />
      {view.src && (
        <div className={'ui ' + (busy ? 'travelling' : '')} ref={ui} inert={busy}>
          <header>
            {exterior ? (
              <div className="wordmark">
                <Mark />
                <div>
                  {p.brand}
                  <small>{p.collection}</small>
                </div>
              </div>
            ) : (
              <button className="glass back" onClick={() => go(back)}>
                <Icon name="left" size={16} />
                {model ? 'Exterior' : 'Residence'}
              </button>
            )}
            {!exterior && (
              <button className="identity" onClick={() => setPanel('about')}>
                {p.brand} <i /> {p.number}
              </button>
            )}
            <nav aria-label="View controls">
              {model ? (
                <button className="glass rooms" onClick={() => setPanel('rooms')}>
                  <Icon name="rooms" size={18} />
                  Rooms
                </button>
              ) : (
                <button
                  aria-label="Residence details"
                  className="glass details"
                  onClick={() => setPanel('about')}
                >
                  <Icon name="info" size={18} />
                  <span>Residence details</span>
                </button>
              )}
              <button
                className="glass icon"
                aria-label="Share scene"
                title="Share scene"
                onClick={share}
              >
                <Icon name="share" size={18} />
              </button>
              {document.fullscreenEnabled && (
                <button
                  className="glass icon"
                  aria-label={full ? 'Exit full screen' : 'Full screen'}
                  title="Full screen"
                  onClick={fullscreen}
                >
                  <Icon name={full ? 'shrink' : 'expand'} size={18} />
                </button>
              )}
            </nav>
          </header>
          {exterior ? (
            <Overview go={go} detail={() => setPanel('about')} />
          ) : model ? (
            <section className="model-title reveal">
              <p className="eyebrow">Level {p.level}</p>
              <h1>{s.title}</h1>
              <p>{s.description}</p>
            </section>
          ) : (
            <Interior key={s.id} s={s} experience={experience} go={go} />
          )}
          <footer>
            <span className="credit">CyberSilk</span>
            {!approved && (
              <button
                onClick={() => setPanel('review')}
                aria-label="Preview status and pending films"
              >
                Design preview <Icon name="info" size={14} />
              </button>
            )}
          </footer>
        </div>
      )}
      <div className="sr" aria-live="polite">
        {!busy && s.name}
      </div>
      {busy && !view.playing && (
        <span className="loading" role="status">
          Opening {scenes[view.loading].name}…
        </span>
      )}
      {busy && view.playing && (
        <button className="glass skip" onClick={skip}>
          Skip film
        </button>
      )}
      {view.failure ? (
        <div className="toast error" role="alert">
          Couldn’t open {scenes[view.failure.id].name}.<button onClick={retry}>Retry</button>
          {view.src && <button onClick={dismiss}>Dismiss</button>}
        </div>
      ) : (
        (notice || view.warning) && (
          <div role="status" className="toast">
            {notice || view.warning}
            {view.warning && <button onClick={dismiss}>Dismiss</button>}
          </div>
        )
      )}
      <dialog
        ref={dialog}
        onCancel={close}
        onClick={(e) => {
          if (e.target === dialog.current) close()
        }}
        aria-labelledby="panel-title"
      >
        <article>
          <button className="icon close" aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
          <p className="eyebrow">
            {p.brand} · {p.location}
          </p>
          <h2 id="panel-title">
            {panel === 'rooms'
              ? 'Choose a room'
              : panel === 'review'
                ? 'Design preview'
                : panel === 'share'
                  ? 'Scene link'
                  : 'Residence ' + p.number}
          </h2>
          {panel === 'about' && (
            <>
              <p>{scenes.exterior.description}</p>
              <Facts />
              <dl>
                {Object.entries(scenes.model.specs).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="muted">
                A fictional design study by CyberSilk. Areas and finishes are illustrative.
              </p>
              {!model && (
                <button
                  className="primary"
                  onClick={() => {
                    close()
                    go('model')
                  }}
                >
                  <Icon name="model" />
                  {exterior ? 'Explore residence' : 'Residence view'}
                </button>
              )}
            </>
          )}
          {panel === 'rooms' &&
            roomIds.map((id) => (
              <button
                className="room-row"
                key={id}
                onClick={() => {
                  close()
                  go(id)
                }}
              >
                {scenes[id].name}
                <Icon name="right" size={16} />
              </button>
            ))}
          {panel === 'share' && (
            <input
              aria-label="Scene URL"
              readOnly
              value={pageUrl()}
              onFocus={(e) => e.target.select()}
            />
          )}
          {panel === 'review' && (
            <>
              <p>
                Explore the controls with imagery from separate CyberSilk studies. These views do
                not depict one consistent apartment.
              </p>
              <p>
                Routes without a film open directly. The final tower, furnished cutaway, rooms and
                camera journeys await approval.
              </p>
              <details>
                <summary>Pending media ({missing.length})</summary>
                {missing.map((path) => (
                  <code key={path}>{path}</code>
                ))}
              </details>
            </>
          )}
        </article>
      </dialog>
    </main>
  )
}
