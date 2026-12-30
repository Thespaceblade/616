// 616 — more than one place to stand in a scene: a small row of buttons on the map, the main view and each of the scene's
// other viewpoints. Nothing is shown for a scene without them.
//
// A scene says where its viewpoints are with one line beside its entry in the registry:
//
//   SC.<key>.points = S => [ { id, name, ... }, ... ]      in the order of the buttons; called when the finished scene S is on screen
//
//   id, name      a short word for the code, and the few words on the button
//   and the camera, in the scene's own metres (the same as S.cam):
//   p, t, fov     the eye, what it looks at, the field of view
//   eye: true     a person's eye: the camera turns about a point 2.4 m ahead of it, so a drag looks round and does not circle t
//   orbit, maxPolar, camFloor     how far it may be turned and how low it may go, as S.orbit, S.maxPolar and S.camFloor say
//                                 for the main view; those are used where a point leaves them out
//   or, for a scene that has to be built for where it is seen from (finer figures and rubble close by):
//   stand: id => { ... }          tells the scene's own code which viewpoint to build for, '' for the main view. The scene is
//                                 then built once more for it, behind the cloud, with the camera and limits that build sets
//                                 (S.cam and the rest); p, t and fov are not read.
//
// Between two viewpoints the camera goes through the cloud the flights go through (engine.js), never through the houses. With
// reduced motion it is simply there.
//   const row = VIEWPOINTS.row(view, host)     puts the buttons in host, for one view of engine.js
//   row.arrive()                               the view's scene has been finished (opts.onReady)
//   row.leave()                                the view is about to go somewhere else
{
  const T = THREE, AHEAD = 2.4, reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LIMITS = ['minDistance', 'maxDistance', 'minPolarAngle', 'maxPolarAngle', 'minAzimuthAngle', 'maxAzimuthAngle'];

  // The scene built for one of its viewpoints is a scene of its own to the engine (kept, let go and built like any other), under
  // a name of its own. To everything that asks what it is (its hour, its weather, its grade) it is the event's scene still.
  const other = (key, c) => {
    const name = key + '~' + c.id, def = SC[key];
    SC[name] ||= { ...def, points: null, async build(S, D) {
      Object.defineProperty(S, 'key', { get: () => key, set() {}, configurable: true });
      c.stand(c.id); try { await def.build(S, D); } finally { c.stand(''); }
      S.point = c.id;
    } };
    return name;
  };

  // Stand a view's camera at a viewpoint, with the limits engine.js would have set had the scene opened there.
  function stand(v, c, floor) {
    const S = v.S, p = new T.Vector3(...c.p), t = new T.Vector3(...c.t), orbit = c.orbit || S.orbit;
    if (c.eye) t.sub(p).setLength(AHEAD).add(p);
    const d = p.distanceTo(t), az = Math.atan2(p.x - t.x, p.z - t.z), lim = { minDistance: d * .25, maxDistance: d * 2.4, minPolarAngle: 0, maxPolarAngle: c.maxPolar || S.maxPolar || Math.PI * .49, minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity };
    if (S.frozen && orbit) {
      if (orbit.az) [lim.minAzimuthAngle, lim.maxAzimuthAngle] = orbit.az.map(a => az + a);
      if (orbit.dist) [lim.minDistance, lim.maxDistance] = orbit.dist.map(k => d * k);
      if (orbit.polar) [lim.minPolarAngle, lim.maxPolarAngle] = orbit.polar;
    }
    set(v, { p, t, fov: c.fov, lim, floor: c.camFloor ?? floor });
  }
  function set(v, { p, t, fov, lim, floor }) {
    const o = v.controls;
    o.enableDamping = false; o.update(); o.enableDamping = true;   // what is left of the last drag
    Object.assign(o, lim); v.home = { p: p.clone(), t: t.clone(), fov }; v.S.camFloor = floor; v.azimuth = Math.atan2(p.x - t.x, p.z - t.z); v.hot = -1;
    NYC.resetView(v); NYC.redraw(3);
  }

  function row(v, host) {
    const el = document.createElement('div'); el.className = 'points'; el.hidden = true; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Viewpoints'); host.prepend(el);
    // key: the event on screen; list: its viewpoints; now: the one chosen ('' the main view); main: the camera the event opened
    // with, and S the scene it belongs to; turn: counts the choices, so that a later one ends the wait of an earlier one.
    let key = null, list = [], now = '', main = null, turn = 0, moving = false;
    const press = () => el.querySelectorAll('button').forEach(b => { const on = b.dataset.point === now; b.setAttribute('aria-pressed', on); if (on && el.scrollWidth > el.clientWidth) el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2 }); });
    const find = id => list.find(c => c.id === id), sceneOf = id => { const c = find(id); return c?.stand ? other(key, c) : key; };
    const until = (test, mine) => new Promise(ok => { (function look() { if (turn !== mine) ok(false); else if (test()) ok(true); else requestAnimationFrame(look); })(); });
    const place = () => { const c = find(now); if (c && !c.stand) stand(v, c, main.floor); else if (main && main.S === v.S) set(v, main); };

    async function choose(id) {
      if (id === now && !moving) { NYC.resetView(v); return; }
      const mine = ++turn, want = sceneOf(id); now = id; press();
      if (want !== v.key) { moving = true; NYC.show(v, want); return; }   // on through arrive()
      if (v.state !== 'ready') return;                                    // the scene is on its way already, and arrive() puts the camera there
      moving = true;
      if (!reduce()) { v.cloak(); if (!await until(() => v.mist?.veil >= 1, mine)) return; }
      place(); moving = false; if (v.mist) v.part();
    }
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(b.dataset.point); });
    // A scene built for a viewpoint takes a moment: it starts when the pointer or the keyboard comes to its button.
    let lean = 0; const near = e => { const b = e.target.closest?.('button'), c = b && find(b.dataset.point); clearTimeout(lean); if (c?.stand && c.id !== now) lean = setTimeout(() => NYC.warm(sceneOf(c.id), true), 60); };
    el.addEventListener('pointerover', near); el.addEventListener('focusin', near); el.addEventListener('pointerleave', () => clearTimeout(lean));

    const leave = () => { turn++; clearTimeout(lean); if (main && !main.S.dropped) main.S.camFloor = main.floor; key = main = null; list = []; now = ''; moving = false; el.hidden = true; el.textContent = ''; };
    function arrive() {
      const S = v.S, own = S.point ? null : { S, p: v.home.p.clone(), t: v.home.t.clone(), fov: v.home.fov, lim: Object.fromEntries(LIMITS.map(k => [k, v.controls[k]])), floor: S.camFloor };
      if (key && S.key === key) {   // from one of its viewpoints to another, by way of another build
        if (own) { main = main?.S === S ? main : own; } moving = false; place(); return;
      }
      leave();
      const points = SC[S.key]?.points; if (!points) return;
      try { list = points(S) || []; } catch (e) { console.error('viewpoints', S.key, e); }
      if (!list.length) { list = []; return; }
      key = S.key; main = own;
      el.innerHTML = [{ id: '', name: 'Main view' }, ...list].map(c => `<button type="button" data-point="${c.id}">${c.name}</button>`).join('');
      // A flight that turned back before it had left can end in the build for a viewpoint. An event opens at its main view.
      if (S.point) { now = S.point; v.key = sceneOf(now); choose(''); }
      press(); const mine = turn; until(() => !v.mist && !v.trip && v.state === 'ready', mine).then(ok => { if (ok) { el.hidden = false; press(); } });
    }
    return { el, arrive, leave };
  }
  window.VIEWPOINTS = { row };
}
