// 616 | What a fight does to the ground: craters, furrows, wheel ruts, torn turf, scorch marks, clods and earth in the air.
//
//   const I = IMPACTS.field({ seed, soil, clay, turf })      a list of marks. Nothing is drawn until the ground asks for it
//     I.crater({ x, z, r, depth, lip, flaps, clods, dir })   a hole with a raised rim, turf peeled back round it and earth thrown out.
//                                                            r: to the top of the rim. dir: [x, z], where most of the earth went
//     I.gouge({ points: [[x, z], ...], w, depth, heap })     a furrow ploughed by something that slid, with a heap at its last point
//     I.ruts({ points, track, w, depth })                    the two lines a heavy vehicle leaves; track: from wheel to wheel
//     I.tear({ x, z, r, ry, stretch })                       turf scraped off, no depth
//     I.scorch({ x, z, r, power })                           burnt grass and soot. power: 0 to 1
//     I.clods({ x, z, r, n, size, dir })                     loose earth and sods lying about
//     I.burst({ at: [x, y, z], dir: [x, y, z], size, n, dust })   earth in the air, as it hangs in one frame
//   What the ground needs, for a scene that draws its own:
//     I.lift(x, z)         metres to add to the height there
//     I.bare(x, z)         0 to 1: how much of the grass is gone (no blades there)
//     I.paint(g, m)        the marks on two canvases already scaled to metres: g in colour, m as a mask (red bare earth, green soot)
//     I.finish(S, { ground: (x, z) => y, wind, own })        flaps, clods, bursts. ground: with the marks in it. own: called with each
//                          texture made here, for whoever frees them
//   For a scene whose ground is already there and stays flat (a street, a square):
//     I.finish(S, { ground, sheet: { y, cell } })            also lays the marks on it as a sheet of their own, lifted so that no hole
//                          goes under the ground: a crater is then a ring of broken ground with a shallow floor
//
// Draws: clods one, sods one, flaps one, dust one, and the sheet one. All marks are seeded: the same field gives the same ground.
// Fire, smoke columns and explosions are RUIN (core/destruction.js), a shock ring in a road is EFFECTS.shock (core/effects-ground.js).
window.IMPACTS = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, floor, ceil, sqrt, exp, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
  const noise = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const rough = (x, y) => noise(x, y) * .6 + noise(x * 2.7 + 9, y * 2.7) * .28 + noise(x * 6.1, y * 6.1 + 4) * .12;

  // the nearest point of a line: distance, how far along it (0 to 1), which side
  function along(P, x, z) {
    let best = [1e9, 0, 1], run = 0; const L = P.len || (P.len = P.slice(1).reduce((s, p, i) => s + hypot(p[0] - P[i][0], p[1] - P[i][1]), 0));
    for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1e-9, t = clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1), d = hypot(x - ax - dx * t, z - az - dz * t); if (d < best[0]) best = [d, (run + t * sqrt(l)) / L, (x - ax) * dz - (z - az) * dx > 0 ? 1 : -1]; run += sqrt(l); }
    return best;
  }
  // a line drawn through its points, and one that runs beside it
  function smooth(P, step = .4) { if (P.length < 3) return P.map(p => [...p]); const c = new T.CatmullRomCurve3(P.map(p => V(p[0], 0, p[1]))), n = max(2, ceil(c.getLength() / step)); return c.getSpacedPoints(n).map(p => [p.x, p.z]); }
  const beside = (P, d) => P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });

  function lump(seed, flat) {                          // a clod: a ball of earth knocked out of round
    const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + .5 * hash(x * 3.1 + y * 5.7 + seed, z * 4.3 - y * 2.1); p.setXYZ(i, x * k, y * k * flat, z * k); } g.computeVertexNormals();
    const N = g.attributes.normal, C = []; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), q = V(N.getX(i), N.getY(i), N.getZ(i)).addScaledVector(v.clone().normalize(), 1.5).normalize(), d = .55 + .65 * hash(v.x * 7 + seed, v.y * 5 + v.z * 9); N.setXYZ(i, q.x, q.y, q.z); C.push(d, d, d); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  function sod() {                                     // a torn piece of lawn: grass on top, roots and earth below
    const n = 9, P = [], C = [], top = [], mid = [], low = [], green = [new T.Color('#4a5c2c'), new T.Color('#36451f')], earth = [new T.Color('#4b3624'), new T.Color('#2f2218')];
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, r = .8 + .4 * hash(i, 3); top.push([cos(a) * r, .2 + .07 * hash(i, 5), sin(a) * r]); mid.push([cos(a) * r * 1.03, .06, sin(a) * r * 1.03]); low.push([cos(a) * r * .72, -.24 - .16 * hash(i, 8), sin(a) * r * .72]); }
    const tri = (a, b, c, k) => { P.push(...a, ...b, ...c); for (const q of [a, b, c]) { const e = k[0].clone().lerp(k[1], hash(q[0] * 9, q[2] * 7)); C.push(e.r, e.g, e.b); } };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri([0, .26, 0], top[j], top[i], green); tri(top[i], top[j], mid[j], [green[1], earth[0]]); tri(top[i], mid[j], mid[i], [green[1], earth[0]]); tri(mid[i], mid[j], low[j], earth); tri(mid[i], low[j], low[i], earth); tri([0, -.34, 0], low[i], low[j], earth); }
    for (let i = 0; i < 26; i++) { const a = hash(i, 1) * 6.28, r = sqrt(hash(i, 2)) * .85, x = cos(a) * r, z = sin(a) * r, b = hash(i, 4) * 6.28, h = .16 + .2 * hash(i, 6); tri([x - cos(b) * .035, .2, z - sin(b) * .035], [x + cos(b) * .035, .2, z + sin(b) * .035], [x + cos(a) * .16, .22 + h, z + sin(a) * .16], green); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
  }
  let shapes = null; const kept = () => shapes || (shapes = { clod: K.shared(lump(1, .8)), grit: K.shared(lump(5, 1)), sod: K.shared(sod()) });

  // soft puffs that face the camera, in one draw: [x, y, z, size, shade, alpha, seed]. Light from above and one side.
  function puffs(S, list, col, own) {
    const n = list.length, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(p => p.slice(0, 4))), 4)); g.setAttribute('iQ', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(p => p.slice(4, 7))), 3));
    const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const e = c.getContext('2d'), im = e.createImageData(N, N); for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const u = x / N * 2 - 1, v = y / N * 2 - 1, d = hypot(u, v), q = rough(x / 17, y / 17), a = clamp((1 - d) * 1.7 - (1 - q) * .95, 0, 1), s = .62 + .5 * q - v * .18; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * min(1, s); im.data[i + 3] = 255 * a * a * (3 - 2 * a); } e.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c); if (own) own(t);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { map: { value: null }, col: { value: new T.Color(col) } }]),
      vertexShader: `attribute vec4 iP; attribute vec3 iQ; varying vec2 vU; varying vec2 vQ;\n#include <fog_pars_vertex>\nvoid main(){ float s = sin(iQ.z), c = cos(iQ.z); vU = mat2(c, -s, s, c) * position.xy * .5 + .5; vQ = iQ.xy; vec4 mvPosition = viewMatrix * vec4(iP.xyz, 1.); mvPosition.xy += position.xy * iP.w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `uniform sampler2D map; uniform vec3 col; varying vec2 vU; varying vec2 vQ;\n#include <common>\n#include <fog_pars_fragment>\nvoid main(){ vec4 t = texture2D(map, vU); if (t.a < .004) discard; gl_FragColor = vec4(col * t.r * vQ.x, t.a * vQ.y);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n#include <fog_fragment>\n}` });
    m.uniforms.map.value = t; const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.name = 'Dust'; S.add(o); return o;
  }

  function field(o = {}) {
    const seed = o.seed || 1, soil = o.soil || '#4d3826', clay = o.clay || '#604932', turf = o.turf || '#465829', marks = [], loose = [], flaps = [], air = [], dust = [];
    const box = (x, z, r) => [x - r, z - r, x + r, z + r], rim = (m, a) => m.r * (.84 + .34 * rough(cos(a) * 1.7 + m.k, sin(a) * 1.7 - m.k));
    const around = P => { const X = P.map(p => p[0]), Z = P.map(p => p[1]); return [min(...X), min(...Z), max(...X), max(...Z)]; }, wide = (b, d) => [b[0] - d, b[1] - d, b[2] + d, b[3] + d];
    const I = {
      seed, marks,
      crater(c) {
        const m = { kind: 'crater', depth: c.r * .34, lip: c.r * .12, k: seed + marks.length * 7.3, ...c }; m.b = box(c.x, c.z, c.r * 1.9); marks.push(m); const R = K.rng(seed * 31 + marks.length * 17), n = c.flaps ?? Math.round(8 + c.r * 9), d = c.dir ? atan2(c.dir[1], c.dir[0]) : null;
        for (let i = 0; i < n; i++) flaps.push({ m, a: (i + R() * 1.6) / n * 2 * PI, w: .08 + .18 * R(), l: .1 + .26 * R() * R() + .1 * R(), up: R(), s: R() * 99 });
        I.clods({ x: c.x, z: c.z, r: c.r * 2.3, n: c.clods ?? Math.round(50 * c.r), from: c.r * .95, size: .045 + c.r * .02, dir: d == null ? null : [cos(d), sin(d)] }); return I;
      },
      gouge(g) {
        const P = smooth(g.points), m = { kind: 'gouge', w: 1, depth: .3, heap: .45, k: seed + marks.length * 5.1, ...g, P }; m.b = wide(around(P), m.w * 1.6 + 1); marks.push(m); const n = P.length, e = P[n - 1], q = P[max(0, n - 4)], l = hypot(e[0] - q[0], e[1] - q[1]) || 1;
        I.clods({ x: e[0], z: e[1], r: m.w * 2.4, n: Math.round(80 * m.w), from: m.w * .2, size: .062 * m.w, dir: [(e[0] - q[0]) / l, (e[1] - q[1]) / l] });
        const R = K.rng(seed * 13 + marks.length); for (let i = 0; i < P.len * 9 || i < n * 3; i++) { const j = floor(R() * (n - 1)), s = R() < .5 ? 1 : -1, p = beside(P, s * m.w * (.62 + .7 * R()))[j]; loose.push([p[0], p[1], (.035 + .09 * R() * R()) * min(1.4, m.w), R(), R() < .22]); if (i > 400) break; } return I;
      },
      ruts(g) { const P = smooth(g.points, .8), t = (g.track || 1.82) / 2; for (const s of [-1, 1]) { const Q = beside(P, s * t), m = { kind: 'gouge', w: .36, depth: .09, heap: 0, tread: 1, k: seed + marks.length * 3.7, ...g, P: Q }; m.b = wide(around(Q), 1); marks.push(m); } return I; },
      tear(t) { const m = { kind: 'tear', r: 1, stretch: 1, ry: 0, k: seed + marks.length * 2.9, ...t }; m.b = box(t.x, t.z, m.r * max(1, m.stretch) * 1.4); marks.push(m); return I; },
      scorch(t) { const m = { kind: 'scorch', r: 1.5, power: .85, k: seed + marks.length * 4.1, ...t }; m.b = box(t.x, t.z, m.r * 1.6); marks.push(m); return I; },
      clods({ x, z, r, n = 40, from = 0, size = .1, dir }) { const R = K.rng(seed * 7 + loose.length + 3), a0 = dir ? atan2(dir[1], dir[0]) : 0; for (let i = 0; i < n; i++) { const a = dir ? a0 + (R() + R() - 1) * 1.7 : R() * 2 * PI, d = from + (r - from) * R() * R(); loose.push([x + cos(a) * d, z + sin(a) * d, size * (.35 + 1.5 * R() * R()) * (1 - .4 * d / r), R(), R() < .3]); } return I; },
      burst({ at, dir = [0, 1, 0], size = 2, n = 90, dust: q = 1, spread = .5 }) {
        const R = K.rng(seed * 11 + air.length + 5), D = V(...dir).normalize(), A = V(-D.z, 0, D.x); if (A.lengthSq() < .01) A.set(1, 0, 0); A.normalize(); const B = D.clone().cross(A);
        for (let i = 0; i < n; i++) { const a = R() * 2 * PI, u = sqrt(R()) * spread, f = R(), v = size * (.25 + 1.05 * sqrt(f)), p = V(...at).addScaledVector(D, v * (1 - u * .35)).addScaledVector(A, cos(a) * u * v).addScaledVector(B, sin(a) * u * v); p.y -= size * .16 * f * f; air.push([p.x, p.y, p.z, size * (.012 + .05 * R() * R()), R(), R() < .16, D.clone().addScaledVector(A, cos(a) * u).addScaledVector(B, sin(a) * u)]); }
        for (let i = 0; i < 26 * q; i++) { const f = R(), a = R() * 2 * PI, u = R() * spread * .9, v = size * (.05 + .95 * f), p = V(...at).addScaledVector(D, v).addScaledVector(A, cos(a) * u * v).addScaledVector(B, sin(a) * u * v); dust.push([p.x, max(at[1] + .1, p.y), p.z, size * (.16 + .3 * f), .8 + .35 * R(), (.5 - .34 * f) * min(1, q), R() * 6.28]); } return I;
      },
      dust(list) { dust.push(...list); return I; },

      lift(x, z) {
        let y = 0;
        for (const m of marks) { const b = m.b; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue;
          if (m.kind === 'crater') { const d = hypot(x - m.x, z - m.z), r = rim(m, atan2(z - m.z, x - m.x)), u = d / r, n = rough(x * 2.3 + m.k, z * 2.3) - .5; if (u < 1.85) y += u < .8 ? -m.depth * (1 - (u / .8) ** 2) * (1 + n * .35) + n * .16 * m.depth * u : 0; y += m.lip * exp(-(((u - 1) / .2) ** 2)) * (.7 + n * 1.5) + m.lip * .22 * (u > 1 && u < 1.85 ? (1.85 - u) * (.4 + n) : 0); }
          else if (m.kind === 'gouge') { const [d, t] = along(m.P, x, z), n = rough(x * 2.9 + m.k, z * 2.9) - .5, u = d / (m.w / 2) * (1 + n * .28); if (u > 3) continue; const k = m.tread ? ss(0, .04, t) * ss(1, .96, t) : ss(0, .12, t); if (u < 1) y -= m.depth * k * (1 - u * u) * (1 + n * .4) * (m.tread ? .8 + .2 * sin(t * m.P.len * 26) : 1); y += m.depth * (m.tread ? .3 : .5) * k * exp(-(((u - 1.3) / .32) ** 2)) * (.7 + n);
            if (m.heap) { const e = m.P[m.P.length - 1], q = hypot(x - e[0], z - e[1]) / (m.w * .95); if (q < 1.8) y += m.heap * m.w * exp(-q * q * 1.6) * (.8 + n * 1.2) + (u < 1 && t > .93 ? m.depth * ss(.93, 1, t) : 0); } }
          else if (m.kind === 'tear') { const n = I.scrape(m, x, z); y -= .035 * n; }
        } return y;
      },
      scrape(m, x, z) { const c = cos(m.ry), s = sin(m.ry), dx = x - m.x, dz = z - m.z, u = (dx * c - dz * s) / m.stretch, v = dx * s + dz * c, d = hypot(u, v) / m.r; return 1 - ss(.62, .9, d + (rough(x * 3 + m.k, z * 3) - .5) * .9); },
      bare(x, z) {
        let v = 0;
        for (const m of marks) { const b = m.b; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; let q = 0;
          if (m.kind === 'crater') { const u = hypot(x - m.x, z - m.z) / rim(m, atan2(z - m.z, x - m.x)); q = 1 - ss(.98, 1.32, u + (rough(x * 4 + m.k, z * 4) - .5) * .7); }
          else if (m.kind === 'gouge') { const [d, t] = along(m.P, x, z), u = d / (m.w / 2); q = (1 - ss(.95, m.tread ? 1.3 : 1.7, u + (rough(x * 4 + m.k, z * 4) - .5) * .8)) * (m.tread ? .85 : ss(-.02, .06, t)); if (m.heap) { const e = m.P[m.P.length - 1]; q = max(q, 1 - ss(.8, 1.3, hypot(x - e[0], z - e[1]) / m.w)); } }
          else if (m.kind === 'tear') q = I.scrape(m, x, z);
          else q = .9 * (1 - ss(.5, 1.1, hypot(x - m.x, z - m.z) / m.r + (rough(x * 2 + m.k, z * 2) - .5) * .6)); v = max(v, q); } return v;
      },
      // Drawn cell by cell, so that what is painted, what is dug and where the blades stop always agree.
      paint(g, m, res = .05) {
        const raw = h => { const n = parseInt(h.slice(1), 16), q = new T.Color(); q.r = (n >> 16) / 255; q.g = (n >> 8 & 255) / 255; q.b = (n & 255) / 255; return q; }, S0 = raw(soil), S1 = raw(clay), c = new T.Color();   // as a canvas wants them, not turned to linear light
        for (const k of marks) { const b = k.b, q = max(res, min(.12, (b[2] - b[0]) / 260)), w = max(1, ceil((b[2] - b[0]) / q)), h = max(1, ceil((b[3] - b[1]) / q)), A = document.createElement('canvas'), B = document.createElement('canvas'); A.width = B.width = w; A.height = B.height = h; const ga = A.getContext('2d'), gb = B.getContext('2d'), ia = ga.createImageData(w, h), ib = gb.createImageData(w, h);
          for (let j = 0, i = 0; j < h; j++) for (let e = 0; e < w; e++, i += 4) { const x = b[0] + (e + .5) * q, z = b[1] + (j + .5) * q; let v, soot = 0;
            if (k.kind === 'scorch') { const d = hypot(x - k.x, z - k.z) / k.r + (rough(x * 2 + k.k, z * 2) - .5) * .7; soot = v = (1 - ss(.2, 1.25, d)) * k.power; c.r = .15; c.g = .138; c.b = .12; }
            else { const all = marks.splice(0, marks.length, k); v = I.bare(x, z); const y = I.lift(x, z); marks.splice(0, marks.length, ...all); if (v < .01) continue; const n = rough(x * 5 + 3, z * 5), dn = noise(x * 19, z * 19); c.copy(S0).lerp(S1, clamp(.25 + n * .7 + y * 1.2 - .3, 0, 1)).multiplyScalar(.72 + .5 * dn + clamp(y * .5, -.35, .2)); }
            ia.data[i] = 255 * min(1, c.r); ia.data[i + 1] = 255 * min(1, c.g); ia.data[i + 2] = 255 * min(1, c.b); ia.data[i + 3] = 255 * min(1, v * 1.2); ib.data[i] = soot ? 0 : 255; ib.data[i + 1] = soot ? 255 : 0; ib.data[i + 3] = 255 * min(1, v * 1.1); }
          ga.putImageData(ia, 0, 0); gb.putImageData(ib, 0, 0); g.drawImage(A, b[0], b[1], w * q, h * q); if (m) m.drawImage(B, b[0], b[1], w * q, h * q); }
      },
      finish(S, f = {}) {
        const flat = !!f.sheet, base = f.ground || (() => 0), up = flat ? max(0, ...marks.map(m => m.kind === 'crater' ? m.depth * .35 : 0)) : 0, G = flat ? (x, z) => base(x, z) + max(.012, I.lift(x, z) * .5 + .02) : base, { clod, sod } = kept(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), out = {};
        const all = [...loose.map(([x, z, s, r, g]) => [x, G(x, z) + s * (g ? .16 : .34), z, s, r, g, null]), ...air];
        for (const [name, geo, L, m] of [['Clods', clod, all.filter(a => !a[5]), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })], ['Sods', sod, all.filter(a => a[5]), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide })]]) { if (!L.length) continue; const im = new T.InstancedMesh(geo, m, L.length), c = new T.Color(), A = new T.Color(soil), B = new T.Color(clay);
          L.forEach(([x, y, z, s, r, g, d], i) => { E.set(d || !g ? r * 40 : (r - .5) * .9, r * 77, d || !g ? r * 23 : (r * 7 % 1 - .5) * .9); const k = g ? 1.7 : 1, l = d ? 1.25 : 1; im.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromEuler(E), V(s * k, s * k * l, s * k * (.8 + .4 * (r * 13 % 1))))); im.setColorAt(i, g ? c.setScalar(.8 + .35 * r) : c.copy(A).lerp(B, r).multiplyScalar(.75 + .4 * (r * 9 % 1))); });
          im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.name = name; S.add(im); out[name] = im; }
        // turf peeled back from the rims: a strip hinged on the lawn outside, torn edge up, the earth under it towards the hole
        const P = [], C = [], gr = new T.Color(turf), ea = new T.Color(soil), tri = (a, b, c, k, d = 1) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(k.r * d, k.g * d, k.b * d); };
        for (const { m, a, w, l, up: h, s } of flaps) { const n = 4, a0 = 2.75 - .5 * h, a1 = a0 - .5 - 1.5 * h, top = [], low = []; let r = rim(m, a) * 1.02 + l * .55, y = -.02; const g0 = G(m.x + cos(a) * r, m.z + sin(a) * r), dim = .7 + .45 * hash(s, 3); for (let i = 0; i <= n; i++) { const t = i / n, f = lerp(a0, a1, t); if (i) { r += cos(f) * l / n; y += sin(f) * l / n; } const row = (dr, dy, k) => [-1, 0, 1].map((e, q) => { const hw = w * (1 - .3 * t) * (.75 + .5 * hash(s + q * 3.1, i)), b = a + e * hw / r, ly = i === n ? (hash(s, q + 9) - .5) * l * .45 : 0, x = m.x + cos(b) * (r + dr), z = m.z + sin(b) * (r + dr); return [x, max(g0 + y + dy + ly, G(x, z) - .03), z]; }); top.push(row(0, 0)); low.push(row(-sin(f) * .05, cos(f) * .05)); }
          for (let i = 0; i < n; i++) for (let q = 0; q < 2; q++) { const [A, B, D, E] = [top[i][q], top[i][q + 1], top[i + 1][q], top[i + 1][q + 1]], [e, f, g, o] = [low[i][q], low[i][q + 1], low[i + 1][q], low[i + 1][q + 1]]; tri(A, D, B, gr, dim); tri(B, D, E, gr, dim * .94); tri(e, f, g, ea); tri(f, o, g, ea, .85); if (!q) { tri(A, e, D, ea); tri(e, g, D, ea); } else { tri(B, E, f, ea); tri(f, E, o, ea); } if (i === n - 1) { tri(D, g, E, ea, 1.1); tri(g, o, E, ea, 1.1); } } }
        if (P.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const o = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide })); o.castShadow = o.receiveShadow = true; o.name = 'Torn turf'; S.add(o); out.flaps = o; }
        if (dust.length) out.dust = puffs(S, dust, f.dustColour || '#8f7a61', f.own);
        if (flat && marks.length) { const b = marks.reduce((s, m) => [min(s[0], m.b[0]), min(s[1], m.b[1]), max(s[2], m.b[2]), max(s[3], m.b[3])], [1e9, 1e9, -1e9, -1e9]), W = b[2] - b[0], H = b[3] - b[1], cell = f.sheet.cell || .15, nx = min(260, ceil(W / cell)), nz = min(260, ceil(H / cell)), g = new T.PlaneGeometry(W, H, nx, nz), p = g.attributes.position; g.rotateX(-PI / 2); g.translate((b[0] + b[2]) / 2, 0, (b[1] + b[3]) / 2); for (let i = 0; i < p.count; i++) p.setY(i, G(p.getX(i), p.getZ(i)) + (f.sheet.y || 0)); g.computeVertexNormals();
          const px = min(2048, ceil(max(W, H) * 60)), k = px / max(W, H), c = document.createElement('canvas'); c.width = ceil(W * k); c.height = ceil(H * k); const e = c.getContext('2d'); e.scale(k, k); e.translate(-b[0], -b[1]); I.paint(e); const t = K.tex(c, true); if (f.own) f.own(t); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; const o = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, alphaTest: .04, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); o.receiveShadow = true; o.name = 'Marks on the ground'; S.add(o); out.sheet = o; }
        return out;
      },
    };
    return I;
  }
  return { field, puffs, rough, noise };
})();
