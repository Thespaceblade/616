// 616 | A house on a sea cliff that can be broken: the Malibu coast by day, with damage, fire, smoke, debris, splashes and a view under water.
//
// A module, not an event: it has no camera, no date, no figures and no vehicles. The house, the headland and the way the house fails are this
// repo's own designs (scenes/malibu.js) and are not taken from any film. scenes/malibu-attack.js uses this module; dev/cliffhouse.html shows it alone.
//
//   const H = await CLIFFHOUSE.build(S, { damage: 0, order, wind: [x, z], lite, auto: true })
//        call after LOOK.start(S, ...): the sea takes its colours and its sun from the scene's own sky, at any hour of the day
//        order   { zone: [from, to] }: between which damage levels a zone gives way; null: it stays. The rest keep ORDER below. Zones:
//                glass, roof, upper (upper floor), rooms (lower floor, west), east (the bays that stay), deck (terrace over the edge), under (rooms in the cliff)
//        auto    false: the scene's clock does not drive it, the caller calls update(t)
//     H.setDamage(k)            0 whole to 1. The same k and t always give the same picture: k alone says how far each piece has fallen
//     H.update(t)               smoke, fire, water and hits at second t
//     H.hit({ at, time, size }) an explosion at a point in scene metres; over open water it is a splash. At most HITS at once: the oldest place
//                               is used again. Two closer than GAP seconds are moved apart, so that no light flashes quickly. Returns its time
//     H.underwater(on)          the water's inside for a camera below the surface: murk, light from above, bubbles, silt, the sea floor
//     H.anchors                 name -> [x, y, z] in scene metres (the sea to the south, +z)
//     H.group, H.parts          the site's group, and the pieces of the house
//
// Judged, not surveyed: depth and shape of the sea floor (9 m by the rocks, 13 m farther out), how far one sees under water (about 20 m).
window.CLIFFHOUSE = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { rng } = K, B = MALIBU.site, { TOP, F1, CZ, PAD, RI, RO, turned } = B, { land, foot } = MALIBU;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const hash = (x, y, z = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const ORDER = { glass: [.03, .34], roof: [.2, .5], upper: [.26, .58], rooms: [.4, .74], deck: [.5, .88], under: [.6, .9], east: null };
  const FALL = .085, HITS = 6, GAP = .7, CUT = .3, EDGE = -12.5, F2 = F1 + 4.1;   // FALL: how much damage a piece takes to come down; CUT: the angle where the house tears; EDGE: the deck beyond it hangs over the cliff
  const bed = (x, z) => { const d = z - foot(x); return d > -26 ? Math.max(-9, d * .35) : -9 - Math.min(4, (-d - 26) * .09) + (hash(Math.round(x / 3), Math.round(z / 3)) - .5) * .25; };

  // ------------------------------------------------------------------ the house in pieces
  // malibu.js draws the house through a gatherer of shapes. This one keeps each small shape whole and cuts the large ones along a net of
  // uneven cells. A cell has one time to fall, so a floor, its ceiling and what lies between them go together.
  const cellOf = (x, y, z) => { const n = 3.1, i = Math.floor(x / n), j = Math.floor(z / n); let best = 1e9, id = [0, 0]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = i + a, v = j + b, d = (x - (u + .2 + .6 * hash(u, v, 1)) * n) ** 2 + (z - (v + .2 + .6 * hash(u, v, 2)) * n) ** 2; if (d < best) best = d, id = [u, v]; } return [...id, y < F1 - 1.3 ? 0 : y < F1 + 1.4 ? 1 : y < F1 + 3.4 ? 2 : y < F2 + 1.4 ? 3 : 4]; };
  function zoneOf(mat, c) {
    const a = Math.atan2(c.x, c.z - CZ), r = Math.hypot(c.x, c.z - CZ);
    if (mat === 'glass' || mat === 'rail') return 'glass'; if (mat === 'stone' && a < -.6 && a > -.9 && r > 20) return 'east'; if (mat === 'pool') return 'east';   // the hearth tower and the pool stand on rock
    if (c.y < F1 - 1.3) return c.z < EDGE ? 'under' : 'east'; if (r < 15.2 || c.z < CZ) return c.z < EDGE + (hash(Math.round(c.x / 2), 5) - .5) * 3 ? 'deck' : 'east';
    if (a > CUT + (hash(Math.round(r / 2), Math.round(c.y / 2), 8) - .5) * .1) return 'east'; return c.y > F2 + 3.2 ? 'roof' : c.y > F1 + 3.4 ? 'upper' : 'rooms';
  }
  function pieces(S, M, order, seed) {
    const X = B.works(S), Q = RUIN.structure(S, { name: 'House', seed, hits: FIRES.map(([x, y, z, w]) => ({ at: [x, y, z], r: w * 1.7 })), ground: (x, z) => z < foot(x) - 1 ? bed(x, z) : Math.max(land(x, z), Math.hypot(x, z - CZ) < RO + 1 && z > EDGE ? F1 : -99) }), list = []; let cur = null, depth = 0;
    X.raw = (mat, p, uv) => { if (!cur.has(mat)) cur.set(mat, { p: [], u: [] }); const b = cur.get(mat); for (const q of p) b.p.push(q); for (const q of uv) b.u.push(q); };
    const middle = p => { const b = new T.Box3(), v = V(); for (let i = 0; i < p.length; i += 3) b.expandByPoint(v.fromArray(p, i)); return b.getCenter(v); };
    const add = (mat, p, u, whole) => {
      const n = p.length / 9 | 0, N = new Float32Array(p.length), a = V(), b = V(), c = V(), box = new T.Box3(); for (let i = 0; i < n; i++) { a.fromArray(p, i * 9); b.fromArray(p, i * 9 + 3); c.fromArray(p, i * 9 + 6); box.expandByPoint(a).expandByPoint(b).expandByPoint(c); b.sub(a); c.sub(a); b.cross(c).normalize(); for (let s = 0; s < 3; s++) b.toArray(N, i * 9 + s * 3); }
      if (mat === 'deck' || mat === 'teak') for (let i = 0; i < n * 3; i++) { u[i * 2] = p[i * 3] * .16; u[i * 2 + 1] = p[i * 3 + 2] * .16 + p[i * 3 + 1] * .2; }   // as works().finish lays it
      const m = box.getCenter(V()), zone = zoneOf(mat, m), w = order[zone], k = whole || cellOf(m.x, m.y, m.z), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(p), 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(u), 2));
      const r = hash(k[0], k[1], 3), early = ss(14, -26, m.z), thr = w ? lerp(w[0], w[1], clamp(r * .62 + (1 - early) * .38 - (m.y - F1) * .006 + .02 * hash(k[2], k[0], k[1]))) : 9;
      const e = Q.part(M[mat], g, { thr, out: [0, -1], fall: zone === 'deck' || zone === 'under' ? 'down' : 'out', dim: zone === 'glass' ? .2 : .34 + .3 * hash(k[1], k[0], 6) }); e.zone = zone; list.push(e);   // dim: dust and soot on what is down
    };
    // The slabs are drawn as shells. A piece torn out of one gets a back and sides, inside the slab until it falls.
    const THICK = { plaster: .2, deck: .16, teak: .1, roof: .12, stone: .4, pave: .16 }, solid = (o, t) => {
      const n = o.p.length / 9, key = i => [0, 1, 2].map(j => Math.round(o.p[i * 3 + j] * 200)).join(), a = V(), b = V(), c = V(), N = new Map(), F = [], edges = new Map();
      for (let i = 0; i < n; i++) { a.fromArray(o.p, i * 9); b.fromArray(o.p, i * 9 + 3).sub(a); c.fromArray(o.p, i * 9 + 6).sub(a); b.cross(c); if (b.lengthSq() < 1e-10) { F.push(null); continue; } b.normalize(); F.push(b.clone()); for (let s = 0; s < 3; s++) { const v = i * 3 + s, w = i * 3 + (s + 1) % 3, A = key(v), Z = key(w); edges.set(A + '|' + Z, [v, w, i]); if (!N.has(A)) N.set(A, V()); N.get(A).add(b); } }
      const back = v => { const m = N.get(key(v)).clone(); if (m.lengthSq() < 1e-6) m.set(0, 1, 0); m.normalize(); return [0, 1, 2].map(j => o.p[v * 3 + j] - m.getComponent(j) * t); }, P = v => o.p.slice(v * 3, v * 3 + 3), U = v => o.u.slice(v * 2, v * 2 + 2), p = [], u = [];
      for (let i = 0; i < n; i++) if (F[i]) { p.push(...back(i * 3), ...back(i * 3 + 2), ...back(i * 3 + 1)); u.push(...U(i * 3), ...U(i * 3 + 2), ...U(i * 3 + 1)); }
      for (const [k, [v, w]] of edges) { const [A, Z] = k.split('|'); if (edges.has(Z + '|' + A)) continue; const a = P(v), b = P(w), c = back(w), d = back(v); p.push(...a, ...d, ...b, ...b, ...d, ...c); u.push(...U(v), U(v)[0] + .05, U(v)[1] + .05, ...U(w), ...U(w), U(v)[0] + .05, U(v)[1] + .05, U(w)[0] + .05, U(w)[1] + .05); }
      o.p.push(...p); o.u.push(...u); };
    const split = (mat, b) => {   // cut to edges under 2.6 m, then share the triangles out among the cells
      const stack = []; for (let i = 0; i < b.p.length / 9; i++) stack.push([0, 1, 2].map(s => [...b.p.slice(i * 9 + s * 3, i * 9 + s * 3 + 3), b.u[i * 6 + s * 2], b.u[i * 6 + s * 2 + 1]])); const cells = new Map(), len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      while (stack.length) { const t = stack.pop(), L = [len(t[0], t[1]), len(t[1], t[2]), len(t[2], t[0])], i = L.indexOf(Math.max(...L)); if (L[i] > 2.6) { const p = t[i], q = t[(i + 1) % 3], o = t[(i + 2) % 3], m = p.map((v, j) => (v + q[j]) / 2); stack.push([p, m, o], [m, q, o]); continue; }
        const c = [0, 1, 2].map(j => (t[0][j] + t[1][j] + t[2][j]) / 3), id = cellOf(...c), key = id.join(); if (!cells.has(key)) cells.set(key, { id, p: [], u: [] }); const o = cells.get(key); for (const v of t) { o.p.push(v[0], v[1], v[2]); o.u.push(v[3], v[4]); } }
      for (const o of cells.values()) { if (THICK[mat] && order[zoneOf(mat, middle(o.p))]) solid(o, THICK[mat]); add(mat, o.p, o.u, o.id); }
    };
    const flush = () => { const box = new T.Box3(), v = V(), s = V(); for (const [mat, b] of cur) { box.makeEmpty(); for (let i = 0; i < b.p.length; i += 3) box.expandByPoint(v.fromArray(b.p, i)); box.getSize(s); if (Math.max(s.x, s.y, s.z) > 4.4) split(mat, b); else add(mat, b.p, b.u); } };
    for (const n of ['quad', 'geo', 'arc', 'box', 'place']) { const f = X[n]; X[n] = (...a) => { if (!depth++) cur = new Map(); f(...a); if (!--depth) flush(); }; }
    X.finish = () => {};
    // what the tears show: steel bars and the grey core of the slabs. Both lie inside the slabs while the house is whole.
    const bar = new T.CylinderGeometry(.022, .022, 1, 5), core = (p, q, y, h) => X.quad('core', V(p.x, y - h, p.z), V(q.x, y - h, q.z), V(q.x, y, q.z), V(p.x, y, p.z)), R = rng(seed + 5);
    for (const [y, h] of [[F1 - .04, .36], [F1 + 4, .42]]) { core(B.at(CUT, 16.6), B.at(CUT, RO + .8), y, h); for (let r = 16.8; r < RO + .8; r += .42) { const l = 1 + R() * 1.1, p = B.at(CUT - .02, r); X.geo('steel', bar, new T.Matrix4().compose(V(p.x, y - h * (.3 + R() * .4), p.z), new T.Quaternion().setFromAxisAngle(V(0, 0, 1), PI / 2 + (R() - .5) * .12), V(1, l, 1))); } }
    B.house(S, M, X); Q.finish();
    const heap = new Map(); for (const e of [...list].sort((a, b) => a.thr - b.thr)) if (e.zone === 'deck' || e.zone === 'under' || e.zone === 'glass' && e.c.z < EDGE + 4) {   // what hung over the edge comes down in the sea
      const h = (n) => hash(Math.round(e.c.x * 7), Math.round(e.c.z * 7) + n, Math.round(e.c.y * 5)), x = e.c.x * (1.1 + h(1) * .3) + (h(2) - .5) * 7, z = Math.min(foot(x) - 5 - Math.pow(h(3), 1.4) * 24, e.c.z - 6), key = Math.round(x / 3) + ',' + Math.round(z / 3), was = heap.get(key) || 0; e.to.set(x, bed(x, z) + was + .25, z); heap.set(key, Math.min(4.5, was + .16)); }
    for (const [mat, m] of Object.entries(M)) if (m.transparent || m.isMeshBasicMaterial) Q.root.children.forEach(o => { if (o.material === m) o.castShadow = false; });
    const fell = (k, e) => clamp((k - e.thr) / FALL); return { Q, list, set: k => Q.set(k, e => fell(k, e)) };
  }

  // ------------------------------------------------------------------ under water: all in scene axes
  const WATER = `float h2(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1.)), f.x), f.y); }
    float net(vec2 p, float t){ float a = 1. - abs(n2(p + vec2(t * .21, t * .13)) * 2. - 1.), b = 1. - abs(n2(p * 1.37 + vec2(-t * .17, t * .19) + 7.) * 2. - 1.); return pow(a * b, 3.); }\n`;
  function under(S, u, seed, lite) {
    const root = new T.Group(); root.name = 'Under water'; root.visible = false; S.add(root); const R = rng(seed + 40), put = (o, name, order) => { o.name = name; o.frustumCulled = false; if (order != null) o.renderOrder = order; o.userData.noContact = o.userData.keep = true; o.castShadow = false; root.add(o); return o; }, out = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';   // three reads an include only at the start of a line
    // the murk all round, brighter toward the surface
    put(new T.Mesh(new T.SphereGeometry(160, 24, 16), K.mat.shader({ uniforms: u, side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = vec4(p.xy, p.w * .9999, p.w); }', fragmentShader: `uniform vec3 murk, top; varying vec3 d; void main(){ float y = normalize(d).y; gl_FragColor = vec4(mix(murk * .45, murk, smoothstep(-.7, -.02, y)) + top * pow(max(0., y), 2.2), 1.); ${out} }` })), 'Murk', -5);
    // the surface from below: bright straight up, a dull mirror toward the sides, crossed by ripples
    { const g = new T.PlaneGeometry(260, 260); g.rotateX(PI / 2); put(new T.Mesh(g, K.mat.shader({ uniforms: u, side: T.DoubleSide, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: WATER + `uniform vec3 murk, top; uniform float time; varying vec3 w; void main(){ vec3 e = w - cameraPosition; float D = length(e), up = e.y / D, k = n2(w.xz * .35 + time * .2) * .5 + n2(w.xz * 1.1 - time * .3) * .3; float win = smoothstep(.55, .8, up + (k - .4) * .3); vec3 c = murk * (.7 + k * .5) + top * (win * 1.5 + net(w.xz * .3, time) * 1.1); gl_FragColor = vec4(mix(murk, c, exp(-D * .06)), 1.); ${out} }` })), 'Surface from below', -4).position.set(0, -.5, 60); }
    // the sea floor off the rocks: sand and stones, with the light of the ripples on it
    { const nx = lite ? 50 : 90, nz = lite ? 36 : 64, g = new T.PlaneGeometry(150, 96, nx, nz); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), d = p.getZ(i) + 48 + 4, X = -x, z = foot(X) - d; p.setXYZ(i, x, bed(X, z) + .1 * Math.sin(z * 1.7 + x * .4) + (d < 9 ? -.8 : 0), -z); } g.computeVertexNormals();
      put(new T.Mesh(g, K.mat.shader({ uniforms: u, vertexShader: 'varying vec3 w, n; void main(){ w = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: WATER + `uniform vec3 murk, top; uniform float time, thick; varying vec3 w, n; void main(){ float D = distance(w, cameraPosition), s = n2(w.xz * 1.3) * .5 + n2(w.xz * 5.) * .3 + n2(w.xz * 17.) * .2; vec3 sand = mix(vec3(.20, .19, .14), vec3(.40, .37, .27), s) * mix(.5, 1., smoothstep(.3, .6, n2(w.xz * .17))); vec3 c = sand * (murk * 2.2 + top * (.45 + 1.5 * net(w.xz * .42, time)) * max(0., n.y)); gl_FragColor = vec4(mix(murk, c, exp(-D * thick)), 1.); ${out} }` })), 'Sea floor'); }
    // shafts of light, silt and bubbles
    { const p = [], a = [], n = lite ? 9 : 18; for (let i = 0; i < n; i++) { const x = (R() - .5) * 54, z = 38 + R() * 34, w = .5 + R() * 1.4, l = 9 + R() * 4, s = R() * 9, q = [[-w, 0, 0], [w, 0, 1], [w * 1.9, 1, 1], [-w * 1.9, 1, 0]]; for (const j of [0, 1, 2, 0, 2, 3]) { p.push(x, -.6, z); a.push(q[j][0], q[j][1] * l, q[j][2], s); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('a', new T.Float32BufferAttribute(a, 4));
      put(new T.Mesh(g, K.mat.shader({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 a; uniform vec3 sun; varying vec2 q; varying float s; void main(){ vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])), d = -sun / max(.35, sun.y); vec3 p = position + r * a.x + vec3(d.x, -1., d.z) * a.y; q = vec2(a.z, a.y / 13.); s = a.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', fragmentShader: `uniform vec3 top; uniform float time; varying vec2 q; varying float s; void main(){ float e = q.x * (1. - q.x) * 4.; gl_FragColor = vec4(top * e * e * (1. - q.y) * .10 * (.7 + .3 * sin(time * .35 + s)), 1.); }` })), 'Light shafts', 3); }
    const dots = (n, name, f, body, col) => { const p = new Float32Array(n * 3), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) f(p, a, i); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(a, 4)); const o = put(new T.Points(g, K.mat.shader({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec4 a; uniform float time, px, k; varying float f, kind; void main(){ vec3 p = position; float size = a.w; f = 1.; kind = a.z; ${body} vec4 v = viewMatrix * vec4(p, 1.); f *= exp(v.z * .07) * smoothstep(.4, 1.6, -v.z); gl_PointSize = clamp(size * px / max(.5, -v.z), 1., 60.); gl_Position = projectionMatrix * v; }`, fragmentShader: `uniform vec3 murk, top; varying float f, kind; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1.) discard; ${col} ${out} }` })), name, 4); o.onBeforeRender = (r, sc, cam) => { u.px.value = r.getDrawingBufferSize(new T.Vector2()).y * .5 * cam.projectionMatrix.elements[5]; }; };
    dots(lite ? 350 : 900, 'Silt', (p, a, i) => { p.set([(R() - .5) * 60, -R() * 12.5, 36 + R() * 40], i * 3); a.set([R() * 9, R(), R(), .012 + R() * R() * .05], i * 4); }, 'p += vec3(sin(time * .11 + a.x) * .7, sin(time * .07 + a.x * 2.) * .4 - mod(time * .03 * a.y, 1.), cos(time * .09 + a.x) * .6);', 'gl_FragColor = vec4((murk * 1.7 + top * .3) * (.6 + kind * .6), (1. - r) * .5 * f);');
    dots(lite ? 260 : 620, 'Bubbles', (p, a, i) => { const c = i % 14, x = (hash(c, 3) - .5) * 34, z = 42 + hash(c, 4) * 20; p.set([x + (R() - .5) * 1.6, 0, z + (R() - .5) * 1.6], i * 3); a.set([R(), .5 + R() * .7, R(), .02 + Math.pow(R(), 3) * .13], i * 4); }, 'float h = fract(a.x + time * .085 * a.y); p.y = mix(-11., -.7, h); p.x += sin(time * 2. + a.x * 40.) * .16 + h * 1.1 * (a.z - .5); p.z += cos(time * 1.7 + a.x * 31.) * .16 + h * 1.1 * (a.y - .85); size *= .6 + h * .7; f = smoothstep(.12, .5, k) * step(a.z, k);', 'float rim = smoothstep(.45, .95, r), hi = smoothstep(.35, .0, length(q - vec2(-.3, -.4))); gl_FragColor = vec4(murk * 1.5 + top * (rim * .9 + hi * 1.6), (rim * .7 + hi + .1) * f);');
    return root;
  }

  // ------------------------------------------------------------------ smoke, fire, dust and splashes, all in one draw
  const FIRES = [[-7, F1 + .6, 17, 2.6, 4.2, .26], [-22, F1 + .6, 11, 2.2, 3.6, .4], [2.5, F2 + .5, 19, 2, 3.4, .3], [13, F2 + .4, 15, 1.6, 2.8, .46], [-6.5, F1 - .1, 10.4, 1.5, 2.6, .56]];   // site axes: x, y, z, how wide, how high, from which damage
  function effects(S, parts, o, lite) {
    const few = lite ? .45 : 1, E = K.fx.billows.emitters(few, 300), [wx, wz] = o.wind || [7, 3], L = [], gate = (e, f) => L.push({ n: e.n, at(q, i, t, k) { e.at(q, i, t); const g = f(k); q.a *= g; if (e.hot) q.heat *= g; } });
    for (const [x, y, z, w, h, from] of FIRES) { const p = turned([x, y, z]), on = k => ss(from, from + .1, k); gate({ ...E.flame(p, w, w * .7, h, 20, 1.5), hot: 1 }, on); gate(E.plume([p[0], p[1] + h * .5, p[2]], [wx * (1.4 + w * .4), 21 + w * 5, wz * 1.6], w * 1.5, 12 + w * 4, 84, { life: 17, hot: .035, tone: .05, pale: .19, a: .52, curl: .3 }), on); }
    const bump = (a, b, c, d) => k => ss(a, b, k) * (1 - .75 * ss(c, d, k));   // dust while a part goes, thinner after
    for (const x of [-9, 0, 9]) { const p = turned([x, TOP - 9, foot(x) + 7]); gate(E.plume(p, [wx * .7, 9, wz + 7], 3, 10, 20, { life: 11, hot: 0, tone: .38, pale: .5, a: .4 }), bump(.5, .62, .86, 1)); }
    gate(E.plume(turned([-14, F1 + .5, 12]), [wx, 8, wz], 4, 11, 22, { life: 12, hot: 0, tone: .4, pale: .5, a: .36 }), bump(.32, .45, .72, .9));
    // where the largest pieces strike the sea: white water that stands up and falls back as the damage goes on past that moment
    const big = parts.filter(e => (e.zone === 'deck' || e.zone === 'under') && e.to.y < -1).sort((a, b) => b.size.length() - a.size.length()).slice(0, 48), falls = []; for (const e of big) if (falls.length < 9 && falls.every(q => Math.hypot(q.x + e.to.x, q.z + e.to.z) > 7)) falls.push({ x: -e.to.x, z: -e.to.z, k: e.thr + FALL * .97, s: clamp(e.size.length() * .8, 2.4, 5) });
    const splash = (x, z, s, n, phase) => { const R = rng(900 + x * 7 | 0), c = Math.max(6, n * few | 0), q = Array.from({ length: c }, () => ({ a: R() * TAU, u: R(), v: .4 + R() * .6, r: R(), s: .6 + R() * .7 })); return { n: c, at(p, i, t, k) { const e = q[i], f = phase(t, k), up = 4 * f * (1 - f); p.p[0] = x + Math.cos(e.a) * s * (.25 + e.u * 1.1 * f); p.p[2] = z + Math.sin(e.a) * s * (.25 + e.u * 1.1 * f); p.p[1] = .3 + up * e.v * s * 2.6 * (1 - e.u * .55); p.s = s * .75 * e.s * (.5 + f); p.c = .86; p.a = f <= 0 || f >= 1 ? 0 : .75 * ss(0, .06, f) * (1 - ss(.55, 1, f)); p.heat = 0; p.lit = .9; p.r = e.r; p.tile = i & 3; } }; };
    for (const f of falls) L.push(splash(f.x, f.z, f.s, 18, (t, k) => clamp((k - f.k) / .1)));
    // hits: places kept free for explosions the caller asks for
    const slots = Array.from({ length: HITS }, () => null), cap = Math.max(8, 34 * few | 0), none = p => { p.a = 0; p.heat = 0; p.s = .01; }; for (let j = 0; j < HITS; j++) L.push({ n: cap, at(p, i, t, k) { const h = slots[j]; if (!h || t < h.time || t > h.time + 13 || i >= h.e.n) return none(p); h.e.at(p, i, t, k); } });
    const list = []; for (const e of L) for (let i = 0; i < e.n; i++) list.push([e, i]); const st = list.map(() => ({ p: [0, 0, 0], s: .01, c: 0, a: 0, heat: 0, lit: 1, r: 0, tile: 0, w: null })), mesh = K.fx.billows(S, st, { shade: false, step: .5, near: true, name: 'Smoke, fire and spray' });
    // stones and splinters out of a hit, on their own arcs
    const PER = lite ? 26 : 60, bits = new T.InstancedMesh(new T.TetrahedronGeometry(1, 0), K.mat({ color: '#8b8378', roughness: .9 }), HITS * PER), A = new T.Matrix4(), q = new T.Quaternion(), ax = V(), p = V(), s = V(); bits.name = 'Thrown pieces'; bits.frustumCulled = false; bits.castShadow = false; bits.userData.noContact = bits.userData.keep = true; S.add(bits);
    const lampF = K.lamp('fire', '#ff8a3c', 0, 46, 1.4), lampH = K.lamp('fire', '#ffb066', 0, 60, 1.4); lampF.position.set(...turned([-7, F1 + 3, 14])); S.add(lampF); S.add(lampH);
    // loose rock the deck takes with it: stones that leave the brow one after another and bounce down the face. Where each is follows from the damage alone
    const ROCKS = lite ? 60 : 150, RR = rng(4411), rocks = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), K.mat({ color: '#5f4f3a', roughness: 1 }), ROCKS), stones = Array.from({ length: ROCKS }, () => { const x = (RR() - .5) * 30, z0 = -20 - RR() * 5; return { x, z0, z1: foot(x) - 1 - RR() * 9, dx: (RR() - .5) * 8, k: .54 + RR() * .3, s: .18 + Math.pow(RR(), 3) * 1.1, sp: 2 + RR() * 9, hop: 1 + RR() * 3 }; });
    rocks.name = 'Falling rock'; rocks.frustumCulled = false; rocks.castShadow = true; rocks.userData.noContact = rocks.userData.keep = true; S.add(rocks);
    const roll = k => { stones.forEach((r, i) => { const u = clamp((k - r.k) / .12), X = r.x + r.dx * u, Z = lerp(r.z0, r.z1, u), y = Math.max(land(X, Z), Z < foot(X) ? -3 : -99) + r.s * .6 + Math.abs(Math.sin(u * PI * 3)) * r.hop * (1 - u); s.set(r.s, r.s * .75, r.s * 1.15).multiplyScalar(u > 0 && u < 1 ? 1 : 0); A.compose(p.set(-X, y, -Z), q.setFromAxisAngle(ax.set(1, .3, .2).normalize(), u * r.sp), s); rocks.setMatrixAt(i, A); }); rocks.instanceMatrix.needsUpdate = true; };
    let next = 0, rolled = -1; const api = {
      mesh, falls,
      hit({ at, time = 0, size = 4 }) {
        let t = time; for (let again = true; again;) { again = false; for (const h of slots) if (h && Math.abs(h.time - t) < GAP - 1e-6) { t = h.time + GAP; again = true; } }
        const x = -at[0], z = -at[2], wet = at[1] < 3 && z < foot(x) - 1; slots[next] = { at: at.slice(), time: t, size, wet, e: wet ? splash(at[0], at[2], size, 34, (now) => clamp((now - t) / 3.4)) : E.burst(at, size, 34, { every: 14, t0: t, tone: .12, to: [0, .35, .15] }), seed: 70 + next * 13 + Math.round(at[0]) }; next = (next + 1) % HITS; return t;
      },
      update(t, k) {
        if (k !== rolled) roll(rolled = k); list.forEach(([e, i], j) => e.at(st[j], i, t, k)); mesh.userData.refresh(); let glow = 0;
        slots.forEach((h, j) => { const R = rng(h ? h.seed : 1); for (let i = 0; i < PER; i++) { const g = h ? t - h.time : -1, a = R() * TAU, up = .35 + R() * .9, v = h ? h.size * (1.6 + R() * 2.4) : 0, r = .05 + R() * R() * .3, sp = R() * 9; s.setScalar(0); if (g > 0 && g < 9) { p.set(h.at[0] + Math.cos(a) * v * g * .8, h.at[1] + v * up * g - 4.9 * g * g, h.at[2] + Math.sin(a) * v * g * .8); const X = -p.x, Z = -p.z, floor = Z < foot(X) ? -.5 : Math.hypot(X, Z - CZ) < RO && Z > EDGE ? F1 : land(X, Z); if (p.y > floor) s.set(r, r * .5, r * 1.4); else if (floor > 0 && g < 9) p.y = -50; } A.compose(p, q.setFromAxisAngle(ax.set(Math.cos(sp), .5, Math.sin(sp)).normalize(), Math.max(0, g) * sp), s); bits.setMatrixAt(j * PER + i, A); }
          if (h && !h.wet && t >= h.time) { const g = t - h.time, b = 9 * ss(0, .2, g) * Math.exp(-g * 1.1); if (b > glow) { glow = b; lampH.position.set(h.at[0], h.at[1] + 2, h.at[2] + 1.5); } } });
        bits.instanceMatrix.needsUpdate = true; lampH.intensity = glow; lampF.intensity = 5 * ss(.26, .45, k) * (.93 + .07 * Math.sin(t * 5.1) * Math.sin(t * 3.3));
      },
    }; return api;
  }

  // ------------------------------------------------------------------ the whole
  async function build(S, o = {}) {
    const lite = o.lite ?? (window.LOOK ? LOOK.state.tier === 'lite' : innerWidth < 760), pause = SC._h.pause, seed = o.seed || 23, order = { ...ORDER, ...(o.order || {}) }, before = new Set(S.scene.children), M = B.stuff(); let k = -1, now = 0, wet = false, keep = null;
    M.core = K.mat({ color: '#8d877c', roughness: 1, side: T.DoubleSide }); M.steel = K.mat({ color: '#5a3a28', roughness: .8, metalness: .4 });
    // by day the lamps are out and the rooms are lit from outside
    for (const n of ['warm', 'amber', 'cool']) if (M[n]) M[n].emissiveIntensity *= .22; for (const n of ['room', 'room2']) M[n].color.setScalar(.42); M.floor.emissiveIntensity = .08; M.ceil.emissiveIntensity = .1; M.slat.emissiveIntensity = .03; M.slat.color.set('#8d7058'); M.roof.color.set('#7b5a48'); M.pool.emissiveIntensity = .22; M.paint.emissiveIntensity = 0;
    const c = () => ({ value: new T.Color() }), day = { sun: { value: V(0, 1, 0) }, low: c(), high: c(), glow: c(), disc: c(), white: c(), haze: c(), lit: { value: 1 } }, uw = { murk: c(), top: c(), sun: { value: V(0, 1, 0) }, time: { value: 0 }, px: { value: 900 }, k: { value: 0 }, thick: { value: .085 } };
    const coastLite = o.coast === 'fine' ? false : true; B.coast(S, coastLite); B.spray(S, lite, day); await pause(); const P = pieces(S, M, order, seed); await pause(); const glow = B.grounds(S, M, true); await pause(); B.far(S, glow, true, true); await pause(); B.sea(S, [], true, day);
    const group = new T.Group(); group.name = 'Site'; group.rotation.y = PI; for (const e of S.scene.children.slice()) if (!before.has(e) && !e.isLight) group.add(e); S.add(group); group.updateMatrixWorld(true); const sea = group.getObjectByName('Sea'), surf = group.getObjectByName('Spray');
    // the sea follows the scene's own sky: read again when its light has changed
    const W = new T.Color(); const follow = () => { const w = S._w && S._w.state || LOOK.world(undefined, undefined, S.key), up = clamp(w.keyDir.y, .05, 1), key = w.key * .32; day.sun.value.set(-w.keyDir.x, w.keyDir.y, -w.keyDir.z).normalize(); uw.sun.value.copy(w.keyDir); day.low.value.copy(w.fog).multiplyScalar(.8); day.high.value.copy(w.top); day.glow.value.copy(w.sun).multiplyScalar(.05); day.disc.value.copy(w.sun).multiplyScalar(Math.min(1.2, key + .3)); W.copy(w.sun).multiplyScalar(.62 * ss(0, .45, up) + .14); day.white.value.copy(w.mid).multiplyScalar(.3).add(W); day.haze.value.copy(w.fog); day.lit.value = .35 + .75 * ss(.02, .5, up); uw.top.value.copy(w.sun).lerp(new T.Color('#9fc6b0'), .55).multiplyScalar(.12 + .3 * ss(0, .5, up)); uw.murk.value.set('#2c4a43').multiplyScalar(.5 + .6 * ss(0, .5, up)); if (wet && S.scene.fog) S.scene.fog.color.copy(uw.murk.value); };
    follow(); const below = under(S, uw, seed, lite), X = effects(S, P.list, o, lite); let far = ''; sea.onBeforeRender = () => { const w = S._w && S._w.state, id = w ? [w.keyDir.x, w.keyDir.y, w.key, w.fog.r].join() : ''; if (id !== far) { far = id; follow(); } };
    const H = {
      group, parts: P.list, order, get damage() { return k; },
      setDamage(v) { v = clamp(+v || 0); if (v !== k) { k = v; uw.k.value = k; P.set(k); X.update(now, k); window.NYC?.redraw?.(3); } return H; },
      update(t) { now = t; uw.time.value = t; X.update(t, Math.max(0, k)); return H; },
      hit(h) { const t = X.hit(h); X.update(now, Math.max(0, k)); window.NYC?.redraw?.(3); return t; },
      underwater(on) { on = !!on; if (on === wet) return H; wet = on; below.visible = on; sea.visible = surf.visible = !on; X.mesh.visible = !on; if (S.skyMesh) S.skyMesh.visible = !on; const f = S.scene.fog; if (f) { if (on) { keep = [f.color.clone(), f.near, f.far]; f.near = 1; f.far = 30; follow(); } else if (keep) { f.color.copy(keep[0]); f.near = keep[1]; f.far = keep[2]; } } window.NYC?.redraw?.(3); return H; },
    };
    // below, the sun comes through the water: weaker and green. look.js sets the lamp again whenever the hour changes, so it is looked at each time
    { let mine = null; const sun = () => S._w && S._w.sun, m = below.getObjectByName('Murk'), tint = new T.Color('#8fd0b0'); m.onBeforeRender = () => { const l = sun(); if (!l || !wet || mine && l.intensity === mine.now) return; mine = { l, c: l.color.clone(), k: l.intensity, now: l.intensity * .38 }; l.intensity = mine.now; l.color.multiply(tint); window.NYC?.redraw?.(2); }; const under = H.underwater; H.underwater = on => { if (!on && mine) { mine.l.intensity = mine.k; mine.l.color.copy(mine.c); mine = null; } return under(on); }; }
    // places, in scene metres
    const at = (x, y, z) => turned([x, y, z]).map(v => +v.toFixed(2)), ring = (a, r, y) => { const p = B.at(a, r); return at(p.x, y, p.z); };
    H.anchors = { terrace: at(0, F1, -8), terraceEnd: at(0, F1, PAD.z - 7), mainRoom: ring(-.1, 23, F1), upperRoom: ring(.4, 25, F2), eastRoom: ring(.8, 23, F1), hearth: ring(-.75, 20, F1), pool: at(-19, F1, -1), cliffRooms: at(0, TOP - 6, CZ - 21), court: at(0, TOP + .2, 36), drive: at(38, TOP + .2, 66),
      floorEdgeLower: ring(CUT, 22, F1), floorEdgeUpper: ring(CUT, 24, F2), deckEdge: at(0, F1, EDGE), roofTip: ring(1.2, 24, F2 + 7), breakRoof: ring(-.3, 24, F2 + 3.6), breakUpper: ring(-.2, 25, F2), breakRooms: ring(-.4, 24, F1 + 1.5), breakDeck: at(0, F1 - .5, PAD.z), breakCliff: at(0, TOP - 9, foot(0) + 7), seaFloor: at(0, bed(0, foot(0) - 18), foot(0) - 18) };
    X.falls.forEach((f, i) => { H.anchors['splash' + (i + 1)] = [f.x, 0, f.z].map(v => +v.toFixed(2)); });
    { const m = V(); let n = 0; for (const e of P.list) if (e.to && e.to.y < -4) { m.add(e.to); n++; } if (n) H.anchors.wreck = at(m.x / n, m.y / n, m.z / n); }
    H.setDamage(o.damage || 0); H.update(0); if (o.auto !== false) S.up(t => H.update(t)); return H;
  }
  return { build, ORDER, STAGES: { whole: 0, hit: .3, broken: .6, collapsing: .8, down: 1 }, bed };
})();
