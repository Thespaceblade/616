// 616 | Washington, D.C.: one set, seen from several places (scenes/dc.js). The Mall from the Capitol to the Lincoln
// Memorial, the White House, the Tidal Basin, the Potomac with its bridges, Theodore Roosevelt Island and East
// Potomac Park down to Hains Point. The real places only, as they stand: nobody in them, nothing from a film.
//
//   const W = await K.dc.build(S, { at: [lat, lon], season: 'summer' | 'spring', look: '<look.js preset>', reach })
//   W.ll(lat, lon) -> [x, z]      W.ground(x, z) -> height      W.trees / W.landmarks ... the pieces
//
// Data: data/s/dc.bin, made by tools/dc/ (sources and licences: tools/dc/fetch.py). D.C. has its own frame, metres
// about the Monument, and no tie to New York's tiles; heights are true, y = 0 at sea level, the river at RIVER.
// Near ground, buildings and trees are taken at full detail about the scene's origin and coarse beyond it.
// The landmarks are built here from their published dimensions.
// Attribution the data asks for: K.dc.credit.
(() => {
  'use strict';
  const T = THREE, { std, rng, C, tex, cv } = K, PI = Math.PI;
  const LAT0 = 38.889484, LON0 = -77.035242, KX = 86761, KZ = 111013, RIVER = .3;   // tools/dc/frame.py
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pause = () => K.slice ? K.slice() : null;
  const small = () => innerWidth < 760;

  // ------------------------------------------------------------------ the file
  let file;
  const load = () => file || (file = fetch('data/s/dc.bin' + (window.V616 && V616.d ? '?v=' + V616.d : '')).then(async r => {
    if (!r.ok) throw new Error('data/s/dc.bin HTTP ' + r.status);
    const u = new Uint8Array(await r.arrayBuffer());
    // some servers unpack a gzipped file on the way
    return read(u[0] === 31 ? new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : u);
  }).catch(e => { file = null; throw e; }));
  function read(b) {
    let o = 4, x = 0, z = 0;
    const u = () => { let v = 0, m = 1, c; do { c = b[o++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v; }, s = () => { const v = u(); return v % 2 ? -(v + 1) / 2 : v / 2; };
    const poly = k => { const R = []; for (let n = u(); n > 0; n--) { const r = []; for (let m = u(); m > 0; m--) { x += s(); z += s(); r.push([x / k, z / k]); } R.push(r); } return R; };
    const many = f => { const L = []; for (let n = u(); n > 0; n--) L.push(f()); return L; };
    if (String.fromCharCode(...b.subarray(0, 3)) !== 'DC2') throw new Error('data/s/dc.bin: not the format districts/dc.js reads');
    const D = { x0: s() / 10, z0: s() / 10, step: u(), nx: u(), nz: u() };
    D.h = new Float32Array(D.nx * D.nz); for (let j = 0, i = 0; j < D.nz; j++) for (let k = 0, v = 0; k < D.nx; k++) D.h[i++] = (v += s()) / 20;
    const tiles = () => many(() => { const i = s(), j = s(), k = u(); x = i * 1000 * k; z = j * 1000 * k; return { i, j, P: Array.from({ length: 6 }, () => many(() => poly(k))) }; });
    D.fine = tiles(); D.coarse = tiles();
    x = z = 0; D.river = many(() => poly(10)); D.still = many(() => ({ y: s() / 20, p: poly(10) }));
    x = z = 0; const n = u(); D.single = u(); D.b = Array.from({ length: n }, () => ({ h: u() / 5, k: u(), p: poly(5) }));
    x = z = 0; const t = u(); D.t = new Float32Array(t * 4); for (let i = 0; i < t; i++) { x += s(); z += s(); const v = u(); D.t.set([x / 2, z / 2, Math.floor(v / 3), v % 3], i * 4); }
    x = z = 0; D.bridges = many(() => { const m = u(), name = String.fromCharCode(...b.subarray(o, o += m)), lanes = u(); return { name, lanes, p: many(() => { x += s(); z += s(); return [x / 10, z / 10]; }) }; });
    return D;
  }

  // ------------------------------------------------------------------ the ground's shape
  // Two flat triangles to a grid square, split from its north-west corner: everything that lies on the ground is cut along
  // the same lines (drape), so surfaces side by side meet exactly.
  // m: every how many points of the survey's grid (far ground takes a wider one: a quarter of the triangles).
  function terrain(D, ox, oz, m = 1) {
    const st = D.step * m, at = (i, j) => D.h[clamp(j * m, 0, D.nz - 1) * D.nx + clamp(i * m, 0, D.nx - 1)];
    const H = (x, z) => {
      const gx = (x + ox - D.x0) / st, gz = (z + oz - D.z0) / st, i = Math.floor(gx), j = Math.floor(gz), p = gx - i, q = gz - j, a = at(i, j), d = at(i + 1, j + 1);
      if (p >= q) { const b = at(i + 1, j); return a + (b - a) * p + (d - b) * q; }
      const c = at(i, j + 1); return a + (c - a) * q + (d - c) * p;
    };
    const slope = (x, z, n) => { const e = st * .6, dx = (H(x + e, z) - H(x - e, z)) / (2 * e), dz = (H(x, z + e) - H(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); n.push(-dx / l, 1 / l, -dz / l); };
    return { H, slope, step: st, x0: D.x0 - ox, z0: D.z0 - oz };
  }
  // Cuts a convex polygon by the half plane a x + b z + c >= 0.
  function cut(P, a, b, c) {
    const O = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] + c, v = a * q[0] + b * q[1] + c;
      if (u >= 0) O.push(p);
      if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const k = u / (u - v); O.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
    }
    return O;
  }
  // Polygons laid over the terrain: triangulated, then cut along the grid's lines.
  function drape(G, polys, o, out) {
    const st = G.step, lift = o.lift || 0;
    const put = P => { if (P.length < 3) return; const b = out.p.length / 3; for (const [x, z] of P) { out.p.push(x, G.H(x, z) + lift, z); G.slope(x, z, out.n); out.u.push(x, z); } for (let i = 1; i + 1 < P.length; i++) out.i.push(b, b + i, b + i + 1); };
    for (const rings of polys) {
      const c = rings.map(r => r.map(p => new T.Vector2(p[0], p[1]))), all = c.flat(); let tris;
      try { tris = T.ShapeUtils.triangulateShape(c[0], c.slice(1)); } catch (e) { continue; }
      for (const t of tris) {
        let [a, b, d] = t.map(i => [all[i].x, all[i].y]); if (!a || !b || !d) continue;
        const s = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]); if (Math.abs(s) < 1e-4) continue; if (s > 0) [b, d] = [d, b];   // facing up
        const lo = Math.floor((Math.min(a[0], b[0], d[0]) - G.x0) / st), hi = Math.floor((Math.max(a[0], b[0], d[0]) - G.x0) / st - 1e-6);
        for (let i = lo; i <= Math.max(lo, hi); i++) {
          const X = G.x0 + i * st; let P = [a, b, d]; if (hi > lo) { P = cut(cut(P, 1, 0, -X), -1, 0, X + st); if (P.length < 3) continue; }
          let z0 = 1e9, z1 = -1e9; for (const p of P) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
          const l2 = Math.floor((z0 - G.z0) / st), h2 = Math.floor((z1 - G.z0) / st - 1e-6);
          for (let j = l2; j <= Math.max(l2, h2); j++) {
            const Z = G.z0 + j * st, Q = h2 > l2 ? cut(cut(P, 0, 1, -Z), 0, -1, Z + st) : P; if (Q.length < 3) continue;
            put(cut(Q, 1, -1, Z - X)); put(cut(Q, -1, 1, X - Z));
          }
        }
      }
    }
  }
  const buf = () => ({ p: [], n: [], u: [], i: [] });
  function meshOf(b, mat, shadow = false) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2));
    g.setIndex(b.i); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  }

  // ------------------------------------------------------------------ surfaces
  let sward, mottle;
  // Mown grass, 9 m to a tile: short blades in every direction, nothing large enough to be seen repeating.
  const turf = () => sward ??= K.shared(tex(cv(512, 512, g => {
    const R = rng(1791); g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, 512, 512); g.lineWidth = 1.3;
    for (let i = 0; i < 26000; i++) { const x = R() * 512, y = R() * 512, a = R() * 6.28, l = 3 + R() * 6, v = 178 + R() * 77 | 0; g.strokeStyle = `rgba(${v - 4},${v},${v - 22},.55)`; for (const u of x < 10 ? [0, 512] : x > 502 ? [0, -512] : [0]) for (const w of y < 10 ? [0, 512] : y > 502 ? [0, -512] : [0]) { g.beginPath(); g.moveTo(x + u, y + w); g.lineTo(x + u + Math.cos(a) * l, y + w + Math.sin(a) * l); g.stroke(); } }
  })));
  // A tint laid over kilometres and one over tens of metres, multiplied into any ground surface: no lawn or block is one flat colour.
  function broad(mat, amount) {
    mottle ??= K.shared(tex(cv(256, 256, g => {
      const R = rng(38), im = g.createImageData(256, 256), L = [4, 9, 23, 51].map(n => ({ n, v: Float32Array.from({ length: n * n }, () => R()) }));
      for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i += 4) { let s = 0, w = 0; for (const { n, v } of L) { const a = x / 256 * n, b = y / 256 * n, p = a | 0, q = b | 0, u = a - p, t = b - q, e = u * u * (3 - 2 * u), f = t * t * (3 - 2 * t), r = (p + 1) % n, c = (q + 1) % n, k = 1 / Math.sqrt(n); s += k * ((v[q * n + p] * (1 - e) + v[q * n + r] * e) * (1 - f) + (v[c * n + p] * (1 - e) + v[c * n + r] * e) * f); w += k; } im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * s / w; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0);
    }), false));
    mat.onBeforeCompile = sh => {
      sh.uniforms.dcTint = { value: mottle }; sh.vertexShader = 'varying vec2 dcP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndcP = (modelMatrix * vec4(transformed, 1.)).xz;');
      sh.fragmentShader = 'varying vec2 dcP; uniform sampler2D dcTint;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float dcT = .55 * texture2D(dcTint, dcP / 830.).r + .45 * texture2D(dcTint, dcP.yx / 97.).r; diffuseColor.rgb *= 1. + ${amount.toFixed(2)} * (dcT - .5) * vec3(1.15, 1., .8);`);
    };
    mat.customProgramCacheKey = () => 'dc-broad' + amount;
    return mat;
  }
  const scaled = (t, m) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(1 / m, 1 / m); return c; };
  function grounds(season) {
    const s = K.surfaces, spring = season === 'spring';
    return [ // tools/dc/build.py CLASSES: city, grass, wood, road, walk, trail
      broad(std('#a39f94', .95, 0, { map: scaled(s.walk(), 9) }), .6), broad(std(spring ? '#5f8038' : '#587334', .96, 0, { map: scaled(turf(), 9) }), .8), broad(std(spring ? '#5f5a39' : '#424c2a', .98, 0, { map: scaled(turf(), 7) }), .9),
      broad(std('#ffffff', .93, 0, { map: scaled(s.road(), 9) }), .3), broad(std('#f1ebdd', .9, 0, { map: scaled(s.walk(), 6) }), .3), broad(std('#b7a27c', .97, 0, { map: scaled(turf(), 5) }), .4)];
  }

  // ------------------------------------------------------------------ instanced parts, for landmarks
  function kit() {
    const groups = new Map(); let M = new T.Matrix4();
    const geo = { cube: new T.BoxGeometry(), drum: new T.CylinderGeometry(1, 1, 1, 20), col: new T.CylinderGeometry(.84, 1, 1, 14), pole: new T.CylinderGeometry(1, 1, 1, 5) };
    const mx = (x, y, z, w, h, d, ry = 0) => new T.Matrix4().makeRotationY(ry).scale(V(w, h, d)).setPosition(x, y, z);
    const put = (g, m, col, t) => { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, L: [] }); groups.get(k).L.push([M.clone().multiply(t), C(col)]); };
    return {
      geo, put, mx, at(x, y, z, ry, f) { const p = M; M = M.clone().multiply(mx(x, y, z, 1, 1, 1, ry)); f(); M = p; },
      box: (m, col, x, y, z, w, h, d, ry) => put(geo.cube, m, col, mx(x, y + h / 2, z, w, h, d, ry)),            // y: its underside
      col: (m, col, x, y, z, r, h) => put(geo.col, m, col, mx(x, y + h / 2, z, r, h, r)), drum: (m, col, x, y, z, r, h) => put(geo.drum, m, col, mx(x, y + h / 2, z, r, h, r)), pole: (m, col, x, y, z, r, h) => put(geo.pole, m, col, mx(x, y + h / 2, z, r, h, r)),
      finish(S, shadow = true) { for (const { g, m, L } of groups.values()) { const im = new T.InstancedMesh(g, m, L.length); L.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); }); im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; S.add(im); } groups.clear(); },
    };
  }
  let courses;   // two-foot marble courses, 1.83 m wide blocks
  const marble = () => courses ??= K.shared(tex(cv(512, 512, g => { const R = rng(1848); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 12; j++) for (let i = -1; i < 4; i++) { const x = (i + (j % 2) * .5) * 128, y = j * 512 / 12, v = 226 + R() * 26 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(x + 1, y + 1, 126, 512 / 12 - 1.6); } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,108,90,${R() * .07})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 3, 20 + R() * 90); } })));
  const pediment = (w, h, d) => { const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]), g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
  const solid = (S, geo, mat, x, y, z, ry = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; S.add(m); return m; };

  // The Washington Monument: 169.05 m, 16.8 m square at the foot and 10.5 m under the pyramidion, which is 16.8 m high. The marble
  // changes a little at 46 m, where the work stood still from 1854 to 1879. Two windows to a face at about 152 m. Fifty flags round it.
  function monument(S, W) {
    const [x, z] = W.ll(LAT0, LON0), y = W.ground(x, z), H = 169.05, S0 = 8.4, S1 = 5.25, HS = 152.3, HM = 46;
    const half = h => S0 + (S1 - S0) * h / HS, part = (h0, h1, a, b) => {
      const o = buf(); for (let k = 0; k < 4; k++) { const c = Math.cos(k * PI / 2), s = Math.sin(k * PI / 2), P = (u, h, r) => [u * c + r * s, h, -u * s + r * c], q = [P(-a, h0, a), P(a, h0, a), P(b, h1, b), P(-b, h1, b)], i = o.p.length / 3, t = (a - b) / (h1 - h0), l = Math.hypot(1, t); for (const p of q) { o.p.push(...p); o.n.push(s / l, t / l, c / l); } o.u.push(-a / 5.5, h0 / 7.3, a / 5.5, h0 / 7.3, b / 5.5, h1 / 7.3, -b / 5.5, h1 / 7.3); o.i.push(i, i + 1, i + 2, i, i + 2, i + 3); } return o; };
    const low = std('#d9d7d1', .72, 0, { map: marble() }), high = std('#cac6bd', .74, 0, { map: marble() }), g = new T.Group(); g.name = 'Washington Monument'; g.position.set(x, y, z);
    g.add(meshOf(part(-3, HM, half(-3), half(HM)), low, true), meshOf(part(HM, HS, half(HM), S1), high, true), meshOf(part(HS, H - .25, S1, .12), high, true), meshOf(part(H - .25, H, .12, .01), std('#c9ccd0', .3, .8), true)); S.add(g);
    const k = kit(), dark = std('#1b1c1e', .4), stone = std('#ffffff', .85), pole = std('#e8e8e8', .4, .5), flag = std('#ffffff', .8, 0, { side: T.DoubleSide });
    k.at(x, y, z, 0, () => {
      k.box(stone, '#cfcabd', 0, -2, 0, 21, 2.12, 21);
      for (let q = 0; q < 4; q++) k.at(0, 0, 0, q * PI / 2, () => { for (const u of [-1.55, 1.55]) k.box(dark, '#ffffff', u, 153.4, S1 - .55, .95, .7, .5); });      // the windows
      for (let i = 0; i < 50; i++) { const a = (i + .5) / 50 * 2 * PI, r = 40, fx = Math.cos(a) * r, fz = Math.sin(a) * r, dy = W.ground(x + fx, z + fz) - y; k.pole(pole, '#ffffff', fx, dy, fz, .07, 7.6); }
    });
    k.finish(S);
    // the flags themselves stand out on a light westerly
    const fg = new T.PlaneGeometry(2.3, 1.45, 8, 1), p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 1.15) / 2.3; p.setXYZ(i, p.getX(i) + 1.15, p.getY(i) - u * u * .5, Math.sin(u * 6) * .16 * u); } fg.computeVertexNormals();
    flag.map = tex(cv(152, 80, c => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#e9e6e0' : '#a8202f'; c.fillRect(0, i * 80 / 13, 152, 80 / 13 + 1); } c.fillStyle = '#26315c'; c.fillRect(0, 0, 61, 43); c.fillStyle = '#e9e6e0'; for (let r = 0; r < 9; r++) for (let i = 0; i < (r % 2 ? 5 : 6); i++) c.fillRect(4 + i * 10 + (r % 2) * 5, 3 + r * 4.4, 2, 2); }));
    const im = new T.InstancedMesh(fg, flag, 50), M = new T.Matrix4(); for (let i = 0; i < 50; i++) { const a = (i + .5) / 50 * 2 * PI, fx = x + Math.cos(a) * 40, fz = z + Math.sin(a) * 40; im.setMatrixAt(i, M.makeRotationY(.35 + Math.sin(i * 9.7) * .12).setPosition(fx, W.ground(fx, fz) + 6.8, fz)); } im.castShadow = true; im.frustumCulled = false; S.add(im);
    return { x, z, y, h: H };
  }

  // The White House, 1600 Pennsylvania Avenue: 51.2 m by 26 m, about 18 m to the balustrade on the north side and 21 m on the
  // south, where the ground falls a storey. The bowed south portico with its balcony, the pedimented north portico, the low colonnades and the two
  // wings (as they stood until 2025, when the East Wing came down).
  function whiteHouse(S, W) {
    const [x, z] = W.ll(38.89768, -77.03655), yN = W.ground(x, z - 24), y = Math.min(W.ground(x, z + 22), yN - .5), k = kit(), white = std('#ffffff', .62), glass = std('#ffffff', .12, .2, { envMapIntensity: 1.3 }), wall = '#cfcdc6', trim = '#e0ded8', pane = '#2c3338', roof = '#b8b6ae';
    const top = yN - y + 16.9, F = [0, 5, 11, 16.6].map((v, i) => i ? v + top - 19.6 : 0);          // storeys, from the south lawn
    k.at(x, y, z, 0, () => {
      k.box(white, wall, 0, -1, 0, 51.2, top + 1, 26); k.box(white, trim, 0, top - 1.5, 0, 52.4, .8, 27.2);                             // the block, its cornice
      for (const s of [-1, 1]) { k.box(white, trim, 0, top + 1.05, s * 12.9, 51.4, .3, .5); k.box(white, trim, s * 25.4, top + 1.05, 0, .5, .3, 26); for (let i = 0; i <= 64; i++) if (i % 8) k.box(white, trim, -25.6 + i * .8, top, s * 12.9, .26, 1.1, .3); else k.box(white, trim, -25.6 + i * .8, top, s * 12.9, .9, 1.3, .55); }
      k.box(white, roof, 0, top, 0, 42, 2.6, 17); k.box(white, '#8f8f8a', 0, top + 2.6, 0, 36, .7, 11.5);                                // the third floor, set back behind the balustrade
      for (const cx of [-15.5, -6, 6, 15.5]) k.box(white, wall, cx, top + 1, cx % 2 ? 0 : -2, 2.6, 4.6, 1.5);                                                  // chimneys
      // windows: eleven bays to the long fronts (the porticos stand before the middle ones), five to the ends
      const win = (u, v, w, h, side) => { const n = [[0, 1], [0, -1], [1, 0], [-1, 0]][side], d = side < 2 ? 13 : 25.6, px = n[0] * d + (side < 2 ? u : 0), pz = n[1] * d + (side < 2 ? 0 : u), W2 = side < 2 ? [w, .2] : [.2, w], X = side < 2 ? [w + .5, .3] : [.3, w + .5]; k.box(glass, pane, px, v, pz, W2[0], h, W2[1]); k.box(white, trim, px, v + h, pz, X[0], .3, X[1] + .15); k.box(white, trim, px, v - .25, pz, X[0], .25, X[1] + .15); k.box(white, trim, px + n[0] * .06, v + h / 2 - .05, pz + n[1] * .06, side < 2 ? w : .22, .1, side < 2 ? .22 : w); k.box(white, trim, px + n[0] * .06, v, pz + n[1] * .06, side < 2 ? .1 : .22, h, side < 2 ? .22 : .1);
        if (v > F[1] && v < F[2]) k.put(tri, white, trim, k.mx(px + n[0] * .15, v + h + .3, pz + n[1] * .15, w + .9, .75, .5, side < 2 ? 0 : PI / 2)); };
      const tri = pediment(1, 1, 1), bays = [-22.4, -17.9, -13.4, -8.9, 0, 8.9, 13.4, 17.9, 22.4];
      for (const u of bays) { if (Math.abs(u) > 8) win(u, 1.3, 1.5, 2.6, 0); if (Math.abs(u) > 8) { win(u, F[1] + .7, 1.6, 4, 0); win(u, F[2] + .8, 1.55, 3.1, 0); } }
      for (const u of [...bays, -4.5, 4.5]) { win(u, F[1] + .7, 1.6, 3.8, 1); win(u, F[2] + .8, 1.55, 3.1, 1); }
      for (const u of [-9.6, -4.8, 0, 4.8, 9.6]) for (const s of [2, 3]) { win(u, 1.4, 1.3, 2.2, s); win(u, F[1] + .7, 1.4, 3.3, s); win(u, F[2] + .7, 1.35, 2.7, s); }
      // the south portico: a half drum 5.5 m deep, six columns two storeys high, the balcony behind them
      const R = 8.6, cz = 13 - 1.6; k.drum(white, wall, 0, -1, cz, 6.6, top - .8); k.drum(white, trim, 0, F[1] - .5, cz, R + .5, .6); k.drum(white, trim, 0, F[2] - .1, cz, R - .4, .35); k.drum(white, trim, 0, top - 2.6, cz, R + .3, 1.9); k.drum(white, trim, 0, top - .7, cz, R + .7, .5); k.drum(white, trim, 0, top + .9, cz, R, .3);
      for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * PI, px = Math.cos(a) * R, pz = cz + Math.sin(a) * R; k.box(white, wall, px, -1, pz, 1.7, F[1] + .6, 1.7, -a); k.col(white, trim, px, F[1] + .1, pz, .62, top - 2.6 - F[1]); k.box(white, trim, px, top - 3.1, pz, 1.7, .5, 1.5, -a); }
      for (let i = 0; i <= 40; i++) { const a = i / 40 * PI, px = Math.cos(a) * R, pz = cz + Math.sin(a) * R; k.box(white, trim, px, top - .2, pz, .22, 1.2, .22, -a); k.box(white, trim, px, F[1] + .1, pz, .16, 1, .16, -a); k.box(white, '#d9d7d0', px * .95, F[2] + .25, cz + Math.sin(a) * R * .95, .08, 1, .08, -a); }
      for (let i = 0; i < 5; i++) { const a = (i + 1) / 6 * PI; for (const [v, h] of [[1.2, 2.6], [F[1] + .6, 3.7], [F[2] + .6, 2.9]]) k.box(glass, pane, Math.cos(a) * 6.55, v, cz + Math.sin(a) * 6.55, .25, h, 1.5, -a); }
      for (const s of [-1, 1]) for (let i = 0; i < 12; i++) k.box(white, trim, s * (9.4 + i * .42), F[1] * (1 - i / 12) - .4, cz + 2.4 + i * .1, .46, .45, 2.4);                    // its two flights of stairs
      // the north portico: four columns across, two deep
      const g0 = yN - y, pz = -13 - 6.6; k.box(white, wall, 0, g0 - 1, -13 - 3.9, 18.6, 1.7, 8.6); k.box(white, trim, 0, top - 2.5, -13 - 3.7, 18.8, 2.1, 8.4); k.put(pediment(18.8, 3.5, 8.4), white, trim, k.mx(0, top - .4, -13 - 3.7, 1, 1, 1));
      for (const u of [-8, -2.8, 2.8, 8]) k.col(white, trim, u, g0 + .7, pz + .1, .68, top - 3.2 - g0); for (const u of [-8, 8]) k.col(white, trim, u, g0 + .7, pz + 3.6, .68, top - 3.2 - g0);
      k.box(glass, '#3b3f42', 0, g0 + .7, -13.05, 2.4, 4.6, .3); k.pole(white, '#e8e8e8', 0, top + 3.2, 0, .1, 9);
    });
    // the wings and the colonnades that join them
    const lowr = (dx, dz, w, h, d) => { const px = x + dx, qz = z + dz, g = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => W.ground(px + a * w / 2, qz + b * d / 2))); k.box(white, wall, px, g - .6, qz, w, h + .6, d); k.box(white, trim, px, g + h - .1, qz, w + .7, .45, d + .7); k.box(white, '#a9a79f', px, g + h + .3, qz, w - 1.6, .25, d - 1.6);
      const n = Math.max(2, Math.round(w / 3.6)), m = Math.max(1, Math.round(d / 3.6)); for (let v = 1; v < h - 2; v += 3.8) { for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.box(glass, pane, px + ((i + .5) / n - .5) * w, g + v, qz + s * d / 2, 1.3, 2.2, .16); for (let i = 0; i < m; i++) for (const s of [-1, 1]) k.box(glass, pane, px + s * w / 2, g + v, qz + ((i + .5) / m - .5) * d, .16, 2.2, 1.3); } return g; };
    for (const [s, w] of [[-1, 39], [1, 40]]) { const g = lowr(s * (26 + w / 2), 2.6, w, 4.6, 9.4); for (let i = 0; i <= 12; i++) k.col(white, trim, x + s * (26.4 + i * (w - .8) / 12), g, z + 9, .32, 4.4); k.box(white, trim, x + s * (26 + w / 2), g + 4.3, z + 8.2, w, .5, 2.4); }
    lowr(-95, 22.5, 32, 8.6, 31); lowr(-72, 21, 14, 7.2, 26); lowr(-94.5, 4.6, 9, 5.6, 6.4); lowr(79, 11.5, 26, 9.4, 42);
    { const g = W.ground(x - 73, z + 33); k.drum(white, wall, x - 73, g - .6, z + 32, 5.7, 8); k.drum(white, trim, x - 73, g + 7.2, z + 32, 6.1, .5); for (let i = -1; i < 2; i++) { const a = PI / 2 + i * .55; k.box(glass, pane, x - 73 + Math.cos(a) * 5.68, g + .8, z + 32 + Math.sin(a) * 5.68, .2, 3.6, 1.5, -a); } }   // the bowed end of the Oval Office
    k.finish(S); return { x, z, y, h: top };
  }

  // The Lincoln Memorial: 57.3 m by 36.1 m on its steps, thirty-six Doric columns 13.4 m high, the attic 30 m over the ground; it faces east down the pool.
  function lincoln(S, W) {
    const [x, z] = W.ll(38.889270, -77.050176), y = W.ground(x, z), k = kit(), stone = std('#ffffff', .75), a = '#ece7da', b = '#ddd6c6', base = 4.6;
    k.at(x, y, z, 0, () => {
      k.box(stone, b, 0, -5, 0, 48, 5 + 2, 78); k.box(stone, b, 0, 0, 0, 42, base - 1.2, 63.5); for (let i = 0; i < 3; i++) k.box(stone, a, 0, base - 1.2 + i * .4, 0, 38.6 - i * 1.2, .42, 59.8 - i * 1.2);
      for (let i = 0; i < 16; i++) k.box(stone, i % 2 ? a : b, 30 - i * .62, -1, 0, 14, (i + 1) * .32 + 1, 40);                                       // the east steps
      for (const s of [-1, 1]) k.box(stone, a, 27, -1, s * 21.6, 13, 4.6, 3.4);
      const H = 13.4, wx = 17.2, wz = 27.8; k.box(stone, '#d8d1c1', 0, base, 0, 25, H, 45.5); k.box(std('#ffffff', .95), '#2a2622', 12.5, base + .3, 0, .4, H - .8, 13.4);
      for (let i = 0; i < 12; i++) for (const s of [-1, 1]) k.col(stone, a, s * wx, base, (i / 11 - .5) * 2 * wz, 1.13, H); for (let i = 1; i < 7; i++) for (const s of [-1, 1]) k.col(stone, a, (i / 7 - .5) * 2 * wx, base, s * wz, 1.13, H);
      k.box(stone, a, 0, base + H, 0, 37, 3.1, 58.2); k.box(stone, b, 0, base + H + 3.1, 0, 38.4, .7, 59.6); k.box(stone, a, 0, base + H + 3.8, 0, 27.5, 6, 48.4); k.box(stone, b, 0, base + H + 9.8, 0, 28.5, .6, 49.4);
      for (let i = 0; i < 24; i++) for (const s of [-1, 1]) k.box(stone, b, s * 13.9, base + H + 7.6, (i / 23 - .5) * 46, .4, 1.4, 1.1);
    });
    k.finish(S); return { x, z, y, h: 30 };
  }

  // The Jefferson Memorial on the Tidal Basin: a ring of Ionic columns 12.5 m high about a round room, a shallow dome 39 m over the ground, a portico to the north.
  function jefferson(S, W) {
    const [x, z] = W.ll(38.881390, -77.036510), y = W.ground(x, z), k = kit(), stone = std('#ffffff', .72), a = '#f0ece1', b = '#e0dacc', base = 6.4, H = 12.5;
    k.at(x, y, z, 0, () => {
      k.drum(stone, b, 0, -3, 0, 46, 5); for (let i = 0; i < 8; i++) k.drum(stone, i % 2 ? a : b, 0, 0, 0, 33 - i * .9, 2 + (i + 1) * (base - 2) / 8);
      for (let i = 0; i < 14; i++) k.box(stone, i % 2 ? a : b, 0, -1, -41 + i * .7, 32, 1 + (i + 1) * base / 14, 14);
      k.drum(stone, '#d9d2c3', 0, base, 0, 15.6, H); for (let i = 0; i < 26; i++) { const t = (i + .5) / 26 * 2 * PI; k.col(stone, a, Math.cos(t) * 22.6, base, Math.sin(t) * 22.6, .8, H); }
      k.drum(stone, a, 0, base + H, 0, 24.2, 2.6); k.drum(stone, b, 0, base + H + 2.6, 0, 24.9, .5); k.drum(stone, a, 0, base + H + 3.1, 0, 17.4, 4.4); for (let i = 0; i < 4; i++) k.drum(stone, i % 2 ? b : a, 0, base + H + 7.5 + i * .5, 0, 17 - i * .8, .5);
      for (const [px, pz] of [[-11.4, -29], [-7, -29], [-2.3, -29], [2.3, -29], [7, -29], [11.4, -29], [-11.4, -25], [11.4, -25]]) k.col(stone, a, px, base, pz, .82, H);
      k.box(stone, a, 0, base + H, -25.6, 25.6, 2.6, 9); k.put(pediment(26, 3.9, 9), stone, a, k.mx(0, base + H + 2.6, -25.6, 1, 1, 1)); k.box(std('#ffffff', .95), '#35312b', 0, base, -15.5, 5, H - 1, .8);
    });
    k.finish(S); const g = new T.SphereGeometry(15.2, 40, 14, 0, 2 * PI, 0, PI / 2); g.scale(1, .62, 1); solid(S, g, std(a, .7), x, y + base + H + 9.4, z); return { x, z, y, h: 39 };
  }

  // The Capitol, 88 m to the statue: far down the Mall from every view, so its masses only.
  function capitol(S, W) {
    const [x, z] = W.ll(38.88982, -77.00905), y = W.ground(x, z) - 1, k = kit(), m = std('#ffffff', .7), a = '#efece3', b = '#dcd8cd';
    k.at(x, y, z, 0, () => {
      k.box(m, b, -26, -8, 0, 60, 10, 238); k.box(m, a, 0, 0, 0, 45, 21, 107); for (const s of [-1, 1]) { k.box(m, a, 2, 0, s * 89, 73, 22, 44); k.box(m, a, 0, 0, s * 60, 26, 19, 16); for (let i = 0; i < 12; i++) k.col(m, a, -36, 6, s * 89 + (i / 11 - .5) * 40, 1, 12); k.box(m, b, -36, 18, s * 89, 6, 3, 44); }
      for (let i = 0; i < 20; i++) k.col(m, a, -24.5, 6, (i / 19 - .5) * 96, .9, 12); k.box(m, b, -24, 18, 0, 6, 3, 104);
      k.box(m, a, 0, 21, 0, 34, 6, 34); k.drum(m, a, 0, 27, 0, 20, 7); k.drum(m, b, 0, 34, 0, 14.6, 11); for (let i = 0; i < 36; i++) { const t = i / 36 * 2 * PI; k.col(m, a, Math.cos(t) * 17.6, 34, Math.sin(t) * 17.6, .8, 9.5); } k.drum(m, a, 0, 43.5, 0, 19, 1.8); k.drum(m, a, 0, 45.3, 0, 15.6, 7);
    });
    k.finish(S, false); solid(S, new T.LatheGeometry([[15.6, 52], [15.3, 56], [13.8, 61], [11, 66], [7.4, 70], [4.4, 72], [4.4, 78], [3.1, 80], [1.4, 82], [1.3, 88], [0, 88.3]].map(p => new T.Vector2(...p)), 40), std(a, .7), x, y, z);
    return { x, z, y, h: 88 };
  }

  // ------------------------------------------------------------------ the river's bridges
  // form: girder (steel or concrete beams on piers) or arch. top: road height over the river at mid span. w: full width; w 0 takes it from the lanes. n: spans.
  const FORM = {
    'Arlington Memorial Bridge': { form: 'arch', w: 27.4, top: 13.2, n: 9, rise: .19, open: 0, col: '#d9d2c2' }, 'Francis Scott Key Bridge': { form: 'arch', w: 24, top: 26, n: 7, rise: .33, open: 1, col: '#c9bda3' },
    'Theodore Roosevelt Memorial Bridge': { w: 0, top: 12.5, span: 66, deep: 2.6, col: '#7f8f86' }, 'Francis Case Memorial Bridge': { w: 0, top: 15.5, span: 52, deep: 2.4, col: '#8a9390' },
    'Frederick Douglass Memorial Bridge': { w: 0, top: 17, span: 90, deep: 2.6, col: '#d8d8d2' }, 'Kutz Bridge': { w: 21, top: 5.4, span: 34, deep: 1.2, col: '#cfc8b8' },
    'Charles R. Fenwick Bridge': { w: 6, top: 14, span: 46, deep: 3, col: '#a9aaa6', rail: 1 }, 'Long Bridge': { w: 10, top: 8.5, span: 33, deep: 3.2, col: '#5d5650', rail: 1 },
  };
  const PLAIN = { w: 0, top: 11.5, span: 44, deep: 2.3, col: '#a5aba8' };
  function bridges(S, W, D) {
    const road = std('#d8d8d8', .92, 0, { map: scaled(K.surfaces.road(), 9) }), k = kit(), conc = std('#ffffff', .85), steel = std('#ffffff', .55, .25), rib = new Map();
    for (const B of D.bridges) {
      const F = FORM[B.name] || PLAIN, P = B.p.map(([x, z]) => [x - W.ox, z - W.oz]), w = F.w || B.lanes * 3.65 + 3.4; let L = 0; const s = P.map((p, i) => i ? (L += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])) : 0);
      const ends = [P[0], P[P.length - 1]].map(p => W.ground(...p) + .15), at = d => { d = clamp(d, 0, L); let i = 1; while (i < P.length - 1 && s[i] < d) i++; const a = P[i - 1], b = P[i], u = (d - s[i - 1]) / (s[i] - s[i - 1] || 1), l = s[i] - s[i - 1] || 1, e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, e }; };
      const rise = Math.max(0, RIVER + F.top - (ends[0] + ends[1]) / 2), yAt = d => { const u = d / L; return ends[0] + (ends[1] - ends[0]) * u + rise * Math.pow(4 * u * (1 - u), .55); };
      if (F.form === 'arch') { arched(S, W, B, F, P, L, w, ends, conc, k); continue; }
      // a ribbon: deck, both faces, underside
      const n = Math.max(2, Math.ceil(L / 14)), o = buf(), sides = buf(), pt = (d, off, dy) => { const a = at(d); return [a.x - a.e[1] * off, yAt(d) + dy, a.z + a.e[0] * off]; };
      const quad = (b, a, c, d, e, nn) => { const i = b.p.length / 3; for (const v of [a, c, d, e]) { b.p.push(...v); b.n.push(...nn); b.u.push(v[0], v[2]); } b.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
      for (let i = 0; i < n; i++) { const a = i / n * L, b = (i + 1) / n * L, e = at((a + b) / 2).e, h = w / 2, N = [-e[1], 0, e[0]]; quad(o, pt(a, h, 0), pt(b, h, 0), pt(b, -h, 0), pt(a, -h, 0), [0, 1, 0]); for (const q of [1, -1]) { const m = N.map(v => v * q); q > 0 ? quad(sides, pt(b, h, .95), pt(a, h, .95), pt(a, h, -F.deep), pt(b, h, -F.deep), m) : quad(sides, pt(a, -h, .95), pt(b, -h, .95), pt(b, -h, -F.deep), pt(a, -h, -F.deep), m); } quad(sides, pt(a, -h, -F.deep), pt(b, -h, -F.deep), pt(b, h, -F.deep), pt(a, h, -F.deep), [0, -1, 0]); }
      if (!rib.has(F.col)) rib.set(F.col, { sides: buf(), top: buf() }); const R = rib.get(F.col); for (const [src, dst] of [[o, R.top], [sides, R.sides]]) { const q = dst.p.length / 3; for (const c of 'pnu') for (const v of src[c]) dst[c].push(v); for (const i of src.i) dst.i.push(i + q); }
      const m = Math.max(1, Math.round(L / F.span)); for (let i = 1; i < m; i++) { const d = i / m * L, a = at(d), g = W.wet(a.x, a.z) ? RIVER - 4 : W.ground(a.x, a.z) - 1, ry = Math.atan2(-a.e[1], a.e[0]), t = yAt(d) - F.deep; k.box(conc, '#c8c2b4', a.x, g, a.z, 2.6, t - g - .9, w * .72, ry); k.box(conc, '#d2ccbf', a.x, t - 1, a.z, 3.2, 1, w * .92, ry); if (g < 0) k.box(conc, '#aaa598', a.x, g, a.z, 4.6, 4 + 1.6, w * .84, ry); }
    }
    for (const [col, R] of rib) { S.add(meshOf(R.top, road, false), meshOf(R.sides, std(col, .6, .1, { side: T.DoubleSide }), true)); }
    k.finish(S);
  }
  // Masonry arches: the side elevation with its openings, given its width. Memorial Bridge is filled over the arches, Key Bridge has columns standing on them.
  function arched(S, W, B, F, P, L, w, ends, conc, k) {
    const a = P[0], b = P[P.length - 1], ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), len = Math.hypot(b[0] - a[0], b[1] - a[1]), top = RIVER + F.top, land = B.name.startsWith('Arlington') ? .08 : .13, x0 = len * land, x1 = len * (1 - land), sp = (x1 - x0) / F.n, pier = F.open ? 5 : 6.4, y0 = RIVER - 3, spring = RIVER + (F.open ? 3.4 : 2.2);
    const crown = u => { const e = ends[0] + (ends[1] - ends[0]) * u; return Math.max(e, e + (top - e) * Math.min(1, 6 * u * (1 - u))); }, shape = new T.Shape(), N = 24;
    shape.moveTo(0, y0); shape.lineTo(len, y0); for (let i = N; i >= 0; i--) shape.lineTo(i / N * len, crown(i / N)); shape.closePath();
    for (let i = 0; i < F.n; i++) {
      const p = x0 + i * sp + pier / 2, q = x0 + (i + 1) * sp - pier / 2, m = (p + q) / 2, r = (q - p) / 2, h = Math.min(crown(m / len) - 1.7 - spring, r * 2 * F.rise), hole = new T.Path(); hole.moveTo(p, RIVER - 2.5); hole.lineTo(p, spring); for (let j = 1; j < 20; j++) { const t = PI * (1 - j / 20); hole.lineTo(m + Math.cos(t) * r, spring + Math.sin(t) * h); } hole.lineTo(q, spring); hole.lineTo(q, RIVER - 2.5); hole.closePath(); shape.holes.push(hole);
      if (F.open) for (const side of [-1, 1]) { const n = 5; for (let j = 0; j < n; j++) { const c = (j + .5) / n, u0 = m + side * r * (.36 + .6 * j / n), u1 = m + side * r * (.36 + .6 * (j + .74) / n), arc = u => spring + h * Math.sqrt(Math.max(0, 1 - ((u - m) / r) ** 2)) + 1.8, t = crown(((u0 + u1) / 2) / len) - 1.9, lo = Math.max(arc(u0), arc(u1)); if (t - lo < 1.5) continue; const e = new T.Path(); e.moveTo(Math.min(u0, u1), Math.min(t - .8, side > 0 ? arc(Math.min(u0, u1)) : arc(Math.min(u0, u1)))); e.lineTo(Math.max(u0, u1), arc(Math.max(u0, u1))); e.lineTo(Math.max(u0, u1), t - .6); e.lineTo((u0 + u1) / 2, t); e.lineTo(Math.min(u0, u1), t - .6); e.closePath(); shape.holes.push(e); } }
    }
    const g = new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -w / 2); solid(S, g, std(F.col, .85), a[0], 0, a[1], ang);
    const deck = buf(), c = Math.cos(ang), s = Math.sin(ang), at = (u, v, dy) => [a[0] + u * len * c + v * s, crown(u) + dy, a[1] - u * len * s + v * c]; const strip = (v0, v1, dy, D2) => { for (let i = 0; i < N; i++) { const q = D2.p.length / 3; for (const p of [at(i / N, v1, dy), at((i + 1) / N, v1, dy), at((i + 1) / N, v0, dy), at(i / N, v0, dy)]) { D2.p.push(...p); D2.n.push(0, 1, 0); D2.u.push(p[0], p[2]); } D2.i.push(q, q + 1, q + 2, q, q + 2, q + 3); } };
    strip(-w / 2 + 4.4, w / 2 - 4.4, .12, deck); S.add(meshOf(deck, std('#d8d8d8', .92, 0, { map: scaled(K.surfaces.road(), 9) })));
    k.at(a[0], 0, a[1], ang, () => { for (let i = 0, n = Math.round(len / 6); i < n; i++) for (const v of [-1, 1]) k.box(conc, F.col, (i + .5) / n * len, crown((i + .5) / n) - .1, v * (w / 2 - .3), len / n * .96, 1.2, .45); for (let i = 0; i <= F.n; i++) for (const v of [-1, 1]) k.box(conc, F.col, x0 + i * sp, y0, v * w / 2, pier * .8, spring + 2 - y0 + (F.open ? 0 : 1.5), 3.2); });
  }

  // ------------------------------------------------------------------ trees
  // kinds: 0 broadleaf, 1 cherry, 2 evergreen. Colour by season; blossom: the cherries in flower.
  const LEAF = { summer: [['#4a6530', '#55713a', '#3f5a2b', '#5f7a3f', '#4c6a3a'], ['#54703a', '#5d7a42'], ['#33492c', '#2c4229']],
    spring: [['#7d9350', '#8a9c58', '#708648', '#93995c', '#7f8f52', '#8e8a5a'], ['#7f9650', '#8aa058'], ['#3a5030', '#33492d']] };
  const BLOOM = ['#eccbd4', '#e6b9c6', '#efd6dc', '#dfa9ba', '#ebc5cf'];
  function trees(S, W, D, o) {
    const cols = LEAF[o.season] || LEAF.summer, bloom = o.blossom ?? o.season === 'spring', cells = new Map(), R = rng(1912), lite = small(), near = o.near ?? (lite ? 160 : 330), mid = o.mid ?? (lite ? 500 : 950), reach = o.reach;
    const leaf = K.leaves, bark = std('#4a3b2e', .95), dark = std('#33251f', .9), trunk = new T.CylinderGeometry(.6, 1, 1, 6, 1, true); trunk.translate(0, .5, 0);
    const add = (cell, key, geo, mat, col, x, y, z, a, b, c, ry, tilt = 0, shadow) => { const k = cell + key; if (!cells.has(k)) cells.set(k, { geo, mat, shadow, L: [] }); cells.get(k).L.push(x, y, z, a, b, c, ry, tilt, col); };
    let n = 0;
    for (let i = 0; i < D.t.length; i += 4) {
      const x = D.t[i] - W.ox, z = D.t[i + 1] - W.oz, h = D.t[i + 2], kind = D.t[i + 3], d = Math.hypot(x - o.eye[0], z - o.eye[1]), r1 = R(), r2 = R(), r3 = R(); if (d > reach || W.skip?.(x, z)) continue;
      const far = d > mid; if (d > mid * 2.4 && kind !== 1 && r3 > .55) continue;                      // far woods: fewer, broader crowns
      const y = W.ground(x, z), pick = kind === 1 && bloom ? BLOOM : cols[kind], col = pick[Math.floor(r1 * pick.length)], cell = far ? `${Math.floor(x / 1400)}_${Math.floor(z / 1400)}` : `${Math.floor(x / 420)}_${Math.floor(z / 420)}`, ry = r2 * 6.28; n++;
      if (kind === 1) {   // a cherry: low and wide, on several leaning stems
        const w = h * (.52 + r1 * .14), hh = h * .4;
        if (d < near) { for (let q = 0; q < 4; q++) { const a = ry + q * 1.571 + r3; add(cell, 'n', leaf.clump(true), leaf.mat, pick[(q + Math.floor(r2 * 5)) % pick.length], x + Math.cos(a) * w * .5, y + h * (.55 + .14 * Math.sin(q * 2.3 + r1 * 6)), z + Math.sin(a) * w * .5, w * .72, hh * .8, w * .72, a, 0, true); add(cell, 'k', trunk, dark, '#ffffff', x, y + h * .13, z, h * .022, h * .42, h * .022, a, .62, true); } add(cell, 'n', leaf.clump(true), leaf.mat, col, x, y + h * .74, z, w * .7, hh * .62, w * .7, ry, 0, true); add(cell, 't', trunk, dark, '#ffffff', x, y - .3, z, h * .036, h * .3, h * .036, ry, 0, true); }
        else add(cell, far ? 'f' : 'm', far ? leaf.far : leaf.clump(false), leaf.mat, col, x, y + h * .56, z, w * 1.12, hh * 1.05, w * 1.12, ry, 0, !far);
        continue;
      }
      const w = kind === 2 ? h * .25 : h * (.27 + r1 * .1), th = kind === 2 ? .12 : .26, cy = y + h * (th + (1 - th) / 2), hh = h * (1 - th) * .54, k = far && d > mid * 2.4 ? 1.3 : 1;
      if (d < near) { add(cell, 'n', leaf.clump(true), leaf.mat, col, x, cy, z, w * 1.05, hh, w * 1.05, ry, 0, true); if (kind === 0) for (let q = 0; q < 2; q++) { const a = ry + q * 2.6; add(cell, 'm', leaf.clump(false), leaf.mat, pick[(q + Math.floor(r3 * 5)) % pick.length], x + Math.cos(a) * w * .55, cy - hh * (.1 + q * .3), z + Math.sin(a) * w * .55, w * .7, hh * .55, w * .7, a, 0, true); } }
      else add(cell, far ? 'f' : 'm', far ? leaf.far : leaf.clump(false), leaf.mat, col, x, cy, z, w * 1.12 * k, hh * 1.05, w * 1.12 * k, ry, 0, !far);
      if (d < mid * .8) add(cell, 't', trunk, bark, '#ffffff', x, y - .4, z, h * .02 + .06, h * (th + .22), h * .02 + .06, ry, 0, d < near);
    }
    const M = new T.Matrix4(), Q = new T.Quaternion(), E2 = new T.Euler(), c = new T.Color(), g = new T.Group(); g.name = 'Trees';
    for (const { geo, mat, shadow, L } of cells.values()) {
      const m = L.length / 9, G = new T.BufferGeometry(); for (const a in geo.attributes) G.setAttribute(a, geo.attributes[a]); G.setIndex(geo.index); const im = new T.InstancedMesh(G, mat, m), box = new T.Box3();
      for (let i = 0; i < m; i++) { const q = i * 9; Q.setFromEuler(E2.set(0, L[q + 6], L[q + 7], 'YXZ')); M.compose(V(L[q], L[q + 1], L[q + 2]), Q, V(L[q + 3], L[q + 4], L[q + 5])); im.setMatrixAt(i, M); im.setColorAt(i, c.set(L[q + 8])); box.expandByPoint(V(L[q], L[q + 1], L[q + 2])); }
      G.boundingSphere = box.expandByScalar(22).getBoundingSphere(new T.Sphere());      // so a cell out of view is not drawn
      im.castShadow = !!shadow; im.receiveShadow = true; g.add(im);
    }
    S.add(g); return { group: g, n };
  }

  // ------------------------------------------------------------------ the whole set
  async function build(S, o) {
    const D = await load(), [ox, oz] = [(o.at[1] - LON0) * KX, -(o.at[0] - LAT0) * KZ], G1 = terrain(D, ox, oz), G4 = terrain(D, ox, oz, 4), NEAR = 1100, season = o.season || 'summer', reach = o.reach || 5200;
    const gap = (i, j) => Math.hypot(clamp(0, i * 1000 - ox, i * 1000 + 1000 - ox), clamp(0, j * 1000 - oz, j * 1000 + 1000 - oz)), G = { H: (x, z) => (gap(Math.floor((x + ox) / 1000), Math.floor((z + oz) / 1000)) < NEAR ? G1 : G4).H(x, z) };
    const W = { ox, oz, ground: G.H, ll: (lat, lon) => [(lon - LON0) * KX - ox, -(lat - LAT0) * KZ - oz], landmarks: {} }, mv = P => P.map(r => r.map(([x, z]) => [x - ox, z - oz]));
    const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const river = D.river.map(mv); W.wet = (x, z) => river.some(p => pip(x, z, p[0]) && !p.slice(1).some(h => pip(x, z, h)));
    // ---- light and air, as every scene's (core/look.js, core/sky.js)
    const p = window.LOOK ? LOOK.pick(S, o.look || 'day', SC._h.P) : SC._h.P.day; K.sky(S, p.sky); K.lights(S, { ...p.li, size: o.shadow || 420, at: [0, 0, 0] }); S.exposure = p.exp;
    Object.assign(S.scene.fog, { near: o.fog?.[0] ?? 1500, far: o.fog?.[1] ?? 9500 }); S.near = 1.5; S.far = 14000; await pause();
    // ---- ground: fine tiles by the origin, coarse ones beyond
    const mats = grounds(season), have = new Map(), key = t => t.i + '_' + t.j, dist = t => gap(t.i, t.j);
    for (const t of D.coarse) if (dist(t) < reach + 1500) have.set(key(t), t); for (const t of D.fine) if (dist(t) < (o.fine || 1300)) have.set(key(t), t);
    const parts = new Map(); for (const t of have.values()) { const near = dist(t) < NEAR, cell = near ? key(t) : `${t.i >> 1}_${t.j >> 1}f`; for (let c = 0; c < 6; c++) { if (!t.P[c].length) continue; const q = cell + '/' + c; if (!parts.has(q)) parts.set(q, { c, b: buf() }); drape(near ? G1 : G4, t.P[c].map(mv), {}, parts.get(q).b); } await pause(); }
    for (const { c, b } of parts.values()) if (b.i.length) { const m = meshOf(b, mats[c]); m.name = 'Ground'; S.add(m); }
    // beyond the survey, low hazy country to the horizon
    { const x0 = D.x0 - ox + .5, z0 = D.z0 - oz + .5, x1 = x0 + (D.nx - 2) * D.step, z1 = z0 + (D.nz - 2) * D.step, far = 15000, sh = new T.Shape([[-far, far], [far, far], [far, -far], [-far, -far]].map(q => new T.Vector2(...q))); sh.holes.push(new T.Path([[x0, -z0], [x1, -z0], [x1, -z1], [x0, -z1]].map(q => new T.Vector2(...q)))); const m = new T.Mesh(new T.ShapeGeometry(sh), std('#5c6a48', 1)); m.rotation.x = -PI / 2; m.position.y = 3; S.add(m); }
    // ---- water: the river at its level, ponds and pools at theirs, and the walls round them
    const water = K.water(S, { y: RIVER, w: 16000, d: 16000, rep: 420, col: '#33505a', rough: .2 }); water.name = 'Potomac'; W.water = water;
    Object.assign(water.material, { roughness: .42, clearcoat: 0, envMapIntensity: .55, specularIntensity: .7 });
    const quay = buf(), bank = buf(), skirt = (P, y1) => { for (const r of P) r.forEach(([x, z], i) => { const [a, b] = r[(i + 1) % r.length], l = Math.hypot(a - x, b - z); if (l < .05) return; const wall = x + ox < -1440 && z + oz > -1420 ? bank : quay, q = wall.p.length / 3, n = [(b - z) / l, 0, -(a - x) / l]; for (const v of [[x, G.H(x, z), z], [a, G.H(a, b), b], [a, y1, b], [x, y1, z]]) { wall.p.push(...v); wall.n.push(...n); wall.u.push(v[0] + v[2], v[1]); } wall.i.push(q, q + 1, q + 2, q, q + 2, q + 3); }); };
    river.forEach(q => skirt(q, RIVER - 1.4)); const pool = water.material.clone(); pool.normalMap = water.material.normalMap; Object.assign(pool, { color: C('#3a4c50'), roughness: .3, envMapIntensity: 1 }); pool.normalScale = new T.Vector2(.12, .1);
    for (const { y, p: q } of D.still) { const P = mv(q); if (Math.hypot(P[0][0][0], P[0][0][1]) > 3200) continue; skirt(P, y - .5); const s = new T.Shape(P[0].map(([a, b]) => new T.Vector2(a, -b))); for (const h of P.slice(1)) s.holes.push(new T.Path(h.map(([a, b]) => new T.Vector2(a, -b)))); const g = new T.ShapeGeometry(s), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 16000, u.getY(i) / 16000); const m = new T.Mesh(g, pool); m.rotation.x = -PI / 2; m.position.y = y; m.receiveShadow = true; S.add(m); }
    S.add(meshOf(quay, std('#8f897c', .95, 0, { side: T.DoubleSide })), meshOf(bank, std('#4d4734', .98, 0, { side: T.DoubleSide })));   // walled along the city, earth on the islands and Virginia's side await pause();
    // ---- buildings: the shared city's own walls and roofs (lib.js realCity), each lifted to its ground
    { const E2 = { c: o.at, shared: true, b: [], m: [] }, dm = r => r.flatMap(([a, b]) => [Math.round(a * 10), Math.round(b * 10)]);
      const mine = [[38.88139, -77.03651, 34], [38.88927, -77.05018, 40], [38.88982, -77.00905, 110]].map(([a, b, r]) => [...W.ll(a, b), r]);      // built by hand below
      D.b.forEach((b, i) => { const P = mv(b.p), [x, z] = P[0][0], d = Math.hypot(x, z); if (mine.some(q => Math.hypot(x - q[0], z - q[1]) < q[2])) return; if (d > reach || (d > 2600 && b.h < 11)) return; let lo = 1e9, mean = 0; for (const [a, c] of P[0]) { const h = G.H(a, c); lo = Math.min(lo, h); mean += h / P[0].length; }
        const rings = P.map(dm), top = Math.round((mean + b.h) * 10); E2.b.push([Math.max(20, top - Math.round(mean * 10)), 1800 + b.k, ...rings]); E2.m.push([[], [], [[Math.round((lo - .8) * 10), top, ...rings]]]); });
      const styles = ['deco', 'brick', 'white', 'glass'], city = (glass, base, share) => { const g = K.realCity(S, E2, { detail: false, lit: o.lit ?? p.lit, seed: 38, filter: (x, z, h, y) => (y === 1803) === glass, style: (h, y) => y === 1800 && h < 10 ? 'stone' : styles[y - 1800] }).group; g.traverse(m => { if (m.name === 'Building walls') { const c = m.geometry.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] = base + c[i] * share; } }); };
      city(false, .82, .42); city(true, .5, .6);       // paler than New York's: limestone, marble and concrete, few of them dark
      await pause(); }
    // ---- the landmarks and bridges
    for (const [n, f, r] of [['monument', monument, 1e9], ['whiteHouse', whiteHouse, 3000], ['lincoln', lincoln, 4500], ['jefferson', jefferson, 4500], ['capitol', capitol, 6500]]) { const at = { monument: [LAT0, LON0], whiteHouse: [38.89768, -77.03655], lincoln: [38.88927, -77.05018], jefferson: [38.88139, -77.03651], capitol: [38.88982, -77.00905] }[n], q = W.ll(...at); if (Math.hypot(...q) < r) W.landmarks[n] = f(S, W); await pause(); }
    bridges(S, W, D); await pause();
    W.trees = trees(S, W, D, { season, blossom: o.blossom, reach: Math.min(reach, o.treeReach || 3800), eye: o.eye || [0, 0], near: o.near, mid: o.mid }); await pause();
    return W;
  }

  K.dc = { build, load, RIVER, credit: 'City of Washington, D.C. open data (CC BY 4.0) · © OpenStreetMap contributors (ODbL) · USGS 3D Elevation Program' };
})();
