{
  const E = window.EVENTS, N = window.NYC, UI = window.UI;
  const $ = id => document.getElementById(id);
  const copy = e => `
    ${UI.script(e.title, 15)}
    <p class="yr">${e.year}</p>
    <h2>${e.title}</h2>
    ${e.place ? `<p class="meta"><span>${e.place}</span>${e.boro ? `<span>${e.boro}</span>` : ''}</p>` : ''}
    <p>${e.text}</p>
    <p class="after">${e.after}</p>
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

  // The cover: through the window the scenes of UI.reel(), one fading into the next; below it the 616 plate and, in a
  // round window, the Earth in stained glass.
  N.makeReel($('cover-stage'), UI.reel(), { rest: UI.featuredScene() });
  const cover = $('cover-glass'), orb = $('orb');
  cover.rose = () => { const c = cover.getBoundingClientRect(), o = orb.getBoundingClientRect(); return { x: o.left + o.width / 2 - c.left, y: o.top + o.height / 2 - c.top, r: o.width / 2 }; };
  UI.glass(); UI.bands();
  document.fonts?.ready.then(() => { cover._w = 0; UI.draw(cover); });
  if (matchMedia('(pointer: coarse)').matches) $('orb-verb').textContent = 'Tap';

  // Into the glass: the stained-glass Earth becomes the real one, the window opens round it, and the page turns into
  // the map (map.html) without a page load. Both pages load the same scripts but their own, so the map's markup is all
  // that is missing. If anything is late or fails, or motion is unwelcome, the link is an ordinary link.
  {
    let page = null, off = false;
    const ready = () => { page = page || fetch('map.html').then(r => r.ok ? r.text() : Promise.reject(new Error('map.html ' + r.status))).then(t => new DOMParser().parseFromString(t, 'text/html')); page.catch(() => { page = null; }); if (!N.has('world')) N.warm('world'); return page; };
    const sleep = ms => new Promise(r => setTimeout(r, ms)), ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    orb.addEventListener('pointerenter', ready); orb.addEventListener('focus', ready); orb.addEventListener('pointerdown', ready);
    if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(ready, 4000));   // the globe is small: have it waiting
    async function into() {
      const go = () => { location.href = 'map.html'; }, t0 = performance.now();
      orb.classList.add('going');
      let doc; try { doc = await ready(); } catch { return go(); }
      N.warm('world', true);
      while (!N.drawn('world')) { if (performance.now() - t0 > 15000) return go(); await sleep(40); }
      // What the page's 3D windows show now stays in them as a picture while the canvas goes to the globe.
      const seen = [...document.querySelectorAll('.stage')].filter(el => { const r = el.getBoundingClientRect(); return !el.hidden && r.bottom > 0 && r.top < innerHeight; });
      await Promise.race([Promise.all(seen.map(async el => { const c = await N.picture(el); c.className = 'kept'; el.prepend(c); })), sleep(600)]);
      const main = document.querySelector('main'), head = document.querySelector('header'), o = orb.getBoundingClientRect(), box = { x: o.left + o.width / 2, y: o.top + o.height / 2, R: o.width / 2 * 200 / 202 };
      // The front page stays where it is on screen, under the map.
      const pin = (el, z) => { const r = el.getBoundingClientRect(); Object.assign(el.style, { position: 'fixed', top: r.top + 'px', left: 0, right: 0, zIndex: z }); return r; };
      const m = pin(main, 0); pin(head, 10);
      const rest = [...document.body.children].filter(el => el !== main && el !== head && !/^(SCRIPT|JID-BAR)$/.test(el.tagName));
      const ring = document.createElement('div'), pane = document.createElement('div'); ring.className = 'swoop-ring'; pane.className = 'swoop-pane';
      ring.innerHTML = orb.querySelector('svg').outerHTML; ring.querySelector('.rose-earth').remove(); ring.querySelector('.rose-field').remove();
      pane.innerHTML = `<svg viewBox="-100 -100 200 200" width="100%" height="100%">${UI.earthDisc()}</svg>`;
      const canvas = document.getElementById('gl'); canvas.style.clipPath = 'circle(0)'; canvas.style.opacity = 0;
      N.takeOver();
      rest.forEach(el => el.remove());
      document.body.classList.add('mapp', 'swooping');
      history.pushState(null, '', 'map.html'); document.title = doc.title;
      // The map's own page, less what is here already.
      const at = document.querySelector('body > script'); for (const el of [...doc.body.children]) if (!/^(SCRIPT|JID-BAR|CANVAS)$/.test(el.tagName)) document.body.insertBefore(document.importNode(el, true), at);
      // Both lie exactly over the medallion before they are shown.
      const r0 = box.R * UI.EARTH_R / 100;
      Object.assign(pane.style, { left: box.x + 'px', top: box.y + 'px', transform: `translate(-50%,-50%) scale(${r0 / 100})` }); Object.assign(ring.style, { left: box.x + 'px', top: box.y + 'px', width: 2 * box.R * 1.01 + 'px', height: 2 * box.R * 1.01 + 'px' });
      document.body.append(pane, ring);
      const f = window.V616?.f?.['pages/map.js'], s = document.createElement('script'); s.src = 'pages/map.js' + (f ? '?v=' + f : ''); 
      await new Promise((ok, no) => { s.onload = ok; s.onerror = no; document.head.append(s); }).catch(go);
      const v = N.views[0]; while (!v || v.state !== 'ready') { if (performance.now() - t0 > 25000) return location.reload(); await sleep(16); }
      main.style.transformOrigin = `${box.x}px ${box.y - m.top}px`;
      const far = Math.hypot(Math.max(box.x, innerWidth - box.x), Math.max(box.y, innerHeight - box.y)) * 1.06;
      let gone = false;
      await N.swoop(v, { x: box.x, y: box.y, r: r0 }, { each: (k, d) => {
        // The pane melts off the real Earth; the ring round it rushes out past the edges of the window.
        const melt = ease(.05, .30, k), open = ease(.10, .52, k) ** 1.6, hole = box.R * UI.RING_R / 100, R = hole + (far - hole) * open;
        canvas.style.opacity = ease(0, .09, k); canvas.style.clipPath = open >= 1 ? 'none' : `circle(${R.toFixed(1)}px at ${box.x}px ${box.y}px)`;
        pane.style.opacity = 1 - melt; pane.style.transform = `translate(-50%,-50%) translate(${(d.x - box.x).toFixed(1)}px,${(d.y - box.y).toFixed(1)}px) scale(${(d.r / 100).toFixed(4)})`;
        ring.style.transform = `translate(-50%,-50%) scale(${(R / hole).toFixed(4)}) rotate(${(open * 50).toFixed(2)}deg)`;
        if (open < 1) main.style.transform = `scale(${(1 + open * 1.1).toFixed(4)})`; else if (!gone) { gone = true; main.remove(); head.remove(); ring.remove(); pane.remove(); }
        if (k > .8) document.body.classList.remove('swooping');
      } });
      canvas.style.opacity = canvas.style.clipPath = ''; document.body.classList.remove('front', 'swooping'); scrollTo(0, 0);
    }
    orb.addEventListener('click', ev => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      ev.preventDefault(); if (off) return; off = true; into().catch(e => { console.error(e); location.href = 'map.html'; });
    });
    // The plate's button leads the same way.
    document.querySelector('.cta .go').addEventListener('click', ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return; ev.preventDefault(); orb.click(); });
  }

  // Timeline rail and list, all of it or one place's part.
  const place = UI.places($('tl-places'), () => filter()), shown = () => E.filter(e => !place.get() || UI.whereOf(e) === place.get());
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

  const stage = $('tl-stage'), still = $('tl-still'), view = N.makeView(stage, null);
  const out = $('tl-copy');
  let current = null;
  function pick(id, scroll) {
    const e = E.find(x => x.id === id); if (!e) return;
    current = id;
    document.querySelectorAll('[data-id]').forEach(b => b.toggleAttribute('aria-current', b.dataset.id === id));
    out.innerHTML = copy(e);
    $('tl-pos').textContent = `${shown().indexOf(e) + 1} / ${shown().length}`;
    // An event whose scene is not built yet gets a still window in place of the stage.
    const has = UI.hasScene(id);
    stage.hidden = !has; still.hidden = has;
    if (has) N.show(view, id);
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
  document.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => pick(b.dataset.id, b.classList.contains('dot'))));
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
  document.fonts?.ready.then(() => reveal(list.querySelector('[aria-current]'), true));
  // The list changes direction at 900px; keep the current event in view.
  matchMedia('(max-width: 900px)').addEventListener('change', () => reveal(list.querySelector('[aria-current]'), true));
}
