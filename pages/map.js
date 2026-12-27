{
  const E = window.EVENTS, N = window.NYC, UI = window.UI;
  const panel = document.getElementById('panel'), back = document.getElementById('back'), flyRow = document.getElementById('fly');
  const strip = document.getElementById('strip'), stripNav = strip.parentElement, ctl = document.getElementById('mapctl');
  strip.innerHTML = E.map(e => `<a href="#${e.id}" data-id="${e.id}"><b>${e.year.replace('c. ', '')}</b><span>${e.title}</span>${UI.badge(e, 'sm')}</a>`).join('');
  UI.glass();
  // The strip, and Previous and Next, keep to one place's events when a place is chosen.
  const place = UI.places(document.getElementById('places'), k => { keepTo(k); strip.scrollTo({ left: 0 }); });
  const shown = () => { const k = place.get(), L = E.filter(e => !k || UI.whereOf(e) === k); return L; };
  function keepTo(k) { strip.querySelectorAll('a').forEach(a => { a.hidden = !!k && UI.whereOf(E.find(e => e.id === a.dataset.id)) !== k; }); }
  const beside = e => { const L = shown().includes(e) ? shown() : E, i = L.indexOf(e); return [L[i - 1] || L[L.length - 1], L[i + 1] || L[0]]; };
  // The event sheet sits on top of the strip, whatever height the strip wraps to.
  const measure = () => document.body.style.setProperty('--strip-h', stripNav.offsetHeight + 'px');
  measure(); window.ResizeObserver && new ResizeObserver(measure).observe(stripNav);

  // Loading: the engine writes its progress into .load as text; show the megabytes as a bar.
  {
    const load = document.querySelector('#map-stage .load'), bar = document.getElementById('load-bar');
    const sync = () => {
      const m = /([\d.]+) of ([\d.]+) MB/.exec(load.textContent);
      bar.hidden = load.hidden;
      bar.classList.toggle('busy', !m);
      if (m) bar.style.setProperty('--p', Math.min(1, m[1] / m[2]).toFixed(3));
    };
    new MutationObserver(sync).observe(load, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    sync();
  }

  const cover = [panel, back, flyRow, document.querySelector('header .mark'), ctl, stripNav];
  const space = on => document.body.classList.toggle('space', on);
  const view = N.makeView(document.getElementById('map-stage'), 'world', {
    wheel: true,
    // A pin on the globe stands for a place ('@nyc'): down to the city, or to that place's first event.
    onPick: id => {
      if (id[0] !== '@') { location.hash = id; return; }
      const e = E.find(e => UI.whereOf(e) === id.slice(1));
      if (id === '@nyc') toCity(); else if (e) location.hash = e.id;
    },
    // Zoomed out past the whole city: up to the globe. Zoomed in past the globe: down to the city, when it is below.
    onEdge: out => {
      if (out && view.key === 'today') { toWorld(); return true; }
      if (!out && view.key === 'world') { const p = view.cam.position, la = Math.asin(p.y / p.length()) * 57.3, lo = Math.atan2(p.x, p.z) * 57.3; if (Math.hypot(la - 40.7, (lo + 74) * .76) < 16) { toCity(); return true; } }
    },
    // Opened straight on an event: fetch the map behind it, so the flight out has somewhere to go.
    onReady: v => { if (v.key !== 'today') setTimeout(() => N.warm(v.key === 'world' || !outside(v.key) ? 'today' : 'world'), 2500); },
    // The page is dark out at Battleworld and ivory everywhere else: it changes as the picture does.
    onScene: k => space(k === 'battleworld'),
    // Keep the subject out from under the event panel: beside it on wide screens, above it on narrow ones.
    inset: r => {
      if (panel.hidden) return view.key === 'world' ? { l: 0, r: 0, t: 50, b: stripNav.offsetHeight } : null;
      const p = panel.getBoundingClientRect();
      return p.top > r.height * .3 ? { l: 0, r: 0, t: 64, b: r.bottom - p.top } : { l: p.right, r: 0, t: 0, b: 0 };
    },
    avoid: () => cover.map(el => !el.hidden && el.getBoundingClientRect()),
  });
  ctl.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => N.dolly(view, +b.dataset.z)));
  ctl.querySelector('[data-r]').addEventListener('click', () => { if (view.key === 'today') { N.fly(view, 'city'); setFly('city'); } else N.resetView(view); });

  function setFly(key) { flyRow.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.fly === key)); }
  flyRow.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { 
    if (b.dataset.fly === 'world') { toWorld(); return; }
    if (view.key === 'today') { N.fly(view, b.dataset.fly); setFly(b.dataset.fly); } else toCity();
  }));
  const outside = id => { const e = E.find(x => x.id === id); return !!e && UI.whereOf(e) !== 'nyc'; };
  // The Earth is where the map opens; New York is one of its places (#city).
  const toCity = () => { location.hash = 'city'; };
  const toWorld = () => { history.pushState(null, '', location.pathname + location.search); route(); };

  // The panel is a card beside the map on wide screens and a bottom sheet on narrow ones.
  // The sheet starts as a short bar (year, title) and opens on a tap or an upward drag.
  const narrow = matchMedia('(max-width: 900px)');
  let open = false;
  const setOpen = v => {
    open = v; panel.classList.toggle('open', open);
    const bar = panel.querySelector('.sheet-bar');
    if (bar) { bar.setAttribute('aria-expanded', open || !narrow.matches); bar.tabIndex = narrow.matches ? 0 : -1; }
  };
  const copy = e => `
    <button class="sheet-bar" type="button" aria-controls="sheet-body"><span class="yr">${e.year}</span><span class="ttl">${e.title}</span><i></i></button>
    <div class="sheet-body" id="sheet-body">
    ${UI.script(e.title, 13)}
    ${e.place ? `<p class="meta"><span>${e.place}</span>${e.boro ? `<span>${e.boro}</span>` : ''}</p>` : ''}
    <p>${e.text}</p>
    <p class="after">${e.after}</p>
    <p class="src">${UI.badge(e)}</p>
    <div class="nav2"><a class="btn" href="#${beside(e)[0].id}">Previous</a><a class="btn" href="#${beside(e)[1].id}">Next</a></div>
    </div>`;
  {
    let y0 = null, dragged = false;
    panel.addEventListener('pointerdown', ev => { if (narrow.matches && ev.target.closest('.sheet-bar')) { y0 = ev.clientY; dragged = false; } });
    panel.addEventListener('pointermove', ev => {
      if (y0 == null || dragged) return;
      const dy = ev.clientY - y0;
      if (Math.abs(dy) > 24) { dragged = true; setOpen(dy < 0); }
    });
    addEventListener('pointerup', () => { y0 = null; });
    addEventListener('pointercancel', () => { y0 = null; });
    panel.addEventListener('click', ev => {
      if (!narrow.matches || !ev.target.closest('.sheet-bar')) return;
      if (dragged) { dragged = false; return; }
      setOpen(!open);
    });
    narrow.addEventListener('change', () => setOpen(open));
  }

  // One city: every event is a place in it, and going to one is a flight there (engine.js travel).
  // An event with no scene of its own yet stays over the city, at its pin.
  const travel = id => UI.hasScene(id) ? N.travel(view, id) : N.travel(view, 'today', { pin: id });
  // A pointer resting on an event is about to go there: build that scene and draw its first frames out of
  // sight now, so the flight has nothing left to wait for.
  let intent = 0;
  const lean = ev => {
    const a = ev.target.closest && ev.target.closest('[data-id], [data-href], a[href^="#"], [data-fly="world"]'); clearTimeout(intent);
    const id = a && (a.dataset.fly || a.dataset.id || a.dataset.href || a.getAttribute('href').slice(1));
    if (id && id !== view.key && UI.hasScene(id)) intent = setTimeout(() => N.warm(id, true), ev.type === 'pointerdown' ? 0 : 60);
  };
  if (matchMedia('(hover: hover)').matches) document.addEventListener('pointerover', lean);
  document.addEventListener('pointerdown', lean);
  // Two more scenes in memory is fine on a computer, not on a phone or a metered connection.
  const roomy = !narrow.matches && (navigator.deviceMemory || 8) > 4 && !navigator.connection?.saveData;
  let after = 0;
  const path = location.pathname;
  function route() {
    const id = location.hash.slice(1), e = E.find(x => x.id === id);
    strip.querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', a.dataset.id === id));
    if (e) {
      panel.innerHTML = copy(e); panel.hidden = false; back.hidden = false; flyRow.hidden = true; setOpen(open);
      document.getElementById('back-to').textContent = outside(id) ? ' to the Earth' : ' to New York';
      travel(id);
      // Previous and Next are the likely next stops: have their scene code in the cache.
      const near = beside(e).reverse().map(n => n.id);
      clearTimeout(after); N.next([]);
      after = setTimeout(() => { near.forEach(id => N.soon?.(id)); if (roomy) N.next(near.filter(UI.hasScene)); }, 2500);
      strip.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
    } else {
      clearTimeout(after); N.next([]);
      panel.hidden = true; back.hidden = true; flyRow.hidden = false;
      const world = id !== 'city';
      N.travel(view, world ? 'world' : 'today');
      setFly(world ? 'world' : 'city');
      if (world) return;
      // Over the city: the first few events in sight on the timeline.
      if (roomy) after = setTimeout(() => {
        const s = strip.getBoundingClientRect(), seen = [...strip.children].filter(a => { const r = a.getBoundingClientRect(); return r.left >= s.left - 4 && r.right <= Math.min(s.right, innerWidth) + 4; });
        N.next(seen.map(a => a.dataset.id).filter(UI.hasScene).slice(0, 3));
      }, 4000);
    }
  }
  back.addEventListener('click', () => { if (outside(location.hash.slice(1))) toWorld(); else toCity(); });
  addEventListener('hashchange', route);
  // Back past the map to the front page it grew out of (front.js): that page is gone, so load it.
  addEventListener('popstate', () => { if (location.pathname !== path) location.reload(); });
  addEventListener('keydown', ev => {
    if (ev.target.closest('input,textarea') || ev.metaKey || ev.ctrlKey || ev.altKey || ev.defaultPrevented) return;
    const i = E.findIndex(x => x.id === location.hash.slice(1));
    if (ev.key === 'Escape' && i >= 0) back.click();
    if (i >= 0 && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) location.hash = beside(E[i])[ev.key === 'ArrowRight' ? 1 : 0].id;
  });
  route();
}
