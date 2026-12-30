// 616 | Hains Point, Captain America: Brave New World: the end of the fight. Sam Wilson has led the Red Hulk away from
// the White House to the cherry trees, where Thaddeus Ross used to walk with his daughter. The Red Hulk has torn off
// one of his wings, and comes at him again; the other is still charged with every blow it has taken.
//
// The place is districts/dc.js and scenes/dc.js (dchains), as surveyed. This file adds the two of them and what they
// have done to the park. The film's street was a set, so where each blow landed here is staged, not copied.
//   K.dc.hains.felled / dug / hit / rails   what of the park is no longer standing, asked by scenes/dc.js as it dresses the place
//   K.dc.hains.stage(W, S)             the damage, the petals in the air and the figures (core/brave.js)
//   K.dc.hains.pit / furrow / soil / plant   broken ground, the earth's texture and a figure's stance, also used by scenes/whitehouse-event.js
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, { rng, std, C } = K, D = K.dc, { V, clamp } = D;
  // Metres about the middle of the set: x east, z south. The river wall runs from (-12, 26) to (-24, -1).
  const PIT = [-15.1, 10.4, 3.1], TREE = [-12.9, 10.2], RED = [-15.3, 9.3], SAM = [-13.55, 14.1], GAP = [4.6, 15.4];
  const far = ([a, b], x, z) => Math.hypot(a - x, b - z);
  const wave = (a, b, q) => Math.sin(a * 2.1 + q) * .5 + Math.sin(b * 3.7 + a * 1.3 + q * 2.3) * .3 + Math.sin(a * 6.1 - b * 5.3 + q) * .2;

  const felled = (x, z) => far(TREE, x, z) < .6;
  const dug = (x, z) => far(PIT, x, z) < PIT[2] * .95 || far(SAM, x, z) < .5, hit = (x, z, r = 0) => far(PIT, x, z) < PIT[2] + 4.6 + r;
  // The railing without the stretch that is gone. P: its line, a point a metre.
  function rails(P) {
    const out = [[]]; for (const p of P) { const gone = p[0] < 0 && p[1] > GAP[0] && p[1] < GAP[1]; if (!gone) out[out.length - 1].push(p); else if (out[out.length - 1].length) out.push([]); }
    return out.filter(L => L.length > 1);
  }

  // ------------------------------------------------------------------ the ground broken open
  const earth = () => D.once('hainsEarth', () => { return K.shared(D.world(std('#ffffff', 1, 0, { vertexColors: true, side: T.DoubleSide, map: soil(), bumpMap: soil(), bumpScale: .05 }), 1.7)); });
  const soil = () => D.once('hainsSoil', () => K.shared(K.tex(K.cv(512, 512, g => {
    const R = rng(1941); g.fillStyle = '#b9b0a4'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) { const v = 90 + R() * 150 | 0, r = 8 + R() * 42, x = R() * 512, y = R() * 512, k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(${v},${v * .95 | 0},${v * .88 | 0},.4)`); k.addColorStop(1, `rgba(${v},${v * .95 | 0},${v * .88 | 0},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 26000; i++) { const v = 70 + R() * 185 | 0, s = 1 + R() ** 5 * 7; g.fillStyle = `rgba(${v},${v * .95 | 0},${v * .88 | 0},.4)`; g.fillRect(R() * 512, R() * 512, s, s * (.5 + R() * .7)); }
  }))));
  const TONE = [[.1, .07, .048], [.19, .135, .09], [.16, .145, .07]];
  // Smooth normals and a colour to each point, from a grid of points n wide.
  function sheet(S, P, n, tone) {
    const b = D.buf(); b.c = []; P.forEach((p, i) => { b.p.push(...p); b.u.push(p[0] / 2.6, p[2] / 2.6 + p[1] * .3); const t = tone(i), c = TONE[Math.min(2, Math.floor(t))], e = TONE[Math.min(2, Math.floor(t) + 1)], f = t % 1; for (let j = 0; j < 3; j++) b.c.push(c[j] + (e[j] - c[j]) * f); });
    for (let i = 0; i + n < P.length; i += n) for (let j = 0; j + 1 < n; j++) b.i.push(i + j, i + j + 1, i + j + n, i + j + 1, i + j + n + 1, i + j + n);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.computeVertexNormals();
    const N = g.attributes.normal; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i); if (up < 0) { b.i.reverse(); g.setIndex(b.i); g.computeVertexNormals(); }
    const m = new T.Mesh(g, earth()); m.castShadow = m.receiveShadow = true; m.name = 'Broken ground'; S.add(m); return m;
  }
  // A pit: the lawn cannot be dug into, so its floor lies on the ground and the earth stands up round it.
  function pit(S, W, x, z, r, h, seed) {
    const n = 72, rows = 15, P = [], L = []; for (let j = 0; j < rows; j++) for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, u = j / (rows - 1), w = wave(Math.cos(a) * 1.7, Math.sin(a) * 1.7, seed), d = r * u * (1 + .16 * w), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d;
      const rim = Math.exp(-(((u - .74) / .13) ** 2)) * h * (1 + .55 * w + .35 * wave(a * 4, u * 6, seed + 3)), rough = wave(X * 3, Z * 3, seed + 1) * .05 * Math.sin(PI * Math.min(1, u * 1.1));
      P.push([X, W.ground(X, Z) + (j === rows - 1 ? -.06 : .055 + Math.max(0, rim) + rough), Z]); L.push(u < .55 ? .1 + .3 * u : u < .85 ? .3 + (u - .55) * 3 : 1.2 + (u - .85) * 4); }
    return sheet(S, P, n + 1, i => L[i]);
  }
  // A furrow along points: earth pushed up at both sides and at its end.
  function furrow(S, W, line, w, h, seed) {
    const c = new T.CatmullRomCurve3(line.map(([x, z]) => V(x, 0, z))), n = Math.max(12, Math.round(c.getLength() / .22)), X = [-1, -.8, -.6, -.38, 0, .38, .6, .8, 1], P = [], L = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = c.getPointAt(u), t = c.getTangentAt(u), q = Math.min(1, u * 7, (1 - u) * 9 + .25); for (const s of X) { const k = wave(u * 9 + s, s * 3 + u * 5, seed), o = s * w * q * (1 + .22 * k), x = p.x - t.z * o, z = p.z + t.x * o, e = Math.abs(s), up = Math.exp(-(((e - .68) / .2) ** 2)) * h * q * (1 + .7 * k) + (u > .9 ? h * .8 * (u - .9) * 10 * (1 - e) : 0); P.push([x, W.ground(x, z) + (e === 1 ? -.05 : .045 + Math.max(0, up)), z]); L.push(e < .5 ? .15 : e < .9 ? .8 : 1.7); } }
    return sheet(S, P, X.length, i => L[i]);
  }

  const mx = (p, e, s) => new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(e[0], e[1], e[2], 'YXZ')), s.length ? V(...s) : V(s, s, s));
  // Three broken pieces of a poured slab, about a metre across.
  const shards = () => D.once('hainsShards', () => [7, 19, 31].map(q => { const R = rng(q), n = 5 + (q % 2), s = new T.Shape(Array.from({ length: n }, (_, i) => { const a = (i + R() * .55) / n * TAU, d = .38 + R() * .24; return new T.Vector2(Math.cos(a) * d, Math.sin(a) * d); })), g = new T.ExtrudeGeometry(s, { depth: .13, bevelEnabled: false }); g.rotateX(-PI / 2); return K.shared(g); }));

  function wreck(W, S) {
    const R = rng(1932), g = W.ground, k = D.kit(), pave = D.stone('pad', '#d8d1c3', .9, 3, null, .012), geo = shards(), rock = D.GEO().rock, dirt = std('#ffffff', 1, 0, { flatShading: true }), iron = std('#ffffff', .5, .55), wood = std('#ffffff', .85);
    const [px, pz, pr] = PIT, y0 = g(px, pz);
    pit(S, W, px, pz, pr, .42, 2); pit(S, W, 1.6, 3.4, 2.3, .34, 9);
    furrow(S, W, [[-14.7, 11.7], [-14.2, 12.9], [SAM[0] - .1, SAM[1] + .15]], .55, .2, 4);                 // where he was driven back on his heels
    furrow(S, W, [[4.8, 13.5], [1.2, 14.8], [-2.6, 15.9], [-6.3, 16.6]], .7, .3, 6);     // where he came down
    // the path's slabs, thrown up round the pit; the inland edge of the walk is 3.1 m from the water
    for (let i = 0; i < 46; i++) { const a = PI * .62 + R() * PI * 1.02, d = pr * (.72 + R() * .62), x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d; if (W.wet(x, z) || !W.paved(x, z) && R() < .6) continue; const s = .5 + R() * .95, t = Math.max(0, 1.25 - d / pr) * (.7 + R() * .9); k.put(geo[i % 3], pave, ['#ffffff', '#ece6da', '#d9d2c4'][i % 3], mx([x, g(x, z) + .02 + t * .3 * s, z], [-Math.sin(a) * t * -1, R() * .4, Math.cos(a) * t * -1], [s, 1, s])); }
    for (let i = 0; i < 150; i++) { const a = R() * TAU, d = pr * (.55 + Math.pow(R(), 1.7) * 1.9), x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d, s = .025 + R() ** 3 * .2; if (W.wet(x, z)) continue; const stone = W.paved(x, z) || R() < .2; k.put(stone ? geo[i % 3] : rock, stone ? pave : dirt, stone ? '#e2dbce' : ['#4d3a2a', '#5a4532', '#3f2f22', '#665038'][i % 4], mx([x, g(x, z) + s * .3 + .02, z], [R() * 2, R() * 6, R() * 2], stone ? s * 2 : s)); }
    // earth still in the air from the last step he took
    for (let i = 0; i < 110; i++) { const a = R() * TAU, u = R(), d = .7 + u * 2.4, s = .01 + R() ** 4 * .075; k.put(rock, dirt, ['#33261b', '#3d2e20', '#281d15', '#463524'][i % 4], mx([RED[0] + Math.cos(a) * d, y0 + .3 + 1.9 * u * (1 - u) * 4 * (.35 + R() * .65), RED[1] + Math.sin(a) * d], [R() * 6, R() * 6, R() * 6], [s * 1.3, s * .7, s])); }
    // clods along the furrow
    for (let i = 0; i < 90; i++) { const u = R(), x = 4.8 - 11.1 * u + (R() - .5) * 2.6, z = 13.5 + 3.1 * u + (R() - .5) * 2.4, s = .02 + R() ** 3 * .15; k.put(rock, dirt, ['#4d3a2a', '#5a4532', '#3f2f22'][i % 3], mx([x, g(x, z) + s * .35, z], [R() * 6, R() * 6, 0], s)); }
    // the bench, broken over the lawn
    for (let i = 0; i < 9; i++) { const x = -12.9 + R() * 3.6, z = 12.2 + R() * 3.6, l = .5 + R() * 1.1; if (far(SAM, x, z) < .9) continue; k.put(k.geo.cube, wood, i % 2 ? '#8a6a48' : '#93724e', mx([x, g(x, z) + .05 + R() * .05, z], [(R() - .5) * .3, R() * PI, (R() - .5) * .5], [l, .035, .085])); }
    // the railing: its ends pulled out over the water, a length of it on the walk
    const bend = (pts, r = .026) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), 18, r, 7), iron2); m.castShadow = true; S.add(m); }, iron2 = std('#3b4448', .5, .55);
    for (const s of W.shore()) { const L = []; W.along(s, 1, (x, z, nx, nz) => { if (x < 0) L.push([x - nx * .32, z - nz * .32, nx, nz]); }); if (L.length < 8) continue;
      const at = z => L.reduce((a, b) => Math.abs(b[1] - z) < Math.abs(a[1] - z) ? b : a);
      for (const [z, d] of [[GAP[1] + .5, -1], [GAP[0] - .5, 1]]) { const [x, zz, nx, nz] = at(z), y = g(x, zz), P = (a, b, h) => [x + nz * d * a + nx * b, y + h, zz - nx * d * a + nz * b]; for (const h of [1.08, .56]) bend([P(-.1, 0, h), P(.5, .08, h - .02), P(1.1, .45, h * .85), P(1.5, 1, h * .5 - .1)]); }
      const [x, z, nx, nz] = at(GAP[1] - 1.4); for (const o of [0, .5]) bend([[x - nx * (.7 + o), g(x, z) + .1, z - nz * .7 + 1.3], [x - nx * (1 + o), g(x, z) + .3, z], [x - nx * (.8 + o), g(x, z) + .09, z - 1.5]]);
    }
    k.finish(S, { name: 'Wreckage' });

    // the cherry broken off a metre up, lying away from him over the grass
    const G = K.nature.grow('cherry', 2, 0), [tx, tz] = TREE, ty = g(tx, tz), s = 8 / G.h, ry = 1.95, bark = K.nature.barkMat(), Q = mx([tx + .25, ty + 1.05, tz - .1], [1.36, ry, .1], s);
    for (const [gg, m, c] of [[G.leaf, K.nature.bloomMat(), '#efd3dc'], [G.wood, bark, '#6a5850']]) { const k = K.kit({ cull: false, each: im => { im.name = 'Fallen tree'; } }); k.part(gg, m, C(c), Q); k.finish(S, true); }
    const st = new T.CylinderGeometry(.27, .4, 1.25, 14, 5), p = st.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); if (p.getY(i) > .6) p.setY(i, p.getY(i) + (Math.hypot(p.getX(i), p.getZ(i)) < .1 ? -.18 : .13 * Math.sin(a * 5 + 1) + .1 * Math.sin(a * 11))); } st.computeVertexNormals();
    const stump = K.dc.solid(S, st, std('#6a5850', .95, 0, { map: K.nature.barkTex().map, bumpMap: K.nature.barkTex().bumpMap, bumpScale: .05 }), tx, ty + .5, tz); stump.name = 'Stump';
    const raw = D.kit(), pale = std('#ffffff', .85); for (let i = 0; i < 38; i++) { const a = R() * TAU, d = Math.sqrt(R()) * .24, h = .12 + R() * .5, X = tx + Math.cos(a) * d, Z = tz + Math.sin(a) * d; raw.rod(pale, ['#d9b98a', '#c9a274', '#b98d60'][i % 3], [X, ty + .95, Z], [X + (R() - .2) * .22, ty + 1.02 + h, Z + (R() - .5) * .18], .008 + R() * .022); }
    for (let i = 0; i < 60; i++) { const a = R() * TAU, d = .5 + R() * 3.2, X = tx + Math.cos(a) * d, Z = tz + Math.sin(a) * d, t = R() * TAU, l = .06 + R() * .22; raw.rod(pale, ['#d9b98a', '#c9a274', '#8a6a4c'][i % 3], [X, g(X, Z) + .05, Z], [X + Math.cos(t) * l, g(X, Z) + .06 + R() * .08, Z + Math.sin(t) * l], .006 + R() * .014); } raw.finish(S, { name: 'Splinters' });
  }

  // ------------------------------------------------------------------ the air: petals carried round the two of them, dust off the ground
  function air(W, S) {
    const R = rng(77), lite = W.lite, n = lite ? 700 : 2200, y0 = W.ground(...PIT), geo = D.once('hainsPetal', () => { const p = new T.CircleGeometry(.5, 6), a = p.attributes.position; p.scale(1, .72, 1); for (let i = 0; i < a.count; i++) a.setZ(i, a.getX(i) ** 2 * .9); p.computeVertexNormals(); return K.shared(p); });
    const m = std('#ffffff', .8, 0, { side: T.DoubleSide }), c = ['#fbe3ea', '#fff4f5', '#f6ccd8', '#f0b9c9'].map(C), M = new T.Matrix4(), kp = K.kit({ cull: false, cast: () => false, receive: () => false, each: o => { o.name = 'Petals in the air'; o.userData.dry = true; } }), Q = new T.Quaternion(), E = new T.Euler(), v = V(), s = V();
    const cx = (RED[0] + SAM[0]) / 2, cz = (RED[1] + SAM[1]) / 2, L = Array.from({ length: n }, (_, i) => { kp.part(geo, m, c[i % 4], M); const arm = i % 3, r = 1.6 + Math.pow(R(), .8) * 11; return { a: arm / 3 * TAU + r * .42 + (R() - .5) * (R() < .55 ? .55 : 3), r, y: .15 + Math.pow(R(), 1.35) * (1.6 + r * .42), q: R() * TAU, w: 1 + R() * 2, z: .026 + R() * .022 }; });
    const [im] = kp.finish(S, false);   // one set, moved every frame
    S.up(t => { L.forEach((p, i) => { const a = p.a - t * .5 / (1 + p.r * .16); v.set(cx + Math.cos(a) * p.r, y0 + p.y + .18 * Math.sin(t * p.w + p.q), cz + Math.sin(a) * p.r); im.setMatrixAt(i, M.compose(v, Q.setFromEuler(E.set(p.q + t * p.w, p.q * 3 + t, t * p.w * .7)), s.set(p.z, p.z, p.z))); }); im.instanceMatrix.needsUpdate = true; });
    const k = STK.kit(S, { seed: 25, smoke: 'billows' }), P = []; for (let i = 0; i < 34; i++) { const a = (R() - .5) * 2.6, d = PIT[2] * (.5 + R() * .9), h = R(); P.push([PIT[0] + Math.cos(a) * d, y0 + .15 + h * .5, PIT[1] + Math.sin(a) * d, .8 + R() * 1.25, .62 + R() * .16, .05 + .06 * (1 - h)]); }   // low, thin, and on the far side of the pit from the eye (+x): behind the two of them, not across them
    for (let i = 0; i < 12; i++) { const u = R(); P.push([4.8 - 10 * u, y0 + .3 + R() * .5, 13.5 + 3 * u + R(), 1 + R(), .66, .05]); } k.smoke(P); k.finish();
  }

  // ------------------------------------------------------------------ the two of them
  // Bends the legs, sets the soles level and stands the lower foot on the ground. L: hip and knee of the -x leg, then of the +x leg.
  function plant(f, L, foot = [0, 0]) {
    const r = f.rig, p = V(), q = V(); [0, 1].forEach(i => { r.legs[i].rotation.x = L[i * 3]; r.legs[i].rotation.z = L[i * 3 + 2]; r.knees[i].rotation.x = L[i * 3 + 1]; r.feet[i].rotation.x = -L[i * 3] - L[i * 3 + 1] + foot[i]; });
    r.body.position.y = 0; f.updateMatrixWorld(true); f.getWorldPosition(p); const low = Math.min(...r.feet.map(e => e.getWorldPosition(q).y)); r.body.position.y = (p.y - low) / (f.scale.y * f.parent.getWorldScale(q).y) + .092;
  }
  // A loose thing of many parts as one mesh a material.
  function whole(S, o) {
    const by = new Map(), v = V(), n = new T.Matrix3(); o.updateMatrixWorld(true);
    o.traverse(m => { if (!m.isMesh) return; const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index, flip = m.matrixWorld.determinant() < 0; if (!by.has(m.material)) by.set(m.material, { p: [], n: [], u: [] }); const b = by.get(m.material); n.getNormalMatrix(m.matrixWorld);
      for (let i = 0, c = I ? I.count : P.count; i < c; i++) { const k = flip && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i, a = I ? I.getX(k) : k; v.fromBufferAttribute(P, a).applyMatrix4(m.matrixWorld); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, a).applyMatrix3(n).normalize(); b.n.push(v.x, v.y, v.z); b.u.push(U ? U.getX(a) : 0, U ? U.getY(a) : 0); } });
    for (const [mat, b] of by) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = o.name; S.add(m); }
  }
  function people(W, S) {
    const face = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]), y = ([x, z], h) => W.ground(x, z) + h;
    // He comes across the pit with one fist drawn back and the other hand out for the wing that is left.
    const red = BNW.redHulk(S, ...RED, { y: y(RED, .1), ry: face(RED, SAM), pose: 'punch', roar: 1, scale: 1.12 }), r = red.rig;
    // Sam stands side on, the wing between them, shield gone.
    const sam = BNW.sam(S, ...SAM, { y: y(SAM, .05), ry: face(SAM, RED) + .85, pose: 'fight', wings: [true, false], shield: false }), s = sam.rig;
    S.up(t => {
      const b = Math.sin(t * 2.2);
      r.trunk.rotation.set(.42 + .015 * b, -.5, .06); r.head.rotation.set(-.3, .42, 0);
      r.arms[0].reach(-.62, .74, -.34, -1, .5, -.6); r.arms[1].reach(.3, .5, .68, 1, -.5, 0); plant(red, [.42, .22, -.14, -.95, .85, .14], [.5, 0]);
      s.trunk.rotation.set(.2 + .015 * b, .25, 0); s.head.rotation.set(-.24, -.75, 0); s.wings[0].rotation.set(-.15, .35, -.1);
      s.arms[0].reach(-.34, .42, .4, -1, -.6, 0); s.arms[1].reach(.38, .2, -.12, 1, -.2, -1); plant(sam, [-.75, .95, -.16, .35, .4, .22], [0, .3]);
    });
    const wing = BNW.tornWing(1), disc = BNW.shield(), [wx, wz] = [-15.2, 17.1], [dx, dz] = [-17.3, 13.7];
    wing.position.set(wx, y([wx, wz], .3), wz); wing.rotation.set(-1.42, .2, 1.1, 'YXZ'); disc.position.set(dx, y([dx, dz], .3), dz); disc.rotation.set(-.75, -1.9, .4, 'YXZ'); for (const o of [wing, disc]) whole(S, o);
    S.labelObj('Red Hulk', red, 3.5); S.labelObj('Sam Wilson', sam, 2.3);
    return { red, sam, wing, disc };
  }

  D.hains = { felled, dug, hit, rails, pit, furrow, soil, plant, stage(W, S) { wreck(W, S); air(W, S); S.hains = people(W, S); STK.hold(S); } };
})();
