// 616 | Rescue at the Monument (Spider-Man: Homecoming, 2016 in story), on the Washington Monument of districts/dc-landmarks.js.
// The film: a Chitauri core goes off in Ned's backpack in the lift. Spider-Man climbs the outside, jumps over a D.C. Metro Police
// helicopter and comes in by the south-west window. The cables part as he does; he catches the lift with a web thrown over the
// steel at the top of the shaft and braces his feet against the frame of its doors. Ned, Liz and Mr. Harrington are the last three.
// One frame of that. The Monument's top is cut open on a plane 3 m west of the middle, so the shaft can be seen from outside.
//   Real: the shaft's size and taper, the 0.46 m walls at 500 ft, the marble ribs, two windows to a face, the lift up the middle.
//   Judged by eye: the landing, the lift and its frame, who stands where, the helicopter's type and livery.
// Everything is in the Monument's own frame: x east, z south, y above its foot. K.dc.rescue(W, S) builds it and returns that frame's group.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, { std, C, rng, tex, cv } = K, D = K.dc, { V, kit, buf, meshOf, ashlar, paving, once } = D;
  const { H, S0, S1, HS, half } = D.marks.SHAFT, LEAN = (S1 - .12) / (H - HS);
  const TOP = 118, CUT = 144.6, XC = -3, FL = 152.35, LOW = 149.3, LZ = -1.35, R0 = 1.42;   // new marble from; the cut's foot and plane; the landing and the floor under it; the shaft's middle and half width
  const CAB = 150.75, CH0 = 2.45;                                                            // the lift hangs with its floor here
  const out = h => h < HS ? half(h) : S1 - (h - HS) * LEAN, inn = h => out(h) - (h < HS ? .46 : .24);
  const HX = HS + (S1 + XC) / LEAN, HI = HX - .24 / LEAN;                                     // where the cut comes out through the west slope: outside, inside

  // a flat piece through its corners, facing away from `from`
  function face(b, P, from, m = 4.9) {
    const a = V(...P[0]), n = V(...P[1]).sub(a).cross(V(...P[2]).sub(a)); if (n.lengthSq() < 1e-9) n.copy(V(...P[1]).sub(a).cross(V(...P[3]).sub(a))); n.normalize();
    const c = P.reduce((s, p) => s.add(V(...p)), V()).multiplyScalar(1 / P.length).sub(V(...from)); if (n.dot(c) < 0) { P = [...P].reverse(); n.negate(); }
    const q = b.p.length / 3, ax = Math.abs(n.x) > Math.abs(n.z); for (const p of P) { b.p.push(...p); b.n.push(n.x, n.y, n.z); b.u.push(...(Math.abs(n.y) > .8 ? [p[0] / m, p[2] / m] : [(ax ? p[2] : p[0]) / m, p[1] / m])); }
    for (let i = 1; i + 1 < P.length; i++) b.i.push(q, q + i, q + i + 1);
  }

  // ------------------------------------------------------------------ the marble from TOP up, hollow
  function marble(G) {
    const t = ashlar('marble', 8, 4, 3, 24, 190), mat = (c, o = {}) => std(c, .68, 0, { map: t.map, bumpMap: t.bumpMap, bumpScale: .02, ...o });
    const skin = buf(), inside = buf(), cut = buf(), mid = [0, 140, 0];
    // k: 0 south, 1 east, 2 north, 3 west. u runs along the face, r out from the middle.
    const at = (k, u, h, r) => [[u, h, r], [r, h, u], [u, h, -r], [-r, h, u]][k];
    // one course of a face between two heights, from u0 to u1 (null: its own corner), left out where a window is
    const strip = (k, h0, h1, u0, u1, f, b, from) => { const c = (u, h, s) => u == null ? s * f(h) : Math.max(-f(h), Math.min(f(h), u)); face(b, [at(k, c(u0, h0, -1), h0, f(h0)), at(k, c(u1, h0, 1), h0, f(h0)), at(k, c(u1, h1, 1), h1, f(h1)), at(k, c(u0, h1, -1), h1, f(h1))], from); };
    const W0 = 153.1, W1 = 154.02, WU = [[-1.71, -.99], [.99, 1.71]];
    for (const [f, b, sgn] of [[out, skin, 1], [inn, inside, -1]]) for (let k = 0; k < 4; k++) {
      const top = sgn > 0 ? H - .23 : H - 1.2, hx = sgn > 0 ? HX : HI, eps = 1e-4;
      const bands = [[TOP, CUT], [CUT, HS - eps], [HS + eps, W0], [W0, W1], [W1, hx], [hx, top]];
      for (const [h0, h1] of bands) {
        const open = h0 >= CUT && h1 <= hx; if (k === 3 && open) continue; const lo = open && k !== 1 ? XC : null, from = sgn > 0 ? mid : at(k, 0, (h0 + h1) / 2, 40);
        if (h0 === W0) { let u = lo; for (const [a, c] of WU) { strip(k, h0, h1, u, a, f, b, from); u = c; } strip(k, h0, h1, u, null, f, b, from); } else strip(k, h0, h1, lo, null, f, b, from);
      }
    }
    // window reveals: sill, head and cheeks through the wall
    for (let k = 0; k < 3; k++) for (const [a, c] of WU) { const m = at(k, (a + c) / 2, (W0 + W1) / 2, out(W0) - .3), o = h => out(h) + .001, i = h => inn(h) - .001; for (const P of [[at(k, a, W0, o(W0)), at(k, c, W0, o(W0)), at(k, c, W0, i(W0)), at(k, a, W0, i(W0))], [at(k, a, W1, o(W1)), at(k, c, W1, o(W1)), at(k, c, W1, i(W1)), at(k, a, W1, i(W1))], [at(k, a, W0, o(W0)), at(k, a, W1, o(W1)), at(k, a, W1, i(W1)), at(k, a, W0, i(W0))], [at(k, c, W0, o(W0)), at(k, c, W1, o(W1)), at(k, c, W1, i(W1)), at(k, c, W0, i(W0))]]) { const n = P.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4, s[2] + p[2] / 4], [0, 0, 0]), away = n.map((v, q) => v * 2 - m[q]); face(cut, P, away); } }
    // the sawn stone: the two walls' ends on the plane, the sloping west wall over it, the ledge at its foot
    const e = 1e-4; for (const s of [-1, 1]) for (const [h0, h1] of [[CUT, HS - e], [HS + e, HI], [HI, HX]]) face(cut, [[XC, h0, s * inn(h0)], [XC, h0, s * out(h0)], [XC, h1, s * out(h1)], [XC, h1, s * inn(h1)]], [0, h0, 0]);
    face(cut, [[XC, HI, -inn(HI)], [XC, HI, inn(HI)], [XC, HX, inn(HX)], [XC, HX, -inn(HX)]], [0, HI, 0]);
    { const o = out(CUT), i = inn(CUT), dn = [0, 100, 0]; face(cut, [[-o, CUT, -o], [-i, CUT, -o], [-i, CUT, o], [-o, CUT, o]], dn); for (const s of [-1, 1]) face(cut, [[-i, CUT, s * i], [XC, CUT, s * i], [XC, CUT, s * o], [-i, CUT, s * o]], dn); }
    G.add(meshOf(skin, mat('#dad4c8'), true)); const a = meshOf(inside, mat('#cfc7b8', { side: T.DoubleSide }), true); G.add(a);
    const saw = std('#efe9dc', .9, 0, { map: D.granite().map, side: T.DoubleSide }); G.add(meshOf(cut, saw, true));
    // the aluminium tip
    const tip = new T.Mesh(new T.ConeGeometry(.17, .23, 4, 1), std('#c9ccd0', .3, .8)); tip.position.y = H - .115; tip.rotation.y = PI / 4; G.add(tip);
  }

  // ------------------------------------------------------------------ floors, ribs, windows, the lift's steel frame
  function inner(G) {
    const k = kit(), R = rng(555), rib = D.stone('ribs', '#d8d0c0', .75, 2.6, ashlar('marble', 8, 4, 3, 24, 190), .02), slab = D.stone('landing', '#b9b2a4', .8, 2.2, paving(), .012), edge = std('#8d877b', .9), steel = std('#6f7d73', .55, .35), rail = std('#8f979b', .35, .8), brass = std('#a98c55', .35, .8), glass = std('#b8d4dc', .05, .1, { transparent: true, opacity: .3, depthWrite: false, envMapIntensity: 1.6 }), red = std('#a01512', .3, 0, { emissive: C('#ff2a18'), emissiveIntensity: .5 }), dark = std('#1a1c1f', .5, .3), soot = std('#141216', 1, 0);
    // marble ribs up the inside of the slopes, the beams that tie them
    for (const u of [-2.75, 0, 2.75]) for (const q of [0, 1, 2]) { const s = [[u, 1], [1, u], [u, -1]][q], P = h => { const r = inn(h) - .16; return q === 1 ? [r, h, u] : [u, h, s[1] * r]; }, top = HS + (S1 - .24 - Math.abs(u) - .2) / LEAN; if (q !== 1 && u < XC + .3) continue; const a = P(HS + .1), b = P(Math.min(top, 161)); const m = new T.Mesh(once('ribGeo', () => K.shared(new T.BoxGeometry(1, 1, 1))), rib), d = V(...b).sub(V(...a)), l = d.length(); m.position.copy(V(...a)).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(q === 1 ? .36 : .3, l, q === 1 ? .3 : .36); m.castShadow = m.receiveShadow = true; G.add(m); }
    // floors: the landing at 500 feet and the one under it, open to the shaft and to the cut
    const floor = (y, th, f) => { const r = y > HS ? 5 : inn(y - .1), z0 = LZ - R0 - .12, z1 = LZ + R0 + .12; for (const [a, b, c, d] of [[XC, r, z1, r], [XC, r, -r, z0], [R0 + .12, r, z0, z1]]) { k.box(f, '#ffffff', (a + b) / 2, y - .1, (c + d) / 2, b - a, .1, d - c); k.box(edge, '#ffffff', (a + b) / 2, y - th, (c + d) / 2, b - a - .02, th - .1, d - c - .02); } for (const z of [z0, z1]) k.box(steel, '#ffffff', (XC + R0) / 2, y - th - .12, z, R0 - XC, .16, .16); };
    floor(FL, .34, slab); floor(LOW, .34, slab);
    // glass in five of the windows; the south-west one is in pieces on the floor
    for (let q = 0; q < 3; q++) for (const u of [-1.35, 1.35]) { const r = out(153.55) - .16, p = q === 0 ? [u, r] : q === 1 ? [r, u] : [u, -r], broken = q === 0 && u < 0; if (!broken) k.box(glass, '#ffffff', p[0], 153.1, p[1], q === 1 ? .08 : .72, .92, q === 1 ? .72 : .08); for (const o of [-.33, .33]) k.box(dark, '#ffffff', p[0] + (q === 1 ? 0 : o), 153.1, p[1] + (q === 1 ? o : 0), .06, .92, .06); }
    for (let q = 0; q < 4; q++) for (const u of [-1.35, 1.35]) { if (q === 3) continue; const r = out(154.35) - .02, p = q === 0 ? [u, r] : q === 1 ? [r, u] : [u, -r]; k.put(k.geo.ball, red, '#ffffff', k.mx(p[0], 154.35, p[1], .07, .09, .07)); }
    // the frame: four posts, ties, guide rails, the two beams over the top and the sheave between them
    const beam = 156.35, foot = TOP + 2; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.box(steel, '#ffffff', sx * R0, foot, LZ + sz * R0, .11, beam - foot + .3, .11); } for (const sx of [-1, 1]) k.box(rail, '#ffffff', sx * (R0 - .1), foot, LZ, .05, beam - foot, .1);
    for (let y = foot; y < beam; y += 2.55) { if (y > LOW + .5 && y < FL + 2.6) continue; for (const s of [-1, 1]) { k.box(steel, '#ffffff', 0, y, LZ + s * R0, R0 * 2, .12, .1); k.box(steel, '#ffffff', s * R0, y, LZ, .1, .12, R0 * 2); if ((s > 0 || y < LOW) && y + 2.5 < beam) k.rod(steel, '#ffffff', [s * R0, y, LZ - R0], [s * R0, y + 2.5, LZ + R0], .03); } }
    for (const s of [-1, 1]) { k.box(steel, '#8a978d', 0, beam, LZ + s * .42, 6.2, .3, .16); k.box(steel, '#8a978d', s * R0, beam - .2, LZ, .16, .22, R0 * 2 + .3); }
    const wheel = new T.Mesh(once('sheave', () => K.shared(new T.TorusGeometry(.42, .07, 10, 40))), steel); wheel.position.set(0, beam + .55, LZ); wheel.castShadow = true; G.add(wheel); for (let i = 0; i < 6; i++) k.rod(steel, '#ffffff', [0, beam + .55, LZ], [Math.cos(i * PI / 3) * .4, beam + .55 + Math.sin(i * PI / 3) * .4, LZ], .025);
    // the landing's door frame: brass jambs and header, the two leaves pushed off their track by the load
    const dz = LZ + R0 + .1, dy = FL; for (const s of [-1, 1]) k.box(brass, '#ffffff', s * 1.02, dy, dz, .18, 2.3, .22); k.box(brass, '#d9c08a', 0, dy + 2.3, dz, 2.5, .28, .26);
    for (const s of [-1, 1]) { const m = new T.Mesh(once('ribGeo', () => K.shared(new T.BoxGeometry(1, 1, 1))), rail); m.scale.set(.78, 2.15, .05); if (s < 0) { m.position.set(-1.9, dy + .07, dz + .95); m.rotation.set(PI / 2, .04, .5); } else { m.position.set(1.52, dy + 1.1, dz + .16); m.rotation.set(.05, -.22, .06); } m.castShadow = m.receiveShadow = true; G.add(m); }
    // where the core went off: soot up the back of the frame and over the slope behind
    const burn = once('burn', () => K.shared(tex(cv(256, 256, g => {
      // soot: black with a little brown in it, thick at the middle and thinning to nothing well inside the edge, uneven as smoke leaves it
      const q = rng(9), L = Array.from({ length: 17 * 17 }, () => q()), sm = t => t * t * (3 - 2 * t), nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j), at = (a, b) => L[(b % 17) * 17 + a % 17]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
      const d = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = (x - 128) / 128, v = (y - 140) / (y < 140 ? 132 : 108), r = Math.hypot(u, v), e = sm(Math.max(0, Math.min(1, (1 - r) / .8))), n = nz(x / 34, y / 34) * .6 + nz(x / 13 + 5, y / 13 + 3) * .28 + nz(x / 5 + 9, y / 5 + 1) * .12, a = e * e * Math.max(0, Math.min(1, .35 + 1.1 * n)) * .9, k = (y * 256 + x) * 4; d.data[k] = 24; d.data[k + 1] = 20; d.data[k + 2] = 17; d.data[k + 3] = a * 255; }
      g.putImageData(d, 0, 0); })))), bm = std('#ffffff', 1, 0, { map: burn, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    for (const [w, h, y] of [[5.6, 5.2, 155.4]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), bm); m.position.set(inn(y) - .02, y, LZ); m.rotation.set(0, -PI / 2, 0); m.rotateX(Math.atan(LEAN)); G.add(m); const n = m.clone(); n.position.set(.2, y, -inn(y) + .02); n.rotation.set(Math.atan(LEAN), 0, 0); G.add(n); }
    // the broken pane: shards on the landing, a few still in the frame
    const sh = std('#cfe6ec', .06, .2, { transparent: true, opacity: .72, side: T.DoubleSide, envMapIntensity: 2 }), g = new T.BufferGeometry(), P = []; const shard = (x, y, z, s, flat) => { const a = R() * 6.3, c = V(x, y, z), e = [0, 2.1 + R() * .6, 4 + R() * .7].map(o => { const v = V(Math.cos(a + o) * s * (.5 + R()), flat ? R() * .05 : Math.sin(a + o) * s * (.5 + R()), flat ? Math.sin(a + o) * s * (.5 + R()) : (R() - .5) * s); return v.add(c); }); for (const v of e) P.push(v.x, v.y, v.z); };
    for (let i = 0; i < 130; i++) { const d = Math.pow(R(), 1.3) * 3.6; shard(-1.35 + (R() - .5) * (.7 + d * .9), FL + .02, 4.55 - d, .03 + R() * .1, true); } for (let i = 0; i < 46; i++) { const d = R() * 3; shard(-1.35 + (R() - .5) * (.7 + d * .7), 153.5 - d * .1 + (R() - .5) * 1.1, 4.3 - d, .02 + R() * .06, false); } for (let i = 0; i < 16; i++) { const a = i / 16 * 6.3; shard(-1.35 + Math.cos(a) * .34, 153.56 + Math.sin(a) * .42, out(153.55) - .16, .05 + R() * .06, false); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, sh); m.name = 'Broken glass'; G.add(m);
    // a rope line and two posts by the east windows, knocked over
    for (const [x, z] of [[3.4, 1.2], [3.4, 2.6]]) { k.drum(brass, '#ffffff', x, FL, z, .15, .03); k.pole(brass, '#ffffff', x, FL, z, .025, .95); }
    for (const z of [LZ - R0 - .2, LZ + R0 + .2]) { for (let x = XC + .15; x < R0 + .2; x += .72) k.pole(brass, '#ffffff', x, LOW, z, .02, 1.02); for (const y of [.55, 1.02]) k.rod(brass, '#ffffff', [XC + .15, LOW + y, z], [R0 + .15, LOW + y, z], .022); }
    const board = once('monumentBoard', () => K.shared(tex(cv(512, 256, c => { c.fillStyle = '#1f2d3a'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#e9e2d2'; c.fillRect(24, 24, 150, 208); c.fillStyle = '#1f2d3a'; c.beginPath(); c.moveTo(88, 214); c.lineTo(92, 66); c.lineTo(99, 44); c.lineTo(106, 66); c.lineTo(110, 214); c.fill(); c.fillStyle = '#e9e2d2'; c.font = '700 26px Georgia, serif'; c.fillText('Washington Monument', 196, 56, 290); c.globalAlpha = .7; for (let i = 0; i < 8; i++) c.fillRect(196, 84 + i * 18, 270 - i * 37 % 80, 6); })))), bm2 = std('#ffffff', .55, 0, { map: board });
    for (const [x, z, ry] of [[4.68, -3, -PI / 2], [4.68, 0, -PI / 2], [4.68, 3, -PI / 2], [1.8, 4.68, PI], [2.2, -4.68, 0], [-1.2, -4.68, 0]]) { const m = new T.Mesh(new T.PlaneGeometry(1.7, .85), bm2); m.position.set(x, LOW + 1.5, z); m.rotation.y = ry; m.receiveShadow = true; G.add(m); }
    k.finish(G, { name: 'Landing' });
    return { beam, door: dz };
  }

  // ------------------------------------------------------------------ the lift: brushed steel and glass, its roof blown through
  function lift(G, beam) {
    const g = new T.Group(); g.position.set(0, CAB, LZ); g.rotation.set(.045, 0, -.035); G.add(g); const k = kit(), w = 2.3, d = 2.2, h = CH0, x = w / 2, z = d / 2;
    const steel = std('#a9afb3', .32, .8), frame = std('#5a6266', .4, .7), floor = std('#4b4640', .85), glass = std('#c4dde4', .05, .1, { transparent: true, opacity: .07, depthWrite: false, envMapIntensity: 1.1 }), hot = K.emis('#b45cff', 2.6), black = std('#17131a', 1), cable = std('#6d7276', .45, .7);
    k.box(frame, '#ffffff', 0, -.16, 0, w, .16, d); k.box(floor, '#ffffff', 0, 0, 0, w - .06, .03, d - .06);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(steel, '#ffffff', a * (x - .04), 0, b * (z - .04), .08, h, .08);
    // back wall and east side in panels with glass over a rail; the west side is all glass; the doors on the south stand open
    k.box(steel, '#ffffff', 0, 0, -z + .02, w, .95, .04); k.box(glass, '#ffffff', 0, .95, -z + .02, w, h - 1.2, .03); k.box(steel, '#ffffff', x - .02, 0, 0, .04, .95, d); k.box(glass, '#ffffff', x - .02, .95, 0, .03, h - 1.2, d); k.box(glass, '#ffffff', -x + .02, .05, 0, .03, h - .3, d);
    for (const s of [-1, 1]) k.box(steel, '#ffffff', s * (x - .22), 0, z - .02, .4, h - .2, .04); k.rod(frame, '#ffffff', [-x + .12, .98, -z + .1], [x - .12, .98, -z + .1], .022); k.rod(frame, '#ffffff', [x - .1, .98, -z + .1], [x - .1, .98, z - .1], .022);
    // the roof, with a ragged hole through it: plates bent up round the edge, still hot
    const q = rng(77), n = 26, ring = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, r = .42 + q() * .3; return [Math.cos(a) * r + .1, Math.sin(a) * r - .1]; }), b = buf(), lit = buf(), sq = a => { const c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(s)); return [c / m * x, s / m * z]; };
    for (let i = 0; i < n; i++) { const p = ring[i], r = ring[(i + 1) % n], a = sq(i / n * 2 * PI), c = sq((i + 1) / n * 2 * PI); for (const [y, f] of [[h, -9], [h - .09, 9]]) face(b, [[p[0], y, p[1]], [r[0], y, r[1]], [c[0], y, c[1]], [a[0], y, a[1]]], [0, h + f, 0]); const up = .12 + q() * .3, o = 1.05 + q() * .25, m = [(p[0] + r[0]) / 2 * o, h + up, (p[1] + r[1]) / 2 * o]; face(b, [[p[0], h, p[1]], [r[0], h, r[1]], m], [m[0] * 3, h, m[2] * 3]); face(lit, [[p[0], h - .09, p[1]], [r[0], h - .09, r[1]], [r[0], h, r[1]], [p[0], h, p[1]]], [p[0] * 4, h, p[1] * 4]); }
    const roof = meshOf(b, std('#5b5f63', .6, .6, { side: T.DoubleSide }), true); g.add(roof); hot.side = T.DoubleSide; const l = meshOf(lit, hot); l.receiveShadow = false; g.add(l);
    for (const [a, c] of [[0, -z], [0, z], [-x, 0], [x, 0]]) k.box(frame, '#ffffff', a * .97, h - .02, c * .97, a ? .08 : w, .1, a ? d : .08);
    // the sling the cables were made fast to; the cables' ends, sprung
    k.box(frame, '#ffffff', 0, h + .3, 0, w + .1, .16, .14); for (const s of [-1, 1]) k.box(frame, '#ffffff', s * (x + .02), -.2, 0, .1, h + .5, .14);
    // cracks of the core's light over the back wall
    for (let i = 0; i < 9; i++) { let p = [.1 + (q() - .5) * .3, h - .1, -z + .06]; for (let j = 0; j < 5; j++) { const r = [p[0] + (q() - .5) * .4, p[1] - .1 - q() * .2, p[2]]; k.rod(hot, '#ffffff', p, r, .008 - j * .001); p = r; } }
    k.finish(g, { name: 'Lift' });
    const wire = (parent, P, r, m) => { const o = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => V(...p))), 40, r, 5), m); o.castShadow = true; parent.add(o); };
    for (const [a, c, e] of [[-.5, .5, .3], [-.62, .2, -.5], [.45, .6, .6], [.55, .9, -.35]]) wire(g, [[a, h + .42, 0], [a * 1.05, h + .42 + c, e * .4], [a * 1.5, h + .5 + c * .8, e], [a * 1.8, h + .1, e * 1.7]], .016, cable);
    // the other ends, hanging from the sheave
    for (const [a, c, e] of [[.36, 1.7, .1], [.42, 1.25, -.14], [-.4, .9, .12]]) { wire(G, [[a, beam + .55, LZ], [a * 1.05, beam - c * .5, LZ + e], [a * 1.3, beam - c, LZ + e * 2.4]], .016, cable); for (let i = 0; i < 6; i++) wire(G, [[a * 1.3, beam - c + .02, LZ + e * 2.4], [a * 1.3 + (q() - .5) * .16, beam - c - .1, LZ + e * 2.4 + (q() - .5) * .16], [a * 1.3 + (q() - .5) * .3, beam - c - .16, LZ + e * 2.4 + (q() - .5) * .3]], .004, cable); }
    return g;
  }

  // ------------------------------------------------------------------ people
  const skins = ['#d6956e', '#704634', '#bf805d', '#e7b990'], tinted = new Map();
  // o.wear: a jacket colour for outfit 'tailored'; o.skin; o.hairCol
  function person(S, parent, kind, at, ry, o = {}) {
    const { wear, skin, hold, ...r } = o, f = CH.figure({ add: x => parent.add(x), up: fn => S.up(fn), scene: S.scene }, kind, at[0], at[2], { y: at[1], ry, ...r });
    const to = { '323541': wear, '645e48': wear }; if (skin) for (const s of skins) to[s.slice(1)] = skin;
    f.traverse(m => { if (!m.isMesh || Array.isArray(m.material) || !m.material.color) return; const c = to[m.material.color.getHexString()]; if (!c) return; const key = m.material.uuid + c; if (!tinted.has(key)) { const n = m.material.clone(); n.color.set(c); tinted.set(key, n); } for (const p of ['kit']) if (m.userData[p]) m.userData[p] = tinted.get(key); m.material = tinted.get(key); });
    if (hold) S.up(() => hold(f.rig, f)); return f;
  }
  const GOLD = '#c8961c';   // Midtown's decathlon blazers

  function people(S, G, cab, door) {
    const all = {}, reach = (a, ...p) => a.reach(...p);
    // ---- in the lift: Ned reaching for the landing, Liz behind him
    all.ned = person(S, cab, 'civilian', [-.42, .03, .42], .15, { outfit: 'tailored', build: 'heavy', wear: GOLD, skin: '#b9825c', hair: 'short', hold: r => { reach(r.arms[1], .3, .86, .42, 1, -.4, -.4); reach(r.arms[0], -.32, .8, .4, -1, -.4, -.4); r.head.rotation.set(-.42, 0, 0); } });
    all.liz = person(S, cab, 'civilian', [.42, .03, -.3], -.35, { outfit: 'tailored', build: 'female', wear: GOLD, skin: '#8d5a3e', hair: 'long', hold: r => { reach(r.arms[1], .46, .34, .2, 1, -.3, -1); reach(r.arms[0], -.2, .42, .34, -1, -.5, -.3); r.head.rotation.set(-.5, .15, 0); } });
    // ---- on the landing's edge: Mr. Harrington just out on hands and knees, a ranger over him, another holding a hand down to Ned
    all.harrington = person(S, G, 'civilian', [.55, FL - .02, door + .95], .15, { outfit: 'student', skin: '#e7b990', pose: 'crouch', hair: 'short', hold: r => { r.trunk.rotation.x = 1.05; reach(r.arms[0], -.25, .06, .52, -1, 0, -1); reach(r.arms[1], .27, .08, .52, 1, 0, -1); r.head.rotation.set(-.6, 0, 0); } });
    all.ranger = person(S, G, 'civilian', [-.42, FL - .02, door + .45], PI, { outfit: 'uniform', wear: '#6f6b55', skin: '#d6956e', pose: 'crouch', hold: r => { r.trunk.rotation.x = 1.0; reach(r.arms[1], .08, .8, .58, 1, 0, -1); reach(r.arms[0], -.24, .16, .56, -1, 0, -1); r.head.rotation.set(-.15, 0, 0); } });
    all.guide = person(S, G, 'civilian', [1.75, FL, door + 1.5], -2.1, { outfit: 'uniform', wear: '#6f6b55', build: 'female', skin: '#704634', hold: r => { reach(r.arms[0], -.3, .3, .5, -1, -.4, -.5); reach(r.arms[1], .3, .36, .5, 1, -.4, -.5); r.head.rotation.set(.25, 0, 0); } });
    // ---- already out: Flash and his trophy, Abe, Cindy and Sally, all looking up at the ceiling
    all.flash = person(S, G, 'civilian', [-1.95, FL, 2.35], -2.75, { outfit: 'tailored', wear: GOLD, skin: '#bf805d', hair: 'short', hold: r => { reach(r.arms[0], -.13, .3, .3, -1, -.6, -.6); reach(r.arms[1], .13, .36, .3, 1, -.6, -.6); r.head.rotation.set(-.5, 0, 0); } });
    all.abe = person(S, G, 'civilian', [.3, FL, 3.55], PI - .1, { outfit: 'tailored', wear: GOLD, skin: '#704634', hair: 'short', hold: r => { r.head.rotation.set(-.42, -.1, 0); } });
    all.cindy = person(S, G, 'civilian', [1.35, FL, 3.75], PI + .25, { outfit: 'tailored', build: 'female', wear: GOLD, skin: '#e7b990', hair: 'long', hold: r => { reach(r.arms[0], -.08, .56, .24, -1, -.8, 0); reach(r.arms[1], .08, .56, .24, 1, -.8, 0); r.head.rotation.set(-.35, 0, 0); } });
    all.sally = person(S, G, 'civilian', [2.6, FL, 3.3], PI + .7, { outfit: 'tailored', build: 'female', wear: GOLD, skin: '#d6956e', hold: r => { reach(r.arms[0], -.1, .3, .32, -1, -.5, 0); r.head.rotation.set(-.35, 0, 0); } });
    // the trophy
    const k = kit(), gold = std('#d8b04a', .25, .9), wood = std('#3b2a1e', .5); k.at(0, 0, 0, 0, () => { k.box(wood, '#ffffff', 0, 0, 0, .16, .08, .16); k.pole(gold, '#ffffff', 0, .08, 0, .02, .1); k.drum(gold, '#ffffff', 0, .18, 0, .07, .16); k.put(k.geo.ball, gold, '#ffffff', k.mx(0, .2, 0, .07, .07, .07)); }); const t = new T.Group(); k.finish(t, { name: 'Trophy' }); t.position.set(0, .22, .33); all.flash.rig.trunk.add(t);

    // ---- Spider-Man: feet on the header of the doors, leaning out over the landing with all his weight on the line
    const SP = V(-.15, FL + 2.6, door + .06), up = V(-.06, .5, .86).normalize(), fw = V(-.1, .86, -.5); fw.addScaledVector(up, -fw.dot(up)).normalize(); const right = up.clone().cross(fw);
    const hold = new T.Group(); hold.position.copy(SP); hold.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, fw)); G.add(hold);
    const f = all.spidey = CH.figure({ add: x => hold.add(x), up: fn => S.up(fn), scene: S.scene }, 'spiderman-homecoming', 0, 0, { pose: 'web-pull', hands: 'fist' });
    S.up(() => { const r = f.rig; r.trunk.rotation.set(.12, 0, 0); r.arms[0].reach(-.14, .62, .5, -1, -.7, 0); r.arms[1].reach(.12, .4, .46, 1, -.9, 0); r.head.rotation.set(.62, .22, 0); });
    return { all, hold };
  }

  // ------------------------------------------------------------------ webs
  function webs(S, G, cab, f, beam) {
    const silk = std('#f4f6f8', .45, 0, { emissive: C('#8d949c'), emissiveIntensity: .5 }), R = rng(616), b = [], q = V(), one = new T.CylinderGeometry(1, 1, 1, 6, 1, true), M = new T.Matrix4(), Q = new T.Quaternion(), Y = V(0, 1, 0);
    const span = (a, c, r) => { const d = c.clone().sub(a), l = d.length(); if (l < 1e-3) return; b.push(M.compose(a.clone().addScaledVector(d, .5), Q.setFromUnitVectors(Y, d.normalize()), V(r, l, r)).clone()); };
    const sag = (a, c, r, s, n = 7) => { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, v = a.clone().lerp(c, t); v.y -= Math.sin(t * PI) * s; span(p, v, r); p = v; } };
    const splat = (c, n, axis, s = .3) => { const e = axis === 'y' ? [V(1, 0, 0), V(0, 0, 1)] : axis === 'x' ? [V(0, 1, 0), V(0, 0, 1)] : [V(1, 0, 0), V(0, 1, 0)], P = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + R() * .3, r = s * (.6 + R() * .7), p = c.clone().addScaledVector(e[0], Math.cos(a) * r).addScaledVector(e[1], Math.sin(a) * r); span(c, p, .007); P.push(c.clone().lerp(p, .55)); } P.forEach((p, i) => span(p, P[(i + 1) % n], .004)); };
    let done = 0; S.up(() => { if (done++ !== 1) return; G.updateMatrixWorld(true); const L = o => G.worldToLocal(o), hand = i => L(f.rig.hands[i].getWorldPosition(V())), h0 = hand(0), h1 = hand(1), over = V(-.1, beam + .34, LZ + .5), back = V(-.05, beam + .3, LZ - .34), top = (x, y, z) => L(cab.localToWorld(V(x, y, z)));
      // the line: his hands, up over the beams, down to the lift's sling, where it splits and takes hold
      const P = [V(0, 0, 0), V(.03, 0, .02), V(-.03, 0, .03)]; for (const o of P) { span(h0, over.clone().add(o), .022); span(over.clone().add(o), back.clone().add(o), .022); } span(h1, h0, .024);
      const knot = V(-.04, FL + 2.55, LZ - .1); for (const o of P) span(back.clone().add(o), knot, .022); for (const [x, y, z] of [[-1.05, CH0 + .4, 0], [1.05, CH0 + .4, 0], [-.45, CH0 + .4, .05], [.5, CH0 + .4, -.05], [-1.05, CH0 + .05, .95], [1.05, CH0 + .05, .95], [-1.05, CH0 + .05, -.95], [1.05, CH0 + .05, -.95]]) { const p = top(x, y, z); span(knot, p, .012); splat(p, 7, 'y', .16); }
      splat(over, 9, 'y', .34); splat(back, 8, 'y', .3);
      // stays from the lift to the frame, thrown as it fell
      for (const [a, c] of [[[-1.1, 1.9, 1.05], [-R0, FL + 1.5, LZ + R0]], [[1.1, 1.8, 1.05], [R0, FL + 1.7, LZ + R0]], [[-1.1, 2.2, -1.05], [-R0, FL + 2.7, LZ - R0]], [[1.1, 2.1, -1.05], [R0, FL + 2.4, LZ - R0]]]) { const p = top(...a), e = V(...c); span(p, e, .011); splat(e, 6, 'z', .18); }
      const wk = K.kit({ tint: false, cull: false, receive: () => false, each: m => { m.name = 'Web'; } }); b.forEach(x => wk.part(one, silk, null, x)); wk.finish(G, true); });
  }

  // ------------------------------------------------------------------ the D.C. police helicopter, a light single with a glass nose. x forward.
  function helicopter(S, G, at, ry, bank) {
    const g = new T.Group(); g.position.set(...at); g.rotation.set(bank[0], ry, bank[1], 'YXZ'); G.add(g); const k = kit(), white = std('#e9edf0', .28, .25), blue = std('#173a7a', .3, .3), glass = std('#1b2a33', .06, .5, { envMapIntensity: 1.8 }), dark = std('#1b1e21', .5, .5), grey = std('#8b9296', .4, .6), redM = K.emis('#ff2a18', 2.2);
    // the hull in rings: [x, middle height, half height, half width]
    const N = 28, hull = [[2.62, -.42, .04, .04], [2.5, -.4, .24, .26], [2.2, -.32, .5, .52], [1.7, -.16, .76, .74], [1.1, .02, .94, .86], [.4, .1, 1.0, .9], [-.5, .1, 1.0, .9], [-1.2, .14, .92, .82], [-1.9, .26, .7, .6], [-2.5, .42, .42, .38], [-3.1, .52, .28, .26], [-5.2, .62, .19, .17], [-7.2, .74, .13, .12]];
    const pt = (r, a) => { const c = Math.cos(a), s = Math.sin(a), e = .82; return [r[0], r[1] + Math.sign(s) * Math.abs(s) ** e * r[2], Math.sign(c) * Math.abs(c) ** e * r[3]]; }, fine = []; for (let i = 0; i + 1 < hull.length; i++) for (let j = 0; j < 3; j++) fine.push(hull[i].map((v, q) => v + (hull[i + 1][q] - v) * j / 3)); fine.push(hull[hull.length - 1]);
    const pos = [], sets = { w: [], b: [], g: [] }; for (const r of fine) for (let j = 0; j < N; j++) pos.push(...pt(r, j / N * 2 * PI));
    for (let i = 0; i + 1 < fine.length; i++) for (let j = 0; j < N; j++) { const x = (fine[i][0] + fine[i + 1][0]) / 2, s = Math.sin((j + .5) / N * 2 * PI), y = fine[i][1] + s * fine[i][2], nose = x > .95 && y > -.42 && y < .72 + (x < 1.5 ? .1 : 0), side = x < .8 && x > -1.05 && y > .12 && y < .74 && !(x > -.2 && x < -.08), band = y < -.3 && y > -.62 || x < -3.1 && s < .2, a = i * N + j, b = i * N + (j + 1) % N; sets[nose || side ? 'g' : band ? 'b' : 'w'].push(a, b, b + N, a, b + N, a + N); }
    const whole = new T.BufferGeometry(); whole.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); whole.setIndex([...sets.w, ...sets.b, ...sets.g]); whole.computeVertexNormals(); { const n = whole.attributes.normal, p = whole.attributes.position; let f = 0; for (let i = 0; i < p.count; i++) f += n.getZ(i) * p.getZ(i); if (f < 0) { for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; for (const k in sets) sets[k].reverse(); } }   // facing out
    for (const [n, m] of [['w', white], ['b', blue], ['g', glass]]) { const q = new T.BufferGeometry(); q.setAttribute('position', whole.attributes.position); q.setAttribute('normal', whole.attributes.normal); q.setIndex(sets[n]); const o = new T.Mesh(q, m); o.castShadow = o.receiveShadow = true; g.add(o); }
    // engine cowl, mast, tail
    k.put(k.geo.ball, white, '#ffffff', k.mx(-.75, 1.22, 0, 1.35, .42, .52)); k.box(dark, '#ffffff', -1.75, 1.05, 0, .5, .3, .42); k.pole(grey, '#ffffff', -.35, 1.4, 0, .07, .75); k.drum(grey, '#ffffff', -.35, 2.02, 0, .2, .12);
    k.box(blue, '#ffffff', -7.25, .5, 0, .62, 1.5, .09); k.box(white, '#ffffff', -7.25, 1.2, 0, .5, .18, .1); k.box(blue, '#ffffff', -7.1, -.1, 0, .42, .7, .07); k.box(white, '#ffffff', -5.9, .62, 0, .55, .06, 2.3); for (const s of [-1, 1]) k.box(blue, '#ffffff', -5.9, .42, s * 1.15, .6, .5, .05);
    // skids, searchlight under the nose, camera ball, beacons
    for (const s of [-1, 1]) { k.rod(grey, '#ffffff', [1.9, -1.62, s * 1.02], [-1.7, -1.62, s * 1.02], .045); k.rod(grey, '#ffffff', [1.9, -1.62, s * 1.02], [2.25, -1.42, s * 1.02], .045); for (const x of [.95, -.95]) k.rod(grey, '#ffffff', [x, -.75, s * .5], [x, -1.62, s * 1.02], .04); }
    k.put(k.geo.ball, dark, '#ffffff', k.mx(1.7, -1.02, 0, .2, .22, .2)); k.put(k.geo.ball, dark, '#ffffff', k.mx(.6, -1.02, .5, .17, .17, .17)); k.put(k.geo.ball, redM, '#ffffff', k.mx(-.6, -.94, 0, .07, .07, .07)); k.put(k.geo.ball, redM, '#ffffff', k.mx(-7.2, 2.05, 0, .06, .06, .06)); k.finish(g, { name: 'Police helicopter' });
    // lettering on both sides
    const word = tex(cv(512, 96, c => { c.clearRect(0, 0, 512, 96); c.fillStyle = '#ffffff'; c.font = '800 74px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POLICE', 256, 50, 480); })), wm = std('#ffffff', .5, 0, { map: word, transparent: true, depthWrite: false }); for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(1.75, .33), wm); m.position.set(-.05, -.47, s * .845); m.rotation.y = s > 0 ? 0 : PI; m.rotateX(.2); g.add(m); }
    // the rotors, turning: blades and the blur they leave
    const blur = (r, x, y, z, rx, op) => { const m = new T.Mesh(new T.RingGeometry(r * .12, r, 56), K.mat.basic({ color: '#2a2e32', transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); }; blur(5.3, -.35, 2.2, 0, -PI / 2, .16); blur(.95, -7.3, .85, .2, 0, .25);
    const rk = kit(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = .5 + i * 2 * PI / 3 + j * .07, m = std('#23272a', .6, .2, { transparent: true, opacity: [.85, .35, .18][j], depthWrite: j === 0 }), o = new T.Mesh(once('ribGeo', () => K.shared(new T.BoxGeometry(1, 1, 1))), m); o.scale.set(5, .035, .26); o.position.set(-.35 + Math.cos(a) * 2.75, 2.17 + .05, -Math.sin(a) * 2.75); o.rotation.set(0, a, .03, 'YXZ'); o.castShadow = j === 0; g.add(o); }
    // the web he swung in on, cut loose and streaming from the tail
    const w = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(-7.0, .5, .1), V(-7.4, -1.2, .8), V(-7.1, -2.9, 2.0), V(-7.6, -4.2, 3.6), V(-7.3, -4.9, 5.2)]), 60, .022, 5), std('#f4f6f8', .5, 0, { emissive: C('#8d949c'), emissiveIntensity: .4 })); g.add(w);
    return g;
  }

  // ------------------------------------------------------------------ smoke and the core's light
  function air(S, G) {
    const lamp = (c, i, r, x, y, z) => { const l = K.lamp(c === '#a64dff' ? 'tech' : 'lamp', c, i, r, 1.8); l.position.set(x, y, z); G.add(l); }; lamp('#a64dff', 1.9, 6.5, .1, CAB + CH0 + .5, LZ); lamp('#ffe3bd', 1.1, 9, .6, FL + 3.1, 2.2); lamp('#dfe9ff', .8, 5, 0, CAB + 1.9, LZ);
    const R = rng(247), puff = (n, size, col, op, f, map = K.smokeTex) => { const p = []; for (let i = 0; i < n; i++) p.push(...f(i / n)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const m = new T.Points(g, K.fx.points('smoke', { map, color: col, size, transparent: true, opacity: op, depthWrite: false })); m.renderOrder = 5; G.add(m); return m; }, r = s => (R() - .5) * s;
    puff(16, 1.7, '#8f7aa6', .15, t => [.1 + r(.8 + t), CAB + CH0 + .3 + t * 3.4, LZ - .2 + r(.8 + t)]); puff(12, 1.5, '#5c5662', .16, t => [.7 + r(1.6), CAB + CH0 + .6 + t * 3.4, LZ - .5 + r(1)]);
    // out of the broken window, thin, taken by the wind
    puff(12, 2, '#b9b4ba', .13, t => [-1.35 + t * 5 + r(.5 + t), 153.8 + t * 1.6 + r(.4), 5 + t * 1.4 + r(.4)]);
    puff(70, .05, '#d59bff', .95, () => { const a = R() * 6.3, d = R() * 1.1; return [.1 + Math.cos(a) * d, CAB + CH0 + R() * 2.6, LZ + Math.sin(a) * d]; }, K.dotTex);
  }

  // ------------------------------------------------------------------ the ground, 150 m down: police, fire and ambulance crews, the crowd held back
  function below(S, W) {
    const f = CARS.of(S.scene), m = new T.Matrix4(), q = new T.Quaternion(), R = rng(911); const put = (kind, x, z, ry) => f.add(kind, { x, z, y: W.ground(x, z) + .02, ry, lit: 1 });
    for (const [t, x, z, r] of [['police', 14, 27, .4], ['police', 20, 22, 1.1], ['police', -6, 30, -.3], ['police', 27, 12, 1.9], ['fire', 29, -7, 2.9], ['ems', 24, 1, 2.2], ['ems', 5, 31, .1], ['police', -20, 23, -.9], ['police', 11, -29, 2.6]]) try { put(t, x, z, r); } catch (e) { console.warn('monument vehicle', t, e); }
    const L = []; for (let i = 0; i < 260 && L.length < 230; i++) { const a = -1 + R() * 3.4, d = 44 + Math.pow(R(), 1.6) * 26, x = Math.cos(a) * d, z = Math.sin(a) * d; if (W.kind(x, z) >= 0) L.push([x, z]); } for (let i = 0; i < 24; i++) { const a = R() * 6.3, d = 12 + R() * 16; L.push([Math.cos(a) * d, Math.sin(a) * d]); }
    const cols = ['#ac5237', '#c59949', '#58848b', '#43556f', '#927593', '#383b40', '#e4e0d8', '#8b2f2f'], crowd = { receive: () => false, each: o => { o.name = 'Crowd'; } }, body = K.kit(crowd), head = K.kit({ ...crowd, tint: false }), bg = new T.CapsuleGeometry(.2, 1.05, 2, 7), bm = std('#ffffff', .85), hg = new T.SphereGeometry(.12, 7, 5), hm = std('#b98563', .7);
    L.forEach(([x, z], i) => { const y = W.ground(x, z), s = .92 + R() * .14; body.part(bg, bm, new T.Color(i >= L.length - 24 ? '#1d2a44' : cols[R() * cols.length | 0]), m.compose(V(x, y + .74 * s, z), q.identity(), V(s, s, s * .8))); head.part(hg, hm, null, m.compose(V(x, y + 1.6 * s, z), q, V(s, s * 1.15, s))); }); for (const o of [body, head]) o.finish({ add: x => S.add(x) }, true);
  }

  D.rescue = async (W, S) => {
    const G = new T.Group(); G.name = 'Rescue'; G.position.y = W.ground(0, 0); S.add(G);
    marble(G); const { beam, door } = inner(G); await SC._h.pause();
    const cab = lift(G, beam); await SC._h.pause();
    const { all } = people(S, G, cab, door); await SC._h.pause();
    webs(S, G, cab, all.spidey, beam); const heli = helicopter(S, G, [23, 155.4, 8.4], 2.6, [.1, -.06]); air(S, G); below(S, W);
    S.labelObj('Spider-Man', all.spidey, 1.6); S.labelObj('Ned Leeds', all.ned, 1.9); S.labelObj('Liz', all.liz, 1.9); S.labelObj('Mr. Harrington', all.harrington, 1.3); S.labelObj('D.C. Metro Police', heli, 3);
    K.batch(S, G); return G;
  };
})();
