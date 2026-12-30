// 616 | The fall of the Triskelion: a burning helicarrier runs into S.H.I.E.L.D.'s headquarters on the Potomac.
//   Captain America: The Winter Soldier (2014)
//
// The place is the real one, from districts/dc.js: Theodore Roosevelt Island, Little Island at its south end, the bridge
// between them, both banks. The film puts the headquarters on it, and so does this: the tower on Little Island, the long
// block over the bridge, the wings up the spine of the island. The buildings are modelled here, the carriers and the fire
// in core/, all from scratch; their sizes are judged by eye against the bridge (28 m wide), nothing about them is published.
//
//   headquarters(W)   the tower (three curved walls about a core), the block, the wings, the crescent over the water, the piers
//   core/carrier.js   the carriers, 300 m long, bow along +x, their decks at y = 0        core/smoke.js   smoke, dust and fire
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
  // Board-marked concrete, 32 m to a tile: a deep joint every 8 m, a fine one every 2, rain streaks under the joints.
  const concrete = bump => (g, n) => {
    const R = rng(1969), e = n / 32; g.fillStyle = bump ? '#a0a0a0' : '#e9e6df'; g.fillRect(0, 0, n, n); if (!bump) blots(g, R, 150, n, ['120,114,104', '255,253,246', '150,146,138'], .2, 30, 190);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const v = R(); g.fillStyle = bump ? `rgba(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0},.07)` : `rgba(${v < .5 ? '90,86,78' : '255,255,250'},${Math.abs(v - .5) * .07})`; g.fillRect(i * n / 8, j * 2 * e, n / 8, 2 * e); }
    for (let i = 0; i < (bump ? 5000 : 14000); i++) { const v = R() < .5 ? 70 : 255; g.fillStyle = `rgba(${v},${v},${v},${R() * .13})`; g.fillRect(R() * n, R() * n, 1 + R() * 2, 1 + R() * 2); }
    for (let j = 0; j < 16; j++) { g.fillStyle = bump ? (j % 4 ? 'rgba(60,60,60,.45)' : '#101010') : (j % 4 ? 'rgba(96,92,84,.24)' : 'rgba(70,67,61,.75)'); g.fillRect(0, j * 2 * e, n, j % 4 ? 1.5 : 4); } for (let i = 0; i < 8; i++) { g.fillStyle = bump ? 'rgba(60,60,60,.45)' : 'rgba(96,92,84,.24)'; g.fillRect(i * n / 8, 0, 1.5, n); }
    if (!bump) for (let i = 0; i < 260; i++) { const x = R() * n, y = (R() * 4 | 0) * 8 * e, l = (2 + R() * 6) * e, k = g.createLinearGradient(0, y, 0, y + l); k.addColorStop(0, `rgba(72,68,60,${R() * .2})`); k.addColorStop(1, 'rgba(72,68,60,0)'); g.fillStyle = k; g.fillRect(x, y, 2 + R() * 14, l); }
  };
  const mats = () => {
    const c = once('conc', () => paint(1024, 1024, 32, concrete(0))), cb = once('concB', () => paint(1024, 1024, 32, concrete(1), false)), m = (col, r, k, o) => std(col, r, k, { vertexColors: true, ...o });
    return { ...CARRIER.materials(), wall: m('#b3b1ab', .86, 0, { map: c, bumpMap: cb, bumpScale: .1 }), roof: m('#bebcb5', .9, 0, { map: c }), pale: m('#c6c4bd', .75), pad: m('#b59c7c', .9), torn: m('#8b857a', .97, 0, { side: T.DoubleSide }), slot: m('#4c4f50', .9) };
  };

  // ------------------------------------------------------------------ the headquarters
  // In its own frame: metres, y from sea level. The front wall's middle looks along bearing FRONT; the hull went in at HIT.
  const FRONT = 45 * RAD, SPAN = 43 * RAD, HIT = { a: 63 * RAD, y: 98 }, WIN = { a0: 28.5 * RAD, a1: 37 * RAD, y0: 126.3, y1: 129.75 }, TOP = 152, RO = 56, RI = 45, YB = 1;
  // WIN: the window Sam Wilson goes out of, in the louvred band: the wall is open there and one louvre is gone.
  // How deep in the wound a point of the front wall is: above 0 the wall is gone.
  const wound = (a, y) => { const s = (a - HIT.a) * RO, h = y - HIT.y, tail = s < 0 ? 1 + sm(0, 50, -s) * .7 : 1; return 1 - Math.hypot(s / (27 * tail), (h - s * .12) / (s < 0 ? 19 - Math.min(9, -s * .16) : 21)) + (fbm(s * .16 + 40, h * .16, 3) - .5) * 1.15; };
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
    // the core, seen through the three gaps: floor upon floor of louvres behind the walls
    for (const c of [105, 225, 345]) { const b0 = (c - 21) * RAD, b1 = (c + 21) * RAD; P.arc('glass', 0, 37, b0, b1, YB, TOP - 5, { ends: false }); for (let y = 10; y < TOP - 8; y += 3.1) P.arc('slot', 36.5, 38.4, b0, b1, y, y + .9, { ends: false, inner: false, under: true }); for (const s of [-1, 1]) P.arc('wall', 34, 43, c * RAD + s * 11 * RAD - .035, c * RAD + s * 11 * RAD + .035, YB, TOP - 5); }
    // the roof: a disc with a well in it, skylights fanned out on one side, the helicopter pad let into the other
    const pad0 = 62 * RAD, pad1 = 104 * RAD, y = TOP + 3; P.arc('wall', 15, RI + .8, pad1, pad0 + TAU, TOP - 6, y, { top: 'roof', under: true }); P.arc('wall', 15, 25, pad0, pad1, TOP - 6, y, { top: 'roof', ends: false }); P.arc('wall', 25, RI + 5, pad0, pad1, TOP - 6, TOP - 2.6, { top: 'pad', under: true }); P.arc('pale', 14.2, 17, 0, TAU, y - 1, y + 1.5, { ends: false }); P.arc('pale', RI - 1.6, RI + .8, pad1, pad0 + TAU, y, y + .8); P.arc('dark', 14.4, 15.2, 0, TAU, TOP - 60, y, { ends: false }); P.arc('dark', 0, 15, 0, TAU, TOP - 62, TOP - 60, { ends: false });
    for (let i = 0; i < 9; i++) { const c = (178 + i * 14) * RAD; P.arc('dark', 22, 38, c - .045 - .02, c + .045 + .02, y - .5, y + .25, { step: .2 }); for (const s of [-1, 1]) P.arc('pale', 21, 39.5, c + s * .085 - .016, c + s * .085 + .016, y - .3, y + 1.5, { step: .2 }); for (let q = 0; q < 4; q++) P.arc('pale', 24 + q * 4, 24.6 + q * 4, c - .07, c + .07, y, y + .7, { step: .2 }); }
    { const c = (pad0 + pad1) / 2, q = [Math.sin(c) * 36, Math.cos(c) * 36]; P.at(q[0], TOP - 2.58, q[1], c, () => { P.arc('slot', 0, 9, 0, TAU, 0, .06, { ends: false, step: .2 }); P.arc('white', 7.6, 8.4, 0, TAU, .06, .1, { ends: false, step: .2 }); for (const s of [-1, 1]) P.box('white', s * 2.3, .06, 0, 1, .05, 7); P.box('white', 0, .06, 0, 4, .05, 1); }); }
    for (const [r, a, w, h, d] of [[30, 20, 5, 1.6, 3], [27, 40, 3, 2.4, 3], [40, 5, 7, 1.2, 2.4], [33, -20, 4, 1.8, 6], [40, -42, 3, 2, 3], [28, 130, 4, 2, 3], [39, 142, 6, 1.4, 3], [24, -5, 2, 1.4, 2]]) P.at(Math.sin(a * RAD) * r, y, Math.cos(a * RAD) * r, a * RAD, () => P.box('pale', 0, 0, 0, w, h, d)); P.rod('steel', [0, TOP - 60, 0], [0, TOP + 5, 0], .5); for (const [x, z, h] of [[6, -30, 16], [-8, -33, 11], [-34, 14, 9]]) P.rod('steel', [x, y, z], [x, y + h, z], .22);

    // ---- the block over the bridge, the lower one before it, and the tall one at its end
    P.shade = null; const slots = (x, z, w, y0, n, ry) => P.at(x, 0, z, ry, () => { P.box('glass', 0, y0, 0, w, n * 1.7, .5); for (let i = 0; i <= n; i++) P.box('pale', 0, y0 + i * 1.7 - .25, .1, w + .4, .5, 1.1); });
    P.box('wall', 4, -2, -72, 88, 64, 70, 1, 'roof'); P.box('wall', 4, -2, -146, 88, 64, 78, 1, 'roof'); P.box('wall', 61, 24, -78, 30, 20, 96, 1, 'roof'); P.box('wall', 57, -2, -42, 20, 26, 22); P.box('pale', 61, 43.6, -78, 30.8, 1.2, 96.8, 1, 'roof'); P.box('wall', 4, -2, -194, 98, 78, 22, 1, 'roof'); P.box('pale', 4, 75.4, -194, 99, 1.4, 23, 1, 'roof');
    for (const [x, z, w, d] of [[4, -37.6, 88, 1.4], [4, -184.4, 88, 1.4], [-39.4, -111, 1.4, 148], [47.4, -111, 1.4, 148]]) P.box('pale', x, 61.8, z, w, 1.6, d);
    slots(48.4, -154, 40, 46, 5, PI / 2); slots(76.3, -92, 34, 33, 3, PI / 2); slots(76.3, -56, 22, 26, 2, PI / 2); slots(53.4, -194, 16, 58, 6, PI / 2); slots(-40.3, -150, 46, 30, 8, -PI / 2); slots(-40.3, -70, 30, 40, 5, -PI / 2);
    for (let i = 0; i < 7; i++) P.box('wall', 73, -2, -104 - i * 6.4, 2.2, 27, 3); P.box('dark', 60, 2, -122, 24, 21, .6);
    // the road goes in on the city side and comes out on the island's
    P.at(48.2, 0, -80, 0, () => { P.box('dark', .3, 6, 0, .8, 17, 42); P.box('pale', .8, 22.6, 0, 1.6, 1.6, 46); for (const s of [-1, 0, 1]) P.box('pale', .8, 3, s * 21.8, 1.6, 20, 1.8); }); P.at(-40.2, 0, -108, 0, () => { P.box('dark', -.3, 6, 0, .8, 17, 42); P.box('pale', -.8, 22.6, 0, 1.6, 1.6, 46); });
    for (let i = 0; i < 90; i++) { const x = lerp(-36, 44, R()), z = lerp(-44, -178, R()); P.box(R() < .3 ? 'slot' : 'pale', x, 62, z, 2 + R() * 9, .4 + R() * 1.8, 2 + R() * 6, .75 + R() * .25); } for (const [x, z] of [[-26, -194], [-10, -194], [6, -194]]) { P.arc && P.at(x, 76.6, z, 0, () => { P.arc('pale', 0, 3, 0, TAU, 0, 1.6, { step: .4, ends: false }); P.ball('white', 0, 4.4, 0, 4); }); } for (const [x, z, h] of [[36, -194, 26], [28, -190, 14], [-30, -66, 18]]) P.rod('steel', [x, 62, z], [x, 76 + h, z], .3);

    // ---- the wings: three long roofs side by side with deep slots between them, stepping round to follow the island
    let px = 4, pz = -205, turn = 0; const ends = [];
    [[122, .17, 46], [122, .2, 40], [116, .16, 34]].forEach(([len, bend, h], i) => { turn += bend; P.at(px, 0, pz, turn, () => { P.box('wall', 0, -2, -len / 2, 78, h - 9, len + 8, 1, 'slot'); for (const s of [-1, 0, 1]) { P.box('wall', s * 29, h - 11.5, -len / 2, 18, 11.5, len + 4, 1, 'roof'); P.box('pale', s * 29, h - .2, -len / 2, 18.6, .8, len + 4.4, 1, 'roof'); } for (let q = 0; q < 14; q++) for (const s of [-1, 1]) P.box('glass', s * 14.5, h - 10.9, -6 - q * (len - 12) / 13, 10.4, .8, 5.4); P.box('wall', 0, h - 12, -len, 86, 14.4, 9, 1, 'roof'); for (const s of [-1, 1]) slots(s * 39.2, -len * .5, len * .55, 10, 4, s * PI / 2); });
      ends.push([px, pz, turn]); px -= Math.sin(turn) * len; pz -= Math.cos(turn) * len; });
    P.at(px, 0, pz, turn, () => { P.arc('wall', 0, 72, 118 * RAD, 242 * RAD, -2, 40, { top: 'roof' }); P.arc('pale', 68, 73, 118 * RAD, 242 * RAD, 39.6, 41.4, { top: 'roof' }); P.box('slot', 0, 40, -34, 34, .3, 20); P.rod('steel', [18, 40, -26], [18, 72, -26], .5); P.box('wall', 96, 18, -40, 62, 14, 44, 1, 'roof'); for (const u of [-24, 0, 24]) for (const s of [-1, 1]) P.box('wall', 96 + u, -6, -40 + s * 17, 5, 25, 5); for (const u of [-14, 2, 18]) P.ball('white', 96 + u, 36, -46, 4.4); });

    // ---- the crescent over the water before the tower, on legs, and the two bridges to it
    const c0 = -66 * RAD, c1 = 84 * RAD; P.arc('wall', 98, 106, c0, c1, 9, 25, { top: 'roof', under: true }); P.arc('wall', 124, 134, c0, c1, 9, 25, { top: 'roof', under: true }); P.arc('wall', 105, 125, c0, c1, 9, 13, { top: 'slot', under: true, ends: false }); for (const [u, v] of [[0, .045], [.3, .05], [.56, .04], [.94, .06]]) P.arc('wall', 105.5, 124.5, lerp(c0, c1, u), lerp(c0, c1, u + v), 12, 25, { top: 'roof' }); for (const r of [97.6, 133.4]) P.arc('pale', r, r + 1, c0, c1, 24.6, 26, { ends: false }); louvre(134, c0 + .1, c1 - .1, 15, 21, 3);
    for (let i = 0; i < 9; i++) { const a = lerp(c0 + .05, c1 - .05, i / 8); for (const r of [103, 129]) P.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, () => P.box('wall', 0, -6, 0, 6, 15.5, 5)); }
    for (const a of [-40 * RAD, 26 * RAD]) P.at(0, 0, 0, a, () => { P.box('wall', 0, 12, 77, 12, 7, 46, 1, 'slot'); for (const s of [-1, 1]) P.box('pale', s * 5.6, 19, 77, .9, 1.4, 46); P.box('wall', 0, -4, 78, 7, 16, 4); });
    // ---- four piers out into the river, each from where the shore is
    for (const [z, l] of [[-176, 150], [-292, 170], [-392, 170], [-486, 150]]) { let x = 30; for (; x < 420; x += 4) { const q = out(x, z), e = out(x + 14, z); if (W.wet(...q) && W.wet(...e)) break; } if (x > 400) continue; x -= 6; P.box('wall', x + l / 2, 2.2, z, l, 2.4, 9, 1, 'roof'); for (const s of [-1, 1]) P.box('pale', x + l / 2, 4.6, z + s * 4.2, l, 1, .5); for (let i = 1; i < 9; i++) P.box('wall', x + i * l / 9, -5, z, 2.4, 7.4, 6); P.box('wall', x + l, 1, z, 20, 5, 15, 1, 'roof'); P.box('wall', x + l + 4, 6, z, 9, 5, 9, 1, 'roof'); P.box('roof', x + 3, 2, z, 26, 3, 26); P.box('slot', x + 3, 5, z, 9, 2.4, 9); }
    P.into(g, M, 'Triskelion'); return g;
  }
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
    const W = await K.dc.build(S, { place: 'river', at: AT, season: 'summer', look: 'day', hour: 15.8, shadow: 330, mirror: { chop: .3 }, eye: [400, 180], treeReach: 2600, clear: built }), M = mats(); await pause();
    W.trees({ skip: (x, z) => built(x, z) || Math.abs(into(x, z)[0]) < 60 && into(x, z)[1] > -210 && into(x, z)[1] < -30 }); W.bank(); await pause();
    // the wood fills in round the buildings, where the survey's trees stop and the backdrop's are few
    { const R = rng(1932), L = []; for (let i = 0; i < 9000 && L.length < (W.lite ? 500 : 1500); i++) { const x = lerp(-620, 160, R()), z = lerp(-900, 230, R()); if (W.wet(x, z) || built(x, z) || Math.hypot(x - 50, z - 92) > 900 || x < -260 - (z + 120) * -.25) continue; if (Math.abs(z + 4 + (x - 55) * .21) < 24) continue; L.push([x, z, 9 + R() * 9, R() < .1 ? 2 : 0]); } W.trees({ more: L, skip: (x, z, h, k) => !L.some(q => q[0] === x && q[1] === z) }); }
    await pause(); const hq = headquarters(W, M); hq.updateMatrixWorld(true); await pause();

    // ---- the three carriers
    const ships = [], poses = SHIPS.map((s, i) => { const g = new T.Group(); ships.push(g); g.name = 'Helicarrier'; g.position.set(...s.p); g.rotation.set(s.roll * RAD, s.yaw * RAD, s.pitch * RAD, 'YZX'); S.add(g); CARRIER.hull({ lost: s.lost, scars: s.scars, seed: i + 1, near: !i }).into(g, M, 'Helicarrier'); g.updateMatrixWorld(true); return (x, y, z) => V(x, y, z).applyMatrix4(g.matrixWorld).toArray(); }); await pause();

    // ---- fire, smoke and dust
    const R = rng(77), puffs = [], put = (p, s, c, a, heat = 0) => puffs.push({ p, s, c: c.length ? c : [c, c * .97, c * .93], a, heat }), rnd = a => (R() - .5) * 2 * a, few = W.lite ? .5 : 1;
    // A column that leaves p and leans along d (metres), opening from s0 to s1; hot at its foot.
    const plume = (p, d, s0, s1, n, { tone = .13, hot = .1, a = .62, curl = .42, pale = .34 } = {}) => { n = n * few | 0; for (let i = 0; i < n; i++) { const u = Math.pow((i + R()) / n, 1.15), s = lerp(s0, s1, Math.pow(u, .8)), b = s * curl, e = u * 6, q = [p[0] + d[0] * u + rnd(b) + (fbm(e, 1, p[0]) - .5) * d[1] * .3 * u, p[1] + d[1] * Math.pow(u, .85) + rnd(b * .7), p[2] + d[2] * u + rnd(b) + (fbm(e, 5, p[0]) - .5) * d[1] * .3 * u]; put(q, s * (.75 + R() * .6), lerp(tone, pale, u) * (.8 + R() * .5), a * (1 - sm(.4, 1, u) * .88), u < hot ? (1 - u / hot) * (.55 + R() * .45) : 0); } };
    // A burst: fire at its heart, soot and dust thrown out round it, more to one side.
    const burst = (p, r, n, { to = [0, 0, 0], heat = 1, tone = .13 } = {}) => { n = n * few | 0; for (let i = 0; i < n; i++) { const v = V(rnd(1), rnd(1), rnd(1)).normalize(), u = Math.pow(R(), .6), q = [0, 1, 2].map(k => p[k] + (v.getComponent(k) + to[k]) * r * u); put(q, r * lerp(.5, .85, u) * (.7 + R() * .6), tone * (.8 + R() * .8), .92, heat * clamp(1.15 - u * .75 - R() * .35, 0, 1)); } };
    const [a, b, c] = poses;   // the smoke goes up and away over the island, behind the way they came
    const hit = (() => { const [x, z] = [Math.sin(HIT.a) * 55, Math.cos(HIT.a) * 55]; const q = out(x, z); return [q[0], HIT.y, q[1]]; })();
    // where the hull goes in
    burst([hit[0] - 1, hit[1] + 6, hit[2] - 4], 17, 46, { to: [.35, .25, -.3] }); burst([hit[0] - 5, hit[1] + 2, hit[2] + 25], 11, 26, { to: [.3, .2, .3] }); burst([hit[0] - 2, hit[1] + 15, hit[2] - 22], 12, 26, { to: [.1, .5, -.3], heat: .85 }); burst([hit[0] + 3, hit[1] - 20, hit[2] + 6], 10, 20, { to: [.6, -.3, 0], heat: .7 });
    plume([hit[0] + 2, hit[1] + 12, hit[2] - 16], [-70, 190, -86], 13, 62, 84, { hot: .12 }); plume([hit[0] + 2, hit[1] + 10, hit[2] + 10], [-20, 120, -40], 9, 34, 44, { hot: .12 });
    // dust and stone falling down the face, and where it lands
    for (let i = 0; i < 90 * few; i++) { const u = R(), q = out(Math.sin(HIT.a + rnd(.32)) * (60 + u * 14 + rnd(4)), Math.cos(HIT.a + rnd(.32)) * (60 + u * 14 + rnd(4))); put([q[0], hit[1] - 14 - u * 74, q[1]], 9 + u * 15 + R() * 6, .42 + R() * .16, .34 * (1 - u * .4)); }
    for (let i = 0; i < 70 * few; i++) { const t = R() * TAU, r = Math.sqrt(R()) * 34, q = out(Math.sin(HIT.a) * 78, Math.cos(HIT.a) * 78); put([q[0] + Math.cos(t) * r, 5 + R() * 15, q[1] + Math.sin(t) * r], 13 + R() * 15, .5 + R() * .16, .5); }
    // the deck of the one that hit
    plume(a(18, 2, 12), [-46, 130, -80], 7, 36, 44); plume(a(-54, 2, 8), [-40, 150, -96], 9, 46, 60); plume(a(-106, 2, -8), [-30, 110, -80], 6, 30, 34); plume(a(-66, 0, 62), [-40, 90, -70], 6, 28, 26); burst(a(62, -2, 32), 13, 26, { to: [0, .3, -.4] }); burst(a(-52, 3, 8), 7, 12, { to: [0, .5, -.2], heat: .9 }); burst(a(22, 2, 12), 6, 10, { to: [0, .5, -.2], heat: .9 });
    for (let i = 0; i < 16; i++) { const x = -130 + R() * 230, z = rnd(18); plume(a(x, 1, z), [-8, 22, -18], 2.4, 11, 9, { hot: .3 }); }
    // the other two, going down behind
    plume(b(28, 2, 4), [-60, 150, -110], 11, 60, 54); plume(b(-70, 2, 0), [-60, 140, -110], 12, 60, 54); burst(b(62, -4, -60), 15, 30, { to: [0, .2, -.2] }); plume(b(62, 0, -60), [-50, 120, -90], 10, 44, 40); burst(b(-30, -22, 0), 12, 22, { heat: .95 }); burst(b(118, -4, 4), 8, 14);
    plume(c(-40, 2, 0), [-60, 150, -110], 12, 62, 54); plume(c(84, 2, 0), [-60, 130, -100], 10, 50, 44); burst(c(-66, -3, 62), 15, 28); plume(c(-66, 0, 62), [-50, 110, -90], 10, 44, 36); burst(c(20, -20, 4), 11, 18);
    // spray where wreckage has gone into the river
    const splash = (x, z, h, r) => { if (!W.wet(x, z)) return; for (let i = 0; i < 60 * few; i++) { const u = R(), t = R() * TAU, k = r * (.15 + .55 * u + .5 * u * u) * Math.sqrt(R()); put([x + Math.cos(t) * k, 1.5 + Math.pow(R(), .8) * h * (1 - k / r * .55), z + Math.sin(t) * k], r * (.8 + R() * .7), [.66, .72, .75], .2); } for (let i = 0; i < 34 * few; i++) { const t = R() * TAU, k = r * (.7 + R() * 1.1); put([x + Math.cos(t) * k, 1, z + Math.sin(t) * k], r * (.8 + R() * .6), [.66, .72, .75], .12); } };
    splash(206, 150, 34, 11); splash(178, 40, 22, 8); splash(236, 86, 26, 9); splash(150, 232, 15, 6);
    TK.near = null; const who = TK.stage?.(S, { ship: ships[0], hq, M }) || {}; TK.smoke?.(put, { ship: ships[0], hq }); await pause();
    SMOKE.air(S, puffs, S._sun ? S._sun.position.clone().sub(S._sun.target.position).normalize() : V(-.62, .66, .3).normalize(), few); await pause();

    // ---- what is in the air: lumps of the wall, plates of the hull, sparks
    const { chunk, plate, spark } = SMOKE.bits(), Mx = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    const throwAt = (geo, mat, n, f, name) => { const o = new T.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { const { p, s: s0, c, q } = f(i), s = TK.near?.(p, name) ? s0.length ? [0, 0, 0] : 0 : s0; o.setMatrixAt(i, Mx.compose(V(...p), q || Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6)), s.length ? V(...s) : V(s * (.7 + R() * .9), s * (.35 + R() * .6), s * (.6 + R() * .7)))); o.setColorAt(i, C(c)); } o.name = name; o.castShadow = name !== 'Sparks'; o.receiveShadow = false; o.frustumCulled = false; o.userData.noContact = true; S.add(o); };
    const fly = (p, v, t) => [p[0] + v[0] * t, Math.max(.4, p[1] + v[1] * t - 4.9 * t * t), p[2] + v[2] * t], thrown = (w = 1) => { const t = Math.pow(R(), .7) * 3.7; return fly([hit[0] + rnd(6), hit[1] + rnd(18), hit[2] + rnd(30)], [(4 + R() * 24) * w, (R() - .3) * 22 * w, rnd(17) * w], t); };
    throwAt(chunk, std('#ffffff', .95), 900, () => ({ p: thrown(), s: .22 + Math.pow(R(), 6) * 3, c: ['#77736b', '#625e57', '#8a867d', '#4c4945'][R() * 4 | 0] }), 'Rubble'); throwAt(plate, std('#ffffff', .5, .5), 260, i => { const s = i % 3 ? a : b, p = i % 3 ? thrown(1.15) : s(rnd(130), -20 - R() * 90, rnd(60)); return { p, s: .3 + Math.pow(R(), 4) * 2.3, c: ['#4d5257', '#2c3034', '#666a6e'][R() * 3 | 0] }; }, 'Wreckage');
    const hot = std('#000000', 1, 0, { emissive: C('#ff9a3c'), emissiveIntensity: 7 }), up = V(1, 0, 0); throwAt(spark, hot, 420, i => { const o = i % 5 ? [hit[0] + rnd(5), hit[1] + rnd(14), hit[2] + rnd(26)] : (i % 2 ? b(62, -4, -60) : a(-52, 3, 8)), v = V((i % 5 ? .8 : 0) + rnd(1), rnd(.9) + .25, rnd(1)).normalize().multiplyScalar(14 + R() * 26), t = .3 + R() * 1.5, d = V(v.x, v.y - 9.8 * t, v.z), l = d.length(); return { p: fly(o, v.toArray(), t), s: [l * .07, .16, .16], c: '#ffffff', q: new T.Quaternion().setFromUnitVectors(up, d.divideScalar(l)) }; }, 'Sparks');
    // the light the fire throws
    for (const [p, i, r] of [[[hit[0] + 12, hit[1] + 14, hit[2]], 1.6, 60], [a(-52, 9, 8), 1.2, 40]]) { const l = new T.PointLight('#ff8a3a', i, r, 1.4); l.position.set(...p); S.add(l); }

    K.dc.split(S); S.far = 14000; const tall = innerWidth < innerHeight * .8;
    S.cam = tall ? { p: [500, 285, 290], t: [86, 104, 46], fov: 62 } : { p: [372, 226, 214], t: [54, 98, 0], fov: 50 };
    S.camPlanned = true; S.swing = 0; S.still = 1; S.maxPolar = 1.62; S.orbit = { az: [-.75, .62], dist: [.42, 1.5], polar: [.7, 1.6] };
    if (TK.cam) { Object.assign(S, { cam: TK.cam, near: .25, maxPolar: 2.7, camFloor: 1, orbit: { dist: [.3, 2.2], polar: [.25, 2.7] } }); const was = S.cull; S.cull = cam => { was?.(cam); const f = S._fit; if (f && f.min !== 45) { f.min = 45; f.r = 0; } }; }   // close up: the sun's shadow drawn finely round the eye
    const mark = (t, p) => S.label(t, ...p); for (const [k, t] of [['steve', 'Steve Rogers'], ['winterSoldier', 'The Winter Soldier'], ['sam', 'Sam Wilson']]) if (who[k]) mark(t, [who[k].x, who[k].y + .55, who[k].z]); mark('The Triskelion', [O[0], TOP + 24, O[1]]); mark('Project Insight helicarrier', a(-60, 26, 0)); mark('Helicarrier', b(0, 40, 0)); mark('Helicarrier', c(0, 40, 0)); mark('Theodore Roosevelt Bridge', [250, 30, -46]);
    S.dc = W;
  }
  const TK = K.dc.triskelion = { Pile, noise, FRONT, RO, RI, window: WIN };
  SC.triskelion = { at: AT, r: 900, sky: 0, bare: true, away: true, building: 'Building the Triskelion', build };
  SC.triskelion.points = () => Object.entries({ bay: 'In the glass bay', glass: 'Under the glass', sam: 'Sam Wilson', window: 'At the window' }).map(([id, name]) => ({ id, name, stand: s => { K.dc.triskelion.spot = s; } }));
})();
