// 616 | The fall of the Triskelion: a burning helicarrier runs into S.H.I.E.L.D.'s headquarters on the Potomac.
//   Captain America: The Winter Soldier (2014)
//
// The place is the real one, from districts/dc.js: Theodore Roosevelt Island, Little Island at its south end, the bridge
// between them, both banks. The film puts the headquarters on it, and so does this: the tower on Little Island, the long
// block over the bridge, the wings up the spine of the island. The buildings are modelled here, the carriers and the fire
// in core/, all from scratch; their sizes are judged by eye against the bridge (28 m wide), nothing about them is published.
//
//   headquarters(W)   the tower (three curved walls about a core), the block, the wings, the crescent over the water, the piers
//   core/carrier.js   the carriers, 300 m long, bow along +x, their decks at y = 0
//   the smoke, dust and fire are K.fx.billows (core/fx.js): every puff in one draw, lit by the sun and shaded by the smoke between
//   scenes/triskelion-site.js   the wood, the river's own water, both cities and their streets
//   K.dc.triskelion   what scenes/triskelion-heroes.js works with: that file adds Steve Rogers, the Winter Soldier and Sam Wilson, the bay
//                     under the hull and the room in the tower they are in, and the places to see them from (dev/dc.html#triskelion.bay)
(() => {
  'use strict';
  const T = THREE, { std, rng, C } = K, { Pile, noise, fbm, paint, blots, once, V, lerp, clamp, sm } = PILE, PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
  const pause = () => K.slice ? K.slice() : null;
  // The tower's middle, and the turn of the whole complex: its own -z runs up the island, +x looks at the city.
  const AT = [38.892186, -77.060484], O = [50, 92], A = 28 * RAD, CA = Math.cos(A), SA = Math.sin(A);
  const out = (x, z) => [O[0] + x * CA + z * SA, O[1] - x * SA + z * CA], into = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * CA - b * SA, a * SA + b * CA]; };

  // ------------------------------------------------------------------ surfaces
  // Cast concrete, 32 m to a tile: panels of 4 m by 2 in a joint, each poured a little different, tie holes, a deeper joint every 8 m,
  // and thin runs of rain under it. What does not repeat (stains by the ten metres, soot, the wet foot) is added by place: weather().
  const concrete = bump => (g, n) => {
    const R = rng(1969), e = n / 32; g.fillStyle = bump ? '#a0a0a0' : '#e6e3dc'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const v = R(), x = (i + (j % 2) * .5) % 8 * 4 * e; for (const u of [0, -n]) { g.fillStyle = bump ? `rgba(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0},.08)` : `rgba(${v < .5 ? '96,90,80' : '255,254,248'},${Math.abs(v - .5) * .16})`; g.fillRect(x + u, j * 2 * e, 4 * e, 2 * e); } }
    for (let i = 0; i < (bump ? 16000 : 60000); i++) { const v = R() < .5 ? 70 : 255; g.fillStyle = `rgba(${v},${v},${v},${R() * .1})`; g.fillRect(R() * n, R() * n, 1 + R() * 1.6, 1 + R() * 1.6); }
    for (let i = 0; i < 128; i++) { g.fillStyle = bump ? 'rgba(130,130,130,.2)' : 'rgba(120,114,104,.05)'; g.fillRect(0, i * .25 * e, n, 1); }   // the boards it was cast against
    for (let j = 0; j < 16; j++) { const deep = j % 4 === 0; g.fillStyle = bump ? (deep ? '#101010' : 'rgba(50,50,50,.6)') : deep ? 'rgba(62,59,54,.7)' : 'rgba(92,88,80,.34)'; g.fillRect(0, j * 2 * e, n, deep ? 5 : 2.2); if (!bump) { g.fillStyle = 'rgba(255,255,250,.16)'; g.fillRect(0, j * 2 * e + (deep ? 5 : 2.2), n, 1.6); }
      for (let i = 0; i < 8; i++) { const x = (i + (j % 2) * .5) % 8 * 4 * e; g.fillStyle = bump ? 'rgba(50,50,50,.6)' : 'rgba(92,88,80,.3)'; g.fillRect(x, j * 2 * e, 2, 2 * e); for (const [u, v] of [[.8, .5], [3.2, .5], [.8, 1.5], [3.2, 1.5]]) { g.fillStyle = bump ? '#303030' : 'rgba(70,66,60,.5)'; g.beginPath(); g.arc((x + u * e) % n, (j * 2 + v) * e, e * .05, 0, TAU); g.fill(); } } }
    if (!bump) for (let i = 0; i < 900; i++) { const x = R() * n, y = (R() * 4 | 0) * 8 * e + 4, l = (.6 + R() * R() * 5) * e, k = g.createLinearGradient(0, y, 0, y + l); k.addColorStop(0, `rgba(66,62,54,${R() * .16})`); k.addColorStop(1, 'rgba(66,62,54,0)'); g.fillStyle = k; g.fillRect(x, y, 1 + R() * 4, l); }
  };
  // Stains by place in the world, so that no two parts of a wall are the same: broad clouds, long runs, damp and moss at the foot.
  const weather = (m, key, moss = 1) => K.dc.site.hook(m, 'ts-wall' + key, sh => { K.dc.site.place(sh); sh.fragmentShader = K.dc.site.WORLD + K.dc.site.HASH + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec2 o = tsW.xz - vec2(${O[0].toFixed(1)}, ${O[1].toFixed(1)}); vec2 q = vec2(length(o) < 64. ? atan(o.x, o.y) * 56. : (o.x - o.y) * .7, tsW.y); float a = tsN(q * vec2(.045, .03) + 4.), b = tsN(tsW.xz * .11 + tsW.y * .13), run = tsN(vec2(q.x * .55, q.y * .035)) * tsN(vec2(q.x * 1.7, q.y * .06 + 5.));
      diffuseColor.rgb *= .7 + .36 * a + .14 * b - .5 * run * run;
      // the joints between the lifts, kept in sight from far off, and each panel its own tone
      vec2 pn = vec2(q.x / 8., tsW.y / 8.), fw = max(fwidth(pn), vec2(1e-4)), jn = smoothstep(fw * 1.1 + .012, vec2(0.), abs(fract(pn + .5) - .5)); diffuseColor.rgb *= (1. - .42 * max(jn.x, jn.y) * min(1., .05 / max(fw.x, fw.y) + .25)) * (.93 + .14 * tsH(floor(pn)));
      vec2 pf = vec2(q.x / 8., tsW.y / 4.4), ff = fwidth(pf); diffuseColor.rgb *= 1. - .16 * smoothstep(ff.y + .02, 0., abs(fract(pf.y) - .5)) * smoothstep(.5, .1, ff.y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.42, .45, .34), smoothstep(${(moss * 5).toFixed(1)}, .0, tsW.y + b * 3.) * .8); }`); });
  const mats = () => {
    const c = once('conc', () => paint(2048, 2048, 32, concrete(0))), cb = once('concB', () => paint(1024, 1024, 32, concrete(1), false)), m = (col, r, k, o) => std(col, r, k, { vertexColors: true, ...o });
    return { ...CARRIER.materials(), wall: weather(m('#b4b4b0', .86, 0, { map: c, bumpMap: cb, bumpScale: .1 }), 'w'), roof: weather(m('#b2afa7', .92, 0, { map: c }), 'r'), pale: m('#c6c4bd', .75), pad: m('#b59c7c', .9), torn: m('#8b857a', .97, 0, { side: T.DoubleSide }), slot: m('#4c4f50', .9), moss: m('#4c5a2f', .97) };
  };

  // ------------------------------------------------------------------ the headquarters
  // In its own frame: metres, y from sea level. The front wall's middle looks along bearing FRONT; the hull went in at HIT.
  const FRONT = 45 * RAD, SPAN = 43 * RAD, HIT = { a: 63 * RAD, y: 98 }, WIN = { a0: 28.5 * RAD, a1: 37 * RAD, y0: 126.3, y1: 129.75 }, TOP = 152, RO = 56, RI = 45, YB = 1;
  // WIN: the window Sam Wilson goes out of, in the louvred band: the wall is open there and one louvre is gone.
  // How deep in the wound a point of the front wall is: above 0 the wall is gone.
  const wound = (a, y) => { const s = (a - HIT.a) * RO, h = y - HIT.y, tail = s < 0 ? 1 + sm(0, 50, -s) * .7 : 1; return 1 - Math.hypot(s / (27 * tail), (h - s * .12) / (s < 0 ? 19 - Math.min(9, -s * .16) : 21)) + (fbm(s * .16 + 40, h * .16, 3) - .5) * 1.15; };
  const hash = v => { const q = Math.sin(v * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); };
  // Small things seen from two hundred metres: a car (12 faces), a helicopter, an aircraft like those on the carriers' decks.
  const car = (P, t) => { const m = t < .3 ? 'white' : t < .6 ? 'craft' : t < .8 ? 'steel' : 'dark'; P.box(m, 0, .3, 0, 4.5, .65, 1.8); P.box('glass', -.2, .95, 0, 2.5, .5, 1.6, .8, m); };
  const heli = (P, x, y, z, ry, s = 1) => P.at(x, y, z, ry, () => { const b = (m, a, h, w, u, v, d, t = 1) => P.box(m, a * s, h * s, w * s, u * s, v * s, d * s, t); b('craft', 0, .7, 0, 5.4, 1.9, 2); b('glass', 2.4, 1, 0, 1.5, 1.2, 1.7); b('craft', -.4, 2.6, 0, 2.6, .8, 1.2); b('craft', -5, 1.7, 0, 5.4, .55, .5); b('craft', -7.6, 1.7, 0, .9, 1.9, .16); b('steel', -.4, 3.4, 0, .3, .5, .3); b('steel', -.4, 3.9, 0, 12.4, .06, .36, .6); b('steel', -.4, 3.9, 0, .36, .06, 12.4, .6); for (const q of [-1, 1]) b('steel', .2, .1, q * 1.1, 4.4, .12, .12); });
  const jet = (P, x, y, z, ry, s = 1, rx = 0, rz = 0) => P.at(x, y, z, ry, () => { const b = (m, a, h, w, u, v, d, t = 1) => P.box(m, a * s, h * s, w * s, u * s, v * s, d * s, t); b('craft', -.4, .7, 0, 9, 1.5, 2.1, .9); b('craft', 5, .9, 0, 2.6, .9, 1.3); b('glass', 2.8, 2.1, 0, 2.3, .5, 1.1); P.slab('craft', [[-4.6, -7.8], [-2.4, -8.2], [2.6, -1], [2.6, 1], [-2.4, 8.2], [-4.6, 7.8], [-3.6, 0]].map(p => [p[0] * s, p[1] * s]), 1.5 * s, 1.85 * s, { tint: .85 }); for (const q of [-1, 1]) { b('craft', -4.7, 1.8, q * 1.7, 2, 2.2, .24); b('steel', -1.5, .9, q * 3.6, 4, 1.2, 1.2, .6); } }, rx, rz);
  function headquarters(W, M) {
    const { S } = W, g = new T.Group(), P = new Pile(), R = rng(41); g.name = 'Triskelion'; g.position.set(O[0], 0, O[1]); g.rotation.y = A; S.add(g);
    // soot where it burns: on the wall about the wound and up from it
    P.shade = q => { const r = Math.hypot(q.x, q.z); if (r < 40 || r > 62 || q.y > 151) return 1; const a = Math.atan2(q.x, q.z), s = Math.abs((a - HIT.a) * RO), up = q.y - HIT.y; return 1 - .72 * (1 - sm(16, 52, Math.hypot(s, up > 0 ? up * .55 : up * 1.2) + (noise(a * 14, q.y * .1) - .5) * 26)); };
    // ---- the tower. The wall that was hit is laid in cells, so that it can be broken; the other two stand whole, and higher
    const na = 74, nh = 60, a0 = FRONT - SPAN, a1 = FRONT + SPAN, ya = j => YB + (TOP - YB) * j / nh, aa = i => lerp(a0, a1, i / na), at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], gone = new Set();
    for (let i = 0; i < na; i++) for (let j = 0; j < nh; j++) if (wound((aa(i) + aa(i + 1)) / 2, (ya(j) + ya(j + 1)) / 2) > 0) gone.add(i * 100 + j);
    const win = TK.stage ? WIN : null, open = (i, j) => win && aa(i + 1) > win.a0 && aa(i) < win.a1 && ya(j + 1) > win.y0 && ya(j) < win.y1;
    const push = (i, j) => { const a = aa(i), y = ya(j), w = wound(a, y); return at(RO - 3.2 * sm(-.4, .1, w) * (.4 + noise(i * .9, j * .9)), a + (w > -.12 && i && i < na ? (noise(i * 3.1, j * 2.7) - .5) * .016 : 0), y + (w > -.12 && j && j < nh ? (noise(i * 2.3, j * 3.7, 5) - .5) * 2 : 0)); };
    for (let i = 0; i < na; i++) for (let j = 0; j < nh; j++) {
      if (gone.has(i * 100 + j) || open(i, j)) continue; const c = [push(i, j), push(i + 1, j), push(i + 1, j + 1), push(i, j + 1)], N = [aa(i), aa(i + 1), aa(i + 1), aa(i)].map(a => [Math.sin(a), 0, Math.cos(a)]); P.quad('wall', c, 1, [[aa(i) * RO, ya(j)], [aa(i + 1) * RO, ya(j)], [aa(i + 1) * RO, ya(j + 1)], [aa(i) * RO, ya(j + 1)]], N);
      // the broken edge shows how thick the wall is
      const lip = (p, q, k = 3.4) => { const inn = v => { const l = Math.hypot(v[0], v[2]), t = (l - k * (.6 + noise(v[0], v[1], v[2]) * .8)) / l; return [v[0] * t, v[1], v[2] * t]; }; P.quad('torn', [p, q, inn(q), inn(p)], .8); };
      if (gone.has((i + 1) * 100 + j)) lip(c[1], c[2]); if (i && gone.has((i - 1) * 100 + j)) lip(c[3], c[0]); if (gone.has(i * 100 + j + 1)) lip(c[2], c[3]); if (j && gone.has(i * 100 + j - 1)) lip(c[0], c[1]);
    }
    P.arc('wall', RI, RO - .3, a0, a1, TOP - 1.2, TOP, { top: 'roof' }); for (const a of [a0, a1]) { const s = a === a0 ? 1 : -1, q = [at(RI, a, YB), at(RO, a, YB), at(RO, a, TOP), at(RI, a, TOP)]; P.quad('wall', s > 0 ? q : [q[1], q[0], q[3], q[2]], .97); }
    P.arc('dark', RI - .5, RI + .4, a0, a1, YB, TOP - 1, { ends: false }); // what is behind it: the floors, their broken edges, columns, a few lights still on
    for (let k = 0; k < 13; k++) { const y = HIT.y - 26 + k * 4.4; for (let i = 0; i < na; i++) { const a = (aa(i) + aa(i + 1)) / 2, w = wound(a, y); if (w < -.35) continue; const r = RO - 2.4 - clamp(w, 0, 1) * 7 * (.5 + noise(i * .7, k * 3.3)) - 1.4 * R(); P.arc('torn', RI, Math.max(RI + 1, r), aa(i), aa(i + 1), y, y + .55, { under: true, inner: false, tint: .55 + R() * .3 }); if (i % 6 === 0) P.box('torn', Math.sin(a) * (RI + 3), y, Math.cos(a) * (RI + 3), 1, 4.4, 1, .6); if (w > 0 && R() < .5) { const u = at(r, a, y + .3), t = 1 + R() * 3; P.rod('steel', u, [u[0] + Math.sin(a) * t, u[1] - R() * 1.6, u[2] + Math.cos(a) * t], .07, .6, 3); } if (R() < .09) P.arc(R() < .5 ? 'blaze' : 'lamp', RI + .5, RI + .7, aa(i), aa(i + 1), y + 2.4, y + 3.4, { ends: false }); } }
    // the band of louvred windows near the top of the front wall, short of the wound
    const louvre = (r, b0, b1, y0, y1, n, w) => { for (const q of w ? [[b0, w.a0, y0, y1], [w.a1, b1, y0, y1], [w.a0, w.a1, y0, w.y0], [w.a0, w.a1, w.y1, y1]] : [[b0, b1, y0, y1]]) P.arc('glass', r - .4, r + .12, ...q, { ends: !!w }); for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; for (const q of w && y > w.y0 && y < w.y1 ? [[b0, w.a0 - .006], [w.a1 + .004, b1]] : [[b0, b1]]) P.arc('pale', r, r + .8, ...q, y - .22, y + .22, { under: true, inner: false }); } for (const b of [b0, b1]) P.arc('wall', r, r + .8, b - .006, b + .006, y0 - .3, y1 + .3, {}); };
    louvre(RO, 6 * RAD, 38 * RAD, 124, 136, 6, win);
    for (const c of [165, 285]) { const b0 = c * RAD - SPAN, b1 = c * RAD + SPAN; P.arc('wall', RI + 1, RO + 2.5, b0, b1, YB, TOP + 8, { top: 'roof' }); P.arc('pale', RO - 2, RO + 3, b0, b1, TOP + 7, TOP + 9.2, { top: 'roof' }); louvre(RO + 2.5, b0 + .06, b0 + .22, 26, 134, 40); louvre(RO + 2.5, b1 - .22, b1 - .06, 26, 134, 40); }
    // slit windows, a pair to a floor, up the front wall and the backs of the other two; lamps on the edges of the roof
    for (const [c, r, y1, cols] of [[FRONT, RO, 118, [-37, -30, -19, -8, 30, 37]], [165 * RAD, RO + 2.5, 146, [-20, -7, 7, 20]], [285 * RAD, RO + 2.5, 146, [-20, -7, 7, 20]]]) for (let y = 13; y < y1; y += 4.4) for (const d of cols) { const a = c + d * RAD; if (c === FRONT && wound(a, y) > -.34 || hash(y * 3.1 + d) < .14) continue; P.arc(hash(y + d * 1.7) < .1 ? 'lamp' : 'glass', r - .3, r + .05, a - .024, a + .024, y, y + 1.15, { ends: false, inner: false }); P.arc('pale', r - .1, r + .26, a - .026, a + .026, y - .22, y, { inner: false }); }
    // the core, seen through the three gaps: floor upon floor of louvres behind the walls
    for (const c of [105, 225, 345]) { const b0 = (c - 21) * RAD, b1 = (c + 21) * RAD; P.arc('glass', 0, 37, b0, b1, YB, TOP - 5, { ends: false }); for (let y = 10; y < TOP - 8; y += 3.1) P.arc('slot', 36.5, 38.4, b0, b1, y, y + .9, { ends: false, inner: false, under: true }); for (const s of [-1, 1]) P.arc('wall', 34, 43, c * RAD + s * 11 * RAD - .035, c * RAD + s * 11 * RAD + .035, YB, TOP - 5); }
    // the roof: a disc with a well in it, skylights fanned out on one side, the helicopter pad let into the other
    const pad0 = 62 * RAD, pad1 = 104 * RAD, y = TOP + 3; P.arc('wall', 15, RI + .8, pad1, pad0 + TAU, TOP - 6, y, { top: 'roof', under: true }); P.arc('wall', 15, 25, pad0, pad1, TOP - 6, y, { top: 'roof', ends: false }); P.arc('wall', 25, RI + 5, pad0, pad1, TOP - 6, TOP - 2.6, { top: 'pad', under: true }); P.arc('pale', 14.2, 17, 0, TAU, y - 1, y + 1.5, { ends: false }); P.arc('pale', RI - 1.6, RI + .8, pad1, pad0 + TAU, y, y + .8); P.arc('dark', 14.4, 15.2, 0, TAU, TOP - 60, y, { ends: false }); P.arc('dark', 0, 15, 0, TAU, TOP - 62, TOP - 60, { ends: false });
    for (let i = 0; i < 9; i++) { const c = (178 + i * 14) * RAD; P.arc('dark', 22, 38, c - .045 - .02, c + .045 + .02, y - .5, y + .25, { step: .2 }); for (const s of [-1, 1]) P.arc('pale', 21, 39.5, c + s * .085 - .016, c + s * .085 + .016, y - .3, y + 1.5, { step: .2 }); for (let q = 0; q < 4; q++) P.arc('pale', 24 + q * 4, 24.6 + q * 4, c - .07, c + .07, y, y + .7, { step: .2 }); }
    { const c = (pad0 + pad1) / 2, q = [Math.sin(c) * 36, Math.cos(c) * 36]; P.at(q[0], TOP - 2.58, q[1], c, () => { P.arc('slot', 0, 9, 0, TAU, 0, .06, { ends: false, step: .2 }); P.arc('white', 7.6, 8.4, 0, TAU, .06, .1, { ends: false, step: .2 }); for (const s of [-1, 1]) P.box('white', s * 2.3, .06, 0, 1, .05, 7); P.box('white', 0, .06, 0, 4, .05, 1); }); }
    for (const [r, a, w, h, d] of [[30, 20, 5, 1.6, 3], [27, 40, 3, 2.4, 3], [40, 5, 7, 1.2, 2.4], [33, -20, 4, 1.8, 6], [40, -42, 3, 2, 3], [28, 130, 4, 2, 3], [39, 142, 6, 1.4, 3], [24, -5, 2, 1.4, 2]]) P.at(Math.sin(a * RAD) * r, y, Math.cos(a * RAD) * r, a * RAD, () => P.box('pale', 0, 0, 0, w, h, d)); P.rod('steel', [0, TOP - 60, 0], [0, TOP + 5, 0], .5); for (const [x, z, h] of [[6, -30, 16], [-8, -33, 11], [-34, 14, 9]]) P.rod('steel', [x, y, z], [x, y + h, z], .22);

    // what stands on the roof: a helicopter on the pad, ducts, dishes, a rail
    { const c = (pad0 + pad1) / 2; heli(P, Math.sin(c) * 36, TOP - 2.5, Math.cos(c) * 36, c + .7); } for (let i = 0; i < 26; i++) { const a = (118 + i * 11.6) * RAD, r = 19 + hash(i) * 22; if (i > 4 && i < 16 && r < 41) continue; P.at(Math.sin(a) * r, y, Math.cos(a) * r, a, () => { P.box(i % 3 ? 'pale' : 'steel', 0, 0, 0, 1.4 + hash(i + 9) * 2.6, .7 + hash(i + 5) * 1.2, 1.2 + hash(i + 3) * 1.6, .7 + hash(i) * .3); }); }
    for (let i = 0; i < 60; i++) { const a = pad1 + (pad0 + TAU - pad1) * i / 59; P.box(i % 6 ? 'steel' : 'lamp', Math.sin(a) * (RI - .4), y + .8, Math.cos(a) * (RI - .4), .12, i % 6 ? 1 : .3, .12); } P.arc('steel', RI - .46, RI - .34, pad1, pad0 + TAU, y + 1.7, y + 1.8, { ends: false, inner: false });
    // broken: slabs hanging from the lip of the wound and falling clear of it, bars bent out of every edge, a heap below
    { const Q = rng(2203), slabOf = (r, a, y, w, d, t, rx, ry, rz) => P.at(Math.sin(a) * r, y, Math.cos(a) * r, a + ry, () => { P.box('torn', 0, -t / 2, 0, w, t, d, .82, 'wall'); for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1, z = lerp(-d / 2, d / 2, Q()), l = .5 + Q() * 1.8; P.rod('steel', [s * w / 2, (Q() - .5) * t * .6, z], [s * (w / 2 + l), (Q() - .7) * l, z + (Q() - .5) * l * .6], .06, .5, 3); } }, rx, rz);
      for (let i = 0; i < 110; i++) { const a = HIT.a + (Q() - .5) * 1.5, h = HIT.y + (Q() - .5) * 56, w = wound(a, h); if (w < -.02 || w > .16) continue; const p = at(RO - .6, a, h), l = .8 + Q() * 2.6; P.rod('steel', p, at(RO - .6 + l * (.2 + Q() * .8), a + (Q() - .5) * l * .03, h - l * Q() * .8), .07, .5, 3); }
      for (let i = 0; i < 9; i++) { const a = HIT.a + (i / 8 - .5) * .95; for (let h = HIT.y - 30; h < HIT.y; h += .8) if (wound(a, h) > -.03) { slabOf(RO - .6, a, h - 1.6, 4 + Q() * 4, .7, 4 + Q() * 3, .1 + Q() * .3, Q() * .3 - .15, (Q() - .5) * .7); break; } }
      for (let i = 0; i < 16; i++) { const u = Q(); slabOf(63 + u * 18 + Q() * 8, HIT.a + (Q() - .5) * .8, HIT.y - 14 - u * 66 - Q() * 10, 2.5 + Q() * 6, 2 + Q() * 4, .6 + Q() * .3, Q() * 6, Q() * 6, Q() * 6); }
      for (let i = 0; i < 70; i++) { const r = 60 + Q() * Q() * 34, a = HIT.a + (Q() - .5) * .9, s = .6 + Q() ** 3 * 5, h = .8 + (1 - (r - 60) / 34) * 5 * Q(); P.at(Math.sin(a) * r, h, Math.cos(a) * r, Q() * 6, () => P.box(Q() < .2 ? 'steel' : 'torn', 0, 0, 0, s * 1.4, s * .4, s, .55 + Q() * .4), Q() - .5, Q() - .5); } }

    // ---- the block over the bridge, the lower one before it, and the tall one at its end
    P.shade = null; const slots = (x, z, w, y0, n, ry) => P.at(x, 0, z, ry, () => { P.box('glass', 0, y0, 0, w, n * 1.7, .5); for (let i = 0; i <= n; i++) P.box('pale', 0, y0 + i * 1.7 - .25, .1, w + .4, .5, 1.1); });
    P.box('wall', 4, -2, -72, 88, 64, 70, 1, 'roof'); P.box('wall', 4, -2, -146, 88, 64, 78, 1, 'roof'); P.box('wall', 61, 24, -78, 30, 20, 96, 1, 'roof'); P.box('wall', 57, -2, -42, 20, 26, 22); P.box('pale', 61, 43.6, -78, 30.8, 1.2, 96.8, 1, 'roof'); P.box('wall', 4, -2, -194, 98, 78, 22, 1, 'roof'); P.box('pale', 4, 75.4, -194, 99, 1.4, 23, 1, 'roof');
    for (const [x, z, w, d] of [[4, -37.6, 88, 1.4], [4, -184.4, 88, 1.4], [-39.4, -111, 1.4, 148], [47.4, -111, 1.4, 148]]) P.box('pale', x, 61.8, z, w, 1.6, d);
    slots(48.4, -154, 40, 46, 5, PI / 2); slots(76.3, -92, 34, 33, 3, PI / 2); slots(76.3, -56, 22, 26, 2, PI / 2); slots(53.4, -194, 16, 58, 6, PI / 2); slots(-40.3, -150, 46, 30, 8, -PI / 2); slots(-40.3, -70, 30, 40, 5, -PI / 2);
    for (let i = 0; i < 7; i++) P.box('wall', 73, -2, -104 - i * 6.4, 2.2, 27, 3); P.box('dark', 60, 2, -122, 24, 21, .6);
    // the road goes in on the city side and comes out on the island's
    P.at(48.2, 0, -80, 0, () => { P.box('dark', .3, 6, 0, .8, 17, 42); P.box('pale', .8, 22.6, 0, 1.6, 1.6, 46); for (const s of [-1, 0, 1]) P.box('pale', .8, 3, s * 21.8, 1.6, 20, 1.8); }); P.at(-40.2, 0, -108, 0, () => { P.box('dark', -.3, 6, 0, .8, 17, 42); P.box('pale', -.8, 22.6, 0, 1.6, 1.6, 46); });
    for (let i = 0; i < 90; i++) { const x = lerp(-36, 44, R()), z = lerp(-44, -178, R()); P.box(R() < .3 ? 'slot' : 'pale', x, 62, z, 2 + R() * 9, .4 + R() * 1.8, 2 + R() * 6, .75 + R() * .25); } for (const [x, z] of [[-26, -194], [-10, -194], [6, -194]]) { P.arc && P.at(x, 76.6, z, 0, () => { P.arc('pale', 0, 3, 0, TAU, 0, 1.6, { step: .4, ends: false }); P.ball('white', 0, 4.4, 0, 4); }); } for (const [x, z, h] of [[36, -194, 26], [28, -190, 14], [-30, -66, 18]]) P.rod('steel', [x, 62, z], [x, 76 + h, z], .3);

    // pads on its roof with aircraft on them, cars under the city side, more windows in its long walls
    for (const [x, z, t] of [[-16, -66, .5], [22, -66, .2], [-16, -132, -.4], [24, -124, .6]]) { P.at(x, 62, z, 0, () => { P.arc('slot', 0, 11, 0, TAU, 1.9, 2.06, { step: .35, ends: false }); P.arc('white', 9.6, 10.3, 0, TAU, 2.06, 2.1, { step: .35, ends: false }); P.box('white', 0, 2.06, 0, 5, .04, .9); for (const s of [-1, 1]) P.box('white', s * 2.6, 2.06, 0, .9, .04, 6); for (let i = 0; i < 8; i++) P.box('lamp', Math.sin(i * PI / 4) * 10.8, 2.06, Math.cos(i * PI / 4) * 10.8, .4, .25, .4); }); if (x > 0 !== z > -100) jet(P, x, 64.3, z, t, .8); else heli(P, x, 64.1, z, t); }
    for (const [x, ry, z0, z1] of [[48.1, PI / 2, -44, -178], [-40.1, -PI / 2, -44, -178]]) for (let y = 30; y < 58; y += 4.6) for (let z = z0; z > z1; z -= 7) if (hash(z * 1.3 + y) > .22) P.at(x, y, z, ry, () => { P.quad(hash(z + y) < .08 ? 'lamp' : 'glass', [[-2.4, 0, .02], [2.4, 0, .02], [2.4, 1.3, .02], [-2.4, 1.3, .02]]); });
    for (let i = 0; i < 26; i++) P.at(61 + (i % 2) * 9, 44.9, -40 - (i >> 1) * 6, 0, () => car(P, hash(i)));

    // ---- the wings: three long roofs side by side with deep slots between them, stepping round to follow the island
    let px = 4, pz = -205, turn = 0; const ends = [];
    [[122, .17, 46], [122, .2, 40], [116, .16, 34]].forEach(([len, bend, h], i) => { turn += bend; P.at(px, 0, pz, turn, () => { P.box('wall', 0, -2, -len / 2, 78, h - 9, len + 8, 1, 'slot'); for (const s of [-1, 0, 1]) { P.box('wall', s * 29, h - 11.5, -len / 2, 18, 11.5, len + 4, 1, 'roof'); P.box('pale', s * 29, h - .2, -len / 2, 18.6, .8, len + 4.4, 1, 'roof'); } for (let q = 0; q < 14; q++) for (const s of [-1, 1]) P.box('glass', s * 14.5, h - 10.9, -6 - q * (len - 12) / 13, 10.4, .8, 5.4); P.box('wall', 0, h - 12, -len, 86, 14.4, 9, 1, 'roof'); for (const s of [-1, 1]) slots(s * 39.2, -len * .5, len * .55, 10, 4, s * PI / 2); });
      ends.push([px, pz, turn]); px -= Math.sin(turn) * len; pz -= Math.cos(turn) * len; });
    P.at(px, 0, pz, turn, () => { P.arc('wall', 0, 72, 118 * RAD, 242 * RAD, -2, 40, { top: 'roof' }); P.arc('pale', 68, 73, 118 * RAD, 242 * RAD, 39.6, 41.4, { top: 'roof' }); P.box('slot', 0, 40, -34, 34, .3, 20); P.rod('steel', [18, 40, -26], [18, 72, -26], .5); P.box('wall', 96, 18, -40, 62, 14, 44, 1, 'roof'); for (const u of [-24, 0, 24]) for (const s of [-1, 1]) P.box('wall', 96 + u, -6, -40 + s * 17, 5, 25, 5); for (const u of [-14, 2, 18]) P.ball('white', 96 + u, 36, -46, 4.4); });

    // ---- the crescent over the water before the tower, on legs, and the two bridges to it
    const c0 = -66 * RAD, c1 = 84 * RAD; P.arc('wall', 98, 106, c0, c1, 9, 25, { top: 'roof', under: true }); P.arc('wall', 124, 134, c0, c1, 9, 25, { top: 'roof', under: true }); P.arc('wall', 105, 125, c0, c1, 9, 13, { top: 'slot', under: true, ends: false }); for (const [u, v] of [[0, .045], [.3, .05], [.56, .04], [.94, .06]]) P.arc('wall', 105.5, 124.5, lerp(c0, c1, u), lerp(c0, c1, u + v), 12, 25, { top: 'roof' }); for (const r of [97.6, 133.4]) P.arc('pale', r, r + 1, c0, c1, 24.6, 26, { ends: false }); louvre(134, c0 + .1, c1 - .1, 15, 21, 3);
    // its roof: joints, skylights, lamps, a rail along both edges, planted beds; cars and lorries drawn up in the lower ring
    for (let i = 1; i < 40; i++) { const a = lerp(c0, c1, i / 40); for (const r of [102, 129]) P.arc('slot', r - (r < 110 ? 3.6 : 4.4), r + (r < 110 ? 3.6 : 4.2), a - .0011, a + .0011, 25, 25.03, { ends: false, inner: false }); if (i % 2) P.arc('glass', 126.4, 128, a - .012, a + .012, 25, 25.5, {}); else P.arc('moss', 129.6, 131.6, a - .015, a + .015, 25, 25.7, {}); if (i % 3 === 0) for (const r of [106.6, 123.6]) { const q = [Math.sin(a) * r, Math.cos(a) * r]; P.rod('steel', [q[0], 25, q[1]], [q[0], 31, q[1]], .12, .7, 4); P.box('lamp', q[0], 31, q[1], .9, .2, .9); } }
    for (const r of [105.7, 124.4]) P.arc('steel', r - .05, r + .05, c0, c1, 26, 26.12, { ends: false, inner: false });
    for (let i = 0; i < 64; i++) { const a = lerp(c0 + .06, c1 - .06, hash(i * 2.7)), r = i % 2 ? 108.6 : 121; if (hash(i) < .2) P.at(Math.sin(a) * r, 13, Math.cos(a) * r, a, () => { P.box('white', 0, .9, 0, 6.4, 2.5, 2.4, .8); P.box('craft', 4, .5, 0, 1.9, 2, 2.3); }); else P.at(Math.sin(a) * r, 13, Math.cos(a) * r, a + (i % 3 ? 0 : PI / 2), () => car(P, hash(i + 3))); }
    for (let i = 0; i < 9; i++) { const a = lerp(c0 + .05, c1 - .05, i / 8); for (const r of [103, 129]) P.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, () => P.box('wall', 0, -6, 0, 6, 15.5, 5)); }
    for (const a of [-40 * RAD, 26 * RAD]) P.at(0, 0, 0, a, () => { P.box('wall', 0, 12, 77, 12, 7, 46, 1, 'slot'); for (const s of [-1, 1]) P.box('pale', s * 5.6, 19, 77, .9, 1.4, 46); P.box('wall', 0, -4, 78, 7, 16, 4); });
    // ---- four piers out into the river, each from where the shore is
    for (const [z, l] of [[-176, 150], [-292, 170], [-392, 170], [-486, 150]]) { let x = 30; for (; x < 420; x += 4) { const q = out(x, z), e = out(x + 14, z); if (W.wet(...q) && W.wet(...e)) break; } if (x > 400) continue; x -= 6; P.box('wall', x + l / 2, 2.2, z, l, 2.4, 9, 1, 'roof'); for (const s of [-1, 1]) P.box('pale', x + l / 2, 4.6, z + s * 4.2, l, 1, .5); for (let i = 1; i < 9; i++) P.box('wall', x + i * l / 9, -5, z, 2.4, 7.4, 6); P.box('wall', x + l, 1, z, 20, 5, 15, 1, 'roof'); P.box('wall', x + l + 4, 6, z, 9, 5, 9, 1, 'roof'); P.box('roof', x + 3, 2, z, 26, 3, 26); P.box('slot', x + 3, 5, z, 9, 2.4, 9); }
    P.into(g, M, 'Triskelion'); return g;
  }
  // A broken piece of a wall: a slab of it cut by planes at random. Its two faces are the cast concrete, pale; the cuts are rough and darker,
  // with ends of bars in them. v 1 has more cuts and bars, for the large ones.
  const shard = v => once('shard' + v, () => {
    const q = rng(90 + v), P = new Pile(), X = [1, .42, .8]; let F = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].map(([k, s]) => { const i = (k + 1) % 3, j = (k + 2) % 3, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const o = [0, 0, 0]; o[k] = s * X[k]; o[i] = a * X[i] * s; o[j] = b * X[j]; return o; }); return { L: c, cast: k === 1 }; });
    for (let n = v === 1 ? 9 : 5; n--;) { const d = V(q() - .5, (q() - .5) * .7, q() - .5).normalize(), h = .52 + q() * .2, cap = [], G = []; for (const { L, cast } of F) { const o = []; L.forEach((p, i) => { const e = L[(i + 1) % L.length], a = h - d.dot(V(...p)), b = h - d.dot(V(...e)); if (a >= 0) o.push(p); if (a * b < 0) { const m = p.map((x, k) => x + (e[k] - x) * a / (a - b)); o.push(m); cap.push(m); } }); if (o.length > 2) G.push({ L: o, cast }); }
      if (cap.length > 2) { const m = cap.reduce((t, p) => t.add(V(...p)), V()).divideScalar(cap.length), x = V(...cap[0]).sub(m).normalize(), y = V().crossVectors(d, x), an = p => { const w = V(...p).sub(m); return Math.atan2(w.dot(y), w.dot(x)); }; cap.sort((a, b) => an(a) - an(b)); G.push({ L: cap, cast: false }); } F = G; }
    for (const { L, cast } of F) for (let i = 1; i + 1 < L.length; i++) { const t = [L[0], L[i], L[i + 1]]; P.tri('s', t, t.map(p => [p[0] * 3 + p[1] * 2, p[2] * 3 + p[1]]), cast ? 1.1 : .62 + q() * .16); }
    if (v === 1) for (let i = 0; i < 5; i++) { const a = q() * TAU, z = (q() - .5) * .3; P.rod('s', [Math.cos(a) * .5, z, Math.sin(a) * .5], [Math.cos(a) * (.8 + q() * .5), z + (q() - .5) * .4, Math.sin(a) * (.8 + q() * .5)], .025, .22, 3); }
    return K.shared(P.geometry('s'));
  });
  // Where nothing of the island may stand: the ground plan above, a little wider.
  const built = (x0, z0) => { const [x, z] = into(x0, z0), r = Math.hypot(x, z), a = Math.atan2(x, z); if (r < 63) return true; if (r > 93 && r < 139 && a > -70 * RAD && a < 88 * RAD) return true; if (x > -46 && x < 82 && z < -30 && z > -210) return true; let px = 4, pz = -205, t = 0; for (const [l, b] of [[122, .17], [122, .2], [116, .16]]) { t += b; const u = x - px, v = z - pz, e = u * Math.cos(t) - v * Math.sin(t), f = u * Math.sin(t) + v * Math.cos(t); if (Math.abs(e) < 47 && f < 8 && f > -l - 8) return true; px -= Math.sin(t) * l; pz -= Math.cos(t) * l; } return Math.hypot(x - px, z - pz) < 80; };

  // ------------------------------------------------------------------ the moment
  // Each carrier: where its middle is, its heading (0: bow to the east, a quarter turn: to the north), nose up, roll.
  const SHIPS = [
    { p: [129, 101, 52], yaw: -97, pitch: -9, roll: -7, lost: [0], scars: [[66, 26, 40], [20, 14, 26], [-52, 8, 34], [-104, -8, 22], [100, 2, 15]] },
    { p: [-60, 176, -420], yaw: -62, pitch: -12, roll: 24, lost: [], scars: [[30, 4, 34], [-70, 0, 40], [62, -60, 26]] },
    { p: [-560, 196, 40], yaw: -78, pitch: 8, roll: 26, lost: [], scars: [[-40, 0, 40], [84, 0, 26], [-66, 62, 24]] },
  ];
  async function build(S) {
    // Close to the people (a viewpoint) the eye is under or beside the carrier, and what is near it is drawn in full there
    const spot = TK.spot && TK.spots?.[TK.spot]?.on, eye = spot === 'bay' ? [128, 74] : spot ? out(34, 48) : [400, 200]; let site;
    const W = await K.dc.build(S, { place: 'river', at: AT, season: 'summer', key: 'triskelion', shadow: 330, water: '#33392a', mirror: { chop: .26 }, eye, clear: () => true, city: async (w, list) => { const d = S._sun || S.sunLight; site = K.dc.site(w, { sun: d ? d.position.clone().sub(d.target.position).normalize() : undefined, built: (x, z) => built(x, z) || Math.abs(into(x, z)[0]) < 60 && into(x, z)[1] > -210 && into(x, z)[1] < -30 }); await pause(); site.city(list); await pause(); } }), M = mats(); await pause();
    W.bank(); await pause(); const near = spot === 'bay' ? [118, 78, 95] : null, wood = (x, z) => built(x, z) || !near || Math.hypot(x - near[0], z - near[1]) >= near[2]; if (near) W.trees({ skip: wood, close: 0, mid: 0, shade: 0 });
    const crowns = site.trees({ near, eye, hot: [[118, 40, 95], [40, -60, 90], [-10, -120, 80]] }); await pause(); site.ground(crowns); site.marks(); await pause();
    const hq = headquarters(W, M); hq.updateMatrixWorld(true); await pause();
    // the river: where things fall into it, what stands in it, small boats making off
    const falls = [[206, 150, 17], [178, 40, 12], [236, 86, 14], [150, 232, 10]].filter(f => W.wet(f[0], f[1])), Rw = rng(58), small = []; for (let i = 0; i < 260 && small.length < 34; i++) { const x = 118 + Rw() * 170, z = -10 + Rw() * 250; if (W.wet(x, z) && !built(x, z)) small.push([x, z, 1.6 + Rw() * Rw() * 5]); }
    const legs = []; for (let i = 0; i < 9; i++) { const a = lerp(-61 * RAD, 79 * RAD, i / 8); for (const r of [103, 129]) legs.push([...out(Math.sin(a) * r, Math.cos(a) * r), 6]); } for (const b of W.D.bridges) for (const q of b.piers || []) if (Math.hypot(q.x, q.z) < 700 && W.wet(q.x, q.z)) for (const e of [-.4, -.13, .13, .4]) legs.push([q.x + Math.sin(q.ry) * b.w * e, q.z + Math.cos(q.ry) * b.w * e, 4]);
    const boats = [[330, 60, -.9], [292, 250, -1.2], [395, -40, -1.1], [-150, 210, -1.5]].filter(q => W.wet(q[0], q[1])).map(([x, z, ry]) => ({ x, z, ry })), slicks = [[190, 60, 20], [214, 130, 16], [160, 214, 13]]; site.river({ falls, small, slicks, boats, legs });
    { const P = new Pile(); for (const b of boats) P.at(b.x, .3, b.z, b.ry, () => { P.slab('white', [[-3.6, -1.3], [1.6, -1.3], [4.2, 0], [1.6, 1.3], [-3.6, 1.3]], -.4, .9, { top: 'pale' }); P.box('glass', .2, .9, 0, 2, 1, 1.9, .8, 'white'); P.box('craft', -3.6, .5, 0, .7, 1, 1.4); }); P.into(S, M, 'Boats'); }
    // the crossing's traffic, stopped; some of it lies burnt where the wall came down on it
    { const L = [], q = rng(66); for (const b of W.D.bridges) if (b.name.startsWith('Theodore') && b.at) for (let d = 6; d < b.L - 6; d += 8 + q() * q() * 46) { const a = b.at(d), lane = ((q() * 3 | 0) - 1) * b.w * .27, x = a.x - a.e[1] * lane, z = a.z + a.e[0] * lane; if (built(x, z)) continue; L.push([x, b.y(d) + .05, z, Math.atan2(-a.e[1], a.e[0]) + (q() < .2 ? (q() - .5) * .9 : 0), Math.hypot(x - 130, z + 20) < 50 && q() < .5]); } site.traffic({ bridge: L }); } await pause();

    // ---- the three carriers
    const ships = [], poses = SHIPS.map((s, i) => { const g = new T.Group(); ships.push(g); g.name = 'Helicarrier'; g.position.set(...s.p); g.rotation.set(s.roll * RAD, s.yaw * RAD, s.pitch * RAD, 'YZX'); S.add(g); CARRIER.hull({ lost: s.lost, scars: s.scars, seed: i + 1, near: !i }).into(g, M, 'Helicarrier'); g.updateMatrixWorld(true); return (x, y, z) => V(x, y, z).applyMatrix4(g.matrixWorld).toArray(); }); await pause();

    // ---- what the crash has done to the ship that hit: plates of the deck turned up round the burns, aircraft sliding down it, a hole with
    // the decks under it showing, bits of engine housing gone. In her own metres.
    { const P = new Pile(), q = rng(1814), g = new T.Group(); ships[0].add(g); P.shade = v => .55 + .45 * sm(4, 30, Math.hypot(v.x - 62, v.z - 22));
      for (const [x, z, r, n] of [[60, 20, 17, 54], [18, 13, 9, 26], [-54, 8, 10, 30], [-104, -8, 7, 18]]) { P.arc && P.at(x, .06, z, 0, () => { const ring = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU, d = r * (.35 + q() * .24); return [Math.cos(a) * d, Math.sin(a) * d]; }); P.slab('dark', ring, 0, .05, { under: false }); for (let i = 0; i < n * .4; i++) { const a = q() * TAU, d = q() * r * .4; P.box(q() < .16 ? 'blaze' : q() < .5 ? 'steel' : 'craft', Math.cos(a) * d, .05, Math.sin(a) * d, .5 + q() * 3, .2 + q() * .9, .3 + q() * 1.2, .5); } });
        for (let i = 0; i < n; i++) { const a = q() * TAU, d = r * (.42 + q() * .4), w = 1.4 + q() * 3.6; P.at(x + Math.cos(a) * d, .1, z + Math.sin(a) * d, -a + PI / 2 + (q() - .5) * .8, () => { const h = .4 + q() * q() * 3.4, o = (q() - .2) * 2; P.quad('plate', [[-w / 2, 0, 0], [w / 2, 0, 0], [w * .3, h, o], [-w * .4, h * .8, o]], .7); P.quad('plate', [[-w * .4, h * .8, o], [w * .3, h, o], [w / 2, 0, 0], [-w / 2, 0, 0]], .5); }); } }
      P.shade = null; for (const [x, z, t, rx, rz, y] of [[-20, 24, .4, 0, 0, .3], [-34, 27, 1.9, .1, 0, .3], [36, -26, -.5, 0, .1, .3], [52, -34, 1.1, -.5, .2, -2], [-88, 32, 2.4, .5, 0, -1.4], [6, -36, .7, -.9, .3, -6], [84, -18, 2.2, 0, .5, .4]]) jet(P, x, y, z, t, .62, rx, rz);
      for (let i = 0; i < 130; i++) { const x = -130 + q() * 250, z = (q() - .5) * 46; P.at(x, .12, z, q() * 6, () => P.box(q() < .5 ? 'torn' : 'steel', 0, 0, 0, .4 + q() * q() * 4, .15 + q() * .7, .3 + q() * 1.4, .5 + q() * .5), (q() - .5) * .5); }
      P.into(g, M, 'Deck wreck'); }

    // ---- fire, smoke and dust
    // plume(p, d, s0, s1, n, o): a column that leaves p and leans along d; burst(p, r, n, o): fire at its heart, soot and dust thrown out round it
    const R = rng(77), few = W.lite ? .5 : 1, { puffs, put, plume, burst, rnd } = K.fx.billows.maker(R, few);
    const [a, b, c] = poses, wind = h => [-.44 * h, h, -.6 * h];   // one wind for all of it: up, and away over the island to the north-west
    const hit = (() => { const [x, z] = [Math.sin(HIT.a) * 55, Math.cos(HIT.a) * 55]; const q = out(x, z); return [q[0], HIT.y, q[1]]; })(), fires = [], fire = (p, r, n, o) => { fires.push([p, r]); burst(p, r, n, o); }, column = (p, h, s0, s1, n, o) => { fires.push([p, s0]); plume(p, wind(h), s0, s1, n, { tone: .16, pale: .4, a: .72, ...o }); };
    // where the hull goes in
    fire([hit[0] - 1, hit[1] + 6, hit[2] - 4], 17, 46, { to: [.35, .25, -.3] }); fire([hit[0] - 5, hit[1] + 2, hit[2] + 25], 11, 26, { to: [.3, .2, .3] }); fire([hit[0] - 2, hit[1] + 15, hit[2] - 22], 12, 26, { to: [.1, .5, -.3], heat: .85 }); fire([hit[0] + 3, hit[1] - 20, hit[2] + 6], 10, 20, { to: [.6, -.3, 0], heat: .7 });
    column([hit[0] + 2, hit[1] + 12, hit[2] - 16], 220, 13, 74, 118, { hot: .1, curl: .36 }); column([hit[0] + 2, hit[1] + 10, hit[2] + 10], 130, 9, 36, 44, { hot: .12 });
    // small fires on the floors laid open, and on the roofs that burning pieces fell on
    for (const [t, h, r] of [[-17, 14, 3.4], [-12, -16, 2.6], [14, 20, 3], [20, -8, 2.6], [8, -26, 2.4]]) { const q = out(Math.sin(HIT.a + t * RAD) * 53, Math.cos(HIT.a + t * RAD) * 53); fire([q[0], hit[1] + h, q[1]], r, 7, { heat: .9 }); column([q[0], hit[1] + h + 2, q[1]], 34, r, 9, 9, { hot: .2 }); }
    for (const [x, y, z, r] of [[30, 64, -92, 4], [-12, 64, -150, 3], [70, 46, -60, 3], [60, 26, 86, 3], [-60, 26, 82, 2.4]]) { const q = out(x, z); fire([q[0], y, q[1]], r, 8, { heat: .9 }); column([q[0], y + 2, q[1]], 60, r, 17, 18, { hot: .16 }); }
    // dust and stone falling down the face, where it lands, and a skirt of it all round the tower's foot. From the bay it would hide the river
    const dust = spot === 'bay' ? .2 : 1; for (let i = 0; i < 90 * few; i++) { const u = R(), q = out(Math.sin(HIT.a + rnd(.32)) * (60 + u * 14 + rnd(4)), Math.cos(HIT.a + rnd(.32)) * (60 + u * 14 + rnd(4))); put([q[0], hit[1] - 14 - u * 74, q[1]], 8 + u * 15 + R() * 6, .5 + R() * .16, .36 * (1 - u * .35) * dust); }
    for (let i = 0; i < 80 * few; i++) { const t = R() * TAU, r = Math.sqrt(R()) * 34, q = out(Math.sin(HIT.a) * 78, Math.cos(HIT.a) * 78); put([q[0] + Math.cos(t) * r, 5 + R() * 15, q[1] + Math.sin(t) * r], 13 + R() * 15, .58 + R() * .16, .5 * dust); }
    for (let i = 0; i < 120 * few; i++) { const t = R() * TAU, near = Math.max(0, Math.cos(t - HIT.a)), r = 60 + R() * (12 + 26 * near), q = out(Math.sin(t) * r, Math.cos(t) * r); put([q[0], 3 + R() * R() * (9 + 16 * near), q[1]], 9 + R() * 12, .56 + R() * .14, (.16 + .22 * near) * dust); }
    // water from the broken mains, blown out of the wall
    for (const [t, h] of [[-15, 4], [17, 10], [10, -20]]) { const g = HIT.a + t * RAD; for (let i = 0; i < 26 * few; i++) { const u = i / 26, r = 56 + u * 15, q = out(Math.sin(g + u * .05) * r, Math.cos(g + u * .05) * r); put([q[0] + rnd(u * 2), hit[1] + h + u * 4 - u * u * 26 + rnd(u * 2), q[1] + rnd(u * 2)], .9 + u * 5, [.74, .79, .82], .34 * (1 - u * .7)); } }
    // the deck of the one that hit, fire inside her hull and out of the engines
    column(a(18, 2, 12), 120, 7, 34, 40); column(a(-54, 2, 8), 170, 9, 50, 66); column(a(-106, 2, -8), 110, 6, 30, 34); column(a(-66, 0, 62), 95, 6, 28, 26); fire(a(62, -2, 32), 13, 26, { to: [0, .3, -.4] }); fire(a(-52, 3, 8), 7, 12, { to: [0, .5, -.2], heat: .9 }); fire(a(22, 2, 12), 6, 10, { to: [0, .5, -.2], heat: .9 });
    if (spot !== 'bay') { for (const x of [-96, -40, 4]) fire(a(x, -14, x % 3 ? 34 : -34), 4.5, 9, { heat: .85 }); column(a(-40, -10, -35), 50, 4, 15, 14, { hot: .2 }); } fire(a(-66, -3, 72), 6, 10, { heat: .95 }); fire(a(-50, 0, -76), 4, 8, { heat: .95 }); column(a(-50, 1, -76), 60, 4, 18, 16, { hot: .18 }); fire(a(74, 0, -78), 3.6, 7, { heat: .95 }); column(a(74, 1, -78), 52, 3.6, 15, 14, { hot: .2 });
    for (let i = 0; i < 18; i++) { const x = -130 + R() * 230, z = rnd(18); column(a(x, 1, z), 24, 2.4, 11, 9, { hot: .3 }); }
    // the other two, going down behind
    column(b(28, 2, 4), 200, 11, 66, 74); column(b(-70, 2, 0), 180, 12, 62, 66); fire(b(62, -4, -60), 15, 30, { to: [0, .2, -.2] }); column(b(62, 0, -60), 150, 10, 46, 46); fire(b(-30, -22, 0), 12, 22, { heat: .95 }); fire(b(118, -4, 4), 8, 14); fire(b(-66, -2, 64), 7, 12, { heat: .95 }); column(b(-66, 0, 64), 110, 7, 32, 30);
    column(c(-40, 2, 0), 190, 12, 64, 70); column(c(84, 2, 0), 160, 10, 52, 54); fire(c(-66, -3, 62), 15, 28); column(c(-66, 0, 62), 140, 10, 46, 44); fire(c(20, -20, 4), 11, 18); fire(c(62, -3, -62), 6, 10, { heat: .95 });
    // pieces that trail smoke as they come down, and fuel alight on the river
    for (const [x, z, y, h] of [[196, 118, 40, 34], [172, 20, 58, 30], [226, 60, 72, 40], [150, 120, 24, 22]]) { fire([x, y, z], 1.6, 4, { heat: .9 }); plume([x, y, z], [-9 - (x - hit[0]) * .22, h, -6 - (z - hit[2]) * .2], 1.8, 5.5, 13, { hot: .14, tone: .2, pale: .46, a: .5, curl: .2 }); }
    for (const [x, z, r] of [[186, 58, 4], [198, 70, 3], [212, 126, 3.4]]) if (W.wet(x, z)) { fire([x, 2, z], r, 12, { heat: .9 }); column([x, 4, z], 80, r * 1.3, 26, 34, { hot: .14, curl: .34 }); }
    // spray where wreckage has gone into the river
    const splash = (x, z, h, r) => { if (!W.wet(x, z)) return; const k0 = Math.min(1, r / 8); for (let i = 0; i < 60 * few * k0; i++) { const u = R(), t = R() * TAU, k = r * (.15 + .55 * u + .5 * u * u) * Math.sqrt(R()); put([x + Math.cos(t) * k, 1.5 + Math.pow(R(), .8) * h * (1 - k / r * .55), z + Math.sin(t) * k], r * (.8 + R() * .7), [.66, .72, .75], .2); } for (let i = 0; i < 34 * few * k0; i++) { const t = R() * TAU, k = r * (.7 + R() * 1.1); put([x + Math.cos(t) * k, 1, z + Math.sin(t) * k], r * (.8 + R() * .6), [.66, .72, .75], .12); } };
    splash(206, 150, 34, 11); splash(178, 40, 22, 8); splash(236, 86, 26, 9); splash(150, 232, 15, 6); for (const [x, z, r] of small) if (r > 3) splash(x, z, r * 2, r * .7);
    TK.near = null; const who = TK.stage?.(S, { ship: ships[0], hq, M }) || {}; TK.smoke?.(put, { ship: ships[0], hq }); await pause();
    for (const e of puffs) if (!e.heat) { let g = 0; for (const [p, r] of fires) { const d = Math.hypot(p[0] - e.p[0], p[1] - e.p[1], p[2] - e.p[2]) / (r * 3.4 + e.s * .3); if (d < 1) g = Math.max(g, (1 - d) ** 2); } e.glow = g * .8; }   // the fire under it lights the smoke
    if (spot === 'bay') for (let i = puffs.length; i--;) { const e = puffs[i], d = Math.hypot(e.p[0] - 125, e.p[2] - 70); if (e.heat < .2 && e.p[1] < 72 && d < 115 && d + e.p[1] * .4 > 8 && e.s > 2.4) puffs.splice(i, 1); }   // from the glass floor one looks down through clear air on what it falls to
    K.fx.billows(S, puffs, { few, relief: .8, reach: 230 }); await pause();   // lit by the scene's own sun and sky, wherever its date, hour and weather put them

    // ---- what is in the air: lumps of the wall, plates of the hull, sparks
    const { plate, spark } = SMOKE.bits(), stone = [1, 2, 3].map(v => shard(v)), Mx = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    const throwAt = (geo, mat, n, f, name) => { const k = K.kit({ cull: false, cast: () => name !== 'Sparks', receive: () => false, each: o => { o.name = name; o.userData.noContact = true; } }); for (let i = 0; i < n; i++) { const { p, s: s0, c, q } = f(i), s = TK.near?.(p, name) ? s0.length ? [0, 0, 0] : 0 : s0; k.part(geo, mat, new T.Color(c), Mx.compose(V(...p), q || Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6)), s.length ? V(...s) : V(s * (.7 + R() * .9), s * (.35 + R() * .6), s * (.6 + R() * .7)))); } k.finish({ add: o => S.add(o) }, true); };
    const fly = (p, v, t) => [p[0] + v[0] * t, Math.max(.4, p[1] + v[1] * t - 4.9 * t * t), p[2] + v[2] * t], thrown = (w = 1) => { const t = Math.pow(R(), .7) * 3.7; return fly([hit[0] + rnd(6), hit[1] + rnd(18), hit[2] + rnd(30)], [(4 + R() * 24) * w, (R() - .3) * 22 * w, rnd(17) * w], t); };
    for (const [i, g] of stone.entries()) throwAt(g, once('rubble', () => std('#ffffff', .95, 0, { vertexColors: true, map: M.wall.map })), [190, 330, 330][i], () => ({ p: thrown(), s: i ? .2 + R() * .5 : .5 + Math.pow(R(), 3) * 2.6, c: ['#a39e94', '#8d887e', '#b5b0a6', '#77736a'][R() * 4 | 0] }), 'Rubble'); throwAt(plate, std('#ffffff', .5, .5), 260, i => { const s = i % 3 ? a : b, p = i % 3 ? thrown(1.15) : s(rnd(130), -20 - R() * 90, rnd(60)); return { p, s: .3 + Math.pow(R(), 4) * 2.3, c: ['#4d5257', '#2c3034', '#666a6e'][R() * 3 | 0] }; }, 'Wreckage');
    const hot = std('#000000', 1, 0, { emissive: C('#ff9a3c'), emissiveIntensity: 7 }), up = V(1, 0, 0); throwAt(spark, hot, 420, i => { const o = i % 5 ? [hit[0] + rnd(5), hit[1] + rnd(14), hit[2] + rnd(26)] : (i % 2 ? b(62, -4, -60) : a(-52, 3, 8)), v = V((i % 5 ? .8 : 0) + rnd(1), rnd(.9) + .25, rnd(1)).normalize().multiplyScalar(14 + R() * 26), t = .3 + R() * 1.5, d = V(v.x, v.y - 9.8 * t, v.z), l = d.length(); return { p: fly(o, v.toArray(), t), s: [l * .07, .16, .16], c: '#ffffff', q: new T.Quaternion().setFromUnitVectors(up, d.divideScalar(l)) }; }, 'Sparks');
    // the light the fire throws
    for (const [p, i, r] of [[[hit[0] + 12, hit[1] + 14, hit[2]], 1.6, 60], [a(-52, 9, 8), 1.2, 40]]) { const l = K.lamp('fire', '#ff8a3a', i, r, 1.4); l.position.set(...p); S.add(l); }

    K.dc.split(S); S.far = 14000; const tall = innerWidth < innerHeight * .8;
    S.cam = tall ? { p: [500, 285, 290], t: [86, 104, 46], fov: 62 } : { p: [372, 226, 214], t: [54, 98, 0], fov: 50 };
    S.camPlanned = true; S.swing = 0; S.still = 1; S.maxPolar = 1.62; S.orbit = { az: [-.75, .62], dist: [.42, 1.5], polar: [.7, 1.6] };
    if (TK.cam) { Object.assign(S, { cam: TK.cam, near: .25, maxPolar: 2.7, camFloor: 1, orbit: { dist: [.3, 2.2], polar: [.25, 2.7] } }); const was = S.cull; S.cull = cam => { was?.(cam); const f = S._fit; if (f && f.min !== 45) { f.min = 45; f.r = 0; } }; }   // close up: the sun's shadow drawn finely round the eye
    const mark = (t, p) => S.label(t, ...p); for (const [k, t] of [['steve', 'Steve Rogers'], ['winterSoldier', 'The Winter Soldier'], ['sam', 'Sam Wilson']]) if (who[k]) mark(t, [who[k].x, who[k].y + .55, who[k].z]); mark('The Triskelion', [O[0], TOP + 24, O[1]]); mark('Project Insight helicarrier', a(-60, 26, 0)); mark('Helicarrier', b(0, 40, 0)); mark('Helicarrier', c(0, 40, 0)); mark('Theodore Roosevelt Bridge', [250, 30, -46]);
    S.dc = W;
  }
  const TK = K.dc.triskelion = { Pile, noise, FRONT, RO, RI, window: WIN };
  SC.triskelion = { at: AT, r: 900, sky: 0, bare: true, away: true, building: 'Building the Triskelion', build };
  SC.triskelion.points = () => Object.entries({ bay: 'Steve Rogers and the Winter Soldier', sam: 'Sam Wilson jumps' }).map(([id, name]) => ({ id, name, stand: s => { K.dc.triskelion.spot = s; } }));
})();
