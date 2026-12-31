// 616 | What is left on Morag (scenes/morag.js): broken pillars, walls, the temple's front and the hall inside it. Shapes only, in rock of the land's own colours.
//
//   MORAG_RUINS.heap()               collects pieces: .add(geometry, { x, y, z, ry, rx, rz, s: number or [x, y, z] })   .geometry() -> all of them as one
//   MORAG_RUINS.block(w, h, d, o)    a hewn stone with worn, uneven corners, origin at the middle of its foot. o: { seed, taper, chip, line }
//   MORAG_RUINS.pillar(h, r, o)      a pillar of six sides, thinner to its head. o: { seed, broken: 0..1 }
//   MORAG_RUINS.front(heap, o)       the temple's front, at the origin, facing +z: steps, two leaning piers, the lintel, the dark way in
//   MORAG_RUINS.hall(heap, o)        the hall: floor from z = 0 to -LONG, the way in at z = 0, a round floor with a low stand at its far end
//
// SOURCED: a dank ruin of a thriving civilization, with sopping caves and a river under the ground; the temple's inside was made from the same moved rock
// structures as the land outside, seen from many angles (docs/guardians-2014.md). JUDGED: every form and size here. No source found describes the
// temple's plan, its front, its vault or what held the Orb, so masonry is plain and carries no signs or figures, and the holder is an empty slot.
window.MORAG_RUINS = (() => {
  'use strict';
  const T = THREE, L = MORAG_LAND, { PI, sin, cos, max, min } = Math, TAU = PI * 2, LONG = 58, WIDE = 11;
  const rnd = s => K.rng(s * 911 + 3);
  function heap() {
    const list = []; let n = 0;
    return {
      get size() { return n; },
      add(g, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = {}) { const k = Array.isArray(s) ? s : [s, s, s]; list.push([g, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(...k))]); n += g.attributes.position.count; return this; },
      geometry() {
        const p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3), v = new T.Vector3(), m = new T.Matrix3(); let o = 0;
        for (const [g, M] of list) { const P = g.attributes.position, Q = g.attributes.normal; m.getNormalMatrix(M); c.set(g.attributes.color.array, o * 3); for (let i = 0; i < P.count; i++, o++) { v.fromBufferAttribute(P, i).applyMatrix4(M).toArray(p, o * 3); v.fromBufferAttribute(Q, i).applyMatrix3(m).normalize().toArray(q, o * 3); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
      },
    };
  }
  // A stone as a net of points on six faces, each pushed a little in, corners the most.
  function block(w, h, d, { seed = 1, taper = 0, chip = .5, line = 1.2 } = {}) {
    const N = [w, h, d].map(v => max(1, min(6, Math.round(v / 1.6)))), P = [], I = [], amp = chip * min(w, h, d) * .16, near = (a, b) => 1 - Math.abs(a * 2 - 1) < b;
    const pt = (u, v, t) => { const edge = [u, v, t].filter(a => near(a, .02)).length, k = amp * (edge > 1 ? 1 : .35), r = i => (L.noise(u * w * .9 + i * 7 + seed, v * h * .9 + t * d * .8 + seed * 3, seed + i) - .5) * 2, s = 1 - taper * v; return [(u - .5) * w * s + r(1) * k - (u - .5) * k * (edge > 1 ? 1.2 : 0), v * h + (v > .02 ? r(2) * k * .8 : 0), (t - .5) * d * s + r(3) * k - (t - .5) * k * (edge > 1 ? 1.2 : 0)]; };
    const side = (a, b, f) => { const o = P.length; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) P.push(f(i / a, j / b)); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = o + j * (a + 1) + i; I.push(q, q + 1, q + a + 1, q + 1, q + a + 2, q + a + 1); } };
    side(N[0], N[1], (u, v) => pt(u, v, 1)); side(N[0], N[1], (u, v) => pt(1 - u, v, 0)); side(N[2], N[1], (u, v) => pt(1, v, 1 - u)); side(N[2], N[1], (u, v) => pt(0, v, u)); side(N[0], N[2], (u, v) => pt(u, 1, 1 - v)); side(N[0], N[2], (u, v) => pt(u, 0, v));
    return L.faceted(P, I, seed, 1, line);
  }
  function pillar(h, r, { seed = 1, broken = 0, line = 1.4 } = {}) {
    const n = 6, m = max(2, Math.round(h / 1.8)), P = [], I = [], R = rnd(seed), a0 = R() * TAU, slope = broken * r * 1.6;
    for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const v = j / m, a = a0 + i / n * TAU, k = r * (1.18 - .34 * v) * (v < .12 ? 1.18 : 1) * (.93 + .14 * L.noise(i * 1.7 + seed, j * .8, seed)); P.push([cos(a) * k, v * h + (j === m ? cos(a - a0) * slope + (R() - .5) * slope : 0), sin(a) * k]); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = j * n + i, b = j * n + k; I.push(a, a + n, b, b, a + n, b + n); }
    P.push([0, h + (R() - .5) * slope * .5, 0]); for (let i = 0; i < n; i++) I.push(m * n + i, P.length - 1, m * n + (i + 1) % n);
    return L.faceted(P, I, seed, 1, line);
  }
  // Stones laid in courses, each a little out of line; `gone` (0 to 1) of the upper ones have fallen
  function wall(B, { x = 0, y = 0, z = 0, ry = 0, w = 12, h = 6, d = 1.6, gone = .3, seed = 1 }) {
    const R = rnd(seed), course = 1.5; for (let j = 0; j * course < h; j++) for (let u = -w / 2 + (j % 2) * 1.1; u < w / 2; ) { const l = 2 + R() * 1.8; if (R() > gone * 1.6 * (j * course / h) * (1.2 - .5 * cos(u / w * 5 + seed))) { const c = cos(ry), s = sin(ry), a = u + l / 2; B.add(block(l * .985, course * .985, d * (.92 + .16 * R()), { seed: seed + j * 31 + (u * 7 | 0), chip: .5 }), { x: x + a * c, y: y + j * course, z: z - a * s, ry: ry + (R() - .5) * .04, rz: (R() - .5) * .015 }); } u += l; }
  }
  function front(B, { seed = 5 } = {}) {
    const R = rnd(seed);
    for (let i = 0; i < 7; i++) B.add(block(34 - i * 2.2, .62, 3, { seed: seed + i, chip: .7 }), { y: -.35 + i * .55, z: 15 - i * 1.7 });
    for (const s of [-1, 1]) {
      B.add(block(8.5, 27, 9, { seed: seed + 20 + s, taper: .34, chip: .9, line: 3 }), { x: s * 9.8, y: 2.6, z: 1, rz: s * .075 });
      B.add(block(9, 17, 8, { seed: seed + 24 + s, taper: .4, chip: 1, line: 3 }), { x: s * 17.6, y: 0, z: -.5, rz: s * .12, ry: s * .16 });
      B.add(block(7, 9, 7, { seed: seed + 28 + s, taper: .45, chip: 1, line: 3 }), { x: s * 24.6, y: -.4, z: .6, rz: s * .2, ry: s * .3 });
      for (let i = 0; i < 3; i++) B.add(pillar(s > 0 && i === 1 ? 5 : 13 - i * 2.4 * (s > 0 ? 1 : .5), 1.3, { seed: seed + 40 + i * 3 + s, broken: s > 0 ? .8 : .25 }), { x: s * (8.6 + i * 1.5), y: .1, z: 19 + i * 8.5, rz: (R() - .5) * .08 });
    }
    B.add(block(20, 5.6, 8, { seed: seed + 60, chip: 1 }), { x: .5, y: 24.6, z: 1.2, rz: .035 }); B.add(block(13, 4, 6.5, { seed: seed + 61, chip: 1.1, taper: .3 }), { x: -1.6, y: 29.9, z: .6, rz: -.05 });
    // a pillar that has come down across the forecourt, in drums
    for (let i = 0; i < 4; i++) B.add(pillar(2.8, 1.25, { seed: seed + 70 + i, broken: .4 }), { x: 9 + i * 3.3, y: 1, z: 25 + i * 1.5 + R(), rx: PI / 2, ry: 1.2 + (R() - .5) * .3 });
  }
  // The hall: rock left standing as columns to both sides, a water channel along each wall, the ceiling broken open over the round floor at the end
  function hall(B, { seed = 9 } = {}) {
    const R = rnd(seed), fang = (i, x, y, z, s, up, ry) => B.add(L.fang(seed * 10 + i, { tall: 1, planes: 9, lean: .1, fine: 7, size: s[0], line: 1.2 }), { x, y, z, ry, rx: up ? 0 : PI, s });
    for (let z = 0; z > -LONG; z -= 4.2) for (let x = -5.2; x < 5.3; x += 2.6) B.add(block(2.52, .5, 4.1, { seed: seed + (x * 3 | 0) - (z * 5 | 0), chip: .5, line: .7 }), { x: x + ((z / 4.2 | 0) % 2) * .5, y: -.5 - (R() < .12 ? .14 : 0) + R() * .03, z: z - 2, ry: (R() - .5) * .01 });
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) {   // the walls: rock leaning in, one mass behind another
      const z = 3 - i * 4.9; fang(i * 4 + s + 1, s * (WIDE + 3 + 2 * R()), -3, z, [4.2 + R() * 1.6, 21 + R() * 5, 4.4], true, R() * 6); fang(i * 4 + s + 101, s * (WIDE + .5 + R() * 1.5), 25.5, z + 2, [4.6, 12 + R() * 7, 4.6], false, R() * 6);
      if (i % 2 === 0 && i > 0 && i < 11) { B.add(pillar(15.5, 1.55, { seed: seed + i * 7 + s, broken: 0, line: 1 }), { x: s * 6.7, y: -.6, z }); B.add(block(4.4, 1.5, 4.4, { seed: seed + i * 9 + s, taper: -.3, chip: .8 }), { x: s * 6.7, y: 14.8, z }); }
    }
    for (let i = 0; i < 13; i++) for (const x of [-6, 0, 6]) if (!(i > 8 && x === 0)) fang(200 + i * 3 + x, x + R() * 2, 24.5, 1 - i * 4.8, [4.6, 5 + R() * 7, 4.4], false, R() * 6);
    for (let i = 0; i < 9; i++) { const a = PI + (i / 8 - .5) * 2.7; fang(300 + i, sin(a) * 15, -3, -LONG - 2 + cos(a) * 13, [5, 25, 5], true, R() * 6); }
    for (let i = 0; i < 3; i++) B.add(L.faceted(...disc(8.4 - i * 1.5, .34, 14, seed + i), seed + i, 1, .5), { y: i * .34 - .02, z: -LONG + 4 });
    for (let i = 0; i < 26; i++) { const s = R() < .5 ? -1 : 1; B.add(block(.5 + R(), .3 + R() * .7, .5 + R() * .8, { seed: seed + 500 + i, chip: 1 }), { x: s * (3.6 + R() * 5), y: -.12, z: -R() * LONG, ry: R() * 6, rz: (R() - .5) * .5 }); }
  }
  function disc(r, h, n, s) { const P = [], I = []; for (const y of [0, h]) for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r * (.985 + .03 * L.noise(i, s, s)); P.push([cos(a) * k, y, sin(a) * k]); } P.push([0, h, 0]); for (let i = 0; i < n; i++) { const k = (i + 1) % n; I.push(i, i + n, k, k, i + n, k + n, i + n, 2 * n, k + n); } return [P, I]; }
  return { heap, block, pillar, wall, front, hall, LONG, WIDE };
})();
