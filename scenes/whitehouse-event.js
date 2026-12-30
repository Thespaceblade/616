// 616 | The White House, Captain America: Brave New World: where the last fight begins. President Ross is speaking in the
// Rose Garden when he turns into the Red Hulk. Sam Wilson meets him on the lawn; he still has both of his wings, charged
// with the blows they have taken, and the shield. The Red Hulk has come up out of the torn lawn, both fists
// over his head, and Sam takes the blow on the shield. The rest follows at Hains Point (scenes/hains.js).
//
// From the film (Weta FX to Art of VFX, March 2025; the production designer to The Credits, February 2025; the released
// clips): the Rose Garden, set for the speech with rows of folding chairs, blossom on the small trees and a blue curtain at
// the far end; the lawn torn open, the lectern thrown, the stage down; Sam's two wings lit violet, his shield, no helmet.
// In the film the fight then goes through the top of the house to its roof, which burns. That comes after this moment, so
// the house stands whole here. Judged by eye: how far apart the two stand, where each hole is, how the chairs fell. The
// guests and the Secret Service are not shown.
//
// The place is districts/dc-landmarks.js and scenes/dc.js (dcwhitehouse), unchanged. Where this file is loaded, scenes/dc.js
// takes its view from K.dc.events.whitehouse.view and calls K.dc.events.whitehouse(W, S) at the end of the scene's dress.
//
// LAYOUT: what lies about, in metres about the middle of the house (x east, z south). Change an entry, take it out or add one.
//   pits     [{ x, z, r, h, seed }]          r: radius with its rim, h: height of the rim
//   furrows  [{ line: [[x, z], ...], w, h, seed }]   w: half its width
//   air      [{ x, z, r, h, n, seed }]       earth and turf still in the air over a pit
//   dust     [{ x, z, y, r, n, size, alpha }]
//   chairs   { x, z, cols, rows, dx, dz, seed }   rows of folding chairs, x, z: the first; every one near a pit or a figure is thrown over
//   curtain  { x, z, ry, w, h }    stage { x, z, ry }    lectern { x, z, ry }
//   blossom  [[x, z, height]]                small trees in flower, in the beds
//   flags    [[x, z, height]]
// SLOTS: who stands where. { x, z, y, ry, scale, label, figure }
//   figure   (S, W) => THREE.Object3D, or a promise of one: metres, +y up, front +z, origin on the ground between the feet.
//            null: empty. y is added to the ground's height at x, z; ry 0 looks south. A figure brings its own pose.
//   redHulk  Thaddeus Ross as the Red Hulk, on the edge of the pit, about to bring both fists down on Sam. About 3 m tall.
//   sam      Sam Wilson as Captain America, low behind the shield, both wings out and charged. The violet light on the grass is his.
//   To use a better model, change the one line that names its function in SLOTS. A bad entry logs one console error and stays empty.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, { rng, std } = K, D = K.dc, { V } = D;
  const LAYOUT = {
    pits: [{ x: -49.9, z: 20.1, r: 2.7, h: .42, seed: 2 }, { x: -42.6, z: 19.2, r: 1.7, h: .26, seed: 9 }],
    furrows: [{ line: [[-48.7, 21.9], [-48.2, 23], [-47.55, 24.05]], w: .42, h: .11, seed: 4 }],
    air: [{ x: -49.9, z: 20.1, r: 2.4, h: 1.5, n: 360, seed: 22 }],
    dust: [{ x: -49.9, z: 20.1, y: .3, r: 2.8, n: 18, size: 1.4, alpha: .1 }, { x: -42.6, z: 19.2, y: .2, r: 1.8, n: 8, size: 1.1, alpha: .08 }],
    chairs: { x: -46, z: 17.8, cols: 12, rows: 18, dx: 1.02, dz: .6, seed: 7 },
    curtain: { x: -32.8, z: 29.2, ry: -1.35, w: 6, h: 3.2 }, stage: { x: -52.6, z: 16, ry: .12 }, lectern: { x: -51.7, z: 22, ry: .55 },
    blossom: [[-48.6, 11.6, 4.6], [-40.6, 11.9, 4.4], [-54.4, 11.4, 4.2], [-37.2, 32.6, 4.6], [-46.4, 33.6, 4.8]],
    flags: [[-57.2, 15.4, 2.7], [-58, 16.6, 2.7]],
  };
  // The two of them, from core/brave.js: these two lines are all there is to change for another model.
  const SLOTS = {
    redHulk: { x: -49.5, z: 20.5, y: .08, ry: 0, scale: 1, label: ['Red Hulk', 4], figure: redHulk },
    sam: { x: -47.4, z: 24.3, y: .05, ry: -2.05, scale: 1, label: ['Sam Wilson', 2.4], figure: sam },
  };
  // The opening shot, metres about the middle of the house, heights above the ground: from the south-west corner of the garden.
  const VIEW = {
    cam: { p: [-54.6, 1.5, 26.4], t: [-47.75, 1.7, 21.8], fov: 51 }, tall: { p: [-57.6, 1.6, 24.6], t: [-48.4, 2.7, 22.35], fov: 78 }, orbit: { az: [-.85, .85], dist: [.5, 1.7], polar: [1.05, 1.62] },
    near: { trees: 24, woods: 55, grass: 12000, far: 6000 },      // trees keep their twigs up to 24 m from the eye and their limbs up to 55; tufts of grass near it and beyond
  };

  // Both fists over his head; his weight on the front foot.
  function redHulk(S) {
    const f = BNW.redHulk(S, 0, 0, { pose: 'punch', roar: 1, scale: 1.12 }), r = f.rig;
    S.up(t => {
      const b = Math.sin(t * 2.2);
      r.trunk.rotation.set(.24 + .015 * b, .12, -.05); r.head.rotation.set(-.34, .02, .05);
      r.arms[0].reach(-.3, 1.05, -.42, -1, .2, .3); r.arms[1].reach(.16, 1.1, -.4, 1, .2, .3); D.hains.plant(f, [-.4, .5, -.2, -.55, .5, .16], [0, 0]);
    });
    return f;
  }
  // One knee on the grass, the shield up against the blow, both wings out.
  function sam(S) {
    const f = BNW.sam(S, 0, 0, { pose: 'fight', wings: [true, true], shield: true, charge: 1 }), r = f.rig;
    S.up(t => {
      const b = Math.sin(t * 2.2);
      r.trunk.rotation.set(.3 + .015 * b, -.2, 0); r.head.rotation.set(-.42, -.12, 0); r.wings[0].rotation.set(-.25, .35, -.55); r.wings[1].rotation.set(-.25, -.2, .55);
      r.arms[1].reach(-.1, .74, .5, 1, -.5, .2); r.arms[0].reach(-.36, .2, .3, -1, -.3, -.6); D.hains.plant(f, [.12, 1.6, -.14, -1.32, 1.38, .18], [1.05, 0]);
    });
    const glow = K.lamp('tech', '#7a5cff', 2.2, 6, 1.6); glow.position.set(0, .9, -.9); f.add(glow); return f;
  }

  const num = (o, ks) => { for (const k of ks) if (!Number.isFinite(o[k])) throw new Error(`${k} is not a number`); };
  // Each entry on its own: a bad one is reported and left out, the rest still stands.
  const each = (kind, L, f) => (L || []).forEach((o, i) => { try { f(o, i); } catch (e) { console.error(`White House, ${kind} ${i}: ${e.message}. Left out.`); } });
  const one = (kind, o, f) => { if (o) each(kind, [o], f); };
  const mx = (p, e, s) => new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(e[0], e[1], e[2], 'YXZ')), V(...s));
  const many = (S, geo, mat, L, name) => { const im = new T.InstancedMesh(geo, mat, L.length); L.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, K.C(c || '#ffffff')); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.name = name; S.add(im); return im; };

  // ------------------------------------------------------------------ the garden as it was set for the speech
  const parts = () => D.once('whParts', () => { const f = (r, m) => K.shared(std('#ffffff', r, m)); return { felt: f(.95), wood: f(.6), steel: f(.38, .6) }; });      // shared, so that their pieces draw together
  // A folding chair, seat to +z: [middle, size, tilt about x]
  const chairGeo = () => D.once('whChair', () => {
    const P = [], N = [], part = (x, y, z, w, h, d, rx = 0) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.applyMatrix4(mx([x, y, z], [rx, 0, 0], [1, 1, 1])); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); };
    for (const s of [-1, 1]) { part(s * .215, .43, .02, .022, .98, .03, -.36); part(s * .19, .22, .02, .022, .56, .03, .72); }
    for (let i = 0; i < 4; i++) part(0, .452 + i * .004, .17 - i * .098, .4, .018, .085); for (const y of [.66, .79]) part(0, y, -.09 - (y - .5) * .38, .41, .085, .016, -.36); part(0, .12, .16, .4, .02, .02); part(0, .08, -.13, .37, .02, .02);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return K.shared(g);
  });
  function chairs(W, S, o, hot, clear) {
    num(o, ['x', 'z', 'cols', 'rows', 'dx', 'dz']); const R = rng(o.seed || 1), L = [], tone = ['#4d5762', '#454f5a', '#56606b'];
    for (let c = 0; c < o.cols; c++) for (let r = 0; r < o.rows; r++) {
      let x = o.x + c * o.dx + (R() - .5) * .08, z = o.z + r * o.dz + (R() - .5) * .06; const q = R(), a = R() * TAU, b = R(), u = R(), w = R(); if (W.kind(x, z) !== 1 || Math.abs(r - (o.rows - 1) / 2) < 1) continue;   // the aisle
      let near = 1e9, h = null; for (const p of hot) { const d = Math.hypot(p.x - x, p.z - z) - p.r; if (d < near) { near = d; h = p; } }
      if (near > 3.4 + q * 2.4) { L.push([mx([x, W.ground(x, z), z], [0, -PI / 2 + (R() - .5) * (near < 5.5 ? .7 : .08), 0], [1, 1, 1]), tone[(c + r) % 3]]); continue; }
      const d = Math.hypot(x - h.x, z - h.z) || 1, out = Math.max(0, 1.5 - near) * (.6 + b) + b * 1.2; x += (x - h.x) / d * out; z += (z - h.z) / d * out; if (clear(x, z)) continue;
      const y = W.ground(x, z), pile = near < 2 ? w * w * .5 : 0;      // thrown over: on its back, its face or its side
      L.push([q < .4 ? mx([x, y + .13 + pile, z], [-PI / 2 + .18, a, (u - .5) * .3], [1, 1, 1]) : q < .7 ? mx([x, y + .3 + pile, z], [PI / 2 - .35 + u * .2, a, (u - .5) * .3], [1, 1, 1]) : mx([x, y + .23 + pile, z], [(u - .5) * .7, a, PI / 2 * (u < .5 ? 1 : -1)], [1, 1, 1]), tone[(c + r) % 3]]); }
    many(S, chairGeo(), std('#ffffff', .55, .1), L, 'Chairs');
  }
  // The curtain behind the cameras, on its frame, one end of it down.
  function curtain(W, S, k, o) {
    num(o, ['x', 'z', 'w', 'h']); const y = W.ground(o.x, o.z), g = new T.PlaneGeometry(o.w, o.h, 150, 14), p = g.attributes.position; g.translate(0, o.h / 2, 0);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) / o.h, u = x / o.w + .5, sag = Math.max(0, u - .68) / .32; p.setXYZ(i, x + sag * sag * .3 * v, p.getY(i) * (1 - .62 * sag * sag * v), .07 * Math.sin(x * 21 + Math.sin(x * 5)) * (1 - .35 * v) + sag * sag * v * .9); } g.computeVertexNormals();
    const m = new T.Mesh(g, std('#16295a', .95, 0, { side: T.DoubleSide })); m.position.set(o.x, y + .03, o.z); m.rotation.y = o.ry || 0; m.castShadow = m.receiveShadow = true; m.name = 'Curtain'; S.add(m);
    const { steel } = parts(); k.at(o.x, y, o.z, o.ry || 0, () => { for (let i = 0; i < 4; i++) { const x = (i / 3 - .5) * o.w; k.rod(steel, '#8d949a', [x, 0, -.12], i > 2 ? [x + .7, o.h * .5, .5] : [x, o.h + .04, -.12], .028); if (i < 3) k.rod(steel, '#8d949a', [x, o.h * .6, -.12], [x, .03, -1.3], .02); } k.rod(steel, '#8d949a', [-o.w / 2, o.h, -.12], [o.w * .19, o.h, -.12], .026); });
  }
  // The low stage he spoke from, broken down the middle, and the lectern, thrown on its side.
  function stage(W, k, o) {
    num(o, ['x', 'z']); const R = rng(31), { felt, wood, steel } = parts(), y = W.ground(o.x, o.z);
    for (const [s, e] of [[-1, .16], [1, -.22]]) { const m = q => mx([o.x, y, o.z], [0, o.ry || 0, 0], [1, 1, 1]).multiply(mx([s * 1.25, .24, 0], [0, 0, e], [1, 1, 1])).multiply(q); k.put(k.geo.cube, felt, '#26345c', m(mx([0, 0, 0], [0, 0, 0], [2.4, .05, 2.2]))); k.put(k.geo.cube, wood, '#a98a63', m(mx([0, -.05, 0], [0, 0, 0], [2.4, .05, 2.2]))); k.put(k.geo.cube, felt, '#141a2b', m(mx([0, -.18, 1.1], [0, 0, 0], [2.4, .26, .02]))); for (const x of [-1, 0, 1]) k.put(k.geo.cube, steel, '#8d949a', m(mx([x, -.14, 0], [0, 0, 0], [.05, .16, 2.1]))); }
    for (let i = 0; i < 26; i++) { const x = o.x + (R() - .5) * 3.4, z = o.z + (R() - .3) * 3, l = .15 + R() * .7; k.put(k.geo.cube, wood, ['#c9a877', '#a98a63', '#8a6c4a'][i % 3], mx([x, W.ground(x, z) + .05 + R() * .1, z], [(R() - .5) * .5, R() * PI, (R() - .5) * .5], [l, .025, .05 + R() * .1])); }
  }
  function lectern(W, k, o) {
    num(o, ['x', 'z']); const { wood, steel } = parts(), y = W.ground(o.x, o.z), at = q => mx([o.x, y + .33, o.z], [0, o.ry || 0, 0], [1, 1, 1]).multiply(mx([0, 0, 0], [-PI / 2 + .1, .1, 0], [1, 1, 1])).multiply(q), box = (c, x, yy, z, w, h, d, rx = 0) => k.put(k.geo.cube, wood, c, at(mx([x, yy, z], [rx, 0, 0], [w, h, d])));
    box('#15233f', 0, 0, 0, .58, 1.02, .46); box('#4a3020', 0, -.53, 0, .72, .08, .6); box('#4a3020', 0, .54, .02, .74, .06, .6, .24); box('#c8a553', 0, .43, .235, .6, .025, .01); box('#c8a553', 0, -.43, .235, .6, .025, .01); k.put(k.geo.drum, wood, '#c8a553', at(mx([0, .08, .236], [PI / 2, 0, 0], [.17, .012, .17]))); k.put(k.geo.drum, wood, '#1c2f5c', at(mx([0, .08, .24], [PI / 2, 0, 0], [.145, .012, .145])));
    for (const s of [-1, 1]) { k.put(k.geo.cube, steel, '#16181a', at(mx([s * .09, .7, -.14], [-.2, 0, s * -.12], [.012, .3, .012]))); k.put(k.geo.cube, steel, '#16181a', at(mx([s * .11, .86, -.17], [-.2, 0, 0], [.03, .07, .03]))); }
  }
  function blossom(W, S, L) {
    each('blossom', L, ([x, z, h], i) => {
      if (![x, z, h].every(Number.isFinite)) throw new Error('needs x, z and a height'); const far = Math.hypot(x - W.eye[0], z - W.eye[1]), G = K.nature.grow('cherry', i % 2, W.lite || far > 18 ? 1 : 0), s = h / G.h, o = new T.Matrix4();
      for (const [geo, mat, c] of [[G.leaf, K.nature.bloomMat(), ['#f3c3d2', '#efb4c7', '#f6d2dd'][i % 3]], [G.wood, K.nature.barkMat(), '#6a5850']]) { const im = many(S, geo, mat, [[o, c]], 'Blossom'); im.position.set(x, W.ground(x, z) - .05, z); im.rotation.y = i * 2.4; im.scale.setScalar(s); im.frustumCulled = true; }   // each on its own, so that those behind the camera are left out
    });
  }

  // ------------------------------------------------------------------ earth
  const SOIL = ['#4f3b2a', '#5c4633', '#403022', '#685038'], TURF = ['#566b2c', '#4a5e26', '#617634'];
  // A piece of the turf with the grass still on: earth under, green over.
  const divot = (k, dirt, sod, i, P, e, q) => { k.put(k.geo.rock, dirt, SOIL[i % 4], mx(P, e, [q * 1.25, q * .42, q])); k.put(k.geo.rock, sod, TURF[i % 3], mx(P, e, [1, 1, 1]).multiply(mx([0, q * .2, 0], [0, 0, 0], [q * 1.27, q * .26, q * 1.02]))); };
  function clods(W, k, dirt, sod, p) {      // thrown out round a pit
    const R = rng((p.seed || 1) + 70); for (let i = 0, n = Math.round(p.r * 110); i < n; i++) { const a = R() * TAU, d = p.r * (.8 + R() ** 1.8 * 1.5), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, s = .015 + R() ** 5 * .1, y = W.ground(x, z), e = [(R() - .5) * 1.1, R() * TAU, (R() - .5) * 1.1], q = .04 + R() ** 2 * .08;
      if (i % 7) k.put(s < .032 ? k.geo.cube : k.geo.rock, dirt, SOIL[i % 4], mx([x, y + s * .3, z], [e[0] * 5, e[1], 0], [s * 1.2, s * .8, s])); else divot(k, dirt, sod, i, [x, y + q * .3, z], e, q); }
  }
  function burst(W, k, dirt, sod, o) {
    num(o, ['x', 'z', 'r', 'h', 'n']); const R = rng(o.seed || 1), y = W.ground(o.x, o.z);
    for (let i = 0; i < o.n; i++) { const a = R() * TAU, u = R(), d = o.r * (.5 + u * .95), s = .006 + R() ** 5 * .055, P = [o.x + Math.cos(a) * d, y + .4 + o.h * 4 * u * (1 - u) * (.3 + R() * .7), o.z + Math.sin(a) * d], e = [R() * 6, R() * 6, R() * 6]; if (i % 11) k.put(s < .026 ? k.geo.cube : k.geo.rock, dirt, SOIL[i % 4], mx(P, e, [s * 1.3, s * .75, s])); else divot(k, dirt, sod, i, P, e, .025 + R() ** 2 * .05); }
  }

  async function figure(W, S, key, s) {
    if (!s || s.figure == null) return null; const was = new Set(S.scene.children);
    try {
      num(s, ['x', 'z']); if (typeof s.figure !== 'function') throw new Error('figure is not a function'); const o = await s.figure(S, W); if (!o?.isObject3D) throw new Error('figure gave no Object3D');
      const g = new T.Group(); g.name = 'Slot ' + key; g.position.set(s.x, W.ground(s.x, s.z) + (s.y || 0), s.z); g.rotation.y = s.ry || 0; g.scale.setScalar(s.scale ?? 1); g.add(o); S.add(g); if (s.label) S.labelObj(s.label[0], g, s.label[1]); return g;
    } catch (e) { console.error(`White House slot ${key}: ${e.message}. It stays empty.`); for (const o of [...S.scene.children]) if (!was.has(o)) S.release(o); return null; }
  }

  async function event(W, S) {
    const L = event.layout, H = D.hains, slots = Object.values(event.slots).filter(s => s && s.figure), pits = L.pits || [];
    const inPit = (x, z, m = 1) => pits.some(p => Math.hypot(p.x - x, p.z - z) < p.r * m), onLine = (x, z, w = 0) => (L.furrows || []).some(f => f.line?.some((p, i) => { const q = f.line[i + 1]; if (!q) return false; const a = q[0] - p[0], b = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * a + (z - p[1]) * b) / (a * a + b * b))); return Math.hypot(x - p[0] - a * t, z - p[1] - b * t) < f.w + w; }));
    // the grass that stood where the earth is open now
    const M = new T.Matrix4(), none = new T.Matrix4().makeScale(0, 0, 0); S.scene.traverse(m => { if (!m.isInstancedMesh || !/^(Grass|Flowers)$/.test(m.name)) return; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const e = M.elements; if (inPit(e[12], e[14], .95) || onLine(e[12], e[14])) m.setMatrixAt(i, none.setPosition(e[12], e[13], e[14])); } m.instanceMatrix.needsUpdate = true; });
    each('pit', pits, p => { num(p, ['x', 'z', 'r', 'h']); H.pit(S, W, p.x, p.z, p.r, p.h, p.seed || 1); });
    each('furrow', L.furrows, f => { if (!(f.line?.length > 1)) throw new Error('line needs two points or more'); num(f, ['w', 'h']); H.furrow(S, W, f.line, f.w, f.h, f.seed || 1); });
    const grain = (m, b) => D.world(std('#ffffff', .97, 0, { map: H.soil(), bumpMap: H.soil(), bumpScale: b }), m), k = D.kit(), dirt = grain(.8, .03), sod = grain(.3, .05);
    each('pit', pits.filter(p => p.r > 0), p => clods(W, k, dirt, sod, p)); each('air', L.air, o => burst(W, k, dirt, sod, o));
    one('chairs', L.chairs, o => chairs(W, S, o, [...pits, ...slots.map(s => ({ x: s.x, z: s.z, r: .8 }))], (x, z) => inPit(x, z, .8) || onLine(x, z, .3) || slots.some(s => Math.hypot(s.x - x, s.z - z) < 1.7)));
    one('curtain', L.curtain, o => curtain(W, S, k, o)); one('stage', L.stage, o => stage(W, k, o)); one('lectern', L.lectern, o => lectern(W, k, o)); k.finish(S, { name: 'Garden wreckage' });
    blossom(W, S, L.blossom); if (L.flags?.length) W.flags(L.flags.map(([x, z, h]) => [x, z, h, 1.25]));
    const air = STK.kit(S, { seed: 25 }); each('dust', L.dust, o => { num(o, ['x', 'z', 'r', 'n']); const R = rng((o.seed || 1) + 5), P = []; for (let i = 0; i < o.n; i++) { const a = R() * TAU, d = Math.sqrt(R()) * o.r, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; P.push([x, W.ground(x, z) + (o.y ?? .5) + R() * 1.2, z, (o.size || 1.5) * (.8 + R() * .6), .7 + R() * .1, o.alpha ?? .12]); } air.smoke(P); }); air.finish('Dust');
    const placed = {}; for (const [key, s] of Object.entries(event.slots)) placed[key] = await figure(W, S, key, s); if (Object.values(placed).some(Boolean)) STK.hold(S);
    S.whitehouse = { layout: L, slots: placed };
  }
  event.layout = LAYOUT; event.slots = SLOTS; event.view = VIEW;
  (D.events = D.events || {}).whitehouse = event;
})();
