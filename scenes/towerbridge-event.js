// 616 | Mysterio over the Thames: what happens at Tower Bridge in the last act of Spider-Man: Far From Home (2019), laid over the place as
// scenes/london.js builds it. The moment: Mysterio's drones are throwing the picture of a giant made of all four Elementals behind the
// bridge and firing on the roadway under it, and the picture has begun to come apart, with Spider-Man in among the drones.
// The place is not touched when this is off. dev/towerbridge.html shows it with its settings on sliders.
//
//   TOWERBRIDGE.options = { ... }      set before the place is opened: any part of DEFAULTS below, laid over it. { on: false } leaves the place alone
//   TOWERBRIDGE.event                  what was built: { giant, spouts, projection, swarms, damage, slots, k, S }
//   TOWERBRIDGE.damage(k, S, { ... })  the damage by itself, for another event on this bridge. Every layer is 0 to 1 and starts at 0
//
// Places are given as [u, v] or [u, y, v] on the bridge: u metres along it from the middle (north +), y metres over the ground here (the
// road is at 8.6, the water at -3.9, the walkways at 40 to 45, the tower roofs at 65), v metres across it (down river +).
window.TOWERBRIDGE = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, floor, round, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const lerp = (a, b, k) => a + (b - a) * k, frac = x => x - floor(x), lite = () => !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full');
  const B = LONDON.TB, C = cos(B.ry), N = sin(B.ry), W = (u, y, v) => V(B.x + u * C + v * N, y, B.z - u * N + v * C), A3 = (u, y, v) => W(u, y, v).toArray();
  const deck = u => abs(u) < 52 ? B.road : lerp(B.road, 7.3, min(1, (abs(u) - 52) / 82));

  // ------------------------------------------------------------------ the people, each made in one place
  // A slot is { at: [u, y, v], ry, scale, pose, figure }: ry is measured from the bridge's own +v (facing down river), figure(S, slot) gives back
  // a THREE.Object3D (metres, +y up, facing +z, its origin on the ground between the feet), and null leaves the slot empty. To put a better
  // model in, change the one function here or give the slot another figure in TOWERBRIDGE.options; nothing else has to know.
  const FIGURES = {
    // Quentin Beck as Mysterio: the picture of him that the drones throw, fighting the giant for the crowd. The model is the one of Venice
    // (core/mysterio.js), from the same film and in the same suit. Still wrong: the suit is a dyed robe with gold plates laid over it, not the
    // film's scaled armour with its triangle pattern; the cape is plain; the eye clasps are flat discs.
    mysterio(S, slot) { const g = MYSTERIO.figure(S, V(), 0, { group: true, lean: .5, tilt: -.1, pose: slot.pose || 'cast', phase: .55 }); g.add(g.userData.lamp); const out = new T.Group(); out.add(g); out.userData.hands = g.userData.hands.map(h => h.clone()); return out; },
    // Peter Parker in the red and black suit he makes on the way to London, which is the one he wears here. core/characters.js has it
    // ('spiderman-ffh', as he wears it at the end of the same film in scenes/reveal.js), changed here towards the photographs of this
    // fight: black forearms with one red band and red hands, where the model has long red gloves, and a smaller spider on the chest. Still wrong:
    // the suit is clean, where the film's is scuffed and scorched by now; its weave and the panel lines on its black parts are not drawn.
    peter(S, slot) {
      const g = new T.Group(); g.userData.hands = MYSTERIO.pose(g, 'spiderman-ffh', { pose: slot.pose || 'swing', phase: slot.phase ?? .2 }, f => {
        const L = f.rig.laid; for (const i of [0, 1]) { const w = L.filter(p => p.k === 'cuff' && p.limb === 'arm' && p.i === i && p.s0 > 1.3), long = w.find(p => p.s1 > 1.9), thin = w.find(p => p.s1 < 1.5); if (long && thin) [long.m.material, thin.m.material] = [thin.m.material, long.m.material]; }
        // the chest's own surface, so that the smaller spider lies on it: how far forward it is at (x, y)
        const skin = new Map(), z = (x, y) => { const at = j => { if (!skin.has(j)) skin.set(j, Array.from({ length: 96 }, (_, i) => CH.surface(f, i / 48 * PI, j * .01)).filter(p => p[2] > 0).sort((a, b) => a[0] - b[0])); const l = skin.get(j); let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; return lerp(l[i - 1][2], l[i][2], (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0] || 1)); }, j = floor(y * 100); return lerp(at(j), at(j + 1), y * 100 - j); }, box = new T.Box3();
        for (const m of f.rig.trunk.children) { if (!m.isMesh || !m.geometry.attributes.position?.count || m.material.color?.r > .1) continue; box.setFromBufferAttribute(m.geometry.attributes.position); if (box.min.z < .04 || box.max.x > .13 || box.min.x < -.13 || box.min.y < .3 || box.max.y > .6) continue;
          const q = m.geometry = m.geometry.clone(), a = q.attributes.position, k = .68; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), n = .452 + (y - .452) * k; a.setXYZ(i, x * k, n, z(x * k, n) + a.getZ(i) - z(x, y)); } }
      }); return g;
    },
  };

  const DEFAULTS = {
    on: true,
    // Everything this event changes in the sky, the light, the fog and the exposure: the grey daylight of the film. null leaves the place's own,
    // and nothing else here depends on it, so it can be taken out whole once the sky of every scene is set in one place.
    sky: { weather: 'overcast', tod: 'afternoon', fog: [220, 2600], exposure: .68 },
    camera: null,                                                             // { p: [x, y, z], t, fov } in place of the main view
    // The giant. The film's own model stands about as high as the bridge's towers in the finished shots, whatever the published figures say
    // (30 m); height is from the river bed to the top of the head.
    giant: { at: [3, -24], height: 86, turn: .1, seed: 3, tris: 100000,
      pose: { base: 'stand', hips: [.1, 0, 0], waist: [.12, .08, 0], chest: [.26, .16, 0], neck: [-.1, -.1, 0], head: [-.12, -.1, 0], jaw: [.6, 0, 0], armL: [-.35, .1, 1.5], foreL: [-.75, 0, .5], handL: [-.25, 0, .2], armR: [-.5, 0, -1.12], foreR: [-.95, 0, .35], handR: [-.2, 0, .3], legL: [-.12, 0, .16], legR: [.08, 0, -.16] } },
    spouts: [{ at: [-66, -44], height: 92, lean: [.34, .1], phase: .4, seed: 11 }, { at: [70, -34], height: 104, lean: [-.16, .12], phase: 2.1, seed: 12 }, { at: [-17, -96], height: 74, lean: [.3, 0], phase: 3.3, seed: 13 }],
    // How far the picture has come apart, and where from (HOLOGRAM.lay in core/drones-hologram.js).
    projection: { strength: 1, scan: .1, flicker: .16, tear: .3, fail: .4, from: [22, 28, -16, 54], cell: 9, net: 2.6 },
    drones: { inside: 210, over: 96, stream: 46, near: 16, fire: .42, scale: 1.15 },
    damage: { parapet: .7, glazing: .6, scorch: .8, fire: .7, smoke: .7, debris: .8, cars: .8 },
    slots: {
      mysterio: { at: [-26, 63, 34], ry: PI - .5, figure: FIGURES.mysterio, projected: true },
      peter: { at: [-38.7, 13.9, 92.6], ry: -.5, pose: 'swing', figure: FIGURES.peter },
    },
  };

  // Where to stand. The first is the main view; the rest are for LONDON.spot and dev/towerbridge.html.
  const cam = (p, t, fov, o = {}) => ({ p: A3(...p), t: A3(...t), fov, ...o });
  const VIEWS = {
    main: cam([-44, 13.5, 99], [4, 38, -8], 56, { eye: 0 }),
    tall: cam([-44, 13.5, 99], [7, 42, -8], 74, { eye: 0 }),
    roadway: cam([-23, 10.6, 1.2], [12, 13.5, -.6], 62),
    high: cam([-29, 42.1, 7.5], [2, 41.2, 7.7], 66),
    mysterio: cam([-31.6, 63.2, 35.8], [-22, 65.4, 27.6], 52, { eye: 0 }),
    peter: cam([-42.4, 14.2, 95.8], [-38, 15.5, 90.6], 52, { eye: 0 }),
    swarm: cam([15, 47, 31], [2, 46, -20], 58, { eye: 0 }),
    above: cam([-84, 88, 86], [6, 26, -10], 52, { eye: 0 }),
  };

  const merge = (a, b) => { if (b === undefined) return a; if (!b || typeof b !== 'object' || Array.isArray(b) || typeof a !== 'object' || !a || Array.isArray(a)) return b; const o = { ...a }; for (const n in b) o[n] = merge(a[n], b[n]); return o; };

  // ------------------------------------------------------------------ damage
  // Holes are cut in the set's own ironwork and glass before it is joined up, and what is left standing round them is drawn in. A hole is
  // { a, b, v, w, y0, y1, sa, sb }: from a to b along the bridge, w to either side of v, between two heights; sa, sb slope its ends.
  function cut(k, name, holes) {
    const s = k[name], P = [], Q = [], U = [], K_ = [], put = a => { for (const v of a) { P.push(v[0], v[1], v[2]); Q.push(v[3], v[4], v[5]); U.push(v[6], v[7]); K_.push(v[8], v[9], v[10]); } };
    const part = (poly, f) => { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], x = f(a), y = f(b); if (x >= 0) o.push(a); if (x >= 0 !== y >= 0) { const t = x / (x - y); o.push(a.map((q, j) => q + (b[j] - q) * t)); } } return o; };
    for (let i = 0, n = s.p.length / 3; i < n; i += 3) {
      const t = [0, 1, 2].map(j => { const q = i + j, x = s.p[q * 3], y = s.p[q * 3 + 1], z = s.p[q * 3 + 2], [u, v] = k.onBridge(x, z); return [x, y, z, s.n[q * 3], s.n[q * 3 + 1], s.n[q * 3 + 2], s.u[q * 2], s.u[q * 2 + 1], s.c[q * 3], s.c[q * 3 + 1], s.c[q * 3 + 2], u, v]; });
      const cy = (t[0][1] + t[1][1] + t[2][1]) / 3, cv = (t[0][12] + t[1][12] + t[2][12]) / 3, u0 = min(t[0][11], t[1][11], t[2][11]), u1 = max(t[0][11], t[1][11], t[2][11]); let polys = [t];
      for (const h of holes) if (abs(cv - h.v) < h.w && cy > h.y0 && cy < h.y1 && u1 > h.a - 1 && u0 < h.b + 1) polys = polys.flatMap(p => [part(p, q => h.a + (h.sa || 0) * (q[1] - h.y0) - q[11]), part(p, q => q[11] - h.b - (h.sb || 0) * (q[1] - h.y0))]).filter(p => p.length > 2);
      for (const p of polys) for (let j = 1; j + 1 < p.length; j++) put([p[0], p[j], p[j + 1]]);
    }
    s.p = P; s.n = Q; s.u = U; s.c = K_;
  }
  // The first thing a line meets among the masonry: for soot, which has to lie on it.
  function strike(k, from, dir, names = ['stone', 'plain', 'brick', 'roof', 'tar', 'flag']) {
    const o = from, d = dir.clone().normalize(), a = V(), b = V(), c = V(), e = V(), f = V(), p = V(), q = V(), r = V(); let best = 1e9, n = null;
    for (const name of names) { const P = k[name].p; for (let i = 0; i < P.length; i += 9) { if (abs(P[i] - o.x) > 90 || abs(P[i + 2] - o.z) > 90) continue; a.set(P[i], P[i + 1], P[i + 2]); b.set(P[i + 3], P[i + 4], P[i + 5]); c.set(P[i + 6], P[i + 7], P[i + 8]); e.subVectors(b, a); f.subVectors(c, a); p.crossVectors(d, f); const det = e.dot(p); if (abs(det) < 1e-9) continue; q.subVectors(o, a); const u = q.dot(p) / det; if (u < 0 || u > 1) continue; r.crossVectors(q, e); const w = d.dot(r) / det; if (w < 0 || u + w > 1) continue; const t = f.dot(r) / det; if (t > .01 && t < best) { best = t; n = e.clone().cross(f).normalize(); } } }
    return n && { p: o.clone().addScaledVector(d, best), n: n.dot(d) > 0 ? n.negate() : n };
  }
  let soot = null; function sootMap() {
    if (soot) return soot; const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), R = K.rng(77); g.clearRect(0, 0, n, n);
    for (let i = 0; i < 420; i++) { const a = R() * 2 * PI, d = R() ** .8 * .4 * n * (.7 + .3 * R()), r = (3 + 26 * R() * (1 - d / n)) , x = n / 2 + cos(a) * d, y = n / 2 + sin(a) * d - R() * n * .06, G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(255,255,255,${.05 + .16 * R()})`); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.strokeStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 60; i++) { const a = R() * 2 * PI, r0 = n * .1, r1 = n * (.24 + .22 * R()); g.lineWidth = 1 + 4 * R(); g.beginPath(); g.moveTo(n / 2 + cos(a) * r0, n / 2 + sin(a) * r0); g.lineTo(n / 2 + cos(a) * r1, n / 2 + sin(a) * r1); g.stroke(); }
    const t = new T.CanvasTexture(cv); t.anisotropy = 4; return soot = K.shared ? K.shared(t) : t;
  }

  function damage(k, S, o = {}) {
    const D = { parapet: 0, glazing: 0, scorch: 0, fire: 0, smoke: 0, debris: 0, cars: 0, seed: 7, ...o }, R = K.rng(D.seed * 101 + 5), rnd = (a, b) => a + (b - a) * R(), out = { settings: D, fires: [], broken: [] }, some = (list, d) => list.slice(0, round(list.length * min(1, max(0, d))));
    if (!['parapet', 'glazing', 'scorch', 'fire', 'smoke', 'debris', 'cars'].some(n => D[n] > 0)) return out;
    const F = LONDON.parts.frame, on = f => F(k, B.x, 0, B.z, B.ry, f), paint = k.paint, BLUE = '#5f9cc4', DEEP = '#2f6f9f';

    // ---- the parapets and the fences beside the road: gaps, bent rails, panels thrown down
    const gaps = some([[-14, 8.5, 1], [16, 6.5, -1], [3, 5, 1], [-24.5, 4.5, -1], [62, 9, 1], [-66, 8, 1], [-3, 4, -1], [24, 4.5, 1], [86, 7, -1], [-92, 9, -1]], D.parapet).map(([u, l, s]) => ({ a: u - l / 2, b: u + l / 2, s, v: 9.4 * s, w: .3, y0: deck(u) + .1, y1: deck(u) + 1.7, sa: rnd(-.3, .5), sb: rnd(-.5, .3) }));
    if (gaps.length) {
      const inner = gaps.filter((g, i) => i % 2 === 0).map(g => ({ ...g, a: g.a + 1.2, b: g.b - .4, v: 4.98 * g.s, w: .2 })); cut(k, 'paint', [...gaps, ...inner]); cut(k, 'lace', gaps);
      on(() => { for (const [g, h] of [...gaps.map(g => [g, 1.25]), ...inner.map(g => [g, 1.05])]) { const y = g.y0 - .1; for (const [u, e] of [[g.a, 1], [g.b, -1]]) { let p = [u - e * .1, y + h, g.v], x = 0; paint.tint(h > 1.2 ? DEEP : '#3f86b5'); for (let i = 0; i < 4; i++) { const n = [p[0] + e * rnd(.25, .55), p[1] - rnd(.0, .42) * (i + 1) * .5, p[2] + g.s * (x += rnd(-.05, .28))]; paint.bar(p, n, h > 1.2 ? .22 : .07, h > 1.2 ? .13 : .07); p = n; }
          for (let i = 0; i < 3; i++) { const q = u + e * rnd(.1, 1.3), t = rnd(.25, .9); paint.tint(BLUE); paint.bar([q, y, g.v], [q + e * rnd(-.2, .5), y + t, g.v + g.s * rnd(-.1, .6)], .07); } } }
        // panels of the parapet lying on the footway
        for (const g of gaps) for (let i = 0; i < 2; i++) { const u = rnd(g.a, g.b), z = g.v - g.s * rnd(1, 3.4), a = rnd(0, PI), y = deck(u) + .2, c = cos(a), n = sin(a), l = .95, w = .53, t = rnd(.05, .4), P = (i, j) => [u + c * l * i - n * w * j, y + t * (j + 1) / 2, z + n * l * i + c * w * j]; k.lace.tint('#c9d2d6'); k.lace.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [[0, 0], [2, 0], [2, 1], [0, 1]]); paint.tint(BLUE); paint.bar(P(-1, 1), P(1, 1), .12, .1); } });
      out.broken.push(...gaps);
    }

    // ---- the glass of the high walkways: panes gone, with teeth left in the frames
    const bays = []; for (const z of [-7.3, 7.4]) for (const s of [-1, 1]) for (let i = 0; i < 19; i++) bays.push([z, s, i, R()]);
    const panes = bays.sort((a, b) => a[3] - b[3]).slice(0, round(bays.length * .8 * D.glazing)).map(([z, s, i]) => ({ z: z + s * 1.78, s, a: -34.2 + 3.6 * i + .07, b: -30.6 + 3.6 * i - .07, v: z + s * 1.78, w: .06, y0: 40.7, y1: 44.3 })).filter(p => p.b < 36);
    if (panes.length) { cut(k, 'clear', panes); on(() => { for (const p of panes) { k.clear.tint('#e4f1f5', 5); const teeth = (n, at, len, nx, ny) => { for (let i = 0; i < n; i++) if (R() < .72) { const t0 = i / n, t1 = (i + 1) / n, m = lerp(t0, t1, R()), l = len * rnd(.25, 1), A = at(t0), E = at(t1), M = at(m), q = [M[0] + nx * l, M[1] + ny * l, p.z]; k.clear.tri([...A, p.z], [...E, p.z], q); k.clear.tri([...E, p.z], [...A, p.z], q); } };
      teeth(7, t => [lerp(p.a, p.b, t), 40.75], .85, 0, 1); teeth(7, t => [lerp(p.a, p.b, t), 44.2], 1.1, 0, -1); teeth(5, t => [p.a, lerp(40.75, 44.2, t)], .7, 1, 0); teeth(5, t => [p.b, lerp(40.75, 44.2, t)], .7, -1, 0); } }); }

    // ---- soot: on the towers' faces, the walkways' ends, the road and the footways
    if (D.scorch > 0) {
      const G = { p: [], n: [], u: [], c: [] }, mark = (hit, r, a, tall = 1) => { if (!hit) return; const n = hit.n, x = abs(n.y) > .9 ? V(1, 0, 0) : V(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x), t = abs(n.y) > .9 ? rnd(0, 6) : rnd(-.3, .3), X = x.clone().multiplyScalar(cos(t)).addScaledVector(y, sin(t)).multiplyScalar(r), Y = y.clone().multiplyScalar(cos(t)).addScaledVector(x, -sin(t)).multiplyScalar(r * tall), o = hit.p.clone().addScaledVector(n, abs(n.y) > .9 ? .035 : .3), P = (i, j) => o.clone().addScaledVector(X, i).addScaledVector(Y, j); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { G.p.push(...P(i, j).toArray()); G.n.push(...n.toArray()); G.u.push((i + 1) / 2, (j + 1) / 2); G.c.push(1, 1, 1, a); } };
      const m = min(1, D.scorch), way = (u, v) => V(u * C + v * N, 0, -u * N + v * C);
      const walls = some([[-41, 33, 1, 4.6], [41, 27, 1, 4], [-39, 47, 1, 3.6], [42.5, 40, 1, 4.6], [-43, 22, 1, 3.4], [-40, 38, -1, 4], [40, 31, -1, 4.4], [39.4, 52, 1, 2.8]], .4 + .6 * m); for (const [u, y, s, r] of walls) mark(strike(k, W(u, y, 40 * s), way(0, -s)), r, .75 * m, 1.35);
      for (const [u, y, v, s, r] of some([[0, 26, 5, 1, 3.4], [0, 36, -3, -1, 3.8], [0, 17, 7, -1, 2.6], [0, 30, -5, 1, 3.6]], .4 + .6 * m)) mark(strike(k, W(u, y, v), way(s, 0)), r, .75 * m, 1.3);
      for (const [u, v, r] of some([[-13, 5, 4.2], [15, -5.5, 3.8], [3, 1.5, 3.2], [-27, -2, 3], [23, 3, 3.4], [-5, -7.5, 2.4], [62, 5, 4.4], [-66, 4, 4], [86, -3, 4], [8, 7, 2.2], [-19, 1, 2.6]], .3 + .7 * m)) mark(strike(k, W(u, 12, v), V(0, -1, 0), ['tar', 'flag']), r, .85 * m);
      const g = new T.BufferGeometry(); for (const [n, a, s] of [['position', G.p, 3], ['normal', G.n, 3], ['uv', G.u, 2], ['color', G.c, 4]]) g.setAttribute(n, new T.Float32BufferAttribute(a, s));
      const mat = new T.MeshStandardMaterial({ color: '#0c0a09', roughness: 1, metalness: 0, transparent: true, vertexColors: true, map: sootMap(), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), q = new T.Mesh(g, mat); q.name = 'Soot'; q.renderOrder = 1; q.receiveShadow = true; q.userData.keep = q.userData.noContact = true; S.add(q); S.own?.(g); S.own?.(mat);
    }

    // ---- wrecked cars, rubble and glass (core/stillkit.js), all of it one drawing for each surface
    if (D.cars > 0 || D.debris > 0 || panes.length) {
      const kit = STK.kit(S, { seed: 616 + D.seed }), at = (u, v, f) => { const p = W(u, deck(u), v); kit.push(p.x, p.y, p.z, B.ry); f(); kit.pop(); };
      for (const p of panes) { const z = p.v - p.s * .5, q = W((p.a + p.b) / 2, 40.42, z); kit.push(q.x, q.y - .05, q.z, B.ry, 2); kit.shards(0, 0, .6, 16); kit.pop(); }
      const cars = [[-11.5, -2.4, 1.2, { type: 'sedan', roll: PI / 2 - .06, y: .95, wreck: .3, burnt: .6, col: '#22344f' }], [6.5, 2.1, 2.2, { type: 'taxi', col: '#1b1d20', wreck: .8, burnt: .7 }], [-1, -3.1, 1.75, { type: 'compact', roll: PI + .05, y: 1.42, wreck: .3, col: '#8f1f1c' }], [19, 2.6, -1.4, { type: 'van', col: '#dfe1e0', wreck: .5 }], [15.5, -2.9, 1.5, { type: 'suv', col: '#3d4246', wreck: .9, burnt: 1 }], [-30, 2.2, -1.75, { type: 'sedan', col: '#c9ccd1', wreck: .4 }], [64, 2, -1.5, { type: 'bus', col: '#b3201c', wreck: .4 }], [-68, -2.2, 1.6, { type: 'taxi', col: '#1b1d20', wreck: .5, burnt: .8 }], [84, -2.3, 1.7, { type: 'compact', col: '#2f4a3a', wreck: .3 }], [-84, 2.3, -1.5, { type: 'van', col: '#e8e6e0', wreck: .5, burnt: .5 }]];
      for (const [u, v, ry, c] of some(cars, D.cars)) at(u, v, () => kit.car(0, 0, ry, { lit: 0, ...c }));
      if (D.debris > 0) { const n = D.debris; for (const [u, v, r, q] of some([[-13, 6.6, 3.4, 60], [13.6, -6, 3, 48], [3, 6, 2.6, 34], [-34, 3.4, 3, 50], [33.5, -2.6, 3.4, 56], [-22, -7, 2.4, 30], [23, 0, 3.2, 36], [-4, .6, 4.5, 40], [9, -2, 4.5, 34], [62, 6, 3, 34], [-64, 6, 3, 34]], .3 + .7 * n)) at(u, v, () => { kit.rubble(0, 0, r, round(q * n), ['#a59d8c', '#b8b0a0', '#8b8579', '#6f6b66'], { heap: .32, bars: 3, dust: false }); kit.shards(0, 0, r * 1.5, round(26 * n)); });
        // grit all over the road, and scraps of blue iron
        kit.small(); for (let i = 0; i < 700 * n * (lite() ? .4 : 1); i++) { const u = rnd(-34, 34), v = rnd(-4.5, 4.5), s = .02 + .1 * R() ** 3, p = W(u, deck(u), v); kit.rock('matte', ['#8f887b', '#6d6962', '#a79f90'][i % 3], p.x, p.y, p.z, s * 1.6, s, s * 1.3, rnd(0, 6)); } for (let i = 0; i < 40 * n; i++) { const u = rnd(-32, 32), v = rnd(-8.6, 8.6), p = W(u, deck(u) + .17, v), a = rnd(0, PI), l = rnd(.2, .8); kit.rod('paint', i % 3 ? '#4f8bb3' : '#c4ced2', [p.x - cos(a) * l, p.y, p.z - sin(a) * l], [p.x + cos(a) * l, p.y + rnd(0, .25), p.z + sin(a) * l], .035, 4); } kit.big(); }
      (k.noMirror = k.noMirror || []).push(kit.finish('Wreckage'));      // (a fleet picks its cars for one camera at a time: the river's reflection would pick them again)
      // pieces still in the air, falling from the gaps and the towers to the river: where each is depends on the time alone
      if (D.debris > 0) { const n = round((lite() ? 60 : 170) * D.debris), g = new T.IcosahedronGeometry(.5, 0), mat = K.std('#8f887a', .95), q = new T.InstancedMesh(g, mat, n), m = new T.Matrix4(), e = new T.Euler(), qt = new T.Quaternion(), s = V(), p = V(); q.name = 'Falling masonry'; q.frustumCulled = false; q.userData.keep = q.userData.noContact = true; q.castShadow = false; S.add(q); S.own?.(g);
        const from = [[-38, 44, 9.6], [38, 36, 9.8], [-14, 8.4, 9.8], [16, 8.4, -9.8], [-36, 52, -9.8], [20, 41, 9.8], [-6, 41, 9.8], [3, 8.4, 9.8]], own = Array.from({ length: n }, (_, i) => { const f = from[i % from.length]; return [f[0] + rnd(-3, 3), f[1] + rnd(-1, 1), f[2] + rnd(-.3, .3), rnd(-2.5, 2.5), rnd(0, 4), Math.sign(f[2]) * rnd(.5, 4.5), .08 + .42 * R() ** 2.4, R(), rnd(0, 6), rnd(-5, 5), rnd(-5, 5)]; }); const c = new T.Color(); own.forEach((_, i) => q.setColorAt(i, c.setHSL(.1, .08, rnd(.45, .85))));
        const go = t => { own.forEach(([u, y, v, a, b, d, r, ph, sp, x, z], i) => { const w = frac(t / 2.7 + ph) * 2.7; p.copy(W(u + a * w, y + b * w - 4.9 * w * w, v + d * w)); qt.setFromEuler(e.set(sp + x * w, sp * 2, z * w)); m.compose(p, qt, s.set(r, r * .7, r * 1.2)); q.setMatrixAt(i, m); }); q.instanceMatrix.needsUpdate = true; }; go(0); S.up(go); }
    }

    // ---- fire and smoke
    const burn = [[-11.5, 1.1, -2.4, 7, .9, 1], [7, .8, 2.1, 6, 1.1, 1], [15.8, .7, -2.9, 9, 1.2, 1], [-13.5, .1, 6.6, 4, .8, 0], [3, .1, 6.4, 3.4, .7, 0], [41, 39, 9.2, 13, 1.6, 1], [-40, 26, 9.2, 10, 1.3, 1], [21, .1, 3.4, 4, .8, 0], [-26, .1, -3, 4.4, .9, 0], [64, 2.6, 2, 9, 1.3, 1], [-68, .8, -2.2, 8, 1.2, 1]], clouds = [];
    for (const [u, y, v, h, r, big] of some(burn, D.fire)) { const p = A3(u, (y > 20 ? 0 : deck(u)) + y, v); out.fires.push(p); clouds.push({ at: p, h: h * .72, r: r * .8, n: big ? 20 : 14, heat: 1.45, shade: .08, spread: .9, cool: 1.5, wind: [.2, .06], rise: .5, alpha: .8 }); }
    for (const [u, y, v, h, r] of some([[-11.5, 1.4, -2.4, 34, 1.4], [15.8, 1.4, -2.9, 42, 1.7], [41, 41, 9.4, 40, 2], [7, 1.2, 2.1, 26, 1.2], [-40, 28, 9.4, 36, 1.8], [64, 3, 2, 40, 2], [-68, 1.5, -2.2, 38, 1.8]], D.smoke)) clouds.push({ at: A3(u, (y > 20 ? 0 : deck(u)) + y, v), h, r, n: lite() ? 14 : 30, heat: .5 * min(1, D.fire * 2), cool: 9, shade: .16, fade: .16, wind: [.38, .14], rise: .11, spread: 3.2, alpha: .62 });
    if (D.smoke > 0) for (let i = 0; i < 22 * D.smoke; i++) clouds.push({ p: A3(rnd(-34, 34), deck(0) + rnd(.4, 2.4), rnd(-8, 8)), r: rnd(1.6, 4), shade: .5, alpha: .16, v: [.5, .1, .4] });
    if (clouds.length) { out.clouds = DRONES.clouds(S, clouds, { seed: D.seed, name: 'Fire and smoke', near: 1.6 }); k.noMirror?.push(out.clouds.mesh); }
    // two of the fires light the road round them
    const lamps = out.fires.slice(0, 2).map(p => { const l = new T.PointLight('#ff8a3a', 1.6 * D.fire, 17, 1.7); l.position.set(p[0], p[1] + 1.3, p[2]); S.add(l); return l; }); if (lamps.length) S.up(t => lamps.forEach((l, i) => { l.intensity = D.fire * (1.5 + .25 * sin(t * 9 + i * 2) + .15 * sin(t * 23 + i)); }));
    return out;
  }

  // ------------------------------------------------------------------ the slots
  function people(S, slots) {
    const out = {}; for (const n in slots) { const s = slots[n]; if (!s || s.figure == null) continue;
      try { if (!Array.isArray(s.at) || s.at.length !== 3 || !s.at.every(Number.isFinite)) throw new Error('its place (at) has to be [u, y, v] in metres'); const f = typeof s.figure === 'function' ? s.figure(S, s) : s.figure; if (!f || !f.isObject3D) throw new Error('its figure is not a THREE.Object3D'); f.position.copy(W(...s.at)); f.rotation.set(0, B.ry + (s.ry || 0), 0); f.scale.setScalar(s.scale || 1); f.name = f.name || n; S.add(f); f.updateWorldMatrix(true, true); out[n] = f; } catch (e) { console.error('TOWERBRIDGE: slot ' + n + ' is left empty: ' + e.message); } }
    return out;
  }

  // ------------------------------------------------------------------ the event
  const API = { DEFAULTS, FIGURES, VIEWS, options: {}, event: null, damage, stage, at: W, deck };
  async function stage(k, step) {
    const S = k.S, o = merge(DEFAULTS, API.options); API.event = null; if (!o.on) return; const small = lite(), tall = innerWidth < innerHeight * .8, spot = LONDON.spot, E = API.event = { options: o, k, S, swarms: {}, spouts: [] };
    S.still = 1; if (VIEWS[spot]) S.cam = VIEWS[spot]; else if (!(SC.londonBridge.spots || []).includes(spot)) S.cam = o.camera || (tall ? VIEWS.tall : VIEWS.main); const eye = S.cam.p;
    // the sky, all of it (see DEFAULTS.sky)
    if (o.sky) { S._pre = { ...S._pre, tod: o.sky.tod, weather: o.sky.weather }; S.lookAs = 'overcast'; const [a, b] = o.sky.fog; S.up(() => { if (o.sky.exposure) S.exposure = o.sky.exposure; if (S.scene.fog) { S.scene.fog.near = a; S.scene.fog.far = b; } });
      // The still stops before the sky has had a frame to draw its clouds in: it finishes them once the picture is up (as scenes/dc.js does).
      let once = 0; S.up(() => { if (once++) return; const f = S.onStill; S.onStill = t => { f?.(t); let n = 0; const go = () => { const u = S._sky?.sky?.material.uniforms.bake; if (o.sky.exposure) S.exposure = o.sky.exposure; if (++n > 400 || u && u.value.x >= 1) { NYC.redraw(3); return; } if (u) { S._sky.update(.06); NYC.redraw(); } requestAnimationFrame(go); }; requestAnimationFrame(go); }; }); }
    if (S.cam.eye === 0) S.up(() => { S.maxPolar = 2.3; S.camFloor = -2.4; S.orbit = { dist: [.3, 1.6], polar: [.5, 2.3] }; });      // this view may look up from the river
    k.noMirror = k.noMirror || []; const wy = k.D.water, lay = [];
    // the middle of a waterspout at a share y of its height, as core/hydro.js bends it: [u, v]
    const mid = (c, y) => { const w = c.wind ?? .06, f = c.phase || 0, n = min(1, y * 3), h = c.height; return [c.at[0] + h * (c.lean[0] * y * y + sin(y * 7 + f) * w * n), c.at[1] + h * (c.lean[1] * y * y + cos(y * 6 + f * 1.1) * w * n)]; };

    // ---- damage first: it cuts the set's own pieces before they are joined
    await step(() => { E.damage = damage(k, S, o.damage); });

    // ---- the picture: the giant of rock and fire, smoke for its shoulders, and the waterspouts
    if (o.giant) {
      const g = o.giant, p = W(g.at[0], wy - g.height * .07, g.at[1]), G = E.giant = await MOLTEN.creatureA(S, { body: 'titan', height: g.height, pose: g.pose, x: p.x, y: p.y, z: p.z, ry: B.ry + (g.turn || 0), seed: g.seed, pool: 0, intensity: g.intensity ?? 1.05, tris: small ? g.tris * .35 : g.tris, lights: 0, idle: .6, wind: [.3, .1], effects: { heat: 0, smoke: .9, embers: 1.2, drip: .5, ...(g.effects || {}) } });
      lay.push(G.group); await step(() => {
        const J = n => G.bones[G.joints[n]].getWorldPosition(V()), h = g.height, list = [], col = (p, y, r, x = {}) => list.push({ at: [p.x, p.y + y, p.z], h: h * .62, r, n: small ? 12 : 26, heat: .75, shade: .13, fade: .1, cool: 1.5, wind: [.42, .16], rise: .05, spread: 1.7, alpha: .85, ...x });
        col(J('head'), h * .03, h * .055); col(J('armL'), h * .02, h * .062); col(J('armR'), h * .02, h * .062); col(J('chest'), h * .12, h * .07, { heat: .9 });
        // spray where it stands in the river
        const R = K.rng(41), mist = []; for (const [u, v, r, n] of [[g.at[0], g.at[1], 24, 26], ...o.spouts.map(s => [...s.at, 20, 13])]) for (let i = 0; i < (small ? n * .5 : n); i++) { const a = R() * 6.28, d = sqrt(R()) * r; mist.push({ p: A3(u + cos(a) * d, wy + 1.5 + R() * 6, v + sin(a) * d), r: 5 + 8 * R(), shade: .74, alpha: .26 + .16 * R(), v: [1.2, .4, .9] }); }
        // and all the way up the waterspouts, which are more spray than water
        for (const c of small ? o.spouts.slice(0, 2) : o.spouts) for (let i = 0, n = small ? 30 : 120; i < n; i++) { const y = (i + R()) / n * 1.16, a = R() * 6.28, w = c.height * (.045 + .05 * abs(y - .35) + .02 * R()); mist.push({ p: A3(mid(c, y)[0] + cos(a) * w, wy + c.height * y, mid(c, y)[1] + sin(a) * w), r: c.height * (.035 + .045 * R() + .03 * y), shade: .4 + .3 * R(), alpha: .72 - .3 * y, v: [.8, .5, .8] }); }
        // thickest where they rise out of the river and where they break up at the top
        for (const c of small ? o.spouts.slice(0, 2) : o.spouts) for (let i = 0; i < 60; i++) { const top = i % 3 ? 1 : 0, y = top ? .74 + .36 * R() : .05 + .06 * R(), a = R() * 6.28, w = c.height * (top ? .07 + .06 * R() : .15 * sqrt(R())); mist.push({ p: A3(mid(c, y)[0] + cos(a) * w, wy + c.height * y, mid(c, y)[1] + sin(a) * w), r: c.height * (.07 + .05 * R()), shade: .5 + .22 * R(), alpha: top ? .85 : .7, v: [1, .6, 1] }); }
        E.smoke = DRONES.clouds(S, list, { seed: 4, name: 'Giant smoke', near: 6, order: 5 }); E.mist = DRONES.clouds(S, mist, { seed: 9, name: 'Spray', near: 8, order: 8 }); lay.push(E.smoke.mesh, E.mist.mesh); k.noMirror.push(E.smoke.mesh, E.mist.mesh);
      });
    }
    for (const c of small ? o.spouts.slice(0, 2) : o.spouts) {
      const p = W(c.at[0], 0, c.at[1]), w = await HYDRO.body(S, { rig: 'column', x: p.x, z: p.z, water: wy, ry: B.ry, height: c.height, sink: .04, pose: { lean: c.lean, wind: c.wind ?? .06, phase: c.phase }, moment: 7, seed: c.seed, churn: false, refract: false, detail: c.detail ?? .4, density: .3, colours: { deep: '#59646b', glow: '#aeb9bf', foam: '#dfe5e8' }, intensity: { all: 1.1, foam: 1.5, cascade: 0, spray: .4, mist: 0 }, proportions: { bulk: c.bulk ?? .6, head: .55 } });
      E.spouts.push(w); for (const m of w.meshes) { lay.push(m); if (m.name !== 'Water skin') k.noMirror.push(m); }
    }
    // fire inside the spouts, as in the film
    if (o.spouts.length) await step(() => { const R = K.rng(23), l = []; for (const c of o.spouts) for (let i = 0; i < 7; i++) { const y = .16 + .1 * i, [u, v] = mid(c, y); l.push({ p: A3(u + (R() - .5) * 5, wy + c.height * y, v + 4 + R() * 3), r: 2.4 + 2.6 * R(), heat: .7 + .5 * R(), shade: .4, alpha: .5 }); } E.embers = DRONES.clouds(S, l, { seed: 6, name: 'Spout fire', order: 6 }); lay.push(E.embers.mesh); k.noMirror.push(E.embers.mesh); });

    // ---- the people
    await step(() => { E.slots = people(S, o.slots); });
    const M = E.slots.mysterio, P = E.slots.peter;

    // ---- how the picture is thrown
    if (o.projection) await step(() => { const f = o.projection.from, at = f && [...A3(f[0], f[1], f[2]), f[3]]; if (lay.length) E.projection = HOLOGRAM.lay(S, lay, { seed: 21, colour: '#8fd8ff', ...o.projection, from: at }); if (M && o.slots.mysterio.projected) E.likeness = HOLOGRAM.lay(S, M, { clone: true, strength: 1, scan: .3, flicker: .2, tear: .06, fail: 0, seed: 4, colour: '#7dffb8' }); });

    // ---- the drones: those that make the picture, inside it; those that shoot; a stream of them going round; and some close by
    const d = o.drones; if (d) await step(() => {
      const clear = (x, y, z) => { const [u, v] = k.onBridge(x, z), a = abs(u); return !(abs(a - 41.2) < 9 && abs(v) < 14 && y < 68 || a < 42 && abs(v) < 12.5 && y > 37 && y < 48.5 || a < 140 && abs(v) < 12 && y < 13.5); };      // not in the towers, the walkways or the road
      const eyes = [eye], targets = [[-12, 8.8, 3], [4, 8.7, -2], [15, 8.7, 4], [-4, 8.7, 7], [22, 8.7, -5], [-26, 8.7, 1]].map(q => A3(...q)), floor = (x, z) => { const [u, v] = k.onBridge(x, z); return abs(v) < 9.6 && abs(u) < 134 ? deck(u) : wy - 6; };
      if (E.giant && d.inside) E.swarms.inside = DRONES.swarm(S, { seed: 31, scale: d.scale, formation: { type: 'points', at: DRONES.within(E.giant.mesh, d.inside, { inset: 2.2, gap: 6, seed: 3, keep: (x, y, z) => y > wy + 2 && clear(x, y, z) }) }, face: eye, drift: .5, eyes });
      if (d.over) E.swarms.over = DRONES.swarm(S, { count: d.over, seed: 32, scale: d.scale, at: A3(12, 29, 20), turn: [0, B.ry, 0], spacing: 4, keep: clear, formation: { type: 'loose', size: [92, 40, 40] }, face: A3(0, 8, 0), drift: 1.1, eyes, fire: { share: d.fire, at: targets, spread: 3.2, rate: .8, burst: .6 }, damage: { hurt: .05, down: .05, over: 2, floor } });
      if (d.stream) E.swarms.stream = DRONES.swarm(S, { count: d.stream, seed: 33, scale: d.scale, spacing: 3.4, formation: { type: 'stream', width: 7 }, path: { points: [[-120, 58, -20], [-78, 66, 34], [-30, 50, 58], [16, 26, 62], [58, 30, 34], [84, 56, -10], [40, 78, -66], [-50, 74, -74]].map(q => A3(...q)), loop: true, speed: 21, start: 260 }, eyes });
      if (d.near) E.swarms.near = DRONES.swarm(S, { count: d.near, seed: 35, scale: d.scale, spacing: 5, keep: clear, at: A3(-33, 20, 78), turn: [0, B.ry, 0], formation: { type: 'loose', size: [34, 15, 20] }, face: P ? P.position.toArray() : targets[0], drift: .7, eyes, fire: { share: P ? .3 : 0, at: P ? [P.position.clone().add(V(0, 1, 0)).addScaledVector(W(0, 0, 1).sub(W(0, 0, 0)), -3).toArray()] : targets, spread: 3, rate: .9 }, damage: { hurt: .12, down: .12, over: 1.6, floor } });
      for (const n in E.swarms) if (E.swarms[n]) k.noMirror.push(E.swarms[n].group);
    });

    // ---- Mysterio's beam and trail, and Spider-Man's web: each only if its slot is filled
    if (M && E.giant) await step(() => {
      const hand = M.localToWorld(M.userData.hands ? M.userData.hands[0].clone() : V(0, 1.4, .6)), head = E.giant.bones[E.giant.joints.head].getWorldPosition(V()).add(V(0, 1, 0)), R = K.rng(8), kinks = Array.from({ length: 30 }, () => [R() - .5, R() - .5, R()]), beam = DRONES.streaks(S, 150, { name: 'Beam', order: 9 }), G = [.16, 1.9, .6];
      S.up(t => { const l = [], b = floor(t * 12); for (let s = 0; s < 3; s++) { let p = hand.clone(); for (let i = 1; i <= 30; i++) { const c = kinks[(i * 7 + b * 5 + s * 11) % 30], q = hand.clone().lerp(head, i / 30), w = (s ? .9 : .35) * sin(PI * i / 30); q.x += c[0] * w * 2; q.y += c[1] * w * 2; q.z += c[0] * w; l.push([p.toArray(), q.toArray(), s ? [.06, .8, .25] : G, s ? .09 : .2]); p = q; } } l.push([head.clone().add(V(-1, 0, 0)).toArray(), head.clone().add(V(1, 0, 0)).toArray(), [.5, 2.4, .9], 2.2]); beam.put(l); });
      const puffs = [], path = new T.CatmullRomCurve3([M.position.clone().add(V(0, .6, 0)), W(-33, 60, 41), W(-46, 55, 38), W(-62, 58, 20), W(-84, 66, 4), W(-112, 64, 0)]); for (let i = 0; i < (small ? 130 : 190); i++) { const u = (i + .5) / (small ? 130 : 190), p = path.getPointAt(u), w = .25 + 3.4 * u; puffs.push({ p: [p.x + (R() - .5) * w, p.y + (R() - .5) * w, p.z + (R() - .5) * w], r: .5 + 3.8 * u, shade: .62, alpha: .75 * (1 - u * .6), v: [.3, .2, .3] }); }
      E.trail = DRONES.clouds(S, puffs, { seed: 12, name: 'Green smoke', tint: '#3fae62', near: .8, order: 7 }); k.noMirror.push(E.trail.mesh);
    });
    if (P && E.swarms.near) await step(() => {
      const web = DRONES.streaks(S, 60, { name: 'Web', order: 9 }); let best = -1, far = 1e9; const w = E.swarms.near, p = V(), top = (P.userData.hands || [V(0, 2, 0)]).map(h => P.localToWorld(h.clone())).sort((a, b) => b.y - a.y)[0];
      for (let i = 0; i < w.count; i++) { if (w.state(i) !== 'fly') continue; w.pos(i, S.still, p); const e = p.clone().sub(P.position), n = e.length(); if (e.y > 3 && n > 5 && n < far) { far = n; best = i; } } E.webbed = best;
      if (best >= 0) S.up(t => { const a = top, b = w.pos(best, t, V()).add(V(0, -.2, 0)), l = [], n = 14; let q = a; for (let i = 1; i <= n; i++) { const r = a.clone().lerp(b, i / n); l.push([q.toArray(), r.toArray(), [.9, .92, .95], .014]); q = r; } web.put(l); });
    });
  }
  (LONDON.events = LONDON.events || {}).londonBridge = stage; return API;
})();
