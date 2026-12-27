// 616 | "The Dredge comes ashore": an original scene at Hains Point. Not from any film; the machine and the rescuer are our own.
//   The Dredge   a scrapped river dredger that has got up and walked: a barge hull, two lattice booms with clamshell grabs,
//                and its bucket ladder for a mouth. Rust, weed and barnacles.
//   Halyard      a river rescuer in a marigold storm coat and sou'wester, who works with lines and reels.
// K.dc.cast = { dredge(S, W, at, ry), halyard(S, W, at, to), line(S, points, material) }; scenes/dc.js sets them down.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);

  // Many small parts in one mesh a finish: colours in the vertices, the texture laid on in metres from each face's own direction.
  function maker() {
    const L = new Map(), m4 = new T.Matrix4(), q = new T.Quaternion(), n3 = new T.Matrix3(), c = new T.Color(), v = V(), n = V();
    const self = {
      put(mat, geo, col, M) {
        let b = L.get(mat); if (!b) L.set(mat, b = { p: [], n: [], c: [], u: [] }); const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal; c.set(col); n3.getNormalMatrix(M);
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); b.p.push(v.x, v.y, v.z); b.n.push(n.x, n.y, n.z); b.c.push(c.r, c.g, c.b); const a = Math.abs(n.x), d = Math.abs(n.y), e = Math.abs(n.z); if (d > a && d > e) b.u.push(v.x / 3, v.z / 3); else if (a > e) b.u.push(v.z / 3, v.y / 3); else b.u.push(v.x / 3, v.y / 3); }
      },
      at: (mat, geo, col, p, s = [1, 1, 1], r = [0, 0, 0]) => self.put(mat, geo, col, m4.compose(V(...p), q.setFromEuler(new T.Euler(...r)), V(...s))),
      // a beam of square or round section between two points
      beam(mat, col, a, b, w, d = w, geo = BOX) { const A = V(...a), B = V(...b), e = B.clone().sub(A), l = e.length(); self.put(mat, geo, col, m4.compose(A.add(B).multiplyScalar(.5), q.setFromUnitVectors(UP, e.divideScalar(l)), V(w, l, d))); },
      finish(parent, name) { for (const [mat, b] of L) { const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', b.p, 3], ['normal', b.n, 3], ['color', b.c, 3], ['uv', b.u, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); const m = new T.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; parent.add(m); } L.clear(); },
    };
    return self;
  }
  const BOX = new T.BoxGeometry(), ROD = new T.CylinderGeometry(.5, .5, 1, 8), DRUM = new T.CylinderGeometry(.5, .5, 1, 24), CONE = new T.ConeGeometry(.5, 1, 6), DOT = new T.SphereGeometry(.5, 6, 4);

  // Old paint over rust: runs, blisters and bare patches.
  const rustTex = () => K.tex(K.cv(512, 512, g => {
    const R = K.rng(1899); g.fillStyle = '#d9d2c8'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { const x = R() * 512, y = R() * 512, r = 4 + R() * R() * 46; g.fillStyle = ['rgba(176,112,70,', 'rgba(128,82,56,', 'rgba(206,142,92,', 'rgba(240,234,222,'][R() * 4 | 0] + (.1 + R() * .3) + ')'; g.beginPath(); g.ellipse(x, y, r, r * (.4 + R() * .6), R() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() < .5 ? '86,46,28' : '60,54,46'},${.08 + R() * .22})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 5, 30 + R() * 190); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R() < .5 ? '50,30,22' : '255,244,226'},${R() * .3})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 2); }
  }));

  function dredge(S, W, at, ry) {
    const G = new T.Group(), k = maker(), q = K.rng(77), y0 = W.ground(...at), t = rustTex(); G.position.set(at[0], y0, at[1]); G.rotation.y = ry; S.add(G);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    const M = new T.MeshStandardMaterial({ vertexColors: true, map: t, bumpMap: t, bumpScale: .03, roughness: .7, metalness: .08, side: T.DoubleSide }), D = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .6 }), GREEN = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: T.DoubleSide });
    const LAMP = new T.MeshStandardMaterial({ vertexColors: true, emissive: '#ffb347', emissiveIntensity: 2.4, roughness: .3 });
    const hull = '#b0805a', plate = '#c4966c', dark = '#7a6353', paint = '#6fa39a', steel = '#8f9496';
    // ---- the hull: a barge's, heaved up over the wall, bow high
    const Z = [-10.5, -9.6, -7, -3, 0, 1.6, 2.5, 2.9], shape = z => { const u = (z + 10.5) / 13.4, bow = Math.max(0, (z - .2) / 2.7), stern = Math.max(0, (-8.4 - z) / 2.1); return { w: 4.1 - bow * bow * 1.1 - stern * .8, lo: -1.6 + u * 4.1 + bow * bow * 1.5 + stern * .7, hi: 2.1 + u * 4.4 }; };
    const ring = z => { const s = shape(z), o = [], c = .55; for (const [x, y] of [[-1, 1], [-1, .3], [-1, -.35], [-.93, -.8], [-.72, -1], [0, -1.03], [.72, -1], [.93, -.8], [1, -.35], [1, .3], [1, 1], [.5, 1.02], [0, 1.04], [-.5, 1.02]]) o.push([x * s.w, (s.hi + s.lo) / 2 + y * (s.hi - s.lo) / 2 + (Math.abs(x) < c ? 0 : 0), z]); return o; };
    { const pos = [], rows = Z.map(ring), tri = (a, b, c) => pos.push(...a, ...b, ...c); for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 14; j++) { const [a, b, c, d] = [rows[i][j], rows[i][(j + 1) % 14], rows[i + 1][(j + 1) % 14], rows[i + 1][j]]; tri(a, b, c); tri(a, c, d); } for (const r of [rows[0], rows[rows.length - 1]]) for (let j = 1; j < 13; j++) tri(r[0], r[j], r[j + 1]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.put(M, g, hull, new T.Matrix4()); }
    // strakes, frames and rivets over the plating, a painted band under the gunwale
    for (const s of [-1, 1]) for (let i = 0; i + 1 < Z.length; i++) { const a = shape(Z[i]), b = shape(Z[i + 1]), P = (f, h, z, out = .05) => [s * (f.w + out), f.lo + (f.hi - f.lo) * h, z];
      k.beam(M, dark, P(a, 1, Z[i], .08), P(b, 1, Z[i + 1], .08), .24, .3); k.beam(M, plate, P(a, .66, Z[i]), P(b, .66, Z[i + 1]), .1, .16); k.beam(M, paint, P(a, .84, Z[i], .015), P(b, .84, Z[i + 1], .015), .06, .8);
      const n = Math.max(1, Math.round((Z[i + 1] - Z[i]) / .24)); for (let j = 0; j < n; j++) for (const h of [.34, .62, .7]) { const u = j / n, A = P(a, h, Z[i], .02), B = P(b, h, Z[i + 1], .02); k.at(M, DOT, '#9b7a58', A.map((v, e) => v + (B[e] - v) * u), [.07, .07, .07]); } }
    for (let z = -9; z < 1.6; z += 1.15) { const a = shape(z); for (const s of [-1, 1]) k.beam(M, plate, [s * (a.w + .04), a.lo + (a.hi - a.lo) * .34, z], [s * (a.w + .04), a.hi, z], .09, .12); }
    for (let i = 0; i < 230; i++) { const z = -9.5 + q() * 11.5, a = shape(z), s = q() < .7 ? -1 : 1, h = q() * q() * .42, r = .05 + q() * .1; k.at(M, CONE, ['#d8d2c4', '#bfb8a8', '#a9a493'][q() * 3 | 0], [s * (a.w + .03), a.lo + (a.hi - a.lo) * (.32 + h), z], [r, r, r], [0, 0, -s * PI / 2]); }
    { const z = 2.95, a = shape(2.9), at = h => a.lo + (a.hi - a.lo) * h; for (const h of [.1, .42, .7, .97]) k.at(M, BOX, plate, [0, at(h), z], [a.w * 1.86, .16, .1]); for (const x of [-2.1, -.95, .95, 2.1]) k.at(M, BOX, dark, [x, at(.55), z - .01], [.13, (a.hi - a.lo) * .86, .1]); k.at(M, BOX, paint, [0, at(.84), z - .01], [a.w * 1.84, .62, .05]);
      for (const h of [.1, .42, .7]) for (let i = -9; i < 10; i++) k.at(M, DOT, '#c9a27a', [i * .3, at(h), z + .06], [.08, .08, .08]);
      for (const x of [-1.5, 1.5]) { k.at(D, new T.TorusGeometry(.4, .11, 8, 22), dark, [x, at(.56), z + .06]); k.at(x < 0 ? LAMP : D, DRUM, x < 0 ? '#ffd08a' : '#0c0e0f', [x, at(.56), z + .03], [.72, .05, .72], [PI / 2, 0, 0]); }
      const A = [1.5, at(.2), z + .3]; k.beam(D, dark, [1.5, at(.56), z + .1], [A[0], A[1] + .55, A[2]], .1, .1, ROD); k.beam(D, dark, [A[0], A[1] + .6, A[2]], [A[0], A[1] - .8, A[2]], .15, .15, ROD); k.beam(D, dark, [A[0] - .45, A[1] + .4, A[2]], [A[0] + .45, A[1] + .4, A[2]], .1, .1, ROD); for (const e of [-1, 1]) { k.beam(D, dark, [A[0], A[1] - .8, A[2]], [A[0] + e * .6, A[1] - .35, A[2] + .05], .15, .15, ROD); k.at(D, CONE, dark, [A[0] + e * .64, A[1] - .2, A[2] + .06], [.3, .42, .12], [0, 0, -e * .5]); } }
    // ---- the wheelhouse, askew on the deck, its windows lit from inside
    { const x = -1.2, z = -3.4, y = shape(z).hi - .1; k.at(M, BOX, '#b9b2a0', [x, y + 1.25, z], [3, 2.6, 2.6], [.1, .12, -.06]); k.at(M, BOX, dark, [x + .05, y + 2.62, z + .1], [3.7, .16, 3.3], [.1, .12, -.06]); k.at(M, BOX, paint, [x, y + .45, z], [3.06, .7, 2.66], [.1, .12, -.06]);
      for (let i = 0; i < 4; i++) k.at(i === 1 ? D : LAMP, BOX, i === 1 ? '#14181a' : '#ffd08a', [x - 1.08 + i * .73, y + 1.62 - .06 * i + .06, z + 1.36 + .1 - i * .085], [.58, .72, .05], [.1, .12, -.06]);
      for (let i = 0; i < 3; i++) k.at(i === 2 ? D : LAMP, BOX, i === 2 ? '#14181a' : '#ffd08a', [x - 1.5, y + 1.68, z - .75 + i * .78], [.05, .72, .58], [.1, .12, -.06]);
      k.beam(M, dark, [x + .9, y + 2.6, z - .6], [x + 1.2, y + 5.6, z - .9], .62, .62, DRUM); k.at(M, DRUM, plate, [x + 1.2, y + 5.6, z - .9], [.8, .3, .8]); k.beam(D, steel, [x - .8, y + 2.6, z], [x - 1.05, y + 6, z + .1], .09, .09, ROD); k.beam(D, steel, [x - 1.75, y + 4.9, z], [x - .2, y + 4.8, z + .1], .06, .06, ROD);
      k.beam(D, dark, [x - 1.1, y + 2.7, z + 1.4], [x - 1.1, y + 3.3, z + 1.4], .12, .12, ROD); k.at(D, DRUM, '#3c4144', [x - 1.1, y + 3.55, z + 1.5], [.8, .6, .8], [PI / 2 - .15, 0, .25]); k.at(LAMP, DRUM, '#fff0cc', [x - 1.17, y + 3.6, z + 1.82], [.7, .04, .7], [PI / 2 - .15, 0, .25]); }
    // winches and coiled cable on the fore deck
    for (const x of [-2.5, 2.3]) { const y = shape(-.6).hi; k.at(D, DRUM, dark, [x, y + .5, -.6], [.95, 1.3, .95], [0, 0, PI / 2]); for (const s of [-.68, .68]) k.at(M, DRUM, plate, [x + s, y + .5, -.6], [1.4, .1, 1.4], [0, 0, PI / 2]); for (let i = 0; i < 9; i++) k.at(D, DRUM, i % 2 ? '#5d574e' : '#756d60', [x - .52 + i * .13, y + .5, -.6], [1.05, .11, 1.05], [0, 0, PI / 2]); }
    // ---- lattice booms: four chords drawing together, laced with diagonals
    const lattice = (a, b, w0, w1, n) => { const A = V(...a), B = V(...b), d = B.clone().sub(A).normalize(), e = V().crossVectors(d, Math.abs(d.y) > .95 ? V(0, 0, 1) : UP).normalize(), f = V().crossVectors(d, e), P = (i, j) => { const u = i / n, w = (w0 + (w1 - w0) * u) / 2; return A.clone().lerp(B, u).addScaledVector(e, (j === 0 || j === 3 ? -1 : 1) * w).addScaledVector(f, (j < 2 ? -1 : 1) * w).toArray(); };
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { k.beam(M, plate, P(i, j), P(i + 1, j), .17); k.beam(M, dark, P(i, j), P(i + 1, (j + 1) % 4), .08); k.beam(M, hull, P(i + 1, j), P(i + 1, (j + 1) % 4), .09); } };
    const joint = (p, r, w) => { k.at(D, DRUM, dark, p, [r * 2, w, r * 2], [0, 0, PI / 2]); k.at(M, DRUM, paint, p, [r * 1.5, w + .16, r * 1.5], [0, 0, PI / 2]); k.at(D, DRUM, steel, p, [r * .6, w + .34, r * .6], [0, 0, PI / 2]); };
    // a clamshell grab hanging from p, its jaws `open` radians apart, tipped by (rx, rz)
    const jawG = (() => { const s = new T.Shape(), n = 12; for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * 1.75; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 1.35, Math.sin(a) * 1.35); } for (let i = n; i >= 0; i--) { const a = -PI / 2 + i / n * 1.75; s.lineTo(Math.cos(a) * 1.22, Math.sin(a) * 1.22); } const g = new T.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: false }); g.translate(0, 0, -.95); return g; })();
    const cheekG = (() => { const s = new T.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const a = -PI / 2 + i / 12 * 1.75; s.lineTo(Math.cos(a) * 1.3, Math.sin(a) * 1.3); } const g = new T.ExtrudeGeometry(s, { depth: .09, bevelEnabled: false }); return g; })();
    const grab = (p, open, rx, rz, yaw) => { const O = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, yaw, rz)).setPosition(...p), put = (m, g, c, x, y, z, s, r) => k.put(m, g, c, O.clone().multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(...s))));
      put(M, BOX, paint, 0, -.35, 0, [1, .8, 1.3], [0, 0, 0]); put(D, DRUM, dark, 0, -.8, 0, [.5, 2.2, .5], [PI / 2, 0, 0]);
      for (const s of [1, -1]) { const J = O.clone().multiply(new T.Matrix4().makeTranslation(0, -.8, 0)).multiply(new T.Matrix4().makeRotationY(s < 0 ? PI : 0)).multiply(new T.Matrix4().makeRotationZ(open / 2)), j = (m, g, c, x, y, z, e, r) => k.put(m, g, c, J.clone().multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(...e))));
        j(M, jawG, hull, 0, 0, 0, [1, 1, 1], [0, 0, 0]); for (const z of [-.95, .86]) j(M, cheekG, plate, 0, 0, z, [1, 1, 1], [0, 0, 0]); for (let i = 0; i < 5; i++) j(D, CONE, '#a8a498', .04, -1.5, -.78 + i * .39, [.24, .55, .24], [PI, 0, .15]); j(M, BOX, dark, .75, .5, 0, [.2, 1.1, .3], [0, 0, .5]); }
      return O; };
    // the near boom is raised, its grab caught in Halyard's lines; the far one is planted in the lawn, hauling the hull up
    const shN = [-3.9, 5.4, .4], elN = [-6.4, 9.3, 4.2], wrN = [-6.6, 6.4, 8.1], shF = [3.9, 5.4, .4], elF = [6.6, 7.6, 4.4], wrF = [5.6, 2.1, 7.6];
    lattice(shN, elN, 1.15, .85, 5); lattice(elN, wrN, .85, .5, 5); lattice(shF, elF, 1.15, .85, 5); lattice(elF, wrF, .85, .5, 6);
    for (const [p, r, w] of [[shN, .8, 1.3], [elN, .62, 1.05], [wrN, .36, .7], [shF, .8, 1.3], [elF, .62, 1.05], [wrF, .36, .7]]) joint(p, r, w);
    for (const [a, b] of [[[-2.6, 6.6, -.6], elN], [[2.5, 6.6, -.6], elF]]) for (const o of [-.14, .14]) k.beam(D, '#3a3630', [a[0] + o, a[1], a[2]], [b[0] + o, b[1] + .5, b[2]], .05, .05, ROD);
    const hook = grab(wrN, 1.15, -.35, .22, 1.2); grab(wrF, .55, .12, -.1, 1.45);
    // ---- the bucket ladder: a mouth that never stops, down from the bow into the turf
    const TOP = [0, 4.2, 1.6], END = [0, .35, 7.6], dirL = V(...END).sub(V(...TOP)), lenL = dirL.length(); dirL.normalize(); const nor = V(0, dirL.z, -dirL.y), rail = (x, h, u) => V(...TOP).addScaledVector(dirL, u * lenL).addScaledVector(nor, h).setX(x).toArray();
    for (const x of [-.72, .72]) { k.beam(M, plate, rail(x, .3, -.05), rail(x, .3, 1), .14, .22); k.beam(M, plate, rail(x, -.3, -.05), rail(x, -.3, 1), .14, .22); for (let i = 0; i < 9; i++) k.beam(M, dark, rail(x, i % 2 ? .3 : -.3, i / 9), rail(x, i % 2 ? -.3 : .3, (i + 1) / 9), .08); }
    for (const u of [0, 1]) { const p = rail(0, 0, u); k.at(D, DRUM, dark, p, [1.15, 1.25, 1.15], [0, 0, PI / 2]); for (const x of [-.7, .7]) k.at(D, DRUM, steel, [x, p[1], p[2]], [1.4, .12, 1.4], [0, 0, PI / 2]); }
    const bucket = (() => { const s = new T.Shape([[-.42, .5], [-.36, .5], [-.26, .06], [.26, .06], [.4, .62], [.47, .6], [.31, 0], [-.31, 0]].map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: 1.16, bevelEnabled: false }); g.translate(0, 0, -.58); g.rotateY(-PI / 2); return g; })(), wall = (() => { const s = new T.Shape([[-.4, .5], [-.3, .02], [.3, .02], [.44, .6]].map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); g.rotateY(-PI / 2); return g; })();
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const u = (i + .3 + (s < 0 ? .5 : 0)) / 9, p = rail(0, s * .56, u), Q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(s, 0, 0), nor.clone().multiplyScalar(s), dirL)), B = new T.Matrix4().compose(V(...p), Q, V(1, 1, 1)); k.put(M, bucket, i % 3 ? hull : plate, B); for (const x of [-.58, .53]) k.put(M, wall, dark, B.clone().multiply(new T.Matrix4().makeTranslation(x + .05, 0, 0))); if (s < 0) for (let j = 0; j < 3; j++) k.at(GREEN, DOT, ['#4b3b2a', '#5c4a34'][j % 2], [p[0] - .3 + j * .3, p[1] - .3, p[2] + .1], [.42, .3, .4]); }
    // ---- weed hanging from everything that was under water, and the river still running off it
    const strand = (p, l) => { let a = p; const n = 5, sx = (q() - .5) * .12, sz = (q() - .5) * .12 + .05; for (let i = 0; i < n; i++) { const b = [a[0] + sx, a[1] - l / n, a[2] + sz]; k.beam(GREEN, ['#4a5a2a', '#39482a', '#66702f'][q() * 3 | 0], a, b, .11 * (1 - i / n * .7), .02); a = b; } };
    for (let i = 0; i < 150; i++) { const z = -8.5 + q() * 10.5, a = shape(z), s = q() < .75 ? -1 : 1, h = [.66, 1, .34][q() * 3 | 0]; strand([s * (a.w + .12), a.lo + (a.hi - a.lo) * h, z], .5 + q() * 1.5); }
    for (const [a, b] of [[shN, elN], [elN, wrN], [shF, elF], [elF, wrF]]) for (let i = 0; i < 14; i++) { const u = q(); strand(a.map((v, j) => v + (b[j] - v) * u + (j === 1 ? -.3 : (q() - .5) * .5)), .4 + q() * 1.3); }
    k.finish(G, 'The Dredge');
    { const n = W.lite ? 2500 : 9000, P = []; for (let i = 0; i < n; i++) { const boom = q() < .45, u = q(), [a, b] = boom ? [elN, wrN] : [[-4.3, shape(-9).lo + 2, -9], [-4.3, shape(1).lo + 1.4, 1]], j = Math.floor(q() * 26) / 26, s = a.map((v, e) => v + (b[e] - v) * j), f = u * u * (s[1] + .8); P.push(s[0] + (q() - .5) * .16 * (1 + u * 2), Math.max(boom ? .05 : -.8, s[1] - f), s[2] + (q() - .5) * .16 * (1 + u * 2)); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const o = new T.Points(g, new T.PointsMaterial({ map: K.dotTex, color: '#eef4f5', size: .05, transparent: true, opacity: .55, depthWrite: false })); o.name = 'Run-off'; G.add(o); }
    // her lines, hitched round the boom above the grab
    { const rope = new T.MeshStandardMaterial({ color: '#e9dcc0', roughness: .8 }), a = V(...elN), b = V(...wrN), d = b.clone().sub(a).normalize(), Q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), d); for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.TorusGeometry(.47 - i * .008, .032, 6, 26), rope); m.position.copy(a.clone().lerp(b, .8 + i * .015)); m.quaternion.copy(Q); m.rotateX((i % 3 - 1) * .07); m.castShadow = true; m.name = 'Line'; G.add(m); } }
    G.updateMatrixWorld(true); const wp = p => V(...p).applyMatrix4(G.matrixWorld).toArray();
    return { group: G, wp, hook: [[wp([-6.95, 7.25, 7.45]), wp([-7.36, 6.55, 9.36])], [wp([-6.4, 7.35, 7.5]), wp([-7.06, 6.55, 9.5])]], end: wp(END), planted: wp([5.6, 0, 7.8]) };
  }

  // Halyard, heels dug in, hauling. at: [x, z]; to: the point she pulls against.
  function halyard(S, W, at, to) {
    const y = W.ground(...at), ry = Math.atan2(to[0] - at[0], to[2] - at[1]), COAT = '#e0951f', f = CH.figure(S, 'civilian', at[0], at[1], { y, ry, outfit: 'tailored', build: 'female', hair: 'pony', hands: 'grip' }), r = f.rig;
    STK.dress(f, { '#323541': COAT, '#161922': '#24393c', '#e4e0d8': '#2c3b3d', '#513227': '#2b2622' });
    // the haul: hips low and back, one leg braced straight, the other bent under her
    f.rotation.set(-.5, ry, 0, 'YXZ'); f.position.y = y + .1; r.body.position.y = -.1;
    r.legs[0].rotation.x = -.42; r.knees[0].rotation.x = .2; r.feet[0].rotation.x = .1; r.legs[1].rotation.x = -.98; r.knees[1].rotation.x = .92; r.feet[1].rotation.x = -.1;
    r.trunk.rotation.x = .16; r.trunk.rotation.y = -.34; r.head.rotation.x = -.02; r.head.rotation.y = .2;
    r.arms[0].reach(-.02, .5, .56, -1, -1, 0); r.arms[1].reach(.1, .36, .34, 1, -.7, -.4);
    const std = (c, ro = .5, m = 0, x = {}) => new T.MeshStandardMaterial({ color: c, roughness: ro, metalness: m, side: T.DoubleSide, ...x }), coat = std(COAT, .46), band = std('#f2efe2', .35), dark = std('#1f2a2b', .5), copper = std('#b8703a', .32, .8), rope = std('#e9dcc0', .8);
    const add = (p, g, m, x = 0, yy = 0, z = 0, rx = 0, ryy = 0, rz = 0) => { const a = new T.Mesh(g, m); a.position.set(x, yy, z); a.rotation.set(rx, ryy, rz); a.castShadow = a.receiveShadow = true; p.add(a); return a; };
    // the coat's skirts: open at the front, thrown back by the wind and the pull
    { const nu = 34, nv = 10, p = [], ix = [], c = []; const col = new T.Color(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, a = .42 + i / nu * (TAU - .84), s = Math.sin(a), k = Math.cos(a), fl = 1 + v * (.75 + .5 * Math.max(0, -k)), w = Math.sin(a * 7 + v * 2) * .035 * v; p.push((s * .165 + s * w) * fl, .16 - v * .66 + .1 * v * v * Math.max(0, -k), (k * .125 + k * w) * fl - v * v * (.2 + .2 * Math.max(0, -k))); col.set(v > .82 && v < .92 ? '#f2efe2' : COAT); c.push(col.r, col.g, col.b); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); add(r.trunk, g, std('#ffffff', .46, 0, { vertexColors: true })); }
    // sou'wester: a round crown and a brim long at the back; a high collar
    { const g = new T.LatheGeometry([[0, .165], [.06, .16], [.1, .13], [.122, .07], [.126, .03], [.15, .015], [.2, -.015], [.202, -.022], [.15, .006]].map(p => new T.Vector2(...p)), 28), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), d = Math.hypot(x, z); if (d > .13) { const b = Math.max(0, -z / d); P.setZ(i, z * (1 + b * .45)); P.setY(i, P.getY(i) - b * b * (d - .13) * 1.1); } } g.computeVertexNormals(); add(r.head, g, coat, 0, .085, -.005, -.08); add(r.head, new T.TorusGeometry(.126, .011, 6, 28), band, 0, .118, -.005, PI / 2 - .08);
      add(r.trunk, new T.CylinderGeometry(.105, .125, .1, 20, 1, true, .5, TAU - 1), coat, 0, .6, -.012, -.1); }
    // harness, and a reel of line on each hip
    add(r.trunk, new T.TorusGeometry(.155, .02, 6, 28).scale(1, .8, 1.6), dark, 0, .13, 0, PI / 2);
    for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * .215, .1, -.01); g.rotation.z = PI / 2; r.trunk.add(g); add(g, new T.CylinderGeometry(.075, .075, .07, 18), rope); for (const e of [-.045, .045]) add(g, new T.CylinderGeometry(.115, .115, .012, 22), copper, 0, e, 0); add(g, new T.CylinderGeometry(.02, .02, .13, 8), dark); }
    f.updateMatrixWorld(true); { const b = new T.Box3(); r.feet.forEach(e => b.expandByObject(e)); f.position.y += y - .035 - b.min.y; }
    f.updateMatrixWorld(true); const wp = (j, p = [0, 0, 0]) => V(...p).applyMatrix4(j.matrixWorld);
    return { fig: f, hands: [wp(r.arms[0].hand, [0, -.05, 0]), wp(r.arms[1].hand, [0, -.05, 0])], reel: wp(r.trunk, [.2, .1, .05]), rope };
  }

  // Ropes through points, taut (sag 0) or slack.
  function line(S, pts, mat, sag = 0, r = .012) { const P = []; pts.forEach((p, i) => { const a = p.isVector3 ? p : V(...p); if (i && sag) { const b = P[P.length - 1]; P.push(a.clone().lerp(b, .5).add(V(0, -sag, 0))); } P.push(a); }); const c = sag ? new T.CatmullRomCurve3(P) : (() => { const q = new T.CurvePath(); for (let i = 0; i + 1 < P.length; i++) q.add(new T.LineCurve3(P[i], P[i + 1])); return q; })(); const m = new T.Mesh(new T.TubeGeometry(c, sag ? 40 : Math.max(2, (P.length - 1) * 6), r, 6), mat); m.castShadow = true; m.name = 'Line'; S.add(m); return m; }

  K.dc.cast = { dredge, halyard, line };
})();
