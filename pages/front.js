{
  const E = window.EVENTS, N = window.NYC, UI = window.UI;
  // This page and the map turn into each other in place (below, and map.js), so what each listens for on the window ends with it.
  const mine = window.PAGE = new AbortController(), signal = mine.signal;
  const $ = id => document.getElementById(id);
  const copy = e => `
    <p class="yr">${e.year}</p>
    <h2>${e.title}</h2>
    ${UI.script(e.title, 20)}
    ${e.place ? `<p class="meta"><span>${e.place}</span>${e.boro ? `<span>${e.boro}</span>` : ''}</p>` : ''}
    <p>${e.text}</p>
    <p class="src">${UI.badge(e)}</p>
    <a class="btn" href="map.html#${e.id}">See it on the map</a>`;

  // Keep the timeline heading's count in step with the event list.
  {
    const words = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
    const tens = { 2: 'twenty', 3: 'thirty', 4: 'forty' };
    const say = n => n < 20 ? words[n] : tens[Math.floor(n / 10)] + (n % 10 ? '-' + words[n % 10] : '');
    const h = $('tl-title'), n = say(E.filter(e => e.id !== 'battleworld').length);
    if (h) h.textContent = h.textContent.replace(/^\S+/, n[0].toUpperCase() + n.slice(1));
    $('cover-count').textContent = `${n[0].toUpperCase() + n.slice(1)} of its events`;
  }

  // The cover: through the window the scenes of UI.reel(), one fading into the next; below it the 616 plate, a throne, and, in a
  // round window, the Earth in stained glass.
  N.makeReel($('cover-stage'), UI.reel(), { rest: UI.featuredScene() });
  const orb = $('orb');
  UI.glass(); UI.bands(); UI.cracks();
  UI.throne(document.querySelector('.cover-copy'), { text: 'Earth six one six', reach: .13 });
  UI.throne($('tl-frame'), { text: 'every story that happened here', cracks: false });
  if (matchMedia('(pointer: coarse)').matches) $('orb-verb').textContent = 'Tap';

  // Into the glass: the medallion's Earth is a picture of the map's globe, so on a click the globe itself takes its place,
  // sets off round the world, and the rays and the ring open round it like an iris. The page turns into the map (map.html)
  // without a page load: both load the same scripts but their own, so the map's markup is all that is missing. If anything
  // is late or fails, or motion is unwelcome, the link is an ordinary link.
  {
    let page = null, off = false, rim = null;
    const ready = () => { page = page || fetch('map.html').then(r => r.ok ? r.text() : Promise.reject(new Error('map.html ' + r.status))).then(t => new DOMParser().parseFromString(t, 'text/html')); page.catch(() => { page = null; }); if (!N.drawn('world')) N.warm('world', true); surround(); return page; };
    const sleep = ms => new Promise(r => setTimeout(r, ms)), ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    // The rays and the ring as one flat picture with a hole where the Earth is: drawn once, then only made larger.
    const HOLE = UI.EARTH_R * UI.EARTH_RIM / 101;
    function surround() {
      const w = Math.round(orb.getBoundingClientRect().width), svg = orb.querySelector('svg');
      if (!svg || rim && rim.w === w) return rim && rim.made;
      const copy = svg.cloneNode(true), n = Math.min(2048, Math.round(w * Math.max(2, devicePixelRatio * 1.5))), img = new Image(), c = document.createElement('canvas');
      copy.querySelector('.rose-earth').remove(); copy.setAttribute('width', n); copy.setAttribute('height', n); c.width = c.height = n;
      img.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
      rim = { w, c, made: img.decode().then(() => { const g = c.getContext('2d'); g.drawImage(img, 0, 0, n, n); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(n / 2, n / 2, n / 2 * HOLE, 0, 7); g.fill(); }) };
      return rim.made;
    }
    orb.addEventListener('pointerenter', ready); orb.addEventListener('focus', ready); orb.addEventListener('pointerdown', ready);
    if (!navigator.connection?.saveData) { const soon = () => setTimeout(() => signal.aborted || ready(), 1200); if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { signal }); }   // the globe is small: have it waiting
    // The window opening round the globe, or closing: the ring grows from the medallion's own size to past the corners of the
    // screen. box is the medallion on screen; wide(on) says when the page is wholly out of sight, and when it is not.
    function opening(box, main, ring, wide) {
      const hole = box.R * HOLE, far = Math.hypot(Math.max(box.x, innerWidth - box.x), Math.max(box.y, innerHeight - box.y)) * 1.06; let was = null;
      Object.assign(ring.style, { left: box.x + 'px', top: box.y + 'px', width: 2 * box.R + 'px', height: 2 * box.R + 'px', transform: '' }); ring.className = 'swoop-ring';
      return { r: hole / UI.EARTH_RIM, each(k, d) {
        const open = ease(0, .50, k) ** 1.5, R = Math.max(hole + (far - hole) * open, Math.hypot(d.x - box.x, d.y - box.y) + d.r * (UI.EARTH_RIM + .004)), out = R >= far;
        if (out !== was) wide(was = out);
        if (out) return null;
        ring.style.transform = `translate(-50%,-50%) scale(${(R / hole).toFixed(4)}) rotate(${(open * 60).toFixed(2)}deg)`; main.style.transform = `scale(${(1 + open * 1.1).toFixed(4)})`;
        return { x: box.x, y: box.y, r: R + 1 };
      } };
    }
    window.FRONT = { orb, surround, opening, get ring() { return rim.c; }, settle: () => { spread(); reveal(list.querySelector('[aria-current]'), true); } };
    async function into() {
      const go = () => { location.href = 'map.html'; }, t0 = performance.now();
      orb.classList.add('going');
      let doc; try { doc = await ready(); await surround(); } catch { return go(); }
      while (!N.drawn('world')) { if (N.plain || performance.now() - t0 > 15000) return go(); N.warm('world', true); await sleep(40); }   // (N.plain: no WebGL, engine.js; the map opens as a page)
      // What the page's 3D windows show now stays in them as a picture while the canvas goes to the globe.
      const seen = [...document.querySelectorAll('.stage')].filter(el => { const r = el.getBoundingClientRect(); return !el.hidden && r.bottom > 0 && r.top < innerHeight; });
      await Promise.race([Promise.all(seen.map(async el => { const c = await N.picture(el); c.className = 'kept'; el.prepend(c); if (el.id === 'cover-stage') window.KEPT = c; })), sleep(600)]);
      const main = document.querySelector('main'), head = document.querySelector('header'), o = orb.getBoundingClientRect(), box = { x: o.left + o.width / 2, y: o.top + o.height / 2, R: o.width / 2 };
      // The front page stays where it is on screen, under the map. It is painted once more and from then on only scaled.
      const pin = (el, z) => { const r = el.getBoundingClientRect(); Object.assign(el.style, { position: 'fixed', top: r.top + 'px', left: 0, right: 0, zIndex: z }); return r; };
      const line = document.getElementById('timeline'), below = line.getBoundingClientRect().top >= innerHeight;
      const m = pin(main, 0); pin(head, 10); if (below) line.style.display = 'none';
      main.style.transformOrigin = `${box.x}px ${box.y - m.top}px`; main.style.willChange = 'transform';
      const rest = [...document.body.children].filter(el => el !== main && el !== head && !/^(SCRIPT|JID-BAR)$/.test(el.tagName));
      const ring = rim.c; mine.abort();
      const canvas = document.getElementById('gl'); canvas.style.opacity = 0;
      N.takeOver();
      rest.forEach(el => el.remove());
      document.body.classList.add('mapp', 'swooping');
      history.pushState(null, '', 'map.html'); document.title = doc.title;
      // The map's own page, less what is here already.
      const at = document.querySelector('body > script'); for (const el of [...doc.body.children]) if (!/^(SCRIPT|JID-BAR|CANVAS)$/.test(el.tagName)) document.body.insertBefore(document.importNode(el, true), at);
      // The ring lies exactly over the medallion's own before it is shown.
      const lens = opening(box, main, ring, on => { if (on) { main.remove(); head.remove(); ring.remove(); } });
      document.body.append(ring);
      const f = window.V616?.f?.['pages/map.js'], s = document.createElement('script'); s.src = 'pages/map.js' + (f ? '?v=' + f : ''); 
      await new Promise((ok, no) => { s.onload = ok; s.onerror = no; document.head.append(s); }).catch(go);
      const v = N.views[0]; while (!v || v.state !== 'ready') { if (performance.now() - t0 > 25000) return location.reload(); await sleep(16); }
      await N.swoop(v, { x: box.x, y: box.y, r: lens.r }, { each: (k, d) => {
        canvas.style.opacity = '';
        if (k > .8) document.body.classList.remove('swooping');
        return lens.each(k, d);
      } });
      document.body.classList.remove('front', 'swooping'); scrollTo(0, 0);
    }
    orb.addEventListener('click', ev => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      ev.preventDefault(); if (off) return; off = true; into().catch(e => { console.error(e); location.href = 'map.html'; });
    });
    // Forward again to the map, from a front page that came of it.
    const path = location.pathname; addEventListener('popstate', () => { if (location.pathname !== path) location.reload(); }, { signal });
    // The plate's button leads the same way.
    document.querySelector('.cta .go').addEventListener('click', ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return; ev.preventDefault(); orb.click(); });
  }

  // Timeline rail and list, all of it or one phase's part.
  const phase = UI.phases($('tl-phases'), () => filter()), shown = () => E.filter(phase.keeps);
  // Two events sit in 1943 and the rest from 2010 on, so the rail skips the empty decades.
  const pos = y => y < 2000 ? 3 + (y - 1942) * 2 : 14 + (y - 2009) / (2028 - 2009) * 84, at = y => pos(y).toFixed(2) + '%';
  const rail = $('rail');
  rail.innerHTML = `<span class="gap" style="left:${at(1946)}"></span>` + [1943, 2010, 2015, 2020, 2025].map(y => `<span class="tick" style="left:${at(y)}">${y}</span>`).join('') +
    E.map(e => `<button class="dot" data-id="${e.id}" style="left:${at(e.y)}" aria-label="${e.year}: ${e.title}"></button>`).join('');
  // Events in the same year would sit on top of each other; push each dot clear of the one before it.
  const all = [...rail.querySelectorAll('.dot')].map((el, i) => ({ el, i, p: pos(E[i].y) })).sort((a, b) => a.p - b.p || a.i - b.i);
  function spread() {
    const w = rail.clientWidth; if (!w) return; const dots = all.filter(d => !d.el.hidden);
    const gap = 19 / w * 100; let prev = -1e9;
    for (const d of dots) { d.q = Math.max(d.p, prev + gap); prev = d.q; }
    let next = 100 - gap / 2;
    for (let i = dots.length - 1; i >= 0; i--) { const d = dots[i]; d.q = Math.min(d.q, next); next = d.q - gap; d.el.style.left = d.q.toFixed(2) + '%'; }
  }
  spread(); window.ResizeObserver && new ResizeObserver(spread).observe(rail);

  const list = $('tl-list');
  list.innerHTML = E.map(e => `<li><button data-id="${e.id}"><b>${e.year.replace('c. ', '')}</b><span>${e.title}</span>${UI.badge(e, 'sm')}</button></li>`).join('');

  const items = [...rail.querySelectorAll('[data-id]'), ...list.querySelectorAll('[data-id]')];
  const stage = $('tl-stage'), still = $('tl-still'), view = N.makeView(stage, null, { onReady: () => points.arrive() }), points = window.VIEWPOINTS.row(view, stage.querySelector('.ctl'));   // its other places to stand (core/viewpoints.js)
  const out = $('tl-copy');
  let current = null;
  function pick(id, scroll) {
    const e = E.find(x => x.id === id); if (!e) return;
    current = id;
    items.forEach(b => b.toggleAttribute('aria-current', b.dataset.id === id));
    out.innerHTML = copy(e);
    $('tl-pos').textContent = `${shown().indexOf(e) + 1} / ${shown().length}`;
    // An event whose scene is not built yet gets a still window in place of the stage.
    const has = UI.hasScene(id);
    stage.hidden = !has; still.hidden = has;
    points.leave();
    if (has) { N.show(view, id); if (view.state === 'ready') points.arrive(); }
    else { still.innerHTML = `<div class="glass" data-glass="${id === 'incursion' ? 'incursion' : 'window'}"></div>`; UI.glass(still); }
    // The arrows lead to the neighbours: have their scene code in the cache.
    const L = shown(), i = L.indexOf(e); [L[i + 1] || L[0], L[i - 1] || L[L.length - 1]].forEach(n => N.soon?.(n.id));
    if (scroll) reveal(list.querySelector(`[data-id="${id}"]`), scroll === 'instant');
  }
  // Bring the item into view inside the list only. scrollIntoView would also scroll the page.
  function reveal(b, instant) {
    if (!b) return;
    const lr = list.getBoundingClientRect(), br = b.getBoundingClientRect(), behavior = instant ? 'instant' : 'smooth';
    if (list.scrollWidth > list.clientWidth + 1) {
      const dx = br.left < lr.left ? br.left - lr.left - 24 : br.right > lr.right ? br.right - lr.right + 24 : 0;
      if (dx) list.scrollBy({ left: dx, behavior });
    } else if (list.scrollHeight > list.clientHeight + 1) {
      const dy = br.top < lr.top ? br.top - lr.top : br.bottom > lr.bottom ? br.bottom - lr.bottom : 0;
      if (dy) list.scrollBy({ top: dy, behavior });
    }
  }
  items.forEach(b => b.addEventListener('click', () => pick(b.dataset.id, b.classList.contains('dot'))));
  const step = d => { const L = shown(), i = L.findIndex(e => e.id === current); pick(L[(i + d + L.length) % L.length].id, true); };
  function filter() {
    const L = shown(), ids = new Set(L.map(e => e.id));
    list.querySelectorAll('[data-id]').forEach(b => { b.parentElement.hidden = !ids.has(b.dataset.id); });
    rail.querySelectorAll('.dot').forEach(b => { b.hidden = !ids.has(b.dataset.id); });
    spread(); pick(ids.has(current) ? current : L[0].id, 'instant');
  }
  $('tl-prev').addEventListener('click', () => step(-1));
  $('tl-next').addEventListener('click', () => step(1));
  pick(E.find(e => e.id === 'battle') ? 'battle' : E[0].id, 'instant');
  FONTS.shown.then(() => reveal(list.querySelector('[aria-current]'), true));
  // The list changes direction at 900px; keep the current event in view.
  matchMedia('(max-width: 900px)').addEventListener('change', () => reveal(list.querySelector('[aria-current]'), true));
}
