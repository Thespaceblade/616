// 616 | Parts for prisons, stations and other hard industrial places: gravity that can be switched off, cells, doors, machinery, pipes,
// patrol drones and gun mounts. Every shape here is an original, generic design: none is taken from a film, and none should be
// captioned as a film's. Nothing belongs to one scene. Load after kit.js and fx.js. dev/prison-kit.html shows all of it.
//
//   const M = PRISON.materials({ paint, trim, dark, bare, lamp, signal, cool })       the finishes everything below is made of
//
// ---------- gravity
//   const f = PRISON.gravity({ off: 6, on: 36, every: 48, zones: [[[x0, y0, z0], [x1, y1, z1]], ...], drift: .4, seed: 1 })
//     off, on     seconds at which it fails and comes back. on: Infinity, it never does      every   the whole thing again after so long (0: once)
//     zones       boxes it fails in; none: everywhere. What rests outside them stays put
//     drift       m/s that things leave the floor with, on average      drag   how soon the air stops them (.12)      g   9.81
//   f.add(object, { heavy, spin, delay, lift, loose })       any Object3D, moved as a whole from where it stands now: a crate, a figure on any
//                                                            rig, a ship. No joints are read or needed. Add it where it rests, once it is placed
//   f.instances(mesh, { heavy, ... })                        every instance of an InstancedMesh, each on its own way
//     heavy 1: slower      spin rad/s (.3)      delay s (0 to 2.2, by the seed)      lift: false, hardly any push from the floor
//     loose: false, strapped down: it stays
//   f.power(t)       1 with gravity, 0 without, for lamps and machines that follow it
//   f.update(t)      puts everything where it is at t: worked out from t and the seed alone, so a still repeats.   f.set({ ... })   f.dispose()
//   Things do not feel each other or the walls. One goes at most about 5 metres up at drift .4 and drag .12: leave that room, or lower drift.
//
// ---------- parts for a kit (K.kit), in its current frame: they stand still and are drawn as instances
//   PRISON.cell(k, M, { w, h, d, seed, open })          one cell: sill at the origin, front to +z. w across (2.6), h (2.9), d (3), open 0 to 1
//   PRISON.rail(k, M, a, b, h)                          a guard rail with posts from a to b, on the floor
//   PRISON.pipes(k, M, { a, b, n, r, gap, up, seed })   n pipes side by side from a to b, with clamps and handwheels
//   PRISON.machine(k, M, type, { seed, r, h, w })       'pump', 'tank', 'cabinet', 'winch', 'exchanger': on the floor, front to +z
//   PRISON.crate(k, M, { w, h, d })                     a transport case
//
// ---------- parts that move: each returns { group, update(t), ... }; place group (or its parent) yourself
//   PRISON.rotor(M, { r, blades, speed, depth })        a fan or flywheel in its housing, facing +z
//   PRISON.rings(M, { r, power })                       three nested rings round a lit heart: a gravity machine. power: t => 0..1 (f.power)
//   PRISON.door(M, { w, h, d, open })                   two toothed leaves that slide apart. open: t => 0..1
//   PRISON.drones(S, M, { n, path, speed, spread, seed })     patrol drones on a closed path [[x, y, z], ...]; at(i, t) says where one is
//   PRISON.mount(M, { aim })                            a gun hung from a ceiling. aim: t => [x, y, z], in the space of the group's parent
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, exp, sqrt, max, min, floor } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sh = () => K.kit.shape;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, tone = (c, k) => new T.Color(c).multiplyScalar(k);

  function materials(o = {}) {
    const c = { paint: '#8fa8a0', trim: '#d8d3c2', dark: '#343b3d', bare: '#b4b8b4', lamp: '#ffd9a0', signal: '#e8622c', cool: '#8fe0d2', ...o };
    return { c, paint: K.surface('steelwork', { roughness: .62 }), iron: K.surface('iron'), metal: K.surface('brushed', { roughness: .42 }), cloth: K.surface('cloth'),
      lamp: K.emis(c.lamp, 2.6), signal: K.emis(c.signal, 2.2), cool: K.emis(c.cool, 1.9) };
  }

  // ---------- gravity
  function gravity(o = {}) {
    const s = { off: 6, on: 36, every: 48, zones: null, drift: .4, drag: .12, g: 9.81, seed: 1, ...o }, bodies = [], sets = new Set(), R = K.rng(s.seed * 7919 + 13), m = new T.Matrix4(), turn = new T.Quaternion();
    const inside = p => !s.zones || s.zones.some(([a, b]) => p.x >= a[0] && p.x <= b[0] && p.y >= a[1] && p.y <= b[1] && p.z >= a[2] && p.z <= b[2]);
    const clock = t => s.every > 0 ? ((t % s.every) + s.every) % s.every : t;
    function body(p, q, scale, o) {
      const heavy = o.heavy || 0, a = R() * PI * 2, k = (.45 + 1.1 * R()) / (1 + heavy * 1.6), up = (o.lift === false ? .1 : 1) * (.6 + .5 * R());
      return { p: p.clone(), q: q.clone(), scale: scale.clone(), in: inside(p), loose: o.loose !== false, v: V(cos(a) * k * .6, up * k, sin(a) * k * .6), axis: V(R() - .5, R() - .5, R() - .5).normalize(), w: (o.spin ?? .3) * (.4 + R()) / (1 + heavy), delay: o.delay ?? R() * 2.2, ph: R() * 7, pos: V(), rot: new T.Quaternion() };
    }
    function float(b, u) {   // where it has got to, u seconds after it left the floor
      const d = (1 - exp(-s.drag * u)) / s.drag, soft = ease(u / 3);
      b.pos.copy(b.v).multiplyScalar(d * s.drift).add(b.p); b.pos.x += soft * .07 * sin(u * .31 + b.ph); b.pos.y += soft * .05 * (1 + sin(u * .43 + b.ph * 2)); b.pos.z += soft * .07 * cos(u * .27 + b.ph);
      b.rot.copy(b.q).premultiply(turn.setFromAxisAngle(b.axis, b.w * d));
    }
    function place(b, t) {
      const start = s.off + b.delay;
      if (!b.in || !b.loose || t <= start || s.on <= start) { b.pos.copy(b.p); b.rot.copy(b.q); return; }
      if (t < s.on) { float(b, t - start); return; }
      // gravity is back: it falls from where it was, turns flat, and bounces once
      float(b, s.on - start); const f = t - s.on, h = max(0, b.pos.y - b.p.y), T1 = sqrt(2 * h / s.g), e = .22, T2 = 2 * e * T1, n = f - T1;
      b.pos.y = b.p.y + (n < 0 ? h - .5 * s.g * f * f : n < T2 ? n * (e * s.g * T1 - .5 * s.g * n) : 0); b.rot.slerp(b.q, ease(f / max(.2, T1 + T2)));
    }
    const api = {
      settings: s, bodies,
      add(obj, q = {}) { bodies.push(Object.assign(body(obj.position, obj.quaternion, obj.scale, q), { obj })); obj.userData.keep = obj.userData.dynamic = true; return api; },
      instances(mesh, q = {}) {
        const p = V(), r = new T.Quaternion(), c = V(); for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); m.decompose(p, r, c); bodies.push(Object.assign(body(p, r, c, q), { mesh, i })); }
        mesh.frustumCulled = false; mesh.userData.keep = mesh.userData.dynamic = true; sets.add(mesh); return api;
      },
      power(t) { t = clock(t); return t < s.off ? 1 : t < s.on ? max(0, 1 - (t - s.off) / 1.4) : min(1, (t - s.on) / .5); },
      update(t) { const c = clock(t); for (const b of bodies) { place(b, c); if (b.obj) { b.obj.position.copy(b.pos); b.obj.quaternion.copy(b.rot); } else b.mesh.setMatrixAt(b.i, m.compose(b.pos, b.rot, b.scale)); } for (const x of sets) x.instanceMatrix.needsUpdate = true; },
      set(q) { Object.assign(s, q); for (const b of bodies) b.in = inside(b.p); return api; }, dispose() { bodies.length = 0; sets.clear(); },
    };
    return api;
  }

  // ---------- parts that stand still
  function cell(k, M, { w = 2.6, h = 2.9, d = 3, seed = 1, open = 0 } = {}) {
    const R = K.rng(seed * 131 + 7), B = sh().cube, c = M.c, p = tone(c.paint, .62 + .2 * R()), q = tone(c.trim, .5 + .16 * R()), g = tone(c.dark, 1), W = w / 2;
    k.put(B, M.paint, q, 0, h / 2, -d, w, h, .1); for (const x of [-1, 1]) k.put(B, M.paint, p, x * W, h / 2, -d / 2, .16, h, d);
    k.put(B, M.iron, g, 0, .03, -d / 2, w, .06, d); k.put(B, M.paint, p, 0, h - .06, -d / 2, w, .12, d);
    // the front: a frame with canted corners, a header with its lamp and plate, and a leaf of upright slats that slides behind the next cell's
    for (const x of [-1, 1]) { k.put(B, M.paint, tone(c.trim, .74), x * (W - .1), h / 2, .02, .2, h, .22); k.put(B, M.paint, tone(c.trim, .7), x * (W - .34), h - .54, .02, .17, .6, .2, 0, 0, x * PI / 4); }
    k.put(B, M.paint, tone(c.trim, .78), 0, h - .22, .04, w, .36, .26); k.put(B, M.iron, g, -W * .45, h - .22, .185, .5, .2, .03); k.put(B, open ? M.signal : M.cool, '#ffffff', W * .5, h - .22, .185, .34, .06, .04);
    const lw = w - .4, s = open * (lw - .2), n = 7; for (let i = 0; i < n; i++) k.put(B, M.metal, tone(c.bare, .62), -lw / 2 + (i + .5) * lw / n + s, (h - .42) / 2, -.14, .07, h - .46, .07, 0, PI / 4);
    for (const y of [.34, 1.25, 2.05]) k.put(B, M.iron, tone(c.dark, 1.5), s, y, -.14, lw, .11, .05); k.put(B, M.iron, tone(c.dark, 1.9), s + lw * .32, 1.12, -.08, .26, .42, .06);
    // inside: a bunk, a blanket not laid straight, a basin on its pipe, a shelf, and a lamp
    const b = R() < .5 ? -1 : 1; k.put(B, M.iron, tone(c.bare, .6), b * (W - .55), .46, -d / 2 - .2, .86, .09, 2); k.put(B, M.cloth, tone('#a39a80', .5 + .4 * R()), b * (W - .55), .55, -d / 2 - .1 - .3 * R(), .8, .1, 1.3 + .3 * R(), 0, .06 * (R() - .5));
    k.put(sh().taper(.7, 10), M.metal, c.bare, -b * (W - .42), .86, -d + .34, .22, .2, .22, PI); k.rod(sh().drum(8), M.metal, tone(c.bare, .8), [-b * (W - .42), .06, -d + .2], [-b * (W - .42), .8, -d + .2], .045);
    if (R() < .7) k.put(B, M.iron, tone(c.bare, .7), -b * (W - .5), 1.62, -d + .2, .7, .04, .28); k.put(B, M.lamp, '#ffffff', 0, h - .15, -d + .5, .7, .05, .12);
  }
  function rail(k, M, a, b, h = 1.08) {
    const A = V(...a), D = V(...b).sub(A), n = max(1, Math.round(D.length() / 1.6)), P = (u, y) => [A.x + D.x * u, A.y + D.y * u + y, A.z + D.z * u], B = sh().cube, dr = sh().drum(8);
    for (let i = 0; i <= n; i++) k.rod(B, M.iron, tone(M.c.bare, .6), P(i / n, 0), P(i / n, h), .06, .06);
    k.rod(dr, M.metal, tone(M.c.trim, .72), P(0, h), P(1, h), .035); for (const y of [.62, .34]) k.rod(dr, M.iron, tone(M.c.bare, .6), P(0, h * y), P(1, h * y), .018);
  }
  function pipes(k, M, { a, b, n = 4, r = .1, gap = .1, up = [0, 1, 0], seed = 1 } = {}) {
    const R = K.rng(seed * 71 + 3), A = V(...a), D = V(...b).sub(A), L = D.length(), U = V(...up).normalize(), out = D.clone().cross(U).normalize(), dr = sh().drum(10), F = M.c, tones = [F.paint, F.bare, F.trim, F.bare, F.dark]; let off = 0;
    for (let i = 0; i < n; i++) {
      const q = r * (.55 + R() * .9), step = 3 + R() * 3, mid = off + q, on = u => A.clone().addScaledVector(D, u).addScaledVector(U, mid); off += q * 2 + gap;
      k.rod(dr, R() < .5 ? M.iron : M.paint, tone(tones[floor(R() * 5)], .55 + .3 * R()), on(0), on(1), q);
      for (let l = step * R(); l < L; l += step) { const u = l / L, w = .06 / L; k.rod(dr, M.iron, tone(F.bare, .55), on(max(0, u - w)), on(min(1, u + w)), q * 1.28); }
      if (R() < .4) { const c = on(.2 + .6 * R()); k.rod(dr, M.metal, tone(F.bare, .6), c, c.clone().addScaledVector(out, q + .16), .025); k.rod(sh().drum(12), M.paint, tone(F.signal, .62), c.clone().addScaledVector(out, q + .14), c.clone().addScaledVector(out, q + .18), max(.12, q * 1.3)); }
    }
  }
  function machine(k, M, type, { seed = 1, r = 1, h = 3, w = 1.2 } = {}) {
    const R = K.rng(seed * 53 + 11), B = sh().cube, D = sh().drum(18), F = M.c, p = tone(F.paint, .72), b = tone(F.bare, .62), g = tone(F.dark, 1.3), t = tone(F.trim, .66);
    const base = (x, z) => { k.put(B, M.iron, g, 0, .12, 0, x, .24, z); for (const i of [-1, 1]) for (const j of [-1, 1]) k.put(sh().drum(6), M.metal, b, i * (x / 2 - .12), .27, j * (z / 2 - .12), .05, .08, .05); };
    const MAKE = {
      pump() { base(2.8, 1.5); k.put(D, M.paint, p, -.5, .95, 0, .56, 1.5, .56, 0, 0, PI / 2); for (let i = 0; i < 7; i++) k.put(D, M.iron, g, -1.1 + i * .2, .95, 0, .62, .04, .62, 0, 0, PI / 2); k.put(D, M.metal, b, .75, 1, 0, .72, .5, .72, PI / 2); k.rod(D, M.metal, b, [.75, 1.6, 0], [.75, 2.8, 0], .2); k.put(D, M.iron, g, .75, 2.1, 0, .3, .1, .3); k.put(B, M.paint, t, -.5, 1.62, .1, .5, .28, .4); k.put(B, M.cool, '#ffffff', -.5, 1.64, .31, .2, .06, .02); },
      tank() { base(r * 2.1, r * 2.1); k.put(D, M.paint, p, 0, h / 2 + .3, 0, r, h, r); k.put(sh().dome(18, 6), M.paint, p, 0, h + .3, 0, r, r * .42, r); for (let i = 0; i < 4; i++) k.put(D, M.iron, g, 0, .5 + i * (h - .3) / 3, 0, r * 1.03, .1, r * 1.03); k.rod(D, M.metal, b, [r * .6, .4, r + .06], [r * .6, h, r + .06], .05); k.put(D, M.metal, b, 0, h * .62, r, .2, .08, .2, PI / 2); k.put(D, M.metal, b, 0, h + .3 + r * .42, 0, .16, .4, .16); },
      cabinet() { k.put(B, M.paint, t, 0, 1.05, 0, w, 2.1, .7); k.put(B, M.iron, g, 0, 1.05, .36, w - .12, 1.92, .03); for (let i = 0; i < 6; i++) k.put(B, R() < .5 ? M.cool : R() < .5 ? M.lamp : M.signal, '#ffffff', (R() - .5) * (w - .5), .9 + i * .16, .385, .08 + .14 * R(), .03, .02); for (let i = 0; i < 5; i++) k.put(B, M.iron, b, 0, .25 + i * .1, .385, w - .3, .035, .03, .5); k.put(B, M.metal, b, w * .38, 1.1, .4, .04, .3, .05); },
      winch() { base(2.4, 1.6); for (const x of [-.9, .9]) k.put(B, M.paint, p, x, .85, 0, .14, 1.4, 1.2); k.put(D, M.iron, g, 0, 1, 0, .42, 1.6, .42, 0, 0, PI / 2); for (let i = 0; i < 12; i++) k.put(D, M.metal, b, -.66 + i * .12, 1, 0, .47, .1, .47, 0, 0, PI / 2); k.put(B, M.paint, t, 1.2, .9, 0, .5, .6, .7); },
      exchanger() { base(1.8, 3); for (let i = 0; i < 14; i++) k.put(B, M.metal, tone(F.bare, i % 2 ? .62 : .5), 0, 1.35, -1.3 + i * .2, 1.4, 2, .06); for (const y of [.5, 2.25]) for (const x of [-.55, .55]) k.rod(D, M.iron, g, [x, y, -1.5], [x, y, 1.5], .07); for (const z of [-1.5, 1.5]) k.put(B, M.paint, p, 0, 1.35, z, 1.6, 2.2, .12); k.put(D, M.metal, b, .4, 1.9, 1.64, .2, .2, .2, PI / 2); },
    };
    if (!Object.prototype.hasOwnProperty.call(MAKE, type)) throw new Error(`No machine "${type}": ${Object.keys(MAKE).join(', ')}`); MAKE[type]();
  }
  function crate(k, M, { w = 1.1, h = .8, d = .8 } = {}) {
    const B = sh().cube, F = M.c; k.put(B, M.paint, tone(F.trim, .55), 0, h / 2, 0, w, h, d); for (const x of [-1, 1]) for (const z of [-1, 1]) k.put(B, M.iron, tone(F.dark, 1.4), x * (w / 2 - .04), h / 2, z * (d / 2 - .04), .1, h + .03, .1);
    k.put(B, M.iron, tone(F.bare, .6), 0, h * .7, 0, w + .02, .05, d + .02); k.put(B, M.paint, tone(F.paint, .7), 0, h * .36, d / 2 + .006, w * .5, h * .3, .012);
  }

  // ---------- parts that move. Each moving piece is joined, one mesh to a finish where it can be
  const own = g => { g.userData.keep = g.userData.dynamic = true; return g; }, piece = g => K.kit({ to: g, ...K.kit.baked });
  function rotor(M, { r = 1.6, blades = 7, speed = 2, depth = .7 } = {}) {
    const group = own(new T.Group()), spin = new T.Group(), a = piece(group), b = piece(spin), F = M.c, B = sh().cube;
    for (let i = 0; i < 20; i++) { const u = i / 20 * PI * 2; a.put(B, M.iron, tone(F.dark, 1.5), cos(u) * r * 1.08, sin(u) * r * 1.08, 0, r * .36, r * .07, depth, 0, 0, u + PI / 2); a.put(B, M.paint, tone(F.paint, .7), cos(u) * r * 1.13, sin(u) * r * 1.13, depth / 2, r * .38, r * .16, .12, 0, 0, u + PI / 2); }
    for (let i = 0; i < 4; i++) a.put(B, M.iron, tone(F.bare, .5), 0, 0, depth / 2, r * 2.1, .06, .05, 0, 0, i * PI / 4);
    b.put(sh().drum(16), M.metal, tone(F.bare, .7), 0, 0, 0, r * .2, depth * .7, r * .2, PI / 2); for (let i = 0; i < blades; i++) b.at(0, 0, 0, 0, () => b.put(B, M.metal, tone(F.bare, .55), r * .56, 0, 0, r * .8, r * .34, .04, .5), 0, i / blades * PI * 2);
    a.finish(group, true); b.finish(spin, true); group.add(spin); return { group, update(t) { spin.rotation.z = t * speed; } };
  }
  function rings(M, { r = 8, power = () => 1 } = {}) {
    const group = own(new T.Group()), F = M.c, B = sh().cube, core = K.emis(F.cool, 3), heart = new T.Mesh(new T.IcosahedronGeometry(r * .17, 2), core); group.add(heart);
    const parts = [1, .76, .53].map((q, n) => {
      const g = new T.Group(), k = piece(g), R = r * q, N = 36 - n * 6;
      for (let i = 0; i < N; i++) { const u = i / N * PI * 2, w = 2 * PI * R / N, big = i % 3 === 0; k.put(B, big ? M.metal : M.paint, tone(big ? F.bare : F.paint, i % 2 ? .62 : .78), cos(u) * R, sin(u) * R, 0, w * 1.04, r * .1, r * (big ? .2 : .15), 0, 0, u + PI / 2); if (big) k.put(B, core, '#ffffff', cos(u) * R * .945, sin(u) * R * .945, 0, w * .5, .05, r * .07, 0, 0, u + PI / 2); }
      for (const x of [-1, 1]) k.put(sh().drum(14), M.metal, tone(F.bare, .7), n % 2 ? 0 : x * R * 1.06, n % 2 ? x * R * 1.06 : 0, 0, r * .05, r * .12, r * .05, 0, 0, n % 2 ? 0 : PI / 2); k.finish(g, true); group.add(g); return g;
    });
    return { group, light: core, update(t) { const p = power(t), a = t * .16; parts[1].rotation.set(sin(a) * .5 + .35, a, 0); parts[2].rotation.set(a * 1.7, .5, a); core.emissiveIntensity = .12 + 3.1 * p * (1 + .06 * sin(t * 9)); heart.scale.setScalar(.7 + .3 * p); } };
  }
  function door(M, { w = 6, h = 5, d = .5, open = () => 1 } = {}) {
    const group = own(new T.Group()), B = sh().cube, F = M.c, leaves = [-1, 1].map(s => {
      const g = new T.Group(), k = piece(g), n = 6, tall = h / n; k.put(B, M.paint, tone(F.paint, .7), s * (w / 4 + .15), h / 2, 0, w / 2 - .3, h, d);
      for (let i = 0; i < n; i++) { if ((i % 2 === 0) === (s > 0)) k.put(B, M.paint, tone(F.trim, .7), 0, tall * (i + .5), 0, .62, tall - .04, d * .8); k.put(B, M.iron, tone(F.dark, 1.5), s * w * .29, tall * (i + .5), d / 2 + .03, w * .3, .14, .1); }   // teeth: every other one is the other leaf's
      k.put(B, M.signal, '#ffffff', s * .5, h * .5, d / 2 + .04, .08, h * .7, .04); k.finish(g, true); group.add(g); return [s, g];
    });
    return { group, update(t) { const o = clamp(open(t)); for (const [s, g] of leaves) g.position.x = s * o * (w / 2 + .32); } };
  }
  // A patrol drone: a flat lens of a body 1.1 m long under a yoke with two ducted fans, one eye, a lamp below.
  function drones(S, M, { n = 6, path, speed = 3, spread = .8, seed = 1 } = {}) {
    const R = K.rng(seed * 97 + 5), curve = new T.CatmullRomCurve3(path.map(p => V(...p)), true), L = curve.getLength(), F = M.c, B = sh().cube, g = new T.Group(), k = piece(g), D = sh().drum(16);
    k.put(sh().ball(16, 10), M.paint, tone(F.trim, .8), 0, 0, 0, .36, .17, .56); k.put(B, M.iron, tone(F.dark, 1.6), 0, .02, -.1, 1, .07, .16); k.put(B, M.iron, tone(F.dark, 1.6), 0, -.16, .1, .2, .12, .5);
    for (const x of [-.72, .72]) { for (let i = 0; i < 12; i++) { const u = i / 12 * PI * 2; k.put(B, M.paint, tone(F.paint, .85), x + cos(u) * .26, .02, -.1 + sin(u) * .26, .15, .18, .03, 0, PI / 2 - u); } k.put(D, M.metal, tone(F.bare, .5), x, .02, -.1, .24, .03, .24); }
    k.put(sh().ball(10, 8), M.signal, '#ffffff', 0, .02, .52, .09, .06, .07); k.put(B, M.cool, '#ffffff', 0, -.23, .2, .12, .03, .2); k.finish(g, true);
    const list = Array.from({ length: n }, () => own(g.clone())), off = list.map((_, i) => [(i + R() * .4) / n, (R() - .5) * spread, (R() - .5) * spread, R() * 7]), p = V(), a = V(), c = V(); for (const d of list) S.add(d);
    const wrap = u => ((u % 1) + 1) % 1, at = (i, t, out = V()) => { const [u, x, y, ph] = off[i], w = wrap(u + t * speed / L); curve.getPointAt(w, out); curve.getTangentAt(w, a); out.x += a.z * x; out.z -= a.x * x; out.y += y + .08 * sin(t * 1.3 + ph); return out; };
    return { list, at, update(t) { list.forEach((d, i) => { at(i, t, p); const yaw = Math.atan2(a.x, a.z), tip = a.y; curve.getTangentAt(wrap(off[i][0] + (t + .6) * speed / L), c); const q = Math.atan2(c.x, c.z) - yaw, bank = clamp(Math.atan2(sin(q), cos(q)), -.5, .5); d.position.copy(p); d.rotation.set(.06 - tip * .4, yaw, -bank * .8, 'YXZ'); }); } };
  }
  function mount(M, { aim = () => [0, -5, 10] } = {}) {
    const group = own(new T.Group()), yaw = new T.Group(), pitch = new T.Group(), a = piece(group), b = piece(yaw), c = piece(pitch), F = M.c, B = sh().cube, D = sh().drum(14), HANG = .85;
    a.put(D, M.iron, tone(F.dark, 1.5), 0, -.1, 0, .5, .2, .5); b.put(D, M.metal, tone(F.bare, .6), 0, -.3, 0, .24, .24, .24); for (const x of [-.34, .34]) b.put(B, M.paint, tone(F.paint, .7), x, -.7, 0, .1, .8, .4); b.put(B, M.paint, tone(F.paint, .7), 0, -.42, 0, .78, .12, .42);
    c.put(B, M.paint, tone(F.trim, .7), 0, 0, 0, .5, .42, .9); for (const x of [-.11, .11]) { c.put(D, M.iron, tone(F.dark, 1.4), x, -.03, .95, .055, 1.1, .055, PI / 2); c.put(D, M.metal, tone(F.bare, .5), x, -.03, 1.46, .08, .16, .08, PI / 2); } c.put(sh().ball(10, 8), M.signal, '#ffffff', 0, .15, .47, .06, .06, .04);
    a.finish(group, true); b.finish(yaw, true); c.finish(pitch, true); pitch.position.y = -HANG; yaw.add(pitch); group.add(yaw);
    const v = V(), q = new T.Quaternion(); return { group, yaw, pitch, update(t) { v.set(...aim(t)).sub(group.position).applyQuaternion(q.copy(group.quaternion).invert()); yaw.rotation.y = Math.atan2(v.x, v.z); pitch.rotation.x = -Math.atan2(v.y + HANG, Math.hypot(v.x, v.z)); } };
  }

  window.PRISON = { materials, gravity, cell, rail, pipes, machine, crate, rotor, rings, door, drones, mount };
})();
