// 616 | The buildings of the Avengers Compound (districts/compound.js, read its head first: what is real, what is made up, where it is from).
//
//   hall     after the Sainsbury Centre: one long tube of white panels between steel portals, glass at both ends, skylights, the A twice
//   apron    after its curved wing: a deck level with the hall's floor, its outer rim a slope of glass with white ribs, the garage road going in under it
//   house    after the Porsche building in Atlanta: white bands folded round a court, whole storeys of glass between
//   store    the film's own concrete stores: bent pillars, an upper storey of louvres leaning outwards, roller doors, a cluttered flat roof
// Each is drawn into the place's shared pile, so more of them cost no more draws. Any of them can be put elsewhere: give x, z, ry.
// The finishes draw both sides of a face, so the order of a face's corners does not matter here.
(() => {
  'use strict';
  const T = THREE, C = window.COMPOUND, { lerp } = PILE, { PI, sin, cos, hypot, min, max, floor, abs, atan2 } = Math, TAU = PI * 2, RAD = PI / 180, { piece, hash } = C;

  // ---------------------------------------------------------------- the A in its ring, one unit in radius: drawn here, after the film's emblem
  const LEG = [[-.95, -.95], [.18, 1], [.58, 1], [.58, -.72], [.24, -.72], [.24, -.32], [-.165, -.32], [-.53, -.95]], EYE = [[.01, -.02], [.24, -.02], [.24, .378]], TIP = [[.58, .02], [.82, -.17], [.58, -.36]];
  // to(x, y, d): a place on the emblem, d metres out from the wall or roof it lies on
  function badge(P, m, to, r, deep = .12, tint = 1) {
    const face = (ring, holes = []) => {
      const v = [ring, ...holes].map(q => q.map(p => new T.Vector2(...p))), F = v.flat(); for (const t of T.ShapeUtils.triangulateShape(v[0], v.slice(1))) { const q = t.map(i => [F[i].x, F[i].y]); P.tri(m, q.map(p => to(p[0] * r, p[1] * r, deep)), q, tint); }
      for (const q of [ring, ...holes]) q.forEach((p, i) => { const e = q[(i + 1) % q.length]; P.quad(m, [to(p[0] * r, p[1] * r, 0), to(e[0] * r, e[1] * r, 0), to(e[0] * r, e[1] * r, deep), to(p[0] * r, p[1] * r, deep)], tint * .8); });
    };
    face(LEG, [EYE]); face(TIP);
    const arc = (a, b) => { const n = Math.ceil((b - a) / 6), o = [], q = []; for (let i = 0; i <= n; i++) { const t = lerp(a, b, i / n) * RAD; o.push([cos(t), sin(t)]); q.unshift([cos(t) * .83, sin(t) * .83]); } face([...o, ...q]); }; arc(6, 208); arc(238, 338);
  }
  // six faces from a base and a top of four corners each, both going round the same way
  const prism = (P, m, a, b, tint = 1) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; P.quad(m, [a[i], a[j], b[j], b[i]], tint); } P.quad(m, b, tint); P.quad(m, [...a].reverse(), tint * .8); };
  // a frame for both piles at once
  function place(k, { x, z, ry = 0, y = 0 }, f) { const was = k.near.M; k.near.M = was.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z)); k.pile.at(x, y, z, ry, f); k.near.M = was; }

  // ---------------------------------------------------------------- the hall
  function hall(k, o = {}) {
    const h = { ...k.P.hall, ...o }, { len, half, h: top } = h, P = k.pile, Q = k.near;
    piece(k, 'hall', o, () => place(k, h, () => {
      // the two long walls. Each stretch along it: from, to, and the heights that are glass
      const WALL = [[0, 17], [17, 26.6, [.25, 9.3]], [26.6, 73.4, [8, 9.3]], [73.4, 83, [.25, 9.3]], [83, 108.2, [8, 9.3]], [108.2, 117.8, [.25, 9.3]], [117.8, len]];
      for (const s of [-1, 1]) {
        const q = (m, a, b, y0, y1, d, t) => { const z = s * (half + d); P.quad(m, [[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], t); };
        for (const [a, b, g] of WALL) {
          if (!g) { q('skin', a, b, -.3, top, 0); continue; } q('skin', a, b, -.3, g[0], 0); q('skin', a, b, g[1], top, 0); q('glass', a, b, g[0], g[1], -.28, .8 + .2 * hash(a, s)); P.box('white', (a + b) / 2, g[0] - .04, s * (half - .14), b - a, .05, .3);
          const n = Math.round((b - a) / 1.8); for (let i = 0; i <= n; i++) P.box('white', lerp(a, b, i / n), g[0], s * (half - .16), .09, g[1] - g[0], .3); if (g[0] < 1) for (const y of [2.5, 4.9, 7.2]) P.box('white', (a + b) / 2, y, s * (half - .16), b - a, .08, .26);
        }
        // small windows set into the panels, on their grid
        for (let i = 0; i < 34; i++) { const u = 28.8 + 1.8 * floor(hash(i, s + 3) * 44), y = 1.2 + 1.2 * floor(hash(i, s + 8) * 5); if (u > 71 && u < 84 || u > 105) continue; const z = s * (half + .012); P.box('grey', u + .9, y + .06, z, 1.7, 1.08, .05, 1.1); P.box('glass', u + .9, y + .12, z, 1.58, .96, .1, .9); }
        // doors, a plinth, the edge of the roof, lamps under it
        for (const u of [21.8, 78.2, 113]) { P.box('metal', u, .1, s * (half - .1), 3.4, 2.5, .3); P.box('glass', u, .15, s * (half + .02), 3.1, 2.35, .1); P.box('white', u, 2.7, s * (half + .8), 4.6, .14, 1.8); } P.box('concrete', len / 2, -.5, s * half, len, .62, .5); P.box('white', len / 2, top - .06, s * half, len, .16, .34);
        for (let u = 8; u < len; u += 14.4) { Q.box('metal', u, 7.55, s * (half + .14), .5, .12, .28); Q.box('lamp', u, 7.5, s * (half + .16), .42, .05, .2); }
      }
      // the roof: panels, long skylights with bars across, the great A
      P.quad('skin', [[0, top, half], [len, top, half], [len, top, -half], [0, top, -half]], 1.02);
      for (const v of [-11.4, -4, 4, 11.4]) for (const [a, b] of [[38, 56], [61, 124]]) { P.box('white', (a + b) / 2, top, v, b - a + .5, .3, 3.1); P.box('sky', (a + b) / 2, top + .28, v, b - a, .06, 2.7, .9); const n = Math.round((b - a) / 1.8); for (let i = 1; i < n; i++) P.box('metal', lerp(a, b, i / n), top + .31, v, .1, .08, 2.7); }
      badge(P, 'grey', (x, y, d) => [19 + x, top + .02 + d, -y], 12.4, .07, .95);
      for (let i = 0; i < 15; i++) { const u = 34 + hash(i) * 94, v = (hash(i, 2) < .5 ? -1 : 1) * 7.7; P.box('metal', u, top, v, .7 + hash(i, 5), .5 + .5 * hash(i, 6), .7); } for (const v of [-half + .7, half - .7]) for (let u = 3; u < len; u += 6) Q.rod('metal', [u, top, v], [u, top + .5, v], .02, 1, 4);
      // on both long walls, near the west end, a smaller one. Seen from the north the hall's west end is on the right, so it is turned to read there
      for (const s of [-1, 1]) badge(P, 'grey', (x, y, d) => [8.6 + s * x, 5.6 + y, s * (half + d)], 2.6, .16);
      ends(P, h, 0, 1); ends(P, h, len, -1); inside(P, h);
    }));
  }
  // One end: two portals of white tube with their bracing, open to the weather, and the glass wall four metres in. d: the way into the hall
  function ends(P, h, u0, d) {
    const { half, h: top } = h, a = top - .25, b = top - 2.5, o = half - .25, n = half - 2.6, at = i => u0 + d * (.25 + i * 1.9), R = (p, q, t = .11) => P.rod('white', p, q, t, 1, 7);
    for (const i of [0, 1]) {
      const u = at(i); R([u, a, -o], [u, a, o], .15); R([u, b, -n], [u, b, n], .13);
      for (const s of [-1, 1]) { R([u, 0, s * o], [u, a, s * o], .15); R([u, 0, s * n], [u, b, s * n], .13); for (let j = 0; j < 4; j++) { const y = j * b / 4, z = (j + 1) * b / 4; R([u, y, s * (j % 2 ? n : o)], [u, z, s * (j % 2 ? o : n)], .07); R([u, z, s * o], [u, z, s * n], .06); } R([u, b, s * n], [u, a, s * o], .08); }
      for (let j = 0; j < 14; j++) { const v = lerp(-n, n, j / 14), w = lerp(-n, n, (j + 1) / 14); R([u, j % 2 ? b : a, v], [u, j % 2 ? a : b, w], .07); R([u, a, w], [u, b, w], .045); }
    }
    for (let j = 0; j <= 14; j++) { const v = lerp(-n, n, j / 14); R([at(0), a, v], [at(1), a, v], .06); R([at(0), b, v], [at(1), b, v], .06); if (j < 14) R([at(0), b, v], [at(1), b, lerp(-n, n, (j + 1) / 14)], .045); }
    for (const s of [-1, 1]) for (let j = 0; j <= 4; j++) { R([at(0), j * b / 4, s * n], [at(1), j * b / 4, s * n], .06); if (j < 4) R([at(j % 2), j * b / 4, s * n], [at(1 - j % 2), (j + 1) * b / 4, s * n], .045); }
    const m = u0 + d * 2, g = u0 + d * 4.2, W = 2 * n; for (const s of [-1, 1]) P.box('white', m, 0, s * (half - .14), 4, top - .1, .1, .9); P.box('white', m, top - .12, 0, 4, .08, 2 * half - .3, .85);
    P.box('concrete', u0 + d * 2.2, -.3, 0, 4.4, .36, 2 * half, .95); P.box('pane', g, .1, 0, .05, b - .1, W); for (let j = 0; j <= 12; j++) P.box('white', g + d * .2, .05, lerp(-n, n, j / 12), .42, b, .07); P.box('white', g, b, 0, .4, a - b, W); for (const s of [-1, 1]) P.box('white', g, 0, s * (n + 1.2), .3, a, 2.4, .96);
    P.box('metal', g - d * .06, .06, 0, .16, 2.7, 5.4); P.box('glass', g - d * .1, .1, 0, .16, 2.5, 5);
  }
  // what shows through the end glass: floor, lit ceiling, a gallery, workbenches; judged
  function inside(P, h) {
    const n = h.half - 2.5, y1 = h.h - 2.4;
    for (const [a, b] of [[4.3, 34], [h.len - 30, h.len - 4.3]]) {
      const m = (a + b) / 2, w = b - a, far = a < 40 ? b : a, d = a < 40 ? -1 : 1; P.box('walk', m, -.1, 0, w, .16, 2 * n, .8); P.box('dark', m, y1, 0, w, .1, 2 * n, 1.6); P.box('pale', far, 0, 0, .3, y1, 2 * n, .75); for (const s of [-1, 1]) P.box('pale', m, 0, s * n, w, y1, .2, .7); for (let i = 0; i < 6; i++) P.box('lamp', m, y1 - .12, lerp(-n + 3, n - 3, i / 5), w - 3, .08, .3);
      P.box('pale', far + d * 3, 3.4, 0, 6, .3, 2 * n, .8); P.box('pane', far + d * 6, 3.7, 0, .05, 1, 2 * n); for (let i = 0; i < 5; i++) P.box('white', far + d * 5.6, 0, lerp(-n + 2, n - 2, i / 4), .4, 3.4, .4);
      for (let i = 0; i < 14; i++) P.box(i % 3 ? 'metal' : 'grey', lerp(a + 3, b - 9, hash(i, a)), .06, lerp(-n + 2, n - 2, hash(i, a + 3)), 1.4 + hash(i) * 2, .8 + .8 * hash(i, 4), 1 + hash(i, 5));
    }
  }

  // ---------------------------------------------------------------- the jet deck
  const JETS = [[-31, -13], [-27, 14]];                    // where the two jets stand, in the hall's own metres (u, v)
  function apron(k, o = {}) {
    const h = k.P.hall, A = { ...k.P.apron, ...o }, P = k.pile, Q = k.near, { at, r, a0, a1, deep } = A, pt = (q, a, y) => [at - cos(a) * q, y, sin(a) * q], N = 46, out = 4.6, foot = -deep + .1;
    piece(k, 'apron', o, () => place(k, h, () => {
      const rim = Array.from({ length: N + 1 }, (_, i) => lerp(a0, a1, i / N)), i0 = floor((36 * RAD - a0) / (a1 - a0) * N), i1 = i0 + 4, open = i => i >= i0 && i < i1, side = [rim[i0], rim[i1]], ring = [[0, -h.half], ...rim.map(a => { const q = pt(r, a, 0); return [q[0], q[2]]; }), [0, h.half]];
      // the deck: from the hall's end out to the rim, with the joints of its slabs and the painted places for two jets
      P.slab('deck', ring, -.55, .1); for (let i = 1; i < 9; i++) { const a = lerp(a0, a1, i / 9); P.quad('grey', [pt(8, a - .004, .112), pt(8, a + .004, .112), pt(r - 1, a + .0008, .112), pt(r - 1, a - .0008, .112)], .7); }
      for (const q of [20, 34, 47]) for (let i = 0; i < N; i++) P.quad('grey', [pt(q, rim[i], .112), pt(q, rim[i + 1], .112), pt(q + .08, rim[i + 1], .112), pt(q + .08, rim[i], .112)], .7);
      for (const j of JETS) { const n = 40, c = (q, t) => [j[0] + cos(t) * q, .118, j[1] + sin(t) * q]; for (let i = 0; i < n; i++) if (i % 5) P.quad('yellow', [c(11.4, i / n * TAU), c(11.62, i / n * TAU), c(11.62, (i + 1) / n * TAU), c(11.4, (i + 1) / n * TAU)]); P.box('yellow', j[0] - 2, .1, j[1], 17, .016, .22); }
      // the rim: a kerb, a rail, and below it the slope of glass between white ribs
      for (let i = 0; i < N; i++) {
        const a = rim[i], b = rim[i + 1], band = (m, q0, y0, q1, y1, t) => P.quad(m, [pt(q0, a, y0), pt(q0, b, y0), pt(q1, b, y1), pt(q1, a, y1)], t); band('white', r, -.1, r, .34); band('white', r, .34, r - .35, .34); band('white', r - .35, .1, r - .35, .34, .9);
        if (!open(i)) {
          band('glass', r + .05, -.08, r + out, foot, .85 + .3 * hash(i)); band('concrete', r + out - .1, foot - .6, r + out - .1, foot + .28); band('concrete', r + out - .1, foot + .28, r + out - .6, foot + .28); band('dark', r - 6, foot, r - 6, -.4, 1.4);
          for (const t of [0, .5]) { const c = lerp(a, b, t); P.rod('white', pt(r, c, .12), pt(r + out, c, foot + .1), .07, 1, 5); } for (const y of [-1.4, -2.9]) { const q = r + .05 + out * (-.08 - y) / (deep - .18); P.rod('white', pt(q, a, y + .03), pt(q, b, y + .03), .04, 1, 4); }
        }
        Q.rod('metal', pt(r - .18, a, .3), pt(r - .18, a, 1.35), .028, 1, 5); for (const y of [.75, 1.05, 1.35]) Q.rod('metal', pt(r - .18, a, y), pt(r - .18, b, y), .018, 1, 4);
      }
      // the garage mouth: side walls through the slope, a lintel, a dark room with a few lights, and the floor out to the road
      for (const a of side) { const q = [pt(r - 14, a, foot - .4), pt(r + out + .4, a, foot - .4), pt(r + out + .4, a, foot + .6), pt(r, a, .3), pt(r - 14, a, 0)]; P.quad('concrete', q.slice(0, 4), .9); P.tri('concrete', [q[0], q[3], q[4]], [[0, 0], [4, 4], [0, 4]], .9); }
      P.quad('concrete', [pt(r + .1, side[0], -.75), pt(r + .1, side[1], -.75), pt(r + .1, side[1], .1), pt(r + .1, side[0], .1)]); P.quad('deck', [pt(r - 15, side[0], foot + .02), pt(r + out + 3, side[0], foot + .02), pt(r + out + 3, side[1], foot + .02), pt(r - 15, side[1], foot + .02)], .6); P.quad('black', [pt(r - 14, side[0], foot), pt(r - 14, side[1], foot), pt(r - 14, side[1], 0), pt(r - 14, side[0], 0)]);
      for (let i = 0; i < 4; i++) { const c = pt(r - 2 - i * 3.4, (side[0] + side[1]) / 2, -.72); P.box('lamp', c[0], c[1], c[2], .3, .06, 2.4); }
      // the two straight sides: a rail of white lattice with lamps, boxes of switchgear behind it, as in the film's aerial view
      for (const [a, sd] of [[a0, -1], [a1, 1]]) { const p = [-3, .1, sd * h.half], q = pt(r - 2, a, .1), n = 22, on = (t, y) => [lerp(p[0], q[0], t), y, lerp(p[2], q[2], t)]; for (let i = 0; i <= n; i++) { P.rod('white', on(i / n, .1), on(i / n, 1.25), .035, 1, 5); if (i < n) P.rod('white', on(i / n, i % 2 ? .3 : 1.2), on((i + 1) / n, i % 2 ? 1.2 : .3), .025, 1, 4); if (i % 5 === 2) { Q.box('lamp', on(i / n, 0)[0], 1.27, on(i / n, 0)[2], .3, .14, .3); const c = on(i / n, 0); P.box(i % 2 ? 'grey' : 'metal', c[0], .1, c[2] - sd * 1.3, 1.6, 1 + hash(i, sd) * .6, .9); } } for (const y of [.3, 1.25]) P.rod('white', on(0, y), on(1, y), .035, 1, 5); }
      // ground equipment: two tow tractors, a power unit on wheels, steps, crates on pallets, extinguishers
      const wheel = (x, z, R = .36) => P.rod('black', [x - .14, .1 + R, z], [x + .14, .1 + R, z], R, 1.7, 12);
      for (const [u, v, t] of [[-9, -24, 1.2], [-12, 1.5, -1.5]]) P.at(u, 0, v, t, () => { P.box('yellow', 0, .4, 0, 1.6, .62, 3); P.box('yellow', 0, 1.02, -1, 1.5, .25, .9); P.box('dark', 0, 1.02, -.15, 1.2, .45, .5); for (const e of [-.66, .66]) for (const g of [-.3, -1.35]) P.rod('metal', [e, 1.2, g], [e, 2.1, g], .035, 1, 5); P.box('yellow', 0, 2.1, -.82, 1.5, .07, 1.3); for (const e of [-.78, .78]) for (const g of [-.95, .95]) wheel(e, g); P.box('beacon', 0, 2.17, -.8, .14, .12, .14); });
      for (const [u, v, t] of [[-14, -4.5, .4], [-13, 24, 1.1]]) P.at(u, 0, v, t, () => { P.box('pale', 0, .5, 0, 1.5, 1.1, 2.6, 1.1); P.box('dark', .76, .7, .3, .04, .6, 1.2); P.box('grey', 0, 1.6, .5, .9, .2, .9); for (const e of [-.7, .7]) for (const g of [-.8, .8]) wheel(e, g, .26); P.rod('metal', [0, .5, 1.3], [0, .3, 2.4], .04); });
      P.at(-18, 0, -26, .5, () => { for (let i = 0; i < 7; i++) P.box('metal', 0, .1 + i * .28, -i * .3, 1.1, .06, .3); for (const e of [-.55, .55]) { P.rod('metal', [e, .1, .2], [e, 2, -2], .03); P.rod('metal', [e, 1.1, .2], [e, 3, -2], .025); P.rod('metal', [e, .1, -2.1], [e, 3, -2.1], .03); } });
      for (const [u, v, t, n] of [[-5.5, -12, .1, 3], [-6, -9.4, .3, 2], [-6, 12, -.2, 3]]) P.at(u, .1, v, t, () => { P.box('wood', 0, 0, 0, 1.3, .14, 1.3, 1.1); for (let i = 0; i < n; i++) P.box(i % 2 ? 'grey' : 'box', (hash(i, u) - .5) * .1, .14 + i * .5, 0, 1.15, .5, 1.1, .8 + .2 * hash(u, i)); });
      for (const [u, v] of [[-46, 4], [-40, -28], [-30, 33]]) { P.rod('red', [u, .25, v], [u, 1.1, v], .2, 1, 10); P.rod('metal', [u, 1.1, v], [u, 1.3, v], .06); wheel(u, v + .22, .16); }
      for (const a of [-44, -18, 8, 30, 50]) { const c = pt(r - 1.4, a * RAD, .1); Q.rod('metal', c, [c[0], 7.2, c[2]], .07, 1, 6); Q.box('grey', c[0], 7.1, c[2], .8, .22, .8); Q.box('lamp', c[0], 7.04, c[2], .66, .06, .66); }
    }));
  }
  const jets = k => { if (C.jet) JETS.forEach(([u, v], i) => { const [x, z] = k.xz(u, v); C.jet(k, { x, z, y: .1, ry: k.P.hall.ry + PI / 2 + [.1, -.14][i], seed: i }); }); };

  // ---------------------------------------------------------------- the house round a court
  // outline and court in its own metres (x east, z south before turning); each side of the outline is glass or white panels
  const OUT = [[-41, -34], [2, -41], [37, -27], [45, 6], [31, 34], [-4, 42], [-39, 22]], COURT = [[-15, -13], [4, -17], [18, -7], [20, 9], [6, 19], [-13, 9]], SIDE = ['glass', 'glass', 'panel', 'glass', 'glass', 'glass', 'panel'];
  function house(k, o = {}) {
    const h = { ...k.P.house, ...o }, P = k.pile, top = h.h, fl = [0, 4.5, 8.7, 12.9], roof = 17.4, scale = (R, f) => R.map(p => [2 + (p[0] - 2) * f, 1 + (p[1] - 1) * f]);
    piece(k, 'house', o, () => place(k, h, () => {
      P.slab('concrete', scale(OUT, 1.05), -1.2, .12, { under: false, tint: .95 }); for (const y of fl.slice(1)) P.slab('white', scale(OUT, .985), y - .55, y, { holes: [COURT], top: 'walk', tint: .92 }); P.slab('walk', scale(OUT, .98), .1, .14, { holes: [COURT], under: false, tint: .8 });
      // the roof: a thick white band, plant and skylights behind a low wall
      P.slab('skin', OUT, roof, top, { holes: [COURT], top: 'roof' }); P.slab('white', scale(OUT, 1.004), top - .02, top + .5, { holes: [scale(OUT, .984)], under: false }); P.slab('white', scale(COURT, 1.06), top - .02, top + .5, { holes: [COURT], under: false });
      OUT.forEach((a, i) => {
        const b = OUT[(i + 1) % OUT.length], dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz), t = [dx / L, dz / L], n = [t[1], -t[0]], on = (s, y, d = 0) => [a[0] + t[0] * s + n[0] * d, y, a[1] + t[1] * s + n[1] * d], face = (m, s0, s1, y0, y1, d, q = 1) => P.quad(m, [on(s1, y0, d), on(s0, y0, d), on(s0, y1, d), on(s1, y1, d)], q, [[s1, y0], [s0, y0], [s0, y1], [s1, y1]]);
        const bar = (m, s, w, y0, y1, d0, d1, q) => { const c = y => [on(s - w / 2, y, d1), on(s - w / 2, y, d0), on(s + w / 2, y, d0), on(s + w / 2, y, d1)]; prism(P, m, c(y0), c(y1), q); };
        if (SIDE[i] === 'panel') {
          // white wall from the ground, strips of window, one raked cut of glass across it
          face('skin', 0, L, -.4, roof + .1, 0); for (const y of fl) for (let s = 3.6; s < L - 10; s += 7.2) if (hash(s + i, y) < .72) { face('glass', s, s + 5.4, y + 1.4, y + 2.9, .03, .9); for (let j = 0; j <= 3; j++) bar('metal', s + j * 1.8, .07, y + 1.4, y + 2.9, 0, .09); }
          P.quad('glass', [on(L - 6.5, 1, .04), on(L - 9.5, 1, .04), on(L - 4.6, roof - 1.5, .04), on(L - 1.6, roof - 1.5, .04)], .95); badge(P, 'grey', (x, y, d) => on(L * .3 - x, roof - 1.6 + y, d + .02), 2.7, .16);
        } else {
          face('pane', .4, L - .4, .15, roof, -.9); const m = Math.round(L / 1.7); for (let j = 0; j <= m; j++) bar('white', lerp(.4, L - .4, j / m), .07, .15, roof, -.95, -.72, .95); for (const y of [2.9, 7.3, 11.5, 15.7]) bar('white', L / 2, L - 1, y, y + .07, -.95, -.78); for (let s = 5; s < L; s += 8.6) bar('white', s, .5, 0, roof, -3.6, -3.1);
          // rooms behind: a wall to the core, ceilings with lines of light, desks, a few blinds
          fl.forEach((y, f) => { const y1 = (fl[f + 1] || roof) - .56; face('pale', 1, L - 1, y, y1, -9, .62 + .2 * hash(f, i)); for (let s = 3; s < L - 3; s += 4.3) { if (hash(s, y + i) < .75) bar('lamp', s, .16, y1 - .1, y1 - .04, -7.4, -2.2); if (hash(s, y) < .5) bar(hash(s, 3) < .5 ? 'wood' : 'white', s + 1, 1.8, y, y + .75, -5, -4.1); if (hash(s + 1, y) < .2) face('white', s, s + 1.7, y + 1.6, y1, -1.05, .8); } });
          if (i === 5) { bar('white', L / 2, 9, 3.4, 3.8, -1, 4.2); for (const s of [-3.8, 3.8]) bar('white', L / 2 + s, .3, 0, 3.4, 3.4, 3.7); bar('glass', L / 2, 5, .15, 3, -1, -.6); }      // the way in, on the side of the drive
        }
      });
      // the court: glass on all storeys, planting beds and benches below
      COURT.forEach((a, i) => { const b = COURT[(i + 1) % COURT.length], L = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (const [y0, y1] of [[.14, 3.9], [4.5, 8.1], [8.7, 12.3], [12.9, 17.4]]) P.quad('glass', [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], .8 + .25 * hash(i, y0)); const m = Math.round(L / 2); for (let j = 0; j <= m; j++) P.box('white', a[0] + t[0] * L * j / m, .1, a[1] + t[1] * L * j / m, .09, roof, .09); });
      P.slab('walk', scale(COURT, .995), .02, .16, { under: false }); for (const [x, z, w, d] of [[-5, -5, 9, 5], [8, 4, 6, 7], [-3, 6, 8, 3]]) { P.box('concrete', x, .1, z, w, .6, d); P.box('wood', x, .7, z + d / 2 - .3, w, .06, .5); }
      // roof plant, masts, and the radar ball seen in the later films
      for (const [x, z, w, hh, d, m] of [[-27, -20, 9, 2.6, 6, 'metal'], [-14, -25, 5, 1.8, 4, 'pale'], [12, -29, 10, 2.2, 5, 'metal'], [29, -10, 5, 3, 8, 'pale'], [33, 8, 4, 1.6, 5, 'metal'], [20, 25, 8, 2.4, 5, 'pale'], [-6, 31, 9, 1.8, 5, 'metal'], [-27, 13, 7, 2.6, 6, 'pale']]) { P.box(m, x, top, z, w, hh, d); for (let i = 0; i < 3; i++) P.box('dark', x + (i - 1) * w * .3, top + hh, z, w * .2, .12, d * .7); }
      for (const [x, z] of [[-33, 4], [26, 17], [4, -34]]) { P.rod('metal', [x, top, z], [x, top + 5, z], .07); P.rod('metal', [x - .9, top + 3.8, z], [x + .9, top + 3.8, z], .03); } P.ball('white', 33, top + 1.9, -3, 1.5, 1, 14); P.box('grey', 33, top, -3, 1.4, .8, 1.4); for (let i = 0; i < 6; i++) P.box('sky', -24 + i * 1.9, top, -3 + i * .3, 1.3, .3, 6, .9);
    }));
  }

  // the footbridge: hall to house, one storey up
  function bridge(k, o = {}) {
    const h = k.P.house; if (!h) return; const a = k.xz(97, k.P.hall.half), c = cos(h.ry), s = sin(h.ry), q = o.to || [h.x - 30 * c - 34 * s, h.z + 30 * s - 34 * c], L = hypot(q[0] - a[0], q[1] - a[1]), P = k.pile;
    piece(k, 'bridge', o, () => place(k, { x: a[0], z: a[1], ry: atan2(a[1] - q[1], q[0] - a[0]) }, () => {
      const w = 1.7, y = 4.5, t = 7.9; P.box('white', L / 2, y - .5, 0, L, .5, 2 * w + .4); P.box('white', L / 2, t, 0, L, .35, 2 * w + .5); P.box('roof', L / 2, t + .35, 0, L, .05, 2 * w); const n = Math.round(L / 3);
      for (const v of [-w, w]) { P.box('pane', L / 2, y, v, L, t - y, .05); for (let i = 0; i <= n; i++) { P.rod('white', [L * i / n, y, v], [L * i / n, t, v], .07, 1, 6); if (i < n) P.rod('white', [L * i / n, i % 2 ? t : y, v], [L * (i + 1) / n, i % 2 ? y : t, v], .06, 1, 6); } } for (const u of [L * .36, L * .7]) P.box('concrete', u, -1, 0, .7, y + .6, 1.6);
    }));
  }

  // ---------------------------------------------------------------- a concrete store
  // o: x, z, ry (its long front, +z, turned from south); open: which door (0 to 3 from its left) is up, with the racks behind it; near: full detail; name: painted on a door
  const Y0 = 6.7, Y1 = 11.3, lean = y => 2.9 * max(0, (y - 5.2) / (Y1 - 5.2));
  function store(k, o) {
    const P = k.pile, Q = k.near, X = 22.5, Z = 12, near = o.near ?? k.away(o.x, o.z) < 160, R = K.rng(100 + (o.seed || 0)), base = min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => k.H(o.x + i * 20, o.z + j * 20)));
    piece(k, 'store ' + (o.id || o.seed), o, () => place(k, { ...o, y: 0 }, () => {
      P.box('concrete', 0, base - .8, 0, 2 * X + 9, .95 - base, 2 * Z + 9, 1.05, 'walk');
      // ground floor, set back behind the pillars; the front in pieces between its doors
      const G = .15, wx = X - 2.6, wz = Z - 2.8, doors = [-13.5, -4.5, 4.5, 13.5], dw = 6.6, dh = 4.9;
      for (const s of [-1, 1]) {
        let a = -wx; const side = (u0, u1, y0, y1) => P.quad('concrete', [[u0, y0, s * wz], [u1, y0, s * wz], [u1, y1, s * wz], [u0, y1, s * wz]], .92);
        doors.forEach((x, i) => {
          side(a, x - dw / 2, G, 6); side(x - dw / 2, x + dw / 2, dh, 6); a = x + dw / 2; const up = s > 0 && o.open === i, z = s * (wz - .5);
          for (const e of [-1, 1]) P.box('metal', x + e * (dw / 2 - .1), G, s * (wz - .2), .2, dh - G, .5, .7); P.box('grey', x, dh - .25, s * (wz - .25), dw, .3, .6, .8); if (up) return;
          P.box('louvre', x, G, z, dw, dh - G, .12, .42 + .1 * R()); if (near) for (let y = G + .12; y < dh - .2; y += .24) P.box('louvre', x, y, z + s * .08, dw - .3, .13, .06, .5); else for (let y = G + .3; y < dh; y += .8) P.box('dark', x, y, z + s * .07, dw - .3, .1, .05);
        }); side(a, wx, G, 6);
        P.quad('concrete', [[s * wx, G, wz], [s * wx, G, -wz], [s * wx, 6, -wz], [s * wx, 6, wz]], .88); P.box('louvre', s * wx, 2.6, -3, .2, 2, 7, .5); P.box('grey', s * (wx + .02), G, 5, .16, 2.3, 1.1, .9);
      }
      if (o.open != null) racks(P, doors[o.open], wz, dw, dh, G);
      // the slab the upper floor stands on, then louvres leaning out all round, a dark wall behind them
      P.box('concrete', 0, 5.9, 0, 2 * X + .2, Y0 - 5.9, 2 * Z + .2); const cs = (f, y) => [[X + f, y, Z + f], [X + f, y, -Z - f], [-X - f, y, -Z - f], [-X - f, y, Z + f]], loop = (m, y0, f0, y1, f1, t) => { const A = cs(f0, y0), B = cs(f1, y1); for (let i = 0; i < 4; i++) P.quad(m, [A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]], t); };
      loop('black', Y0, lean(Y0) - .7, Y1, lean(Y1) - .7); const n = near ? 15 : 7, step = (Y1 - Y0) / n, th = near ? .15 : .3; for (let i = 0; i < n; i++) { const y = Y0 + (i + .4) * step, f = lean(y); loop('louvre', y, f, y + th, f + .04); loop('louvre', y + th, f + .04, y + th + .02, f - .5, .95); loop('louvre', y + .06, f - .5, y, f, .55); }
      // the roof's edge and its upstand, gravel, the raised middle
      const e = lean(Y1), RY = Y1 + .45, W = X + e - .15, D = Z + e - .15; loop('concrete', Y1, e - .8, Y1 + .02, e + .25, .8); loop('concrete', Y1, e + .25, Y1 + .85, e + .32, 1.08); loop('concrete', Y1 + .85, e + .32, Y1 + .86, e - .15, 1.1); loop('concrete', Y1 + .86, e - .15, RY - .02, e - .15, .9);
      P.quad('gravel', [[-W, RY, D], [W, RY, D], [W, RY, -D], [-W, RY, -D]]); P.box('concrete', 0, RY, 0, 31, 1.35, 11, 1.04, 'pale'); P.box('concrete', 0, RY + 1.35, 0, 31.6, .22, 11.6, 1.1, 'pale'); roofTop(P, Q, RY, near, R);
      // the pillars: upright to above a man's reach, then bent out along the louvres and past the roof's edge
      const posts = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) posts.push([-X + i * 9, s * Z, 0, s]); for (const s of [-1, 1]) posts.push([s * X, 0, s, 0], [s * X, -Z, s, 0], [s * X, Z, s, 0]);
      for (const [x, z, ox, oz] of posts) { const w = 1.25, d = 1.9, a = (y, f, g) => { const c = [x + ox * f, z + oz * f], hw = (oz ? w : d * g) / 2, hd = (oz ? d * g : w) / 2; return [[c[0] - hw, y, c[1] + hd], [c[0] + hw, y, c[1] + hd], [c[0] + hw, y, c[1] - hd], [c[0] - hw, y, c[1] - hd]]; }, y = Y1 + 1.35; prism(P, 'concrete', a(G - .1, .1, 1), a(5.2, .1, .92), 1.1); prism(P, 'concrete', a(5.2, .1, .92), a(y, lean(y) + .1, .62), 1.1); }
      if (near) fittings(k, P, Q, o, wz, G, X, Z);
    }));
  }
  // steel racks with crates, seen through a raised door
  function racks(P, x, wz, dw, dh, G) {
    const x0 = x - 9, x1 = x + 9, z0 = -wz + .6, z1 = wz - .3, m = (z0 + z1) / 2, l = z1 - z0; P.box('dark', x, G, z0, 18, 5.6, .1, .5); for (const u of [x0, x1]) P.box('dark', u, G, m, .1, 5.6, l, .5); P.box('black', x, 5.7, m, 18, .05, l); P.box('walk', x, G, m, 18, .03, l, .62);
    for (const s of [x - 2.6, x + 2.6, x - 6.4, x + 6.4]) for (let j = 0; j < 5; j++) { const z = z1 - 1.6 - j * 3.1; for (const e of [-.55, .55]) P.box('metal', s + e, G, z, .09, 5, .09, .7); for (let q = 0; q < 4; q++) { const y = G + .3 + q * 1.25; P.box('grey', s, y, z - 1.5, 1.2, .1, 3, .9); for (let c = 0; c < 3; c++) if (hash(s * 3 + j, q * 5 + c) < .8) P.box(hash(c + q, s + j) < .6 ? 'box' : 'louvre', s, y + .1, z - .6 - c * .95, 1, .4 + .6 * hash(j + c, q + s), .8, .5 + .4 * hash(c, j + q)); } }
    P.box('grey', x, dh - .3, wz - .35, dw, .5, .5, .8);
  }
  function roofTop(P, Q, y, near, R) {
    for (const [x, z, w, h, d, m] of [[-9, 0, 5, 1.5, 4, 'metal'], [-2, -1.5, 2.4, 1, 2.4, 'pale'], [4, 1, 6, 1.9, 4.4, 'metal'], [11, -1, 3, 1.2, 3.6, 'pale']]) { P.box(m, x, y + 1.57, z, w, h, d, .95); P.box('dark', x, y + 1.57 + h, z, w * .8, .1, d * .8); }
    for (const [x, z, w, h, d] of [[-20, 8, 2, .7, 1.6], [-19, -8, 1.4, 1.1, 1.4], [-6, 10, 3.6, .5, 1.6], [12, 10, 1.2, .9, 1.2], [19, 5, 2, 1.3, 2], [20, -9, 2.6, .6, 1.4], [3, -10, 4, .5, 1.5]]) P.box(R() < .5 ? 'metal' : 'pale', x, y, z, w, h, d, .9); if (!near) return;
    for (let i = 0; i < 7; i++) { const x = -21 + i * 7 + R() * 2, z = (i % 2 ? 1 : -1) * (8 + R() * 3); Q.rod('metal', [x, y, z], [x, y + 1, z], .09, 1, 8); Q.box('metal', x, y + 1.0, z, .34, .1, .34); }
    for (const z of [-7.2, 7.2]) { P.box('metal', -2, y + .18, z, 30, .3, .5, .85); for (let x = -16; x < 14; x += 3) P.box('grey', x, y, z, .1, .2, .7); } for (let i = 0; i < 16; i++) P.box('walk', -20 + i * 2.6, y + .02, 11.4, 1.2, .05, .8); P.rod('metal', [16, y + 1.5, 3], [16, y + 6, 3], .05); for (let i = 0; i < 4; i++) P.rod('metal', [15.4, y + 3 + i * .7, 3], [16.6, y + 3 + i * .7, 3], .02, 1, 4);
  }
  // Cameras, conduits, bulkhead lamps, bollards, a worn STARK on a door: as the still of the raised door shows them
  function fittings(k, P, Q, o, wz, G, X, Z) {
    for (let i = 0; i < 6; i++) { const x = -X + i * 9, z = Z + 1.05; if (i % 2) { Q.box('metal', x - .45, 3.4, z, .28, .4, .12); Q.rod('metal', [x - .45, G, z], [x - .45, 3.4, z], .022, 1, 5); Q.rod('metal', [x - .45, 3.8, z], [x - .45, 5.1, z], .022, 1, 5); Q.box('white', x + .5, 4.4, z + .18, .14, .14, .42); Q.box('dark', x + .5, 4.42, z + .4, .1, .1, .03); Q.rod('metal', [x + .5, 4.47, z - .1], [x + .5, 4.47, z + .1], .03, 1, 5); } else { Q.box('metal', x, 4.7, z + .06, .5, .26, .3); Q.box('lamp', x, 4.66, z + .08, .42, .06, .24); } }
    for (const x of [-9.4, 9.4, 0]) { Q.box('metal', x, 5.2, wz + .25, .9, .4, .5, 1.1); Q.box('lamp', x, 5.16, wz + .3, .8, .05, .4); } for (const x of [-18.6, 0, 18.4]) Q.box('red', x, 1.2, wz + .1, .22, .6, .18); for (const s of [-1, 1]) { Q.rod('metal', [s * (X - 2.2), G, wz + .12], [s * (X - 2.2), 5.9, wz + .12], .07, 1, 6); P.box('yellow', s * 17.3, G, wz + .9, .22, 1, .22); P.box('yellow', s * 9.7, G, wz + .9, .22, 1, .22); }
    if (!o.name) return;
    const c = K.cv(512, 128, g => { g.font = '900 italic 92px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c9c4b6'; g.fillText(o.name, 256, 68); g.globalCompositeOperation = 'destination-out'; const R = K.rng(4); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${R()})`; g.fillRect(R() * 512, R() * 128, 1 + R() * 9, 1 + R() * 3); } });
    const m = k.mats.name = K.mat({ map: K.tex(c), transparent: true, opacity: .5, depthWrite: false, roughness: .9 }); m.userData.light = true; P.quad('name', [[-7.2, 2.7, wz - .3], [-1.8, 2.7, wz - .3], [-1.8, 4, wz - .3], [-7.2, 4, wz - .3]], 1, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  const stores = k => { for (const s of k.P.stores) store(k, s); };

  // ---------------------------------------------------------------- the round pad
  function pad(k, o = {}) {
    const p = { ...k.P.pad, ...o }, P = k.pile, Q = k.near; piece(k, 'pad', o, () => place(k, { ...p, y: k.H(p.x, p.z) }, () => {
      P.arc('concrete', p.r, p.r + .7, 0, TAU, -1, 1.1, { ends: false, step: 6 * RAD }); P.arc('deck', 0, p.r, 0, TAU, -.4, .16, { ends: false, inner: false, step: 6 * RAD, tint: .7 }); P.arc('line', p.r - 1.5, p.r - 1.1, 0, TAU, .1, .175, { ends: false, step: 6 * RAD }); for (const s of [-1, 1]) P.box('line', s * 2.1, .1, 0, .8, .08, 6.4); P.box('line', 0, .1, 0, 3.6, .08, .8);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; Q.box('lamp', sin(a) * (p.r + .35), 1.1, cos(a) * (p.r + .35), .22, .16, .22); } for (const a of [.3, 3.4]) P.at(sin(a) * p.r, .1, cos(a) * p.r, a, () => { for (let j = 0; j < 5; j++) P.box('concrete', 0, 0, 1.2 + j * .3, 2.6, 1 - j * .2, .32); });
    }));
  }
  Object.assign(C, { place, hall, apron, house, bridge, store, stores, pad, jets, badge, JETS });
})();
