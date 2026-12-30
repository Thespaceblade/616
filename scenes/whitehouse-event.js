// 616 | The White House: a damage layer for the south lawn and the south front, with empty places for figures.
//
// NOT FINISHED. Loaded by dev/whitehouse.html only: it is not in NEED (core/engine.js), so visitors see the house whole.
// The house and the lawn are districts/dc-landmarks.js and scenes/dc.js (dcwhitehouse) and are not changed. With this file
// loaded, scenes/dc.js calls K.dc.events.whitehouse(W, S) at the end of that scene's dress. Where the damage lies is this
// site's own arrangement: it does not follow any film's shots.
//
// LAYOUT: what is broken, in metres about the middle of the house (x east, z south). Change an entry, take it out or add one.
//   breach     { x, y, w, h, seed }            an opening in the south wall: its middle (y from the foot of the wall) and its size. null: none
//   pits       [{ x, z, r, h, seed }]          r: radius with its rim, h: height of the rim
//   furrows    [{ line: [[x, z], ...], w, h, seed }]   w: half its width
//   rubble     [{ x, z, r, n, seed, to }]      n blocks of the wall's stone, thinning out over r; to: [x, z] they were thrown towards
//   air        [{ x, z, r, h, n, seed }]       earth still in the air over a pit
//   dust       [{ x, z, y, r, n, size, alpha }]
// SLOTS: places for figures. { x, z, y, ry, scale, figure }
//   figure     (S, W) => THREE.Object3D, or a promise of one: metres, +y up, front +z, origin on the ground between the feet.
//              null: empty. A figure brings its own pose. y is added to the ground's height at x, z; ry 0 looks south.
//   A bad entry logs one console error and stays empty. No other part of this file has to change when a slot is filled.
//     lawn     on the grass in front of the large pit, turned to the house. Up to about 2.5 m tall. Drives no effect.
//     breach   on the clear ground at the foot of the opening, turned to the lawn. Up to about 4 m tall. Drives no effect.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, { rng, std } = K, D = K.dc, { V } = D;
  const LAYOUT = {
    breach: { x: 14.5, y: 5, w: 7.4, h: 8.6, seed: 5 },
    pits: [{ x: 2.6, z: 45.5, r: 4.2, h: .46, seed: 2 }, { x: -11.5, z: 41.5, r: 2.5, h: .32, seed: 9 }],
    furrows: [{ line: [[8.4, 36.6], [7.2, 39.4], [5.4, 42.2]], w: .95, h: .34, seed: 4 }, { line: [[-3.6, 45.6], [-7, 44.6], [-9.6, 42.8]], w: .6, h: .26, seed: 6 }],
    rubble: [{ x: 14.5, z: 17, r: 5.5, n: 150, seed: 11, to: [13, 24] }, { x: 12, z: 27, r: 7, n: 46, seed: 12, to: [9, 36] }, { x: 7, z: 40, r: 6, n: 20, seed: 13 }],
    air: [{ x: 2.6, z: 45.5, r: 3.2, h: 3, n: 420, seed: 21 }],
    dust: [{ x: 14.5, z: 16.5, y: 1, r: 3.4, n: 20, size: 2.2, alpha: .13 }, { x: 2.6, z: 45.5, y: .5, r: 3.4, n: 16, size: 1.5, alpha: .11 }],
  };
  const SLOTS = {
    lawn: { x: 1.2, z: 51.6, y: 0, ry: PI - .25, scale: 1, figure: null },
    breach: { x: 13.6, z: 20.4, y: 0, ry: -.3, scale: 1, figure: null },
  };
  const WALL = 14, BW = 1.1, BH = .55;                       // the south wall's face; one block of its stone
  const num = (o, ks) => { for (const k of ks) if (!Number.isFinite(o[k])) throw new Error(`${k} is not a number`); };
  // Each entry on its own: a bad one is reported and left out, the rest still stands.
  const each = (kind, L, f) => (L || []).forEach((o, i) => { try { f(o); } catch (e) { console.error(`White House damage, ${kind} ${i}: ${e.message}. Left out.`); } });
  const mx = (p, e, s) => new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(e[0], e[1], e[2], 'YXZ')), V(...s));

  // ------------------------------------------------------------------ the opening in the wall
  // Which blocks are gone: a grid of whole blocks, every other course set over by half, so the edge steps as masonry breaks.
  function gone(b) {
    const cols = Math.ceil(b.w / BW) + 5, rows = Math.ceil(b.h / BH) + 4, x0 = b.x - cols * BW / 2, y0 = Math.max(-.2, b.y - rows * BH / 2), R = rng(b.seed || 1), hit = new Uint8Array(cols * rows);
    const at = (c, r) => [x0 + (c + .5 + (r % 2) * .5) * BW, y0 + (r + .5) * BH], lobes = Array.from({ length: 4 }, () => [R() * TAU, .08 + R() * .12]);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) { const [x, y] = at(c, r), dx = (x - b.x) / (b.w / 2), dy = (y - b.y) / (b.h / 2), a = Math.atan2(dy, dx), e = lobes.reduce((s, [q, k], i) => s + k * Math.sin(a * (i + 2) + q), 1); hit[r * cols + c] = Math.hypot(dx, dy) < e + (R() - .5) * .16 ? 1 : 0; }
    return { cols, rows, x0, y0, at, hit, is: (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !!hit[r * cols + c] };
  }
  function breach(W, S, b, house) {
    num(b, ['x', 'y', 'w', 'h']); const G = gone(b), [hx, hz] = house, y = house[2], face = hz + WALL, tex = new T.DataTexture(new Uint8Array(G.hit.length * 4).map((_, i) => G.hit[i >> 2] * 255), G.cols, G.rows, T.RGBAFormat); tex.magFilter = tex.minFilter = T.NearestFilter; tex.needsUpdate = true;
    const f = n => n.toFixed(4), cut = sh => { sh.uniforms.whGone = { value: tex };
      sh.vertexShader = 'varying vec3 whP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
        #endif
        whP = (modelMatrix * q).xyz; }`);
      sh.fragmentShader = 'varying vec3 whP; uniform sampler2D whGone;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (whP.z > ${f(face - 6.9)} && whP.z < ${f(face + 1.1)}) { float r = floor((whP.y - ${f(y + G.y0)}) / ${f(BH)}), c = floor((whP.x - ${f(hx + G.x0)}) / ${f(BW)} - .5 * mod(r, 2.));
          if (r >= 0. && c >= 0. && r < ${f(G.rows)} && c < ${f(G.cols)} && texture2D(whGone, (vec2(c, r) + .5) / vec2(${f(G.cols)}, ${f(G.rows)})).r > .5) discard; }`); };
    // the house's own materials are shared and stay as they are: its parts get copies with the opening in them
    const made = new Map(), depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); depth.onBeforeCompile = cut; depth.customProgramCacheKey = () => 'wh-gone-depth' + tex.uuid;
    S.scene.traverse(m => { if (!m.isMesh || m.name !== 'White House') return; const was = m.material; if (!made.has(was)) { const n = was.clone(), old = was.onBeforeCompile, key = was.customProgramCacheKey(); n.userData = { ...was.userData, shared: false }; n.onBeforeCompile = function (sh, r) { old.call(this, sh, r); cut(sh); }; n.customProgramCacheKey = () => key + '|wh-gone' + tex.uuid; made.set(was, n); } m.material = made.get(was); });
    const mine = new Set(made.values()); let set = false; S.up(() => { if (set) return; set = true; S.scene.traverse(m => { if (m.isMesh && mine.has(m.material)) m.customDepthMaterial = depth; }); });   // after K.dc.split has cut the house into pieces

    // behind it: the wall's thickness at the broken edge, then two plain rooms, one over the other
    const R = rng((b.seed || 1) + 40), k = D.kit(), stone = std('#ffffff', .9), brick = std('#ffffff', .95), plaster = std('#ffffff', .92, 0, { side: T.DoubleSide }), wood = std('#ffffff', .85);
    const X0 = hx + b.x - b.w / 2 - 1.6, X1 = hx + b.x + b.w / 2 + 1.6, w = X1 - X0, mid = (X0 + X1) / 2, back = face - 7, top = y + 10.9, floor = y + 4.55, low = Math.max(...[X0, mid, X1].flatMap(x => [back, face - 3, face].map(z => W.ground(x, z)))) + .04;
    for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols - 1; c++) { if (G.is(c, r)) continue; const o = r % 2 ? [[0, 1], [1, 1], [0, -1], [1, -1]] : [[-1, 1], [0, 1], [-1, -1], [0, -1]]; if (![[-1, 0], [1, 0], ...o].some(([i, j]) => G.is(c + i, r + j))) continue;
      const [x, yy] = G.at(c, r), deep = .55 + R() * .35, out = yy + BH / 2 < 4.7 ? .145 : -.005; k.box(brick, ['#8f6f5c', '#806150', '#9c8370', '#b3a894'][R() * 4 | 0], hx + x, y + yy - BH / 2, face + out - deep / 2, BW, BH, deep);
      if (R() < .3) k.put(k.geo.cube, stone, ['#dcd7cc', '#c9c3b6'][R() * 2 | 0], mx([hx + x + (R() - .5) * .2, y + yy, face + .02], [(R() - .5) * .3, (R() - .5) * .35, (R() - .5) * .25], [BW * (.5 + R() * .4), BH * .9, .4])); }
    k.box(plaster, '#8d8468', mid, y - .3, back, w, top - y + .3, .2); for (const x of [X0, X1]) k.box(plaster, '#857c63', x, y - .3, (back + face) / 2 - .5, .2, top - y + .3, face - back - 1);
    k.box(plaster, '#a59e8c', mid, top, (back + face) / 2 - .4, w, .2, face - back - .9); k.box(wood, '#5f4630', mid, low - .25, (back + face) / 2 - .3, w, .25, face - back - .6);
    // the upper floor, broken back from the wall; its joists and boards end where they snapped
    k.box(wood, '#6d5138', mid, floor, back + 2.2, w, .16, 4.4); for (let i = 0, n = Math.round(w / .5); i < n; i++) { const x = X0 + (i + .5) * w / n, l = 4.2 + R() * 1.7; k.box(wood, ['#8a6a48', '#7a5c3e', '#9b7a55'][i % 3], x, floor - .3, back + l / 2, .11, .3, l); if (R() < .8) k.box(wood, ['#7b5a3d', '#8b6847'][i % 2], x + .1, floor + .16, back + 2 + R() * 1.4, .4, .03, 4.2); }
    for (const [h0, h1] of [[low, floor - .35], [floor + .2, top]]) { k.box(plaster, '#b5ad9a', mid, h1 - .3, back + .16, w, .28, .14); k.box(plaster, '#b5ad9a', mid, h0, back + .16, w, .3, .1); k.box(wood, '#b5ad9a', mid - w * .22, h0, back + .16, 1.7, 2.9, .1); k.box(wood, '#33251b', mid - w * .22, h0, back + .2, 1.35, 2.7, .1); k.box(plaster, '#5f5a49', mid + w * .2, h0 + 1.2, back + .13, 1.9, 1.7, .08); }
    for (let i = 0; i < 70; i++) { const s = .12 + R() ** 2 * .5, x = X0 + .8 + R() * (w - 1.6), z = face - .6 - R() ** 1.5 * 4.5; k.put(k.geo.cube, i % 3 ? stone : brick, ['#c2bbac', '#aaa294', '#85644f'][i % 3], mx([x, low + s * .3 + (1 - (face - z) / 6) * R() * .7, z], [R() * 3, R() * 6, R() * 3], [s * 1.6, s, s])); }
    for (let i = 0; i < 9; i++) { const x = X0 + 1.4 + R() * (w - 2.8), z = face - 1 - R() * 1.6, l = 1.4 + R() * 1.8; k.put(k.geo.cube, wood, i % 2 ? '#8a6a48' : '#7a5c3e', mx([x, low + .7 + R() * .8, z], [.5 + R() * .5, R() * PI, (R() - .5) * .8], [.12, .26, l])); }
    k.finish(S, { name: 'Broken wall' });
  }

  // ------------------------------------------------------------------ stone, earth and dust outside
  function rubble(W, k, o, stone, brick, clear) {
    num(o, ['x', 'z', 'r', 'n']); const R = rng(o.seed || 1), geo = D.hains.shards(), to = o.to || [o.x, o.z];
    for (let i = 0; i < o.n; i++) { const u = R() ** 1.4, a = R() * TAU, d = R() ** .8 * o.r * (.45 + u * .55), x = o.x + (to[0] - o.x) * u + Math.cos(a) * d, z = Math.max(WALL + .5, o.z + (to[1] - o.z) * u + Math.sin(a) * d * .75), s = .08 + R() ** 2.8 * .44; if (clear(x, z, s)) continue;
      const near = Math.max(0, 1 - Math.hypot(x - o.x, z - o.z) / o.r), y = W.ground(x, z) + s * .26 + near * near * R() * .9 * (o.n > 90), white = R() < .78, c = white ? ['#f6f1e6', '#e6dfd1', '#d8d0c0', '#fffaf0'][i % 4] : ['#b88a70', '#a2775f'][i % 2], e = [(R() - .5) * 1.1, R() * TAU, (R() - .5) * 1.1];
      if (i % 4 === 3) k.put(geo[i % 3], white ? stone : brick, c, mx([x, y, z], e, [s * 1.7, s * 3.4, s * 1.7])); else k.put(k.geo.cube, white ? stone : brick, c, mx([x, y, z], e, [s * 1.75, s * .9, s])); }
    for (let i = 0; i < o.n * 3; i++) { const u = R(), a = R() * TAU, d = R() * o.r * 1.1, x = o.x + (to[0] - o.x) * u + Math.cos(a) * d, z = Math.max(WALL + .4, o.z + (to[1] - o.z) * u + Math.sin(a) * d), s = .015 + R() ** 3 * .09; k.put(k.geo.rock, stone, ['#e6dfd1', '#cfc7b8', '#b3937f'][i % 3], mx([x, W.ground(x, z) + s * .4, z], [R() * 6, R() * 6, 0], [s, s, s])); }
  }
  const SOIL = ['#6b513b', '#7a5e45', '#594330', '#866a4c'];
  function clods(W, k, dirt, sod, x0, z0, r, n, seed) {      // thrown out round a pit: earth, and pieces of the turf with the grass still on
    const R = rng(seed + 70); for (let i = 0; i < n; i++) { const a = R() * TAU, d = r * (.8 + R() ** 1.8 * 1.5), x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, s = .02 + R() ** 4 * .17, y = W.ground(x, z);
      if (i % 6) k.put(k.geo.rock, dirt, SOIL[i % 4], mx([x, y + s * .3, z], [R() * 6, R() * 6, 0], [s * 1.2, s * .8, s])); else { const q = .09 + R() ** 2 * .24, e = [(R() - .5) * 1.1, R() * TAU, (R() - .5) * 1.1], P = [x, y + q * .3, z]; k.put(k.geo.rock, dirt, SOIL[i % 4], mx(P, e, [q * 1.25, q * .42, q])); k.put(k.geo.rock, sod, ['#7d9446', '#6d833c', '#8ba04f'][i % 3], mx(P, e, [1, 1, 1]).multiply(mx([0, q * .17, 0], [0, 0, 0], [q * 1.28, q * .34, q * 1.03]))); } }
  }

  async function figure(W, S, key, s) {
    if (!s || s.figure == null) return null;
    try {
      num(s, ['x', 'z']); if (typeof s.figure !== 'function') throw new Error('figure is not a function'); const o = await s.figure(S, W); if (!o?.isObject3D) throw new Error('figure gave no Object3D');
      const g = new T.Group(); g.name = 'Slot ' + key; g.position.set(s.x, W.ground(s.x, s.z) + (s.y || 0), s.z); g.rotation.y = s.ry || 0; g.scale.setScalar(s.scale ?? 1); g.add(o); S.add(g); return g;
    } catch (e) { console.error(`White House slot ${key}: ${e.message}. It stays empty.`); return null; }
  }

  async function event(W, S) {
    const L = event.layout, [hx, hz] = W.ll(38.89768, -77.03655), house = [hx, hz, W.ground(hx, hz + 24) - .1], H = D.hains, slots = Object.values(event.slots).filter(Boolean);
    const inPit = (x, z, m = 1) => (L.pits || []).some(p => Math.hypot(p.x - x, p.z - z) < p.r * m), onLine = (x, z) => (L.furrows || []).some(f => f.line?.some((p, i) => { const q = f.line[i + 1]; if (!q) return false; const a = q[0] - p[0], b = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * a + (z - p[1]) * b) / (a * a + b * b))); return Math.hypot(x - p[0] - a * t, z - p[1] - b * t) < f.w; }));
    const under = (x, z) => (L.rubble || []).some(o => o.n > 90 && Math.hypot(o.x - x, o.z - z) < o.r * (.72 + .16 * Math.sin(x * 5.1) * Math.sin(z * 4.3)));
    // the grass and the flowers that stood where the earth is open now, or under the fallen wall
    const M = new T.Matrix4(), none = new T.Matrix4().makeScale(0, 0, 0); S.scene.traverse(m => { if (!m.isInstancedMesh || !/^(Grass|Flowers)$/.test(m.name)) return; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const e = M.elements; if (inPit(e[12], e[14], .95) || onLine(e[12], e[14]) || under(e[12], e[14])) m.setMatrixAt(i, none.setPosition(e[12], e[13], e[14])); } m.instanceMatrix.needsUpdate = true; });
    if (L.breach) each('breach', [L.breach], b => breach(W, S, b, house));
    each('pit', L.pits, p => { num(p, ['x', 'z', 'r', 'h']); H.pit(S, W, p.x, p.z, p.r, p.h, p.seed || 1); });
    each('furrow', L.furrows, f => { if (!(f.line?.length > 1)) throw new Error('line needs two points or more'); num(f, ['w', 'h']); H.furrow(S, W, f.line, f.w, f.h, f.seed || 1); });
    const grain = (m, t, b) => D.world(std('#ffffff', .97, 0, { map: t, bumpMap: t, bumpScale: b }), m), k = D.kit(), stone = grain(2.2, K.surfaces.walk(), .015), brick = grain(1.1, H.soil(), .02), dirt = grain(.8, H.soil(), .03), sod = grain(.3, H.soil(), .05), clear = (x, z, s) => slots.some(o => Math.hypot(o.x - x, o.z - z) < 1.25 + s);
    each('rubble', L.rubble, o => rubble(W, k, o, stone, brick, clear)); each('pit', (L.pits || []).filter(p => p.r > 0), p => clods(W, k, dirt, sod, p.x, p.z, p.r, Math.round(p.r * 120), p.seed || 1));
    each('air', L.air, o => { num(o, ['x', 'z', 'r', 'h', 'n']); const R = rng(o.seed || 1), y = W.ground(o.x, o.z); for (let i = 0; i < o.n; i++) { const a = R() * TAU, u = R(), d = o.r * (.25 + u * 1.15), s = .01 + R() ** 5 * .1; k.put(k.geo.rock, dirt, SOIL[i % 4], mx([o.x + Math.cos(a) * d, y + .4 + o.h * 4 * u * (1 - u) * (.3 + R() * .7), o.z + Math.sin(a) * d], [R() * 6, R() * 6, R() * 6], [s * 1.3, s * .75, s])); } });
    k.finish(S, { name: 'Wreckage' });
    const air = STK.kit(S, { seed: 25 }); each('dust', L.dust, o => { num(o, ['x', 'z', 'r', 'n']); const R = rng((o.seed || 1) + 5), P = []; for (let i = 0; i < o.n; i++) { const a = R() * TAU, d = Math.sqrt(R()) * o.r, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; P.push([x, W.ground(x, z) + (o.y ?? .5) + R() * 1.6, z, (o.size || 1.5) * (.8 + R() * .6), .7 + R() * .1, o.alpha ?? .12]); } air.smoke(P); }); air.finish('Dust');
    const placed = {}; for (const [key, s] of Object.entries(event.slots)) placed[key] = await figure(W, S, key, s); if (Object.values(placed).some(Boolean)) STK.hold(S);
    S.whitehouse = { layout: L, slots: placed };
  }
  event.layout = LAYOUT; event.slots = SLOTS;
  (D.events = D.events || {}).whitehouse = event;
})();
