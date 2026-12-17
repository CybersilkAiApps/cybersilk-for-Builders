(() => {
  'use strict';
  const IMG = '/aurel/img/';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- data (positions are % of the 16:9 image: left, top, width, height)
  const LEVELS = [
    { id: 'roof', name: 'Rooftop', info: 'Infinity pool and lounge', box: [32, 38.6, 39.3, 7.2] },
    { id: 7, box: [25, 46.1, 50.7, 6.9] }, { id: 6, box: [25.2, 53.3, 50.2, 6.1] },
    { id: 5, box: [25.4, 59.6, 49.6, 6.1] }, { id: 4, box: [25.6, 66, 49.2, 5.8] },
    { id: 3, box: [24.3, 72, 52.9, 5.8] }, { id: 2, box: [27.6, 78, 49.2, 7] },
    { id: 'ground', name: 'Level 1', info: 'Lobby, gym and wellness lounge', box: [28.7, 85.2, 43.4, 5] },
  ];
  const UNITS = [
    { id: '01', type: 3, corner: 'South-west corner', box: [18.75, 53.9, 28.4, 33.9] },
    { id: '02', type: 2, corner: 'West', box: [20.6, 30.6, 20, 22.8] },
    { id: '03', type: 3, corner: 'North-west corner', box: [26.56, 11.1, 21.25, 19.1] },
    { id: '04', type: 3, corner: 'North-east corner', box: [52.19, 11.1, 21.25, 19.1] },
    { id: '05', type: 2, corner: 'East', box: [59.4, 30.6, 20.6, 22.8] },
    { id: '06', type: 3, corner: 'South-east corner', box: [52.8, 53.9, 29.1, 33.9] },
  ];
  const TYPES = { 3: { name: '3 bedroom', internal: 132, balcony: 28, total: 160 }, 2: { name: '2 bedroom', internal: 95, balcony: 20, total: 115 } };
  const ROOMS = [
    { id: 'living', name: 'Kitchen, dining and living', short: 'Living', size: '5.3 × 10.0 m', img: 'room-living', clay: 'clay-living', box: [54.4, 9.4, 26.25, 62.8], alt: 'Open-plan kitchen, dining and living room opening to the balcony and ocean' },
    { id: 'master', name: 'Master bedroom', short: 'Master', size: '4.0 × 3.6 m', img: 'room-master', clay: 'clay-master', box: [20, 45.6, 20, 22.2], alt: 'Master bedroom with sliding doors to the balcony' },
    { id: 'ensuite', name: 'Ensuite', short: 'Ensuite', size: '2.8 × 2.1 m', img: 'room-ensuite', clay: 'clay-ensuite', box: [40.6, 55, 14.4, 12.8], alt: 'Ensuite with freestanding bath and double vanity' },
    { id: 'bed2', name: 'Bedroom 2', short: 'Bed 2', size: '3.2 × 3.1 m', img: 'room-bed2', clay: 'clay-bed2', box: [22.5, 27.2, 15.3, 17.8], alt: 'Second bedroom with built-in wardrobe and ocean view' },
    { id: 'balcony', name: 'Balcony', short: 'Balcony', size: '28 m²', img: 'room-balcony', box: [15, 73.3, 67.5, 18.9], alt: 'Curved balcony with dining table, sun loungers and ocean view at sunset' },
  ];
  const status = (lv, u) => ['Available', 'Available', 'Reserved', 'Available', 'Sold', 'Available', 'Reserved'][(lv * 5 + +u * 3) % 7];
  const resLevels = LEVELS.filter(l => typeof l.id === 'number');

  // ---- elements
  const root = $('#explore'), panel = $('#panel'), crumbs = $('#crumbs'), roombar = $('#roombar');
  const views = Object.fromEntries($$('.view').map(v => [v.dataset.view, v]));
  const roomImg = $('#room-img'), roomClay = $('#room-clay');
  let state = { level: null, unit: null, room: null }, current = 'building', model = false;

  const src = n => `${IMG}${n}${innerWidth < 900 ? '-1100' : ''}.webp`;
  const load = img => { if (!img.getAttribute('src') && img.dataset.src) img.src = src(img.dataset.src); return img.decode ? img.decode().catch(() => {}) : Promise.resolve(); };
  const prime = name => $$('img[data-src]', views[name]).forEach(load);

  // ---- hotspots
  const spot = (box, label, sub, on, disabled) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'spot';
    b.style.cssText = `left:${box[0]}%;top:${box[1]}%;width:${box[2]}%;height:${box[3]}%`;
    b.setAttribute('aria-label', sub ? `${label}, ${sub}` : label);
    b.innerHTML = `<span class="tag">${label.replace(/^(Residence|Level) /, '<span class="pre">$1 </span>')}${sub ? `<small>${sub}</small>` : ''}</span>`;
    if (disabled) b.setAttribute('aria-disabled', 'true'); else b.addEventListener('click', e => on(e));
    return b;
  };
  const origin = e => { const r = root.getBoundingClientRect(); return e && e.clientX ? `${((e.clientX - r.left) / r.width * 100).toFixed(1)}% ${((e.clientY - r.top) / r.height * 100).toFixed(1)}%` : '50% 50%'; };

  const sb = $('[data-spots=building]');
  LEVELS.forEach(l => {
    const res = typeof l.id === 'number';
    const free = res ? UNITS.filter(u => status(l.id, u.id) === 'Available').length : 0;
    const s = spot(l.box, res ? `Level ${l.id}` : l.name, res ? `${free} of 6 available` : l.info, e => go({ level: l.id }, e), !res);
    s.dataset.level = l.id; sb.append(s);
    if (res) s.addEventListener('pointerenter', () => prime('floor'), { once: true });
  });
  const sf = $('[data-spots=floor]');
  UNITS.forEach(u => {
    const s = spot(u.box, `Residence ${u.id}`, TYPES[u.type].name, e => go({ level: state.level, unit: u.id }, e), u.type !== 3);
    s.dataset.unit = u.id; sf.append(s);
  });
  const su = $('[data-spots=unit]');
  ROOMS.forEach(r => { const s = spot(r.box, r.short, '', e => go({ ...state, room: r.id }, e)); s.dataset.room = r.id; su.append(s); });
  const b3 = spot([24.1, 9.4, 14.1, 17.2], 'Bed 3', '', e => go({ ...state, room: 'bed2' }, e)); su.append(b3);

  // ---- routing
  const parse = () => {
    const m = location.hash.match(/^#\/L(\d)(?:\/(\d\d))?(?:\/(\w+))?/);
    if (!m) return { level: null, unit: null, room: null };
    const level = resLevels.some(l => l.id === +m[1]) ? +m[1] : null;
    const unit = level && UNITS.some(u => u.id === m[2] && u.type === 3) ? m[2] : null;
    const room = unit && ROOMS.some(r => r.id === m[3]) ? m[3] : null;
    return { level, unit, room };
  };
  const hashOf = s => '#/' + (s.level ? `L${s.level}${s.unit ? `/${s.unit}${s.room ? `/${s.room}` : ''}` : ''}` : '');
  let pendingOrigin = '50% 50%';
  function go(s, e) {
    pendingOrigin = origin(e);
    const h = hashOf({ level: s.level || null, unit: s.unit || null, room: s.room || null });
    if (h === location.hash) render(); else location.hash = h;
  }
  addEventListener('hashchange', () => { if (location.hash === '' || location.hash.startsWith('#/')) render(); });

  const stageOf = s => s.room ? 'room' : s.unit ? 'unit' : s.level ? 'floor' : 'building';
  const depth = { building: 0, floor: 1, unit: 2, room: 3 };

  async function render() {
    const next = parse(), name = stageOf(next), prev = current;
    state = next;
    if (name === 'room') {
      const r = ROOMS.find(x => x.id === next.room);
      roomImg.alt = r.alt;
      const want = src(r.img);
      if (!roomImg.src.endsWith(want)) { roomImg.src = want; await (roomImg.decode ? roomImg.decode().catch(() => {}) : 0); }
      if (r.clay) roomClay.src = src(r.clay); else { roomClay.removeAttribute('src'); model = false; }
    } else { prime(name); await load($('img', views[name])); }
    if (name === 'unit') prime('unit');
    if (name !== prev) model = false;
    root.dataset.stage = name;
    views.unit.classList.toggle('model', model); views.room.classList.toggle('model', model);
    if (name !== prev) swap(views[prev], views[name], depth[name] > depth[prev]);
    current = name;
    draw();
  }

  function swap(out, inn, deeper) {
    inn.classList.add('on');
    if (reduce || !out.animate) { out.classList.remove('on'); return; }
    out.style.transformOrigin = inn.style.transformOrigin = pendingOrigin;
    const t = { duration: 750, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' };
    out.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${deeper ? 1.5 : .86})` }], t).onfinish = function () { out.classList.remove('on'); this.cancel(); };
    inn.animate([{ opacity: 0, transform: `scale(${deeper ? .9 : 1.3})` }, { opacity: 1, transform: 'scale(1)' }], t).onfinish = function () { this.cancel(); };
  }

  // ---- panel, crumbs, room bar
  const btn = (label, fn, cls = 'pill') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = label; b.addEventListener('click', fn); return b; };
  const link = (sel, attr, val, on) => $$(sel).forEach(s => s.classList.toggle('hot', on && s.dataset[attr] === String(val)));

  function draw() {
    const { level, unit, room } = state, name = current;
    crumbs.replaceChildren();
    const crumb = (t, s, cur) => { const b = btn(t, () => go(s), ''); if (cur) b.setAttribute('aria-current', 'page'); crumbs.append(b); };
    if (name !== 'building') {
      crumb('Building', {}, false);
      crumb(`Level ${level}`, { level }, name === 'floor');
      if (unit) crumb(`Residence ${level}.${unit}`, { level, unit }, name === 'unit');
      if (room) crumb(ROOMS.find(r => r.id === room).name, state, true);
    }
    roombar.hidden = name !== 'room';
    panel.replaceChildren();
    const h = (html) => { const d = document.createElement('div'); d.innerHTML = html; panel.append(...d.childNodes); };

    if (name === 'building') {
      h(`<p class="kicker">Absolute beachfront</p><h1>Aurel Ocean Residences<small>36 residences over six levels, with a rooftop pool</small></h1>
         <p class="lead">Move across the building to look around, then choose a level to go inside.</p><ul class="list"></ul>`);
      const ul = $('.list', panel);
      resLevels.forEach(l => {
        const free = UNITS.filter(u => status(l.id, u.id) === 'Available').length;
        const li = document.createElement('li');
        const b = btn(`<b>Level ${l.id}</b><i>${free} available</i><span>Six residences · 2 and 3 bedroom</span>`, () => go({ level: l.id }), '');
        b.addEventListener('pointerenter', () => { link('[data-spots=building] .spot', 'level', l.id, true); prime('floor'); });
        b.addEventListener('pointerleave', () => link('[data-spots=building] .spot', 'level', l.id, false));
        li.append(b); ul.append(li);
      });
    } else if (name === 'floor') {
      h(`<p class="kicker">Typical level</p><h1>Level ${level}<small>Six residences around a central lift lobby</small></h1><div class="row" id="lv"></div><ul class="list"></ul>
         <p class="note">Interiors are shown for the 3 bedroom type. Availability is illustrative.</p>`);
      const row = $('#lv', panel);
      resLevels.slice().reverse().forEach(l => { const b = btn(`L${l.id}`, () => go({ level: l.id })); b.setAttribute('aria-pressed', l.id === level); b.setAttribute('aria-label', `Level ${l.id}`); row.append(b); });
      const ul = $('.list', panel);
      UNITS.forEach(u => {
        const t = TYPES[u.type], st = status(level, u.id), li = document.createElement('li');
        const b = btn(`<b>Residence ${level}.${u.id}</b><i class="${st === 'Available' ? '' : 'res'}">${st}</i><span>${t.name} · ${t.total} m² · ${u.corner}</span>`, () => go({ level, unit: u.id }), '');
        if (u.type !== 3) b.disabled = true;
        b.addEventListener('pointerenter', () => { link('[data-spots=floor] .spot', 'unit', u.id, true); if (u.type === 3) prime('unit'); });
        b.addEventListener('pointerleave', () => link('[data-spots=floor] .spot', 'unit', u.id, false));
        li.append(b); ul.append(li);
      });
    } else if (name === 'unit') {
      const u = UNITS.find(x => x.id === unit), t = TYPES[u.type];
      h(`<p class="kicker">${status(level, unit)}</p><h1>Residence ${level}.${unit}<small>${t.name} · ${u.corner}</small></h1>
         <div class="facts"><div><b>${t.internal}</b><span>m² internal</span></div><div><b>${t.balcony}</b><span>m² balcony</span></div><div><b>${t.total}</b><span>m² total</span></div></div>
         <div class="row" id="mode"></div><ul class="list"></ul>
         <p class="note">${unit === '01' ? '' : 'This residence mirrors the layout shown. '}Choose a room to step inside.</p>`);
      const row = $('#mode', panel);
      [['Finished', false], ['3D model', true]].forEach(([t2, m]) => { const b = btn(t2, () => { model = m; views.unit.classList.toggle('model', m); draw(); }); b.setAttribute('aria-pressed', model === m); row.append(b); });
      const a = document.createElement('a'); a.className = 'pill'; a.href = IMG + 'plan-unit01.webp'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Floor plan'; row.append(a);
      const ul = $('.list', panel);
      ROOMS.forEach(r => {
        const li = document.createElement('li');
        const b = btn(`<b>${r.name}</b><span></span><span>${r.size}</span>`, () => go({ level, unit, room: r.id }), '');
        b.addEventListener('pointerenter', () => link('[data-spots=unit] .spot', 'room', r.id, true));
        b.addEventListener('pointerleave', () => link('[data-spots=unit] .spot', 'room', r.id, false));
        li.append(b); ul.append(li);
      });
    } else {
      const r = ROOMS.find(x => x.id === room);
      h(`<p class="kicker">Residence ${level}.${unit}</p><h1>${r.name}<small>${r.size}</small></h1><p class="lead">Move to look around the room.</p>`);
      roombar.replaceChildren();
      ROOMS.forEach(x => { const b = btn(x.short, () => go({ level, unit, room: x.id })); b.setAttribute('aria-pressed', x.id === room); roombar.append(b); });
      const sep = document.createElement('span'); sep.className = 'sep'; roombar.append(sep);
      if (r.clay) { const b = btn(model ? 'Show finished' : 'Show 3D model', () => { model = !model; views.room.classList.toggle('model', model); draw(); }); b.setAttribute('aria-pressed', model); roombar.append(b); }
      roombar.append(btn('Back to residence', () => go({ level, unit })));
    }
  }

  // ---- look around: the frame follows the pointer
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, drag = null;
  const room4 = () => { const v = views[current], f = $('.frame', v), cover = v.dataset.fit === 'cover';
    return cover ? [Math.max((f.offsetWidth * 1.06 - v.clientWidth) / 2, 0), Math.max((f.offsetHeight * 1.06 - v.clientHeight) / 2, 0)] : [v.clientWidth * .008, v.clientHeight * .008]; };
  const tick = () => {
    cx += (tx - cx) * .1; cy += (ty - cy) * .1;
    const [mx, my] = room4(), f = $('.frame', views[current]);
    f.style.setProperty('--px', (-cx * mx).toFixed(1) + 'px'); f.style.setProperty('--py', (-cy * my).toFixed(1) + 'px');
    raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .002 ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  if (!reduce) {
    root.addEventListener('pointermove', e => {
      const r = root.getBoundingClientRect();
      if (e.pointerType === 'mouse') { tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; kick(); }
      else if (drag) { const [mx] = room4(); if (mx > 4) { tx = Math.max(-1, Math.min(1, drag.tx - (e.clientX - drag.x) / mx)); kick(); } }
    });
    root.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') drag = { x: e.clientX, tx }; });
    addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
  }
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || current === 'building') return;
    const { level, unit, room } = state; go(room ? { level, unit } : unit ? { level } : {});
  });

  // ---- plan → model → finished
  const caps = ['Drawn in real metres: 132 m² internal, 28 m² balcony, every wall and door placed.',
    'The plan is built as a 3D model, so every wall, opening and piece of furniture has a true position.',
    'Materials, furniture and lighting are applied to the same model. Nothing moves.'];
  const tabs = $$('.steps button'), stack = $$('#stepstack img');
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    tabs.forEach((x, j) => x.setAttribute('aria-selected', i === j)); stack.forEach((x, j) => x.classList.toggle('on', i === j)); $('#stepcap').textContent = caps[i];
  }));
  const cmp = $('#compare'), range = $('#cmp-range'), chips = $('#cmpchips');
  range.addEventListener('input', () => cmp.style.setProperty('--x', range.value + '%'));
  ROOMS.filter(r => r.clay).forEach((r, i) => {
    const b = btn(r.short, () => {
      $('#cmp-real').src = IMG + r.img + '.webp'; $('#cmp-clay').src = IMG + r.clay + '.webp'; $('#cmp-real').alt = r.alt;
      $$('button', chips).forEach(x => x.setAttribute('aria-pressed', x === b));
    });
    b.setAttribute('aria-pressed', i === 0); chips.append(b);
  });

  root.dataset.stage = 'building';
  render();
})();
