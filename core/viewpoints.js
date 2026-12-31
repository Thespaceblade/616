// 616 — more than one place to stand in a scene: two small arrows on the map and the front page that go round its views, and which
// of them this is (1/3). Nothing is shown for a scene with one view.
//
// Which views. The main view comes first, and at most two more: one to three in all. Each has to show something the others do not:
//   the whole place, wide;   the subject, closer;   or what is hidden or too small to see from there.
// An event opens wide (openings.js) and is looked round by turning and zooming: what can be found that way is not another view.
// The same thing from a little to the side is not a view. A scene's other cameras belong on its page in dev/.
//
// A scene says where its viewpoints are with one line beside its entry in the registry:
//
//   SC.<key>.points = S => [ { id, name, ... }, ... ]      in the order the arrows go; called when the finished scene S is on screen
//
//   id, name      a short word for the code, and a few words that say what is seen (read out by screen readers, and the arrow's tooltip)
//   and the camera, in the scene's own metres (the same as S.cam):
//   p, t, fov     the eye, what it looks at, the field of view
//   eye: true     a person's eye: the camera turns about a point 2.4 m ahead of it, so a drag looks round and does not circle t
//   orbit, maxPolar, camFloor     how far it may be turned and how low it may go, as S.orbit, S.maxPolar and S.camFloor say
//                                 for the main view; those are used where a point leaves them out
//   near                          how close to the eye things are still drawn, in metres; left out, as in the main view (.5, unless the scene set
//                                 S.nearest, where this is put)
//   scale: { size, ... }          seen by an eye of another size than the main view's: Ant-Man's, .015 (core/scale.js, docs/scale.md, which the
//                                 scene has to load). It brings its own near and camFloor. With glide the camera shrinks or grows on the way,
//                                 in secs seconds (4), past the places in via: [{ p, t }, ...] if a straight way would cut through something
//   or, for a scene that has to be built for where it is seen from (finer figures and rubble close by):
//   stand: id => { ... }          tells the scene's own code which viewpoint to build for, '' for the main view. The scene is
//                                 then built once more for it, behind the cloud, with the camera and limits that build sets
//                                 (S.cam and the rest); p, t and fov are not read.
//
//   glide: true                   the camera travels to it in the open. Only where the way is clear from the main view and from every other
//                                 point that glides; lift: metres it rises on the way, over what stands between.
//
// Without glide the camera goes through the cloud the flights go through (engine.js), never through the houses. With reduced
// motion it is simply there.
// Any point, of either kind, may also have
//   only: [objects]                things drawn only while that viewpoint is chosen (what is behind the camera in the main view, say).
//                                 The scene makes them with visible = false. They are shown inside the cloud, before the camera is
//                                 put there, and hidden again when another viewpoint is chosen or the view goes somewhere else.
// The main view is called "Main view". An entry { id: '', name: 'The team' } gives it a name of the scene's own; it has no camera.
// A scene that has nowhere else to stand after all (with ?still=0, say) returns [], and has no arrows.
//
//   const row = VIEWPOINTS.row(view, host)     puts the arrows in host, for one view of engine.js. An arrow's data-point is the id of the
//                                              view it leads to, so with three views or fewer each can be gone to directly (tools/perf)
//   row.arrive()                               the view's scene has been finished (opts.onReady)
//   row.leave()                                the view is about to go somewhere else
//   row.ahead()                                the scenes its viewpoints will need, to be made ready early (NYC.next)
{
  const T = THREE, AHEAD = 2.4, reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LIMITS = ['minDistance', 'maxDistance', 'minPolarAngle', 'maxPolarAngle', 'minAzimuthAngle', 'maxAzimuthAngle'];

  // The scene built for one of its viewpoints is a scene of its own to the engine (kept, let go and built like any other), under
  // a name of its own. To everything that asks what it is (its hour, its weather, its grade) it is the event's scene still.
  const other = (key, c) => {
    const name = key + '~' + c.id, def = SC[key];
    SC[name] ||= { ...def, when: def.when || window.LOOK?.WHEN[key], points: null, async build(S, D) {
      Object.defineProperty(S, 'key', { get: () => key, set() {}, configurable: true });
      c.stand(c.id); try { await def.build(S, D); } finally { c.stand(''); }
      S.point = c.id;
    } };
    return name;
  };

  // The camera at a viewpoint, with the limits engine.js would have set had the scene opened there.
  function shot(v, c, main) {
    const S = v.S, p = new T.Vector3(...c.p), t = new T.Vector3(...c.t), orbit = c.orbit || S.orbit0 || S.orbit;   // (orbit0: the scene's own, before openings.js widened it for the opening)
    const own = c.scale && window.SCALE ? SCALE.full(c.scale) : null, scale = own || main.scale;
    if (c.eye) t.sub(p).setLength(AHEAD * (scale ? scale.unit : 1)).add(p);
    const d = p.distanceTo(t), az = Math.atan2(p.x - t.x, p.z - t.z), lim = { minDistance: d * .25, maxDistance: d * 2.4, minPolarAngle: 0, maxPolarAngle: c.maxPolar || S.maxPolar || Math.PI * .49, minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity };
    if (S.frozen && orbit) {
      if (orbit.az) [lim.minAzimuthAngle, lim.maxAzimuthAngle] = orbit.az.map(a => az + a);
      if (orbit.dist) [lim.minDistance, lim.maxDistance] = orbit.dist.map(k => d * k);
      if (orbit.polar) [lim.minPolarAngle, lim.maxPolarAngle] = orbit.polar;
    }
    return { p, t, fov: c.fov, lim, floor: c.camFloor ?? (own || main).floor, near: c.near ?? (own || main).near, scale, secs: c.secs, via: c.via };
  }
  const sized = (S, scale) => { if (window.SCALE) SCALE.put(S, scale); };
  function set(v, { p, t, fov, lim, floor, near, scale }) {
    sized(v.S, scale);
    v.controls.enabled = true; Object.assign(v.controls, lim); v.home = { p: p.clone(), t: t.clone(), fov }; v.S.camFloor = floor; v.S.nearest = near; v.azimuth = Math.atan2(p.x - t.x, p.z - t.z); v.hot = -1;
    NYC.resetView(v); NYC.redraw(3);
  }

  // Where the camera comes to rest at a place: a few are set just outside their own limits, and the controls take them back in.
  function rest(v, { p, t, lim, floor }) {
    const s = new T.Spherical().setFromVector3(p.clone().sub(t)), in_ = (x, a, b) => Math.max(a, Math.min(b, x));
    s.phi = in_(s.phi, lim.minPolarAngle, lim.maxPolarAngle); s.radius = in_(s.radius, lim.minDistance, lim.maxDistance);
    const q = new T.Vector3().setFromSpherical(s).add(t); if (v.S.maxPolar) q.y = Math.max(q.y, floor ?? .8); return q;
  }
  // The way there in the open: engine.js carries the camera (v.fly), free of the limits of both ends, and nobody turns it meanwhile.
  function glide(v, to, look, lift, by) {
    const c = v.controls; c.enableDamping = false; c.update(); c.enableDamping = true;   // what is left of the last drag would push it off its way
    Object.assign(c, { enabled: false, autoRotate: false, minDistance: 0, maxDistance: Infinity, minPolarAngle: 0, maxPolarAngle: Math.PI, minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity });
    v.S.camFloor = Math.min(v.S.camFloor ?? .8, to.floor ?? .8); v.home = { p: to.p.clone(), t: to.t.clone(), fov: to.fov }; v.swing = 0; v.hot = -1;
    // To an eye of another size: distance, near plane, focus and shadow change together, in ratio (core/scale.js between).
    if ((to.scale || v.S.scaling) && window.SCALE) {
      v.S.camFloor = -1e9;
      v.fly = { quiet: true, secs: by?.secs || 4, path: SCALE.between(v.S, { p: v.cam.position.clone(), t: c.target.clone(), fov: v.cam.fov, scale: v.S.scaling }, { p: rest(v, to), t: look, fov: to.fov, scale: to.scale }, { via: by?.via && (to.via ? by.via : [...by.via].reverse()) }) };
      return;
    }
    v.fly = { quiet: true, f0: v.cam.fov, f1: to.fov, p0: v.cam.position.clone(), q0: c.target.clone(), p1: rest(v, to), q1: look, lift };
  }

  function row(v, host) {
    const el = document.createElement('div'); el.className = 'points'; el.hidden = true; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Views of this scene');
    el.innerHTML = '<button type="button" class="prev"></button><span class="at" aria-hidden="true"></span><span class="said" role="status"></span><button type="button" class="next"></button>'; host.prepend(el);
    const [prev, at, said, next] = el.children;
    // key: the event on screen; list: its viewpoints; first: the name of its main view; now: the one chosen ('' the main view); main: the camera the event opened
    // with, and S the scene it belongs to; turn: counts the choices, so that a later one ends the wait of an earlier one.
    let key = null, list = [], first = '', now = '', main = null, turn = 0, moving = false;
    // What the arrows lead to from here, round and round, and which view this is.
    const press = said_ => {
      const all = [{ id: '', name: first }, ...list], n = all.length, i = Math.max(0, all.findIndex(c => c.id === now));
      for (const [b, c, w] of [[prev, all[(i + n - 1) % n], 'Previous'], [next, all[(i + 1) % n], 'Next']]) { b.dataset.point = c.id; b.setAttribute('aria-label', `${w} view: ${c.name}`); b.title = c.name; }
      at.textContent = `${i + 1}/${n}`; said.textContent = said_ ? `View ${i + 1} of ${n}: ${all[i].name}` : '';
    };
    const find = id => list.find(c => c.id === id), sceneOf = id => { const c = find(id); return c?.stand ? other(key, c) : key; };
    const until = (test, mine) => new Promise(ok => { (function look() { if (turn !== mine) ok(false); else if (test()) ok(true); else requestAnimationFrame(look); })(); });
    const show = id => { for (const c of list) for (const o of c.only || []) o.visible = c.id === id; };
    const place = () => { const c = find(now); show(now); if (c && !c.stand) set(v, shot(v, c, main)); else if (main && main.S === v.S) set(v, main); };

    async function choose(id) {
      if (id === now && !moving) { NYC.resetView(v); return; }
      const from = now;
      const mine = ++turn, want = sceneOf(id), open = i => !i || !!find(i).glide, clear = open(now) && open(id); now = id; press(true);
      if (want !== v.key) { moving = true; NYC.show(v, want); return; }   // on through arrive()
      if (v.state !== 'ready') return;                                    // the scene is on its way already, and arrive() puts the camera there
      moving = true;
      if (clear && !reduce() && !v.mist && main?.S === v.S) {
        const c = find(id); show(id); glide(v, c ? shot(v, c, main) : main, c ? new T.Vector3(...c.t) : main.t.clone(), (c || find(from))?.lift || 0, c || find(from));
        if (!await until(() => !v.fly, mine)) return;
        moving = false; place(); return;
      }
      if (!reduce()) { v.cloak(); if (!await until(() => v.mist?.veil >= 1, mine)) return; }
      place();
      let drawn = 0; if (v.mist && !await until(() => ++drawn > 3, mine)) return;   // what has not been drawn before goes to the graphics card inside the cloud, not as it opens
      moving = false; if (v.mist) v.part();
    }
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(b.dataset.point); });
    // A scene built for a viewpoint takes a moment: it starts when the pointer or the keyboard comes to its arrow.
    let lean = 0; const near = e => { const b = e.target.closest?.('button'), c = b && find(b.dataset.point); clearTimeout(lean); if (c?.stand && c.id !== now) lean = setTimeout(() => NYC.warm(sceneOf(c.id), true), 60); };
    el.addEventListener('pointerover', near); el.addEventListener('focusin', near); el.addEventListener('pointerleave', () => clearTimeout(lean));

    // The objects of the scene on screen, which is not the same one in a build for a viewpoint.
    function read(S) {
      show(null); let all = []; try { all = SC[S.key]?.points?.(S) || []; } catch (e) { console.error('viewpoints', S.key, e); }
      list = all.filter(c => c.id); first = all.find(c => !c.id)?.name || 'Main view'; show(null);
    }
    function leave() {
      turn++; clearTimeout(lean); show(null); if (v.controls) v.controls.enabled = true;
      if (main && !main.S.dropped) { main.S.camFloor = main.floor; main.S.nearest = main.near; sized(main.S, main.scale); }
      if (main && main.S === v.S && v.controls) {   // shown again without a flight, it is at its main view
        v.home = { p: main.p, t: main.t, fov: main.fov }; Object.assign(v.controls, main.lim); if (moving && v.mist && !v.mist.open) v.part();
      }
      v.points = null; v.ctlW = 0; key = main = null; list = []; now = ''; moving = false; el.hidden = true; at.textContent = said.textContent = ''; for (const b of [prev, next]) delete b.dataset.point;
    }
    function arrive() {
      const S = v.S, own = S.point ? null : { S, p: v.home.p.clone(), t: v.home.t.clone(), fov: v.home.fov, lim: Object.fromEntries(LIMITS.map(k => [k, v.controls[k]])), floor: S.camFloor, near: S.nearest, scale: S.scaling };
      if (key && S.key === key) {   // from one of its viewpoints to another, by way of another build
        read(S); if (own) { main = main?.S === S ? main : own; } moving = false; place(); return;
      }
      leave();
      read(S); if (!list.length) return;
      key = S.key; main = own; v.points = list;
      // A flight that turned back before it had left can end in the build for a viewpoint. An event opens at its main view.
      if (S.point) { now = S.point; v.key = sceneOf(now); choose(''); }
      press(); const mine = turn; until(() => !v.mist && !v.trip && v.state === 'ready', mine).then(ok => { if (ok) { el.hidden = false; v.ctlW = 0; } });
    }
    const ahead = () => list.filter(c => c.stand && c.id !== now).slice(0, 2).map(c => sceneOf(c.id));
    return { el, arrive, leave, ahead };
  }
  window.VIEWPOINTS = { row };
}
