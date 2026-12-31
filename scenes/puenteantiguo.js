// 616 — Puente Antiguo, New Mexico, the desert town of Thor (2011), by day: an environment to stage things in.
//
// The place as the film shows it: Main Street from the edge of town to Smith Motors, where Jane Foster works, with Isabela's Diner, the pet shop,
// the liquor store, the filling station and the plain around it. What each still shows is noted beside each entry of the layout. Nobody is
// in it unless the layout names a moment (cast, below); every other slot for a figure is empty (WHAT IS MISSING). The site shows the moment 'stand' (event puenteantiguo in pages/data.js);
// dev/puenteantiguo.html opens the empty town, and any preset or moment.
//
// THE LAYOUT (scenes/puenteantiguo-layout.js) is a list of props and a list of slots. To change it, set window.PUENTE_LAYOUT before the scene
// loads. Nothing in the builder has to be edited:
//
//   window.PUENTE_LAYOUT = {
//     preset: 'intact' | 'partial' | 'heavy' | 'storm',          which damage preset to start from (PUENTE.PRESETS)
//     cast: 'stand',                                             who is there (PUENTE.MOMENTS, scenes/puenteantiguo-cast.js); left out: nobody
//     props: [
//       { id: 'video', options: { damage: .6, hit: { side: 'front', at: .3, up: .7 } } },     an id that exists: only what is given changes
//       { id: 'minivan', x: 2, z: 5, ry: 1, options: { pose: 'side', wreck: .8 } },             moved, and on its side
//       { id: 'bench1', remove: true },                                                      taken away
//       { id: 'fire9', type: 'fire', x: 0, z: 0, y: 1, options: { strength: 1.2 } },         a new id: added
//     ],
//     slots: { 'street-centre': { figure: () => someObject3D } },                             a figure in a slot, or a new slot
//   }
//
// props   { id, type, x, z, y?, ry?, scale?, options? }     metres, +x east, +z south; y left out is the ground there; ry turns the front from +z
// slots   { name: { x, z, y?, ry?, scale?, figure } }       figure: a function returning a THREE.Object3D (metres, +y up, front +z, origin on the
//                                                           ground between the feet). null is empty. Slots are named for their place.
// A bad entry or an unknown type logs one console error and is left out; everything else still builds.
//
// Types: building, church (options in scenes/puenteantiguo-build.js: style, sign, damage, hit, burnt, windows ...)
//        vehicle { kind (any name in core/cars.js), col, pose: 'wheels' | 'side' | 'roof', tilt, wreck, burnt, dirt, doors }
//        fire, smoke, dust, debris (options in scenes/puenteantiguo-air.js)      litter { r, n }   scorch { r }
//        lab, station, letters, signal, mountains, post, trailer, baretree, planter, pit, rubble, ladder (scenes/puenteantiguo-set.js)
//        whirlwind { scale, colour, dustColour ... }: EFFECTS.wind of core/effects-ground.js
//        pole { h, arms, to, lean, dir, broken, box }   wire { h, to: [x, z], h2 }   and small things: see SMALL below
//
// A DELIBERATE DIFFERENCE FROM THE FILM. The film's town has signs of real companies. This one has plain words for what each place is, and none of
// the companies' colours or stripes. The names of the film's own town (Smith Motors, Isabela's Diner, Pet Palace ...) are kept.
//   7-Eleven           FOOD MART         the shop, canopy and sign of the filling station; its orange, green and red bands are brown and sand
//   State Farm         INSURANCE         its red awning and window hoods are grey-blue
//   Greyhound          BUS DEPOT
//   Bank of America    BANK              its red cornice and board are green
//   Burger King, Whopper   BURGERS & FRIES
//   U-Save             DISCOUNT STORE    what it sold is our guess: the still shows only the sign
//   Donut Land         DONUTS            known only from a list of the town's businesses, and close to a real chain's name
//
// WHAT IS MISSING. Who and what the film has here, the slot meant for it, and what the repository has that is nearest (CH: core/characters.js):
//   (Thor, Jane Foster, Erik Selvig, Darcy Lewis, Sif, the Warriors Three and the Destroyer are placed: scenes/puenteantiguo-cast.js)
//   Thor in armour, with the hammer  street-centre, plaza       core/cast2011.js 'thorArmour' (a later suit), for a later moment
//   Phil Coulson and his agents      first-street-west, roof-northwest   core/cast2011.js 'coulson' and 'agent'; not at this moment of the film
//   People of the town               any slot on a pavement     CH 'civilian', and person() of core/stillkit.js
//   Jane Foster's off-road van       trailer-door               no such vehicle in core/cars.js
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, C = c => new T.Color(c), { std, cv, tex, rng } = K;
  const { noise, fbm, wrapFbm, sm, clamp, lerp, seedOf, SURF } = PUENTE, held = {}, once = (k, f) => held[k] ??= f();
  // The plan: Main Street along x = 0 from the plain in the south to the forecourt of Smith Motors; First Street and the street under the traffic
  // light cross it. PAVE: the raised pavements [x0, x1, z0, z1], with the sides that have a kerb.
  const KERB = 7, FRONT = 11.3, CROSS = [[-57, -46], [24, 35]], YARD = [31, -98, -57], SOUTH = 77, REACH = 150;
  const PAVE = []; for (const s of [-1, 1]) { const x = (a, b) => s > 0 ? [a, b] : [-b, -a], side = s > 0 ? 'w' : 'e'; PAVE.push([...x(KERB, FRONT + .4), CROSS[0][1], CROSS[1][0], side + 'ns'], [...x(KERB, FRONT + .4), CROSS[1][1], SOUTH, side + 'ns'], [...x(FRONT + .4, 44), CROSS[0][1], CROSS[0][1] + 3.9, 'n'], [...x(FRONT + .4, 56), CROSS[1][0] - 3.9, CROSS[1][0], 's'], [...x(FRONT + .4, 50), CROSS[1][1], CROSS[1][1] + 3.9, 'n']); }
  PAVE.push([13, 42, CROSS[0][0] - 3.9, CROSS[0][0], 'sw'], [17.4, 21, -74, CROSS[0][0] - 3.9, 'w']);
  const inside = (q, x, z, m = 0) => x > q[0] - m && x < q[1] + m && z > q[2] - m && z < q[3] + m, paved = (x, z, m = 0) => PAVE.some(q => inside(q, x, z, m)), crossing = (z, m = 0) => CROSS.some(c => z > c[0] - m && z < c[1] + m);
  const road = (x, z, m = 0) => Math.abs(x) < KERB + m && z > CROSS[0][0] - m || crossing(z, m) && Math.abs(x) < REACH || Math.abs(x) < YARD[0] + m && z > YARD[1] - m && z < YARD[2] + m;

  // ------------------------------------------------------------------ the land
  const ridge = (x, z, n) => { let s = 0, a = .5, w = 1; for (let i = 0; i < n; i++, a *= .5, x *= 2.07, z *= 2.07) { let v = 1 - Math.abs(noise(x + i * 13, i * 3, z) * 2 - 1); v *= v; s += v * a * w; w = clamp(v * 1.7); } return s; };
  const FLAT = 100;   // the town stands on level ground this far out
  function H(x, z) {
    const r = Math.hypot(x, z + 10); if (r < FLAT) return 0;
    const road = z < 0 ? sm(0, 60, Math.hypot(x, z + 110)) : sm(12, 70, Math.abs(x)), swell = (fbm(x * .011, 4, z * .011, 3) - .5) * 5 * sm(FLAT, 280, r) * road + (fbm(x * .0031 + 7, 4, z * .0031, 3) - .5) * 40 * sm(260, 1300, r) * lerp(.25, 1, road);
    if (r < 700) return swell;
    // low tables of rock on the plain, then the ranges: the high one with snow on it in the west, hills to the south, little to the north and east
    const p = fbm(x / 1150 + 3.3, 1, z / 1150 + 9.1, 4), side = sm(260, 700, Math.abs(x)), mesa = (sm(.55, .585, p) * 46 + sm(.6, .62, p) * 30 + sm(.5, .56, p) * 18) * sm(900, 1500, r) * (1 - sm(3000, 4000, r)) * side;
    const a = Math.atan2(x, -z), west = .5 + .5 * Math.cos(a + 1.72), south = .5 + .5 * Math.cos(a + 2.9), far = sm(2100, 5200, r + 700 * noise(a * 3 + 9, 2)), k = ridge(x / 2300 + 5.2, z / 2300 + 1.7, 7);
    return swell + mesa + far * (30 + (60 + 900 * west ** 3 + 170 * south ** 2) * k * 1.2 + 24 * noise(x / 260, 3, z / 260) + 60 * ridge(x / 420 + 2, z / 420, 3) * k * (.2 + west));
  }
  const ground = (x, z) => paved(x, z) ? .15 : H(x, z) + (road(x, z) ? .02 : 0);

  const grain = () => once('grain', () => { const n = 512, h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = wrapFbm(x / n, y / n, 26, 5, 21); const R = rng(5);
    const px = (g, k) => { const d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const c = k(h[i]); d.data.set([c, c, c, 255], i * 4); } g.putImageData(d, 0, 0); };
    return { map: K.shared(tex(cv(n, n, g => { px(g, v => clamp(208 + (v - .5) * 85, 90, 255)); for (let i = 0; i < 1500; i++) { const s = R() ** 5 * 5 + .7, v = R() < .55 ? 95 : 240; g.fillStyle = `rgba(${v},${v - 6},${v - 14},${.25 + R() * .4})`; g.beginPath(); g.ellipse(R() * n, R() * n, s, s * .7, R() * 3, 0, 7); g.fill(); } }))), bump: K.shared(tex(cv(n, n, g => px(g, v => v * 255)), false)) }; });

  // gullies and ribs too fine for the mountains' mesh
  const crags = () => once('crags', () => { const n = 1024, h = (u, v) => { let s = 0, a = .55, w = 1; for (let i = 0, f = 9; i < 6; i++, f *= 2, a *= .55) { let q = 1 - Math.abs(PUENTE.wrapNoise(u, v, f, 60 + i) * 2 - 1); q *= q; s += q * a * w; w = clamp(q * 1.6); } return s; }; return K.shared(tex(cv(n, n, g => { const d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const c = clamp(h(i % n / n, (i / n | 0) / n) * 235, 0, 255); d.data.set([c, c, c, 255], i * 4); } g.putImageData(d, 0, 0); }), false)); });
  const SAND = C('#b0966a'), PALE = C('#cbb68a'), RED = C('#a5805a'), ROCK = C('#86705a'), SAGE = C('#96905f'), PINE = C('#4d5a45'), SNOW = C('#eef1f4');
  function land(S, lite) {
    const parts = [[0, 1000, lite ? 120 : 200, 4.2, .055], [1000, 8600, lite ? 380 : 620, 30, .0205]];
    for (const [r0, r1, A, dr, gr] of parts) {
      const rs = [r0]; for (let r = r0 || dr; r < r1; r += Math.max(dr, r * (lite ? gr * 1.5 : gr))) if (r > r0) rs.push(r); rs.push(r1);
      const P = [], N = [], U = [], L = [], I = [], c = C(0), w = A + 1, n = new T.Vector3();
      for (const r of rs) for (let i = 0; i <= A; i++) {
        const a = i / A * PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r, y = H(x, z), e = Math.max(1.5, r * .006), sx = (H(x + e, z) - H(x - e, z)) / (2 * e), sz = (H(x, z + e) - H(x, z - e)) / (2 * e), s = Math.hypot(sx, sz);
        P.push(x, y - (Math.hypot(x, z + 10) < FLAT ? .03 : 0), z); n.set(-sx, 1, -sz).normalize(); N.push(n.x, n.y, n.z); r0 ? U.push(x / 1500 + z / 4100, z / 1500 - x / 4100) : U.push(x / 7.1 + z / 53, z / 7.1 - x / 53);
        const v = fbm(x * .03, 1, z * .03, 4), g = fbm(x * .004 + 3, 2, z * .004, 3), band = r0 ? noise(y * .03 + v * 3, x * .004, z * .004) : noise(y * .055, x * .0009, z * .0009);
        c.copy(SAND).lerp(PALE, sm(.4, .75, v) * .7).lerp(RED, sm(.5, .7, g) * .45).lerp(SAGE, sm(40, 420, r) * sm(.36, .6, g + (v - .5) * .9) * .72);
        c.lerp(band > .5 ? RED : ROCK, sm(.16, .5, s) * .85).lerp(PALE, sm(.62, .8, band) * sm(.4, .8, s) * .55); if (r > 2000) c.lerp(PINE, sm(90, 420, y + (v - .5) * 260) * sm(1.3, .4, s) * .75).multiplyScalar(.82);
        const cold = r > 2000 ? sm(430, 620, y + (v - .5) * 260 + (g - .5) * 200) * sm(1.5, .5, s) : 0;
        c.multiplyScalar(.86 + (v - .5) * .34).lerp(SNOW, cold * .85); L.push(c.r, c.g, c.b);
      }
      for (let j = 0; j + 1 < rs.length; j++) for (let i = 0; i < A; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; if (rs[j]) I.push(a, d, b); I.push(b, d, e); }
      const g = new T.BufferGeometry(); for (const [k, q, m] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', L, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(q, m)); g.setIndex(I);
      const m = new T.Mesh(g, std('#fff', .98, 0, { vertexColors: true, map: r0 ? null : grain().map, bumpMap: r0 ? crags() : grain().bump, bumpScale: r0 ? 60 : .05 })); m.name = r0 ? 'Mountains' : 'Desert'; m.receiveShadow = !r0; S.add(m);
    }
  }

  // Brush and dry grass, thinning toward the town and kept off everything built.
  function brush(S, lite, keep) {
    const make = (n, blades, hgt, lean, w) => { const R = rng(n), p = [], c = [], nn = []; for (let i = 0; i < blades; i++) { const a = R() * 6.3, l = lean * (.35 + R()), h = hgt * (.55 + R() * .6), o = R() * .16, x = Math.cos(a), z = Math.sin(a), sx = -z * w * (.6 + R() * .8), sz = x * w * (.6 + R() * .8); const b0 = [x * o, 0, z * o], m = [x * (o + l * .55), h * .62, z * (o + l * .55)], t = [x * (o + l), h, z * (o + l)]; p.push(b0[0] - sx * .4, 0, b0[2] - sz * .4, b0[0] + sx * .4, 0, b0[2] + sz * .4, m[0] + sx, m[1], m[2] + sz, b0[0] - sx * .4, 0, b0[2] - sz * .4, m[0] + sx, m[1], m[2] + sz, m[0] - sx, m[1], m[2] - sz, m[0] - sx, m[1], m[2] - sz, m[0] + sx, m[1], m[2] + sz, ...t); for (let k = 0; k < 9; k++) { const q = [0, 0, .75, 0, .75, .75, .75, .75, 1][k]; const v = .42 + q * .68; c.push(v, v, v); nn.push(x * .5, .85, z * .5); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };
    const R = rng(77), M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3(), mat = std('#fff', 1, 0, { vertexColors: true, side: T.DoubleSide }); mat.onBeforeCompile = m => { m.fragmentShader = m.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };   // a blade is lit the same from both sides
    for (const [name, geo, n, cols, r0, r1, k0] of [['Sagebrush', make(3, 14, .62, .5, .105), 1000, ['#757658', '#686b4e', '#827e58', '#5e6346'], 16, 180, .8], ['Sagebrush far', make(3, 11, .62, .5, .13), 2000, ['#757658', '#686b4e', '#827e58', '#5e6346'], 120, 440, .85], ['Dry grass', make(4, 10, .5, .24, .02), 2300, ['#cdb27a', '#b99a62', '#d8c391'], 11.6, 150, .6], ['Far brush', make(5, 4, .7, .62, .34), 8000, ['#6f7052', '#7d7752', '#5f6144'], 200, 1500, 1.1]]) {
      const N = lite ? n * .5 | 0 : n, im = new T.InstancedMesh(geo, mat, N); let i = 0, guard = 0;
      while (i < N && guard++ < N * 8) { const a = R() * PI * 2, r = r0 + (r1 - r0) * Math.sqrt(R()) * (name === 'Far brush' ? 1 : R() ** .5), x = Math.sin(a) * r, z = Math.cos(a) * r; if (road(x, z, 1.6) || paved(x, z, .3) || keep(x, z) || fbm(x * .04, 5, z * .04, 2) < .3 + .25 * R()) continue; const k = k0 * (.6 + R() * .9); im.setMatrixAt(i, M.compose(p.set(x, H(x, z) - .03, z), Q.setFromAxisAngle(up, R() * 6.3), s.set(k, k * (.75 + R() * .5), k))); im.setColorAt(i, C(cols[R() * cols.length | 0]).multiplyScalar(.75 + R() * .4)); i++; }
      im.count = i; im.name = name; im.frustumCulled = false; im.castShadow = name === 'Sagebrush'; im.receiveShadow = true; im.userData.noContact = true; S.add(im);
    }
  }

  // ------------------------------------------------------------------ the streets
  function streets(S, lite) {
    SURF.asphalt ??= () => { const n = 1024, R = rng(8); const pic = cv(n, n, g => { const d = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = 118 + (wrapFbm(x / n, y / n, 14, 5, 31) - .5) * 46 + (PUENTE.hash(x, y, 3) - .5) * 40; d.data.set([v + 3, v, v - 5, 255], (y * n + x) * 4); } g.putImageData(d, 0, 0);
      for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(48,47,46,${.12 + R() * .16})`; g.fillRect(R() * n * .8, R() * n * .8, 50 + R() * 120, 40 + R() * 150); }
      const crack = (x, y, a, l, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < l; i++) { a += (R() - .5) * .9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); if (w > 1.2 && R() < .07) { g.stroke(); crack(x, y, a + (R() < .5 ? 1.2 : -1.2), l * .4, w * .6); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); } } g.stroke(); }; for (let i = 0; i < 15; i++) { const tar = i < 3; g.strokeStyle = tar ? 'rgba(38,37,36,.7)' : 'rgba(58,53,47,.55)'; crack(R() * n, R() * n, R() * 6.3, 20 + R() * 40, tar ? 3.2 : 1 + R() * .7); } });
      return std('#fff', .93, 0, { vertexColors: true, map: tex(pic), bumpMap: tex(pic, false), bumpScale: .012, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
    SURF.concrete ??= () => { const n = 512, m = (srgb) => tex(cv(n, n, g => { const d = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = 196 + (wrapFbm(x / n, y / n, 5, 6, 44) - .5) * 90; d.data.set([v, v - 2, v - 7, 255], (y * n + x) * 4); } g.putImageData(d, 0, 0); g.strokeStyle = 'rgba(70,62,54,.85)'; g.lineWidth = 5; g.strokeRect(0, 0, n, n); g.lineWidth = 3; g.beginPath(); g.moveTo(n / 2, 0); g.lineTo(n / 2, n); g.moveTo(0, n / 2); g.lineTo(n, n / 2); g.stroke(); const R = rng(3); g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { let x = R() * n, y = R() * n, a = R() * 6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 24; k++) { a += (R() - .5); x += Math.cos(a) * 8; y += Math.sin(a) * 8; g.lineTo(x, y); } g.stroke(); } }), srgb); return std('#fff', .95, 0, { vertexColors: true, map: m(true), bumpMap: m(false), bumpScale: .01 }); };
    const veil = (key, draw, o) => once(key, () => K.shared(std('#fff', 1, 0, { vertexColors: true, transparent: true, depthWrite: false, map: K.shared(tex(cv(512, 512, draw))), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...o })));
    const speck = (lo, hi, f, seed) => g => { const n = 512, d = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = wrapFbm(x / n, y / n, f, 6, seed); d.data.set([255, 255, 255, 255 * sm(lo, hi, v)], (y * n + x) * 4); } g.putImageData(d, 0, 0); };
    const DUST = veil('dust', speck(.36, .66, 7, 9)), MARK = veil('mark', speck(.32, .5, 26, 12), { polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const P = PUENTE.pile(), W = C('#fff');
    const lay = (x0, x1, z0, z1, y, sx, sz, pale = () => 0) => { const nx = Math.ceil((x1 - x0) / sx), nz = Math.ceil((z1 - z0) / sz), lift = (x, z) => (z > 80 ? H(0, z) : Math.abs(x) > 80 ? H(x, z) : 0) + y; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = lerp(x0, x1, i / nx), b = lerp(x0, x1, (i + 1) / nx), c = lerp(z1, z0, j / nz), d = lerp(z1, z0, (j + 1) / nz), q = [[a, c], [b, c], [b, d], [a, d]]; P.poly('asphalt', q.map(([x, z]) => [x, lift(x, z), z]), q.map(([x, z]) => [x / 14 + z * .0013, z / 14.6]), q.map(([x, z]) => { const track = Math.abs(x) < KERB ? .06 * Math.cos(Math.abs(Math.abs(x) - 2.3) * 2.2) : 0, k = .92 + (fbm(x * .16, 6, z * .07, 3) - .5) * .5 - track, e = pale(x, z); return C('#fff').setRGB(k * lerp(1, 1.12, e), k * lerp(.97, .95, e), k * lerp(.91, .76, e)); })); } };
    lay(-KERB, KERB, CROSS[0][0], 80, .025, 2.4, 4); lay(-KERB, KERB, 80, 1500, .025, 2.4, 16, (x, z) => sm(90, 400, z) * .7);
    for (const c of CROSS) for (const s of [-1, 1]) lay(s > 0 ? KERB : -REACH, s > 0 ? REACH : -KERB, c[0], c[1], .012, 6, 3.7, x => sm(40, 110, Math.abs(x)));
    lay(-YARD[0], YARD[0], YARD[1], YARD[2], .012, 6, 5, (x, z) => sm(24, 31, Math.abs(x)) * .8 + sm(-88, -97, z) * .8);
    // pavements, a kerb along the sides that meet a road
    const conc = (x, z) => { const k = .62 + (fbm(x * .3, 7, z * .2, 3) - .5) * .42; return C('#fff').setRGB(k, k * .95, k * .86); };
    for (const [x0, x1, z0, z1, kerbs] of PAVE) {
      const nx = Math.max(1, Math.round((x1 - x0) / 2.3)), nz = Math.max(1, Math.round((z1 - z0) / 2.4)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = lerp(x0, x1, i / nx), b = lerp(x0, x1, (i + 1) / nx), c = lerp(z0, z1, j / nz), d = lerp(z0, z1, (j + 1) / nz), q = [[a, d], [b, d], [b, c], [a, c]]; P.poly('concrete', q.map(([x, z]) => [x, .15, z]), q.map(([x, z]) => [x / 2.3, z / 2.4]), q.map(p => conc(...p)), [0, 1, 0]); }
      for (const [side, pts, n] of [['n', [[x1, z0], [x0, z0]], [0, 0, -1]], ['s', [[x0, z1], [x1, z1]], [0, 0, 1]], ['w', [[x0, z0], [x0, z1]], [-1, 0, 0]], ['e', [[x1, z1], [x1, z0]], [1, 0, 0]]]) {
        const [p, q] = pts, L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 2.4)); if (!kerbs.includes(side)) { P.poly('stucco', [[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], .15, q[1]], [p[0], .15, p[1]]], null, C('#b9ab93'), n); continue; }
        for (let i = 0; i < m; i++) { const u = (i + .5) / m, x = lerp(p[0], q[0], u) - n[0] * .06, z = lerp(p[1], q[1], u) - n[2] * .06; P.box('stucco', C('#cdc3b0').multiplyScalar(.85 + noise(i * .7, x0) * .25), x, .072, z, n[0] ? .2 : L / m - .012, .17, n[0] ? L / m - .012 : .2); }
      }
    }
    for (const k of ['asphalt', 'concrete', 'stucco']) { const m = P.mesh(k, 'Street'); m.castShadow = false; S.add(m); }
    // paint and blown sand: thin sheets over the road, with an alpha of their own in the vertices
    const sheet = (name, mat, L, order) => { const p = [], u = [], c = []; for (const { q, a, col, k } of L) for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); u.push(q[i][0] / k + q[i][2] * .013, q[i][2] / k); c.push(col.r, col.g, col.b, a[i]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3)); const m = new T.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.renderOrder = order; m.userData.noContact = true; S.add(m); };
    const flat = (x0, x1, z0, z1, y, col, k, a) => ({ q: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], a, col, k }), M = [], D = [], yel = C('#d9a63c'), wht = C('#e9e4d6'), snd = C('#c39f73');
    const lift = z => (z > 80 ? H(0, z) : 0) + .032;
    for (let z = -44; z < 260; z += 4) if (!crossing(z + 2, 2.6)) for (const x of [-.14, .14]) { const q = flat(x - .05, x + .05, z, z + 4, 0, yel, 2.2, Array(4).fill(z < 40 ? .45 : .75)); q.q.forEach(p => { p[1] = lift(p[2]); }); M.push(q); }
    for (const [z, s] of [[CROSS[0][1] + 1.4, -1], [CROSS[1][0] - 1.6, 1], [CROSS[1][1] + 1.4, -1]]) { M.push(flat(s > 0 ? .5 : -6.8, s > 0 ? 6.8 : -.5, z, z + .4, .032, wht, 2.2, Array(4).fill(.7))); }
    for (const z of [CROSS[1][0] - 3.6, CROSS[1][1] + 2]) for (const e of [0, 1.9]) M.push(flat(-6.7, 6.7, z + e, z + e + .16, .032, wht, 2.2, Array(4).fill(.6)));
    for (const s of [-1, 1]) for (const e of [KERB + 1.2, KERB + 3.1]) M.push(flat(s > 0 ? e : -e - .16, s > 0 ? e + .16 : -e, CROSS[1][0] + .4, CROSS[1][1] - .4, .032, wht, 2.2, Array(4).fill(.6)));
    // sand blown against the kerbs, off the plain and over the side streets
    const calm = v => Math.min(...CROSS.map(c => sm(0, 9, Math.max(c[0] - v, v - c[1], 0)))), blow = (q, a, k = 5.3) => { q.a = a; q.k = k; q.q.forEach(p => { p[1] = Math.max(0, p[2] > 80 ? H(0, p[2]) : Math.abs(p[0]) > 80 ? H(p[0], p[2]) : 0) + .03; }); D.push(q); };
    for (let z = CROSS[0][1]; z < 1500; z += z < 90 ? 6 : 30) { const l = z < 90 ? 6 : 30, out = z > 74 ? 1 : .55; if (crossing(z + 3)) continue; for (const s of [-1, 1]) { const w = v => 1.4 + noise(v * .1, s + 3) * 2.6, x = out === 1 ? 1.4 : 0, q = flat(s > 0 ? KERB : -KERB - x, s > 0 ? KERB + x : -KERB, z, z + l, 0, snd, 5.3, null), i = s > 0 ? [0, 3] : [1, 2], a = Array(4).fill(0); [z + l, z].forEach((v, j) => { q.q[i[j]][0] = s * (KERB - w(v)); a[s > 0 ? 1 + j : 3 * j] = out * calm(v); }); blow(q, a); } }
    for (const [c0, c1] of CROSS) for (const s of [-1, 1]) for (let x = 8; x < REACH; x += 6) for (const [z0, z1, a] of [[c0 - .8, c0 + 2.6, [0, 0, 1, 1]], [c1 - 2.6, c1 + .8, [1, 1, 0, 0]], [c0, c1, Array(4).fill(sm(24, 90, x) * .8)]]) if (x > 40 || a[0] === a[2]) { const e = v => a[0] === a[2] ? sm(20, 90, v) * .8 : sm(38, 56, v), [l, r] = s > 0 ? [e(x), e(x + 6)] : [e(x + 6), e(x)]; blow(flat(s > 0 ? x : -x - 6, s > 0 ? x + 6 : -x, z0, z1, 0, snd, 5.3, null), a[0] === a[2] ? [l, r, r, l] : [a[0] * l, a[1] * r, a[2] * r, a[3] * l]); }
    for (let x = -36; x < 36; x += 6) blow(flat(x, x + 6, YARD[1] - 2, YARD[1] + 6, 0, snd, 5.3, null), [0, 0, 1, 1]); for (const s of [-1, 1]) for (let z = YARD[1]; z < YARD[2]; z += 6) blow(flat(s > 0 ? 25 : -33, s > 0 ? 33 : -25, z, z + 6, 0, snd, 5.3, null), s > 0 ? [0, 1, 1, 0] : [1, 0, 0, 1]);
    for (const s of [-1, 1]) for (let z = CROSS[0][1]; z < SOUTH - 5; z += 5) { if (crossing(z + 2, 3)) continue; const f = flat(s > 0 ? FRONT - 1.5 : -FRONT, s > 0 ? FRONT : -FRONT + 1.5, z, z + 5, .156, snd, 3.1, null), k0 = .55 * calm(z), k1 = .55 * calm(z + 5); f.a = s > 0 ? [0, k1, k0, 0] : [k1, 0, 0, k0]; D.push(f); }
    sheet('Road paint', MARK, M, 1); sheet('Blown sand', DUST, D, 2);
  }

  // ------------------------------------------------------------------ small things. (k: the still kit, already at the prop's place; o: its options; R: its own random numbers)
  const pump = (k, s) => { k.push(s * 1.5, .16, 0); k.box('paint', '#e3dcc8', 0, 0, 0, .62, 1.25, .5); k.box('paint', '#8d2f2a', 0, 1.25, 0, .66, .42, .54); k.box('glass', '#26302f', 0, 1.32, .275, .46, .26, .01); k.box('metal', '#8a8d8c', 0, .55, .26, .4, .3, .02); k.rod('matte', '#1b1b1c', [.34, 1, .1], [.5, .35, .15], .022, 5); k.rod('matte', '#1b1b1c', [.5, .35, .15], [.36, .8, .22], .022, 5); k.box('metal', '#76797a', .36, .75, .2, .06, .24, .1); k.pop(); };
  const SMALL = {
    // a tall lamp whose arm bends out over the road (+z)
    lamp(k, o) { const c = '#b4b8b2', h = 8.4; k.push(0, 0, 0, o.dir || 0, 1, o.lean || 0); k.cyl('metal', c, 0, 0, 0, .42, .3, 10); k.rod('paint', c, [0, .2, 0], [0, h, 0], .085, 8); let was = [0, h - .1, 0]; for (let i = 1; i <= 5; i++) { const u = i / 5, p = [0, h - .1 + Math.sin(u * 1.5) * .95, u * 2.3]; k.rod('paint', c, was, p, .045, 6); was = p; } k.box('paint', '#c9ccc6', 0, was[1] - .07, was[2] + .3, .3, .14, .72); k.box('paint', '#e4e2d4', 0, was[1] - .11, was[2] + .36, .22, .05, .46); k.pop(); },
    mailbox(k, o) { k.mailbox(0, 0, 0, o.col || '#7f8f6c'); }, newsbox(k, o) { k.newsbox(0, 0, 0, o.col); }, bikerack(k) { k.bikeRack(0, 0, 0, 3); },
    // a bicycle hung from a bracket as a shop sign
    hangingbike(k) { k.push(0, 0, 1.1); k.bike(0, 0, 0, '#a3352c', 0); k.rod('metal', '#3a3835', [0, 1.7, -1.1], [0, 1.7, .5], .025); k.rod('metal', '#3a3835', [0, 2.5, -1.1], [0, 1.7, .5], .02); k.rod('metal', '#3a3835', [0, 1.7, 0], [0, .95, -.1], .01); k.pop(); },
    stopsign(k, o) { k.push(0, 0, 0, o.dir || 0, 1, 0, o.lean || 0); k.box('metal', '#8b9091', 0, 0, 0, .06, 2.75, .03); k.push(0, 2.35, .03); k.cyl('metal', '#858b8b', 0, 0, -.006, .4, .008, 8, PI / 2); k.cyl('paint', '#e6e2d8', 0, 0, 0, .4, .016, 8, PI / 2); k.cyl('paint', '#a3281f', 0, 0, .008, .365, .016, 8, PI / 2); for (const [x, w] of [[-.19, .09], [-.065, .09], [.065, .09], [.19, .09]]) { k.box('paint', '#ece8de', x, -.09, .03, w * .34, .18, .004); if (x !== -.065) k.box('paint', '#ece8de', x, .06, .03, w, .03, .004); if (x !== .19) k.box('paint', '#ece8de', x, x === -.065 ? .06 : -.09, .03, w, .03, .004); } k.pop(); k.pop(); },
    speedsign(k, o) { k.box('metal', '#8b9091', 0, 0, 0, .06, 2.6, .03); k.box('paint', '#e9e6dc', 0, 1.75, .03, .6, .75, .012); for (const x of [-.13, .13]) { k.box('paint', '#1d1d1d', x, 1.85, .038, .05, .32, .004); k.box('paint', '#1d1d1d', x, 2.14, .038, .16, .04, .004); k.box('paint', '#1d1d1d', x, 1.85, .038, .16, .04, .004); } k.box('paint', '#1d1d1d', 0, 2.32, .038, .42, .05, .004); },
    hydrant(k, o) { k.hydrant(0, 0, o.col || '#c49a2e'); }, bench(k, o) { o.tipped ? (k.push(0, .28, 0, 0, 1, -1.5), k.bench(0, 0), k.pop()) : k.bench(0, 0); }, meter(k) { k.meter(0, 0); }, sandwich(k) { k.sandwich(0, 0, 0, '#5d3a2a'); },
    bin(k, o) { o.tipped ? (k.push(0, .3, 0, 0, 1, 1.52), k.bin(0, 0, '#4c5a4d'), k.pop()) : k.bin(0, 0, '#4c5a4d'); },
    barrel(k, o, R) { k.cyl('matte', '#7a5638', 0, 0, 0, .29, .28, 12, 0, 0, [1.12, 1.12]); k.cyl('matte', '#7a5638', 0, .28, 0, .325, .3, 12); k.cyl('matte', '#73502f', 0, .58, 0, .325, .26, 12, 0, 0, [.88, .88]); for (const y of [.1, .33, .56, .78]) k.cyl('metal', '#4a4642', 0, y, 0, y === .1 || y > .7 ? .312 : .336, .035, 12); if (o.plant) for (let i = 0; i < 16; i++) { const a = i * 2.4, l = .25 + R() * .4; k.rod('matte', ['#6d8a5c', '#7f9a68', '#5b7a52'][i % 3], [0, .8, 0], [Math.cos(a) * l * .8, .95 + R() * .5, Math.sin(a) * l * .8], .028, 4); } else k.cyl('matte', '#3a2a1e', 0, .82, 0, .27, .012, 12); },
    icebox(k, o) { k.box('paint', '#dfe3df', 0, .1, 0, 1.9, 1.75, .85); k.box('metal', '#8f9594', 0, 0, 0, 1.8, .1, .75); for (const s of [-.47, .47]) { k.box('paint', '#f0f1ec', s, .22, .43, .88, 1.2, .04); k.box('metal', '#7c8281', s * .2, .7, .47, .04, .3, .04); } k.box('paint', '#3f7a94', 0, 1.48, .435, 1.84, .32, .02); },
    vending(k, o) { const c = o.col || '#35627a'; k.box('paint', c, 0, .06, 0, .95, 1.78, .75); k.box('paint', '#e8e2d0', 0, .95, .38, .78, .72, .015); k.box('glass', '#2b3436', -.12, .35, .38, .5, .5, .015); k.box('metal', '#9a9d9b', .3, .35, .385, .16, .5, .02); k.box('matte', '#17181a', -.12, .13, .38, .5, .14, .02); },
    phone(k) { k.box('metal', '#767b7c', 0, 0, 0, .12, 1.2, .12); k.box('metal', '#8e9494', 0, 1.1, -.12, .62, .8, .05); for (const s of [-1, 1]) k.box('metal', '#8e9494', s * .3, 1.1, .06, .03, .8, .36); k.box('metal', '#8e9494', 0, 1.88, .04, .66, .08, .42); k.box('paint', '#23272a', 0, 1.25, -.02, .26, .44, .14); k.box('paint', '#101214', -.07, 1.35, .07, .06, .24, .05); },
    crates(k, o, R) { const n = o.n || 6; for (let i = 0; i < n; i++) k.crate((i % 3 - 1) * .82 + (R() - .5) * .1, i > 2 ? .02 : (R() - .5) * .2, (R() - .5) * .3, .5, ['#a98457', '#8f6c45', '#b8966a'][i % 3], i > 2 ? .5 : 0); },
    sacks(k, o, R) { for (let l = 0; l < 4; l++) for (let i = 0; i < 3 - (l > 2); i++) { k.push((i - 1) * .56 + (l > 2 ? .28 : 0) + (R() - .5) * .06, l * .17, 0, (R() - .5) * .16 + (l % 2) * PI); k.ball('matte', ['#cbb78f', '#d8c8a4', '#bfa87d'][(i + l) % 3], 0, 0, 0, .3, .32); k.box('matte', '#cbb78f', 0, .02, 0, .5, .15, .72); k.pop(); } },
    tyres(k, o, R) { for (let s = 0; s < 3; s++) for (let i = 0; i < 5 - s; i++) { k.push(s * .72, i * .2, (s % 2) * .3 + (R() - .5) * .08); k.cyl('matte', '#1f1f20', 0, 0, 0, .33, .19, 14); k.cyl('matte', '#0c0c0d', 0, .188, 0, .19, .006, 12); k.pop(); } },
    propane(k) { k.cyl('paint', '#e4e2d8', 0, 1.05, -1.4, .5, 2.8, 16, PI / 2); for (const s of [-1, 1]) { k.ball('paint', '#e4e2d8', 0, .55, s * 1.4, .5); k.box('matte', '#a89c88', 0, 0, s * .9, .8, .62, .24); } k.cyl('metal', '#7d8180', 0, 1.5, 0, .13, .2, 8); },
    pumps(k) { k.box('matte', '#c3b8a4', 0, 0, 0, 4.6, .16, 1.2); pump(k, -1); pump(k, 1); for (const s of [-1, 1]) k.cyl('metal', '#c9c3b2', s * 1.9, .16, -.02, .07, 4.0, 8); k.box('paint', '#e6dfcc', 0, 4.1, -.6, 6.4, .34, 5.2); k.box('paint', '#8d2f2a', 0, 4.2, 2.012, 6.42, .12, .02); for (const s of [-1, 1]) k.box('paint', '#8d2f2a', s * 3.21, 4.2, -.6, .02, .12, 5.2); },
    watertower(k) { const h = 18, legs = 6, r = 4.1; for (let i = 0; i < legs; i++) { const a = i / legs * PI * 2, b = (i + 1) / legs * PI * 2, p = (a, y, k = 1) => [Math.cos(a) * lerp(r * 1.25, r * .95, y / h) * k, y, Math.sin(a) * lerp(r * 1.25, r * .95, y / h) * k]; k.rod('metal', '#aeb2ab', p(a, 0), p(a, h), .17, 8); for (const [y0, y1] of [[.4, 6], [6, 12], [12, 17.6]]) { k.rod('metal', '#9da19a', p(a, y0), p(b, y1), .035, 4); k.rod('metal', '#9da19a', p(b, y0), p(a, y1), .035, 4); k.rod('metal', '#9da19a', p(a, y1), p(b, y1), .07, 5); } } k.cyl('metal', '#a4a89f', 0, 0, 0, .5, h, 12); k.cyl('paint', '#cfd2c6', 0, h, 0, 4.6, 6, 28); k.cone('paint', '#c2c5b8', 0, h + 6, 0, 4.75, 2, 28); k.add('paint', 'cyl28', '#bfc2b6', 0, h - 1.5, 0, 5, 1.5, 5, 0, 0, 0, 1, [1.84, 1.84]); k.cyl('metal', '#8f948c', 0, h + .1, 0, 5.3, .08, 28); for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2, b = (i + 1) / 28 * PI * 2; k.rod('metal', '#8f948c', [Math.cos(a) * 5.2, h, Math.sin(a) * 5.2], [Math.cos(a) * 5.2, h + 1.1, Math.sin(a) * 5.2], .025, 4); k.rod('metal', '#8f948c', [Math.cos(a) * 5.2, h + 1.1, Math.sin(a) * 5.2], [Math.cos(b) * 5.2, h + 1.1, Math.sin(b) * 5.2], .03, 4); } k.rod('metal', '#8f948c', [4.7, 0, .3], [4.7, h + 6, .3], .04, 4); k.rod('metal', '#8f948c', [4.7, 0, -.3], [4.7, h + 6, -.3], .04, 4); },
    windmill(k) { const h = 9; for (const a of [-1, 1]) for (const b of [-1, 1]) k.rod('metal', '#9a9c94', [a * 1.1, 0, b * 1.1], [a * .12, h, b * .12], .05, 5); for (const y of [2, 4, 6]) { const q = lerp(1.1, .12, y / h); for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) k.rod('metal', '#9a9c94', [a * q, y, b * q], [c * q, y, d * q], .03, 4); } k.push(0, h + .2, .3); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; k.push(Math.cos(a) * .95, Math.sin(a) * .95, 0, 0, 1, 0, a - PI / 2); k.box('metal', '#b4b7ae', 0, -.55, 0, .24, 1.1, .02, .35); k.pop(); } k.rod('metal', '#8d9088', [0, 0, 0], [0, 0, -1.9], .04, 5); k.box('metal', '#a8543f', 0, -.35, -2.1, .02, .75, 1); k.pop(); k.cyl('metal', '#a7a99f', 3.2, 0, 1, 1.6, .7, 18); k.cyl('glass', '#33484c', 3.2, .6, 1, 1.52, .02, 18); },
    fence(k, o, R) { const n = Math.round((o.len || 10) / .125); for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * (o.len || 10), h = 1.5 + R() * .5; k.rod('matte', ['#8b7355', '#9c8566', '#77614a', '#a38f72'][R() * 4 | 0], [x, 0, (R() - .5) * .04], [x + (R() - .5) * .07, h, (R() - .5) * .07], .035 + R() * .022, 5); } for (const y of [.5, 1.3]) k.rod('matte', '#6d5842', [-(o.len || 10) / 2, y, -.07], [(o.len || 10) / 2, y, -.07], .03, 5); },
    yucca(k, o, R) { k.cyl('matte', '#7b6a50', 0, 0, 0, .1, .35, 7); for (let i = 0; i < 46; i++) { const a = i * 2.4, e = .1 + R() * 1.25, l = .75 + R() * .3; k.add('matte', 'cone4', ['#8a9a6c', '#7a8c60', '#a0a677'][i % 3], 0, .32, 0, .05, l, .02, PI / 2 - e, a, 0); } k.cyl('matte', '#9a8a62', 0, .4, 0, .02, 1.7, 5); for (let i = 0; i < 20; i++) k.ball('matte', '#e3d9b8', (R() - .5) * .22, 1.35 + i * .038, (R() - .5) * .22, .045); },
    litter(k, o, R) { const n = o.n || 40, r = o.r || 10; for (let i = 0; i < n; i++) { const a = R() * 6.3, d = Math.sqrt(R()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d, s = R(); if (s < .3) k.add('decal', 'quad', ['#e8e4d8', '#d9d4c6', '#cfc8b4'][i % 3], x, .045, z, .25, 1, .32, .04, R() * 6, .03); else if (s < .55) k.box('matte', ['#8a6545', '#6d4e35', '#a58a66'][i % 3], x, .03, z, .3 + R() * 1.1, .035, .08 + R() * .08, R() * 6.3); else k.rock('matte', ['#a98c6c', '#c2a583', '#8c6a50', '#9b5e49'][i % 4], x, 0, z, .08 + R() ** 3 * .42, .06 + R() ** 3 * .24, .08 + R() ** 3 * .36, R() * 6.3); } },
  };

  // Poles: a leaning timber, crossarms, insulators; wires sag between them.
  const armY = (o, i) => (o.h || 9.4) - .45 - i * 1.0, armsOf = o => o.arms || 2, WX = [-1.05, -.55, .55, 1.05];
  const poleAt = (e, y, x, h) => { const o = e.options || {}, l = o.lean || 0, a = o.dir || 0, m = new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeRotationX(l)).multiply(new T.Matrix4().makeRotationY(-a)); if (o.broken && h > o.broken * 5) { const b = o.broken * 5, q = new T.Matrix4().makeTranslation(0, b, 0).multiply(new T.Matrix4().makeRotationY(a)).multiply(new T.Matrix4().makeRotationX(1.95)).multiply(new T.Matrix4().makeRotationY(-a)).multiply(new T.Matrix4().makeTranslation(0, -b, 0)); m.multiply(q); } return new T.Vector3(x, h, 0).applyMatrix4(m).add(new T.Vector3(e.x, y, e.z)); };
  function pole(P, e, y) {
    const o = e.options || {}, h = o.h || 9.4, wood = C('#6b5340'), at = (x, q) => poleAt(e, y, x, q).toArray(), snap = o.broken ? o.broken * 5 : 0, seg = snap ? [[0, snap], [snap + .001, h]] : [[0, h]];
    for (const [a, b] of seg) for (let i = 0; i < 4; i++) { const p = lerp(a, b, i / 4), q = lerp(a, b, (i + 1) / 4), r = v => lerp(.17, .11, v / h); P.rod('wood', wood.clone().multiplyScalar(.9 + noise(e.z, i) * .25), at(0, p), at(0, q), r(p), 8, r(q)); }
    if (snap) for (let i = 0; i < 7; i++) { const p = at(0, snap), a = i * .9; P.rod('wood', C('#b08c62'), [p[0] + Math.cos(a) * .08, p[1] - .15, p[2] + Math.sin(a) * .08], [p[0] + Math.cos(a) * .13, p[1] + .2 + noise(i, 3) * .4, p[2] + Math.sin(a) * .13], .03, 4, .004); }
    for (let i = 0; i < armsOf(o); i++) { const v = armY(o, i); P.rod('wood', wood.clone().multiplyScalar(.85), at(-1.25, v), at(1.25, v), .06, 5); for (const s of [-1, 1]) P.rod('steel', C('#6d6a64'), at(s * .7, v), at(0, v - .55), .018, 4); for (const x of WX) P.rod('paint', C('#7d9a8c'), at(x, v + .05), at(x, v + .2), .05, 6, .035); }
    if (o.box && !snap) { P.rod('paint', C('#9aa09c'), at(.42, h - 3.5), at(.42, h - 2.45), .27, 12); P.rod('steel', C('#77706a'), at(0, h - 3), at(.4, h - 3), .04, 5); for (const x of [.3, .52]) P.rod('paint', C('#7a4a38'), at(x, h - 2.45), at(x, h - 2.2), .035, 5); }
  }
  const sagged = (P, a, b, drop, r = .013, c = C('#2a2826')) => { const n = 14, pt = i => { const u = i / n; return [lerp(a.x, b.x, u), Math.max(.06, lerp(a.y, b.y, u) - drop * 4 * u * (1 - u)), lerp(a.z, b.z, u)]; }; for (let i = 0; i < n; i++) P.rod('paint', c, pt(i), pt(i + 1), r, 3); };

  // ------------------------------------------------------------------ the layout: the default, the preset over it, then the caller's own changes
  const patch = (base, over, bad) => {
    const L = new Map(base.map(e => [e.id, e]));
    for (const e of over || []) { if (!e || typeof e !== 'object' || !e.id) { bad(e, 'has no id'); continue; } const was = L.get(e.id); if (e.remove) { L.delete(e.id); continue; } const { remove, ...n } = e; L.set(e.id, was ? { ...was, ...n, options: { ...was.options, ...n.options } } : n); }
    return [...L.values()];
  };
  function layout(over = {}, bad = () => {}) {
    const name = over.preset || 'intact', P = PUENTE.PRESETS[name]; if (!P) bad({ id: 'preset' }, `"${name}" is not one of ${Object.keys(PUENTE.PRESETS).join(', ')}`);
    const slots = {}; for (const [k, s] of [...Object.entries(PUENTE.LAYOUT.slots), ...Object.entries(over.slots || {})]) slots[k] = { figure: null, ...slots[k], ...s };
    if (over.cast) { const M = PUENTE.MOMENTS?.[over.cast]; if (!M) bad({ id: 'cast' }, `"${over.cast}" is not one of ${Object.keys(PUENTE.MOMENTS || {}).join(', ')}`); for (const [k, s] of Object.entries(M || {})) if (!slots[k]?.figure) slots[k] = { figure: null, ...slots[k], ...s, ...over.slots?.[k] }; }
    return { props: patch(patch(PUENTE.LAYOUT.props, P?.props, bad), over.props, bad), slots };
  }

  // ------------------------------------------------------------------ cameras: the same ones for every preset
  const VIEWS = {
    main: { p: [2.4, 3.1, 33.5], t: [-.9, 4.3, -20], fov: 50 },       // 64f: from under the traffic light to Smith Motors
    lab: { p: [5.5, 2.4, -49], t: [-1.2, 6.6, -80], fov: 56 },        // the showroom from First Street
    south: { p: [-3.4, 4.2, -66], t: [1.6, 3.4, -20], fov: 50 },      // 64e: from the showroom down Main Street
    sign: { p: [-7, 21, -97], t: [.5, 4, -40], fov: 50 },             // t3: over the roof, past the star
    diner: { p: [1.6, 1.9, -50.5], t: [14.6, 3.2, -33], fov: 56 },    // the diner's corner
    crossing: { p: [15.6, 2, 33.4], t: [-14, 3.6, 17.5], fov: 52 },   // 63x: west across Main Street
    entrance: { p: [-3.4, 2, 96], t: [3.4, 5, 40], fov: 50 },         // mculocationscout 011: coming into town
    roofs: { p: [13, 24, 84], t: [-1, 0, -8], fov: 46 },              // 64g: over the filling station
    street: { p: [6.4, 5.2, -38], t: [-3.4, 1.6, -6], fov: 58 },      // 64i: from the diner down the block
    phone: { p: [1.8, 2.7, 28], t: [-.6, 7, -20], fov: 58 },
    // the moment 'stand' (scenes/puenteantiguo-cast.js): behind Thor, the same on a tall screen, over the Destroyer's shoulder, the friends up the street
    stand: { p: [5.7, 3, -11.6], t: [.7, 1.5, 5], fov: 56 }, standTall: { p: [2.6, 3, -13], t: [-1.06, 1.8, 5], fov: 62 }, shoulder: { p: [3.6, 4.6, 12.6], t: [-.2, 1.3, -7], fov: 56 }, friends: { p: [.2, 2.2, -13.6], t: [4, 1.2, -20.5], fov: 58 },
  };

  const EVENT = { preset: 'heavy', cast: 'stand' };   // what the site shows, when no page has set PUENTE_LAYOUT
  async function build(S) {
    S.key = 'puenteantiguo'; const q = new URLSearchParams(location.search), lite = innerWidth < 760, tall = innerWidth < innerHeight * .8, pause = SC._h.pause, still = 4;
    const bad = (e, why) => console.error(`puenteantiguo: ${e && e.id ? '"' + e.id + '"' : 'an entry'} ${why}. It was left out.`);
    S.shadowSpan = 58; LOOK.start(S, 'puenteantiguo', { size: 220 });   // its hour and weather: the row in core/look.js
    const { props, slots } = layout(window.PUENTE_LAYOUT || EVENT, bad), box = [], winds = []; S.layout = { props, slots };
    land(S, lite); await pause(); streets(S, lite); await pause();

    const B = PUENTE.builder(S, 11, ground), P = B.P, k = STK.kit(S, { seed: 616 }), fleet = CARS.of(S), air = PUENTE.air(S, still), SET = PUENTE.set(B, P, ground), trees = [], ids = new Map(props.map(e => [e.id, e])), sun = new T.Vector3().subVectors(S.sunLight.position, S.sunLight.target.position).normalize();
    const level = e => e.y ?? ground(e.x, e.z);
    const TYPES = {
      building(e) { const o = e.options || {}; B.building(e, (e.y ?? H(e.x, e.z)) + .08); box.push([e.x, e.z, Math.hypot(o.w || 10, o.d || 14) * .62, Math.sin(e.ry || 0), Math.cos(e.ry || 0), (o.w || 10) / 2, o.d || 14]); },
      church(e) { const o = e.options || {}, s = Math.sin(e.ry || 0), c = Math.cos(e.ry || 0), y = level(e) + .08, common = { style: 'adobe', col: o.col, trim: '#5a4030', damage: o.damage, hit: o.hit, burnt: o.burnt, windows: o.windows }, at = (x, z) => ({ x: e.x + c * x + s * z, z: e.z - s * x + c * z, ry: e.ry });
        B.building({ id: e.id + '-nave', ...at(0, 0), options: { ...common, w: 10, d: 24, h: 8, parapet: 'gable', bays: [{ k: 'door', w: 2, y1: 3 }], sides: 4, vigas: true } }, y); for (const t of [-1, 1]) B.building({ id: e.id + '-tower' + t, ...at(t * 6.4, .7), options: { ...common, w: 3.2, d: 3.4, h: t < 0 ? 11.5 : 9.4, storeys: 2, upper: 1, bays: [], sides: 1 } }, y);
        const m = at(0, -.3); P.rod('wood', C('#4b3626'), [m.x, y + 7.7, m.z], [m.x, y + 9.7, m.z], .07, 6); P.rod('wood', C('#4b3626'), [m.x - c * .55, y + 9.1, m.z + s * .55], [m.x + c * .55, y + 9.1, m.z - s * .55], .06, 6); box.push([e.x, e.z, 17, s, c, 8, 24]); },
      vehicle(e) {
        const o = { kind: 'sedan', pose: 'wheels', wreck: 0, burnt: 0, dirt: .6, ...e.options }, name = o.kind; if (CARS.kind(name) === 'sedan' && !['sedan', 'taxi', 'police'].includes(name)) return bad(e, `is a vehicle of an unknown kind "${name}"`);
        const s = CARS.SHAPE[CARS.kind(name)], y = level(e), up = { wheels: 0, side: PI / 2, roof: PI }[o.pose]; if (up == null) return bad(e, `has an unknown pose "${o.pose}" (wheels, side, roof)`);
        const sq = 1 - o.wreck * .3 * Math.min(1, s.crush), R = B_rng(e.id), M = new T.Matrix4().makeRotationY(e.ry || 0).setPosition(e.x, y, e.z), lie = new T.Matrix4();
        if (o.pose === 'roof') lie.makeRotationFromEuler(new T.Euler(.045 * (R() < .5 ? -1 : 1), 0, PI + (R() - .5) * .12)).setPosition(0, s.H * sq - .1, 0); else if (o.pose === 'side') lie.makeRotationZ(PI / 2 - .07).setPosition(s.H * .5, s.W / 2 - .03, 0); else if (o.wreck > .5) lie.makeRotationFromEuler(new T.Euler((R() - .5) * .04, 0, (R() - .5) * .06)).setPosition(0, -.05 * o.wreck, 0);
        if (o.tilt) lie.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...o.tilt))); M.multiply(lie); if (e.scale) M.scale(new T.Vector3().setScalar(e.scale));
        fleet.add(name, { m: M, col: o.col, col2: o.col2, wreck: o.wreck, burnt: o.burnt, dirt: o.dirt, doors: o.doors, lit: 0, seed: seedOf(e.id) % 1000 / 1000 }); if (o.wreck > .4) { k.push(e.x, y, e.z); k.small(); k.shards(0, 0, 2.6, 50 * o.wreck | 0, '#b7cdca'); for (let i = 0; i < 9 * o.wreck; i++) k.box('metal', '#5c5f5f', (R() - .5) * 5, .03, (R() - .5) * 5, .12 + R() * .4, .02, .06 + R() * .14, R() * 6); k.big(); k.pop(); }
      },
      pole(e) { const o = e.options || {}; pole(P, e, level(e)); if (o.to) { const n = ids.get(o.to); if (!n) return bad(e, `sends its wires to "${o.to}", which is not there`); if (n.type !== 'pole') return bad(e, `sends its wires to "${o.to}", which is not a pole`); const len = Math.hypot(n.x - e.x, n.z - e.z), no = n.options || {}; for (let i = 0; i < Math.min(armsOf(o), armsOf(no)); i++) for (const x of WX) sagged(P, poleAt(e, level(e), x, armY(o, i) + .2), poleAt(n, level(n), x, armY(no, i) + .2), len * (.021 + noise(e.z + x * 3, i) * .008)); } },
      wire(e) { const o = e.options, a = new T.Vector3(e.x, level(e) + (o.h || 8), e.z), b = new T.Vector3(o.to[0], (o.h2 ?? 6), o.to[1]); sagged(P, a, b, a.distanceTo(b) * .035, .016); },
      tree(e) { const h = e.options?.h || 9; trees.push({ x: e.x, z: e.z, y: level(e), h, r: h * .42, kind: 'oak', lod: 1, col: ['#75834c', '#808c55', '#6b7a49'][seedOf(e.id) % 3], bark: '#8d8270' }); },
      scorch(e) { const r = e.options?.r || 3, y = level(e), R = B_rng(e.id), n = 28; for (const [k2, a] of [[1, .5], [.72, .8]]) { const pts = []; for (let i = 0; i < n; i++) { const t = i / n * PI * 2, q = r * k2 * (.72 + noise(Math.cos(t) * 2.2 + e.x, Math.sin(t) * 2.2 + e.z, k2) * .55); pts.push([e.x + Math.cos(t) * q, 0, e.z + Math.sin(t) * q, a]); } SCORCH.push({ c: [e.x, y + .006 + SCORCH.length * .0006, e.z], pts }); } },
    };
    for (const k in SET) TYPES[k] = e => { SET[k](e, level(e) + (k === 'lab' ? .02 : 0)); if (k === 'lab') box.push([e.x, e.z + 10, 27, 0, 1, 20, 30]); };
    TYPES.mountains = e => { const o = { w: 9, h: 4, text: '', ...e.options }, y = level(e), g = new T.Mesh(new T.PlaneGeometry(o.w, o.h), std('#fff', .7, 0, { map: PUENTE.mountains(o) })); g.name = 'Painted hoarding'; g.position.set(e.x, y + o.h / 2, e.z).add(new T.Vector3(Math.sin(e.ry || 0), 0, Math.cos(e.ry || 0)).multiplyScalar(.1)); g.rotation.y = e.ry || 0; g.receiveShadow = true; g.userData.noContact = true; S.add(g);
      P.at(e.x, y, e.z, e.ry || 0); const c = C('#c9c4b2'); for (const s of [-1, 1]) { P.box('paint', c, s * (o.w / 2 + .08), o.h / 2, .06, .16, o.h + .32, .2); P.box('paint', c, 0, o.h / 2 + s * (o.h / 2 + .08), .06, o.w, .16, .2); } P.box('paint', C('#8b8878'), 0, o.h / 2, 0, o.w, o.h, .1); for (const q of [-.3, .3]) { P.rod('steel', C('#5b5c56'), [q * o.w, -.12, .1], [q * o.w, -.35, .75], .025, 5); P.box('steel', C('#4b4c48'), q * o.w, -.34, .8, .34, .12, .16); } P.pop(); };
    TYPES.whirlwind = e => { winds.push([e, level(e)]); };
    const SCORCH = [], B_rng = id => rng(seedOf(id)); let n = 0;
    for (const e of props) {
      try {
        if (![e.x, e.z].every(Number.isFinite)) { bad(e, 'has no place: x and z must be numbers'); continue; }
        if (Object.hasOwn(TYPES, e.type)) TYPES[e.type](e);
        else if (air.types.includes(e.type)) air.add(e.type, e.id, [e.x, level(e), e.z], { ...e.options, scale: (e.options?.scale ?? 1) * (e.scale || 1) });
        else if (Object.hasOwn(SMALL, e.type)) { const h = level(e); k.push(e.x, h, e.z, e.ry || 0, e.scale || 1); try { SMALL[e.type](k, e.options || {}, B_rng(e.id)); } finally { k.pop(); } }
        else bad(e, `has an unknown type "${e.type}"`);
      } catch (x) { bad(e, 'could not be built (' + x.message + ')'); }
      if (++n % 4 === 0) await pause();
    }
    B.finish('Town'); k.finish('Street things'); if (trees.length) K.nature.plant(S, trees, { eye: [0, -20] }); await pause();
    if (SCORCH.length) { const p = [], c = [], g = new T.BufferGeometry(); for (const s of SCORCH) for (let i = 0; i < s.pts.length; i++) { const a = s.pts[i], b = s.pts[(i + 1) % s.pts.length]; p.push(...s.c, b[0], s.c[1], b[2], a[0], s.c[1], a[2]); c.push(.07, .06, .05, a[3], .07, .06, .05, 0, .07, .06, .05, 0); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.computeVertexNormals(); const m = new T.Mesh(g, std('#fff', 1, 0, { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })); m.name = 'Scorched ground'; m.receiveShadow = true; m.renderOrder = 3; m.userData.noContact = true; S.add(m); }
    brush(S, lite, (x, z) => box.some(b => { const dx = x - b[0], dz = z - b[1]; if (dx * dx + dz * dz > b[2] * b[2] * 4) return false; const u = dx * b[4] - dz * b[3], v = dx * b[3] + dz * b[4]; return Math.abs(u) < b[5] + .5 && v < 1.2 && v > -b[6] - .5; })); await pause();
    S.air = air.finish(sun);
    for (const [e, y] of winds) EFFECTS.wind(S, { form: 'tornado', ...e.options, position: [e.x, y, e.z] });

    // the slots
    S.slots = {}; for (const [name, s] of Object.entries(slots)) {
      if (![s.x, s.z].every(Number.isFinite)) { bad({ id: name }, 'is a slot with no place: x and z must be numbers'); continue; }
      if (!s.figure) continue; let f; try { f = await s.figure(s, name, S); } catch (x) { bad({ id: name }, 'has a figure that failed (' + x.message + ')'); continue; }
      if (!f || !f.isObject3D) { bad({ id: name }, 'has a figure that is not a THREE.Object3D'); continue; }
      const g = new T.Group(); g.name = 'Slot ' + name; g.position.set(s.x, s.y ?? ground(s.x, s.z), s.z); g.rotation.y = s.ry || 0; g.scale.setScalar(s.scale || 1); g.add(f); if (!f.rig) g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); S.add(g); S.slots[name] = g;
    }

    S.near = .25; S.far = 14000; S.camPlanned = true; S.swing = 0; S.still = still; S.maxPolar = PI * .56; S.camFloor = .5; S.solid = () => 0;
    const stand = (window.PUENTE_LAYOUT || EVENT).cast === 'stand', v = VIEWS[q.get('view')] ? q.get('view') : stand ? tall ? 'standTall' : 'stand' : tall ? 'phone' : 'main', c = VIEWS[v]; const near = { stand: 11, standTall: 11, main: 13, phone: 13, south: 16, crossing: 14, entrance: 16, street: 11, diner: 13 }[v], L = Math.hypot(...c.p.map((a, i) => a - c.t[i])), f = near ? near / L : 1; S.cam = { p: [...c.p], t: c.t.map((a, i) => lerp(c.p[i], a, f)), fov: c.fov };   // in a street the camera turns about a point close by, so that turning keeps it out of the buildings S.views = Object.keys(VIEWS);
    S.orbit = v === 'stand' ? { az: [-.35, .8], dist: [.4, 1.2], polar: [.7, 1.64] } : { az: [-.8, .8], dist: [.4, 1.5], polar: [.7, 1.64] };   // behind Thor the shops are close on one side
    S.buildings = B.stats; if (Object.values(slots).some(s => s.figure)) STK.hold(S); await pause(true); SC._h.batchScene(S);
  }
  Object.assign(PUENTE, { layout, ground, VIEWS });
  SC.puenteantiguo = { at: [35.37, -105.95], r: 1400, sky: 0, bare: true, away: true, noClear: true, building: 'Building the town', build, points: () => [['shoulder', "Over the Destroyer's shoulder"], ['friends', "Thor's friends"]].map(([id, name]) => ({ id, name, ...VIEWS[id], glide: true, orbit: { az: [-.6, .6], dist: [.5, 1.2], polar: [.8, 1.64] } })) };
})();
