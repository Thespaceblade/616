// 616 | Xandar (Guardians of the Galaxy, 2014): the Nova Corps' capital, a star of land in a shallow sea. This file is the PLACE; the battle over it is
// scenes/xandar-event.js, all of it empty places so far. No pin and no entry in pages/data.js yet. It opens on dev/xandar.html.
//
// Files: xandar-plan.js (land, water, streets, the ground), xandar-forms.js (buildings, trees, the headquarters), xandar-event.js, and this one: what
// stands where, the hill, bridges, the quay of the ground view, light, cameras. Sky, cloud, rock and the way down from space: core/cosmos.js, cosmos-land.js.
//
// SOURCES are in docs/guardians-2014.md. From them: a plan in the shape of the Nova Corps' star, the canal through its long arm, ring canals and lagoons in the fan
// behind; a water planet; the headquarters on a rock over the city, slabs of stone with veins of lit windows and metal stars on its corners; old parts beside
// new ones; many colours in buildings and plants; round-headed palms; spires in the water; the brightest place in the film.
// JUDGED: every size and distance, which building stands where, the quay, the hall of white ribs (modelled on the station at Liège that the film used).
//
//   XANDAR.layout = { density: 1, seed: 1 }     before the scene is built       XANDAR.event = false   the city alone
//   Once it is built: S.xandar = { slots, cells, layout }
window.XANDAR = window.XANDAR || {};
(() => {
  'use strict';
  const T = THREE, P = XANDAR_PLAN, F = XANDAR_FORMS, { PI, sin, cos, min, max, abs, hypot, floor, sqrt, atan2, pow } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), HILL = P.HILL;
  const VIEWS = {
    main: { name: 'Over the city', p: [-690, 400, 1180], t: [-930, 150, -330], fov: 48, tall: { fov: 66, t: [-600, 190, -330] }, orbit: { dist: [.2, 1.6], polar: [.5, 1.6] }, camFloor: 60 },
    quay: { name: 'By the canal', p: [-206, 2.3, 372], t: [-262, 13, 268], fov: 58, tall: { fov: 74, t: [-232, 17, 268] }, orbit: { dist: [.4, 1.15], polar: [.9, 1.72] }, camFloor: 1.1, near: .25 },
  };
  const lite = () => LOOK.state.tier !== 'full';
  const PAINT = { pale: ['#ffffff', '#f3ece0', '#e9e4dc', '#dfe6e6', '#f1e3cf'], old: ['#ffffff', '#f0dcc2', '#e6cba6', '#f3e6d4'], bright: ['#5f86dd', '#f0c24e', '#e2705a', '#59b0a6', '#e89a4a', '#8d7cc9', '#7fb765', '#ffffff', '#ffffff'], green: ['#4f7434', '#5f863c', '#7b9648', '#3f6334', '#86a04e', '#8f3f4e', '#a8803a', '#5c5f8f'] };

  async function build(S) {
    const pause = SC._h.pause, few = lite(), L = { density: 1, seed: 1, ...window.XANDAR.layout }, R = K.rng(L.seed * 313 + 5), pick = a => a[R() * a.length | 0]; S.key = 'xandar'; S.year = 2014; S.anchors = S.anchors || {}; S.noBatch = true; S.still = S.still ?? 7;
    const sun = { bearing: 232, height: 40 };
    COSMOS.air(S, { sun: { at: sun, colour: '#fff0d8', key: 3 }, fill: { sky: '#bcd6ea', ground: '#7a7460', k: 1 }, top: '#3a78b4', mid: '#a9cfe0', haze: { color: '#c3d6dc', near: 700, far: 17000, haze: .000085, height: 900 }, look: 'midday', size: 520, at: [-600, 60, -100] });
    COSMOS.clouds(S, { base: 1900, thick: 900, cover: .56, scale: 4200, breaks: [{ at: sun, size: 34, soft: .9 }], colour: '#d9e2e6', dark: '#8397a4', lit: '#fff4e2', wind: [12, 4], far: 26000 }); await pause();
    P.surface(S, { lite: few }); await pause();

    // ---------- what is built: every kind of building once, then many times
    const G = F.make({ lite: few }), mat = F.material(), put = Object.fromEntries(Object.keys(G).map(k => [k, []])); await pause();
    const add = (k, x, z, ry, s, c, y = 0, sy = s) => put[k].push([x, y, z, ry, s, sy, c]), taken = [], free = (x, z, r) => { for (const [a, b, q] of taken) if ((a - x) ** 2 + (b - z) ** 2 < (r + q) ** 2) return false; return true; }, WIDE = { shell: 62, slats: 82, ring: 64, platforms: 62, cage: 44, studs: 38, sail: 48, cubes: 34, globes: 34, spire: 34, arc: 66 };
    const hero = (k, x, z, ry, s = 1, c = '#ffffff') => { const r = WIDE[k] * s; if (P.land(x, z) < r * .55 || hypot(x - HILL.x, z - HILL.z) < HILL.r + r * .7 || !free(x, z, r)) return false; taken.push([x, z, r]); add(k, x, z, ry, s, c); return true; };
    // those near the opening view, each where it shows
    for (const [k, x, z, ry, s, c] of [['cage', -905, 545, .4, 1.1, '#ffffff'], ['sail', -300, 170, -.5, 1.25, '#ffffff'], ['studs', -455, 250, 0, 1.05, '#ffffff'], ['studs', -330, 20, 1, .85, '#ffffff'], ['slats', -520, 610, 1.1, 1, '#ffffff'], ['shell', -1190, -120, 1.2, 1.5, '#6d8fe0'], ['globes', 300, 260, 0, 1.5, '#ffffff'], ['globes', 400, 130, 2, 1.2, '#ffffff'], ['globes', 560, 330, 1, 1.4, '#ffffff'], ['shell', 330, -160, -.6, 1.1, '#7f9ce6'], ['ring', 560, -20, .5, 1.3, '#ffffff'], ['cubes', 215, 20, 0, 1, '#ffffff'], ['sail', -1180, 620, .8, 1.1, '#f3dcc0'], ['platforms', 1050, -1500, .3, 1.4, '#ffffff'], ['platforms', -1700, -1700, 1.3, 1.6, '#ffffff'], ['arc', -760, 830, 2.6, 1, '#ffffff'], ['shard', -1010, 280, .3, .8, '#dfe9ec']]) if (WIDE[k]) hero(k, x, z, ry, s, c); else add(k, x, z, ry, s, c);
    const blocks = []; P.cells(q => blocks.push(q)); await pause();
    for (const q of blocks) { const h = P.hash(...q.id.slice(1), 77 + q.id[0]); if (h > .955 && q.id[1] % 2 === 0) hero(['shell', 'cage', 'studs', 'slats', 'ring', 'cubes', 'globes', 'arc', 'sail', 'platforms', 'spire'][floor((h - .955) / .045 * 11)], q.x, q.z, q.ry + (h * 997 % 1) * 6, .8 + .7 * R(), pick([...PAINT.pale, ...PAINT.bright])); }
    // the blocks between them; the further off, the fewer and larger the pieces
    const eye = V(-650, 0, 700), trees = []; let done = 0;
    const wood = (x, z, h, near) => trees.push([x, z, h, near]);
    for (const q of blocks) {
      if (++done % 500 === 0) await pause(); const D = hypot(q.x - eye.x, q.z - eye.z), l = P.land(q.x, q.z), c = cos(q.ry), s = sin(q.ry), at = (u, v) => [q.x + v * c + u * s, q.z - v * s + u * c]; if (l < 18 || hypot(q.x - HILL.x, q.z - HILL.z) < HILL.r + 30) continue; if (q.x > -285 && q.x < -150 && q.z > 200 && q.z < 440) continue;
      const kind = l < 46 ? 'park' : P.kind(q.x, q.z), T0 = D < 1500 ? 0 : D < 3600 ? 1 : 2, open = free(q.x, q.z, 48), n = kind === 'park' ? [22, 9, 4][T0] : kind === 'villas' ? [9, 4, 1][T0] : [4, 1, 0][T0];
      for (let i = 0; i < n * (few ? .5 : 1) * L.density; i++) { const [x, z] = at((R() - .5) * 112, (R() - .5) * 78); if (P.land(x, z) > 9 && free(x, z, 0)) wood(x, z, 8 + 9 * R(), D < 1000); }
      if (!open || kind === 'park') continue;
      const tight = (k, u, v, turn, sc, col, sy) => { const [x, z] = at(u, v); if (P.land(x, z) > 14) add(k, x, z, q.ry + turn, sc, col, 0, sy); };
      if (kind === 'villas') { if (T0 < 2) for (let i = 0; i < (T0 ? 3 : 6); i++) tight('house', (i % 3 - 1) * 38 + 8 * (R() - .5), i < 3 ? -22 : 22, floor(R() * 4) * PI / 2, .85 + .5 * R(), pick(PAINT.pale)); else tight('row', 0, 0, PI / 2, 1.7, pick(PAINT.pale), 1); }
      else if (kind === 'old') { if (T0 < 2) for (const [u, v] of T0 ? [[-26, 0], [28, 4]] : [[-36, -18], [2, -20], [38, -14], [-32, 20], [6, 22], [40, 20]]) tight('old', u, v, floor(R() * 4) * PI / 2, .8 + .4 * R(), pick(PAINT.old), T0 ? 1.4 : .8 + .7 * R()); else tight('row', 0, 0, 0, 2, pick(PAINT.old), 1.4); }
      else if (kind === 'blocks') { const f = R(); if (T0 === 2 && f < .7) tight('block', 0, 0, PI / 2 * floor(R() * 2), 1.2, pick(PAINT.pale), .8 + 1.4 * R()); else if (f < .34) tight('steps', 0, 0, floor(R() * 4) * PI / 2, .9 + .3 * R(), pick(PAINT.pale), .5 + .8 * R()); else if (f < .72) { tight('block', -24, 0, PI / 2, .72, pick(PAINT.pale), .7 + R()); tight('row', 30, 0, PI / 2, 1.05, pick([...PAINT.pale, ...PAINT.bright]), 1 + R()); } else tight('block', 0, 0, 0, 1.05, pick([...PAINT.pale, ...PAINT.bright]), .8 + 1.2 * R()); }
      else { const f = R(); if (f < .3) tight('shard', 0, 0, R() * 6, .55 + .5 * R(), pick(PAINT.pale)); else if (f < .62) tight('stack', 0, 0, R() * 6, .9 + .5 * R(), pick([...PAINT.pale, ...PAINT.bright]), .7 + .9 * R()); else tight('steps', 0, 0, R() * 6, 1.1, pick(PAINT.pale), 1 + 1 * R()); }
    }
    // spires that stand in the sea, near the horizon, and rows of palms along the quays
    for (let i = 0; i < 46; i++) { const a = R() * TAU, r = 6300 + 6500 * R(), x = sin(a) * r, z = cos(a) * r; if (P.land(x, z) < -60) add('spire', x, z, a, 1 + 1.7 * R(), '#dfe6ea'); } for (let i = 0; i < 12; i++) { const a = PI * .62 + i * .2 + .1 * R(), r = 8800 + 3000 * R(); add('platforms', sin(a) * r, cos(a) * r, R() * 6, 3 + 2 * R(), '#cfdbe2'); }
    const palms = []; for (let z = -2600; z < 2600; z += few ? 34 : 17) for (const s of [-1, 1]) { const x = s * (166 + 1.5 * R()), Z = z + 4 * R(); if (s < 0 && Z > 338 && Z < 384) continue; palms.push([x, Z, 9 + 5 * R()]); } for (const [x, z, h] of [[-232, 332, 12], [-247, 352, 10], [-222, 302, 13], [-262, 322, 11], [-196, 316, 9], [-244, 300, 14]]) palms.push([x, z, h]);
    await pause();

    // ---------- all of it as instances
    const M = new T.Matrix4(), Q = new T.Quaternion(), UP = V(0, 1, 0), col = new T.Color(), many = (geo, m, list, name, f, shadow = true) => { if (!list.length) return null; const o = new T.InstancedMesh(geo, m, list.length); list.forEach((q, i) => f(q, i, o)); o.name = name; o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; o.userData.keep = true; S.add(o); return o; };
    for (const k in put) many(G[k], mat, put[k], 'Buildings: ' + k, ([x, y, z, ry, s, sy, c], i, o) => { o.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromAxisAngle(UP, ry), V(s, sy, s))); o.setColorAt(i, col.set(c)); });
    const leaf = F.material({ roughness: .95 }), plant = ([x, z, h, , y = 0], i, o) => { const w = h * (.8 + .5 * R()); o.setMatrixAt(i, M.compose(V(x, y - .2, z), Q.setFromAxisAngle(UP, R() * 6), V(w, h, w))); const k = pick(PAINT.green); col.set(k).multiplyScalar(.8 + .5 * R()); o.setColorAt(i, col); };
    // the rock under the headquarters is planted too
    const top = (x, z) => { const u = x - HILL.x, w = z - HILL.z, a = atan2(u, w), r = hypot(u, w), edge = HILL.r * (.80 + .16 * sin(a * 3 + 1) * sin(a * 2) + .10 * (P.noise(sin(a) * 3 + 9, cos(a) * 3 + 9, 21) - .5) * 2), k = edge - r, n = P.noise(x / 46, z / 46, 22), m = P.noise(x / 15, z / 15, 23), t = max(0, min(1, (k + 34 * n) / 60)); return t <= 0 ? -3 : HILL.top * pow(t * t * (3 - 2 * t), .62) * (k < 90 ? .70 + .30 * max(0, min(1, (k - 20 + 60 * n) / 60)) : 1) + (k < 120 ? (m - .5) * 7 * min(1, t * 3) : 0); };
    for (let i = 0; i < (few ? 260 : 900); i++) { const a = R() * TAU, r = HILL.r * (.5 + .6 * R()), x = HILL.x + sin(a) * r, z = HILL.z + cos(a) * r, y = top(x, z); if (y < 4 || hypot(x - HILL.x, z - HILL.z) < 150) continue; trees.push([x, z, 7 + 8 * R(), true, y]); }
    many(G.tree, leaf, trees.filter(t => t[3]), 'Trees', plant); many(G.bush, leaf, trees.filter(t => !t[3]), 'Trees far off', plant, false); many(G.palm, leaf, palms, 'Palms', plant); await pause();

    // ---------- the rock and the headquarters on it
    { const W = few ? 110 : 200, D = few ? 34 : 64, p = [], ix = []; for (let j = 0; j <= D; j++) for (let i = 0; i < W; i++) { const a = i / W * TAU, r = HILL.r * 1.12 * pow(j / D, .72), x = sin(a) * r, z = cos(a) * r; p.push(x, top(HILL.x + x, HILL.z + z), z); } for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const k = (i + 1) % W, a = j * W + i, b = j * W + k; ix.push(a, a + W, b, b, a + W, b + W); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = new T.Mesh(g, COSMOS.rockMaterial({ dark: '#6a5540', mid: '#a08564', light: '#c9ad84', soil: '#5a6b35', scree: '#8d7c55', strata: .8, band: 9, dip: [.02, .04] })); o.position.set(HILL.x, 0, HILL.z); o.name = 'The rock'; o.castShadow = o.receiveShadow = true; o.userData.keep = true; S.add(o); }
    const seat = new T.Group(), hq = F.headquarters(3); seat.name = 'Headquarters'; seat.position.set(HILL.x, HILL.top - 1, HILL.z); seat.rotation.y = .28; S.add(seat); const solid = (g, m, parent = seat) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.userData.keep = true; parent.add(o); return o; };
    solid(hq.stone, F.material({ roughness: .88 })); const lit = K.mat({ color: '#1a2024', roughness: .3, metalness: .2, emissive: '#ffe2a4', emissiveIntensity: 1 }); lit.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 wP, wN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wP = position; wN = normal;'); sh.fragmentShader = 'varying vec3 wP, wN;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '{ vec2 q = vec2( dot( wP.xz, vec2( - wN.z, wN.x ) ) / 3.1, wP.y / 3.9 ), f = fract( q ), w = fwidth( q ) * 1.1; vec2 b = smoothstep( vec2( .16 ) - w, vec2( .16 ) + w, f ) * smoothstep( vec2( .84 ) + w, vec2( .84 ) - w, f ); float h = fract( sin( dot( floor( q ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ); totalEmissiveRadiance *= mix( b.x * b.y * step( .42, h ) * ( .5 + h ), .28, clamp( max( w.x, w.y ), 0., 1. ) ) * step( abs( wN.y ), .5 ); }'); }; solid(hq.glass, lit);
    const steel = K.mat({ color: '#c9d2da', roughness: .32, metalness: .85 }); for (const q of hq.stars) { const o = solid(F.star(q.r), steel); o.position.set(q.x, q.y, q.z); o.rotation.y = q.ry; } await pause();

    // ---------- old walls round the rock, quays, bridges, and the hall by the canal
    const h = F.heap(); for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = HILL.r * (.74 + .12 * R()), x = HILL.x + sin(a) * r, z = HILL.z + cos(a) * r, y = top(x, z); if (y < 20) continue; h.box(pick(['#c9ab82', '#b99a72', '#d6bc94']), x, y - 16, z, 22 + 22 * R(), 20 + 14 * R(), 15, { ry: a, g: .12 }); if (i % 4 === 0) h.drum('#c4a57c', x, y - 14, z, 9, 34 + 10 * R(), { n: 9 }); }
    for (const s of [-1, 1]) for (let z = -5600; z < 9000; z += 200) h.box('#cfc8ba', s * 151.5, -3, z + 100, 3, 3.9, 200);
    const bridge = (z, w, H) => { for (let i = 0; i < 28; i++) { const u = (i + .5) / 28, x = -190 + 380 * u, y = 4 + H * sin(u * PI); h.box('#efece4', x, y - 1.2, z, 14.4, 1.2, w, { rz: H * PI / 380 * cos(u * PI) }); for (const s of [-1, 1]) h.box('#dcd8ce', x, y, z + s * w / 2, 14, 1.2, .3, { rz: H * PI / 380 * cos(u * PI) }); } for (const s of [-1, 1]) { const A = u => [-176 + 352 * u, 2 + (H + 34) * sin(u * PI), z + s * (w / 2 + 2 + 7 * sin(u * PI))]; for (let i = 0; i < 24; i++) { h.rod('#f2f0ea', A(i / 24), A((i + 1) / 24), 1.5, 1.5, 6); const p = A((i + .5) / 24), y = 4 + H * sin((i + .5) / 24 * PI); if (p[1] > y + 3) h.rod('#d8dcdc', p, [p[0], y, z + s * w / 2], .16, .16, 4); } } };
    for (const [z, w, H] of [[-20, 16, 9], [830, 14, 8], [-1180, 18, 12], [-2300, 18, 12], [2100, 18, 10], [3500, 18, 10]]) bridge(z, w, H);
    { // white ribs over an open hall of steps and glass, 120 m long
      const X = -306, Z = 236, N = few ? 22 : 40; for (let i = 0; i <= N; i++) { const u = i / N, z = Z - 60 + 120 * u, k = .72 + .28 * sin(u * PI), A = a => [X + cos(a) * 34 * k * (1 + .12 * sin(a)), 1 + sin(a) * 27 * k, z + 5 * cos(a * 2)]; let a = A(.02); for (let j = 1; j <= 10; j++) { const b = A(.02 + (PI - .04) * j / 10); h.rod('#f6f4ee', a, b, .55, .55, 5); a = b; } } for (let j = 1; j < 10; j++) { let a = null; for (let i = 0; i <= 12; i++) { const u = i / 12, k = .72 + .28 * sin(u * PI), q = .02 + (PI - .04) * j / 10, b = [X + cos(q) * 34 * k * (1 + .12 * sin(q)), 1 + sin(q) * 27 * k, Z - 60 + 120 * u + 5 * cos(q * 2)]; if (a) h.rod('#ebe8e0', a, b, .28, .28, 4); a = b; } }
      h.box('#d9d4c8', X, -.4, Z, 74, 1, 126); h.box('#c9d6d6', X - 14, .6, Z, 16, 7, 96, { g: 1 }); h.box('#e9e4da', X - 14, 7.6, Z, 18, .6, 100); }
    // the quay itself: paving, a rail, benches, tall lamps, beds of flowers, a pool, and a small star like those on the headquarters
    for (let z = 250; z < 420; z += 4) for (let x = -194; x < -153; x += 4) h.box(['#b9b1a2', '#c6beae', '#aaa294', '#cfc8ba'][P.hash(x, z, 3) * 4 | 0], x + 2, -.22, z + 2, 3.94, .3, 3.94); for (let z = 180; z < 480; z += 2.4) { h.rod('#dfe3e2', [-153.6, .1, z], [-153.6, 1.15, z], .05, .05, 5); } for (const y of [.62, 1.15]) h.rod('#eef0ee', [-153.6, y, 180], [-153.6, y, 480], .05, .05, 5);
    for (let z = 262; z < 420; z += 26) { h.rod('#e6e6e0', [-157, 0, z], [-157, 8.4, z], .13, .08, 6); h.rod('#e6e6e0', [-157, 8.4, z], [-160.4, 9.3, z], .08, .05, 6); h.box('#fffbe8', -160.4, 9.1, z, 1.3, .14, .4); h.box('#a98a62', -163, .46, z + 9, .7, .1, 3.4); for (const q of [-1.3, 1.3]) h.box('#d8d4ca', -163, 0, z + 9 + q, .6, .46, .3); }
    for (const [x, z, w, d] of [[-216, 340, 16, 5], [-232, 318, 5, 22], [-203, 296, 5, 16], [-252, 296, 14, 5]]) { h.box('#dcd6c8', x, -.1, z, w, .7, d); h.box('#4f6d33', x, .5, z, w - .7, .3, d - .7); for (let i = 0; i < 90; i++) h.add(new T.IcosahedronGeometry(1, 0), pick(['#c8465a', '#e8b84a', '#7a63b8', '#5f863c', '#7b9648', '#d9793e']), { x: x + (R() - .5) * (w - 1), y: .85 + .25 * R(), z: z + (R() - .5) * (d - 1), s: [.28 + .2 * R(), .3 + .3 * R(), .28 + .2 * R()] }); }
    h.drum('#d5cfc2', -226, -.1, 282, 9, .8, { n: 28 }); h.drum('#2f7f7c', -226, .55, 282, 8.4, .2, { n: 28 }); solid(h.geometry(), mat, S.scene).name = 'Walls, quays and bridges'; const mark = solid(F.star(6.4), steel, S.scene); mark.position.set(-226, 9, 282); mark.rotation.y = .5; await pause();

    S.far = 30000; S.near = 1; S.shadowSpan = 420; S.swing = S.spin = 0; S.opening = false; const tall = innerWidth < innerHeight * .8, v = { ...VIEWS.main, ...(tall && VIEWS.main.tall) }; S.cam = { p: [...v.p], t: [...v.t], fov: v.fov }; S.camPlanned = true; S.orbit = v.orbit; S.maxPolar = 1.6; S.camFloor = 60;
    COSMOS.approach(S, { mid: .5, veil: .08, planet: { surface: { like: 'ocean', seaLevel: .78, sea: '#0f4a5c', low: '#6f8a4a', mid: '#a4966a', high: '#cfc2a0' }, clouds: { cover: .5, storms: 4, colour: '#f2f5f6' }, air: { colour: '#5f9fd0', thick: .7, haze: .12 }, power: .6, sun }, space: { nebula: 'gold' }, cloud: '#e2eaee' });
    const slots = window.XANDAR_EVENT && window.XANDAR.event !== false ? await XANDAR_EVENT.lay(S) : {}; S.xandar = { slots, cells: blocks.length, layout: L };
  }
  const view = id => { const v = VIEWS[id], tall = innerWidth < innerHeight * .8 && v.tall || {}; return { id, name: v.name, p: v.p, t: v.t, fov: v.fov, ...tall, orbit: v.orbit, maxPolar: v.orbit.polar[1], camFloor: v.camFloor, ...(v.near ? { near: v.near } : {}) }; };
  Object.assign(window.XANDAR, { VIEWS, views: Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [k, v.name])) });
  SC.xandar = { at: [0, 0], r: 9000, sky: 0, bare: true, away: true, beyond: true, building: 'Building Xandar', still: 7, build };
  SC.xandar.points = () => [{ id: '', name: VIEWS.main.name }, view('quay')];
})();
