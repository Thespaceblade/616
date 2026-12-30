// 616 | limousine: a big black saloon of the 2000s with an upright grille and cream seats, whole or as Vanko's whips leave it. Needs
// core/lib.js and core/racers.js (its triangles, its slicing and its paint). Any scene can call this file.
//   Iron Man 2 (2010): Happy Hogan drives Tony Stark's car onto the track at Monaco with Pepper Potts in the back.
//
//   LIMO.car(S, { x, y, z, ry, rx, rz, col, wreck, heat, seed })    -> a Group, forward +z, its left (the driver's side) at +x
//     wreck     true: the nose crushed and cut off ahead of the windscreen, the driver's side sliced away along its length, edges molten
//     userData.seats { driver, rear }     where the two sit: [x, y, z] of the hips in the car's frame
//   LIMO.doors(S, { x, y, z, ry, ... })     the upper half of the driver's side, as it lies on the road
//
// Measured after a long-bodied saloon of 5.83 m by 1.99 by 1.63 on a 3.57 m wheelbase. Not as in the film: no maker's badge, mascot or lettering,
// plain wheels, and the cuts are placed from two photographs of the film's car in storage (the side) and from descriptions of the scene (the half).
window.LIMO = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, sqrt } = Math, { Soup, slice, crumple, finish, place } = RACERS.kit, SIDES = [-1, 1], lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const L = 5.83, NOSE = 2.9, TAIL = -2.93, FA = 2.03, RA = -1.54, WR = .395, ARCH = .47, SILL = .2, CREAM = '#d9cdb4', CHROME = '#d4d8db';
  const small = () => !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full');
  // half the width along the car, and the height of its shoulder
  const wide = z => 1 - .07 * ss(2.2, NOSE, z) - .1 * ss(-2, TAIL, z), belt = z => z > 1.2 ? lerp(1.085, 1.03, ss(1.2, NOSE, z)) : z < -1.6 ? lerp(1.085, .97, ss(-1.6, TAIL, z)) : 1.085;
  // the flank's section, from the sill up and in over the shoulder: [half width, share of the height to the belt]
  const FLANK = [[.945, 0], [.985, .28], [.995, .5], [.985, .72], [.965, .88], [.925, .97], [.86, 1.0]];

  // A panel with a thickness, closed all round, so that a cut through it shows metal: P[row][column] outside, pushed in along `into`.
  function panel(q, P, into) {
    const I = P.map(r => r.map(p => { const d = into(p); return [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; })), n = P.length - 1, m = P[0].length - 1;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { q.quad(P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]); q.quad(I[i][j], I[i + 1][j], I[i + 1][j + 1], I[i][j + 1]); }
    for (let j = 0; j < m; j++) { q.quad(P[0][j], I[0][j], I[0][j + 1], P[0][j + 1]); q.quad(P[n][j], P[n][j + 1], I[n][j + 1], I[n][j]); } for (let i = 0; i < n; i++) { q.quad(P[i][0], P[i + 1][0], I[i + 1][0], I[i][0]); q.quad(P[i][m], I[i][m], I[i + 1][m], P[i + 1][m]); }
  }
  // a length of the flank, with the wheel arch cut out of it
  function flank(q, s, z0, z1, low = SILL + .1, top = 1) {
    const step = .09, n = max(3, Math.round((z1 - z0) / step)), Z = Array.from({ length: n + 1 }, (_, i) => lerp(z0, z1, i / n)); for (const a of [FA, RA]) for (const e of [-1, 1]) { const z = a + e * ARCH; if (z > z0 && z < z1) Z.push(z - e * .001, z + e * .004); } Z.sort((a, b) => a - b);
    const foot = z => { for (const a of [FA, RA]) if (abs(z - a) < ARCH) return WR + sqrt(ARCH ** 2 - (z - a) ** 2); return low; }, sec = FLANK.filter(f => f[1] <= top);
    panel(q, sec.map(([w, h]) => Z.map(z => { const y0 = foot(z), b = belt(z), y = max(y0, lerp(SILL, b, h)); return [s * w * wide(z), h === 0 ? y0 : y, z]; })), p => [-s * .035, p[1] > belt(p[2]) - .02 ? -.03 : 0, 0]);
  }
  const plate = (q, a, b, c, d, t) => { const u = new T.Vector3(...b).sub(new T.Vector3(...a)), v = new T.Vector3(...d).sub(new T.Vector3(...a)), n = u.cross(v).normalize().multiplyScalar(-t); panel(q, [[a, b], [d, c]], () => [n.x, n.y, n.z]); };

  function wheel(q, x, z, s) {
    const h = .13, n = small() ? 20 : 36, r = WR, X = v => x + v * s, f = P => s > 0 ? P : P.slice().reverse(), R = r * .7;
    q.on('rubber', '#1a1a1b'); q.spin(r, z, f([[X(-h * .8), R], [X(-h), r * .86], [X(-h * .85), r * .98], [X(-h * .6), r], [X(h * .6), r], [X(h * .85), r * .98], [X(h), r * .86], [X(h * .85), R]]), n);
    q.on('metal', '#c3c7ca'); q.spin(r, z, f([[X(h * .85), R], [X(h * .8), R * .93], [X(h * .1), R * .9], [X(0), 0]]), n); q.spin(r, z, f([[X(-h * .5), 0], [X(-h * .5), R * .95], [X(-h * .8), R]]), n); q.on('dark', '#2b2d30'); q.spin(r, z, f([[X(h * .2), R * .6], [X(h * .22), R * .3], [X(h * .24), 0]]), n);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; q.on('metal', CHROME); q.bar([X(h * .55), r + cos(a) * R * .14, z + sin(a) * R * .14], [X(h * .68), r + cos(a) * R * .93, z + sin(a) * R * .93], R * .115, 6); } q.on('metal', CHROME); q.spin(r, z, f([[X(h * .5), R * .24], [X(h * .85), R * .22], [X(h * .88), 0]]), 18);
  }

  // ---------------------------------------------------------------- the shell, in the pieces the cuts go through
  const TOPZ = [.42, .1, -.35, -.8, -1.22], roofY = z => 1.6 - .09 * ((z + .35) / .85) ** 2 * .7, ROOF = .6;
  function side(q, s, col) {                                                          // doors, their handles and bright line
    q.on('paint', col); flank(q, s, .125, 1.16); q.on('paint', col); flank(q, s, -.98, .115); q.on('metal', CHROME); for (const [a, b] of [[.13, 1.16], [-.98, .11]]) plate(q, [s * .925, 1.075, a], [s * .925, 1.075, b], [s * .9, 1.105, b], [s * .9, 1.105, a], .012);
    for (const z of [.02, .24]) { q.on('metal', CHROME); q.box(s * 1.0, .9, z, .03, .026, .2); } q.on('dark', '#0f1011'); q.box(s * .955, .62, .12, .05, .7, .012);
    q.on('dark', '#211f1d'); q.box(s * .9, .72, .64, .05, .5, .9); q.box(s * .9, .72, -.46, .05, .5, .9); q.on('dark', CREAM); q.box(s * .865, .76, .62, .03, .2, .7); q.box(s * .865, .76, -.44, .03, .2, .7);       // the doors' linings
  }
  function glassSide(q, s, col) {
    const A = [s * .9, 1.1, 1.14], B = [s * ROOF, 1.53, .4], at = (z, k) => [s * lerp(.9, ROOF + .02, k), lerp(1.1, roofY(min(z, .4)) - .05, k), z];
    q.on('paint', col); q.bar(A, B, .035, 6); q.on('metal', CHROME); q.bar(at(.12, 0), at(.12, 1), .03, 6); for (const [a, b] of [[at(-.92, 0), at(-.86, 1)]]) q.bar(a, b, .024, 6); q.on('metal', CHROME); q.bar(B, at(-.86, 1), .014, 5);
    if (s < 0) { q.on('glass', '#55636b'); q.quad(at(.94, .1), at(.15, 0), at(.15, 1), at(.42, .96)); q.on('glass', '#55636b'); q.quad(at(.09, 0), at(-.9, 0), at(-.85, 1), at(.09, 1)); }
    // the thick rear pillar, running into the wing
    q.on('paint', col); const C = (z, k) => [s * lerp(.9, ROOF, k), lerp(1.08, 1.55, k), z]; panel(q, [[C(-1.95, 0), C(-1.45, 0), C(-.96, 0)], [C(-1.72, .4), C(-1.32, .4), C(-.93, .4)], [C(-1.45, .75), C(-1.16, .75), C(-.9, .75)], [C(-1.2, 1), C(-1.02, 1), C(-.86, 1)]].map(r => s > 0 ? r : r), () => [-s * .04, 0, 0]);
  }
  function rear(q, col) {
    for (const s of SIDES) { q.on('paint', col); flank(q, s, TAIL + .05, -.99); q.on('paint', col); q.box(s * .93, SILL + .03, .25, .07, .15, 2.6); }
    // boot, rear screen, tail
    q.on('paint', col); const N = [-.86, -.45, 0, .45, .86]; panel(q, [-1.93, -2.2, -2.5, -2.75, -2.88].map(z => N.map(x => [x * wide(z) * (z < -2.7 ? .98 : 1), belt(z) + .035 * (1 - (x / .86) ** 2) - (z < -2.8 ? .04 : 0), z])), () => [0, -.03, 0]);
    q.on('glass', '#39444a'); q.quad([-.72, 1.1, -1.93], [.72, 1.1, -1.93], [.54, 1.55, -1.24], [-.54, 1.55, -1.24]); q.on('paint', col); panel(q, [.3, .55, .8, .95].map(y => N.map(x => [x * .98 * .9, y, TAIL + .1 * (x / .86) ** 2 + (y > .9 ? .03 : 0)])), () => [0, 0, .03]);
    q.on('metal', CHROME); q.box(0, .42, TAIL - .02, 1.66, .05, .05); q.on('dark', '#191a1b'); q.box(0, .28, TAIL + .1, 1.6, .16, .2); for (const s of SIDES) { q.on('paint', '#8c1420'); q.box(s * .76, .76, TAIL + .04, .13, .26, .06); q.on('metal', CHROME); q.box(s * .76, .76, TAIL + .05, .155, .285, .05); }
    // the floor, the bulkhead behind the seats
    q.on('dark', '#17181a'); q.box(0, .23, -.4, 1.8, .07, 3.5); q.box(0, .64, -1.42, 1.66, .8, .06); q.on('dark', '#1b1c1e'); q.box(0, .5, -2.1, 1.3, .5, 1.0); q.on('dark', '#1c1d1f'); q.box(0, .3, RA, 1.4, .12, .16);
    // roof
    q.on('paint', col); const X = [-1, -.62, -.25, .25, .62, 1]; panel(q, TOPZ.map(z => X.map(x => [x * ROOF, roofY(z) - .05 * x ** 4 - .015 * x * x, z])), () => [0, -.035, 0]); q.on('dark', CREAM); q.box(0, 1.515, -.4, 1.08, .012, 1.4);
    // windscreen
    q.on('glass', '#4a565c'); q.quad([-.8, 1.1, 1.22], [.8, 1.1, 1.22], [.55, 1.55, .42], [-.55, 1.55, .42]); q.on('paint', col); q.bar([-.56, 1.56, .42], [.56, 1.56, .42], .024, 6);
  }
  function cabin(q) {
    q.on('dark', '#1d1b1a'); q.box(0, .9, 1.02, 1.66, .3, .34, { rx: .16 }); q.on('dark', '#5b3520'); q.box(0, .9, .845, 1.6, .12, .02, { rx: .16 }); q.on('metal', CHROME); for (const x of [.28, .4, .52]) q.bar([x, .93, .835], [x, .93, .85], .045, 14);
    q.on('dark', '#1c1a19'); const W = [], c = [.4, .92, .7]; for (let i = 0; i <= 16; i++) { const a = i / 16 * 2 * PI; W.push([c[0] + cos(a) * .19, c[1] + sin(a) * .175, c[2] - sin(a) * .07]); } for (let i = 0; i < 16; i++) q.bar(W[i], W[i + 1], .014, 6); q.box(c[0], c[1], c[2] + .02, .13, .12, .04, { rx: -.35 }); q.bar(c, [.4, .82, .95], .025, 6); q.bar([.22, .92, .7], [.58, .92, .7], .013, 5);
    const seat = (x, z, w, back) => { q.on('dark', CREAM); q.loft([[z + .5, .4, .5], [z + .44, .38, .545], [z + .1, .36, .54], [z - .04, .36, .52]].map(([Z, a, b]) => [[-w, a, Z], [-w, b - .03, Z], [-w * .8, b, Z], [w * .8, b, Z], [w, b - .03, Z], [w, a, Z]].map(p => [p[0] + x, p[1], p[2]]).reverse())); q.on('dark', CREAM); q.loft([[.5, 0, .09], [.7, -.03, .1], [.95, -.09, .09], [back, -.15, .06]].map(([y, d, t]) => [[-w * .97, y, z + d + t * .6], [-w * .7, y, z + d + t], [w * .7, y, z + d + t], [w * .97, y, z + d + t * .6], [w * .97, y, z + d - t], [-w * .97, y, z + d - t]].map(p => [p[0] + x, p[1], p[2]])));
      for (const e of w > .5 ? [-.4, .4] : [0]) { q.on('dark', CREAM); q.box(x + e, back + .13, z - .16, .27, .17, .1, { rx: -.15 }); q.on('metal', CHROME); for (const k of [-.06, .06]) q.bar([x + e + k, back - .02, z - .15], [x + e + k, back + .07, z - .16], .008, 5); } for (let i = -1; i <= 1; i++) { q.on('dark', '#b8aa8e'); q.box(x + i * w * .42, .546, z + .24, .008, .006, .42); } };
    for (const s of SIDES) seat(s * .42, .2, .27, 1.05); seat(0, -1.05, .74, 1.08); q.on('dark', '#3a2417'); q.box(0, .47, .42, .2, .32, .95); q.on('dark', CREAM); q.box(0, .64, .3, .19, .05, .4);
  }
  function nose(q, col) {
    for (const s of SIDES) { q.on('paint', col); flank(q, s, 1.17, NOSE - .04); }
    q.on('paint', col); const N = [-.84, -.45, -.12, .12, .45, .84]; panel(q, [1.2, 1.7, 2.2, 2.6, 2.84].map(z => N.map(x => [x * wide(z), belt(z) + .05 * (1 - (x / .84) ** 2) + .012 * (abs(x) < .2 ? 1 : 0), z])), () => [0, -.028, 0]); q.on('metal', CHROME); q.box(0, 1.118, 2.0, .02, .012, 1.6, { rx: .035 });
    // the upright grille, four lamps, the bumper
    q.on('metal', CHROME); for (const s of SIDES) q.box(s * .325, .77, NOSE + .015, .05, .56, .1); q.box(0, 1.045, NOSE + .01, .7, .055, .11); q.box(0, .5, NOSE + .01, .7, .04, .1); for (let i = -7; i <= 7; i++) { q.on('metal', '#b9bec2'); q.box(i * .041, .77, NOSE + .035, .013, .5, .03); } q.on('dark', '#0b0c0d'); q.box(0, .77, NOSE - .03, .62, .52, .04);
    q.on('paint', col); for (const s of SIDES) q.box(s * .64, .74, NOSE - .05, .56, .56, .08, { ry: s * .16 }); for (const s of SIDES) { q.on('metal', CHROME); q.box(s * .63, .89, NOSE + .005, .34, .12, .03, { ry: s * .16 }); q.on('metal', '#eef2f4'); q.box(s * .63, .89, NOSE + .02, .3, .085, .02, { ry: s * .16 }); q.on('metal', CHROME); q.bar([s * .62, .66, NOSE - .02], [s * .63, .66, NOSE + .015], .085, 20); q.on('metal', '#eef2f4'); q.bar([s * .62, .66, NOSE], [s * .63, .66, NOSE + .022], .066, 18); q.quad([s * .63 - .06, .61, NOSE + .022], [s * .63 + .06, .61, NOSE + .022], [s * .63 + .06, .71, NOSE + .022], [s * .63 - .06, .71, NOSE + .022]); }
    q.on('paint', col); q.box(0, .37, NOSE + .02, 1.7, .2, .16); q.on('metal', CHROME); q.box(0, .4, NOSE + .1, 1.62, .03, .02); q.on('dark', '#141516'); q.box(0, .3, NOSE + .09, 1.1, .1, .03);
    // under the bonnet: a long V engine, its covers and hoses, the bulkhead
    q.on('metal', '#7d8387'); q.box(0, .58, 1.95, .62, .5, 1.05); for (const s of SIDES) { q.on('metal', '#a9afb3'); q.box(s * .2, .88, 1.95, .24, .12, .98, { rz: -s * .3 }); for (let i = 0; i < 6; i++) { q.on('metal', '#8a7f72'); q.pipe([[s * .32, .72, 1.52 + i * .16], [s * .46, .62, 1.52 + i * .16], [s * .44, .4, 1.5 + i * .12]], .024, 5); } q.on('metal', '#8f959a'); q.box(s * .62, .5, 1.9, .1, .13, 1.7); } q.on('dark', '#1a1b1d'); q.box(0, .96, 1.95, .2, .06, .8); q.box(0, .7, 2.72, 1.3, .5, .07); q.box(0, .68, 1.27, 1.6, .74, .05); q.on('dark', '#1c1d1f'); q.box(0, .3, FA, 1.4, .12, .16);
  }

  const CUT = { n: [.16, .2, 1], d: 1.52 }, WAIST = { n: [0, 1, .06], d: .66 };        // the slash ahead of the windscreen, the one along the side
  const SEATS = { driver: [.42, .6, .3], rear: [.4, .61, -.92] }, neg = c => [c.n.map(v => -v), -c.d];
  function group(list, o) { const G = new T.Group(); for (const [q, e, k] of list) { const g = finish(q, e, { ...o, ...k }); g.name = k?.name || 'Limousine'; if (k?.at) { g.position.set(...k.at); g.rotation.set(...k.turn, 'YXZ'); } G.add(g); } G.userData.keep = true; G.userData.seats = SEATS; return G; }
  function car(S, o = {}) {
    const col = o.col || '#0b0c10', seed = o.seed || 4, heat = o.heat ?? .8, back = new Soup(), left = new Soup(), front = new Soup();
    rear(back, col); cabin(back); side(back, -1, col); glassSide(back, -1, col); side(left, 1, col); if (!o.wreck) glassSide(left, 1, col); nose(front, col); for (const s of SIDES) { wheel(back, s * .86, RA, s); wheel(front, s * .86, FA, s); }
    let G; if (!o.wreck) G = group([[back], [left], [front]], {});
    else {
      crumple(front, .62, [-.25, .7, NOSE], seed); crumple(back, .1, null, seed + 2); crumple(left, .22, [1, .8, .1], seed + 1);
      const flankL = new Soup(); flank(flankL.on('paint', col), 1, 1.17, NOSE - .04);
      const e0 = slice(front, ...neg(CUT), seed), e1 = slice(left, WAIST.n, WAIST.d, seed + 3), post = new Soup(); glassSide(post, 1, col); const [m, d] = neg({ n: [0, 1, .3], d: 1.32 }), e2 = slice(post, m, d, seed + 5);   // of the pillars only what hangs from the roof
      G = group([[back, null, { damage: .12, seed }], [left, e1, { cut: WAIST, side: 1, heat, damage: .3, seed }], [post, e2, { cut: { n: [0, 1, .3], d: 1.32 }, side: -1, heat, seed }], [front, e0, { cut: CUT, side: -1, heat, damage: .4, seed, name: 'Limousine, nose', at: [-.16, -.02, .42], turn: [.035, -.2, -.03] }]], {});
    }
    place(G, S, o); G.name = 'Limousine'; return G;
  }
  function doors(S, o = {}) {
    const q = new Soup(), col = o.col || '#0b0c10'; side(q, 1, col); crumple(q, .3, [1, .9, .3], o.seed || 7); const [n, d] = neg(WAIST), e = slice(q, n, d, (o.seed || 7) + 3), G = finish(q, e, { cut: WAIST, side: -1, heat: o.heat ?? .6, damage: .35, seed: 7 }), H = new T.Group();
    G.position.set(-.87, -.98, 0); const lay = new T.Group(); lay.rotation.z = PI / 2 - .06; lay.add(G); lay.position.y = .13; H.add(lay); H.userData.keep = true; place(H, S, o); H.name = 'Limousine doors'; return H;
  }
  return { car, doors, SEATS, L };
})();
