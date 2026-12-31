// 616 | One scene seen by eyes of very different size: a person's (1.7 m), Ant-Man's (15 mm), and smaller than a millimetre.
// How to use it: docs/scale.md. To see it: dev/scale.html. Materials: core/scale-surface.js; dust, drops, small impacts: core/scale-fx.js.
//
// Everything is built at its true size in metres, always. Nothing is enlarged to look small. What changes is the eye:
//
//   S.unit       the eye's height over a person's (1.7 m): 1 for a person, .0088 for Ant-Man. The engine and the look (engine.js, look.js,
//                viewpoints.js) read it wherever they have a length in metres that was set for a person: the near plane, the shadow's reach,
//                bias and penumbra, reflections, contact patches, how far the camera may be moved before it is drawn again.
//                A scene that never calls SCALE has no S.unit, and is drawn exactly as it was before this file existed.
//   S.scaling    what SCALE.use was given for the view on screen, made complete
//   S.dof        its lens, for the depth of field pass of look.js: { aperture, focus, deep, lens, at }
//
//   SCALE.use(S, { size, focus, aperture, deep, lens, floor, near, room, span })
//       size      height of the eye's owner in metres
//       focus     metres from the eye to what is sharp (it follows when the view is zoomed); left out: what the camera looks at
//       aperture  f-number of the lens, as on a camera: 2.8 blurs a lot, 22 a little; 0: everything sharp. Left out: by size (SCALE.stop)
//       deep      metres on each side of the focus in which everything stays sharp, so that a figure is not cut in two by it (.35 of size)
//       lens      focal length in metres; left out: the one a full-frame camera needs for the view's angle
//       floor     the lowest the eye may go, metres (height of the surface it stands on, and a little)
//       near      metres; left out: a sixteenth of size
//       room      how far from what is looked at the sun must still be kept out by walls and roof, metres (6)
//       span      least radius of the sharp part of the sun's shadow, in heights of the eye's owner (8)
//   A viewpoint of SC.<key>.points takes the same as  scale: { ... }  (viewpoints.js).
(() => {
  'use strict';
  const T = THREE, MAN = 1.7, { min, max, log, exp, abs, cosh, sinh, tanh, asinh, atan2, asin, sin, cos, PI } = Math;
  const V = a => a && a.isVector3 ? a.clone() : new T.Vector3(...a), clamp = (x, a, b) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k;
  const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // between two lengths in ratio: half way from 1.7 m to 15 mm is 16 cm
  const ratio = (a, b, k) => a > 0 && b > 0 ? a * exp(log(b / a) * k) : mix(a, b, k);

  // ---------- the eye
  // The f-number that goes with a size when none is given. A person's eye in a room sees nearly all of it sharp; a real macro lens
  // stopped well down is what small things are known by.
  // Under that size it is a microscope's: the smaller the thing, the wider the lens is open for its length.
  const stop = size => size >= 1 ? 0 : size >= .015 ? min(32, 22 * Math.pow(size / .015, .12)) : max(.7, 22 * size / .015);
  const near = size => size / 16;
  // What use() was given, made complete.
  function full(o) {
    const size = clamp(o.size || MAN, 1e-5, 1e4);
    return { size, unit: size / MAN, focus: o.focus ?? null, aperture: o.aperture ?? stop(size), lens: o.lens || 0, deep: o.deep ?? size * .35, floor: o.floor ?? size * .3, near: o.near || near(size), room: o.room || 6, span: o.span || 8 };
  }
  // Puts a complete setting on a scene, or takes it off again (null): the scene is then as if it had never had one.
  function put(S, c) {
    if (!c) { if (S.scaling) { delete S.unit; delete S.scaling; delete S.dof; } return null; }
    const first = !S.scaling; S.scaling = c; S.unit = c.unit;
    if (first && S._lookDone) window.LOOK?.late?.(S);   // materials get their shadow code for small eyes: a scene that calls use() while it is built has it from the start
    S.dof = c.aperture ? { aperture: c.aperture, focus: c.focus, lens: c.lens, deep: c.deep, at: null } : null;   // at: the distance to the target when focus was set (look.js fills it in)
    return c;
  }
  function use(S, o = {}) { const c = put(S, full(o)); S.nearest = c.near; S.camFloor = c.floor; if (S.maxPolar == null) S.maxPolar = PI * .56; return c; }

  // ---------- from one scale to another without a cut
  // A camera's place is what it looks at, how far off, and from which side. The distance changes in ratio: as many tenfold steps
  // a second at the end as at the start. What it looks at moves so that it crosses the picture at an even pace however small the
  // picture has become (van Wijk and Nuij, Smooth and efficient zooming and panning, 2003); far apart, it rises on the way.
  const RHO = 1.2;
  function zoompan(D, w0, w1, rise = true) {
    const flat = D < 1e-3 * min(w0, w1);
    if (flat || !rise) return k => { const w = ratio(w0, w1, k); return { w, u: abs(w1 / w0 - 1) < 1e-6 ? k : (w - w0) / (w1 - w0) }; };
    const r2 = RHO * RHO, b = (w, s) => (w1 * w1 - w0 * w0 + s * r2 * r2 * D * D) / (2 * w * r2 * D), r0 = -asinh(b(w0, 1)), r1 = -asinh(b(w1, -1)), S = r1 - r0;
    return k => k <= 0 ? { w: w0, u: 0 } : k >= 1 ? { w: w1, u: 1 } : { w: w0 * cosh(r0) / cosh(S * k + r0), u: w0 / r2 * (cosh(r0) * tanh(S * k + r0) - sinh(r0)) / D };
  }
  const pose = c => { const p = V(c.p), t = V(c.t), o = p.clone().sub(t), d = o.length() || 1e-9; return { t, d, el: asin(clamp(o.y / d, -1, 1)), az: atan2(o.x, o.z), fov: c.fov || 45 }; };
  const lens = f => Math.tan(f * PI / 360), angle = t => Math.atan(t) * 360 / PI;
  // -> f(k, eye, target): sets both vectors and returns { fov, d (eye to target), k (how much of the size has changed) }
  // via: [{ p, t }, ...]: places the eye has to pass, over a rim, between two curtains. What it looks at there (t) may be left out.
  function path(a, b, { rise = true, via } = {}) {
    if (via?.length) return through([a, ...via, b]);
    const A = pose(a), B = pose(b), at = zoompan(A.t.distanceTo(B.t), A.d, B.d, rise), turn = atan2(sin(B.az - A.az), cos(B.az - A.az));
    return (k, eye, target) => {
      const { w, u } = at(k), az = A.az + turn * k, el = mix(A.el, B.el, k);
      target.lerpVectors(A.t, B.t, u);
      eye.set(sin(az) * cos(el), sin(el), cos(az) * cos(el)).multiplyScalar(w).add(target);
      return { fov: angle(ratio(lens(A.fov), lens(B.fov), k)), d: w, k };
    };
  }
  // A smooth line through all the places, walked at a pace in proportion to how far off the thing looked at is: metres a second in
  // the room, millimetres a second on the floor of the tub.
  function through(P) {
    const n = P.length, ps = P.map(c => V(c.p)), ts = P.map(c => c.t ? V(c.t) : null), end = ts[n - 1], N = 600;
    for (let i = 1; i < n - 1; i++) ts[i] ||= ts[0].clone().lerp(end, i / (n - 1));
    const eyes = new T.CatmullRomCurve3(ps, false, 'centripetal'), aims = new T.CatmullRomCurve3(ts, false, 'centripetal'), far = ps.map((p, i) => max(1e-9, p.distanceTo(ts[i])));
    const wide = s => { const x = s * (n - 1), i = min(n - 2, Math.floor(x)); return ratio(far[i], far[i + 1], x - i); };
    const sum = [0], p = ps[0].clone(), q = p.clone(), t0 = ts[0].clone(), t1 = t0.clone();
    for (let i = 1; i <= N; i++) { const s = i / N; eyes.getPoint(s, q); aims.getPoint(s, t1); sum.push(sum[i - 1] + (q.distanceTo(p) + .5 * t1.distanceTo(t0)) / wide(s) + abs(log(wide(s) / wide(s - 1 / N)))); p.copy(q); t0.copy(t1); }
    return (k, eye, target) => {
      const want = clamp(k, 0, 1) * sum[N]; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (sum[m] <= want) lo = m; else hi = m; }
      const s = (lo + (want - sum[lo]) / (sum[hi] - sum[lo] || 1)) / N; eyes.getPoint(s, eye); aims.getPoint(s, target);
      const all = log(far[n - 1] / far[0]), done = abs(all) > .05 ? clamp(log(wide(s) / far[0]) / all, 0, 1) : k;
      return { fov: angle(ratio(lens(P[0].fov || 45), lens(P[n - 1].fov || 45), k)), d: eye.distanceTo(target), k: k <= 0 ? 0 : k >= 1 ? 1 : done };
    };
  }
  // Two settings, and a share k of the way between them.
  function blend(a, b, k) {
    const size = ratio(a.size, b.size, k), n = mix(a.aperture ? 1 / a.aperture : 0, b.aperture ? 1 / b.aperture : 0, k);   // f-numbers by how much they blur, so that 0 (none) is a place like any other
    return { size, unit: size / MAN, focus: null, aperture: k <= 0 ? a.aperture : k >= 1 ? b.aperture : n > 1e-4 ? 1 / n : 0, lens: 0, deep: ratio(a.deep, b.deep, k), floor: min(a.floor, b.floor), near: ratio(a.near, b.near, k), room: mix(a.room, b.room, k), span: mix(a.span, b.span, k) };
  }
  // The same for the camera and the setting together: the way viewpoints.js glides, and travel() below.
  function between(S, a, b, o) {
    const line = path(a, b, o), A = a.scale || full({}), B = b.scale || full({}), fa = A.focus, fb = B.focus, da = V(a.p).distanceTo(V(a.t)), db = V(b.p).distanceTo(V(b.t));
    return (e, cam, target) => {
      const { fov, d, k } = line(e, cam.position, target), c = blend(A, B, k);
      if (fa || fb) c.focus = d * ratio((fa || da) / da, (fb || db) / db, k);
      put(S, c); if (S.dof) S.dof.at = d; S.nearest = c.near; cam.fov = fov; return c;
    };
  }
  const viewOf = S => window.NYC?.views.find(v => v.S === S && v.controls);
  // The camera of the view a scene is on, from one viewpoint to another ({ p, t, fov, scale }; null: from where it is now), by way
  // of via if given. Starts by itself unless hold. -> { set(k), play(), done }: play() is a promise, done the one of the start.
  // Afterwards the view rests at b, with b's limits.
  function travel(S, a, b, { secs = 5, rise = true, via, hold = false } = {}) {
    const v = viewOf(S); if (!v) throw new Error('SCALE.travel: the scene is not on screen');
    const now = () => ({ p: v.cam.position.toArray(), t: v.controls.target.toArray(), fov: v.cam.fov, scale: S.scaling || null }), done = c => ({ ...c, scale: c.scale ? c.scale.unit ? c.scale : full(c.scale) : null });
    const A = a ? done(a) : now(), B = done(b), go = between(S, A, B, { rise, via }), c = v.controls;
    const free = () => { Object.assign(c, { enabled: false, autoRotate: false, minDistance: 0, maxDistance: Infinity, minPolarAngle: 0, maxPolarAngle: PI, minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity }); S.camFloor = -1e9; v.swing = 0; };
    const rest = () => { const d = v.cam.position.distanceTo(c.target); Object.assign(c, { enabled: true, minDistance: d * .3, maxDistance: d * 2.4, maxPolarAngle: S.maxPolar || PI * .49 }); put(S, B.scale); S.nearest = B.scale ? B.scale.near : undefined; S.camFloor = B.scale ? B.scale.floor : .8; v.home = { p: v.cam.position.clone(), t: c.target.clone(), fov: v.cam.fov }; };
    const me = {
      set(k) { free(); go(clamp(k, 0, 1), v.cam, c.target); v.cam.lookAt(c.target); window.NYC.redraw(3); return me; },
      play: () => new Promise(ok => {
        if (reduce() || !(secs > 0)) { me.set(1); rest(); ok(me); return; }
        free(); v.fly = { quiet: true, secs, path: (k, cam, t) => { go(k, cam, t); if (k >= 1) { rest(); ok(me); } } }; window.NYC.redraw(3);
      }),
    };
    if (!hold) me.done = me.play();
    return me;
  }

  // ---------- a figure that shrinks or grows where it stands
  // three.js takes the height of a bump map in metres of the scene, whatever the object's own scale: on a man of 15 mm a crease of
  // 1 mm would stand as high as his knee, and his suit turns to grit. So the relief shrinks with the figure, on materials of its own.
  // -> f(k): k times as high as it was made. For anything drawn at another size than it was modelled in.
  function relief(root) {
    const own = new Map(), twin = m => { if (!m || !m.bumpMap) return m; if (!own.has(m)) { const w = K.twin ? K.twin(m) : m.clone(); own.set(m, { w, b: m.bumpScale }); } return own.get(m).w; };
    root.traverse(o => { if (o.isMesh && o.material) { o.material = Array.isArray(o.material) ? o.material.map(twin) : twin(o.material); if (o.userData.kit?.bumpMap) o.userData.kit = twin(o.userData.kit); } });
    return k => { for (const { w, b } of own.values()) w.bumpScale = b * k; };
  }
  // The kit's figures (CH) choose how fine they are from the scene's main camera, never counted as nearer than 40 cm: one of 15 mm
  // would get the body of somebody across the street. This keeps one whole, whatever its size. Call it before the scene is finished.
  function fine(root) { root.traverse(o => { if (o.rig?.levels && !o.rig.settled) try { window.CH?.settle?.(o, 0, false, true); } catch (e) { console.warn('SCALE.fine', o.name, e); } }); return root; }
  // Its visible height and where its feet are, as it stands now.
  function measure(o) {
    o.updateWorldMatrix(true, true); const box = new T.Box3(), one = new T.Box3();
    (function walk(x) { if (!x.visible) return; if (x.isMesh && x.geometry) { if (!x.geometry.boundingBox) x.geometry.computeBoundingBox(); box.union(one.copy(x.geometry.boundingBox).applyMatrix4(x.matrixWorld)); } for (const c of x.children) walk(c); })(o);
    return { h: box.isEmpty() ? 0 : box.max.y - box.min.y, y: box.isEmpty() ? 0 : box.min.y };
  }
  // from, to: metres of height. at: [x, y, z] of the point that stays (left out: where its feet are now). height: how tall the figure
  // is at its present scale (left out: measured). on(k, height): called at each step. -> { set(k), size(metres), play(back), now }
  function resize(S, o, { from, to, at, secs = 1.1, height, on } = {}) {
    fine(o); const m = measure(o), h0 = height || m.h || MAN, s0 = o.scale.clone(), foot = m.y - o.position.y, stand = at ? V(at) : new T.Vector3(o.position.x, m.y, o.position.z);
    const A = from || h0, B = to ?? .015, bumps = relief(o); let turn = 0;
    const me = {
      now: h0, from: A, to: B, figure: o, stand,
      size(h) { const f = h / h0; me.now = h; o.scale.copy(s0).multiplyScalar(f); bumps(f); o.position.set(stand.x, stand.y - foot * f, stand.z); o.updateMatrixWorld(true); window.NYC?.redraw(3); return me; },
      set(k) { k = clamp(k, 0, 1); me.k = k; me.size(ratio(A, B, k)); on?.(k, me.now); return me; },
      play(back = false) {
        const mine = ++turn, k0 = me.k ?? (back ? 1 : 0), k1 = back ? 0 : 1; if (reduce() || !(secs > 0)) { me.set(k1); return Promise.resolve(me); }
        return new Promise(ok => { let t0 = null; requestAnimationFrame(function step(t) { if (mine !== turn || S.dropped) return ok(me); t0 ??= t; const u = min(1, (t - t0) / 1000 / secs); me.set(mix(k0, k1, u * u * (3 - 2 * u))); if (u < 1) requestAnimationFrame(step); else ok(me); }); });
      },
    };
    return me;
  }

  // ---------- what is only made for an eye that comes close
  // near: metres from the eye to the object at which its close-range parts are wanted; size: only for an eye smaller than this (.3 m).
  // build(): returns an Object3D (or a promise of one), once, the first time it is wanted; it is shown and hidden after that.
  // With whole: true the object itself is hidden while the close-range parts stand in its place. now: true builds it with the scene.
  const seen = new T.Vector3(), mid = new T.Vector3();
  function detail(S, object, { near: reach = .3, size = .3, build, whole = false, now = false }) {
    const d = { object, reach, size, whole, part: null, state: '' };
    d.make = async () => { if (d.state) return; d.state = 'making'; const part = await build(); if (S.dropped) return; if (part) { d.part = part; part.visible = false; if (!part.parent) S.add(part); window.LOOK?.late?.(S); } d.state = 'made'; window.NYC?.redraw(3); };
    (S._details ||= []).push(d); S.onEye = eye; if (now) d.made = d.make();
    return d;
  }
  function eye(S, cam) {
    const h = (S.unit || 1) * MAN; seen.copy(cam.position);
    for (const d of S._details) {
      const r = h <= d.size ? (d.object.isObject3D ? d.object.getWorldPosition(mid) : mid.set(...d.object)).distanceTo(seen) : Infinity, want = r < d.reach;
      if (r < d.reach * 1.6 && !d.state) d.make().catch(e => console.error('detail', S.key, e));
      if (d.part && d.part.visible !== want) { d.part.visible = want; if (d.whole && d.object.isObject3D) d.object.visible = !want; }
    }
  }

  const api = window.SCALE = { MAN, use, put, full, stop, near, path, between, blend, ratio, zoompan, travel, resize, relief, fine, measure, detail, viewOf, fx: {}, surface: {} };

  // ---------- until core/scale-surface.js and core/scale-fx.js are loaded: the site's own finishes, so that a scene can be laid out
  const NAMES = { ceramic: 'enamel', chrome: 'chrome', brass: 'brushed', carpet: 'cloth', cloth: 'cloth', wood: 'wood', plastic: 'paint', paint: 'paint', paper: 'matte', glass: 'glass', concrete: 'concrete' };
  const KEEP = ['color', 'roughness', 'metalness', 'map', 'side', 'transparent', 'opacity', 'vertexColors'];
  for (const n in NAMES) api.surface[n] = (o = {}) => { const p = { bare: true, own: true }; for (const k of KEEP) if (o[k] != null) p[k] = o[k]; if (n === 'brass') p.color ??= '#b8893e'; if (n === 'glass') Object.assign(p, { transparent: true, opacity: p.opacity ?? .3 }); return K.surface(NAMES[n], p); };
  for (const n of ['dust', 'droplets', 'impact', 'wake']) api.fx[n] = S => S.add(new T.Group());
})();
