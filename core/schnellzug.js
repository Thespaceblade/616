// 616 | Hydra's armoured express, the Schnellzug EB912 of Captain America: The First Avenger: two vehicles for the trains of core/railway.js.
//
//   RAILWAY.train(S, line, { cars: ['eb912', 'armoured', { kind: 'armoured', torn: 'left' }, 'armoured'], speed: 22 })
//   eb912      the streamlined locomotive. Points: roof, cab, front
//   armoured   a windowless steel carriage. { interior: true } builds the inside (ribbed walls, grating, racks, strip lights) and its two
//              end doors ('front', 'rear', sliding); without it the ends are closed. { torn: 'left' | 'right' } does that and blows the
//              middle of that side open: a ragged hole, its edges curled out, and one long sheet of the hull bent back along the train
//              with a rail still on it. A torn carriage's d.snap(v), 0 whole to 1, breaks the rail and lets it swing down.
//              Points: roof, interior, interiorFront, interiorRear, and when torn: breach (the floor at the hole, facing out),
//              edge (the hole's rear edge at hand height), rail (the middle of the loose rail)
//
// Shape and colours follow the film's published stills and its art department's side view: a tall round face with a pale panel from the
// roof to the lamps, one lamp high up, two low ports, big round bumpers, arches over the driving wheels, and ribbed carriages. Judged here:
// every size, the back of the locomotive, the carriages' outsides, what is on the racks and the blue light of the Tesseract's power in the
// vents. It is built to this railway's narrow gauge, so it is smaller than the film's.
(() => {
  'use strict';
  const T = THREE, { rng } = K, { PI, sin, cos, min, max, abs, hypot, sqrt, round, ceil } = Math, { vehicles, kit: { under, letter, pt }, Parts } = RAILWAY;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const HULL = '#4b545f', SEAM = '#2c333c', PALE = '#8f99a5', BLACK = '#16191d', BLUE = '#1c6f9e';

  // A sheet through a grid of points, rounded: rows[j][i]. out(p) says which way is outside.
  function sheet(P, mat, col, rows, out) {
    const h = rows.length, w = rows[0].length, N = rows.map((r, j) => r.map((p, i) => { const a = rows[j][min(w - 1, i + 1)].clone().sub(rows[j][max(0, i - 1)]), b = rows[min(h - 1, j + 1)][i].clone().sub(rows[max(0, j - 1)][i]), n = a.cross(b); if (n.lengthSq() < 1e-12) n.copy(out(p)); n.normalize(); return n.dot(out(p)) < 0 ? n.negate() : n; }));
    for (let j = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++) { const q = [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]], p = q.map(([a, b]) => rows[a][b]), n = q.map(([a, b]) => N[a][b]); P.quad(mat, typeof col === 'function' ? col(p[0].clone().add(p[2]).multiplyScalar(.5)) : col, ...p, n.reduce((s, v) => s.add(v), V()), p.map(v => [v.z / 2, (v.y + abs(v.x)) / 2]), n); }
  }

  // ---------- the locomotive
  // half its outline, from the skirt up over the shoulder to the ridge
  const HALF = [[1.2, .5], [1.3, .62], [1.36, .9], [1.38, 1.3], [1.36, 1.75], [1.28, 2.05], [1.12, 2.25], [1.0, 2.42], [.96, 2.7], [.92, 2.98], [.82, 3.22], [.62, 3.4], [.34, 3.49], [0, 3.52]];
  const outline = (() => { const c = new T.CatmullRomCurve3(HALF.map(([x, y]) => V(x, y)), false, 'centripetal'), n = 34; return Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n)); })(), TOP = 3.52;
  const nose = y => mix(2.05, 1.45, clamp((y - .5) / 1.9, 0, 1)) * sqrt(max(.02, 1 - ss(2.35, TOP + .04, y) ** 1.6 * .93)), E = 2.5, POW = 2 / E;
  // a point of the face: o on the outline, a from 0 (where the side ends) to 1 (the middle of the face)
  const face = (o, a, z0, s, lift = 0) => { const t = a * PI / 2, c = max(0, cos(t)) ** POW, d = sin(t) ** POW; return V(s * o.x * c, o.y - ss(2.6, TOP, o.y) * .1 * d, z0 + nose(o.y) * d + lift); };
  vehicles.eb912 = (P, o, on) => {
    const len = 13.6, a = 4.2, e = len / 2, z0 = e - 2.05, zb = -e + .1, axles = [2.9, 1.55, .2, -1.15, -2.5]; under(P, len - 1.6, a);
    const out = p => V(p.x, max(0, p.y - 2.2) * .8 + .02, max(0, p.z - z0) * .8), dark = p => p.y < 1.02 && p.z > z0 ? BLACK : HULL;
    for (const s of [-1, 1]) {
      sheet(P, 'paint', HULL, [zb, -3.4, 0, 2.4, z0].map(z => outline.map(q => V(s * q.x, q.y, z))), out); const R = 20;
      sheet(P, 'paint', dark, Array.from({ length: R + 1 }, (_, j) => outline.map(q => face(q, (j / R) ** .8, z0, s))), out);
      // the pale panel: from the roof down the middle of the face to the lamps, wider as it comes down
      const wide = y => mix(.66, .36, ss(1.5, 3.1, y)) * (y < 1.62 ? sqrt(max(0, (y - 1.28) / .34)) : 1), up = outline.filter(q => q.y > 1.285 && q.x > .3), rows = up.map(q => { const c = clamp(wide(q.y) / q.x, 0, 1), a0 = Math.acos(c ** (1 / POW)) / (PI / 2); return Array.from({ length: 9 }, (_, k) => { const p = face(q, mix(a0, 1, k / 8), z0, s, .014); if (q.y > 2.9) p.y += .012; return p; }); }); sheet(P, 'paint', PALE, rows, out);
      sheet(P, 'paint', PALE, [z0 - 5.4, z0 - 2.5, z0 + .2].map((z, i) => outline.slice(-7).map(q => V(s * min(q.x, .36), q.y + .012, z))), () => V(0, 1, 0));
      // bumpers, ports, a step
      P.rod('steel', '#2a2f36', [s * .84, 1.02, e - .5], [s * .84, 1.02, e + .2], .23, .2, 22); P.rod('steel', '#59626c', [s * .84, 1.02, e + .2], [s * .84, 1.02, e + .3], .29, .29, 24); P.rod('steel', '#3a4048', [s * .84, 1.02, e + .3], [s * .84, 1.02, e + .33], .29, .2, 24);
      const g = face(outline.find(q => q.y > 1.72), .62, z0, s); P.rod('steel', '#20242a', [g.x, g.y, g.z - .1], [g.x, g.y, g.z + .07], .17, .15, 18); P.rod('glass', '#1c2a33', [g.x, g.y, g.z + .07], [g.x, g.y, g.z + .08], .12, .12, 18);
      // arches over the driving wheels, and rods between them
      for (const z of axles) { let was = null; for (let i = 0; i <= 14; i++) { const t = i / 14 * PI, p = [s * 1.375, .66 + sin(t) * .5, z + cos(t) * .6]; if (was) P.rod('paint', SEAM, was, p, .05, .05, 6, false); was = p; } P.rod('moving', '#6d757d', [s * .62, .53, z], [s * 1.24, .53, z], .13, .13, 14); }
      P.box('bare', '#8b9298', s * 1.2, .53, .2, .05, .11, 5.7);
      // a bright line along the shoulder, seams, vents lit from within, hand rail, cab windows and door
      P.box('bare', '#7d868f', s * 1.37, 1.72, (zb + z0) / 2, .02, .045, z0 - zb); for (const z of [3.6, 1, -1.6, -4.1]) { P.box('paint', SEAM, s * 1.372, 1.3, z, .03, .82, .035); P.box('paint', SEAM, s * .955, 2.74, z, .05, .62, .035); }
      for (let i = 0; i < 9; i++) for (const zc of [2.35, -.3]) { P.box('lamp', '#1f6f9c', s * .955, 2.68, zc + (i - 4) * .17, .03, .34, .05); P.box('paint', SEAM, s * .98, 2.68, zc + (i - 4) * .17 + .07, .07, .42, .05, [0, s * .5, 0]); }
      P.rod('steel', '#7b848c', [s * 1.18, 2.36, -4.2], [s * 1.18, 2.36, 4.2], .018, .018, 6); for (let z = -4.2; z < 4.3; z += 1.4) P.rod('steel', '#5d666e', [s * 1.06, 2.3, z], [s * 1.18, 2.36, z], .014, .014, 5);
      for (const [z, l] of [[-4.75, .62], [-5.55, .7]]) { P.box('glass', '#22323c', s * .952, 2.86, z, .04, .4, l); for (const q of [-1, 1]) P.box('paint', SEAM, s * .97, 2.86, z + q * l / 2, .05, .46, .05); P.box('paint', SEAM, s * .97, 2.64, z, .05, .05, l); }
      P.box('paint', SEAM, s * 1.375, 1.32, -5.5, .025, 1.0, .75); P.box('paint', '#535d69', s * 1.38, 1.32, -5.5, .03, .92, .67); P.box('steel', '#30363d', s * 1.34, .42, -5.5, .3, .05, .6);
    }
    // the lamp high on the face, the slats low on it, the cap at the back, vents on the roof
    { const p = face(outline.find(q => q.y > 2.86), 1, z0, 1); P.rod('steel', '#4a525b', [0, p.y, p.z - .25], [0, p.y, p.z + .1], .2, .19, 24); P.rod('lamp', '#fff6e2', [0, p.y, p.z + .1], [0, p.y, p.z + .11], .15, .15, 24); }
    for (const y of [.62, .76, .9]) { let was = null; const q = outline.reduce((b, v) => abs(v.y - y) < abs(b.y - y) ? v : b); for (let i = 0; i <= 20; i++) { const k = i / 10 - 1, p = face({ x: q.x, y }, 1 - abs(k), z0, k < 0 ? -1 : 1, .015); if (was) P.rod('steel', '#4b535c', was, p, .022, .022, 5, false); was = p; } }
    P.rod('steel', '#30353b', [0, .78, e - .3], [0, .78, e + .1], .12, .12, 10); P.prism('paint', SEAM, [...outline.map(q => [q.x, q.y]), ...outline.slice(0, -1).reverse().map(q => [-q.x, q.y])], zb, zb + .02);
    for (const z of [2.6, .9, -.8, -2.5]) { P.box('paint', SEAM, 0, 3.54, z, .5, .1, .9); for (let i = 0; i < 5; i++) P.box('lamp', '#15506f', 0, 3.6, z - .32 + i * .16, .36, .012, .04); }
    return { len, a, gap: .55, wheels: 'eb912', axles, pilots: [5.1, 4.3, -4.0, -5.1], points: { roof: pt(0, 3.6, 0), cab: pt(0, 1.1, -5.2), front: pt(0, 1.2, e + .3) } };
  };

  // ---------- the carriage
  const W = 1.36, F = 1.04, LOW = .78, EV = 2.76, IN = W - .1, roofLine = [[W, EV], [1.33, 2.95], [1.2, 3.18], [.95, 3.36], [.6, 3.47], [.25, 3.515], [0, 3.52]];
  // the hole, as z and y along the wall, seen from outside with the train running to +z
  const HOLE = [[-2.25, 1.02], [-1.7, .93], [-1.05, 1.06], [-.4, .9], [.3, 1.03], [.85, 1.2], [1.3, 1.12], [1.62, 1.45], [1.5, 1.8], [1.86, 2.08], [1.55, 2.36], [1.05, 2.42], [.7, 2.66], [.05, 2.55], [-.55, 2.7], [-1.2, 2.6], [-1.75, 2.69], [-2.28, 2.6], [-2.4, 2.1], [-2.3, 1.55]];
  const cut = y => { const x = []; HOLE.forEach(([z, a], i) => { const [w, b] = HOLE[(i + 1) % HOLE.length]; if ((a > y) !== (b > y)) x.push(mix(z, w, (y - a) / (b - a))); }); return x.sort((p, q) => p - q); };
  // the lengths of a line along the wall at height y that are still there
  const left = (y, a, b, torn, m = .06) => { if (!torn) return [[a, b]]; const x = cut(y), r = []; let s = a; for (let i = 0; i + 1 < x.length; i += 2) { if (x[i] - m > s) r.push([s, min(b, x[i] - m)]); s = max(s, x[i + 1] + m); } if (s < b) r.push([s, b]); return r.filter(([p, q]) => q - p > .05); };
  function wall(P, mat, col, x, s, y0, y1, e, torn) {
    const box = [[-e, y0], [e, y0], [e, y1], [-e, y1]].map(p => new T.Vector2(...p)); if (!torn) return P.quad(mat, col, [x, y0, -e], [x, y0, e], [x, y1, e], [x, y1, -e], V(s));
    const hole = HOLE.map(p => new T.Vector2(p[0], max(y0 + .02, p[1]))), all = [...box, ...hole], c = K.C(col), n = V(s);
    for (const t of T.ShapeUtils.triangulateShape(box, [hole])) { let p = t.map(i => V(x, all[i].y, all[i].x)); if (V().subVectors(p[1], p[0]).cross(V().subVectors(p[2], p[0])).x * s < 0) p.reverse(); for (const v of p) P.v(P.of(mat), v, n, [v.z / 2, v.y / 2], c); }
  }

  vehicles.armoured = (P, o, on) => {
    const len = 12.4, a = 4, e = len / 2, inside = !!(o.interior || o.torn), R = rng(o.seed || 5), t = o.torn === 'right' ? -1 : 1; under(P, len, a);
    for (const s of [-1, 1]) {
      const torn = o.torn && s === t; wall(P, 'paint', HULL, s * W, s, LOW, EV, e, torn);
      sheet(P, 'paint', HULL, [-e, 0, e].map(z => [[1.2, .5], [1.3, .6], [W, LOW]].map(([x, y]) => V(s * x, y, z))), () => V(s, -.2, 0)); sheet(P, 'paint', HULL, [-e, -e / 2, 0, e / 2, e].map(z => roofLine.map(([x, y]) => V(s * x, y, z))), p => V(p.x, max(.02, p.y - 2.5), 0));
      // ribs along the hull, seams across it, a rail
      for (let y = 1.0; y < 2.75; y += .19) for (const [p, q] of left(y, -e + .02, e - .02, torn)) P.box('paint', '#535d69', s * (W + .012), y, (p + q) / 2, .035, .06, q - p);
      for (let z = -e + .05; z <= e; z += (len - .1) / 6) { const h = torn && z > -2.4 && z < 1.9 ? [[LOW, .95]] : [[LOW, EV]]; for (const [p, q] of h) P.box('paint', SEAM, s * (W + .025), (p + q) / 2, z, .05, q - p, .08); for (let i = 0; i + 1 < roofLine.length; i++) P.rod('paint', SEAM, [s * roofLine[i][0], roofLine[i][1] + .005, z], [s * roofLine[i + 1][0], roofLine[i + 1][1] + .005, z], .03, .03, 5, false); }
      for (const [p, q] of left(2.2, -e + .4, e - .4, torn, .5)) { P.rod('steel', '#7b848c', [s * (W + .13), 2.2, p], [s * (W + .13), 2.2, q], .02, .02, 6); for (let z = p; z <= q + .01; z += (q - p) / max(1, round((q - p) / 1.4))) P.rod('steel', '#5d666e', [s * W, 2.2, z], [s * (W + .13), 2.2, z], .015, .015, 5); }
      P.box('bare', '#6d767f', s * (W + .02), .84, 0, .02, .04, len - .1);
    }
    for (const z of [-4.4, -1.5, 1.5, 4.4]) { P.box('paint', SEAM, 0, 3.54, z, .7, .09, 1.1); for (let i = 0; i < 6; i++) P.box('steel', '#14171b', 0, 3.59, z - .4 + i * .16, .56, .012, .07); }
    // ends: a closed gangway between carriages
    const cap = [[1.2, .5], [W, LOW], ...roofLine], ring = [...cap, ...cap.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; for (const s of [-1, 1]) { const z = s * e; if (inside) { for (const q of [-1, 1]) P.box('paint', HULL, q * (W + .5) / 2, (F + EV) / 2, z - s * .02, W - .5, EV - F, .05); P.prism('paint', HULL, [[W, EV - .02], ...roofLine.slice(1), ...roofLine.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, max(y, EV - .02)]), z - s * .02 - .025, z - s * .02 + .025); P.box('paint', HULL, 0, (LOW + F) / 2, z - s * .02, W * 2, F - LOW + .5, .05); P.box('paint', HULL, 0, 3.0, z - s * .02, 1, .32, .05); } else P.prism('paint', HULL, ring, z - .012, z + .012);
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) P.box('steel', i % 2 ? '#1a1d21' : '#24282d', q * .56, F + 1.02, z + s * (.05 + i * .085), .07, 2.0, .085); P.box('steel', '#1d2024', 0, F + 2.03, z + s * .18, 1.2, .07, .34); P.box('steel', '#1d2024', 0, F - .02, z + s * .18, 1.2, .06, .34); }
    letter(on, '912', '', W + .034, 1.62, e - 1.5, 1.7, PI / 2); letter(on, '912', '', -W - .034, 1.62, e - 1.5, 1.7, -PI / 2);
    const d = { len, a, gap: .68, wheels: 'bogie', points: { roof: pt(0, 3.6, 0) } }; if (!inside) return d;

    // ---------- inside
    const DK = '#5a626c', RIB = '#717a85'; P.quad('inPaint', '#23272c', [-W, F, -e], [W, F, -e], [W, F, e], [-W, F, e], V(0, 1, 0)); P.box('steel', BLACK, 0, F - .08, 0, W * 2 - .06, .12, len - .1);
    for (let x = -.5; x <= .51; x += .1) P.box('bare', '#535a62', x, F + .012, 0, .022, .024, len - .2); for (let z = -e + .2; z < e; z += .31) P.box('bare', '#474d55', 0, F + .008, z, 1.04, .016, .025);
    for (const s of [-1, 1]) { const torn = o.torn && s === t; wall(P, 'inPaint', DK, s * IN, -s, F, EV, e, torn);
      for (let y = F + .12; y < EV - .05; y += .135) for (let z = -e + .06; z < e - .1; z += 1.54) for (const [p, q] of left(y, z + .06, min(e - .05, z + 1.48), torn, .09)) P.box('inPaint', RIB, s * (IN - .02), y, (p + q) / 2, .05, .07, q - p);
      for (let z = -e + .06; z <= e; z += 1.54) { const gone = torn && z > -2.3 && z < 1.7; for (const [p, q] of gone ? [[F, 1.12], [2.62, EV]] : [[F, EV]]) P.box('inPaint', '#30363d', s * (IN - .04), (p + q) / 2, z, .1, q - p, .1); P.rod('inPaint', '#30363d', [s * IN, EV, z], [s * .82, 3.24, z], .05, .05, 6); P.rod('inPaint', '#30363d', [s * .82, 3.24, z], [0, 3.4, z], .05, .05, 6); }
      sheet(P, 'inPaint', DK, [-e, 0, e].map(z => [[IN, EV], [1.2, 2.95], [.84, 3.26], [.4, 3.4], [0, 3.42]].map(([x, y]) => V(s * x, y, z))), p => V(-p.x, 2.4 - p.y, 0));
      P.box('steel', '#22262b', s * .5, 3.2, 0, .2, .07, len - .8); P.box('lamp', '#c9dbe6', s * .5, 3.155, 0, .09, .02, len - 1.2); }
    // racks with Hydra's cells on the whole side, clear of the hole
    const w = -t; for (const [z, l] of [[-4.6, 2.2], [3.2, 2.3], [5.0, .9]]) { for (const q of [-1, 1]) for (const x of [.62, 1.18]) P.box('steel', '#3b4149', w * x, F + .8, z + q * l / 2, .05, 1.6, .05); for (const y of [.12, .72, 1.32]) { P.box('steel', '#444b54', w * .9, F + y, z, .6, .04, l); for (let q = -l / 2 + .24; q < l / 2 - .1; q += .42) if (R() < .8) { P.rod('steel', '#2b3037', [w * .9, F + y + .02, z + q], [w * .9, F + y + .38, z + q], .13, .13, 12); P.rod('lamp', R() < .75 ? BLUE : '#12313f', [w * .9, F + y + .14, z + q], [w * .9, F + y + .26, z + q], .134, .134, 12, false); } } }
    const leaf = () => { const q = new Parts(); q.box('inPaint', '#3f464f', 0, .98, 0, 1.04, 1.98, .05); for (const y of [.3, .98, 1.66]) q.box('inPaint', '#2c3138', 0, y, 0, .9, .1, .075); q.rod('glass', '#22323c', [0, 1.36, -.04], [0, 1.36, .04], .14, .14, 18); q.rod('steel', '#7b848c', [.4, .8, -.06], [.4, 1.1, -.06], .018, .018, 6); return q; };
    d.doors = { front: { part: leaf(), slide: [0, F + .01, e - .09, .94, 0, 0] }, rear: { part: leaf(), slide: [0, F + .01, -e + .09, -.94, 0, 0] } };
    for (const n in d.doors) d.doors[n].slide = [d.doors[n].slide[0], F + .01, d.doors[n].slide[2], d.doors[n].slide[3], 0, 0];
    Object.assign(d.points, { interior: pt(0, F + .03, 0), interiorFront: pt(0, F + .03, 3.6, PI), interiorRear: pt(0, F + .03, -3.6) }); if (!o.torn) return d;

    // ---------- the hole: the thickness of the wall, its edges curled out, and the long sheet bent back
    const n = HOLE.length, mid = [-.3, 1.8], E3 = (i, x) => V(t * x, max(LOW + .02, HOLE[(i + n) % n][1]), HOLE[(i + n) % n][0]); for (let i = 0; i < n; i++) P.quad('inPaint', '#1b1e22', E3(i, W), E3(i + 1, W), E3(i + 1, IN), E3(i, IN), V(0, mid[1] - HOLE[i][1], mid[0] - HOLE[i][0]));
    for (let i = 0; i < n; i++) { if (i >= 17) continue; const A = E3(i, W), B = E3(i + 1, W), m = 2; for (let k = 0; k < m; k++) { const p = A.clone().lerp(B, k / m), q = A.clone().lerp(B, (k + 1) / m), c = p.clone().add(q).multiplyScalar(.5), inw = V(0, mid[1] - c.y, mid[0] - c.z).normalize(), l = .16 + R() * .3, b = c.clone().addScaledVector(inw, .1).add(V(t * l * .6, 0, 0)), tip = c.clone().addScaledVector(inw, -.02 - R() * .16).add(V(t * l, 0, (R() - .7) * .12));
        const u = p.clone().lerp(b, .62), v = q.clone().lerp(b, .62); P.quad('inPaint', '#2f353d', p, q, v, u, V(t, 0, 0)); P.quad('inPaint', R() < .4 ? '#6b737c' : '#3c434c', u, v, tip.clone().addScaledVector(q.clone().sub(p), .16), tip, V(t, 0, 0)); } }
    const path = [[0, 0], [.2, -.1], [.5, -.42], [.76, -.92], [.93, -1.5], [1.02, -2.1], [1.08, -2.6]], edge = path.map(([x, z], i) => { const k = i / (path.length - 1); return { x: t * (W + x), z: -2.3 + z, lo: mix(1.02, 1.42, k) + (i % 2 ? .05 : -.04), hi: mix(2.6, 2.36, k) + (i % 2 ? -.05 : .05) }; });
    const lines = 13, grid = edge.map((q, i) => Array.from({ length: lines }, (_, j) => { const k = j / (lines - 1), bump = (j % 2 ? .028 : -.028) * (i ? 1 : 0); return V(q.x + t * bump, mix(q.lo, q.hi, k), q.z + (i === edge.length - 1 ? (H1(j) - .5) * .5 : 0) + bump * .5); })); sheet(P, 'inPaint', p => abs(p.z + 4.7) < .25 ? '#6b737c' : '#59626d', grid, () => V(t, 0, .4));
    for (const j of [1, 3, 5]) { const q = edge[j]; P.box('inPaint', '#2b3138', q.x + t * .03, (q.lo + q.hi) / 2, q.z, .07, q.hi - q.lo, .07); }
    // the rail, on its own so that it can break: held by three brackets, the front ones give way
    const rail = new T.Group(), RP = new Parts(), at = i => V(edge[i].x + t * .15, 2.2, edge[i].z + .06), pivot = at(5); RP.at(new T.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z), q => { q.path('bare', '#8b949c', [2, 3, 4, 5, 6].map(i => at(i).toArray()), .024, 8); for (const i of [3, 5, 6]) q.rod('bare', '#6d767f', at(i).toArray(), [edge[i].x, 2.2, edge[i].z], .018, .018, 6); }); RP.into(rail, RAILWAY.materials(o.S), 'Loose rail'); rail.position.copy(pivot); rail.name = 'Loose rail'; on.add(rail);
    d.snap = v => { const k = clamp(v, 0, 1); rail.rotation.set(-1.25 * k, t * -.25 * k, t * .3 * k); return d; };
    d.torn = t; Object.assign(d.points, { breach: pt(t * (W - .25), F + .03, -1.6, t * PI / 2), edge: pt(t * (W - .05), 2.35, -2.3, t * PI / 2), rail: pt(...at(3).lerp(at(4), .25).toArray(), -t * PI / 2) }); return d;
  };
  const H1 = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
})();
