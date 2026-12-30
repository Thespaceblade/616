// 616 | racers: an open-wheel Grand Prix car of the middle seventies, and what is left of one. Any scene can call this file; it needs only
// core/lib.js. Not as in the film: no car copies one chassis (the film built its cars from moulds of a 1970s Wolf), and there are no
// sponsors, mirrors or cockpit dials. The shape is a general one of the period (a riveted aluminium tub, side radiators, a V8 with its pipes in the open, wide
// slicks, a full-width nose wing and a rear wing on a pillar), measured in metres, with no maker's or sponsor's mark. The number is an option.
//
//   RACERS.car(S, { x, y, z, ry, rx, rz, col, col2, trim, number, driver, off, damage, hit, cut, side, heat, seed })  -> a Group, forward +z
//     col, col2, trim   the body, the broad stripe down its middle, the thin lines and the wings' end plates
//     driver            a helmet's colour: somebody is at the wheel         off     parts missing: 'fl' 'fr' 'rl' 'rr' (wheels), 'nose', 'wing'
//     damage 0..1       crumples the bodywork, most of all round `hit` [x, y, z] in the car's own frame; scorches it
//     cut, side         the car cut by a plane { n: [x, y, z], d } (points with n.p = d): side 1 keeps n.p < d, -1 the other half. The parts
//                       it goes through are closed, and `heat` 0..1 leaves the edge molten (1 white-hot, 0 cold steel)
//   RACERS.wheel(S, { x, y, z, ry, rx, rz, rear, damage })                one wheel by itself
//   RACERS.crash(S, { x, y, z, ry, speed, cut, gap, hop, turn, seed, ...car })  -> { halves, set(t) }
//     A car cut in two at speed. set(t) puts both halves where they are t seconds later: they part, tumble, land, slide and come to rest.
//     The same t and seed always give the same picture, so a still, a loop and a slider agree; any t past `rest` is the wreck.
//   RACERS.debris(S, { x, y, z, n, r, dir, spread, seed, col, t })        torn plate, bolts, pipes and glass on the ground (or, with t, on their way)
//   RACERS.skid(S, points, { w, two, a })      tyre marks along points [[x, z], ...] at height y          RACERS.scorch(S, { x, y, z, r, seed, a })
//   RACERS.smoke(S, { x, y, z, h, r, n, a, col, drift, rate, seed })      smoke off a wreck, h metres high from a source r across; runs by itself
//   RACERS.join(S, [G, ...])     wrecks and pieces that lie together and will not move again: one mesh for each surface. The groups stay where they were
//   RACERS.kit { Soup, slice, crumple, finish, place }     the tools the cars are made and cut with, for another body (core/limousine.js)
// Marks lie `y` above nothing: give the height of the road. Nothing else here moves unless the scene calls set(t).
window.RACERS = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, floor, exp } = Math, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v)), SIDES = [-1, 1];
  const lite = () => !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full');
  const SURF = ['paint', 'metal', 'rubber', 'dark', 'decal', 'glass'];

  // ---------------------------------------------------------------- loose triangles that know their surface and their part
  class Soup {
    constructor() { this.t = []; this.part = 0; this.s = 'paint'; this.c = [1, 1, 1]; this.f = null; this.stack = []; this.m = null; }
    on(s, c, v = 1) { this.s = s; const q = new T.Color(c); this.c = [q.r * v, q.g * v, q.b * v]; this.part++; return this; }
    tri(a, b, c, uv) { if (this.m) [a, b, c] = [a, b, c].map(p => { const v = new T.Vector3(...p).applyMatrix4(this.m); return [v.x, v.y, v.z]; }); this.t.push({ p: [a, b, c], s: this.s, c: this.c, k: this.part, uv }); }
    quad(a, b, c, d, uv) { this.tri(a, b, c, uv && [uv[0], uv[1], uv[2]]); this.tri(a, c, d, uv && [uv[0], uv[2], uv[3]]); }
    box(x, y, z, w, h, d, o = {}) { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(1, 1, 1)), P = (i, j, k) => { const v = new T.Vector3(i * w / 2, j * h / 2, k * d / 2).applyMatrix4(m); return [v.x, v.y, v.z]; };
      for (const [a, b, c, e] of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]) this.quad(P(...a), P(...b), P(...c), P(...e)); }
    // sections: rings of the same count from front to back, counter-clockwise seen from the front
    loft(S, caps = true) { const n = S[0].length; for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; this.quad(S[i][j], S[i + 1][j], S[i + 1][k], S[i][k]); } if (caps) for (const [r, f] of [[S[0], 0], [S[S.length - 1], 1]]) { const c = [0, 1, 2].map(a => r.reduce((s, p) => s + p[a], 0) / n); for (let j = 0; j < n; j++) { const k = (j + 1) % n; f ? this.tri(c, r[k], r[j]) : this.tri(c, r[j], r[k]); } } }
    bar(a, b, r, n = 6) { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), l = d.length(); if (l < 1e-4) return; d.normalize(); const u = (abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).cross(d).normalize(), v = d.clone().cross(u), P = (k, i) => { const t = i / n * 2 * PI, q = A.clone().addScaledVector(d, k * l).addScaledVector(u, cos(t) * r).addScaledVector(v, sin(t) * r); return [q.x, q.y, q.z]; }; for (let i = 0; i < n; i++) this.quad(P(0, i), P(0, i + 1), P(1, i + 1), P(1, i)); }
    pipe(P, r, n = 6) { const c = new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), m = P.length * 4, q = i => c.getPoint(i / m).toArray(); for (let i = 0; i < m; i++) this.bar(q(i), q(i + 1), r, n); }
    // turned about the x axis through (y, z): profile [x, radius]
    spin(y, z, prof, n = 24) { for (let i = 0; i + 1 < prof.length; i++) { const [x0, r0] = prof[i], [x1, r1] = prof[i + 1], P = (x, r, j) => { const t = j / n * 2 * PI; return [x, y + cos(t) * r, z + sin(t) * r]; }; for (let j = 0; j < n; j++) { if (r0 > 1e-4) this.tri(P(x0, r0, j), P(x0, r0, j + 1), P(x1, r1, j + 1)); if (r1 > 1e-4) this.tri(P(x0, r0, j), P(x1, r1, j + 1), P(x1, r1, j)); } } }
  }
  const ring = (z, w, y0, y1, c = .3, lean = .82) => { const h = y1 - y0, k = min(c * h, w * .6); return [[w * lean, y0, z], [w, y0 + h * .28, z], [w * .98, y1 - k, z], [w * .72, y1 - k * .28, z], [w * .3, y1, z], [-w * .3, y1, z], [-w * .72, y1 - k * .28, z], [-w * .98, y1 - k, z], [-w, y0 + h * .28, z], [-w * lean, y0, z]]; };

  // ---------------------------------------------------------------- the car
  const FRONT = { x: .77, z: 1.32, r: .265, w: .27 }, REAR = { x: .74, z: -1.2, r: .335, w: .46 };
  function wheelInto(q, x, y, z, rear, out) {                                        // out: which way its face looks
    const { r, w } = rear ? REAR : FRONT, h = w / 2, n = lite() ? 18 : 32, s = out, X = v => x + v * s, rim = r * .56; const flip = P => s > 0 ? P : P.slice().reverse();
    q.on('rubber', '#1b1b1c'); q.spin(y, z, flip([[X(-h * .82), rim], [X(-h * .97), r * .8], [X(-h * .86), r * .96], [X(-h * .7), r], [X(h * .7), r], [X(h * .86), r * .96], [X(h * .97), r * .8], [X(h * .82), rim]]), n);
    q.on('metal', '#c9a24c'); q.spin(y, z, flip([[X(h * .82), rim * 1.01], [X(h * .74), rim * .93], [X(h * .1), rim * .82], [X(h * .02), rim * .3], [X(h * .28), rim * .2], [X(h * .3), 0]]), n); q.spin(y, z, flip([[X(-h * .4), 0], [X(-h * .4), rim * .9], [X(-h * .82), rim * 1.01]]), n);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; q.on('metal', '#a9842f'); q.bar([X(h * .16), y + cos(a) * rim * .26, z + sin(a) * rim * .26], [X(h * .2), y + cos(a) * rim * .84, z + sin(a) * rim * .84], rim * .1, 5); } q.on('metal', '#b8bcc0'); q.bar([X(h * .2), y, z], [X(h * .52), y, z], .035, 6);
  }
  function body(o) {
    const q = new Soup(), col = o.col || '#1f3f86', c2 = o.col2 || '#eceae4', tr = o.trim || '#b3202a', off = o.off || [], alu = '#c3c7ca';
    // the tub: nose, scuttle, the cockpit's open trough, the bulkhead behind the driver
    if (!off.includes('nose')) { q.on('paint', col); q.loft([ring(2.2, .1, .2, .27), ring(2.05, .2, .15, .33), ring(1.7, .25, .12, .42), ring(1.3, .29, .1, .5), ring(1.02, .32, .09, .56)]); }
    q.on('paint', col); q.loft([ring(1.02, .32, .09, .56), ring(.75, .36, .08, .62), ring(.52, .39, .08, .66)]);
    const U = (z, w, t) => [[w * .86, .08, z], [w, .24, z], [w, t - .06, z], [w - .04, t, z], [w - .09, t - .03, z], [w - .11, .2, z], [-w + .11, .2, z], [-w + .09, t - .03, z], [-w + .04, t, z], [-w, t - .06, z], [-w, .24, z], [-w * .86, .08, z]];
    q.on('paint', col); q.loft([U(.52, .39, .66), U(.2, .405, .66), U(-.12, .405, .68), U(-.34, .4, .72)]); q.on('dark', '#141416'); q.box(0, .25, .1, .56, .1, .9); q.box(0, .5, -.3, .56, .5, .06, { rx: .35 }); q.box(0, .5, .5, .58, .3, .03);
    q.on('dark', '#20262b'); q.quad([.3, .655, .52], [.24, .8, .36], [-.24, .8, .36], [-.3, .655, .52]); q.quad([-.3, .655, .52], [-.24, .8, .36], [.24, .8, .36], [.3, .655, .52]); for (const s of SIDES) { q.quad([s * .3, .655, .52], [s * .37, .665, .26], [s * .24, .8, .36], [s * .24, .8, .36]); q.quad([s * .24, .8, .36], [s * .37, .665, .26], [s * .3, .655, .52], [s * .3, .655, .52]); }
    q.on('paint', c2); q.quad([-.13, .665, .54], [.13, .665, .54], [.11, .567, 1.03], [-.11, .567, 1.03]); if (!off.includes('nose')) { q.quad([-.11, .566, 1.02], [.11, .566, 1.02], [.095, .428, 1.71], [-.095, .428, 1.71]); q.quad([-.095, .428, 1.7], [.095, .428, 1.7], [.07, .337, 2.06], [-.07, .337, 2.06]); }
    // rivets and the bare aluminium of the tub below the paint
    q.on('metal', alu); for (const s of SIDES) { q.box(s * .395, .15, .15, .02, .13, 1.0); for (let i = 0; i < 12; i++) q.box(s * .408, .19, .6 - i * .08, .008, .012, .012); }
    q.on('paint', col); q.loft([ring(-.34, .4, .08, .72), ring(-.42, .36, .1, .84), ring(-.62, .24, .3, .82), ring(-.95, .15, .45, .72)]); q.on('metal', '#c9ccd0'); q.pipe([[-.24, .5, -.42], [-.21, .9, -.44], [0, 1.02, -.45], [.21, .9, -.44], [.24, .5, -.42]], .022, 7); for (const s of SIDES) q.bar([s * .12, .97, -.45], [s * .16, .5, -1], .015);
    // side radiators under their covers
    for (const s of SIDES) { const P = (z, x0, x1, y0, y1) => { const r = [[x1, y0, z], [x1, y1 - .06, z], [x1 - .06, y1, z], [x0, y1, z], [x0, y0, z]]; return s > 0 ? r : r.map(([x, y, w]) => [-x, y, w]).reverse(); }; q.on('paint', col); q.loft([P(.42, .36, .84, .1, .34), P(.2, .36, .9, .09, .44), P(-.5, .36, .9, .09, .47), P(-.92, .3, .78, .12, .36)]); q.on('dark', '#121314'); q.box(s * .61, .23, .43, .42, .2, .02); for (let i = 0; i < 5; i++) { q.on('metal', '#6f7478'); q.box(s * .61, .15 + i * .04, .445, .42, .008, .02); } q.on('paint', tr); q.box(s * .905, .29, -.15, .006, .035, .66); q.on('paint', c2); q.quad([s * .45, .462, .16], [s * .45, .478, -.48], [s * .8, .478, -.48], [s * .8, .452, .16]); q.quad([s * .8, .452, .16], [s * .8, .478, -.48], [s * .45, .478, -.48], [s * .45, .462, .16]); }
    // the engine in the open: block, cam covers, eight trumpets, pipes to two tails, gearbox
    q.on('metal', '#8b9094'); q.box(0, .36, -.86, .34, .32, .56); for (const s of SIDES) { q.on('metal', '#aeb3b6'); q.box(s * .19, .54, -.86, .15, .12, .54, { rz: -s * .5 }); for (let i = 0; i < 4; i++) { q.on('metal', '#d3d6d8'); q.bar([s * .075, .58, -.67 - i * .125], [s * .07, .72, -.67 - i * .125], .036, 8); q.on('metal', '#8f7f6c'); q.pipe([[s * .27, .47, -.67 - i * .125], [s * .38, .4, -.74 - i * .125], [s * .33, .3, -1.18], [s * .24, .33, -1.5]], .024, 5); } q.on('metal', '#7a7064'); q.bar([s * .24, .33, -1.46], [s * .25, .37, -2.12], .05, 8); } q.on('metal', '#7f8589'); q.box(0, .33, -1.36, .22, .24, .5); q.box(0, .34, -1.72, .16, .2, .3);
    // wings
    if (!off.includes('nose')) { q.on('paint', c2); for (const s of SIDES) { q.box(s * .5, .16, 2.02, .66, .022, .42, { rx: .1 }); q.box(s * .5, .215, 1.79, .64, .016, .13, { rx: .5 }); q.on('paint', tr); q.box(s * .845, .18, 1.98, .014, .15, .54); q.on('paint', c2); } }
    if (!off.includes('wing')) { q.on('paint', c2); q.box(0, .93, -2.06, 1.06, .03, .4, { rx: .16 }); q.box(0, 1.0, -2.26, 1.06, .02, .14, { rx: .55 }); q.on('paint', col); for (const s of SIDES) q.box(s * .54, .92, -2.08, .016, .34, .62); q.on('metal', '#9da2a6'); for (const s of SIDES) q.box(s * .06, .62, -1.95, .014, .62, .2, { rx: .16 }); }
    // suspension
    const F = FRONT, B = REAR; q.on('metal', '#b9bdc1'); for (const s of SIDES) { const a = s < 0 ? 'l' : 'r', fl = !off.includes('f' + (s > 0 ? 'l' : 'r')), rl = !off.includes('r' + (s > 0 ? 'l' : 'r')); void a; if (fl) { const u = s * (F.x - .16); for (const [z, y0, y1] of [[1.5, .2, .17], [1.12, .2, .17], [1.46, .43, .36], [1.16, .43, .36]]) q.bar([s * .26, y0, z], [u, y1, F.z], .014, 5); q.bar([s * .26, .3, 1.24], [u, .29, 1.24], .011, 5); wheelInto(q, s * F.x, F.r, F.z, false, s); q.on('metal', '#8c9094'); q.box(u, F.r, F.z, .06, .24, .1); }
      if (rl) { const u = s * (B.x - .25); q.on('metal', '#b9bdc1'); for (const [z, y0, y1] of [[-1.05, .2, .2], [-1.5, .2, .2], [-1.2, .5, .47]]) q.bar([s * .12, y0, z], [u, y1, B.z], .016, 5); q.bar([s * .36, .3, -.35], [u, .3, B.z], .013, 5); q.on('metal', '#6d7276'); q.bar([s * .12, .34, -1.3], [s * (B.x - .2), B.r, B.z], .03, 7); wheelInto(q, s * B.x, B.r, B.z, true, s); q.on('metal', '#8c9094'); q.box(u, B.r, B.z, .07, .3, .12); q.on('metal', '#d0a83a'); q.bar([u, .5, B.z], [s * .14, .36, B.z - .12], .03, 7); } }
    if (o.driver) { const d = q; d.on('paint', '#dcd9d0'); d.box(0, .55, -.12, .44, .24, .26, { rx: .2 }); d.on('paint', o.driver); const c = [0, .84, -.08], S = []; for (let i = 0; i <= 10; i++) { const a = PI * i / 10; S.push(Array.from({ length: 14 }, (_, j) => { const b = j / 14 * 2 * PI; return [c[0] + cos(b) * sin(a) * .13 || 1e-5 * cos(b), c[1] + sin(b) * sin(a) * .145, c[2] + cos(a) * .15]; })); } d.loft(S, false); d.on('dark', '#0c0e10'); d.box(0, .855, .045, .2, .06, .05); d.on('dark', '#17181a'); d.pipe([[-.12, .62, .33], [0, .7, .33], [.12, .62, .33], [0, .55, .33], [-.12, .62, .33]], .014, 5); }
    if (o.number != null) { const d = (a, b, c, e) => { q.on('decal', '#ffffff'); q.quad(a, b, c, e, [[0, 0], [1, 0], [1, 1], [0, 1]]); }; if (!off.includes('nose')) d([-.15, .445, 1.66], [.15, .445, 1.66], [.15, .512, 1.3], [-.15, .512, 1.3]); if (!off.includes('wing')) for (const s of SIDES) { const x = s * .551; s > 0 ? d([x, .78, -1.94], [x, .78, -2.22], [x, 1.06, -2.22], [x, 1.06, -1.94]) : d([x, .78, -2.22], [x, .78, -1.94], [x, 1.06, -1.94], [x, 1.06, -2.22]); } for (const s of SIDES) { const x = s * .912; s > 0 ? d([x, .12, .06], [x, .12, -.24], [x, .4, -.24], [x, .4, .06]) : d([x, .12, -.24], [x, .12, .06], [x, .4, .06], [x, .4, -.24]); } }
    return q;
  }

  // Bodywork that has been in an accident: pushed in round the blow, buckled all over.
  const wob = (x, y, z, s) => sin(x * 7.1 + s) * cos(z * 5.3 + s * 1.7) + .6 * sin(y * 13.7 + x * 9.1 + s * 2.3) + .5 * sin(z * 17.3 - y * 11.9 + s);
  function crumple(q, k, hit, seed) { for (const t of q.t) { if (t.s === 'rubber') continue; t.p = t.p.map(([x, y, z]) => { const h = hit ? exp(-(((x - hit[0]) ** 2 + (y - hit[1]) ** 2 + (z - hit[2]) ** 2) / .7)) : 0, a = k * (.03 + .16 * h); return [x + wob(y, z, x, seed) * a - (hit ? (x - hit[0]) * h * k * .4 : 0), max(.03, y + wob(z, x, y, seed + 3) * a * .8 - h * k * .1), z + wob(x, y, z, seed + 7) * a - (hit ? (z - hit[2]) * h * k * .55 : 0)]; }); } }
  // Everything on the far side of the plane goes; the parts it went through are closed, and their edges returned.
  function slice(q, n, d, seed) {
    const out = [], seg = new Map(), F = p => n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - d + .012 * wob(p[0] * 2, p[1] * 2, p[2] * 2, seed);
    for (const t of q.t) { const f = t.p.map(F); if (f.every(v => v <= 0)) { out.push(t); continue; } if (f.every(v => v > 0)) continue; const P = [], U = [], E = [];
      for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (f[i] <= 0) { P.push(t.p[i]); if (t.uv) U.push(t.uv[i]); } if ((f[i] <= 0) !== (f[j] <= 0)) { const k = f[i] / (f[i] - f[j]), m = t.p[i].map((v, a) => lerp(v, t.p[j][a], k)); P.push(m); E.push(m); if (t.uv) U.push(t.uv[i].map((v, a) => lerp(v, t.uv[j][a], k))); } }
      for (let i = 1; i + 1 < P.length; i++) out.push({ ...t, p: [P[0], P[i], P[i + 1]], uv: t.uv && [U[0], U[i], U[i + 1]] }); if (E.length === 2 && t.s !== 'decal') { if (!seg.has(t.k)) seg.set(t.k, []); seg.get(t.k).push(E); } }
    const cap = []; for (const [k, L] of seg) { const c = [0, 1, 2].map(a => L.reduce((s, e) => s + e[0][a] + e[1][a], 0) / L.length / 2); for (const [a, b] of L) for (const p of [[c, a, b], [c, b, a]]) cap.push({ p, s: 'dark', c: [.035, .032, .03], k }); } q.t = out.concat(cap); return [...seg.values()].flat();
  }

  let paints = null, NUM = new Map();
  function mats() {
    if (paints) return paints; const N = 256, dirt = K.tex(K.cv(N, N, (g, w) => { const R = K.rng(73); g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(30,26,22,${.05 * R()})`; g.fillRect(R() * w, R() * w, 1 + R() * 5, 1 + R() * 14); } }), true), sh = m => K.shared ? K.shared(m) : m; void N;
    return paints = { paint: sh(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, metalness: .12, clearcoat: lite() ? 0 : .8, clearcoatRoughness: .14, side: T.DoubleSide })), metal: sh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .82, side: T.DoubleSide })), rubber: sh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, map: dirt, side: T.DoubleSide })), dark: sh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: .2, side: T.DoubleSide })), rim: sh(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: true })), glass: sh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .08, metalness: .3, transparent: true, opacity: .34, depthWrite: false, side: T.DoubleSide })) };
  }
  function numeral(n) { if (NUM.has(n)) return NUM.get(n); const t = K.tex(K.cv(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#f4f3ee'; g.beginPath(); g.arc(w / 2, w / 2, w * .48, 0, 7); g.fill(); g.fillStyle = '#121316'; g.font = `900 ${w * .62}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, w / 2, w * .54); })), m = new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexColors: true }); NUM.set(n, K.shared ? K.shared(m) : m); return NUM.get(n); }

  function finish(q, edges, o) {
    const G = new T.Group(), M = mats(), scorch = o.damage || 0, seed = o.seed || 1; for (const s of SURF) {
      const L = q.t.filter(t => t.s === s); if (!L.length) continue; const P = [], N = [], C = [], U = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), key = new Map(), fn = [];
      for (const t of L) { a.set(...t.p[0]); b.set(...t.p[1]).sub(a); c.set(...t.p[2]).sub(a); b.cross(c); const l = b.length() || 1; fn.push([b.x / l, b.y / l, b.z / l]); }
      // normals shared by faces of a part that meet within 40 degrees
      L.forEach((t, i) => t.p.forEach(p => { const k = t.k + ':' + p.map(v => v.toFixed(3)).join(); (key.get(k) || key.set(k, []).get(k)).push(i); }));
      L.forEach((t, i) => t.p.forEach((p, j) => { const l = key.get(t.k + ':' + p.map(v => v.toFixed(3)).join()), m = [0, 0, 0]; for (const e of l) if (fn[e][0] * fn[i][0] + fn[e][1] * fn[i][1] + fn[e][2] * fn[i][2] > .77) for (let q = 0; q < 3; q++) m[q] += fn[e][q]; const r = hypot(...m) || 1; P.push(...p); N.push(m[0] / r, m[1] / r, m[2] / r); const k = 1 - scorch * .75 * clamp(.5 + .5 * wob(p[0], p[1], p[2], seed + 5) - .15, 0, 1); C.push(t.c[0] * k, t.c[1] * k, t.c[2] * k); U.push(...(t.uv ? t.uv[j] : [p[2] * .8 + p[0] * .5, p[1] + p[0] * .5])); }));
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); const m = new T.Mesh(g, s === 'decal' ? numeral(String(o.number)) : M[s]); m.castShadow = s !== 'decal' && s !== 'glass'; m.receiveShadow = true; m.name = 'Racer ' + s; m.userData.keep = true; G.add(m);
    }
    if (edges && edges.length && o.heat !== 0) {                                      // molten metal along the cut, brightest where it is thin
      const P = [], C = [], h = o.heat ?? .7, n = new T.Vector3(...o.cut.n).normalize().multiplyScalar(o.side < 0 ? 1 : -1); for (const [a, b] of edges) { if (hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < .002) continue; const w = .012 + .02 * h * (1 + .5 * wob(a[0] * 3, a[1] * 3, a[2] * 3, 9)), e = clamp(h * (.75 + .3 * wob(a[0] * 2, a[1] * 2, a[2] * 2, 4)), .08, 1), c = [2.6 * e + .15, 1.25 * e * e + .03, .5 * e * e * e], up = [n.x * w, n.y * w, n.z * w], q = [a, b, b.map((v, i) => v - up[i] * -1), a.map((v, i) => v - up[i] * -1)], out = p => p.map((v, i) => v + up[i] * -.35); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...out(q[i])); C.push(...c); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = new T.Mesh(g, M.rim); m.name = 'Molten edge'; m.userData.keep = m.userData.noContact = true; G.add(m);
    }
    G.userData.keep = true; return G;
  }
  const place = (G, S, o) => { G.position.set(o.x || 0, o.y || 0, o.z || 0); G.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); if (S) S.add(G); return G; };
  function make(o) { const q = body(o); let e = null; if (o.damage) crumple(q, o.damage, o.hit, o.seed || 1); if (o.cut) { const s = o.side || 1; e = slice(q, o.cut.n.map(v => v * s), o.cut.d * s, o.seed || 1); } return finish(q, e, o); }
  const car = (S, o = {}) => { const G = place(make(o), S, o); G.name = 'Racer'; return G; };
  function wheel(S, o = {}) { const q = new Soup(); wheelInto(q, 0, 0, 0, !!o.rear, 1); if (o.damage) for (const t of q.t) t.p = t.p.map(([x, y, z]) => [x + wob(y * 2, z * 2, x, 3) * .04 * o.damage, y, z]); const G = place(finish(q, null, {}), S, o); G.name = 'Racer wheel'; return G; }

  // ---------------------------------------------------------------- a car cut in two at speed
  function crash(S, o = {}) {
    const R = K.rng((o.seed || 1) * 97 + 5), root = place(new T.Group(), S, o); root.name = 'Racer crash'; const cut = o.cut || { n: [.12, .1, 1], d: .05 }, v0 = o.speed ?? 24, drag = 1.15, gap = o.gap ?? 2.6, hop = o.hop ?? 1.1, turn = o.turn ?? 1.4;
    const halves = SIDES.map(s => { const G = make({ ...o, cut, side: s }); G.position.set(0, 0, 0); G.rotation.set(0, 0, 0); root.add(G); const front = s < 0; return { G, front, v: v0 * (front ? 1 : .82), out: (front ? 1 : -1) * gap * (.8 + .4 * R()), yaw: (front ? -1 : 1) * turn * (.7 + .6 * R()), roll: (front ? 1 : -1) * (o.roll ?? .18) * (.6 + .8 * R()), pitch: front ? .11 : -.1, air: .55 + .25 * R(), h: hop * (front ? 1 : .75), spin: front ? 0 : (o.flip || 0) * 2 * PI }; });
    const rest = 4.2, set = t => { for (const h of halves) { const e = 1 - exp(-drag * max(0, t)), n = h.air, k = t < 0 ? 0 : t, f = t <= 0 ? 0 : clamp(t / (n * 1.9), 0, 1); // two hops, the second a third as high, then along the ground
      const y = k < n ? 4 * h.h * (k / n) * (1 - k / n) : k < n * 1.6 ? 4 * h.h * .22 * ((k - n) / (n * .6)) * (1 - (k - n) / (n * .6)) : 0, s = f * f * (3 - 2 * f), shake = exp(-3 * k) * sin(k * 26) * .05; h.G.position.set(h.out * e, y, h.v / drag * e); h.G.rotation.set(h.pitch * s + shake + h.spin * s, h.yaw * e, h.roll * s, 'YXZ'); } root.userData.t = t; };
    set(o.t ?? rest); return { root, halves: halves.map(h => h.G), set, rest };
  }

  // ---------------------------------------------------------------- what lies about
  function debris(S, o = {}) {
    const R = K.rng((o.seed || 1) * 131 + 7), n = o.n || 60, r = o.r || 5, dir = o.dir || 0, sp = o.spread ?? PI, cols = o.col || ['#1f3f86', '#eceae4', '#c3c7ca', '#8b9094', '#17181a'], q = new Soup(), y = o.y || 0;
    for (let i = 0; i < n; i++) { const a = dir + (R() - .5) * 2 * sp, d = r * Math.pow(R(), .7), kind = R(), T0 = o.t ?? 9, fly = .5 + R() * .9, u = clamp(T0 / fly, 0, 1), h = T0 < fly ? 4 * (.6 + R() * 1.8) * u * (1 - u) : 0, m = new T.Matrix4(), s = .05 + R() * R() * .26, still = T0 >= fly;
      m.compose(new T.Vector3((o.x || 0) + sin(a) * d * u, y + h, (o.z || 0) + cos(a) * d * u), new T.Quaternion().setFromEuler(new T.Euler(still ? (R() - .5) * .5 : R() * 6 + T0 * 7, R() * 6.3, still ? (R() - .5) * .5 : R() * 6 + T0 * 5, 'YXZ')), new T.Vector3(1, 1, 1)); q.m = m;
      if (kind < .55) { q.on('paint', cols[floor(R() * cols.length)]); const w = s * (.6 + .7 * R()), l = s * (.4 + .7 * R()), b = (R() - .5) * s * .5, P = [[-w, .02, -l * .6], [w * .7, .02 + b * .3, -l], [w, .03 + abs(b), l * .5], [-w * .3, .02, l]]; q.quad(P[0], P[3], P[2], P[1]); q.quad(...[P[0], P[1], P[2], P[3]].map(([x, e, z]) => [x, e - .006, z])); }
      else if (kind < .75) { q.on('metal', '#a4a9ad'); q.bar([-s * 1.6, .015, 0], [s * 1.2, .015 + s * .2, s * .4], .012, 5); } else if (kind < .92) { q.on('dark', '#1a1b1d'); q.box(0, s * .15, 0, s * .8, s * .3, s * .5); } else { q.on('metal', '#c4a14d'); q.spin(.03, 0, [[-.02, .04], [.02, .04]], 6); } q.m = null; }
    const G = finish(q, null, {}); G.name = 'Racer debris'; if (S) S.add(G); return G;
  }
  // One mesh for each material of everything in `list`. Each group keeps its place, and its footprint for the shadow under it (look.js contacts).
  function join(S, list) {
    const by = new Map(), inv = new T.Matrix4(), rel = new T.Matrix4(), box = new T.Box3();
    for (const G of list) {
      G.updateMatrixWorld(true); inv.copy(G.matrixWorld).invert(); const foot = new T.Box3(), all = new T.Box3();
      const parts = []; G.traverse(m => { if (m.isMesh && /^(Racer |Molten)/.test(m.name)) parts.push(m); }); for (const m of parts) {
        if (m.castShadow) { m.geometry.computeBoundingBox(); foot.union(box.copy(m.geometry.boundingBox).applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld))); all.union(box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); }
        (by.get(m.material) || by.set(m.material, []).get(m.material)).push(m); m.parent.remove(m);
      }
      if (!all.isEmpty() && all.max.y - all.min.y >= .3) G.userData.feet = [foot];
    }
    const out = new T.Group(); out.name = 'Racer wrecks'; out.userData.keep = out.userData.noContact = true;
    for (const [mat, L] of by) {
      const g = new T.BufferGeometry(); for (const n of Object.keys(L[0].geometry.attributes)) { const k = L[0].geometry.attributes[n].itemSize, A = new Float32Array(L.reduce((c, m) => c + m.geometry.attributes[n].array.length, 0)); let i = 0;
        for (const m of L) { const a = m.geometry.attributes[n].clone(); if (n === 'position') a.applyMatrix4(m.matrixWorld); if (n === 'normal') a.applyNormalMatrix(new T.Matrix3().getNormalMatrix(m.matrixWorld)); A.set(a.array, i); i += a.array.length; } g.setAttribute(n, new T.BufferAttribute(A, k)); }
      const o = new T.Mesh(g, mat); o.name = L[0].name; o.castShadow = L[0].castShadow; o.receiveShadow = L[0].receiveShadow; o.userData.keep = o.userData.noContact = true; out.add(o); L.forEach(m => m.geometry.dispose());
    }
    S.add(out); return out;
  }
  let soot = null, tread = null; const sootTex = () => soot || (soot = K.shared ? K.shared(K.tex(K.cv(256, 256, burnt))) : K.tex(K.cv(256, 256, burnt)));
  function burnt(g, w) { const R = K.rng(41); g.clearRect(0, 0, w, w); for (let i = 0; i < 240; i++) { const a = R() * 7, d = w * .36 * Math.pow(R(), .8), s = w * (.03 + .1 * R()) * (1 - d / w), x = w / 2 + cos(a) * d, y = w / 2 + sin(a) * d, G = g.createRadialGradient(x, y, 0, x, y, s); G.addColorStop(0, `rgba(10,9,8,${.28 * R()})`); G.addColorStop(1, 'rgba(10,9,8,0)'); g.fillStyle = G; g.fillRect(x - s, y - s, 2 * s, 2 * s); } g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const a = R() * 7, d = w * (.1 + .16 * R()), e = d + w * (.05 + .18 * R()); g.strokeStyle = `rgba(12,10,9,${.1 + .22 * R()})`; g.lineWidth = 1 + R() * 3; g.beginPath(); g.moveTo(w / 2 + cos(a) * d, w / 2 + sin(a) * d); g.lineTo(w / 2 + cos(a + .06) * e, w / 2 + sin(a + .06) * e); g.stroke(); } }
  const lay = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, roughness: .95 };
  function scorch(S, o = {}) { const r = o.r || 1.5, g = new T.PlaneGeometry(2 * r, 2 * r * (o.stretch || 1)); g.rotateX(-PI / 2); const m = new T.Mesh(g, new T.MeshStandardMaterial({ ...lay, map: sootTex(), opacity: o.a ?? .9 })); m.position.set(o.x || 0, (o.y || 0) + .012, o.z || 0); m.rotation.y = o.ry ?? (o.seed || 1) * 1.7; m.receiveShadow = true; m.renderOrder = 1; m.name = 'Scorch'; m.userData.keep = m.userData.noContact = true; S.add(m); return m; }
  function skid(S, P, o = {}) {
    const y = (o.y || 0) + .014, w = (o.w || .34) / 2, c = new T.CatmullRomCurve3(P.map(p => new T.Vector3(p[0], y, p[1]))), n = max(8, floor(c.getLength() / .35)), pos = [], uv = [], col = [], a0 = o.a ?? .75; tread = tread || (K.shared || (x => x))(K.tex(K.cv(64, 256, (g, W, H) => { const R = K.rng(9); H = H || 256; g.clearRect(0, 0, W, H); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(14,13,13,${.2 + .5 * R()})`; g.fillRect(i / 26 * W, 0, W / 26 + 1, H); } for (let i = 0; i < 300; i++) { g.clearRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 9); } }), true));
    for (const off of o.two === false ? [0] : [-(o.gauge || 1.5) / 2, (o.gauge || 1.5) / 2]) for (let i = 0; i < n; i++) { const q = [i, i + 1].map(k => { const u = k / n, p = c.getPoint(u), t = c.getTangent(u), r = [-t.z, t.x], f = min(1, u * 6, (1 - u) * 5 + .15) * a0 * (.75 + .25 * sin(u * 23 + off)); return [[p.x + r[0] * (off - w), y, p.z + r[1] * (off - w), f, 0, u * n * .2], [p.x + r[0] * (off + w), y, p.z + r[1] * (off + w), f, 1, u * n * .2]]; }); for (const v of [q[0][0], q[0][1], q[1][1], q[0][0], q[1][1], q[1][0]]) { pos.push(v[0], v[1], v[2]); col.push(1, 1, 1, v[3]); uv.push(v[4], v[5]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); const m = new T.Mesh(g, new T.MeshStandardMaterial({ ...lay, map: tread, vertexColors: true, side: T.DoubleSide })); m.name = 'Skid'; m.receiveShadow = true; m.renderOrder = 1; m.userData.keep = m.userData.noContact = true; S.add(m); return m;
  }
  // Smoke: soft puffs that rise, widen, thin out and drift, each at its own place in the same slow round.
  function smoke(S, o = {}) {
    const R = K.rng((o.seed || 1) * 53 + 3), n = Math.round((o.n || 12) * (lite() ? .6 : 1)), h = o.h || 5, r = o.r || .5, d = o.drift || [.5, 0, .2], G = new T.Group(), P = []; G.name = 'Smoke'; G.position.set(o.x || 0, o.y || 0, o.z || 0); for (let i = 0; i < n; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map: K.smokeTex, color: o.col || '#6d6a66', transparent: true, depthWrite: false, opacity: 0, rotation: R() * 6.3 })); m.renderOrder = 6; m.userData.keep = m.userData.dynamic = true; G.add(m); P.push({ m, ph: (i + .6 * R()) / n, a: R() * 6.3, w: R(), turn: (R() - .5) * .5 }); }
    const set = t => { for (const p of P) { const u = ((t * (o.rate || .11) + p.ph) % 1 + 1) % 1, y = h * u * (.75 + .5 * p.w), s = r * (.9 + 4.2 * u) * (.8 + .5 * p.w); p.m.position.set(sin(p.a) * r * .5 + d[0] * y * u + sin(u * 5 + p.a) * .16 * y * .3, y + s * .2, cos(p.a) * r * .5 + d[2] * y * u); p.m.scale.set(s, s, 1); p.m.material.rotation = p.a + p.turn * u * 3; p.m.material.opacity = (o.a ?? .5) * min(1, u * 9) * (1 - u) ** 1.4; } }; set(S.still ?? 3); S.up(set); S.add(G); return G;
  }
  return { car, wheel, crash, debris, scorch, skid, smoke, join, FRONT, REAR, kit: { Soup, slice, crumple, finish, place } };
})();
