// 616 | Washington, D.C.: what its scenes share (scenes/dc.js). Four real places, each a compact set of a few hundred
// metres seen from close by, and one light backdrop round them all, so that no view shows an edge. The places as they
// stand: nobody in them, nothing from a film. The landmarks themselves: districts/dc-landmarks.js.
//
//   const W = await K.dc.build(S, { place: 'river' | 'monument' | 'whitehouse' | 'hains', at: [lat, lon], season, look, eye })
//   W.ll(lat, lon) -> [x, z]   W.ground(x, z) -> height   W.kind(x, z) -> ground class   W.site -> what the survey has here
//   then the shared parts: W.trees, W.tufts, W.bank, W.quay, W.lamps, W.benches, W.flags, W.hedges, W.rail, W.petals
//
// Data: data/s/dc.bin, made by tools/dc/ (sources and licences: tools/dc/fetch.py). Metres about the Monument, true
// heights: y = 0 at sea level, the river at RIVER. Attribution the data asks for: K.dc.credit.
(() => {
  'use strict';
  const T = THREE, { std, rng, C, tex, cv } = K, PI = Math.PI, TAU = PI * 2;
  const LAT0 = 38.889484, LON0 = -77.035242, KX = 86761, KZ = 111013, RIVER = .3;   // tools/dc/frame.py
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pause = () => K.slice ? K.slice() : null;
  const small = () => innerWidth < 760, cached = {}, once = (k, f) => cached[k] ??= f();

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
    const pt = k => { x += s(); z += s(); return [x / k, z / k]; }, many = f => { const L = []; for (let n = u(); n > 0; n--) L.push(f()); return L; }, zero = () => { x = z = 0; };
    const poly = k => many(() => many(() => pt(k))), word = () => { const m = u(); return String.fromCharCode(...b.subarray(o, o += m)); };
    const heights = k => { const h = { x0: s() / 10, z0: s() / 10, step: u(), nx: u(), nz: u() }; h.h = new Float32Array(h.nx * h.nz); for (let j = 0, i = 0; j < h.nz; j++) for (let n = 0, v = 0; n < h.nx; n++) h.h[i++] = (v += s()) / k; return h; };
    if (String.fromCharCode(...b.subarray(0, 3)) !== 'DC3') throw new Error('data/s/dc.bin: not the format districts/dc.js reads');
    const D = { wide: heights(10), place: {} }; zero(); D.land = [0, 1, 2].map(() => many(() => poly(2)));
    zero(); D.river = many(() => poly(1)); zero(); D.still = many(() => ({ y: s() / 20, p: poly(10) })); zero(); D.blocks = many(() => ({ h: u() / 5, k: u(), p: poly(2) }));
    zero(); D.scatter = many(() => { const p = pt(1), v = u(); return [...p, Math.floor(v / 5), v % 5]; }); zero(); D.bridges = many(() => ({ name: word(), lanes: u(), p: many(() => pt(10)) }));
    while (o < b.length) {
      const name = word(), q = D.place[name] = { x: s(), z: s(), r: u() }; q.wide = heights(50); x = q.x * 20; z = q.z * 20;
      q.ground = Array.from({ length: 7 }, () => many(() => poly(20))); q.shore = many(() => many(() => pt(20))); q.b = many(() => ({ h: u() / 10, k: u(), p: poly(20) }));
      q.trees = many(() => { const p = pt(20), v = u(); return [...p, Math.floor(v / 5) / 2, v % 5]; });
      for (const n of ['lamp', 'bench', 'pole', 'shrub']) q[n] = many(() => pt(20)); for (const n of ['hedge', 'fence', 'wall']) q[n] = many(() => many(() => pt(20)));
    }
    return D;
  }

  // ------------------------------------------------------------------ the ground's shape
  // Two flat triangles to a grid square, split from its north-west corner: everything that lies on the ground is cut along
  // the same lines (drape), so surfaces side by side meet exactly.
  // m: every how many points of the survey's grid. blend: a place's heights ease into the backdrop's at its edge.
  function terrain(D, ox, oz, m = 1, blend) {
    const st = D.step * m, at = (i, j) => D.h[clamp(j * m, 0, D.nz - 1) * D.nx + clamp(i * m, 0, D.nx - 1)];
    const raw = (x, z) => {
      const gx = (x + ox - D.x0) / st, gz = (z + oz - D.z0) / st, i = Math.floor(gx), j = Math.floor(gz), p = gx - i, q = gz - j, a = at(i, j), d = at(i + 1, j + 1);
      if (p >= q) { const b = at(i + 1, j); return a + (b - a) * p + (d - b) * q; }
      const c = at(i, j + 1); return a + (c - a) * q + (d - c) * p;
    };
    const H = blend ? (x, z) => blend(x, z, raw) : raw;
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
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); if (b.u.length) g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); if (b.c) g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
    g.setIndex(b.i); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  }
  const quad = (b, P, n, U) => { const q = b.p.length / 3; P.forEach((v, i) => { b.p.push(...v); b.n.push(...n); b.u.push(...(U ? U[i] : [v[0] + v[2], v[1]])); }); b.i.push(q, q + 1, q + 2, q, q + 2, q + 3); };

  // ------------------------------------------------------------------ surfaces
  let sward, mottle;
  // Mown grass, 9 m to a tile: short blades in every direction, nothing large enough to be seen repeating.
  const turf = () => sward ??= K.shared(tex(cv(512, 512, g => {
    const R = rng(1791); g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, 512, 512); g.lineWidth = 1.3;
    for (let i = 0; i < 26000; i++) { const x = R() * 512, y = R() * 512, a = R() * 6.28, l = 3 + R() * 6, v = 178 + R() * 77 | 0; g.strokeStyle = `rgba(${v - 4},${v},${v - 22},.55)`; for (const u of x < 10 ? [0, 512] : x > 502 ? [0, -512] : [0]) for (const w of y < 10 ? [0, 512] : y > 502 ? [0, -512] : [0]) { g.beginPath(); g.moveTo(x + u, y + w); g.lineTo(x + u + Math.cos(a) * l, y + w + Math.sin(a) * l); g.stroke(); } }
  })));
  const sod = () => pair('sod', 1024, (g, b, n) => {
    const R = rng(1802); g.fillStyle = '#5c5a48'; g.fillRect(0, 0, n, n); b.fillStyle = '#202020'; b.fillRect(0, 0, n, n); g.lineCap = b.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const x = R() * n, y = R() * n, q = 20 + R() * 70, k = g.createRadialGradient(x, y, 0, x, y, q), t = R() < .5 ? '46,46,30' : '150,136,96'; k.addColorStop(0, `rgba(${t},${.2 + R() * .3})`); k.addColorStop(1, `rgba(${t},0)`); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }
    const N = 30000; for (let i = 0; i < N; i++) { const u = i / N, x = R() * n, y = R() * n, a = R() * TAU, l = 9 + R() * 17, v = 92 + u * 118 + R() * 46 | 0, dry = R() < .13, c = (R() - .5) * 9, w = 1.3 + R() * 1.3, dx = Math.cos(a) * l, dy = Math.sin(a) * l; g.strokeStyle = dry ? `rgb(${Math.min(255, v * 1.12) | 0},${v | 0},${v * .7 | 0})` : `rgb(${v * (.86 + R() * .1) | 0},${v},${v * .62 | 0})`; b.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = b.lineWidth = w;
      for (const ox of x < 30 ? [0, n] : x > n - 30 ? [0, -n] : [0]) for (const oy of y < 30 ? [0, n] : y > n - 30 ? [0, -n] : [0]) for (const e of [g, b]) { e.beginPath(); e.moveTo(x + ox, y + oy); e.quadraticCurveTo(x + ox + dx / 2 - dy / l * c, y + oy + dy / 2 + dx / l * c, x + ox + dx, y + oy + dy); e.stroke(); } }
  });
  // A tint laid over kilometres and one over tens of metres, multiplied into any ground surface: no lawn or block is one flat colour.
  function broad(mat, amount, mow, lawn) {   // mow: [bearing, width] of the mower's stripes
    mottle ??= K.shared(tex(cv(256, 256, g => {
      const R = rng(38), im = g.createImageData(256, 256), L = [4, 9, 23, 51].map(n => ({ n, v: Float32Array.from({ length: n * n }, () => R()) }));
      for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i += 4) { let s = 0, w = 0; for (const { n, v } of L) { const a = x / 256 * n, b = y / 256 * n, p = a | 0, q = b | 0, u = a - p, t = b - q, e = u * u * (3 - 2 * u), f = t * t * (3 - 2 * t), r = (p + 1) % n, c = (q + 1) % n, k = 1 / Math.sqrt(n); s += k * ((v[q * n + p] * (1 - e) + v[q * n + r] * e) * (1 - f) + (v[c * n + p] * (1 - e) + v[c * n + r] * e) * f); w += k; } im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * s / w; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0);
    }), false));
    mat.onBeforeCompile = sh => {
      sh.uniforms.dcTint = { value: mottle }; sh.vertexShader = 'varying vec2 dcP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndcP = (modelMatrix * vec4(transformed, 1.)).xz;');
      sh.fragmentShader = 'varying vec2 dcP; uniform sampler2D dcTint;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float dcT = .55 * texture2D(dcTint, dcP / 830.).r + .45 * texture2D(dcTint, dcP.yx / 97.).r; diffuseColor.rgb *= 1. + ${amount.toFixed(2)} * (dcT - .5) * vec3(1.15, 1., .8);${lawn != null ? ` { float a = texture2D(dcTint, dcP / 31.).r, b = texture2D(dcTint, dcP.yx / 8.7).g, c = texture2D(dcTint, dcP / 1.9).b, w = a * .5 + b * .32 + c * .18, l = dot(diffuseColor.rgb, vec3(.33));
          vec3 far = texture2D(map, vUv * .173 + .37).rgb; diffuseColor.rgb *= .62 + .9 * far.g; diffuseColor.rgb *= mix(vec3(.72, .8, .74), vec3(1.2, 1.12, 1.), smoothstep(.36, .62, w));
          float dry = smoothstep(${(.66 - lawn * .2).toFixed(3)}, ${(.76 - lawn * .2).toFixed(3)}, w), bare = smoothstep(${(.78 - lawn * .22).toFixed(3)}, ${(.84 - lawn * .22).toFixed(3)}, w + (c - .5) * .12); diffuseColor.rgb = mix(diffuseColor.rgb, l * vec3(1.62, 1.3, .74), dry * .8); diffuseColor.rgb = mix(diffuseColor.rgb, (.45 + l * 1.4) * vec3(.33, .25, .155), bare * .85); }` : ''}${mow ? ` diffuseColor.rgb *= 1. + .055 * smoothstep(-.12, .12, sin(dot(dcP, vec2(${Math.cos(mow[0]).toFixed(4)}, ${Math.sin(mow[0]).toFixed(4)})) * ${(PI / mow[1]).toFixed(4)})) - .0275;` : ''}`);
    };
    mat.customProgramCacheKey = () => 'dc-broad' + amount + (mow || '') + ' ' + lawn;
    return mat;
  }
  const scaled = (t, m) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(1 / m, 1 / m); return c; };
  // One drawing of a surface and one of its relief.
  const pair = (key, n, draw) => once(key, () => { const a = cv(n, n, () => {}), b = cv(n, n, () => {}); draw(a.getContext('2d'), b.getContext('2d'), n); return { map: K.shared(tex(a)), bumpMap: K.shared(tex(b, false)) }; });
  const speck = (g, R, n, w, cols, a, s = 2) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * R(); g.fillStyle = cols[R() * cols.length | 0]; g.fillRect(R() * w, R() * w, 1 + R() * s, 1 + R() * s); } g.globalAlpha = 1; };
  // Cut stone in courses. rows x across blocks to a tile, joint in pixels, tone: how far one block differs from the next.
  const ashlar = (key, rows, across, joint, tone, streak = 0) => pair(key, 1024, (g, b, n) => {
    const R = rng(key.length * 77 + rows), h = n / rows; g.fillStyle = '#9a958a'; g.fillRect(0, 0, n, n); b.fillStyle = '#404040'; b.fillRect(0, 0, n, n);
    for (let j = 0; j < rows; j++) for (let i = -1; i < across; i++) { const w = n / across, x = (i + (j % 2) * .5) * w, v = 255 - R() * tone, t = R() * 8; g.fillStyle = `rgb(${v | 0},${v - 2 - t * .4 | 0},${v - 6 - t | 0})`; g.fillRect(x + joint / 2, j * h + joint / 2, w - joint, h - joint); const q = 190 + R() * 50 | 0; b.fillStyle = `rgb(${q},${q},${q})`; b.fillRect(x + joint, j * h + joint, w - joint * 2, h - joint * 2); }
    speck(g, R, 9000, n, ['#8a8478', '#ffffff', '#b8b0a0'], .22); speck(b, R, 16000, n, ['#808080', '#ffffff'], .3);
    for (let i = 0; i < streak; i++) { g.fillStyle = `rgba(96,88,74,${R() * .05})`; g.fillRect(R() * n, R() * n, 2 + R() * 9, 60 + R() * 420); }
  });
  const paving = () => pair('paving', 1024, (g, b, n) => { // granite slabs, four to a tile each way
    const R = rng(1901), s = n / 4; g.fillStyle = '#6f6b64'; g.fillRect(0, 0, n, n); b.fillStyle = '#303030'; b.fillRect(0, 0, n, n);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 214 + R() * 34 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); b.fillStyle = '#c0c0c0'; b.fillRect(i * s + 4, j * s + 4, s - 8, s - 8); }
    speck(g, R, 30000, n, ['#6b6660', '#ffffff', '#a39a8c', '#4c4a48'], .4); speck(b, R, 9000, n, ['#a0a0a0', '#e8e8e8'], .4);
  });
  const concrete = joints => pair('concrete' + joints, 1024, (g, b, n) => { // joints: four poured bays along the tile's height
    const R = rng(1935 + joints); g.fillStyle = '#e6e1d6'; g.fillRect(0, 0, n, n); b.fillStyle = '#b0b0b0'; b.fillRect(0, 0, n, n);
    if (joints) for (let j = 0; j < 4; j++) { const v = 214 + R() * 30 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 13})`; g.fillRect(0, j * n / 4, n, n / 4); }
    for (let i = 0; i < 90; i++) { const x = R() * n, y = R() * n, q = 20 + R() * 120, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, R() < .6 ? `rgba(110,102,88,${.05 + R() * .13})` : `rgba(255,252,242,${.06 + R() * .12})`); k.addColorStop(1, 'rgba(120,110,95,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }
    speck(g, R, 42000, n, ['#8f887a', '#ffffff', '#b3ab9b', '#6d675c'], .4, 1.4); speck(b, R, 42000, n, ['#707070', '#ffffff', '#909090'], .5, 1.4);
    for (let i = 0; i < 900; i++) { b.fillStyle = `rgba(${R() < .5 ? 60 : 230},${R() < .5 ? 60 : 230},128,.08)`; b.fillRect(0, R() * n, n, 1); }
    if (joints) for (let j = 0; j < 4; j++) { const y = j * n / 4; g.fillStyle = '#57524a'; g.fillRect(0, y, n, 5); g.fillStyle = 'rgba(80,74,64,.25)'; g.fillRect(0, y + 5, n, 7); b.fillStyle = '#101010'; b.fillRect(0, y, n, 7); for (const x of [0, n - 8]) { g.fillStyle = 'rgba(70,78,48,.5)'; g.fillRect(x, y, 8, n / 4); } }
    for (let i = 0; i < 5; i++) { let x = R() * n, y = R() * n, a = R() * TAU; for (const [c, w, l] of [[g, 'rgba(60,54,46,.75)', 1.6], [b, '#202020', 2.4]]) { c.strokeStyle = w; c.lineWidth = l; } g.beginPath(); b.beginPath(); g.moveTo(x, y); b.moveTo(x, y); for (let k = 0; k < 26; k++) { a += (R() - .5) * .9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); b.lineTo(x, y); } g.stroke(); b.stroke(); }
  });
  const asphalt = () => pair('asphalt', 1024, (g, b, n) => { // a well-kept drive: fine stone in dark binder, faintly worn
    const R = rng(1600); g.fillStyle = '#6c6b69'; g.fillRect(0, 0, n, n); b.fillStyle = '#808080'; b.fillRect(0, 0, n, n);
    for (let i = 0; i < 70; i++) { const x = R() * n, y = R() * n, q = 40 + R() * 150, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, R() < .5 ? 'rgba(50,49,48,.16)' : 'rgba(150,147,140,.14)'); k.addColorStop(1, 'rgba(100,100,98,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }
    speck(g, R, 90000, n, ['#4a4948', '#8d8a84', '#a9a59c', '#5c5a57', '#76736f'], .85, 1.8); speck(b, R, 60000, n, ['#303030', '#ffffff', '#b0b0b0'], .7, 1.8);
  });
  // Granite setts in a running bond, eight courses to a tile, each its own grey.
  const granite = () => pair('granite', 1024, (g, b, n) => {
    const R = rng(1848), rows = 8, h = n / rows; g.fillStyle = '#5d5a55'; g.fillRect(0, 0, n, n); b.fillStyle = '#303030'; b.fillRect(0, 0, n, n);
    for (let j = 0; j < rows; j++) for (let i = -1; i < 5; i++) { const w = n / 5, x = (i + (j % 2) * .5) * w, v = 176 + R() * 58 | 0, t = R() * 9 | 0; for (const u of i < 0 ? [0, n] : [0]) { g.fillStyle = `rgb(${v},${v - 2 - t / 2 | 0},${v - 6 - t})`; g.fillRect(x + u + 2, j * h + 2, w - 4, h - 4); b.fillStyle = '#c0c0c0'; b.fillRect(x + u + 4, j * h + 4, w - 8, h - 8); } }
    for (let i = 0; i < 46; i++) { const x = R() * n, y = R() * n, q = 14 + R() * 90, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, `rgba(70,64,54,${.06 + R() * .14})`); k.addColorStop(1, 'rgba(90,84,74,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }
    speck(g, R, 60000, n, ['#5b5854', '#ffffff', '#8b857b', '#3f3d3b'], .5, 1.5); speck(b, R, 20000, n, ['#909090', '#f0f0f0'], .4);
  });
  const rockTex = () => pair('rock', 512, (g, b, n) => { const R = rng(77); g.fillStyle = '#d0ccc4'; g.fillRect(0, 0, n, n); b.fillStyle = '#808080'; b.fillRect(0, 0, n, n);
    for (let i = 0; i < 90; i++) { const x = R() * n, y = R() * n, q = 14 + R() * 80, k = g.createRadialGradient(x, y, 0, x, y, q), t = ['84,80,66', '110,116,88', '236,232,222', '70,66,60'][R() * 4 | 0]; k.addColorStop(0, `rgba(${t},${.12 + R() * .24})`); k.addColorStop(1, `rgba(${t},0)`); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }
    speck(g, R, 16000, n, ['#8c867a', '#f4f0e6', '#6a655b', '#b3aa98'], .5, 1.8); speck(b, R, 12000, n, ['#303030', '#ffffff'], .5, 2.4);
  });
  const barkTex = () => pair('bark', 256, (g, b, n) => { const R = rng(7); g.fillStyle = '#c8c0b4'; g.fillRect(0, 0, n, n); b.fillStyle = '#909090'; b.fillRect(0, 0, n, n); for (let i = 0; i < 420; i++) { const x = R() * n, y = R() * n, l = 24 + R() * 80, v = R(), w = 1.5 + R() * 4; for (const [c, k] of [[g, v > .5 ? '#ece4d8' : '#6d6459'], [b, v > .5 ? '#ffffff' : '#101010']]) { c.strokeStyle = k; c.globalAlpha = .5; c.lineWidth = w; for (const d of [-n, 0]) { c.beginPath(); c.moveTo(x, y + d); c.quadraticCurveTo(x + (R() - .5) * 14, y + d + l / 2, x + (R() - .5) * 12, y + d + l); c.stroke(); } } } g.globalAlpha = b.globalAlpha = 1; });
  // Lays a texture on by the place in the world, in metres, from each flat face's own direction: parts of any size share one stone.
  function world(mat, m) {
    mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      { mat4 dcM = modelMatrix;
      #ifdef USE_INSTANCING
        dcM = dcM * instanceMatrix;
      #endif
      vec3 dcW = (dcM * vec4(position, 1.)).xyz, dcN = normalize(mat3(dcM) * normal);
      vUv = (abs(dcN.y) > .7 ? dcW.xz : vec2(dot(dcW.xz, normalize(vec2(dcN.z, -dcN.x) + 1e-5)), dcW.y)) / ${m.toFixed(3)}; }`); };
    mat.customProgramCacheKey = () => 'dc-world' + m; return mat;
  }
  const stone = (key, col, rough, tile, t, bump = .02) => once('mat' + key, () => K.shared(world(std(col, rough, 0, { map: t.map, bumpMap: t.bumpMap, bumpScale: bump }), tile)));
  function grounds(season, { walk, mow, road, worn = .25 } = {}) {
    const s = K.surfaces, spring = season === 'spring', lawn = scaled(sod().map, 2.6), lawnB = scaled(sod().bumpMap, 2.6), rough = scaled(turf(), 7), slab = walk === 'concrete' ? concrete(0) : paving(), relief = (t, m, k) => ({ map: scaled(t, m), bumpMap: scaled(t, m), bumpScale: k });
    return [ // tools/dc/build.py CLASSES: city, grass, wood, road, walk, trail, bed
      broad(std('#a39f94', .95, 0, { map: scaled(s.walk(), 9) }), .6), broad(std(spring ? '#7c8f50' : '#80874a', .97, 0, { map: lawn, bumpMap: lawnB, bumpScale: .05 }), .8, mow, worn), broad(std(spring ? '#6a6040' : '#565234', .98, 0, { map: rough, bumpMap: rough, bumpScale: .06 }), .9),
      broad(road === 'fine' ? std('#ffffff', .95, 0, { map: scaled(asphalt().map, 4), bumpMap: scaled(asphalt().bumpMap, 4), bumpScale: .01 }) : std('#ffffff', .93, 0, relief(s.road(), 9, .012)), .3), broad(std('#d9d2c4', .88, 0, { map: scaled(slab.map, 6), bumpMap: scaled(slab.bumpMap, 6), bumpScale: .012 }), .3), broad(std('#b09a74', .97, 0, relief(turf(), 5, .04)), .4), broad(std('#6b5742', 1, 0, relief(turf(), 4, .06)), .5)];
  }

  // ------------------------------------------------------------------ instanced parts
  const lathe = (P, n = 16) => { const g = new T.LatheGeometry(P.map(p => new T.Vector2(...p)), n); g.computeVertexNormals(); return g; };
  const GEO = () => once('geo', () => {
    const g = { cube: new T.BoxGeometry(), drum: new T.CylinderGeometry(1, 1, 1, 28), col: new T.CylinderGeometry(.84, 1, 1, 24), pole: new T.CylinderGeometry(1, 1, 1, 8), rod: new T.CylinderGeometry(1, 1, 1, 6), ball: new T.SphereGeometry(1, 16, 12), rock: new T.IcosahedronGeometry(1, 1), boulder: new T.IcosahedronGeometry(1, 5), torus: new T.TorusGeometry(1, .16, 8, 28).rotateX(PI / 2),
      baluster: lathe([[.5, 0], [.5, .1], [.32, .16], [.5, .3], [.56, .42], [.34, .62], [.28, .76], [.46, .84], [.5, .9], [.5, 1]], 8) };
    const wave = (x, y, z, f, q) => Math.sin(x * f + q) * Math.sin(y * f * 1.3 + q * 2.1) * Math.sin(z * f * .9 + q * .7);
    for (const n of ['rock', 'boulder']) { const p = g[n].attributes.position, N = new Map(), v = V(), a = V(), b = V(), c = V(), id = i => [p.getX(i), p.getY(i), p.getZ(i)].map(e => e.toFixed(3)).join();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const { x, y, z } = v, cut = Math.min(1, .8 / Math.max(.001, x * .8 + y * .5 + z * .33), .84 / Math.max(.001, -x * .55 + y * .7 - z * .45)); v.multiplyScalar(cut * (1 + .2 * wave(x, y, z, 2.3, 1) + .09 * wave(x, y, z, 6.1, 2) + .035 * wave(x, y, z, 15, 3))); p.setXYZ(i, v.x, v.y, v.z); }
      for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); for (let j = 0; j < 3; j++) { const k = id(i + j); if (!N.has(k)) N.set(k, V()); N.get(k).add(b); } }
      for (let i = 0; i < p.count; i++) { const k = N.get(id(i)).clone().normalize(); g[n].attributes.normal.setXYZ(i, k.x, k.y, k.z); } }
    for (const k in g) K.shared(g[k]); return g;
  });
  function kit() {
    const groups = new Map(), geo = GEO(); let M = new T.Matrix4();
    const mx = (x, y, z, w, h, d, ry = 0) => new T.Matrix4().makeRotationY(ry).scale(V(w, h, d)).setPosition(x, y, z);
    const put = (g, m, col, t) => { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, L: [] }); groups.get(k).L.push([M.clone().multiply(t), C(col)]); };
    const Q = new T.Quaternion(), up = V(0, 1, 0), round = g => (m, col, x, y, z, r, h) => put(geo[g], m, col, mx(x, y + h / 2, z, r, h, r));
    return {
      geo, put, mx, at(x, y, z, ry, f) { const p = M; M = M.clone().multiply(mx(x, y, z, 1, 1, 1, ry)); f(); M = p; },
      box: (m, col, x, y, z, w, h, d, ry) => put(geo.cube, m, col, mx(x, y + h / 2, z, w, h, d, ry)),            // y: its underside
      col: round('col'), drum: round('drum'), pole: round('pole'),
      rod(m, col, a, b, r) { const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(); put(geo.rod, m, col, new T.Matrix4().compose(A.add(B).multiplyScalar(.5), Q.setFromUnitVectors(up, d.divideScalar(l)), V(r, l, r))); },
      finish(S, o = {}) { for (const { g, m, L } of groups.values()) { const im = new T.InstancedMesh(g, m, L.length), box = new T.Box3(), p = V(); L.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); box.expandByPoint(p.setFromMatrixPosition(a)); }); im.castShadow = o.shadow !== false; im.receiveShadow = true; im.frustumCulled = false; im.userData.dry = !!o.dry; im.name = o.name || 'Parts'; S.add(im); } groups.clear(); },
    };
  }
  const solid = (S, geo, mat, x, y, z, ry = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; S.add(m); return m; };
  const pediment = (w, h, d) => { const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]), g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };

  // ------------------------------------------------------------------ trees that grow
  // A trunk, limbs, branches and twigs from a seed, the leaves on cards along the twigs. One seed gives the same tree at
  // three distances: 0 close by (every twig), 1 (limbs, larger cards), 2 (a stem and a few large cards).
  const SPECIES = {
    oak:      { h: 15, r: .36, clear: .2, limbs: 11, len: .4, a0: 1.25, a1: .45, rise: .16, sub: 5, twig: 4, card: .84, per: 10 },
    elm:      { h: 17, r: .36, clear: .26, limbs: 7, len: .56, a0: .7, a1: .3, rise: -.05, sub: 6, twig: 4, card: .8, per: 10 },
    cherry:   { h: 7, r: .24, clear: .17, limbs: 6, len: .66, a0: 1.12, a1: .5, rise: .1, sub: 7, twig: 5, card: .46, per: 13, low: 1 },
    holly:    { h: 11, r: .2, clear: .04, limbs: 26, len: .25, a0: 1.45, a1: .5, rise: .05, sub: 3, twig: 3, card: .7, per: 6, cone: 1 },
    magnolia: { h: 13, r: .3, clear: .03, limbs: 24, len: .36, a0: 1.5, a1: .5, rise: .08, sub: 4, twig: 3, card: .85, per: 8, cone: .7 },
  };
  function grow(kind, seed, lod) {
    return once(`tree ${kind} ${seed} ${lod}`, () => {
      const o = SPECIES[kind], R = rng(seed * 131 + kind.length * 17), wood = { p: [], n: [], u: [], i: [] }, leaf = { p: [], n: [], u: [], c: [], i: [] }, cards = [], sides = [[10, 7, 5, 3], [6, 4, 0, 0], [4, 0, 0, 0]][lod];
      const tube = (P, r0, r1, n) => { // P: points along it
        if (!n) return; const b = wood.p.length / 3; let len = 0;
        P.forEach((p, i) => { const d = (P[i + 1] || p).clone().sub(P[i - 1] || p).normalize(), e = V().crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), f = V().crossVectors(d, e), u = i / (P.length - 1), flare = r0 > .15 && P[0].y < .2 && i === 0 ? 1.7 : 1, r = (r0 + (r1 - r0) * u) * flare; if (i) len += p.distanceTo(P[i - 1]);
          for (let k = 0; k <= n; k++) { const a = k / n * TAU, c = Math.cos(a), s = Math.sin(a), q = e.clone().multiplyScalar(c).addScaledVector(f, s); wood.p.push(p.x + q.x * r, p.y + q.y * r, p.z + q.z * r); wood.n.push(q.x, q.y, q.z); wood.u.push(k / n * Math.max(1, Math.round(r0 * 5)), len * .7); } });
        for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) { const a = b + i * (n + 1) + k, c = a + n + 1; wood.i.push(a, a + 1, c, a + 1, c + 1, c); }
      };
      const path = (p, d, len, seg, wob, rise) => { const P = [p.clone()], q = p.clone(), e = d.clone(); for (let i = 0; i < seg; i++) { e.x += (R() - .5) * wob; e.y += (R() - .5) * wob + rise; e.z += (R() - .5) * wob; e.normalize(); q.addScaledVector(e, len / seg); P.push(q.clone()); } P.dir = e; return P; };
      const at = (P, t) => { const f = t * (P.length - 1), i = Math.min(P.length - 2, f | 0); return P[i].clone().lerp(P[i + 1], f - i); };
      const lean = (d, ang, az) => { const e = V().crossVectors(d, Math.abs(d.y) > .95 ? V(1, 0, 0) : V(0, 1, 0)).normalize().applyAxisAngle(d, az); return d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(e, Math.sin(ang)); };
      const branch = (p, d, len, r, level) => {
        const P = path(p, d, len, [0, 5, 3, 2][level], [0, .36, .5, .5][level], level === 1 ? o.rise : level === 3 ? -.12 : .02); tube(P, r, r * (level === 3 ? .4 : .42), sides[level]);
        if (level < 3) { const n = level === 1 ? o.sub : o.twig; for (let i = 0; i < n; i++) { const t = .3 + .7 * (i + R() * .8) / n; branch(at(P, t), lean(P.dir, .5 + R() * .6, i * 2.4 + R()), len * (level === 1 ? .5 : .48) * (1.15 - t * .4), r * .36, level + 1); } if (level === 2) branch(at(P, 1), P.dir, len * .4, r * .4, 3); }
        else for (let i = 0; i < o.per; i++) { const c = at(P, .15 + .85 * (i + R()) / o.per); c.x += (R() - .5) * o.card * .8; c.y += (R() - .5) * o.card * .6; c.z += (R() - .5) * o.card * .8; cards.push(c); }
      };
      const stem = path(V(0, -.3, 0), V((R() - .5) * .12, 1, (R() - .5) * .12).normalize(), o.h * (o.low ? .34 : .84) + .3, 8, o.low ? .22 : .07, o.low ? 0 : .05); tube(stem, o.r, o.low ? o.r * .55 : .04, sides[0]); if (o.low) { const e = stem[stem.length - 1]; tube([e, e.clone().add(V(0, .05, 0)), e.clone().add(V(0, .08, 0))], o.r * .55, .005, sides[0]); }
      for (let i = 0; i < o.limbs; i++) { const u = (i + R() * .5) / o.limbs, t = o.low ? .5 + .5 * u : o.clear + (1 - o.clear) * u, ang = o.a0 + (o.a1 - o.a0) * u, size = o.cone ? 1.12 - u * o.cone * .95 : .72 + .5 * Math.sin(PI * (.2 + u * .66)); branch(at(stem, t), lean(V(0, 1, 0), ang * (.85 + R() * .3), i * 2.39996 + R() * .6), o.h * o.len * size, o.r * (o.low ? .55 : .42) * (1.05 - u * .5), 1); }
      // leaves: each card shades as part of the whole crown, darker within
      const box = new T.Box3().setFromPoints(cards), c = box.getCenter(V()), s = box.getSize(V()).multiplyScalar(.5), every = [1, 4, 22][lod], big = o.card * [1, 1.6, 3.2][lod] * .5;
      for (let i = (seed * 3) % every; i < cards.length; i += every) {
        const p = cards[i], d = V((p.x - c.x) / s.x, (p.y - c.y) / s.y, (p.z - c.z) / s.z), k = Math.min(1, d.length()), m = V(d.x + (R() - .5) * .7, d.y * .8 + .3 + (R() - .5) * .5, d.z + (R() - .5) * .7).normalize(), w = big * (.7 + R() * .6), b = V(p.x + (R() - .5) * s.x, (p.y - c.y) * .5 + (R() - .62) * s.y * .8, p.z + (R() - .5) * s.z).normalize(), a = V().crossVectors(b, V(R() - .5, .25 + R(), R() - .5).normalize()).normalize().multiplyScalar(w), q = leaf.p.length / 3, sh = (o.low ? .4 + .64 * k * k : .3 + .74 * k * k) * (.9 + .2 * d.y) * (.8 + R() * .4);
        b.multiplyScalar(w); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { leaf.p.push(p.x + a.x * x + b.x * y, p.y + a.y * x + b.y * y, p.z + a.z * x + b.z * y); leaf.n.push(m.x, m.y, m.z); leaf.u.push((x + 1) / 2, (y + 1) / 2); leaf.c.push(sh, sh, sh); } leaf.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
      return { wood: K.shared(meshOf(wood, null).geometry), leaf: K.shared(meshOf(leaf, null).geometry), h: box.max.y };
    });
  }
  // Leaves let some light through from behind.
  function leafy(mat, thru, key) {
    mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * ${thru.toFixed(2)} * (.35 + .65 * max(0., -dot(normal, directionalLights[0].direction))); reflectedLight.directSpecular *= .12; reflectedLight.indirectSpecular *= .25;
      #endif`); };
    mat.customProgramCacheKey = () => 'dc-leaf' + key; return K.shared(mat);
  }
  // Sprays on their twigs, one to a card: a ragged outline, sky between. Leaves in neutral tones for each tree's own colour to tint.
  const spray = (key, seed, stems, wood, draw, passes = 3, keep = 1) => once(key, () => { const t = K.shared(tex(cv(512, 512, g => {
    const R = rng(seed), N = 512, spots = []; g.fillStyle = 'rgba(214,214,204,.02)'; g.fillRect(0, 0, N, N); g.strokeStyle = wood; g.lineCap = 'round';
    const twig = (x, y, a, l, w, depth) => { const b = (R() - .5) * .5, n = Math.max(4, l / 26 | 0); let px = x, py = y, side = R() < .5 ? 1 : -1; for (let i = 1; i <= n; i++) { const c = a + b * i / n + (R() - .5) * .16, qx = px + Math.cos(c) * l / n, qy = py + Math.sin(c) * l / n; g.lineWidth = w * (1.2 - i / n * .8); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); px = qx; py = qy; if (depth < 2 || i > n * .3) spots.push([px, py, c]); if (depth && i < n) { side = -side; const u = i / n; twig(px, py, c + side * (.65 + R() * .4), l * (depth > 1 ? .5 * Math.sin(PI * (.22 + u * .66)) : .34) * (.8 + R() * .4), w * .55, depth - 1); } } };
    twig(N / 2, N - 14, -PI / 2, N * .84, 5, stems);
    for (let pass = 3 - passes; pass < 3; pass++) for (const [x, y, a] of spots) if (keep === 1 || R() < keep) draw(g, R, clamp(x + (R() - .5) * 26, 22, N - 22), clamp(y + (R() - .5) * 26, 22, N - 22), a, [.6, .82, 1][pass] * (.86 + R() * .2));
  }))); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 4; return t; });
  // far: a card stands for more of the tree, so its leaves are smaller.
  const leafTex = far => spray('leafTex' + (far ? 2 : ''), 52, 2, '#6f6456', (g, R, x, y, a, v) => { for (const s of far ? [-1, -.3, .4, 1] : [-1, 1]) { const c = a + s * (.4 + R() * .9), l = (7.5 + R() * 5.5) * (far ? .8 : 1), q = v * 236 | 0, y0 = (R() - .5) * .2; g.save(); g.translate(x + Math.cos(c) * l, y + Math.sin(c) * l); g.rotate(c); g.fillStyle = `rgb(${q * (.95 + y0) | 0},${q},${q * (.8 - y0 * .8) | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .1, -l * .62, l, 0); g.quadraticCurveTo(-l * .1, l * .62, -l, 0); g.fill(); g.strokeStyle = `rgba(90,96,70,.35)`; g.lineWidth = .8; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore(); } }, far ? 3 : 2, far ? 1 : .8);
  // Blossom: bunches of five-petalled flowers all along the twigs.
  const blossomTex = () => spray('blossomTex', 1912, 2, '#5d463d', (g, R, x, y, a, v) => { const q = 12 + R() * 11, n = 6 + R() * 5 | 0; g.fillStyle = `rgba(${150 * v | 0},${104 * v | 0},${116 * v | 0},.9)`; g.beginPath(); g.arc(x, y + 3, q * .72, 0, TAU); g.fill();
    for (let j = 0; j < n; j++) { const c = R() * TAU, d = Math.sqrt(R()) * q, dx = Math.cos(c) * d, dy = Math.sin(c) * d, px = x + dx, py = y + dy, rr = 6.5 + R() * 4, t0 = R() * 6, w = v * clamp(.9 - (dx + dy) / q * .13 + (j / n - .5) * .24, .6, 1); for (let k = 0; k < 5; k++) { const e = t0 + k * 1.2566; g.fillStyle = `rgb(${255 * w | 0},${(236 - R() * 20) * w | 0},${(242 - R() * 14) * w | 0})`; g.beginPath(); g.ellipse(px + Math.cos(e) * rr * .55, py + Math.sin(e) * rr * .55, rr * .56, rr * .42, e, 0, TAU); g.fill(); } g.fillStyle = `rgba(178,84,112,${.6 * v})`; g.beginPath(); g.arc(px, py, rr * .2, 0, TAU); g.fill(); } }, 2, .42);
  const leafMat = far => once('leafMat' + !!far, () => leafy(std('#ffffff', .8, 0, { map: leafTex(far), alphaTest: .34, side: T.DoubleSide, vertexColors: true }), .16, 'a'));
  const bloomMat = () => once('bloomMat', () => leafy(std('#ffffff', .85, 0, { map: blossomTex(), alphaTest: .4, side: T.DoubleSide, vertexColors: true }), .22, 'b'));
  const barkMat = () => once('barkMat', () => K.shared(std('#ffffff', .95, 0, { map: barkTex().map, bumpMap: barkTex().bumpMap, bumpScale: .03 })));
  // kinds, from the survey: 0 broadleaf, 1 cherry, 2 conifer or holly, 3 elm, 4 magnolia
  const FORMS = [['oak', 3], ['cherry', 3], ['holly', 2], ['elm', 2], ['magnolia', 1]], BARK = ['#6b5f52', '#6a5850', '#655a50', '#6f6456', '#7b7468'];
  const LEAF = { summer: [['#435a2c', '#4c6331', '#3c532a', '#566838', '#465c33'], ['#56703a', '#5f7842'], ['#35502f', '#2f472c'], ['#495f31', '#41572b'], ['#30492b', '#374f2f']],
    spring: [['#66793c', '#728044', '#5d7038', '#7d8048', '#63743f'], ['#7c9254', '#879a5b'], ['#3f5834', '#384f32'], ['#737f45', '#67763d'], ['#354e2d', '#3b5432']] };
  const BLOOM = ['#efd9df', '#ecd0d9', '#f1e0e4', '#e8c8d2', '#eed6dd'];

  // ------------------------------------------------------------------ water with what stands over it in it
  // A second camera, mirrored in the surface, draws the scene before each picture; the water shows that by its angle, broken by ripples.
  // userData.dry: left out of the reflection (grass, small far things).
  function mirror(S, mesh, y, o = {}) {
    const mat = mesh.material, cam = new T.PerspectiveCamera(), rt = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType }), tm = new T.Matrix4(), size = new T.Vector2(), u = { dcRT: { value: rt.texture }, dcTM: { value: tm }, dcT: { value: 0 } };
    let busy = false; cam.layers.set(1);
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 dcW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndcW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = 'varying vec3 dcW; uniform sampler2D dcRT; uniform mat4 dcTM; uniform float dcT;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `
        float dcD = length(vViewPosition), dcF = 1. / (1. + dcD * dcD / 1600.), dcG = 1. / (1. + dcD * dcD / 90000.); vec2 dcQ = dcW.xz;
        vec2 dcN = (texture2D(normalMap, dcQ / 61. + dcT * vec2(.004, .003)).xy * 2. - 1.) * .55 * dcG + (texture2D(normalMap, dcQ.yx / 17. + dcT * vec2(-.013, .01)).xy * 2. - 1.) * .5 * dcG + (texture2D(normalMap, dcQ / 4.3 + dcT * vec2(.03, -.04)).xy * 2. - 1.) * .55 * dcF + (texture2D(normalMap, dcQ.yx / 1.3 + dcT * vec2(.07, .05)).xy * 2. - 1.) * .3 * dcF;
        vec3 dcUp = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); normal = normalize((viewMatrix * vec4(dcN.x * ${(o.chop ?? .17).toFixed(3)}, 1., dcN.y * ${(o.chop ?? .17).toFixed(3)}, 0.)).xyz);`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec4 q = dcTM * vec4(dcW, 1.); vec2 uv = q.xy / q.w + (normal - dcUp).xy * vec2(.35, .8); float e = max(0., dot(normal, normalize(vViewPosition)));
          vec2 st = vec2(0., .004 + .012 * (1. - dcF)); vec3 r = texture2D(dcRT, clamp(uv, .002, .998)).rgb * .4 + (texture2D(dcRT, clamp(uv + st, .002, .998)).rgb + texture2D(dcRT, clamp(uv - st, .002, .998)).rgb) * .3;
          reflectedLight.indirectSpecular = r * (.03 + .97 * pow(1. - e, 4.2)) * .94; }`);
    };
    mat.customProgramCacheKey = () => 'dc-mirror' + (o.chop ?? ''); mat.needsUpdate = true; mesh.userData.dry = true; S.up(t => { u.dcT.value = t; });
    const eye = V(), look = V(), up = V(), q = new T.Vector4(), pl = new T.Plane(), cp = new T.Vector4();
    const draw = (r, scene, main) => {
      eye.setFromMatrixPosition(main.matrixWorld); if (eye.y < y + .02) return;
      scene.traverse(m => { if (!m.isMesh && !m.isLight && !m.isPoints) return; const k = m.layers; if (k.mask & 1) m.userData.dry ? k.disable(1) : k.enable(1); });
      r.getDrawingBufferSize(size); const w = Math.min(o.size || (small() ? 512 : 1280), Math.ceil(size.x / 2)), h = Math.ceil(w * size.y / size.x); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      look.set(0, 0, -1).transformDirection(main.matrixWorld).multiplyScalar(100).add(eye); up.set(0, 1, 0).transformDirection(main.matrixWorld); up.y *= -1; look.y = 2 * y - look.y; cam.position.set(eye.x, 2 * y - eye.y, eye.z); cam.up.copy(up); cam.lookAt(look); cam.near = main.near; cam.far = main.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(main.projectionMatrix);
      tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // nothing under the water's surface is drawn: the near plane is laid on it (Lengyel)
      pl.set(V(0, 1, 0), -y + .02).applyMatrix4(cam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = cam.projectionMatrix.elements; q.set((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const sm = r.shadowMap, was = [r.getRenderTarget(), r.toneMapping, sm.autoUpdate, sm.needsUpdate, r.outputEncoding, r.autoClear, r.getActiveCubeFace(), r.getActiveMipmapLevel()]; sm.autoUpdate = sm.needsUpdate = false; r.toneMapping = T.NoToneMapping; r.outputEncoding = T.LinearEncoding; r.autoClear = true;
      try { r.setRenderTarget(rt); r.render(scene, cam); } finally { [, r.toneMapping, sm.autoUpdate, sm.needsUpdate, r.outputEncoding, r.autoClear] = was; r.setRenderTarget(was[0], was[6], was[7]); }
    };
    S.scene.onBeforeRender = (r, scene, main) => { if (busy || !main.isPerspectiveCamera || main === cam) return; busy = true; try { draw(r, scene, main); } finally { busy = false; } };
    return u;
  }

  // ------------------------------------------------------------------ the river's bridges
  // form: girder (steel or concrete beams on piers) or arch; dc-landmarks.js girders() adds the Roosevelt Bridge's steelwork close by. top: road height over the river at mid span. w: full width; w 0 takes it from the lanes. n: spans.
  const FORM = {
    'Arlington Memorial Bridge': { form: 'arch', w: 27.4, top: 13.2, n: 9, rise: .19, open: 0, col: '#d9d2c2' }, 'Francis Scott Key Bridge': { form: 'arch', w: 24, top: 26, n: 7, rise: .33, open: 1, col: '#c9bda3' },
    'Theodore Roosevelt Memorial Bridge': { w: 0, top: 12.5, span: 66, deep: 2.6, col: '#7f8f86' }, 'Francis Case Memorial Bridge': { w: 0, top: 15.5, span: 52, deep: 2.4, col: '#8a9390' },
    'Frederick Douglass Memorial Bridge': { w: 0, top: 17, span: 90, deep: 2.6, col: '#d8d8d2' }, 'Kutz Bridge': { w: 21, top: 5.4, span: 34, deep: 1.2, col: '#cfc8b8' },
    'Charles R. Fenwick Bridge': { w: 6, top: 14, span: 46, deep: 3, col: '#a9aaa6', rail: 1 }, 'Long Bridge': { w: 10, top: 8.5, span: 33, deep: 3.2, col: '#5d5650', rail: 1 },
  };
  const PLAIN = { w: 0, top: 11.5, span: 44, deep: 2.3, col: '#a5aba8' };
  function bridges(S, W, D, place) {
    const road = std('#d8d8d8', .92, 0, { map: scaled(K.surfaces.road(), 9) }), k = kit(), conc = std('#ffffff', .85), steel = std('#ffffff', .55, .25), rib = new Map();
    for (const B of D.bridges) {
      const F = FORM[B.name] || PLAIN, P = B.p.map(([x, z]) => [x - W.ox, z - W.oz]), w = F.w || B.lanes * 3.65 + 3.4; let L = 0; const s = P.map((p, i) => i ? (L += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])) : 0);
      const ends = [P[0], P[P.length - 1]].map(p => W.ground(...p) + .15), at = d => { d = clamp(d, 0, L); let i = 1; while (i < P.length - 1 && s[i] < d) i++; const a = P[i - 1], b = P[i], u = (d - s[i - 1]) / (s[i] - s[i - 1] || 1), l = s[i] - s[i - 1] || 1, e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, e }; };
      const rise = Math.max(0, RIVER + F.top - (ends[0] + ends[1]) / 2), yAt = d => { const u = d / L; return ends[0] + (ends[1] - ends[0]) * u + rise * Math.pow(4 * u * (1 - u), .55); };
      if (F.form === 'arch') { arched(S, W, B, F, P, L, w, ends, conc, k); continue; }
      const mine = place === 'river' && B.name.startsWith('Theodore'), piers = B.piers = []; Object.assign(B, { at, y: yAt, L, w, deep: F.deep });
      // a ribbon: deck, both faces, underside
      const n = Math.max(2, Math.ceil(L / 14)), o = buf(), sides = buf(), pt = (d, off, dy) => { const a = at(d); return [a.x - a.e[1] * off, yAt(d) + dy, a.z + a.e[0] * off]; };
      const quad = (b, a, c, d, e, nn) => { const i = b.p.length / 3; for (const v of [a, c, d, e]) { b.p.push(...v); b.n.push(...nn); b.u.push(v[0], v[2]); } b.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
      for (let i = 0; i < n; i++) { const a = i / n * L, b = (i + 1) / n * L, e = at((a + b) / 2).e, h = w / 2, N = [-e[1], 0, e[0]]; quad(o, pt(a, h, 0), pt(b, h, 0), pt(b, -h, 0), pt(a, -h, 0), [0, 1, 0]); for (const q of [1, -1]) { const m = N.map(v => v * q); q > 0 ? quad(sides, pt(b, h, .95), pt(a, h, .95), pt(a, h, -F.deep), pt(b, h, -F.deep), m) : quad(sides, pt(a, -h, .95), pt(b, -h, .95), pt(b, -h, -F.deep), pt(a, -h, -F.deep), m); } quad(sides, pt(a, -h, -F.deep), pt(b, -h, -F.deep), pt(b, h, -F.deep), pt(a, h, -F.deep), [0, -1, 0]); }
      if (!rib.has(F.col)) rib.set(F.col, { sides: buf(), top: buf() }); const R = rib.get(F.col); for (const [src, dst] of [[o, R.top], [sides, R.sides]]) { const q = dst.p.length / 3; for (const c of 'pnu') for (const v of src[c]) dst[c].push(v); for (const i of src.i) dst.i.push(i + q); }
      const m = Math.max(1, Math.round(L / F.span)); for (let i = 1; i < m; i++) { const d = i / m * L, a = at(d), g = W.wet(a.x, a.z) ? RIVER - 4 : W.ground(a.x, a.z) - 1, ry = Math.atan2(-a.e[1], a.e[0]), t = yAt(d) - F.deep; piers.push({ x: a.x, z: a.z, g, t, ry, wet: g < 0 }); if (mine && Math.hypot(a.x - W.eye[0], a.z - W.eye[1]) < 260) continue; k.box(conc, '#c8c2b4', a.x, g, a.z, 2.6, t - g - .9, w * .72, ry); k.box(conc, '#d2ccbf', a.x, t - 1, a.z, 3.2, 1, w * .92, ry); if (g < 0) k.box(conc, '#aaa598', a.x, g, a.z, 4.6, 4 + 1.6, w * .84, ry); }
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

  // ------------------------------------------------------------------ distant landmarks: plain shapes, a mile or two away
  function skyline(S, W) {
    const k = kit(), m = std('#ffffff', .75), a = '#ece8de', b = '#d9d4c8', put = (la, lo, f) => { const [x, z] = W.ll(la, lo); if (Math.hypot(x, z) > 300) k.at(x, W.ground(x, z), z, 0, f); };
    put(38.889270, -77.050176, () => { k.box(m, b, 0, -5, 0, 48, 9, 78); k.box(m, '#c9c2b2', 0, 4, 0, 25, 14, 46); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) k.pole(m, a, s * 17.2, 4, (i / 11 - .5) * 55.6, 1.1, 14); k.box(m, a, 0, 18, 0, 38, 3.6, 59); k.box(m, a, 0, 21.6, 0, 28, 6.4, 49); });
    put(38.881390, -77.036510, () => { k.drum(m, b, 0, -3, 0, 40, 6); k.drum(m, '#cfc8b8', 0, 3, 0, 15.6, 16); for (let i = 0; i < 20; i++) { const t = i / 20 * TAU; k.pole(m, a, Math.cos(t) * 22.6, 3, Math.sin(t) * 22.6, .9, 16); } k.drum(m, a, 0, 19, 0, 24.4, 3); k.drum(m, a, 0, 22, 0, 17, 6); k.put(k.geo.ball, m, a, k.mx(0, 27, 0, 15.6, 9.4, 15.6)); k.box(m, a, 0, 3, -25, 25, 21, 9); });
    put(38.88982, -77.00905, () => { k.box(m, b, -26, -8, 0, 60, 10, 238); k.box(m, a, 0, 0, 0, 45, 21, 107); for (const s of [-1, 1]) k.box(m, a, 2, 0, s * 82, 60, 22, 58); k.box(m, a, 0, 21, 0, 34, 6, 34); k.drum(m, a, 0, 27, 0, 18, 24); k.put(k.geo.ball, m, a, k.mx(0, 51, 0, 15.4, 21, 15.4)); k.drum(m, a, 0, 70, 0, 4.2, 9); k.pole(m, b, 0, 79, 0, 1, 9); });
    k.finish(S, { shadow: false, name: 'Skyline' });
  }

  // ------------------------------------------------------------------ one place and its backdrop
  async function build(S, o) {
    const D = await load(), site = D.place[o.place], [ox, oz] = [(o.at[1] - LON0) * KX, -(o.at[0] - LAT0) * KZ], season = o.season || 'summer', eye = o.eye || [0, 0], lite = small();
    const mv = P => P.map(r => r.map(([x, z]) => [x - ox, z - oz])), ln = L => L.map(([x, z]) => [x - ox, z - oz]), sx = site.x - ox, sz = site.z - oz, r0 = site.r, out = (x, z) => Math.max(Math.abs(x - sx), Math.abs(z - sz)) - r0;      // out < 0: inside the place's square
    const far = terrain(D.wide, ox, oz, 2), near = terrain(site.wide, ox, oz, 2, (x, z, raw) => { const t = clamp(-out(x, z) / 50, 0, 1), k = t * t * (3 - 2 * t); return k > .999 ? raw(x, z) : far.H(x, z) * (1 - k) + raw(x, z) * k; });
    const G = { H: (x, z) => (out(x, z) <= 0 ? near : far).H(x, z) }, R = rng(1790);
    const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const river = D.river.map(mv);
    // what the ground is at a point: a small plan drawn once, half a metre to a dot; -1 where there is water or a building
    const n = r0 * 4, plan = (() => { const g = cv(n, n, () => {}).getContext('2d', { willReadFrequently: true }); g.scale(2, 2); g.translate(r0 - sx, r0 - sz); site.ground.forEach((L, c) => { g.fillStyle = `rgb(${(c + 1) * 30},0,0)`; for (const P of L.map(mv)) { g.beginPath(); for (const r of P) { r.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.fill('evenodd'); } }); return g.getImageData(0, 0, n, n).data; })();
    const kind = (x, z) => { const i = Math.floor((x - sx + r0) * 2), j = Math.floor((z - sz + r0) * 2); if (i < 0 || j < 0 || i >= n || j >= n) return -1; const q = (j * n + i) * 4; return plan[q + 3] < 250 || plan[q] % 30 ? -1 : plan[q] / 30 - 1; };
    const W = { S, D, site, ox, oz, sx, sz, r: r0, eye, season, lite, ground: G.H, kind, out, mv, ln, ln2: L => L.map(ln), ll: (lat, lon) => [(lon - LON0) * KX - ox, -(lat - LAT0) * KZ - oz],
      wet: (x, z) => out(x, z) < 0 ? kind(x, z) < 0 : river.some(p => pip(x, z, p[0]) && !p.slice(1).some(h => pip(x, z, h))) };
    // ---- light and air, as every scene's (core/look.js, core/sky.js)
    const p = window.LOOK ? LOOK.pick(S, o.look || 'day', SC._h.P) : SC._h.P.day; const li = { ...p.li }; if (o.hour && (o.look || 'day') === 'day') { const H = (o.hour - 13) * PI / 12, la = .7103, de = .2094; li.dir = [-Math.cos(de) * Math.sin(H), Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H), Math.sin(la) * Math.cos(de) * Math.cos(H) - Math.cos(la) * Math.sin(de)]; }
    K.sky(S, p.sky); K.lights(S, { ...li, size: o.shadow || 160, at: [0, 0, 0] }); S.exposure = p.exp;
    Object.assign(S.scene.fog, { near: o.fog?.[0] ?? 900, far: o.fog?.[1] ?? 8200 }); S.near = o.near ?? .5; S.far = 14000; await pause();
    // ---- the ground: the place's own in full, the backdrop's as one sheet with its lawns and wide roads laid over it
    const mats = grounds(season, o); site.ground.forEach((L, c) => { if (!L.length) return; const b = buf(); drape(near, L.map(mv), {}, b); const m = meshOf(b, mats[c]); m.name = 'Ground'; S.add(m); }); await pause();
    D.land.forEach((L, c) => { const b = buf(); drape(far, L.map(mv), {}, b); const q = [0, 1, 3][c], mt = mats[q].clone(); mt.onBeforeCompile = mats[q].onBeforeCompile; mt.customProgramCacheKey = mats[q].customProgramCacheKey; if (c) Object.assign(mt, { polygonOffset: true, polygonOffsetFactor: -2 * c, polygonOffsetUnits: -6 * c }); const m = meshOf(b, mt); m.renderOrder = c; m.name = 'Backdrop ground'; m.userData.dry = c > 1; S.add(m); }); await pause();
    { const w = D.wide, x0 = w.x0 - ox + .5, z0 = w.z0 - oz + .5, x1 = x0 + (w.nx - 1) * w.step, z1 = z0 + (w.nz - 1) * w.step, e = 15000, sh = new T.Shape([[-e, e], [e, e], [e, -e], [-e, -e]].map(q => new T.Vector2(...q))); sh.holes.push(new T.Path([[x0, -z0], [x1, -z0], [x1, -z1], [x0, -z1]].map(q => new T.Vector2(...q)))); const m = new T.Mesh(new T.ShapeGeometry(sh), std('#5c6a48', 1)); m.rotation.x = -PI / 2; m.position.y = 3; m.name = 'Backdrop ground'; S.add(m); }
    // ---- water: the river at its level, pools at theirs, and an edge to each
    const water = K.water(S, { y: RIVER, w: 16000, d: 16000, rep: 420, col: o.water || '#2f3b2c', rough: .2 }); water.name = 'Potomac'; W.water = water; Object.assign(water.material, { roughness: .28, clearcoat: 0, metalness: 0, envMapIntensity: .8, specularIntensity: .6 });
    if (o.mirror) mirror(S, water, RIVER, o.mirror); else Object.assign(water.material, { roughness: .42, envMapIntensity: .55 });
    const edge = buf(), skirt = (P, y1, open) => { for (const r of P) r.forEach(([x, z], i) => { if (!open && i === r.length - 1 && r.length < 3) return; const [a, b] = r[(i + 1) % r.length], l = Math.hypot(a - x, b - z); if (l < .05 || out((a + x) / 2, (b + z) / 2) < 0 && !open) return; quad(edge, [[x, G.H(x, z), z], [a, G.H(a, b), b], [a, y1, b], [x, y1, z]], [(b - z) / l, 0, -(a - x) / l]); }); };
    river.forEach(q => skirt(q, RIVER - 1.4));
    const pool = water.material.clone(); pool.onBeforeCompile = () => {}; pool.customProgramCacheKey = () => 'dc-pool'; pool.normalMap = water.material.normalMap; Object.assign(pool, { color: C('#3a4c50'), roughness: .22, envMapIntensity: 1 }); pool.normalScale = new T.Vector2(.12, .1); W.pools = [];
    for (const { y, p: q } of D.still) { const P = mv(q); if (Math.hypot(P[0][0][0], P[0][0][1]) > 2600) continue; skirt(P, y - .5, true); const s = new T.Shape(P[0].map(([a, b]) => new T.Vector2(a, -b))); for (const h of P.slice(1)) s.holes.push(new T.Path(h.map(([a, b]) => new T.Vector2(a, -b)))); const g = new T.ShapeGeometry(s), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 16000, u.getY(i) / 16000); const m = new T.Mesh(g, pool); m.rotation.x = -PI / 2; m.position.y = y; m.receiveShadow = true; S.add(m); W.pools.push({ y, p: P }); }
    S.add(meshOf(edge, std('#857f70', .95, 0, { side: T.DoubleSide }))); await pause();
    // ---- buildings: the shared city's own walls and roofs (lib.js realCity), each lifted to its ground
    { const E2 = { c: o.at, shared: true, b: [], m: [] }, dm = r => r.flatMap(([a, b]) => [Math.round(a * 10), Math.round(b * 10)]), reach = o.reach || 4200;
      for (const [L, own] of [[site.b, 1], [D.blocks, 0]]) for (const b of L) { const P = mv(b.p), [x, z] = P[0][0], d = Math.hypot(x, z); if (d > reach || W.skip?.(x, z) || o.skip?.(x, z)) continue; let lo = 1e9, mean = 0; for (const [a, c] of P[0]) { const h = G.H(a, c); lo = Math.min(lo, h); mean += h / P[0].length; } const rings = P.map(dm), top = Math.round((mean + b.h) * 10); E2.b.push([Math.max(20, top - Math.round(mean * 10)), 1800 + b.k, ...rings]); E2.m.push([[], [], [[Math.round((lo - .8) * 10), top, ...rings]]]); }
      const styles = ['deco', 'brick', 'white', 'glass'], city = (glass, base, share) => { const g = K.realCity(S, E2, { detail: false, lit: p.lit, seed: 38, filter: (x, z, h, y) => (y === 1803) === glass, style: (h, y) => y === 1800 && h < 10 ? 'stone' : styles[y - 1800] }).group; g.traverse(m => { if (m.name === 'Building walls') { const c = m.geometry.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] = base + c[i] * share; } }); };
      city(false, .82, .42); city(true, .5, .6); await pause(); }
    skyline(S, W); bridges(S, W, D, o.place); K.dc.marks?.distantMonument(S, W, o); await pause();
    Object.assign(W, parts(S, W, o)); W.scatter(); return W;
  }

  // ------------------------------------------------------------------ the shared parts, placed by each scene
  function parts(S, W, o) {
    const { ground, eye, season, lite } = W, bloom = o.blossom ?? season === 'spring', cols = LEAF[season] || LEAF.summer, R = rng(1890), iron = () => once('iron', () => K.shared(std('#ffffff', .5, .55))), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), col = new T.Color();
    const fill = (geo, mat, L, f, op = {}) => { if (!L.length) return null; const im = new T.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => { const r = f(q, i); im.setMatrixAt(i, M.compose(V(...r.p), Q.setFromEuler(E.set(r.rx || 0, r.ry || 0, r.rz || 0, 'YXZ')), V(...(r.s.length ? r.s : [r.s, r.s, r.s])))); im.setColorAt(i, col.set(r.c || '#ffffff')); }); im.castShadow = !!op.shadow; im.receiveShadow = op.receive !== false; im.userData.dry = !!op.dry; im.name = op.name || 'Planting'; if (op.sphere) { const G2 = new T.BufferGeometry(); for (const a in geo.attributes) G2.setAttribute(a, geo.attributes[a]); G2.setIndex(geo.index); const b = new T.Box3(); L.forEach((q, i) => b.expandByPoint(V(...f(q, i).p))); G2.boundingSphere = b.expandByScalar(op.sphere).getBoundingSphere(new T.Sphere()); im.geometry = G2; } else im.frustumCulled = false; S.add(im); return im; };

    // Every surveyed tree. close, mid: how far out each keeps its twigs, its limbs.
    function trees(op = {}) {
      const close = op.close ?? (lite ? 34 : 60), mid = op.mid ?? (lite ? 90 : 170), sets = new Map(), all = W.ln(W.site.trees).map((p, i) => [...p, W.site.trees[i][2], W.site.trees[i][3]]).concat(op.more || []);
      for (const [x, z, h0, k] of all) {
        const r1 = R(), r2 = R(), r3 = R(), r4 = R(); if (op.skip?.(x, z, h0, k)) continue; const d = Math.hypot(x - eye[0], z - eye[1]), lod = d < close ? 0 : d < mid ? 1 : 2, [form, n] = FORMS[k], v = lod > 1 ? 1 : 1 + (r1 * n | 0), dark = d < (op.shade ?? 105), key = `${form} ${v} ${lod} ${dark}` + (lod ? ` ${Math.floor(x / 260)} ${Math.floor(z / 260)}` : ''), flower = k === 1 && bloom, pick = flower ? BLOOM : cols[k];
        if (!sets.has(key)) sets.set(key, { g: grow(form, v, lod), lod, k, flower, dark, L: [] }); const s = sets.get(key), h = clamp(h0, 2.5, 34) / s.g.h; s.L.push({ p: [x, ground(x, z), z], ry: r2 * TAU, s: [h * (.92 + r4 * .2), h, h * (.92 + r4 * .2)], c: pick[r3 * pick.length | 0] });
      }
      for (const { g, lod, k, flower, dark, L } of sets.values()) { const f = q => q; fill(g.leaf, flower ? bloomMat() : leafMat(lod), L, f, { shadow: dark, sphere: 20, name: 'Trees' }); fill(g.wood, barkMat(), L, q => ({ ...q, c: BARK[k] }), { shadow: lod === 0 && op.wood !== false, dry: lod > 0, sphere: 20, name: 'Trees' }); }
    }
    // The backdrop's: a few leaf cards each.
    function scatter() { const cells = new Map(); for (const [x0, z0, h, k] of W.D.scatter) { const x = x0 - W.ox, z = z0 - W.oz, d = Math.hypot(x, z), g = k === 1 ? 1 : k === 2 ? 2 : 0, r = R(), r2 = R(); if (d > (o.treeReach || 2600)) continue; const key = `${g} ${k === 1 && bloom ? 1 : 0} ${Math.floor(x / 1600)} ${Math.floor(z / 1600)}`; if (!cells.has(key)) cells.set(key, { g, k, L: [] }); const pick = k === 1 && bloom ? BLOOM : cols[k], w = h * [.4, .52, .25][g]; cells.get(key).L.push({ p: [x, ground(x, z) + h * .56, z], ry: r * TAU, s: [w, h * .5, w], c: pick[r2 * pick.length | 0] }); }
      for (const { g, k, L } of cells.values()) fill(K.leaves.far, k === 1 && bloom ? bloomMat() : leafMat(true), L, q => q, { sphere: 25, name: 'Backdrop trees' }); }

    // Blades of grass near the eye, thinning out into the lawn's own texture. test: where they may stand.
    const blade = (n, w, h, spread, seed) => once(`blade ${n} ${w} ${h}`, () => { const q = rng(seed), b = { p: [], n: [], u: [], c: [], i: [] }; for (let i = 0; i < n; i++) { const a = q() * TAU, r = Math.sqrt(q()) * spread, x = Math.cos(a) * r, z = Math.sin(a) * r, t = q() * TAU, hh = h * (.6 + q() * .7), l = hh * (.2 + q() * .5), c = Math.cos(t), s = Math.sin(t), k = b.p.length / 3, la = q() * TAU; b.p.push(x - c * w, 0, z - s * w, x + c * w, 0, z + s * w, x + Math.cos(la) * l, hh, z + Math.sin(la) * l); for (let j = 0; j < 3; j++) { b.n.push(0, 1, 0); b.u.push(0, 0); const v = (j === 2 ? 1.12 : .5) * (.85 + q() * .3); b.c.push(v, v, v * .85); } b.i.push(k, k + 1, k + 2); } return K.shared(meshOf(b, null).geometry); });
    const bladeMat = () => once('bladeMat', () => K.shared(leafy(std('#ffffff', .9, 0, { side: T.DoubleSide, vertexColors: true }), .1, 'g')));
    function tufts(op = {}) {
      const rad = op.r || 15, n = (op.n || 9000) * (lite ? .4 : 1) | 0, L = [], [ex, ez] = op.at || eye, c = season === 'spring' ? ['#566634', '#5f703b', '#4b5b2d', '#6f7543', '#867d4c'] : ['#525e2f', '#5c6835', '#485428', '#6d6e3d', '#8a7f4c'];
      for (let i = 0; i < n * 3 && L.length < n; i++) { const a = R() * TAU, d = Math.pow(R(), .72) * rad, x = ex + Math.cos(a) * d, z = ez + Math.sin(a) * d, k = W.kind(x, z); if (!(op.on || [1, 2]).includes(k) || op.skip?.(x, z)) continue; const s = (.8 + R() * .5) * (1 - .55 * Math.max(0, d / rad - .55) / .45) * (op.s || 1); L.push({ p: [x, ground(x, z) - .005, z], ry: R() * TAU, s: [s, s * (.8 + R() * .5), s], c: c[R() * c.length | 0] }); }
      fill(op.geo || blade(16, .0045, .075, .1, 3), bladeMat(), L, q => q, { dry: true, name: 'Grass' });
      if (op.geo || op.far === 0) return; const F = [], m = (op.far || 22000) * (lite ? .35 : 1) | 0, r1 = op.reach || 58, dryc = ['#8a8150', '#7c7a48']; for (let i = 0; i < m * 3 && F.length < m; i++) { const a = R() * TAU, d = rad * .7 + (r1 - rad * .7) * Math.pow(R(), .8), x = ex + Math.cos(a) * d, z = ez + Math.sin(a) * d; if (![1, 2].includes(W.kind(x, z)) || op.skip?.(x, z)) continue; const s = (.75 + R() * .8) * (1 - .6 * d / r1), dry = Math.sin(x * .31 + 2) * Math.sin(z * .27 + x * .09) > .45; F.push({ p: [x, ground(x, z) - .01, z], ry: R() * TAU, s: [s * 1.5, s, s * 1.5], c: dry || R() < .12 ? dryc[R() * 2 | 0] : c[R() * c.length | 0] }); }
      fill(blade(9, .011, .1, .22, 8), bladeMat(), F, q => q, { dry: true, name: 'Grass' });
    }
    // Low plants: ferns and saplings of the wood, reeds of the bank, clipped shrubs.
    const FERN = () => blade(34, .035, .55, .22, 9), REED = () => blade(26, .02, 1.5, .28, 11);
    const plants = (L, geo, c, op = {}) => fill(geo, bladeMat(), L, ([x, z, s = 1, y]) => ({ p: [x, (y ?? ground(x, z)) - .02, z], ry: R() * TAU, s: [s, s * (.8 + R() * .5), s], c: c[R() * c.length | 0] }), { dry: true, name: 'Undergrowth', ...op });
    // A shrub: sprays growing out and up from the foot, uneven at the edge, dark inside. Three of them, so no two neighbours match.
    const shrub = n => once('shrub' + n, () => { const q = rng(300 + n), b = { p: [], n: [], u: [], c: [], i: [] }, lobes = Array.from({ length: 7 }, () => [q() * TAU, .75 + q() * .5]); for (let i = 0; i < (lite ? 90 : 170); i++) { const a = q() * TAU, y = q(), k = Math.pow(q(), .45), e = lobes.reduce((m, [t, v]) => m + (v - 1) * Math.pow(Math.max(0, Math.cos(a - t)), 3), 1), h = Math.sqrt(Math.max(0, 1 - Math.pow(y, 2.2))) * e, d = V(Math.cos(a) * h, y * 1.7 - .7, Math.sin(a) * h), c = V(d.x * k, -.7 + (d.y + .7) * (.25 + .75 * k), d.z * k), up = V(d.x + (q() - .5) * .8, .55 + q() * .7, d.z + (q() - .5) * .8).normalize(), w = .2 + q() * .17, x = V().crossVectors(up, V(q() - .5, .2 + q() * .6, q() - .5).normalize()).normalize().multiplyScalar(w), m = V(d.x + (q() - .5) * .6, Math.max(0, d.y) * .8 + .35, d.z + (q() - .5) * .6).normalize(), sh = (.26 + .72 * k * k) * (.72 + .3 * y) * (.82 + q() * .36), j = b.p.length / 3; up.multiplyScalar(w); for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.p.push(c.x + x.x * s + up.x * t, c.y + x.y * s + up.y * t, c.z + x.z * s + up.z * t); b.n.push(m.x, m.y, m.z); b.u.push((s + 1) / 2, (t + 1) / 2); b.c.push(sh, sh, sh); } b.i.push(j, j + 1, j + 2, j, j + 2, j + 3); } return K.shared(meshOf(b, null).geometry); });
    const bushes = (L0, c = cols[0], op = {}) => [0, 1, 2].forEach(v => bush(L0.filter((e, i) => i % 3 === v), shrub(v), c, op)), bush = (L, geo, c, op) => fill(geo, leafMat(), L, ([x, z, s = 1, h = s]) => ({ p: [x, ground(x, z) + h * .42, z], ry: R() * TAU, s: [s * .72, h * .62, s * .72], c: c[R() * c.length | 0] }), { shadow: true, name: 'Shrubs', ...op });
    // A clipped hedge along a line: leaf cards over a dark body.
    function hedges(Ls, h = .7, w = .7, c = '#4a6a38') { const coat = (x, z, s, nx, nz) => { if (s >= 1) return [x + (R() - .5) * w * .85, ground(x, z) + h * (.2 + R() * .62), z + (R() - .5) * w * .85]; const top = R() < .36, o = top ? (R() - .5) * w * .84 : (R() < .5 ? -1 : 1) * w * (.35 + R() * .05), y = top ? h * (.88 + R() * .06) : h * (.02 + R() * .9); return [x + nx * o, ground(x, z) + y, z + nz * o]; }, k = kit(), body = std('#2f4524', 1), L = []; for (const l of Ls) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < .1) continue; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, y = ground(mx, mz); k.box(body, '#ffffff', mx, y - .2, mz, d, h + .1, w * .72, Math.atan2(-(b[1] - a[1]), b[0] - a[0])); const near = Math.hypot(mx - eye[0], mz - eye[1]) < 52; for (let t = 0; t < d; t += near ? .02 : .8) { const x = a[0] + (b[0] - a[0]) * t / d, z = a[1] + (b[1] - a[1]) * t / d; L.push([x, z, near ? .32 : 1.2, -(b[1] - a[1]) / d, (b[0] - a[0]) / d]); } } k.finish(S, { dry: true, name: 'Hedges' }); fill(K.leaves.clump(false), leafMat(), L, ([x, z, s, nx, nz]) => ({ p: coat(x, z, s, nx, nz), ry: R() * TAU, s: [s * .62, s * .5, s * .62], c }), { dry: true, name: 'Hedges' }); }

    // The city's own street lamp: a fluted iron post with one globe.
    function lamps(P, op = {}) {
      const post = once('lampPost', () => K.shared(lathe([[.26, 0], [.26, .1], [.21, .16], [.2, .5], [.13, .62], [.15, .7], [.085, .8], [.07, 2.6], [.1, 2.66], [.075, 2.74], [.06, 3.05], [.16, 3.16], [.17, 3.24], [0, 3.24]], 14))), globe = once('lampGlobe', () => K.shared(lathe([[.1, 0], [.17, .06], [.225, .2], [.215, .34], [.14, .46], [.06, .5], [.045, .56], [0, .6]], 16)));
      fill(post, iron(), P, ([x, z]) => ({ p: [x, ground(x, z), z], s: op.s || 1, c: '#23302a' }), { shadow: true, name: 'Lamps' }); fill(globe, once('globeMat', () => K.shared(std('#f4efe2', .35, 0, { emissive: C('#fff0cf'), emissiveIntensity: .22 }))), P, ([x, z]) => ({ p: [x, ground(x, z) + 3.24 * (op.s || 1), z], s: op.s || 1 }), { name: 'Lamps' });
    }
    // A park bench: wooden slats on iron ends, facing along ry (0: south).
    function benches(P) { const k = kit(), w = std('#ffffff', .8), I = iron(); for (const [x, z, ry] of P) k.at(x, ground(x, z), z, ry, () => { for (let i = 0; i < 5; i++) k.box(w, i % 2 ? '#8a6a48' : '#93724e', 0, .43, -.2 + i * .105, 1.8, .035, .085); for (let i = 0; i < 4; i++) k.box(w, i % 2 ? '#8a6a48' : '#93724e', 0, .52 + i * .105, -.27 - i * .028, 1.8, .085, .03); for (const s of [-.78, 0, .78]) { k.box(I, '#1d2422', s, 0, -.27, .05, .92, .05); k.box(I, '#1d2422', s, 0, .22, .05, .43, .05); k.box(I, '#1d2422', s, .39, -.02, .05, .04, .52); if (s) { k.box(I, '#1d2422', s, .62, -.02, .05, .035, .5); k.box(I, '#1d2422', s, .43, .22, .05, .2, .04); } } }); k.finish(S, { name: 'Benches' }); }
    // Flags on their poles, the wind from the west. P: [x, z, pole height, flag length, the pole's foot if not the ground]
    function flags(P) {
      const k = kit(), pole = std('#ffffff', .35, .6), cloth = once('flagMat', () => { const m = std('#ffffff', .8, 0, { side: T.DoubleSide, map: tex(cv(494, 260, c => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#efece6' : '#ad2030'; c.fillRect(0, i * 20, 494, 20); } c.fillStyle = '#27315e'; c.fillRect(0, 0, 198, 140); c.fillStyle = '#f2f0ea'; for (let r = 0; r < 9; r++) for (let i = 0; i < (r % 2 ? 5 : 6); i++) { const x = 16.5 + i * 33 + (r % 2) * 16.5, y = 14 + r * 14; c.beginPath(); for (let q = 0; q < 10; q++) { const a = q * PI / 5 - PI / 2, d = q % 2 ? 2.6 : 6.4; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.fill(); } })) }), u = { value: 0 }; m.userData.t = u;
        m.onBeforeCompile = sh => { sh.uniforms.dcT = u; sh.vertexShader = 'uniform float dcT;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `float dcA = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .9, dcU = position.x; vec3 objectNormal = normalize(vec3(-cos(dcU * 6.5 - dcT * 5. + dcA + position.y) * .75 * sqrt(dcU), 0., 1.));`).replace('#include <begin_vertex>', `vec3 transformed = position; transformed.z += sin(dcU * 6.5 - dcT * 5. + dcA + position.y) * .13 * sqrt(dcU); transformed.y -= dcU * dcU * .2 + sin(dcA * 3. + dcT) * .03 * dcU;`); }; m.customProgramCacheKey = () => 'dc-flag'; return K.shared(m); });
      const g = once('flagGeo', () => { const f = new T.PlaneGeometry(1, .56, 22, 6); f.translate(.5, 0, 0); return K.shared(f); }); S.up(t => { cloth.userData.t.value = t; });
      for (const [x, z, h, , y = ground(x, z)] of P) { k.drum(pole, '#c9c4ba', x, y - .1, z, .26, .22); k.put(k.geo.col, pole, '#f2f2f2', k.mx(x, y + h / 2, z, .012 * h / 2 + .03, h, .012 * h / 2 + .03)); k.put(k.geo.ball, pole, '#d8b45a', k.mx(x, y + h + .08, z, .11, .11, .11)); } k.finish(S, { name: 'Flagpoles' });
      fill(g, cloth, P, ([x, z, h, l = 2.4, y = ground(x, z)]) => ({ p: [x + .05, y + h - l * .3, z], ry: .28, s: [l, l, l] }), { shadow: true, name: 'Flags' });
    }
    // Pipe railing along a line: posts every 2.4 m, two rails.
    function rail(l, h = 1, c = '#3b4448', foot = 0) { const k = kit(), I = iron(); let P = [], left = 0; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = left; for (; t < d; t += 2.4) P.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d]); left = t - d; } P = P.map(([x, z]) => [x, ground(x, z), z]); P.forEach((p, i) => { k.pole(I, c, p[0], p[1] - .05, p[2], .032, h + .05); if (foot) { k.pole(I, '#4a4a44', p[0], p[1] + foot, p[2], .085, .016); k.pole(I, c, p[0], p[1] + foot, p[2], .045, .06); k.pole(I, c, p[0], p[1] + h - .035, p[2], .041, .07); } const q = P[i + 1]; if (q) for (const y of [h, h * .52]) k.rod(I, c, [p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], .024); }); k.finish(S, { name: 'Railing' }); }
    // Iron pickets on a line, drawn on a strip.
    function fence(Ls, h = 1.6, y0 = 0) { const b = buf(), t = once('picket', () => K.shared(tex(cv(128, 128, g => { g.clearRect(0, 0, 128, 128); g.fillStyle = '#16191a'; for (let i = 0; i < 4; i++) { g.fillRect(i * 32 + 13, 12, 6, 116); g.beginPath(); g.moveTo(i * 32 + 9, 16); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 23, 16); g.fill(); } g.fillRect(0, 22, 128, 6); g.fillRect(0, 108, 128, 6); })))); for (const l of Ls) { let s = 0; for (let i = 0; i + 1 < l.length; i++) { const [a, c] = [l[i], l[i + 1]], d = Math.hypot(c[0] - a[0], c[1] - a[1]); if (d < .1) continue; const ya = ground(...a) + y0, yc = ground(...c) + y0; quad(b, [[a[0], ya, a[1]], [c[0], yc, c[1]], [c[0], yc + h, c[1]], [a[0], ya + h, a[1]]], [(c[1] - a[1]) / d, 0, -(c[0] - a[0]) / d], [[s, 0], [s + d / .56, 0], [s + d / .56, 1], [s, 1]]); s += d / .56; } } if (b.i.length) { const m = meshOf(b, std('#ffffff', .5, .3, { map: t, alphaTest: .4, side: T.DoubleSide }), true); m.name = 'Fence'; S.add(m); } }
    // Low walls: stone with a cap.
    function walls(Ls, h = .55, w = .4) { const k = kit(), m = stone('garden', '#d6d0c2', .85, 3, ashlar('garden', 8, 4, 5, 34), .015); for (const l of Ls) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < .15) continue; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = Math.max(ground(...a), ground(...b)), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); k.box(m, '#ffffff', x, y - .6, z, d + w * .5, h + .6, w, ry); k.box(m, '#f4f0e6', x, y + h, z, d + w * .8, .1, w + .14, ry); } k.finish(S, { name: 'Walls' }); }

    // The river's edge here, each line turned so that the water lies on its left hand's far side: [x, z, nx, nz] with n towards the water.
    const shore = () => W.site.shore.map(W.ln).map(l => { const P = l.map(([x, z], i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x, z, (b[1] - a[1]) / d, -(b[0] - a[0]) / d]; }); let s = 0; for (const [x, z, nx, nz] of P) s += (W.wet(x + nx * 1.5, z + nz * 1.5) ? 1 : 0) - (W.wet(x - nx * 1.5, z - nz * 1.5) ? 1 : 0); return s < 0 ? P.map(([x, z, a, b]) => [x, z, -a, -b]) : P; });
    const along = (l, step, f) => { let left = 0; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < .01) continue; let t = left; for (; t < d; t += step) { const u = t / d; f(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[1] - a[1]) / d * Math.sign((b[1] - a[1]) * a[2] - (b[0] - a[0]) * a[3] || 1), -(b[0] - a[0]) / d * Math.sign((b[1] - a[1]) * a[2] - (b[0] - a[0]) * a[3] || 1), Math.atan2(-(b[1] - a[1]), b[0] - a[0])); } left = t - d; } };
    const nearEye = (x, z) => Math.hypot(x - eye[0], z - eye[1]);
    // An earth bank worn by the tide: a crumbling edge, mud down to the water, stones, roots, drift and reeds.
    function bank() {
      const mud = buf(), stones = [], reeds = [], ferns = [], shrubs = [], k = kit(), bark = barkMat(), q = rng(1967); mud.c = [];
      for (const l of shore()) {
        const rows = []; along(l, 1.3, (x, z, nx, nz) => { const w = 1.6 + q() * 1.6, h = ground(x, z), j = () => (q() - .5) * .3; rows.push([[x - nx * .5, h + .03, z - nz * .5], [x + nx * (.25 + j()), h - .16 + j() * .3, z + nz * (.25 + j())], [x + nx * w * .5, RIVER + .16 + j() * .4, z + nz * w * .5], [x + nx * w * 1.25, RIVER - .5, z + nz * w * 1.25]]);
          const d = nearEye(x, z); if (d < 150) { for (let i = 0; i < 2; i++) if (q() < .55) { const s = .09 + q() * q() * .6, t = w * (.3 + q() * .75); stones.push([x + nx * t, RIVER + .1 - t * .06, z + nz * t, s]); } if (q() < .22) for (let i = 0; i < 4; i++) { const t = w * (.35 + q() * .5); reeds.push([x + nx * t + (q() - .5) * 1.6, z + nz * t + (q() - .5) * 1.6, .6 + q() * .5, RIVER - .05]); } if (q() < .75) ferns.push([x - nx * (.3 + q() * 1.6), z - nz * (.3 + q() * 1.6), .7 + q() * .8]); if (q() < .3) shrubs.push([x - nx * (.6 + q() * 2.4), z - nz * (.6 + q() * 2.4), 1 + q() * 1.7, .9 + q() * 1.5]); }
          if (d < 110 && q() < .14) { const y = h - .12; for (let i = 0; i < 3; i++) { const a = (q() < .5 ? 1 : -1) * (.7 + q() * .7), dx = nx * Math.cos(a) - nz * Math.sin(a), dz = nx * Math.sin(a) + nz * Math.cos(a), L = .8 + q() * 1.5, m = [x + dx * L * .5, y - .02 + q() * .12, z + dz * L * .5]; k.rod(bark, '#7a6a58', [x - dx * .5, y + .1, z - dz * .5], m, .05 + q() * .05); k.rod(bark, '#6d5e4e', m, [x + dx * L, RIVER - .1, z + dz * L], .025 + q() * .035); } }
          if (d < 130 && q() < .035) { const a = q() * TAU, L = 2 + q() * 4, t = w * .8, cx = x + nx * t, cz = z + nz * t; k.rod(bark, '#9a8d7a', [cx - Math.cos(a) * L / 2, RIVER + .05, cz - Math.sin(a) * L / 2], [cx + Math.cos(a) * L / 2, RIVER + .12 + q() * .5, cz + Math.sin(a) * L / 2], .09 + q() * .12); } });
        // one worn surface: every point takes the slope of the ground about it
        const b0 = mud.p.length / 3; rows.forEach((row, i) => { const wear = .82 + q() * .26; row.forEach((v, j) => { const u = rows[Math.min(rows.length - 1, i + 1)][j], w = rows[Math.max(0, i - 1)][j], e = row[Math.min(3, j + 1)], f = row[Math.max(0, j - 1)], n = V(u[0] - w[0], u[1] - w[1], u[2] - w[2]).cross(V(e[0] - f[0], e[1] - f[1], e[2] - f[2])).normalize(); if (n.y < 0) n.negate(); n.y += .35; n.normalize(); const t = [1, .86, .55, .4][j] * wear; mud.p.push(...v); mud.n.push(n.x, n.y, n.z); mud.u.push(v[0], v[2]); mud.c.push(t, t * .98, t * .94); }); });
        for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 3; j++) { const a = b0 + i * 4 + j; const [A, B, C2] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1]], up = (B[2] - A[2]) * (C2[0] - A[0]) - (B[0] - A[0]) * (C2[2] - A[2]) > 0; mud.i.push(...(up ? [a, a + 1, a + 5, a, a + 5, a + 4] : [a, a + 5, a + 1, a, a + 4, a + 5])); }
      }
      const m = meshOf(mud, std('#665a44', .85, 0, { map: scaled(turf(), 3), bumpMap: scaled(turf(), 3), bumpScale: .05, vertexColors: true, side: T.DoubleSide })); m.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );'); }; m.material.customProgramCacheKey = () => 'dc-bank'; m.name = 'Bank'; S.add(m); k.finish(S, { name: 'Roots' });
      fill(GEO().rock, once('rockMat', () => K.shared(std('#ffffff', .92, 0, { map: rockTex().map, bumpMap: rockTex().bumpMap, bumpScale: .02 }))), stones, ([x, y, z, s]) => ({ p: [x, y, z], ry: q() * TAU, rx: q(), s: [s * 1.2, s * .7, s], c: ['#8c867a', '#7a756a', '#99917f', '#6c6a60'][q() * 4 | 0] }), { name: 'Stones' });
      plants(reeds, REED(), ['#4f6a2e', '#5f7437', '#455e2a', '#7a7c42']); plants(ferns, FERN(), ['#5f8038', '#6f8d42', '#547334']); bushes(shrubs, undefined, { dry: false });
    }
    // The stone sea wall: coursed face, a coping of long blocks.
    function quay() { const b = buf(), k = kit(), face = stone('quay', '#a79f90', .9, 4, ashlar('quay', 7, 3, 7, 60, 60), .03), cope = stone('cope', '#cfc8ba', .85, 4, paving(), .01); for (const l of shore()) along(l, 1.8, (x, z, nx, nz, ry) => { const y = Math.max(ground(x, z), ground(x - nx, z - nz)), cx = x + Math.cos(ry) * .9, cz = z - Math.sin(ry) * .9; k.box(face, '#ffffff', cx - nx * .2, RIVER - 1.6, cz - nz * .2, 1.84, y + 1.6 - RIVER + .02, .5, ry); k.box(cope, ['#ffffff', '#f1ede4', '#e6e0d4'][R() * 3 | 0], cx - nx * .28, y + .02, cz - nz * .28, 1.775, .2, .8, ry); k.box(face, '#8f8a6e', cx + nx * .062, RIVER - .6, cz + nz * .062, 1.84, .95, .02, ry); }); k.finish(S, { name: 'Sea wall' }); }
    // Fallen petals about the eye, more on the wind.
    function petals(op = {}) {
      const g = once('petal', () => { const p = new T.CircleGeometry(.5, 6); p.scale(1, .72, 1); p.rotateX(-PI / 2); return K.shared(p); }), m = once('petalMat', () => K.shared(std('#ffffff', .8, 0, { side: T.DoubleSide }))), L = [], rad = op.r || 22, n = (op.n || 9000) * (lite ? .4 : 1), c = ['#fbe3ea', '#fff4f5', '#f6ccd8'];
      for (let i = 0; i < n; i++) { const a = R() * TAU, d = Math.pow(R(), .8) * rad, x = eye[0] + Math.cos(a) * d, z = eye[1] + Math.sin(a) * d, wet = W.wet(x, z); L.push({ p: [x, wet ? RIVER + .012 : ground(x, z) + .012 + (W.kind(x, z) === 1 ? .035 * R() : 0), z], ry: R() * TAU, rx: wet ? 0 : (R() - .5) * .6, s: .02 + R() * .012, c: c[R() * 3 | 0] }); }
      fill(g, m, L, q => q, { dry: true, name: 'Petals' });
      const F = Array.from({ length: lite ? 120 : 320 }, () => [(R() - .5) * 44, R() * 7, (R() - .5) * 44, R() * TAU, .6 + R() * .8]), im = fill(g, m, F, q => ({ p: [eye[0] + q[0], 2, eye[1] + q[2]], s: .026 }), { dry: true, name: 'Petals' }), y0 = ground(...eye), e = new T.Euler(), v = V();
      S.up(t => { F.forEach((q, i) => { const y = ((q[1] - t * .42 * q[4]) % 7 + 7) % 7, u = t * .5 * q[4] + q[3]; v.set(eye[0] + ((q[0] + t * .55 * q[4] + Math.sin(u * 2.1) * .5 + 22) % 44 + 44) % 44 - 22, y0 + y, eye[1] + q[2] + Math.cos(u * 1.7) * .6); im.setMatrixAt(i, M.compose(v, Q.setFromEuler(e.set(u * 2, u, u * 1.4)), V(.026, .026, .026))); }); im.instanceMatrix.needsUpdate = true; });
    }
    // Spring beds: tulip heads on their stems over low leaves.
    function flowers(P, c = ['#d8362f', '#f0c33c', '#f4f0ea', '#e86f8e', '#8a4fa8']) {
      const head = once('tulip', () => K.shared(lathe([[0, 0], [.032, .028], [.018, .072]], 5))); plants(P.map(([x, z]) => [x, z, .55]), blade(5, .016, .4, .06, 21), ['#5f8a48', '#6b9450']);
      fill(head, once('tulipMat', () => K.shared(std('#ffffff', .6, 0, { side: T.DoubleSide }))), P, ([x, z], i) => ({ p: [x, ground(x, z) + .3 + R() * .08, z], s: 1.35 + R() * .3, c: c[(Math.floor(x / 2.2) + Math.floor(z / 2.6) * 3 + 60) % c.length] }), { dry: true, name: 'Flowers' });
    }
    // A fountain's jet in a pool: a column of drops thrown up and falling back, and its curb.
    function jet({ y, p }) {
      const c = p[0].reduce((a, q) => [a[0] + q[0] / p[0].length, a[1] + q[1] / p[0].length], [0, 0]), rad = Math.hypot(p[0][0][0] - c[0], p[0][0][1] - c[1]); if (rad > 20) return; const k = kit(), m = stone('cope', '#cfc8ba', .85, 4, paving(), .01), n = lite ? 500 : 1500, q0 = Array.from({ length: n }, () => [R(), R() * TAU, R(), R() < .72 ? 1 : 0]);
      for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; k.box(m, '#ffffff', c[0] + Math.cos(a) * (rad + .3), y - .4, c[1] + Math.sin(a) * (rad + .3), .7, .85, rad * TAU / 60 + .06, -a); } k.finish(S, { name: 'Fountain' });
      const pos = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); const f = t => { q0.forEach(([u, a, s, up], i) => { const v = (u + t * .42) % 1, H = up ? 6.4 : 1.6, h = 4 * v * (1 - v) * H * (.75 + s * .3), r = up ? v * (.25 + s * .8) : rad * .62 * (1 - v * .8); pos[i * 3] = c[0] + Math.cos(a) * r; pos[i * 3 + 1] = y + h; pos[i * 3 + 2] = c[1] + Math.sin(a) * r; }); g.attributes.position.needsUpdate = true; }; f(0);
      const o = new T.Points(g, new T.PointsMaterial({ map: K.dotTex, color: '#f4f8fa', size: .26, transparent: true, opacity: .6, depthWrite: false })); o.frustumCulled = false; S.add(o); S.up(f);
    }
    // The promenade behind the coping: concrete poured in bays, square to the wall. from, to: metres in from the water's edge.
    function promenade(from = .66, to = 3.1) {
      const b = buf(), t = concrete(1); for (const l of shore()) { let s = 0, was = null; along(l, 1.5, (x, z, nx, nz) => { const P = [from, to].map(d => { const a = x - nx * d, c = z - nz * d; return [a, ground(a, c) + .03, c]; }); if (was && Math.hypot(P[0][0] - was[0][0], P[0][2] - was[0][2]) < 3) quad(b, [was[0], was[1], P[1], P[0]], [0, 1, 0], [[0, s], [1, s], [1, s + .25], [0, s + .25]]); if (was) s += .25; was = P; }); }
      const m = meshOf(b, broad(std('#e4ddcf', .9, 0, { map: t.map, bumpMap: t.bumpMap, bumpScale: .012, side: T.DoubleSide }), .25)); m.material.side = T.DoubleSide; m.name = 'Promenade'; m.receiveShadow = true; m.castShadow = false; S.add(m);
      // the turf's edge, grown out over the concrete
      const E1 = []; for (const l of shore()) along(l, .055, (x, z, nx, nz) => { if (nearEye(x, z) > 30 || R() < .3) return; const d = to + (R() - .35) * .22; E1.push([x - nx * d, z - nz * d, .75 + R() * .7]); }); plants(E1, blade(16, .0045, .11, .1, 3), ['#526a2e', '#496029', '#67763d', '#7a7c48'], { name: 'Grass' });
    }
    let edge; const paved = (x, z) => { edge ??= shore().flatMap(l => { const P = []; along(l, 1, (a, b, nx, nz) => P.push([a, b, nx, nz])); return P; }); let q = null, m = 25; for (const e of edge) { const d = (e[0] - x) ** 2 + (e[1] - z) ** 2; if (d < m) { m = d; q = e; } } if (!q) return false; const d = (q[0] - x) * q[2] + (q[1] - z) * q[3]; return d > 0 && d < 3.1; };
    // What lies under the cherries: worn soil at the trunk, a drift of petals thickest there and along the path's edges, twigs.
    function litter(op = {}) {
      const rad = op.r || 34, T1 = W.ln(W.site.trees).map((p, i) => [...p, W.site.trees[i][2], W.site.trees[i][3]]).filter(p => nearEye(p[0], p[1]) < rad), g = once('petal4', () => { const p = new T.CircleGeometry(.5, 4); p.scale(1, .7, 1); p.rotateX(-PI / 2); return K.shared(p); }), m = once('petalMat', () => K.shared(std('#ffffff', .8, 0, { side: T.DoubleSide }))), L = [], c = ['#f6cfdb', '#fde9ee', '#eeb2c4', '#f3c2d0'], drift = (x, z) => clamp(.5 + .5 * Math.sin(x * .9 + 1.7 * Math.sin(z * .63)) * Math.sin(z * 1.1 + 1.3 * Math.sin(x * .57)) + .3 * Math.sin(x * 3.1 + z * 2.3), 0, 1), soil = buf(), k = kit(), bark = barkMat(), flat = lite ? .4 : 1;
      const lay = (x, z, up = 0) => { const wet = W.wet(x, z); L.push({ p: [x, (wet ? RIVER : ground(x, z) + up) + .014 + (W.kind(x, z) === 1 && !up ? R() * .03 : 0), z], ry: R() * TAU, rx: wet ? 0 : (R() - .5) * .7, s: .022 + R() * .016, c: c[R() * 4 | 0] }); };
      for (const [x, z, h, kind] of T1) { const n = 18, a = .45 + h * .05, y = ground(x, z), ring = Array.from({ length: n }, (_, i) => { const e = i / n * TAU, d = a * (.8 + R() * .5); return [x + Math.cos(e) * d, z + Math.sin(e) * d]; }); ring.forEach((p, i) => { const q = ring[(i + 1) % n]; quad(soil, [[x, y + .06, z], [x, y + .06, z], [q[0], ground(...q) + .012, q[1]], [p[0], ground(...p) + .012, p[1]]], [0, 1, 0], [[x, z], [x, z], q, p]); });
        if (kind === 1 && bloom) for (let i = 0, N = 6200 * flat * Math.min(1.35, h / 6); i < N; i++) { const e = R() * TAU, d = Math.pow(R(), .7) * h * .6, X = x + Math.cos(e) * d, Z = z + Math.sin(e) * d; if (R() < .35 + .65 * drift(X, Z)) lay(X, Z, paved(X, Z) ? .035 : 0); }
        for (let i = 0; i < 4; i++) { const e = R() * TAU, d = .6 + R() * h * .5, t = R() * TAU, w = .1 + R() * .28, X = x + Math.cos(e) * d, Z = z + Math.sin(e) * d; if (!W.wet(X, Z)) k.rod(bark, '#a08c78', [X, ground(X, Z) + .03, Z], [X + Math.cos(t) * w, ground(X, Z) + .05, Z + Math.sin(t) * w], .003 + R() * .003); } }
      if (bloom) for (const l of shore()) along(l, .0045 / flat, (x, z, nx, nz) => { if (nearEye(x, z) > 26 || R() > .15 + drift(x * 1.7, z * 1.7)) return; const u = R(), d = u < .55 ? .7 + R() * R() * .55 : u < .85 ? 3.08 - R() * R() * .6 : .7 + R() * 2.4; lay(x - nx * d, z - nz * d, .035); });
      if (soil.i.length) { const o1 = meshOf(soil, std('#6d5a43', 1, 0, { map: scaled(turf(), 1.6), bumpMap: scaled(turf(), 1.6), bumpScale: .05, side: T.DoubleSide })); o1.name = 'Soil'; o1.receiveShadow = true; S.add(o1); } k.finish(S, { dry: true, shadow: false, name: 'Twigs' }); fill(g, m, L, q => q, { dry: true, name: 'Petals' });
      // dandelions in the grass
      const D1 = []; for (let i = 0; i < 1500 && D1.length < 240; i++) { const e = R() * TAU, d = Math.sqrt(R()) * 20, x = eye[0] + Math.cos(e) * d, z = eye[1] + Math.sin(e) * d; if (W.kind(x, z) === 1) D1.push([x, z]); } fill(g, once('dandelion', () => K.shared(std('#ffffff', .9))), D1, ([x, z]) => ({ p: [x, ground(x, z) + .055 + R() * .03, z], s: .034, c: '#f0c22e' }), { dry: true, name: 'Flowers' });
    }
    // Picnic tables: plank tops on steel frames. P: [x, z, ry]
    function tables(P) { const k = kit(), w = std('#ffffff', .85), I = iron(); for (const [x, z, ry] of P) k.at(x, ground(x, z), z, ry, () => { for (let i = 0; i < 5; i++) k.box(w, i % 2 ? '#8d7355' : '#9a8062', 0, .73, -.3 + i * .15, 2.1, .04, .138); for (const e of [-1, 1]) { for (const i of [0, 1]) k.box(w, i ? '#8d7355' : '#957a5b', 0, .44, e * (.66 + i * .145), 2.1, .04, .135); for (const f of [-.72, .72]) { k.rod(I, '#3a4038', [f, 0, e * .62], [f, .73, e * .18], .024); k.rod(I, '#3a4038', [f, .42, 0], [f, .42, e * .82], .024); } } }); k.finish(S, { name: 'Tables' }); }
    // Concrete pads under benches.
    function slabs(P, w = 2.5, d = 1.5) { const k = kit(), m = stone('pad', '#d8d1c3', .9, 3, concrete(0), .012); for (const [x, z, ry] of P) k.box(m, '#ffffff', x, ground(x, z) - .1, z, w, .135, d, ry); k.finish(S, { shadow: false, name: 'Pads' }); }
    // Slatted litter bins with a lid.
    function bins(P) { const k = kit(), I = iron(); for (const [x, z] of P) k.at(x, ground(x, z), z, 0, () => { k.drum(I, '#1b2320', 0, .06, 0, .23, .74); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; k.box(I, '#26332d', Math.cos(a) * .285, .03, Math.sin(a) * .285, .012, .84, .055, -a); } for (const y of [.06, .44, .84]) k.put(k.geo.torus, I, '#26332d', k.mx(0, y, 0, .285, .1, .285)); k.drum(I, '#26332d', 0, .97, 0, .3, .03); for (let i = 0; i < 4; i++) k.pole(I, '#26332d', Math.cos(i * PI / 2) * .24, .84, Math.sin(i * PI / 2) * .24, .012, .14); }); k.finish(S, { name: 'Bins' }); }
    // Trees along the river's far banks. skip: where the shore is open.
    function farshore(op = {}) {
      const cells = new Map(), clump = K.leaves.far; for (const P of W.D.river.map(W.mv)) for (const ring of P) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 1 || d > 900) continue; for (let t = R() * 14; t < d; t += 9 + R() * 9) { const x = a[0] + (b[0] - a[0]) * t / d, z = a[1] + (b[1] - a[1]) * t / d, D0 = Math.hypot(x, z); if (D0 < 330 || D0 > 4200 || op.skip?.(x, z)) continue; const nx = (b[1] - a[1]) / d, nz = -(b[0] - a[0]) / d, e = W.wet(x + nx * 9, z + nz * 9) ? -1 : 1, q = 8 + R() * 14, X = x + nx * e * q, Z = z + nz * e * q; if (W.wet(X, Z)) continue; const h = 8 + R() * 9, key = `${Math.floor(X / 1800)} ${Math.floor(Z / 1800)}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push({ p: [X, ground(X, Z) + h * .5, Z], ry: R() * TAU, s: [h * .62, h * .55, h * .62], c: cols[0][R() * cols[0].length | 0] }); } }
      for (const L of cells.values()) fill(clump, leafMat(true), L, q => q, { sphere: 25, name: 'Backdrop trees' });
    }
    // Where one class of ground meets the grass, near the eye. f(x, z, nx, nz, ry): n points into the grass.
    function edges(cls, step, rad, f) {
      for (const P of W.site.ground[cls].map(W.mv)) for (const ring of P) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < .05 || nearEye(a[0], a[1]) > rad + d) continue; const nx = (b[1] - a[1]) / d, nz = -(b[0] - a[0]) / d, ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), n = Math.max(1, Math.round(d / step)); for (let j = 0; j < n; j++) { const u = (j + .5) / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; if (nearEye(x, z) > rad) continue; const s = [1, 2].includes(W.kind(x + nx * .6, z + nz * .6)) ? 1 : [1, 2].includes(W.kind(x - nx * .6, z - nz * .6)) ? -1 : 0; if (s) f(x, z, nx * s, nz * s, ry, d / n); } }
    }
    // Grass grown out over the edge of a path.
    const verge = (cls, rad = 28) => { const L = []; edges(cls, .06, rad, (x, z, nx, nz) => { const d = (R() - .45) * .16; L.push([x + nx * d, z + nz * d, .75 + R() * .7]); }); plants(L, blade(16, .0045, .1, .1, 3), season === 'spring' ? ['#526a2e', '#496029', '#67763d', '#7a7c48'] : ['#4c6129', '#435725', '#666f38', '#7a7844'], { name: 'Grass' }); };
    // A low granite kerb between a road and the grass.
    function kerb(cls, rad = 80) { const k = kit(), m = once('kerbMat', () => K.shared(std('#b4afa5', .88))); edges(cls, 1.2, rad, (x, z, nx, nz, ry, l) => k.box(m, ['#ffffff', '#ece8e0', '#dcd8d0'][R() * 3 | 0], x + nx * .06, ground(x, z) - .13, z + nz * .06, l - .012, .2, .15, ry)); k.finish(S, { name: 'Kerbs' }); }
    // What grows and falls in a lawn: clover in patches, daisies and dandelions, a few old leaves.
    function meadow(op = {}) {
      const rad = op.r || 22, tre = once('clover', () => { const g = { p: [], n: [], u: [], i: [] }; for (let q = 0; q < 3; q++) { const a = q * TAU / 3, k = g.p.length / 3; for (const [r, t] of [[0, 0], [.6, -.5], [1, 0], [.6, .5]]) { g.p.push(Math.cos(a + t) * r, r * .12, Math.sin(a + t) * r); g.n.push(0, 1, 0); g.u.push(0, 0); } g.i.push(k, k + 2, k + 1, k, k + 3, k + 2); } return K.shared(meshOf(g, null).geometry); }), flat = once('fleck', () => { const p = new T.CircleGeometry(.5, 5); p.scale(1, .62, 1); p.rotateX(-PI / 2); return K.shared(p); }), m = once('fleckMat', () => K.shared(std('#ffffff', .85, 0, { side: T.DoubleSide }))), A = [], B = [];
      const spot = () => { const a = R() * TAU, d = Math.pow(R(), .6) * rad; return [eye[0] + Math.cos(a) * d, eye[1] + Math.sin(a) * d]; }, ok = (x, z) => [1, 2].includes(W.kind(x, z)) && !op.skip?.(x, z);
      for (let i = 0; i < (lite ? 26 : 70); i++) { const [cx, cz] = spot(), q = .25 + R() * .9; for (let j = 0; j < 46 * q + 10; j++) { const a = R() * TAU, d = Math.sqrt(R()) * q, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (ok(x, z)) { A.push([x, z]); if (R() < .1) B.push([x, z, .02, .055, '#f3f1ea']); } } }
      for (let i = 0; i < (lite ? 60 : op.flowers ?? 190); i++) { const [x, z] = spot(); if (ok(x, z)) B.push([x, z, .032, .06 + R() * .03, R() < .55 ? '#efc02c' : '#f6f4ee']); } for (let i = 0; i < (lite ? 80 : op.leaves ?? 260); i++) { const [x, z] = spot(); if (ok(x, z)) B.push([x, z, .05 + R() * .05, .03, ['#8a6a3c', '#a5854c', '#6f5a34', '#94914c'][R() * 4 | 0]]); }
      fill(tre, m, A, ([x, z]) => ({ p: [x, ground(x, z) + .045 + R() * .02, z], ry: R() * TAU, s: .022 + R() * .012, c: ['#5d8a44', '#6b9850', '#4f7a3c'][R() * 3 | 0] }), { dry: true, name: 'Clover' }); fill(flat, m, B, ([x, z, s, h, c]) => ({ p: [x, ground(x, z) + h, z], ry: R() * TAU, rx: (R() - .5) * .5, s, c }), { dry: true, name: 'Flowers' });
    }
    // Along an earth bank: pond lily pads in the slack water, drifting leaves, pebbles and old leaves on the mud, a fallen trunk.
    function shallows(op = {}) {
      const pad = once('lily', () => { const s = new T.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 14; i++) { const a = .22 + i / 14 * (TAU - .44); s.lineTo(Math.cos(a) * (.5 + .03 * Math.sin(a * 3)), Math.sin(a) * .42); } const g = new T.ShapeGeometry(s); g.rotateX(-PI / 2); return K.shared(g); }), m = once('lilyMat', () => leafy(std('#ffffff', .8, 0, { side: T.DoubleSide }), .06, 'l')), rad = op.r || 75, P = [], B = [], L = [], U = [], q = rng(1931), k = kit(), bark = barkMat();
      for (const l of shore()) { along(l, .5, (x, z, nx, nz) => { const d = nearEye(x, z); if (d > rad) return; const thick = Math.sin(x * .21 + 1) * Math.sin(z * .17 + 2) + .25; if (thick > 0) for (let i = 0; i < 3; i++) if (q() < thick) { const t = 2.6 + q() * q() * 4.4, a = x + nx * t + (q() - .5), b = z + nz * t + (q() - .5); if (W.wet(a, b)) { P.push([a, b, .2 + q() * .24]); if (q() < .06) B.push([a + .1, b, .05]); } }
          for (let i = 0; i < 2; i++) { const t = 1.2 + q() * q() * 9; if (W.wet(x + nx * t, z + nz * t)) L.push([x + nx * t + (q() - .5) * 2, z + nz * t + (q() - .5) * 2, RIVER + .012]); }
          for (let i = 0; i < 7; i++) { const t = q() * 1.7, s = .02 + q() * q() * .075; U.push([x + nx * t + (q() - .5) * .4, z + nz * t + (q() - .5) * .4, t, s]); } });
        along(l, 23, (x, z, nx, nz) => { if (nearEye(x, z) > rad || q() < .35) return; const len = 5 + q() * 4, a = Math.atan2(nz, nx) + (q() - .5) * 1.3, e = [Math.cos(a), Math.sin(a)], y = ground(x, z), top = [x + e[0] * len, RIVER - .25, z + e[1] * len], foot = [x - e[0] * 1.6, y + .35, z - e[1] * 1.6]; k.rod(bark, '#8d8070', foot, top, .16 + q() * .07); for (let i = 0; i < 6; i++) { const u = .45 + q() * .5, c = foot.map((v, j) => v + (top[j] - v) * u), t = a + (q() < .5 ? 1 : -1) * (.6 + q() * .6), g = .6 + q() * 1.3; k.rod(bark, '#7d7163', c, [c[0] + Math.cos(t) * g, c[1] + .25 + q() * .8, c[2] + Math.sin(t) * g], .025 + q() * .025); } }); }
      fill(pad, m, P, ([x, z, s]) => ({ p: [x, RIVER + .015 + q() * .012, z], ry: q() * TAU, rx: (q() - .5) * .08, s: [s * 1.2, 1, s * 1.2], c: ['#48652d', '#547134', '#3f5a2b', '#6b7438'][q() * 4 | 0] }), { name: 'Lily pads' }); fill(GEO().rod, once('lilyFlower', () => K.shared(std('#ffffff', .6))), B, ([x, z, s]) => ({ p: [x, RIVER + .09, z], s: [s * .7, .06, s * .7], c: '#e8bf2a' }), { name: 'Lily pads' });
      const fl = once('driftLeaf', () => { const p = new T.CircleGeometry(.5, 5); p.scale(1, .55, 1); p.rotateX(-PI / 2); return K.shared(p); }); fill(fl, m, L, ([x, z, y]) => ({ p: [x, y, z], ry: q() * TAU, s: .05 + q() * .06, c: ['#8b7a3e', '#a08a4a', '#6f7f3c', '#7a5f38'][q() * 4 | 0] }), { dry: true, name: 'Leaves' });
      const down = (x, z, t) => { const h = ground(x, z); return t < .25 ? h - .12 : Math.max(RIVER - .05, (h - .16) + (RIVER + .16 - h + .16) * Math.min(1, (t - .25) / .9)); }; fill(GEO().rock, once('rockMat', () => K.shared(std('#ffffff', .92, 0, { map: rockTex().map, bumpMap: rockTex().bumpMap, bumpScale: .02 }))), U.filter((e, i) => i % 7 < 3), ([x, z, t, s]) => ({ p: [x, down(x, z, t), z], ry: q() * TAU, s: [s * 1.3, s * .7, s], c: ['#8c867a', '#6f695d', '#a19885', '#5d584e'][q() * 4 | 0] }), { dry: true, name: 'Stones' }); fill(fl, m, U.filter((e, i) => i % 7 >= 3), ([x, z, t]) => ({ p: [x, down(x, z, t) + .04, z], ry: q() * TAU, rx: (q() - .5) * .9, s: .06 + q() * .07, c: ['#7a5c36', '#94734a', '#5e4a2e', '#8a7d42'][q() * 4 | 0] }), { dry: true, name: 'Leaves' }); k.finish(S, { name: 'Fallen trees' });
    }
    return { edges, verge, kerb, meadow, shallows, promenade, litter, tables, slabs, bins, farshore, paved, trees, flowers, jet, scatter, tufts, plants, bushes, hedges, lamps, benches, flags, rail, fence, walls, bank, quay, petals, shore, along, fill, FERN, REED };
  }

  K.dc = { build, load, RIVER, kit, stone, ashlar, paving, granite, scaled, broad, grounds, mirror, world, meshOf, buf, quad, lathe, pediment, solid, GEO, V, clamp, small, once, barkMat, leafMat, credit: 'City of Washington, D.C. open data (CC BY 4.0) · © OpenStreetMap contributors (ODbL) · USGS 3D Elevation Program' };
})();
