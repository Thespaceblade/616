{
  const E = window.EVENTS, N = window.NYC, UI = window.UI;
  const mine = window.PAGE = new AbortController(), signal = mine.signal;   // what it listens for on the window ends with it (front.js)
  const panel = document.getElementById('panel'), back = document.getElementById('back'), flyRow = document.getElementById('fly');
  const strip = document.getElementById('strip'), stripNav = strip.parentElement, ctl = document.getElementById('mapctl'), home = document.getElementById('home');
  strip.innerHTML = E.map(e => `<a href="#${e.id}" data-id="${e.id}"><b>${e.year.replace('c. ', '')}</b><span>${e.title}</span>${UI.badge(e, 'sm')}</a>`).join('');
  UI.glass();
  // The strip, the pins, and Previous and Next keep to one phase's events when a phase is chosen, and to one place in it.
  const phase = UI.phases(document.getElementById('phases'), () => {
    strip.querySelectorAll('a').forEach(a => { a.hidden = !phase.keeps(E.find(e => e.id === a.dataset.id)); });
    strip.scrollTo({ left: 0 }); N.only(phase.keeps);
  });
  N.only(null);   // the globe may come from an earlier turn of this page (front.js)
  const shown = () => E.filter(phase.keeps);
  const beside = e => { const L = shown().includes(e) ? shown() : E, i = L.indexOf(e); return [L[i - 1] || L[L.length - 1], L[i + 1] || L[0]]; };
  // The event sheet sits on top of the strip, whatever height the strip wraps to.
  const measure = () => document.body.style.setProperty('--strip-h', stripNav.offsetHeight + 'px');
  measure(); window.ResizeObserver && new ResizeObserver(measure).observe(stripNav);
  window.ResizeObserver && new ResizeObserver(() => document.body.style.setProperty('--sheet-h', panel.offsetHeight + 'px')).observe(panel);

  const cover = [panel, back, flyRow, document.querySelector('header .mark'), home, ctl, stripNav];
  const space = on => document.body.classList.toggle('space', on);
  const view = N.makeView(document.getElementById('map-stage'), 'world', {
    wheel: true,
    // A pin on the globe stands for a place ('@nyc'): down to the city, or to that place's first event in the phase. A gate ('@bifrost') is the same for every place on its way.
    onPick: id => {
      if (id[0] !== '@') { location.hash = id; return; }
      const e = shown().find(e => [UI.whereOf(e), window.PLACES[UI.whereOf(e)]?.via].includes(id.slice(1)));
      if (id === '@nyc') toCity(); else if (e) location.hash = e.id;
    },
    // Zoomed out past the whole city: up to the globe. Zoomed in past the globe: down to the city, when it is below.
    onEdge: out => {
      if (out && view.key === 'today') { toWorld(); return true; }
      if (!out && view.key === 'world') { const p = view.cam.position, la = Math.asin(p.y / p.length()) * 57.3, lo = Math.atan2(p.x, p.z) * 57.3; if (Math.hypot(la - 40.7, (lo + 74) * .76) < 16) { toCity(); return true; } }
    },
    // Opened straight on an event: fetch the map behind it, so the flight out has somewhere to go.
    onReady: v => { points.arrive(); if (points.ahead().length) prepare(); if (v.key !== 'today') setTimeout(function behind() { if (v.swoop) setTimeout(behind, 1200); else N.warm(v.key === 'world' || !outside(v.S?.key || v.key) ? 'today' : 'world'); }, 2500); },
    // The page is dark out at Battleworld and ivory everywhere else: it changes as the picture does.
    onScene: k => space(k === 'battleworld'),
    onSky: space,   // and with the sky itself, in an incursion
    // Keep the subject out from under the event panel: beside it on wide screens, above it on narrow ones.
    inset: r => {
      if (panel.hidden) return view.key === 'world' ? { l: 0, r: 0, t: 50, b: stripNav.offsetHeight } : null;
      const p = panel.getBoundingClientRect();
      return p.top > r.height * .3 ? { l: 0, r: 0, t: 64, b: r.bottom - p.top } : { l: p.right, r: 0, t: 0, b: 0 };
    },
    avoid: () => cover.map(el => !el.hidden && el.getBoundingClientRect()),
  });
  const points = window.VIEWPOINTS.row(view, ctl); cover.push(points.el);   // the scene's other places to stand (core/viewpoints.js)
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
    ${UI.script(e.title, 16)}
    ${e.place ? `<p class="meta"><span>${e.place}</span>${e.boro ? `<span>${e.boro}</span>` : ''}</p>` : ''}
    <p>${e.text}</p>
    <p class="src">${UI.badge(e)}</p>
    <div class="nav2"><a class="btn" href="#${beside(e)[0].id}">Previous</a><a class="btn" href="#${beside(e)[1].id}">Next</a></div>
    ${window.PLACES[UI.whereOf(e)]?.credit ? `<p class="data">${window.PLACES[UI.whereOf(e)].credit}</p>` : ''}
    </div>`;
  {
    let y0 = null, dragged = false;
    panel.addEventListener('pointerdown', ev => { if (narrow.matches && ev.target.closest('.sheet-bar')) { y0 = ev.clientY; dragged = false; } });
    panel.addEventListener('pointermove', ev => {
      if (y0 == null || dragged) return;
      const dy = ev.clientY - y0;
      if (Math.abs(dy) > 24) { dragged = true; setOpen(dy < 0); }
    });
    addEventListener('pointerup', () => { y0 = null; }, { signal });
    addEventListener('pointercancel', () => { y0 = null; }, { signal });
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
  if (matchMedia('(hover: hover)').matches) document.addEventListener('pointerover', lean, { signal });
  document.addEventListener('pointerdown', lean, { signal });
  // Two more scenes in memory is fine on a computer, not on a phone or a metered connection.
  const roomy = !narrow.matches && (navigator.deviceMemory || 8) > 4 && !navigator.connection?.saveData;
  let after = 0;
  // Previous and Next are the likely next stops: have their scene code in the cache. First of all, though, the event's own other viewpoints.
  const prepare = () => {
    const near = beside(E.find(x => x.id === location.hash.slice(1)) || E[0]).reverse().map(n => n.id); clearTimeout(after); N.next([]);
    after = setTimeout(() => { near.forEach(id => N.soon?.(id)); if (roomy) N.next(points.ahead().concat(near.filter(UI.hasScene))); }, 2500);
  };
  const path = location.pathname;
  function route() {
    const id = location.hash.slice(1), e = E.find(x => x.id === id);
    strip.querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', a.dataset.id === id)); points.leave();
    if (e) {
      panel.innerHTML = copy(e); panel.hidden = false; UI.throne(panel, { text: e.title, reach: .085, steps: 1 }); back.hidden = false; flyRow.hidden = home.hidden = true; setOpen(open);
      document.getElementById('back-to').textContent = outside(id) ? ' to the Earth' : ' to New York';
      travel(id);
      prepare();
      strip.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
    } else {
      clearTimeout(after); N.next([]);
      panel.hidden = true; back.hidden = true; flyRow.hidden = false;
      const world = id !== 'city'; home.hidden = !world;
      N.travel(view, world ? 'world' : 'today');
      setFly(world ? 'world' : 'city');
      if (world) return;
      // Over the city: the first few events in sight on the timeline.
      if (roomy) after = setTimeout(() => {
        const s = strip.getBoundingClientRect(), seen = [...strip.children].filter(a => { if (a.hidden) return false; const r = a.getBoundingClientRect(); return r.left >= s.left - 4 && r.right <= Math.min(s.right, innerWidth) + 4; });
        N.next(seen.map(a => a.dataset.id).filter(UI.hasScene).slice(0, 3));
      }, 4000);
    }
  }
  back.addEventListener('click', () => { if (outside(location.hash.slice(1))) toWorld(); else toCity(); });
  addEventListener('hashchange', route, { signal });

  // Home: the swoop in from the front page (front.js), the other way. The globe turns back round and draws off, the ring closes
  // in on it from the edges of the screen with the front page outside it, and it comes to rest as the Earth in the round window.
  // It sets out from the globe only; from anywhere else, or if anything fails or motion is unwelcome, the link is an ordinary link.
  {
    const front = new URL('./', location.href).href, sleep = ms => new Promise(r => setTimeout(r, ms)); let page = null, off = false;
    const ready = () => { page = page || fetch(front).then(r => r.ok ? r.text() : Promise.reject(new Error('front page ' + r.status))).then(t => { new Image().src = UI.EARTH; return new DOMParser().parseFromString(t, 'text/html'); }); page.catch(() => { page = null; }); return page; };
    const can = () => !off && view.key === 'world' && view.state === 'ready' && !view.trip && !view.swoop && !view.mist && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const e of ['pointerenter', 'focus', 'pointerdown']) home.addEventListener(e, ready);
    if (!navigator.connection?.saveData) setTimeout(() => signal.aborted || ready(), 6000);
    async function out(pop) {
      off = true; const doc = await ready(), body = document.body, root = document.documentElement, canvas = document.getElementById('gl');
      clearTimeout(after); clearTimeout(intent); N.next([]); mine.abort();
      const old = [...body.children].filter(el => el !== canvas && !/^(SCRIPT|JID-BAR)$/.test(el.tagName));
      body.classList.add('swooping'); body.classList.remove('space');
      // The front page's own markup, less the scripts, in its order; for now only its header and main, out of sight under the globe.
      const parts = [...doc.body.children].filter(el => !/^(SCRIPT|JID-BAR)$/.test(el.tagName)).map(el => document.importNode(el, true)), first = document.querySelector('body > script');
      parts.forEach(el => el.querySelector('#gl')?.remove());   // the canvas is the one already here (handBack)
      const main = parts.find(el => el.tagName === 'MAIN'), head = parts.find(el => el.tagName === 'HEADER');
      parts.forEach(el => { el.style.visibility = 'hidden'; body.insertBefore(el, first); });
      // Where it all will be, with the round window in sight: laid out as the front page for a moment, then held there.
      const was = body.className; body.className = 'front'; root.style.scrollBehavior = 'auto';
      const lay = el => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, left: r.left, width: r.width, bottom: r.bottom + scrollY }; };
      const M = lay(main), H = lay(head), O = lay(document.getElementById('orb')), down = Math.max(0, Math.min(O.top - H.bottom - 12 + H.top, O.bottom + 8 - innerHeight));
      body.className = was + ' front';
      const pin = (el, r, top, z) => Object.assign(el.style, { position: 'fixed', top: top + 'px', left: r.left + 'px', width: r.width + 'px', zIndex: z });
      pin(main, M, M.top - down, 0); pin(head, H, Math.max(0, H.top - down), 10);
      const rest = parts.filter(el => el !== main && el !== head); rest.forEach(el => { el.style.display = 'none'; });
      const f = window.V616?.f?.['pages/front.js'], s = document.createElement('script'); s.src = 'pages/front.js' + (f ? '?v=' + f : '');
      await new Promise((ok, no) => { s.onload = ok; s.onerror = no; document.head.append(s); });
      const F = window.FRONT, line = document.getElementById('timeline'), stage = document.getElementById('cover-stage');
      // The window above keeps the picture it had when the map opened, or cloud, until its scene is there.
      const kept = window.KEPT || document.createElement('div'); kept.className = 'kept over'; stage.prepend(kept);
      F.orb.classList.add('going'); await Promise.race([F.surround(), sleep(4000).then(() => { throw new Error('front page late'); })]);
      if (M.top - down + line.offsetTop >= innerHeight) line.style.display = 'none';
      const o = F.orb.getBoundingClientRect(), box = { x: o.left + o.width / 2, y: o.top + o.height / 2, R: o.width / 2 }, ring = F.ring;
      main.style.transformOrigin = `${box.x - M.left}px ${box.y - M.top + down}px`; main.style.willChange = 'transform'; ring.style.visibility = 'hidden'; body.append(ring);
      const lens = F.opening(box, main, ring, wide => { main.style.visibility = head.style.visibility = ring.style.visibility = wide ? 'hidden' : ''; });
      // Low screens: the page will stand scrolled a little. The bar at the very top and the header go up with it, but only as the
      // ring comes down past them: the globe's picture starts below the bar, so before that the header would show in the gap.
      const bar = document.querySelector('jid-bar'), edge = bar ? bar.getBoundingClientRect().bottom : 0;
      const lift = c => {
        if (!down) return;
        const up = c ? down * Math.max(0, Math.min(1, (c.y - c.r - edge) / Math.max(1, box.y - lens.r - edge))) : 0;
        if (bar) bar.style.transform = `translateY(${-up}px)`;
        head.style.transform = `translateY(${Math.max(0, H.top - up) - Math.max(0, H.top - down)}px)`;
      };
      lift(null);
      await sleep(120);
      await N.swoop(view, { x: box.x, y: box.y, r: lens.r }, { back: true, dur: 3.6, each: (k, d) => { const c = lens.each(k, d); lift(c); return c; } });
      // The globe lies on its own picture now: the picture stays, and the page is an ordinary page again.
      canvas.style.opacity = 0; old.forEach(el => el.remove()); ring.remove();
      for (const el of parts) el.removeAttribute('style'); line.style.display = '';
      body.className = 'front'; body.removeAttribute('data-overlay'); body.removeAttribute('style'); bar?.removeAttribute('style');
      N.handBack(view); scrollTo(0, down); document.title = doc.title; if (!pop) history.pushState(null, '', front);
      F.settle(); F.orb.classList.remove('going'); root.style.scrollBehavior = '';
      requestAnimationFrame(() => requestAnimationFrame(() => { canvas.style.opacity = ''; setTimeout(() => { kept.classList.add('gone'); setTimeout(() => kept.remove(), 1000); }, 250); }));
    }
    const leave = pop => out(pop).catch(e => { console.error(e); if (pop) location.reload(); else location.href = front; });
    for (const a of [home, document.querySelector('header .mark')]) a.addEventListener('click', ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button || !can()) return; ev.preventDefault(); leave(); });
    // Back past the map to the front page it grew out of.
    addEventListener('popstate', () => { if (location.pathname === path) return; if (can()) leave(true); else location.reload(); }, { signal });
  }
  addEventListener('keydown', ev => {
    if (!ev.target.closest || ev.target.closest('input,textarea') || ev.metaKey || ev.ctrlKey || ev.altKey || ev.defaultPrevented) return;
    const i = E.findIndex(x => x.id === location.hash.slice(1));
    if (ev.key === 'Escape' && i >= 0) back.click();
    if (i >= 0 && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) location.hash = beside(E[i])[ev.key === 'ArrowRight' ? 1 : 0].id;
  }, { signal });
  route();
}
