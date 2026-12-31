// 616 | the vehicle library: every road vehicle on the site is built here, once, and drawn by instancing.
//
//   const f = CARS.of(S)                      the fleet of a scene, a group or anything with add(): one per parent
//   f.add('taxi', { x, y, z, ry, rx, rz, s }) a vehicle on the road at y, forward +z (axis: 'x' for builders whose
//                                             vehicles face +x). m: a Matrix4 to use instead (a kit's own frame).
//     col, col2      paint (hex), second colour (a truck's box)
//     len, wid, hei  stretch to a builder's old size, in metres (length, width, height)
//     lit 0..1       head and tail lamps, signs, light bars      brake 0..1  bright tail lamps
//     wreck 0..1     crumples panels, crushes the roof, breaks glass    burnt 0..1  chars it
//     dirt, snow 0..1; doors: 'FL FR RL' stand open; seed
//   f.set(i, matrix)                          moves one (traffic); f.flush() after a round of set()
//   CARS.kind(name) / CARS.len(name)          the shape a name maps to, and its length
//
// Shapes: sedan, compact, suv, minivan, mini (the tall cab), van, pickup, truck, flatbed, semi, ambulance, fire, bus,
// armored, old (a 1941 saloon). Names on top of them (taxi, police, ...) only switch parts on. No maker's design,
// grille or badge is copied. Each shape has three levels of detail, picked per vehicle from its size on screen each time the
// camera moves, and vehicles out of view are not drawn; one cheap mesh per fleet casts the shadows. All of it is one
// material: a vertex says which surface it is (SURF), an instance carries its colour and condition.
window.CARS = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, SIDES = [-1, 1];
  const lerp = (a, b, u) => a + (b - a) * u, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const curve = (pts, z) => {   // a smooth line through [z, y] points (monotone in z)
    if (z <= pts[0][0]) return pts[0][1]; const n = pts.length; if (z >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 1; while (pts[i][0] < z) i++;
    const [z0, y0] = pts[i - 1], [z1, y1] = pts[i], h = z1 - z0, u = (z - z0) / h, sl = k => k <= 0 || k >= n - 1 ? (pts[clamp(k + 1, 0, n - 1)][1] - pts[clamp(k - 1, 0, n - 1)][1]) / ((pts[clamp(k + 1, 0, n - 1)][0] - pts[clamp(k - 1, 0, n - 1)][0]) || 1) : (pts[k + 1][1] - pts[k - 1][1]) / (pts[k + 1][0] - pts[k - 1][0]);
    const m0 = sl(i - 1) * h, m1 = sl(i) * h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * y1 + (u3 - u2) * m1;
  };

  // ---------------------------------------------------------------- surfaces: colour, roughness, metalness, clear coat
  const SURF = [
    ['paint', '#ffffff', .42, .28, 1], ['paint2', '#ffffff', .42, .12, .7], ['glass', '#0b0f12', .045, 0, 1], ['rubber', '#17181a', .88, 0, 0], ['trim', '#191a1c', .66, 0, 0],
    ['gloss', '#08090a', .16, .1, 1], ['chrome', '#c9cdd0', .1, 1, 0], ['alloy', '#a6abb0', .28, .85, 0], ['void', '#050506', .95, 0, 0], ['head', '#3c4247', .1, .5, 1],
    ['core', '#dfe5ea', .12, .3, 1], ['tail', '#5c0508', .12, .1, 1], ['amber', '#c4640c', .15, .1, 1], ['print', '#ffffff', .45, .05, .5], ['steel', '#a9aeb2', .36, .5, 0],
    ['white', '#e9ebea', .4, .05, 1], ['blue', '#1b3f8c', .4, .1, 1], ['orange', '#d4541a', .45, .05, .8], ['sign', '#e9e2c8', .4, 0, .5], ['beaconR', '#8a0f12', .15, 0, 1],
    ['beaconB', '#12308f', .15, 0, 1], ['floor', '#0b0b0c', .95, 0, 0], ['led', '#120b04', .4, 0, .4], ['hose', '#a08a4a', .9, 0, 0], ['whitewall', '#d8d5ca', .8, 0, 0],
    ['reflect', '#b3141a', .3, 0, .6], ['back', '#c9ced2', .12, .2, 1], ['decal', '#ffffff', .42, .28, 1], ['yellow', '#e2ab1f', .4, .05, .7],
  ];
  const ID = Object.fromEntries(SURF.map((s, i) => [s[0], i]));
  // Parts an instance switches on (bits of its mask).
  const PART = { taxi: 1, police: 2, rails: 4, FL: 8, FR: 16, RL: 32, ad: 64, mast: 128, alt: 256, check: 512, wheel: 1024 };

  // ---------------------------------------------------------------- lettering: one small atlas
  const ATLAS = {};
  const SHEETS = {};   // the sheet of each place whose plates it carries: '' New York, 'dc' Washington
  function atlas(place = '') {
    if (SHEETS[place]) return SHEETS[place];
    const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.clearRect(0, 0, W, H); g.textBaseline = 'middle'; g.textAlign = 'center';
    const put = (n, x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); ATLAS[n] = [x + 1, y + 1, x + w - 1, y + h - 1].map((v, i) => i % 2 ? 1 - v / H : v / W); };
    const text = (s, font, col, bg, sx = 1) => (w, h) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = col; g.font = font; const m = g.measureText(s).width; g.translate(w / 2, h / 2 + 2); g.scale(Math.min(1, w * .94 / m) * sx, 1); g.fillText(s, 0, 0); };
    put('plate', 0, 0, 256, 128, (w, h) => { g.fillStyle = '#e9e7dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d3266'; g.fillRect(0, 0, w, 22); g.fillStyle = '#d9a21c'; g.fillRect(0, h - 16, w, 16); g.fillStyle = '#e9e7dc'; g.font = '700 17px Arial'; g.fillText('NEW YORK', w / 2, 13); });
    // Washington's plate of the 2010s: white, the city's name above, the words it has carried since 2000 below (the number keeps New York's pattern)
    if (place === 'dc') put('plate', 0, 0, 256, 128, (w, h) => { g.fillStyle = '#f1f1ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b3a73'; g.font = '700 17px Arial'; g.fillText('WASHINGTON, DC', w / 2, 13); g.fillStyle = '#b3202c'; g.font = '700 11px Arial'; g.fillText('TAXATION WITHOUT REPRESENTATION', w / 2, h - 9, w - 12); });
    put('plateT', 256, 0, 256, 128, (w, h) => { g.fillStyle = '#e4b51e'; g.fillRect(0, 0, w, h); g.fillStyle = '#16213d'; g.font = '700 17px Arial'; g.fillText('NEW YORK', w / 2, 13); });
    put('plate43', 512, 0, 256, 128, (w, h) => { g.fillStyle = '#2b2a27'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6a93a'; g.font = '700 18px Arial'; g.fillText('NY 43', w / 2, h - 18); });
    put('nypd', 0, 128, 256, 96, text('NYPD', '900 86px Arial', '#1b3f8c'));
    put('police', 256, 128, 256, 64, text('POLICE', '900 58px Arial', '#e9ebea'));
    put('ambulance', 0, 224, 512, 72, text('AMBULANCE', '900 66px Arial', '#b3161c'));
    put('fdny', 512, 128, 256, 96, text('FDNY', '900 84px Arial', '#e3b64a'));
    put('taxi', 768, 0, 256, 96, text('TAXI', '900 82px Arial', '#17130a', '#fff3cd'));
    put('nyctaxi', 768, 96, 256, 96, text('NYC TAXI', '900 62px Arial', '#121212'));
    put('dest', 512, 224, 512, 72, text('M42  CROSSTOWN', '700 58px "Courier New", monospace', '#ffffff', '#000000'));
    put('busno', 768, 192, 128, 32, text('6160', '700 28px Arial', '#1b3f8c'));
    put('star', 896, 192, 32, 32, (w, h) => { g.fillStyle = '#2a63b8'; g.translate(w / 2, h / 2); for (let i = 0; i < 3; i++) { g.rotate(PI / 3); g.fillRect(-4, -15, 8, 30); } });
    put('check', 0, 296, 512, 64, (w, h) => { g.fillStyle = '#e6e0cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#141414'; for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); });
    put('chevron', 512, 296, 256, 128, (w, h) => { g.fillStyle = '#b3141a'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6c22a'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(w / 2, h - i * 48); g.lineTo(0, h - i * 48 + 80); g.lineTo(0, h - i * 48 + 56); g.lineTo(w / 2, h - i * 48 - 24); g.lineTo(w, h - i * 48 + 56); g.lineTo(w, h - i * 48 + 80); g.fill(); } });
    put('ad', 0, 360, 256, 64, (w, h) => { g.fillStyle = '#c3242b'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6e0'; g.font = '900 38px Arial'; g.fillText('SEE THE CITY', w / 2, h / 2, w - 20); });
    // what the plates' numbers are set in: 0-9, A-Z, 28 pixels each (material() below picks each vehicle's own)
    put('glyphs', 0, 432, 1024, 56, (w, h) => { g.fillStyle = '#ffffff'; g.font = '700 52px "Arial Narrow", Arial'; [...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'].forEach((ch, i) => { g.save(); g.translate(i * 28 + 14, h / 2 + 2); g.scale(Math.min(1, 23 / g.measureText(ch).width), 1); g.fillText(ch, 0, 0); g.restore(); }); });
    const t = SHEETS[place] = new T.CanvasTexture(c); t.anisotropy = 4; t.encoding = T.sRGBEncoding; t.generateMipmaps = true; return K.shared ? K.shared(t) : t;
  }
  const uvOf = n => { atlas(); return ATLAS[n]; };

  // ---------------------------------------------------------------- mesh builder: loose triangles, then normals by crease angle
  function mesh() {
    const P = [], S = [], V = [], U = []; let xf = null, part = 0, off = 0;
    const tri = (a, b, c, s, ua, ub, uc) => {
      if (xf) { a = xf(a); b = xf(b); c = xf(c); }
      const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
      if (Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) < 1e-7) return;
      P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); const id = ID[s]; S.push(id, id, id); const v = part + off * 2048; V.push(v, v, v);
      ua ? U.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]) : U.push(0, 0, 0, 0, 0, 0);
    };
    const mx = p => [-p[0], p[1], p[2]];
    const b = {
      tri,
      // a, b, c, d counter-clockwise seen from outside
      quad(a, c, d, e, s, uv) { if (uv) { const [u0, v1, u1, v0] = uv; tri(a, c, d, s, [u0, v0], [u1, v0], [u1, v1]); tri(a, d, e, s, [u0, v0], [u1, v1], [u0, v1]); } else { tri(a, c, d, s); tri(a, d, e, s); } },
      // rows of points; surf(i, j) names the cell between rows i, i+1 and columns j, j+1 (null: a hole). both: its mirror image too.
      grid(R, surf, flip = false, both = true, tag = null) {
        if (flip === 'out') {   // an outer panel: whichever way faces away from the middle of the vehicle
          let f = 0; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < R[i].length - 1; j++) { const a = R[i][j], c = R[i + 1][j + 1], d = R[i][j + 1], e = R[i + 1][j], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]]; f += (u[1] * v[2] - u[2] * v[1]) * (a[0] + c[0]) / 2 + (u[2] * v[0] - u[0] * v[2]) * ((a[1] + c[1]) / 2 - .5) + (u[0] * v[1] - u[1] * v[0]) * (a[2] + c[2]) / 2; }
          flip = f < 0;
        }
        for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < R[i].length - 1; j++) {
          const s = typeof surf === 'function' ? surf(i, j) : surf; if (!s) continue;
          const a = R[i][j], c = R[i][j + 1], d = R[i + 1][j + 1], e = R[i + 1][j];
          const was = off; if (tag) off = was | tag(i, j, 1);
          flip ? b.quad(a, e, d, c, s) : b.quad(a, c, d, e, s);
          if (tag) off = was | tag(i, j, -1);
          if (both) flip ? b.quad(mx(a), mx(c), mx(d), mx(e), s) : b.quad(mx(a), mx(e), mx(d), mx(c), s);
          off = was;
        }
      },
      // a box with rounded (n > 0) edges; surf may be a function of the face: 0 -x 1 +x 2 -y 3 +y 4 -z 5 +z
      box(x, y, z, w, h, d, s, r = 0, n = 1, skip = '') {
        const hw = w / 2, hh = h / 2, hd = d / 2, sf = k => typeof s === 'function' ? s(k) : s;
        if (!r || !n) {
          const p = (a, c, e) => [x + a * hw, y + c * hh, z + e * hd];
          const F = [[p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)], [p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)], [p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)], [p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)], [p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)], [p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)]];
          F.forEach((f, k) => { if (!skip.includes(k)) b.quad(...f, sf(k)); }); return b;
        }
        r = Math.min(r, hw, hh, hd);
        const ring = (zz, k) => { const o = [], q = r * k; for (const [cx, cy, a0] of [[1, -1, -PI / 2], [1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI]]) for (let i = 0; i <= n; i++) { const a = a0 + PI / 2 * i / n; o.push([x + cx * (hw - r) + Math.cos(a) * q, y + cy * (hh - r) + Math.sin(a) * q, zz]); } o.push(o[0]); return o; };
        const R = []; for (let i = 0; i <= n; i++) { const a = PI / 2 * i / n; R.push(ring(z - hd + r - Math.cos(a) * r, Math.sin(a) || .001)); } for (let i = n; i >= 0; i--) { const a = PI / 2 * i / n; R.push(ring(z + hd - r + Math.cos(a) * r, Math.sin(a) || .001)); }
        const m = n + 1, face = j => { const q = Math.floor(j / m), e = j % m === n; return e ? [1, 3, 0, 2][q] : j % m < n / 2 ? [2, 1, 3, 0][q] : [1, 3, 0, 2][q]; };
        b.grid(R, (i, j) => { const f = i < n ? 4 : i > n ? 5 : face(j); return skip.includes(f) ? null : sf(f); }, false, false);
        for (const [q, k] of [[0, 4], [R.length - 1, 5]]) if (!skip.includes(k)) for (let i = 1; i < R[q].length - 2; i++) k === 5 ? tri(R[q][0], R[q][i], R[q][i + 1], sf(5)) : tri(R[q][0], R[q][i + 1], R[q][i], sf(4));
        return b;
      },
      // a solid of revolution about an axis through c ('x', 'y' or 'z'); prof: [along the axis, radius]
      lathe(c, ax, prof, n, surf, a0 = 0, a1 = PI * 2) {
        const at = (h, r, a) => { const p = Math.cos(a) * r, q = Math.sin(a) * r; return ax === 'x' ? [c[0] + h, c[1] + p, c[2] + q] : ax === 'y' ? [c[0] + q, c[1] + h, c[2] + p] : [c[0] + p, c[1] + q, c[2] + h]; };
        b.grid(prof.map(([h, r]) => { const o = []; for (let i = 0; i <= n; i++) o.push(at(h, r, a0 + (a1 - a0) * i / n)); return o; }), surf, false, false); return b;
      },
      cyl(c, ax, r, h, n, s, s2 = s) { return b.lathe(c, ax, [[0, 0], [0, r], [h, r], [h, 0]], n, i => i === 1 ? s : s2); },
      rod(p, q, r, n, s) { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d) || 1, w = d.map(v => v / L), u = Math.abs(w[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; let a = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]]; const l = Math.hypot(...a); a = a.map(v => v / l); const e = [w[1] * a[2] - w[2] * a[1], w[2] * a[0] - w[0] * a[2], w[0] * a[1] - w[1] * a[0]];
        const ring = o => { const R = []; for (let i = 0; i <= n; i++) { const t = -i / n * PI * 2, c = Math.cos(t) * r, s2 = Math.sin(t) * r; R.push([o[0] + a[0] * c + e[0] * s2, o[1] + a[1] * c + e[1] * s2, o[2] + a[2] * c + e[2] * s2]); } return R; }; b.grid([ring(p), ring(q)], s, true, false); return b; },
      part(name, fn) { const was = part; part |= PART[name] || 0; fn(); part = was; return b; },
      less(name, fn) { const was = off; off |= PART[name]; fn(); off = was; return b; },   // (what is there until that part is switched on)
      // a strip of points turned to face `to`: a direction, or a point to look at
      face(R, surf, to, at = false) {
        let f = 0; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < R[i].length - 1; j++) { const a = R[i][j], c = R[i + 1][j + 1], d = R[i][j + 1], e = R[i + 1][j], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]], n = at ? to.map((q, k) => q - (a[k] + c[k]) / 2) : to; f += (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; }
        b.grid(R, surf, f < 0, false); return b;
      },
      at(f, fn) { const was = xf; xf = was ? p => was(f(p)) : f; fn(); xf = was; return b; },
      both(fn) { fn(1); return b; },
      get tris() { return S.length / 3; },
      done(crease = 42) {
        const n = P.length / 3, F = new Float32Array(n), cos = Math.cos(crease * PI / 180), at = new Map(), key = new Array(n);
        for (let i = 0; i < n; i++) { const k = ((Math.round(P[i * 3] * 2000) + 25000) * 50000 + Math.round(P[i * 3 + 1] * 2000) + 25000) * 50000 + Math.round(P[i * 3 + 2] * 2000) + 25000; key[i] = k; const l = at.get(k); l ? l.push(i) : at.set(k, [i]); }
        const fn = new Float32Array(n), ar = new Float32Array(n / 3);
        for (let t = 0; t < n; t += 3) { const i = t * 3, x1 = P[i + 3] - P[i], y1 = P[i + 4] - P[i + 1], z1 = P[i + 5] - P[i + 2], x2 = P[i + 6] - P[i], y2 = P[i + 7] - P[i + 1], z2 = P[i + 8] - P[i + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, l = Math.hypot(x, y, z) || 1; fn[t] = x / l; fn[t + 1] = y / l; fn[t + 2] = z / l; ar[t / 3] = l; }
        // Corners that share a place, a normal (to a sixtieth), a surface, a part and a spot on the atlas (to four decimals)
        // become one point. Compared as numbers among the few at each place (kept[k]: seven numbers a point); it was one long
        // string a corner, a tenth of a second and more for the first scene with traffic.
        const op = [], on = [], os = [], ou = [], ix = [], kept = new Map(), fix = (a, b) => a === b || a.toFixed(4) === b.toFixed(4);
        for (let i = 0; i < n; i++) {
          const t = i - i % 3; let x = 0, y = 0, z = 0;
          for (const j of at.get(key[i])) { const u = j - j % 3; if (fn[u] * fn[t] + fn[u + 1] * fn[t + 1] + fn[u + 2] * fn[t + 2] >= cos) { const w = ar[u / 3]; x += fn[u] * w; y += fn[u + 1] * w; z += fn[u + 2] * w; } }
          const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
          const rx = Math.round(x * 60), ry = Math.round(y * 60), rz = Math.round(z * 60), s = S[i], v = V[i], u0 = U[i * 2], u1 = U[i * 2 + 1];
          let L = kept.get(key[i]), id; if (!L) kept.set(key[i], L = []);
          for (let q = 0; q < L.length; q += 8) if (L[q] === rx && L[q + 1] === ry && L[q + 2] === rz && L[q + 3] === s && L[q + 4] === v && fix(L[q + 5], u0) && fix(L[q + 6], u1)) { id = L[q + 7]; break; }
          if (id === undefined) { id = op.length / 3; L.push(rx, ry, rz, s, v, u0, u1, id); op.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); on.push(x, y, z); os.push(S[i], V[i]); ou.push(U[i * 2], U[i * 2 + 1]); }
          ix.push(id);
        }
        void F; const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(op, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(on, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(ou, 2)); g.setAttribute('aSurf', new T.Float32BufferAttribute(os, 2));
        g.setIndex(op.length / 3 > 65535 ? new T.Uint32BufferAttribute(ix, 1) : new T.Uint16BufferAttribute(ix, 1)); return g;
      },
    };
    return b;
  }

  // ---------------------------------------------------------------- wheels: at (x, r, z), facing out to the side of x
  // q: 3 close, 2 street, 1 far. style: alloy | steel | truck | old
  const wheel = (b, ...a) => b.part('wheel', () => tyre(b, ...a));   // (wheels keep their shape in a crash)
  function tyre(b, x, z, r, w, q, style = 'alloy', y = r) {
    const s = Math.sign(x), X = u => x + s * u * w, seg = q > 2 ? 28 : q > 1 ? 14 : 8, L = (prof, n, sf) => { const p = prof.map(([u, k]) => [X(u) - x, k * r]); s > 0 ? b.lathe([x, y, z], 'x', p, n, sf) : b.lathe([x, y, z], 'x', p.slice().reverse(), n, typeof sf === 'function' ? i => sf(p.length - 2 - i) : sf); };
    if (q < 2) { L([[-.5, 1], [.5, 1], [.5, .62], [.5, 0]], seg, i => i < 2 ? 'rubber' : style === 'old' ? 'chrome' : 'alloy'); return; }
    const old = style === 'old', rim = old ? .6 : style === 'truck' ? .6 : .7;
    if (style === 'truck') L([[-.44, 0], [-.44, .8]], 10, 'floor');
    if (q === 2) {
      L([[-.5, .9], [-.42, 1], [.42, 1], [.5, .9], [.5, rim]], seg, 'rubber');
      if (style === 'alloy') { const p = i => { const a = i / 20 * PI * 2; return k => [X(.42), y + Math.cos(a) * r * k, z + Math.sin(a) * r * k]; }; for (let i = 0; i < 20; i++) { const a = p(i), c = p(i + 1), sf = i % 4 < 2 ? 'alloy' : 'void'; s > 0 ? b.quad(a(.16), a(.66), c(.66), c(.16), sf) : b.quad(a(.16), c(.16), c(.66), a(.66), sf); } L([[.5, rim], [.44, .64]], seg, 'alloy'); L([[.44, .17], [.46, 0]], 7, 'alloy'); }
      else L(style === 'truck' ? [[.5, rim], [.2, .5], [.24, .3], [.5, .24], [.5, 0]] : old ? [[.5, .86], [.52, rim], [.4, .52], [.56, .3], [.6, 0]] : [[.5, rim], [.3, .55], [.38, .3], [.44, 0]], 12, i => old ? i === 0 ? 'whitewall' : i === 1 ? 'paint' : 'chrome' : style === 'steel' ? 'trim' : 'alloy');
      return;
    }
    L([[-.46, .7], [-.5, .86], [-.42, .97], [-.3, 1], [.3, 1], [.42, .97], [.49, .87], [.47, .75], [.45, rim]], seg, i => old && i >= 6 ? 'whitewall' : 'rubber');
    for (let k = -1; k <= 1; k += 2) L([[k * .12 - .012, 1.003], [k * .12 + .012, 1.003]], seg, 'void');   // tread grooves
    if (style === 'alloy') {
      L([[.45, rim], [.47, rim - .015], [.4, rim - .05], [-.1, rim - .07]], seg, i => i < 2 ? 'alloy' : 'steel');
      L([[-.02, rim], [-.02, 0]], 16, 'void'); L([[.1, .46], [.1, .16]], 20, 'steel');
      const n = 5; for (let i = 0; i < n; i++) for (const o of [-.17, .17]) {
        const a = i / n * PI * 2, pt = (k, da, u) => [X(u), y + Math.cos(a + da) * r * k, z + Math.sin(a + da) * r * k], A = [pt(.12, o * 1.4 - .3, .37), pt(.12, o * 1.4 + .3, .37), pt(rim - .005, o + .085, .44), pt(rim - .005, o - .085, .44)], B = [pt(.12, o * 1.4 - .34, .2), pt(.12, o * 1.4 + .34, .2), pt(rim - .02, o + .11, .24), pt(rim - .02, o - .11, .24)];
        const f = (...v) => s > 0 ? b.quad(v[0], v[3], v[2], v[1], 'alloy') : b.quad(v[0], v[1], v[2], v[3], 'alloy');
        f(A[0], A[1], A[2], A[3]); f(A[1], B[1], B[2], A[2]); f(B[0], A[0], A[3], B[3]);
      }
      L([[.3, .2], [.4, .17], [.42, .09], [.42, 0]], 14, i => i < 1 ? 'alloy' : 'trim');
    } else if (old) { L([[.45, rim], [.5, rim - .03], [.36, .5]], seg, 'paint'); L([[.36, .5], [.48, .46], [.58, .3], [.64, .12], [.65, 0]], 20, 'chrome'); }
    else if (style === 'steel') { L([[.45, rim], [.47, rim - .02], [.3, .56], [.34, .44], [.26, .24]], seg, 'trim'); L([[.26, .24], [.44, .22], [.47, .1], [.47, 0]], 16, 'chrome'); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; b.box(X(.335), y + Math.cos(a) * r * .47, z + Math.sin(a) * r * .47, .012, .035, .035, 'void'); } }
    else { L([[.45, rim], [.5, rim - .02], [.42, .55], [.12, .5], [.1, .36], [.2, .32]], seg, 'alloy'); L([[.2, .32], [.42, .27], [.46, .16], [.46, 0]], 16, 'steel'); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; b.box(X(.16), y + Math.cos(a) * r * .4, z + Math.sin(a) * r * .4, .05, .03, .03, 'steel'); } }
  }

  // ---------------------------------------------------------------- shapes of the car family
  // Plan and heights in metres. top: the line where the sides end, rear to front [z, y] (hood edge, belt, boot edge).
  // gh: the pillars rear of the windscreen, [z at the belt, z at the roof rail, what is behind it: g glass, p paint, b black].
  const CAR = {
    sedan: { L: 4.85, W: 1.86, H: 1.45, wb: 2.82, ax: .04, r: .335, yb: .2, front: .74, rear: 1.0, lean: .37, crown: .035,
      top: [[-2.43, .98], [-2.2, 1.0], [-1.55, .985], [-.3, .95], [.95, .915], [1.5, .885], [2.05, .8], [2.43, .7]],
      gh: [[.95, .2, 'b'], [.86, .13, 'g'], [-.14, -.18, 'b'], [-.27, -.29, 'g'], [-1.16, -.96, 'p'], [-1.52, -1.12, '']], cowl: .13, back: .13, seams: [.78, -.2, -1.1], roof: 1.385, tail: [.44, .3], head: .5 },
    compact: { L: 4.35, W: 1.8, H: 1.49, wb: 2.62, ax: .02, r: .32, yb: .2, front: .76, rear: 1.02, lean: .34, crown: .035,
      top: [[-2.17, 1.0], [-1.9, 1.02], [-1.2, .99], [0, .955], [1.0, .93], [1.45, .88], [1.85, .8], [2.17, .7]],
      gh: [[1.0, .3, 'b'], [.9, .23, 'g'], [-.1, -.12, 'b'], [-.23, -.24, 'g'], [-1.05, -1.0, 'p'], [-1.92, -1.6, '']], cowl: .13, back: .12, seams: [.82, -.16, -1.0], roof: 1.425, tail: [.5, .25], head: .5 },
    suv: { L: 4.75, W: 1.92, H: 1.72, wb: 2.76, ax: .03, r: .372, yb: .27, front: .93, rear: 1.1, lean: .27, crown: .035, clad: 1,
      top: [[-2.37, 1.08], [-2.15, 1.115], [-1.2, 1.09], [0, 1.065], [1.1, 1.05], [1.65, 1.015], [2.05, .95], [2.37, .85]],
      gh: [[1.1, .42, 'b'], [.99, .34, 'g'], [0, -.04, 'b'], [-.13, -.16, 'g'], [-1.0, -.98, 'b'], [-1.1, -1.08, 'g'], [-1.78, -1.66, 'p'], [-2.16, -1.9, '']], cowl: .13, back: .1, seams: [.92, -.07, -1.02], roof: 1.655, tail: [.6, .22], head: .52, rails: 1 },
    minivan: { L: 5.12, W: 1.97, H: 1.75, wb: 3.05, ax: .06, r: .35, yb: .22, front: .82, rear: 1.05, lean: .23, crown: .035,
      top: [[-2.56, 1.03], [-2.3, 1.06], [-1, 1.03], [.6, 1.0], [1.42, .985], [1.85, .93], [2.25, .84], [2.56, .72]],
      gh: [[1.42, .58, 'b'], [1.28, .48, 'g'], [.2, .12, 'b'], [.06, 0, 'g'], [-1.05, -1.05, 'b'], [-1.15, -1.15, 'g'], [-2.15, -2.05, 'p'], [-2.34, -2.16, '']], cowl: .15, back: .1, seams: [1.2, .12, -1.08], roof: 1.685, tail: [.66, .2], head: .52 },
    mini: { L: 4.4, W: 1.74, H: 1.87, wb: 2.72, ax: .02, r: .325, yb: .22, front: .84, rear: 1.05, lean: .15, crown: .03,
      top: [[-2.2, 1.04], [-1.9, 1.06], [-.6, 1.05], [.5, 1.04], [1.3, 1.02], [1.65, .97], [1.95, .87], [2.2, .74]],
      gh: [[1.3, .62, 'b'], [1.18, .53, 'g'], [.14, .1, 'b'], [0, -.02, 'g'], [-.98, -.98, 'b'], [-1.08, -1.08, 'g'], [-1.8, -1.76, 'p'], [-1.97, -1.93, '']], cowl: .13, back: .06, seams: [1.1, .06, -1.02], roof: 1.81, tail: [.62, .16], head: .47 },
    van: { L: 5.65, W: 2.02, H: 2.46, wb: 3.45, ax: .1, r: .35, yb: .26, front: .98, rear: 1.2, lean: .09, crown: .03,
      top: [[-2.82, 1.2], [-2, 1.2], [.4, 1.2], [1.7, 1.19], [2.15, 1.12], [2.5, 1.0], [2.82, .84]],
      gh: [[1.8, 1.02, 'b'], [1.68, .9, 'g'], [.72, .72, 'p'], [-2.68, -2.65, '']], cowl: .13, back: .03, seams: [1.62, .66, -.55], roof: 2.4, tail: [.82, .12], head: .56, cargo: 1, sill: 1 },
    pickup: { L: 5.75, W: 2.0, H: 1.9, wb: 3.68, ax: .08, r: .4, yb: .38, front: 1.05, rear: 1.18, lean: .22, crown: .03,
      top: [[-2.87, 1.2], [-2, 1.2], [-.6, 1.2], [1.35, 1.17], [1.9, 1.14], [2.5, 1.08], [2.87, .96]],
      gh: [[1.35, .72, 'b'], [1.22, .62, 'g'], [.33, .28, 'b'], [.21, .17, 'g'], [-.5, -.47, 'p'], [-.72, -.62, '']], cowl: .12, back: .02, seams: [1.15, .27, -.52], roof: 1.83, tail: [.82, .12], head: .56, bed: [-2.76, -.78] },
  };

  // Front ends, two to a body; each vehicle wears one of them (part 'alt' is the second). Rows count down the nose from
  // the hood's edge, as in carBody. lamp: its rows; grille: [first row, last row, half width]; low: the opening under it.
  const FACE = {
    classic: { lamp: [3, 5], light: 'twin', grille: [4, 6, .46], fill: 'bars', low: 'slot' },
    swept: { lamp: [3, 5], light: 'swept', grille: [5, 9, .4], fill: 'mesh', low: 'pods' },
    slim: { lamp: [3, 4], light: 'led', grille: [3, 4, 1], fill: 'strip', low: 'wide' },
    tall: { lamp: [3, 6], light: 'block', grille: [2, 8, .4], fill: 'frame', low: 'pods' },
    slab: { lamp: [3, 6], light: 'stack', grille: [3, 7, .6], fill: 'slab', low: 'slot' },
    round: { lamp: [0, 0], light: 'round', grille: [5, 6, .4], fill: 'plain', low: 'wide' },
  };
  const WEARS = { sedan: ['classic', 'swept'], compact: ['round', 'slim'], suv: ['tall', 'slim'], minivan: ['swept', 'classic'], mini: ['slim', 'classic'], van: ['tall', 'slab'], pickup: ['slab', 'tall'] };
  for (const n in WEARS) CAR[n].faces = WEARS[n].map(k => FACE[k]);

  const pick = (rows, keep) => keep.map(i => rows[i]);
  // What sits on the nose of a car: lamps, grille, the openings under it.
  function faceOf(b, F, { c, hi, hl, lo, fy, xf0, bow, skin, nose, keep, xs }) {
    const L = c.head + .13, bend = fn => b.at(p => [p[0], p[1], p[2] - bow * (p[0] / xf0) ** 2], fn);
    const rowY = r => { let i = keep.indexOf(r); if (i < 0) i = keep.findIndex(k => k > r); return nose[i][1]; };
    const zAt = y => { for (let i = 1; i < nose.length; i++) if (nose[i][1] <= y) { const p = nose[i - 1], n = nose[i]; return lerp(p[2], n[2], clamp((p[1] - y) / ((p[1] - n[1]) || 1), 0, 1)); } return hl; };
    const long = (y, w, h, d, sf, z = zAt(y), n = 4) => bend(() => { for (let k = -n; k < n; k++) b.box((k + .5) * w / n / 2, y, z, w / n / 2 + .001, h, d, sf, 0, 1, '01'); });   // a bar that follows the bow of the nose
    const [r0, r1, reach] = F.grille, gw = .985 * xs.reduce((m, x, i) => i && (x + xs[i - 1]) / 2 < reach ? x : m, 0), y0 = rowY(r0), y1 = rowY(r1), ly = fy - .115;
    if (!hi) {   // from across the street: the lamps' shape and a hint of the grille
      const h = { twin: .07, swept: .05, led: .035, block: .16, stack: .19, round: .12 }[F.light], w = F.light === 'round' ? .13 : .24, y = F.light === 'block' || F.light === 'stack' ? fy - .15 : F.light === 'led' ? fy - .085 : ly, x = Math.min(c.head + .16, xf0);
      for (const s of SIDES) b.box(s * (c.head + .16), y, hl - bow * (x / xf0) ** 2 - .06, w, h, .03, 'core', 0, 1, '01234'.replace(/[23]/g, ''));
      if (F.fill === 'bars' || F.fill === 'slab') b.box(0, (y0 + y1) / 2, zAt((y0 + y1) / 2) - .005, gw * 1.6, F.fill === 'slab' ? .06 : .02, .03, 'chrome', 0, 1, '014'); return;
    }
    // ---- lamps
    const lens = (x, y, k, r, ring = 'chrome', n = 14) => { const z = skin(x + k * .8, r) - .004; for (const s of SIDES) b.lathe([s * x, y, z], 'z', [[-.05, k + .008], [.016, k + .008], [.02, k], [-.01, k * .72], [.004, k * .62], [.02, k * .3], [.022, 0]], n, i => i < 2 ? ring : i < 4 ? 'alloy' : 'core'); };
    const line = (y, w, h, x = L, dz = .012) => { const z = skin(Math.min(x + w * .3, xf0), 4) + dz; for (const s of SIDES) b.at(p => [p[0], p[1], p[2] - (Math.abs(p[0]) - x) * .35], () => b.box(s * x, y, z, w, h, .03, 'core')); };
    if (F.light === 'twin') { lens(c.head + .09, ly, .052, 4); lens(c.head + .22, ly, .046, 4); line(fy - .155, .26, .014); }
    if (F.light === 'swept') {   // one projector inboard, a light line running under it and up at the outer end
      lens(c.head + .07, ly + .008, .048, 4, 'gloss'); line(fy - .166, .3, .02, L + .01, .02); for (const s of SIDES) b.at(p => [p[0] + s * (p[1] - fy + .12) * .5, p[1], p[2]], () => b.box(s * (L + .15), fy - .125, skin(L + .15, 4) + .005, .02, .085, .03, 'core')); line(ly + .012, .1, .035, L + .06, .008);
    }
    if (F.light === 'led') { line(fy - .068, .3, .013, L, .012); for (let i = 0; i < 3; i++) line(fy - .094, .062, .026, c.head + .045 + i * .085, .006); }
    if (F.light === 'block') {   // two square lenses side by side over an amber strip
      for (const i of [0, 1]) for (const s of SIDES) { const x = c.head + .065 + i * .15, z = skin(x + .05, 4); b.box(s * x, fy - .12, z, .125, .1, .05, 'chrome', .012, 1); b.box(s * x, fy - .12, z + .02, .1, .075, .02, 'core', .012, 1); }
      line(fy - .2, .29, .022, L, .01); for (const s of SIDES) b.box(s * (L + .02), fy - .232, skin(L, 5) + .004, .25, .02, .02, 'amber');
    }
    if (F.light === 'stack') {   // a C of light round two stacked lenses
      for (const y of [fy - .095, fy - .19]) for (const s of SIDES) { b.box(s * (L + .02), y, skin(L + .02, 4) + .002, .2, .07, .05, 'chrome', .012, 1); b.box(s * (L + .02), y, skin(L + .02, 4) + .022, .17, .048, .02, 'core', .01, 1); }
      for (const s of SIDES) b.box(s * (c.head + .025), fy - .143, skin(c.head + .03, 4) + .012, .022, .17, .03, 'core'); line(fy - .243, .24, .016, L, .01);
    }
    if (F.light === 'round') { const k = .088, x = L + .01, z = skin(x + .03, 4); for (const s of SIDES) { b.lathe([s * x, ly - .012, z], 'z', [[-.09, k + .03], [-.015, k + .03], [.018, k + .016], [.022, k]], 22, 'gloss'); b.lathe([s * x, ly - .012, z], 'z', [[.022, k], [.026, k - .016]], 22, 'core'); b.lathe([s * x, ly - .012, z], 'z', [[.026, k - .016], [-.012, k * .6], [.012, k * .48], [.022, k * .2], [.023, 0]], 18, i => i < 1 ? 'alloy' : 'core'); } }
    // ---- grille
    const emblem = (y, w = .1, h = .06, z = zAt(y) + .012) => b.box(0, y, z, w, h, .02, 'chrome', .008, 1), mid = (y0 + y1) / 2;
    const rim = (w, t, sf) => { long(y0, w * 2, t, .05, sf, zAt(y0) - .01); long(y1, w * 2, t, .05, sf, zAt(y1) - .006); bend(() => { for (const s of SIDES) for (let i = 0; i < 5; i++) { const y = lerp(y0, y1, i / 5), v = lerp(y0, y1, (i + 1) / 5), P = (x, k) => [s * x, k, zAt(k) + .02]; b.face([[P(w - t, y), P(w + t * .3, y)], [P(w - t, v), P(w + t * .3, v)]], sf, [0, 0, 1]); } }); };
    if (F.fill === 'bars') { for (let i = 0; i < 5; i++) { const y = lerp(y0 - .015, y1 + .005, (i + .5) / 5); long(y, gw * 2, .016, .03, 'chrome', zAt(y) - .002); } emblem(mid); }
    if (F.fill === 'mesh') { for (let i = 0; i < 5; i++) { const y = lerp(y0, y1, (i + .5) / 5); long(y, gw * 2, .01, .02, 'gloss', zAt(y) - .004, 3); } bend(() => { for (let i = -5; i <= 5; i++) { const x = i * gw / 5.5; b.quad([x - .006, y1, zAt(y1) + .004], [x + .006, y1, zAt(y1) + .004], [x + .006, y0, zAt(y0) + .004], [x - .006, y0, zAt(y0) + .004], 'gloss'); } }); long(y0, gw * 2, .018, .04, 'chrome', zAt(y0) - .004); emblem(y0 + .055, .09, .05); }
    if (F.fill === 'strip') { long(y0 - .01, c.head * 2, .012, .02, 'core', zAt(y0 - .01) + .002); emblem(y1 - .05, .085, .05); }
    if (F.fill === 'frame') { rim(gw, .028, 'chrome'); for (let i = 1; i < 7; i++) { const y = lerp(y0, y1, i / 7); long(y, gw * 2 - .04, .02, .02, 'gloss', zAt(y) - .002, 3); } emblem(lerp(y0, y1, .32), .15, .07); }
    if (F.fill === 'slab') { rim(gw - .03, .03, 'chrome'); for (const u of [.36, .66]) { const y = lerp(y0, y1, u); long(y, gw * 2 - .08, .05, .05, 'chrome', zAt(y) + .002); } emblem(lerp(y0, y1, .5), .2, .1, zAt(mid) + .035); }
    if (F.fill === 'plain') { long(mid, gw * 2, .014, .02, 'chrome', zAt(mid) + .001, 3); emblem(y0 + .05, .08, .05); }
    // ---- below
    if (F.low === 'slot') for (let i = 0; i < 3; i++) long(lo + .13 + i * .055, 1.1, .012, .03, 'trim', hl - .03, 2);
    if (F.low === 'wide') { for (let i = 0; i < 4; i++) long(lo + .11 + i * .045, 1.12, .01, .02, 'trim', hl - .02, 2); long(rowY(9) + .004, 1.15, .02, .05, 'alloy', zAt(rowY(9)) - .008, 2); }
    if (F.low === 'pods') for (const s of SIDES) { const x = .53, z = skin(x + .045, 7) + .03; b.lathe([s * x, lerp(rowY(7), rowY(9), .5), z], 'z', [[-.03, .045], [.004, .045], [.008, .036], [0, 0]], 12, i => i < 2 ? 'chrome' : 'core'); }
  }

  // the body of a car: a ribbon of panels round the plan outline (nose, corners, flanks, tail) with the wheel arches cut out,
  // the hood and boot lids, and the greenhouse (screens, side windows between pillars, roof). q: 3 close, 2 street.
  function carBody(b, c, q, o = {}) {
    const hi = q > 2, hw = c.W / 2, hl = c.L / 2, Ra = c.r + (c.clad || c.bed ? .075 : .055), axles = [c.ax - c.wb / 2, c.ax + c.wb / 2];
    const bow = .13, bowR = c.cargo ? .03 : .07, Rc = .3, RzF = .42, RzR = c.cargo ? .16 : c.bed ? .2 : .34, xf0 = hw - Rc;
    const taper = z => 1 - .035 * Math.pow(Math.abs(z) / hl, 3);
    const cols = [], nf = hi ? 7 : 3, nc = hi ? 7 : 3, topY = z => curve(c.top, z);
    const xg = [0, .1, .22, .34, c.head - .02, c.head, xf0].slice(0, 7), xs = hi ? xg : [0, c.head, xf0];
    for (const x of xs) cols.push({ x, z: hl - bow * (x / xf0) ** 2, wF: 1, wR: 0 });
    for (let i = 1; i <= nc; i++) { const a = i / nc * PI / 2; cols.push({ x: xf0 + Rc * Math.sin(a), z: hl - bow - RzF * (1 - Math.cos(a)), wF: 1 - ss(.25, .95, i / nc), wR: 0 }); }
    const zA = hl - bow - RzF, zB = -hl + bowR + RzR, zz = [];
    const step = hi ? .17 : .7; for (let z = zA - step * .8; z > zB + step * .5; z -= step) if (!axles.some(a => Math.abs(z - a) < Ra + .04)) zz.push([z]);
    for (const a of axles) { const lim = Math.asin(clamp((c.yb - c.r) / Ra, -1, 1)), n = hi ? 14 : 7; for (let i = 0; i <= n; i++) { const t = lerp(lim, PI - lim, i / n); zz.push([a + Math.cos(t) * Ra * (i === 0 || i === n ? 1.0001 : 1)]); } }
    for (const z of c.seams) { if (hi) zz.push([z + .005, 1], [z - .005]); else if (c.open) zz.push([z]); }
    zz.push([zB]); zz.sort((p, r) => r[0] - p[0]);
    let last = 1e9; for (const [z, seam] of zz) { if (z > zA - .005 || z < zB - 1e-6 || (last - z < .008 && !seam && !(cols[cols.length - 1].seam))) continue; last = z; cols.push({ x: hw, z, wF: 0, wR: 0, side: 1, seam }); }
    for (let i = 1; i <= nc; i++) { const a = i / nc * PI / 2; cols.push({ x: hw - Rc * (1 - Math.cos(a)), z: zB - RzR * Math.sin(a), wF: 0, wR: ss(.05, .75, i / nc) }); }
    const xr = (hi ? [xf0 - .06, c.tail[0], .3, .15, 0] : [c.tail[0], 0]).filter((x, i, a) => x < xf0 - .03 && (!i || x < a[i - 1] - .02 || a[i - 1] >= xf0 - .03)); for (const x of xr) cols.push({ x, z: -hl + bowR * (x / xf0) ** 2, wF: 0, wR: 1 });
    cols.forEach((p, i) => { const a = cols[Math.max(0, i - 1)], d = cols[Math.min(cols.length - 1, i + 1)]; let nx = a.z - d.z, nz = d.x - a.x; if (i === 0) nx = 0, nz = 1; if (i === cols.length - 1) nx = 0, nz = -1; if (p.side) nx = 1, nz = 0; const l = Math.hypot(nx, nz) || 1; p.nx = nx / l; p.nz = nz / l; });
    const lo = c.yb, mid = lo + .3;
    // the doors that can stand open: their panels and glass are the body's own, hidden there and drawn again on the hinge
    const doors = !c.open ? [] : [['FL', 1, c.seams[0], c.seams[1]], ['FR', -1, c.seams[0], c.seams[1]]].concat(c.cargo ? [] : [['RL', 1, c.seams[1], c.seams[2]]]);
    const swing = ([, s, z0]) => { const a = 1.12, xh = s * (hw * taper(z0) - .02), S = Math.sin(a), C = Math.cos(a); return p => { const dx = p[0] - xh, dz = p[2] - z0; return [xh - s * dz * S + dx * C, p[1], z0 + dz * C + s * dx * S]; }; };
    const doorBits = (z, m, k = 0) => doors.reduce((v, d) => d[1] === m && z < d[2] - .002 && z > d[3] + .002 ? v | PART[d[0]] : v, k);
    // something fixed to a door goes along with it
    const onDoor = (s, z, fn) => { const d = doors.find(d => d[1] === s && z <= d[2] + .1 && z > d[3]); if (!d) return fn(); b.less(d[0], fn); b.part(d[0], () => b.at(swing(d), fn)); };
    const rowsAt = p => {
      const yt = topY(p.z), arch = p.side ? axles.reduce((m, a) => { const d = Math.abs(p.z - a); return d < Ra ? Math.max(m, c.r + Math.sqrt(Ra * Ra - d * d)) : m; }, lo) : lo, yF = c.front, yR = c.rear;
      const S = [[yt, .078], [yt - .007, .074], [yt - .032, .045], [yt - .08, .018], [yt - .17, .004], [lerp(yt - .17, mid + .06, .5), 0], [mid + .06, .008], [mid, .02], [lerp(mid, arch, .5), .026], [arch + .07, .03], [arch + .025, .042], [arch, .1]];
      if (c.cargo) for (let i = 0; i < 4; i++) S[i][1] *= .45;
      // the wheel arch squeezes the lower rows up over it, and flares a little
      if (arch > lo) { const h = yt - arch, f = ss(lo, c.r + Ra, arch); [0, 0, 0, .62, .5, .4, .32, .25, .17, .1, .04, 0].forEach((k, i) => { if (i > 2) S[i][0] = Math.max(i < 9 ? Math.min(S[i][0], S[i - 1][0]) : 0, arch + k * h); if (i > 4) S[i][1] -= f * .016; }); S[11][1] = .05; }
      const F = [[yF, .19], [yF - .008, .18], [yF - .028, .125], [yF - .05, .085], [yF - .115, .055], [yF - .19, .045], [mid + .02, .012], [mid - .05, 0], [lerp(mid, lo, .55), .008], [lo + .06, .03], [lo + .02, .05], [lo, .12]];
      const R = [[yR, .06], [yR - .008, .052], [yR - .03, .02], [yR - .06, .035], [yR - .15, .035], [yR - .25, .03], [mid + .2, .045], [mid + .165, 0], [mid - .04, 0], [lo + .09, .014], [lo + .04, .035], [lo, .12]];
      return S.map((s, i) => { let y = s[0], d = s[1]; if (p.wF) { y = lerp(y, F[i][0], p.wF); d = lerp(d, F[i][1], p.wF); } if (p.wR) { y = lerp(y, R[i][0], p.wR); d = lerp(d, R[i][1], p.wR); } const k = taper(p.z); d *= lerp(1, Math.min(1, RzR / .3), Math.min(1, p.wR * 2)); return [(p.x - p.nx * d) * k < 0 ? 0 : (p.x - p.nx * d) * k, y, p.z - p.nz * d]; });
    };
    const keep = hi ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [0, 3, 5, 7, 9, 11];
    const ribbon = cols.map(p => pick(rowsAt(p), keep)), zCowl = c.gh[0][0], zBack = c.gh[c.gh.length - 1][0];
    const isArch = p => p.side && axles.some(a => Math.abs(p.z - a) < Ra);
    const faces = c.faces, dressed = (fn, k) => k ? b.part('alt', fn) : b.less('alt', fn);
    const skinSurf = (i, j, F = faces[0]) => {
      const p = cols[i], n = cols[i + 1], r = keep[j], z = (p.z + n.z) / 2, x = (p.x + n.x) / 2, front = p.wF > .4 && n.wF > .12, rear = n.wR > .3 && p.wR > .05;
      if (p.seam && r < 9 && r > 0) return 'void';
      if (r === 0 && hi) return z > zCowl - .1 || z < zBack + .05 ? 'void' : c.cargo && z < c.gh[2][0] ? 'paint' : 'trim';
      if (front && x > c.head - .01 && r >= F.lamp[0] && r < F.lamp[1]) return 'head';
      if (rear && x > c.tail[0] - .01 && r >= 3 && r < 5) return 'tail';
      if (z > hl - .35 && p.wF === 1 && n.wF === 1) {
        if (x < F.grille[2] && r >= F.grille[0] && r < F.grille[1]) return F.fill === 'strip' ? 'gloss' : 'void';
        if (F.low === 'slot' && r >= 7 && r < 9) return x < .6 || !hi ? r === 7 ? 'void' : hi ? 'trim' : 'paint' : 'paint';
        if (F.low === 'wide' && r >= 7 && r < 9) return x < .6 ? 'void' : 'paint';
        if (F.low === 'pods' && r >= 7 && r < 9 && x > .44) return 'void';
      }
      if ((p.wF > .3 || p.wR > .3) && r >= 9) return 'trim';
      if (r >= 10) return 'trim';
      if (c.clad && r >= 9) return 'trim';
      if ((c.clad || c.sill) && r === 8 && !isArch(p) && !isArch(n) && p.side) return 'trim';
      return 'paint';
    };
    b.grid(ribbon, (i, j) => skinSurf(i, j), false, true, (i, j, m) => skinSurf(i, j) !== skinSurf(i, j, faces[1]) ? PART.alt : c.open && cols[i].side && cols[i + 1].side && keep[j] < 9 && !cols[i].seam ? doorBits((cols[i].z + cols[i + 1].z) / 2, m) : 0);
    b.part('alt', () => b.grid(ribbon, (i, j) => { const f = skinSurf(i, j, faces[1]); return f !== skinSurf(i, j) ? f : null; }));
    // the lip of the arch and the dark well behind it
    for (const a of axles) {
      const lim = Math.asin(clamp((c.yb - c.r) / Ra, -1, 1)), n = hi ? 14 : 7, A = [], B = [], C = [];
      for (let i = 0; i <= n; i++) { const t = lerp(lim, PI - lim, i / n), z = a + Math.cos(t) * Ra, y = Math.max(c.yb, c.r + Math.sin(t) * Ra), x = (hw - .034) * taper(z); A.push([x, y, z]); B.push([x - .42, y + .02, z]); C.push([x - .42, c.yb, z]); }
      b.grid([A, B, C], 'floor', true);
    }
    // underbody
    b.box(0, lo + .06, 0, c.W - .64, .1, c.L - .72, 'floor'); b.box(0, lo + .04, c.ax, c.W - .22, .05, c.wb - 2 * Ra - .04, 'floor');

    // ---- lids: hood and boot, stretched between their edges (a Coons patch), crowned
    const rim = ribbon.map(r => r[0]), iC = rim.findIndex(p => p[2] < zCowl), nh = hi ? 8 : 3, mw = hi ? 8 : 3;
    const along = (pts, u) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); const s = u * L[L.length - 1]; let i = 1; while (i < pts.length - 1 && L[i] < s) i++; const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return pts[i - 1].map((v, a) => lerp(v, pts[i][a], k)); };
    const lid = (edge, cor, baseC, baseE, crown, ridge, surf, flip) => {
      // edge: from the centre line round to the corner beside the glass; cor: index where the front turns into the side
      const fr = edge.slice(0, cor + 1), sd = edge.slice(cor).reverse(), G = [];
      for (let i = 0; i <= nh; i++) { const u = i / nh, row = [], s1 = along(sd, u), c0 = [0, lerp(baseC[1], fr[0][1], u) + crown * Math.sin(PI * Math.min(1, u * .9 + .08)) * .6, lerp(baseC[2], fr[0][2], u)];
        for (let j = 0; j <= mw; j++) { const w = j / mw, f1 = along(fr, w), g0 = [lerp(baseC[0], baseE[0], w), lerp(baseC[1], baseE[1], w * w), lerp(baseC[2], baseE[2], w * w)], B0 = baseC, B1 = baseE, F0 = fr[0], F1 = fr[fr.length - 1];
          const p = [0, 1, 2].map(k => (1 - u) * g0[k] + u * f1[k] + (1 - w) * c0[k] + w * s1[k] - ((1 - u) * ((1 - w) * B0[k] + w * B1[k]) + u * ((1 - w) * F0[k] + w * F1[k])));
          p[1] += crown * (1 - w ** 4) * Math.sin(PI * clamp(u, .04, .93)) * .55 + ridge * Math.exp(-(((w - .62) / .1) ** 2)) * (1 - u) * .8; if (!j) p[0] = 0; row.push(p); }
        G.push(row); }
      b.grid(G, surf, 'out'); void flip;
    };
    const E = (z, dx = 0, dy = 0) => { let i = 1; while (i < rim.length - 1 && rim[i][2] > z || rim[i][0] < hw * .7 && i < rim.length / 2) i++; const p = rim[i - 1], n = rim[i], k = clamp((z - p[2]) / ((n[2] - p[2]) || 1), 0, 1); return [lerp(p[0], n[0], k) + dx, lerp(p[1], n[1], k) + dy, z]; };
    const c0 = E(zCowl), cowlC = [0, c0[1] + .045, zCowl + c.cowl], r0 = E(zBack), backC = [0, r0[1] + .025, zBack - c.back];
    { const e = rim.slice(0, iC).concat([c0]); lid(e, xs.length - 1 + Math.round(nc * .5), cowlC, c0, .05, .012, 'paint', false); }
    if (!c.bed) { const j0 = rim.findIndex(p => p[2] < zBack), e = [r0].concat(rim.slice(j0)).reverse(); if (e.length > 3 && hl + zBack > .12) lid(e, Math.min(e.length - 2, xr.length - 1 + Math.round(nc * .5)), backC, r0, .02, 0, 'paint', true); }

    // ---- greenhouse
    const H = c.gh, nP = H.length, Vs = c.cargo ? hi ? [0, .05, .3, .56, .72, .75, .9, 1] : [0, .07, .73, 1] : hi ? [0, .06, .3, .6, .93, 1] : [0, .08, .92, 1], vt = c.cargo ? .73 : .925, zh = H[0][1], zt = H[nP - 1][1];
    const rail = z => { const u = (zh - z) / (zh - zt); return [hw * taper(z) - (c.cargo ? .04 : .078) - c.lean * (c.roof - c0[1]), c.roof - .035 * (2 * u - .8) ** 2 * (c.cargo ? .3 : 1), z]; };
    const uc = []; for (let i = 0; i < nP - 1; i++) { const n = hi ? Math.max(1, Math.round((H[i][0] - H[i + 1][0]) / .3)) : (H[i][0] - H[i + 1][0]) > 1.4 ? 2 : 1; for (let k = 0; k < n; k++) uc.push([lerp(H[i][0], H[i + 1][0], k / n), lerp(H[i][1], H[i + 1][1], k / n), H[i][2]]); } uc.push([H[nP - 1][0], H[nP - 1][1], '']);
    const G = uc.map(([zb, zr]) => { const a = E(zb, -.004, -.012), d = rail(zr), h = Math.max(.01, d[1] - a[1]); d[0] = Math.min(d[0], a[0] - c.lean * h * .7); return Vs.map(v => [lerp(a[0], d[0], v) + (.1 * h) * v * (1 - v) * 1.6, lerp(a[1], d[1], v), lerp(a[2], d[2], v)]); });
    const winOf = d => { const w = uc.map((u, i) => u[2] === 'g' ? i : -1).filter(i => i >= 0 && (d[0] === 'RL') === (uc[i][0] < c.seams[1])).filter(i => uc[i][0] > d[3] - .05); return [w[0], w[w.length - 1] + 1]; }, jTop = Vs.indexOf(vt) < 0 ? Vs.findIndex(v => v >= vt - .03) : Vs.indexOf(vt), wins = doors.map(winOf);
    b.grid(G, (i, j) => { const k = uc[i][2], v = (Vs[j] + Vs[j + 1]) / 2; return k === 'g' ? v > (c.cargo ? .06 : .07) && v < vt ? 'glass' : v < .5 ? 'trim' : 'paint' : k === 'b' && (i > 0 && uc[i - 1][2] !== 'b' || c.clad) && v < vt ? 'gloss' : 'paint'; }, 'out', true, c.open && ((i, j, m) => j < jTop ? doors.reduce((v, d, n) => d[1] === m && i >= wins[n][0] && i < wins[n][1] ? v | PART[d[0]] : v, 0) : 0));
    const Ws = hi ? [0, .05, .25, .5, .75, 1] : [0, .08, 1], sweep = (edge, cen, pw) => Ws.map(w => { const e = 1 - Math.pow(1 - w, pw); return [edge[0] * (1 - w), lerp(edge[1], cen[1], e), lerp(edge[2], cen[2], e)]; });
    const hC = [0, c.H - .012, zh + .07], tC = [0, c.H - .02, zt - (c.cargo ? .02 : .05)];
    // windscreen and rear glass: a dark band round each
    const scr = (col, base, head, flip, bul) => { const R = Vs.map((v, i) => sweep(G[col][i], [0, lerp(base[1], head[1], v) + bul * Math.sin(PI * v) * .5, lerp(base[2], head[2], v) + (flip ? -1 : 1) * bul * Math.sin(PI * v)], 2)); b.grid(R, (i, j) => { const v = (Vs[i] + Vs[i + 1]) / 2, w = (Ws[j] + Ws[j + 1]) / 2; return v > vt && c.cargo ? 'paint' : v < .07 || v > vt - (c.cargo ? .02 : 0) || w < .06 ? 'gloss' : 'glass'; }, 'out'); };
    scr(0, cowlC, hC, true, .035);
    if (c.cargo) { const R = Vs.map((v, i) => sweep(G[G.length - 1][i], [0, lerp(backC[1], tC[1], v), lerp(backC[2], tC[2], v)], 2)); b.grid(R, (i, j) => { const v = (Vs[i] + Vs[i + 1]) / 2, w = (Ws[j] + Ws[j + 1]) / 2; return hi && v > .06 && v < .5 && w > .28 && w < .95 ? 'glass' : 'paint'; }, 'out'); }
    else scr(G.length - 1, backC, tC, false, .02);
    { // roof
      const zs = uc.map(u => u[1]), top = zs.map((z, i) => { const u = (zh - z) / (zh - zt), e = G[i][Vs.length - 1], z2 = lerp(hC[2], tC[2], u); return Ws.map(w => { const k = 1 - Math.pow(1 - w, 2.6); return [e[0] * (1 - w), lerp(e[1], lerp(hC[1], tC[1], u) + c.crown * Math.sin(PI * u), k), lerp(e[2], z2, 1 - (1 - w) ** 2)]; }); });
      b.grid(top, 'paint', 'out');
    }
    c._rail = rail; c._E = E;
    if (c.bed) {   // the open bed: rails, walls, floor, tailgate, the cab's back wall
      const zR0 = -hl, [z0, z1] = c.bed, t0 = E(z0), t1 = E(z1), x0 = hw - .19, yF = .72, yR = t0[1];
      b.grid([[t1, [x0, yR + .01, z1]], [E((z0 + z1) / 2), [x0, yR + .01, (z0 + z1) / 2]], [E(z0 + .02), [x0, yR + .01, z0]]], 'trim', true);
      b.grid([[[x0, yR + .01, z1], [x0, yF, z1]], [[x0, yR + .01, z0], [x0, yF, z0]]], 'paint', true);
      b.grid([[[x0, yF, z1], [0, yF, z1]], [[x0, yF, z0], [0, yF, z0]]], 'trim', true);
      b.box(0, (yF + c.rear) / 2, (z0 + zR0) / 2 + .05, hw * 2 - .4, c.rear - yF - .006, z0 - zR0 - .02, k => k === 3 ? 'trim' : 'paint'); b.box(0, (yF + yR) / 2, z1 + .03, hw * 2 - .36, yR - yF + .06, .06, 'paint');
      b.box(0, yR - .03, z1 + .22, hw * 2 - .16, .1, .42, 'paint');
      for (const m of SIDES) b.box(m * (x0 - .1), yF + .1, axles[0], .24, .22, 1.0, 'trim', hi ? .04 : 0, 1);
      if (hi) for (let i = -4; i <= 4; i++) b.box(i * .17, yF + .012, (z0 + z1) / 2, .05, .02, z1 - z0 - .04, 'trim');
    }

    // ---- fittings
    const zF = hl, zR = -hl, both = f => SIDES.forEach(f);
    const face = (x, zc) => hl - bow * (x / xf0) ** 2 - zc, fy = c.front;
    for (const a of axles) both(s => wheel(b, s * (hw - .035 - .115), a, c.r, c.r * .68, q, o.rim || (c.cargo ? 'steel' : 'alloy')));
    // lamps
    const skin = (x, r) => { const J = keep.indexOf(r); for (let i = 1; i < ribbon.length; i++) { const p = ribbon[i - 1][J], n = ribbon[i][J]; if (n[0] >= x && n[2] > 0) return lerp(p[2], n[2], clamp((x - p[0]) / ((n[0] - p[0]) || 1), 0, 1)); } return hl - .3; };
    both(s => {
      if (hi) b.box(s * .34, lo + .2, zR + .035, .16, .03, .03, 'reflect');
      const zs = c.seams[0] + .1, m = E(zs - .02);   // mirrors
      onDoor(s, zs - .02, () => { b.box(s * (m[0] + .13), m[1] + .1, zs - .02, .2, .135, .1, 'paint', hi ? .045 : 0, 2); b.box(s * (m[0] + .13), m[1] + .1, zs - .073, .165, .1, .012, 'chrome'); b.box(s * (m[0] + .03), m[1] + .045, zs, .08, .035, .05, 'trim'); });
      if (hi) {
        for (let i = 0; i < 2 - (c.cargo ? 1 : 0); i++) { const z = c.seams[i + 1] + .13, y = topY(z) - .13; onDoor(s, z, () => { b.box(s * (hw * taper(z) + .008), y, z, .034, .026, .19, c.cargo ? 'trim' : 'paint', .012, 1); b.box(s * (hw * taper(z) - .004), y, z, .012, .05, .12, 'void'); }); }
        b.box(s * (hw * taper(c.ax) - .012), lo + .05, c.ax, .03, .05, c.wb - 2 * Ra - .1, 'trim');
      }
    });
    if (hi) {
      b.box(0, lo + .11, zR + .02, .9, .12, .06, 'trim');
      for (const s of [-.52, .16]) b.rod([s, cowlC[1] + .035, zCowl + c.cowl + .02], [s + .5, cowlC[1] + .075, zCowl + c.cowl - .1], .009, 4, 'void');
      if (!c.cargo && !c.bed) { b.box(0, c.H + .02, zt + .16, .035, .05, .14, 'gloss', .012, 1); b.box(0, c.rear + .03 > c.H - .2 ? c.H - .02 : c.rear - .055, zR + .02, .16, .02, .02, 'chrome'); }
      if (!c.cargo && !c.bed) both(s => b.lathe([s * .55, lo + .06, zR + .02], 'z', [[-.03, .032], [-.03, .038], [.05, .038]], 10, 'chrome'));
      if (c.cargo) { for (let i = 0; i < 5; i++) both(s => b.box(s * (rail(-.2)[0] + .02), 1.75, -.35 - i * .5, .012, .7, .035, 'paint', 0)); b.box(0, 1.72, zR + .03, .012, 1.2, .03, 'void'); b.box(.12, 1.25, zR + .005, .16, .03, .03, 'trim'); }
    }
    faces.forEach((F, n) => dressed(() => faceOf(b, F, { c, hi, hl, lo, fy, xf0, bow, skin, nose: ribbon[0], keep, xs }), n));
    const pl = (n, y, z, s = 1) => { const w = .155, h = .078; s > 0 ? b.quad([-w, y - h, z], [w, y - h, z], [w, y + h, z], [-w, y + h, z], 'print', uvOf(n)) : b.quad([w, y - h, z], [-w, y - h, z], [-w, y + h, z], [w, y + h, z], 'print', uvOf(n)); };
    const py = c.bed || c.cargo ? lo + .42 : c.rear - .3; pl('plate', py > lo + .5 ? py : lo + .5, zR + .004 - (c.cargo ? .006 : .008), -1); if (hi) faces.forEach((F, n) => dressed(() => pl('plate', lo + .27, hl + (F.fill === 'slab' ? .055 : .014)), n));
    if (c.rails) b.part('rails', () => both(s => { const a = rail(zh - .1), d = rail(zt + .1), x = a[0] - .06; if (hi) b.rod([s * x, c.H + .03, zh - .12], [s * x, c.H + .02, zt + .12], .016, 5, 'trim'); for (const z of [zh - .14, (zh + zt) / 2, zt + .14]) b.box(s * x, c.H - .005, z, .035, .07, .07, 'trim'); void d; }));
    // open doors: the panel on its hinge with a trimmed inner face and a framed window, and the cabin through the opening
    doors.forEach((d, n) => {
      const [name, s, z0, z1] = d, side = R => R.map(r => r.map(p => [s * p[0], p[1], p[2]])), e = hi ? .003 : -.003, first = cols.findIndex(p => p.side && p.z <= z0 - e), jb = keep.indexOf(9); let i1 = first; while (cols[i1 + 1].side && cols[i1 + 1].z >= z1 + e) i1++;
      const O = side(ribbon.slice(first, i1 + 1).map(r => r.slice(0, jb + 1))), W = side(G.slice(wins[n][0], wins[n][1] + 1).map(r => r.slice(0, jTop + 1))), th = .075, inw = (R, t) => R.map(p => [p[0] - s * t, p[1], p[2]]), I = O.map(r => inw(r, th)), nO = O.length - 1, nW = W.length - 1, edge = (R, j) => R.map(r => r[j]), zc = lerp(z0, z1, .52), yb = topY(zc);
      b.part(name, () => b.at(swing(d), () => {
        b.face(O, (i, j) => skinSurf(first + i, j), [s, 0, 0]); b.face(I, (i, j) => keep[j] < 4 ? 'gloss' : 'trim', [-s, 0, 0]);
        b.face([O[0], I[0]], 'paint', [0, 0, 1]); b.face([O[nO], I[nO]], 'paint', [0, 0, -1]); b.face([edge(O, 0), edge(I, 0)], 'trim', [0, 1, 0]); b.face([edge(O, jb), edge(I, jb)], 'paint', [0, -1, 0]);
        const gl = (i, j) => Vs[j] < .05 && hi ? 'trim' : 'glass'; b.face(W, gl, [s, 0, 0]); b.face(W.map(r => inw(r, .008)), gl, [-s, 0, 0]);
        const f = hi ? .02 : .024, k = hi ? 6 : 4; b.rod(W[0][0], W[0][jTop], f, k, 'gloss'); b.rod(W[nW][0], W[nW][jTop], f, k, 'gloss'); if (hi) for (let i = 0; i < nW; i++) b.rod(W[i][jTop], W[i + 1][jTop], f, k, 'gloss'); else b.rod(W[0][jTop], W[nW][jTop], f, k, 'gloss');
        if (hi) {
          const L = z0 - z1, xi = z => s * (hw * taper(z) - .022 - th), at = (y, z, w, h, l, sf, r) => b.box(xi(z) - s * w / 2, y, z, w, h, l, sf, r, 1);
          at(yb - .25, zc - .04, .075, .06, L * .52, 'trim', .02); at(yb - .13, zc + L * .16, .03, .03, .13, 'chrome', .008); at(yb - .2, zc - L * .16, .055, .035, .2, 'steel', .012); at(lo + .17, zc + L * .04, .05, .13, L * .6, 'gloss', .02);
          b.lathe([xi(z0 - .2), lo + .27, z0 - .22], 'x', s > 0 ? [[-.012, 0], [-.012, .075], [.01, .085]] : [[-.01, .085], [.012, .075], [.012, 0]], 14, 'gloss');
          b.box(s * (hw * taper(z1) - .05), yb - .32, z1 + .004, .035, .09, .012, 'steel'); for (const y of [lo + .22, yb - .16]) b.box(s * (hw * taper(z0) - .075), y, z0 - .002, .05, .07, .03, 'steel');
        }
      }));
      b.part(name, () => {
        // round the hole: sill, front edge, window, rear edge
        const w = W.map(r => inw(r, .004)), loop = [...O[0].slice().reverse(), ...w[0], ...edge(w, jTop).slice(1, -1), ...w[nW].slice().reverse(), ...O[nO], ...edge(O, jb).slice(1, -1).reverse()]; loop.push(loop[0]);
        const to = x => loop.map(p => [s * x, p[1], p[2]]), J = inw(loop, .06), K = inw(loop, .085);
        const c2 = [s * hw * .5, lo + .45, zc]; b.face([loop, J], 'paint', c2, true); b.face([J, K], 'gloss', c2, true); b.face([K, to(.06)], 'floor', c2, true);
        const cap = to(.06), m = [s * .06, lo + .5, zc]; for (let i = 0; i < cap.length - 1; i++) s > 0 ? b.tri(m, cap[i + 1], cap[i], 'void') : b.tri(m, cap[i], cap[i + 1], 'void');
        const xs = s * hw * .45, zs = z1 + (name === 'RL' ? .3 : .16), y0 = lo + (c.H > 1.6 ? .16 : .1), r = hi ? .055 : 0, back = p => [p[0], p[1], p[2] - .22 * Math.max(0, p[1] - y0 - .2)];
        b.box(xs, y0 + .16, zs + .26, .5, .2, .54, 'trim', r, 2); b.at(back, () => { b.box(xs, y0 + .5, zs + .04, .48, .6, .15, 'trim', r, 2); if (hi) { b.box(xs, y0 + .9, zs + .06, .27, .17, .1, 'trim', .035, 2); b.box(xs, y0 + .5, zs + .118, .26, .46, .012, 'gloss'); } });
        if (hi && name !== 'RL') { b.box(s * hw * .48, yb - .1, z0 - .02, hw * .78, .2, .3, 'trim', .05, 2); b.box(s * .16, y0 + .16, zs + .3, .16, .26, .7, 'gloss', .03, 1); }
        if (hi && name === 'FL') { const Y = yb - .03, Z = z0 - .3, tilt = p => [p[0], Y + (p[1] - Y) * .93 + (p[2] - Z) * .36, Z + (p[2] - Z) * .93 - (p[1] - Y) * .36]; b.at(p => tilt(p), () => { b.lathe([xs, Y, Z], 'z', [[-.013, .175], [0, .192], [.013, .175], [0, .158], [-.013, .175]], 18, 'gloss'); b.box(xs, Y, Z, .3, .035, .015, 'trim'); b.box(xs, Y, Z, .11, .1, .03, 'trim', .012, 1); }); }
      });
    });

    // ---- a cab's and a police car's extras
    const top = c.H, zm = lerp(zh, zt, .42), xs2 = hw * taper(0) + .003;
    const sideText = (n, z, y, w, h) => both(s => onDoor(s, z, () => { const x = s * (xs2 + .002); s > 0 ? b.quad([x, y - h / 2, z + w / 2], [x, y - h / 2, z - w / 2], [x, y + h / 2, z - w / 2], [x, y + h / 2, z + w / 2], 'decal', uvOf(n)) : b.quad([x, y - h / 2, z - w / 2], [x, y - h / 2, z + w / 2], [x, y + h / 2, z + w / 2], [x, y + h / 2, z - w / 2], 'decal', uvOf(n)); }));
    const dy = lerp(topY(0) - .17, mid + .06, .5), zd = lerp(c.seams[0], c.seams[1], .5);
    b.part('taxi', () => {
      b.box(0, top + .055, zm, .56, .13, .17, k => k < 4 ? 'trim' : 'sign', hi ? .025 : 0, 1);
      for (const s of SIDES) { const z = zm + s * .0865; b.quad(...(s > 0 ? [[-.2, top + .015, z], [.2, top + .015, z], [.2, top + .1, z], [-.2, top + .1, z]] : [[.2, top + .015, z], [-.2, top + .015, z], [-.2, top + .1, z], [.2, top + .1, z]]), 'sign', uvOf('taxi')); }
      if (!c.cargo) sideText('nyctaxi', zd, dy, .56, .2);
    });
    b.part('ad', () => { b.box(0, top + .34, zm - .3, .22, .36, 1.15, k => k < 2 ? 'print' : 'trim', 0); for (const s of SIDES) { const x = s * .113; b.quad(...(s > 0 ? [[x, top + .19, zm + .25], [x, top + .19, zm - .85], [x, top + .49, zm - .85], [x, top + .49, zm + .25]] : [[x, top + .19, zm - .85], [x, top + .19, zm + .25], [x, top + .49, zm + .25], [x, top + .49, zm - .85]]), 'print', uvOf('ad')); } });
    b.part('police', () => {
      const z = zm + .12; b.box(0, top + .045, z, 1.16, .05, .26, 'trim', hi ? .015 : 0, 1);
      for (const s of SIDES) { b.box(s * .36, top + .11, z, .42, .085, .24, s < 0 ? 'beaconR' : 'beaconB', hi ? .03 : 0, 1); } b.box(0, top + .1, z, .26, .07, .2, 'trim', hi ? .02 : 0, 1);
      both(s => { const y0 = dy - .115, z1 = axles[1] - Ra - .05, z0 = axles[0] + Ra + .05; const cut = [z1, ...c.seams.filter(z => z < z1 && z > z0), z0]; for (let i = 1; i < cut.length; i++) onDoor(s, (cut[i - 1] + cut[i]) / 2, () => { for (const [y, h] of [[y0 - .02, .05], [y0 - .075, .022]]) b.quad(...(s > 0 ? [[xs2, y - h, cut[i - 1]], [xs2, y - h, cut[i]], [xs2, y, cut[i]], [xs2, y, cut[i - 1]]] : [[-xs2, y - h, cut[i]], [-xs2, y - h, cut[i - 1]], [-xs2, y, cut[i - 1]], [-xs2, y, cut[i]]]), 'blue'); }); });
      sideText('nypd', zd - .02, dy + .04, .52, .2);
      if (hi) { const zf = hl + .1, ye = fy - .02; both(s => { b.box(s * .3, (lo + .1 + ye) / 2, zf, .05, ye - lo - .1, .05, 'trim', .012, 1); b.rod([s * .3, ye - .12, zf], [s * .62, ye - .16, zf - .06], .018, 6, 'trim'); b.rod([s * .62, ye - .16, zf - .06], [s * .62, lo + .2, zf - .06], .018, 6, 'trim'); }); for (const y of [lo + .22, ye - .06]) b.rod([-.3, y, zf], [.3, y, zf], .018, 6, 'trim'); b.rod([.7, c.rear + .02, -hl + .5], [.72, c.rear + .7, -hl + .42], .006, 4, 'trim'); b.lathe([-(c._E(zCowl)[0] - .02), c0[1] + .08, zCowl + .06], 'z', [[-.05, .02], [-.02, .05], [.05, .055], [.055, 0]], 12, i => i < 2 ? 'chrome' : 'core'); }
      else b.box(0, (lo + .1 + fy) / 2, hl + .08, .7, .42, .05, 'trim');
    });
    b.part('mast', () => { b.box(0, top + .06, -.6, 1.3, .1, 1.5, 'white', hi ? .03 : 0, 1); b.rod([0, top, -1.7], [0, top + 7.2, -1.7], .06, 8, 'steel'); b.rod([0, top, -1.7], [0, top + 3, -1.7], .09, 8, 'steel'); const dish = (x, y, z, r) => b.at(p => [x + p[0], y + p[1] * .75 - p[2] * .66, z + p[1] * .66 + p[2] * .75], () => { b.lathe([0, 0, 0], 'z', [[-.02, 0], [.05, r * .5], [.16, r], [.13, r], [.03, r * .5], [-.04, 0]].reverse(), hi ? 20 : 10, 'white'); b.rod([0, 0, 0], [0, 0, r * .8], .02, 5, 'steel'); }); dish(0, top + 7.4, -1.62, .55); dish(0, top + .75, -.4, .62); });
  }

  // ---------------------------------------------------------------- the far version of a car: a couple of hundred triangles, still car-shaped
  function carFar(b, c, o = {}) {
    const hw = c.W / 2, hl = c.L / 2, tp = z => curve(c.top, z), H = c.gh, zc = H[0][0], zh = H[0][1], zt = H[H.length - 1][1], zb = H[H.length - 1][0], lo = c.yb + .02, xr = hw - .09 - c.lean * (c.roof - tp(zc));
    const st = [[-hl + .02, .8, c.rear - .06], [-hl + .25, 1, tp(-hl + .3)], [zb, 1, tp(zb)], [zc, 1, tp(zc)], [hl - .55, .99, tp(hl - .55)], [hl - .1, .74, c.front - .03]];
    const R = st.map(([z, k, y]) => [[0, y + .03, z], [hw * k - .1, y, z], [hw * k, lerp(lo, y, .72), z], [hw * k - .02, lo, z]]);
    b.grid(R, (i, j) => c.bed && j === 0 && i === 1 ? 'trim' : 'paint', 'out');
    for (const [r, s, f] of [[R[0], -1, c.rear], [R[5], 1, c.front]]) for (const m of SIDES) { const p = r.map(v => [v[0] * m, v[1], v[2]]), y = z => z; void y; void f; const Q = [[0, lo, p[0][2]], p[3], p[2], p[1], p[0]]; for (let i = 1; i < 4; i++) (s * m > 0) ? b.tri(Q[0], Q[i], Q[i + 1], i === 1 && s > 0 ? 'trim' : 'paint') : b.tri(Q[0], Q[i + 1], Q[i], i === 1 && s > 0 ? 'trim' : 'paint'); }
    const side = [[zc, zh], ...(c.cargo ? [[H[2][0], H[2][1]]] : []), [zb, zt]], cut = side.map(([a, d]) => [[hw - .09, tp(a) - .01, a], [xr, c.roof, d], [0, c.H, d + (d === zh ? .05 : -.03)]]);
    b.grid(cut, (i, j) => j ? 'paint' : c.cargo && i > 0 ? 'paint' : 'glass', 'out');
    for (const [e, f, gl] of [[cut[0], true, 'glass'], [cut[cut.length - 1], false, c.cargo ? 'paint' : 'glass']]) b.grid([[e[0], [0, e[0][1] + .03, e[0][2] + (f ? .1 : -.08)]], [e[1], e[2]]], gl, 'out');
    for (const a of [c.ax - c.wb / 2, c.ax + c.wb / 2]) for (const s of SIDES) wheel(b, s * (hw - .09), a, c.r, .2, 1, o.rim);
    for (const s of SIDES) { b.quad(...(z => [[s * .62 - .17, c.front - .18, z], [s * .62 + .17, c.front - .18, z], [s * .62 + .17, c.front - .07, z], [s * .62 - .17, c.front - .07, z]])(hl - .09), 'core'); b.quad(...(z => [[s * .62 + .16, c.rear - .24, z], [s * .62 - .16, c.rear - .24, z], [s * .62 - .16, c.rear - .1, z], [s * .62 + .16, c.rear - .1, z]])(-hl + .01), 'tail'); }
    const zm = lerp(zh, zt, .42);
    b.part('taxi', () => b.box(0, c.H + .06, zm, .56, .13, .17, 'sign', 0, 1, '2'));
    b.part('police', () => { for (const s of SIDES) { b.box(s * .3, c.H + .09, zm + .1, .58, .1, .24, s < 0 ? 'beaconR' : 'beaconB', 0, 1, '2'); const x = s * (hw + .004); b.quad(...(s > 0 ? [[x, .6, 1], [x, .6, -1], [x, .7, -1], [x, .7, 1]] : [[x, .6, -1], [x, .6, 1], [x, .7, 1], [x, .7, -1]]), 'blue'); } });
  }

  // A crowd seen from a hill away: the outline in forty triangles.
  function carDot(b, c) {
    const hw = c.W / 2, hl = c.L / 2, H = c.gh, zc = H[0][0], zh = H[0][1], zt = H[H.length - 1][1], zb = Math.max(H[H.length - 1][0], -hl + .1), tp = z => curve(c.top, z), xr = hw - .09 - c.lean * (c.roof - tp(zc)), lo = c.yb + .02;
    const R = [[-hl, c.rear - .1, .9], [zb, tp(zb), 1], [zc, tp(zc), 1], [hl, c.front - .1, .86]].map(([z, y, k]) => [[0, y + .02, z], [hw * k, y, z], [hw * k, lo, z]]);
    b.grid(R, 'paint', 'out'); for (const r of [R[0], R[3]]) b.grid([[[0, lo, r[0][2]], r[0]], [r[2], r[1]]], 'paint', 'out');
    b.grid([[zb, zt], [zc, zh]].map(([a, d]) => [[hw - .09, tp(a), a], [xr, c.roof, d], [0, c.H, d]]), (i, j) => j ? 'paint' : 'glass', 'out');
    for (const [a, d] of [[zc, zh], [zb, zt]]) b.grid([[[0, tp(a), a], [0, c.H, d]], [[hw - .09, tp(a), a], [xr, c.roof, d]]], c.cargo && a === zb ? 'paint' : 'glass', 'out');
    for (const a of [c.ax - c.wb / 2, c.ax + c.wb / 2]) for (const s of SIDES) b.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [s * (hw - .02), c.r + v * c.r, a - s * u * c.r]), 'rubber');
  }

  // ---------------------------------------------------------------- the big ones: rounded boxes with windows, doors, lamps and gear
  // helpers on a flat side: s = -1 / +1 the side, x its half width; or the front / back plane at z
  function big(b, q) {
    const hi = q > 2, md = q > 1;
    // a plate with cut corners, lying on a side (pl 'x') or an end (pl 'z'): a = centre along, y, w, h
    const plate = (pl, s, at, a, y, w, h, sf, r = .06, off = .004) => {
      const hw = w / 2, hh = h / 2; r = Math.min(r, hw * .9, hh * .9); off *= hi ? 1 : md ? 2.2 : 5; const p = [[-hw + r, -hh], [hw - r, -hh], [hw, -hh + r], [hw, hh - r], [hw - r, hh], [-hw + r, hh], [-hw, hh - r], [-hw, -hh + r]], Q = (r > .001 && md ? p : [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]).map(([u, v]) => pl === 'x' ? [s * (at + off), y + v, a - s * u] : [a + s * u, y + v, s * (at + off)]);
      for (let i = 1; i < Q.length - 1; i++) b.tri(Q[0], Q[i], Q[i + 1], sf);
    };
    const win = (pl, s, at, a, y, w, h, sf = 'glass', r = .07) => { if (hi) plate(pl, s, at, a, y, w + .07, h + .07, 'trim', r + .03, .004); plate(pl, s, at, a, y, w, h, sf, r, hi ? .009 : .006); };
    const text = (n, pl, s, at, a, y, w, h, sf = 'decal', off = .008) => { off *= hi ? 1 : md ? 2.2 : 5; const u = v => pl === 'x' ? [s * (at + off), y + v[1] * h / 2, a - s * v[0] * w / 2] : [a + s * v[0] * w / 2, y + v[1] * h / 2, s * (at + off)]; b.quad(u([-1, -1]), u([1, -1]), u([1, 1]), u([-1, 1]), sf, uvOf(n)); };
    // a wheel in a flat flank: a dark arch on the panel, the wheel just proud of it
    const axle = (z, r, hw, style = 'truck', dual = 0, arch = 1) => SIDES.forEach(s => {
      if (arch && md) { const n = hi ? 14 : 8, R = r + .11, x = s * (hw + .005), c0 = [x, r, z]; for (let i = 0; i < n; i++) { const a = -.12 + (PI + .24) * i / n, d = -.12 + (PI + .24) * (i + 1) / n, p = [x, r + Math.sin(a) * R, z + Math.cos(a) * R], e = [x, r + Math.sin(d) * R, z + Math.cos(d) * R]; s > 0 ? b.tri(c0, e, p, 'void') : b.tri(c0, p, e, 'void'); } }
      wheel(b, s * (hw - .13), z, r, .3, q, style); if (dual && hi) wheel(b, s * (hw - .47), z, r, .28, 2, style);
    });
    const lamp = (x, y, z, w, h, sf, d = .04) => { if (hi) b.box(x, y, z, w + .05, h + .05, d, 'trim', .012, 1); b.box(x, y, z + Math.sign(z) * (hi ? .012 : 0), w, h, d, sf, hi ? .012 : 0, 1); };
    const mirror = (x, y, z, h = .42) => SIDES.forEach(s => { b.box(s * (x + .2), y, z, .2, h, .09, 'trim', hi ? .03 : 0, 1); if (md) { b.box(s * (x + .2), y, z - .048, .16, h - .06, .01, 'chrome'); b.rod([s * x, y + h * .38, z - .1], [s * (x + .2), y + h * .38, z], .014, 5, 'trim'); b.rod([s * x, y - h * .38, z - .1], [s * (x + .2), y - h * .38, z], .014, 5, 'trim'); } });
    const bar = (y, z, w, d = .28) => { b.box(0, y, z, w, .05, d, 'trim', hi ? .015 : 0, 1); const n = md ? 4 : 2; for (let i = 0; i < n; i++) b.box(-w / 2 + (i + .5) * w / n, y + .08, z, w / n - .03, .1, d - .04, i < n / 2 ? 'beaconR' : 'beaconB', hi ? .025 : 0, 1); };
    return { hi, md, plate, win, text, axle, lamp, mirror, bar };
  }
  const n0 = q => q > 2 ? 3 : q > 1 ? 1 : 0;

  function bus(b, q) {   // a 40 ft low-floor city bus
    const { hi, md, plate, win, text, axle, lamp, mirror } = big(b, q), hw = 1.28, hl = 6.05, y0 = .34, y1 = 3.02;
    b.box(0, (y0 + y1) / 2, 0, hw * 2, y1 - y0, hl * 2, k => k === 2 ? 'floor' : 'paint', .17, n0(q));
    if (md) { b.box(0, 3.06, -2.6, 2.0, .28, 3.4, 'paint', .1, n0(q)); b.box(0, 3.04, 2.4, 1.5, .16, 1.6, 'paint', .05, n0(q)); if (hi) for (let i = 0; i < 9; i++) b.box(0, 3.205, -4 + i * .34, 1.5, .012, .06, 'trim'); }
    for (const z of [3.75, -2.9]) axle(z, .49, hw, 'truck', z < 0);
    for (const s of SIDES) {
      plate('x', s, hw, 0, .78, hl * 2 - .5, .24, 'blue', 0, .003); if (md) plate('x', s, hw, 0, .44, hl * 2 - .5, .14, 'trim', 0, .003);
      const door = s < 0 ? [4.95, -.35] : [];   // doors on the kerb side: right of a vehicle facing +z is -x
      const n = 7, z0 = 5.4, z1 = -5.0; if (!md) { plate('x', s, hw, (z0 + z1) / 2, 2.05, z0 - z1, .95, 'glass', 0, .006); }
      else { plate('x', s, hw, (z0 + z1) / 2, 2.05, z0 - z1 + .1, 1.08, 'gloss', .08, .003); for (let i = 0; i < n; i++) { const w = (z0 - z1) / n, z = z0 - (i + .5) * w; if (door.some(d => Math.abs(d - z) < .75)) continue; win('x', s, hw, z, 2.05, w - .1, .92); if (hi) plate('x', s, hw, z, 2.32, w - .1, .025, 'trim', 0, .012); } }
      if (md) for (const z of door) { plate('x', s, hw, z, 1.52, 1.34, 2.2, 'gloss', .04, .006); for (const d of [-.31, .31]) { win('x', s, hw + .004, z + d, 1.55, .5, 1.95); } if (hi) plate('x', s, hw, z, 1.52, .03, 2.2, 'void', 0, .016); }
      if (hi) { text('busno', 'x', s, hw, 3.0, 2.78, .6, .16); for (let i = 0; i < 5; i++) plate('x', s, hw, -4.3 + i * .32, 1.05, .02, .5, 'void', 0, .004); for (const z of [5.4, 2.2, -1.2, -5.6]) plate('x', s, hw, z, .98, .1, .05, 'amber', .01, .007); }
    }
    // front: a deep curved screen in a black mask, the sign over it
    plate('z', 1, hl, 0, 1.98, 2.36, 1.62, 'gloss', .12, .003); for (const s of SIDES) win('z', 1, hl + .003, s * .56, 1.83, 1.06, 1.22);
    text('dest', 'z', 1, hl, 0, 2.62, 1.75, .24, 'led', .012);
    if (hi) for (const s of SIDES) b.rod([s * .2, 1.2, hl + .03], [s * .85, 1.75, hl + .03], .012, 4, 'void');
    for (const s of SIDES) { lamp(s * .95, .95, hl + .005, .3, .17, 'core'); if (md) lamp(s * 1.16, .95, hl - .01, .09, .15, 'amber'); lamp(s * 1.1, 1.05, -hl - .005, .14, .3, 'tail'); if (md) { lamp(s * 1.1, .8, -hl - .005, .14, .12, 'back'); lamp(s * 1.1, 2.75, -hl + .02, .16, .1, 'tail'); } }
    b.box(0, .5, hl + .02, 2.5, .26, .14, 'trim', hi ? .05 : 0, 2); b.box(0, .5, -hl - .02, 2.5, .26, .14, 'trim', hi ? .05 : 0, 2);
    if (md) { plate('z', -1, hl, 0, 1.15, 1.9, .8, 'trim', .04, .004); if (hi) for (let i = 0; i < 8; i++) b.box(0, .82 + i * .09, -hl - .012, 1.8, .025, .02, 'gloss'); plate('z', -1, hl, 0, 2.15, 2.0, .95, 'gloss', .1, .004); text('busno', 'z', -1, hl, .0, 1.62, .5, .13); text('plate', 'z', -1, hl, .62, .71, .31, .155, 'print'); }
    mirror(hw - .02, 2.25, hl + .12, .44); if (hi) { const z = hl + .1; b.box(0, .78, z + .02, 1.5, .04, .06, 'steel', .01, 1); }   // bike rack folded up
    if (md) b.box(0, y0 - .02, 0, 2.1, .14, hl * 2 - 1, 'floor');
  }

  // Inside a city bus, for the one that is sawn down the aisle: lining, seats, poles, the driver's place, and the
  // section through floor, roof and engine that the cut lays bare. The windows are holes (its skin has no back).
  function busInside(b) {
    const X = 1.2, zF = 5.72, zR = -5.5, zStep = -1.6, F0 = .44, F1 = .82, C = 2.78, fl = z => z < zStep ? F1 : F0;
    const q = (P, sf, to) => b.face([[P[0], P[1]], [P[3], P[2]]], sf, to);
    const wall = (s, z0, z1, y0, y1, sf) => q([[s * X, y0, z0], [s * X, y0, z1], [s * X, y1, z1], [s * X, y1, z0]], sf, [-s, 0, 0]);
    const flat = (x0, x1, y, z0, z1, sf, up) => q([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], sf, [0, up, 0]);
    // floor, the step up over the engine, ceiling and its coves
    flat(-X, X, F0, zStep, zF, 'trim', 1); flat(-X, X, F1, zR, zStep, 'trim', 1); q([[-X, F0, zStep], [X, F0, zStep], [X, F1, zStep], [-X, F1, zStep]], 'steel', [0, 0, 1]); b.box(0, F1 + .004, zStep - .03, .8, .012, .06, 'yellow');
    flat(-.86, .86, C, zR, zF, 'white', -1);
    for (const s of SIDES) {
      const n = 14; for (let i = 0; i < n; i++) { const z0 = lerp(zR, 4.4, i / n), z1 = lerp(zR, 4.4, (i + 1) / n); q([[s * .86, C, z0], [s * .86, C, z1], [s * X, 2.52, z1], [s * X, 2.52, z0]], 'white', [-s, -1, 0]); q([[s * .9, C - .035, z0 + .05], [s * .9, C - .035, z1 - .05], [s * 1.17, 2.535, z1 - .05], [s * 1.17, 2.535, z0 + .05]], ['blue', 'sign', 'orange', 'white', 'steel'][(i * 3 + (s > 0 ? 1 : 0)) % 5], [-s, -1, 0]); }   // (car cards)
      b.box(s * .72, C - .02, -.5, .13, .03, 9.4, 'core');
      // the sides: panel, windows, pillars, doors on the kerb side
      const w = 10.4 / 7, doors = s < 0 ? [4.95, -.35] : [], at = z => doors.find(d => Math.abs(d - z) < .67), Z = [zF, 5.4]; for (let i = 0; i < 7; i++) Z.push(5.4 - i * w - .08, 5.4 - (i + 1) * w + .08); Z.push(-5, zR);
      const cuts = [...Z, ...doors.flatMap(d => [d + .67, d - .67]), zStep].sort((a, c) => c - a);
      for (let i = 1; i < cuts.length; i++) { const z0 = cuts[i], z1 = cuts[i - 1], z = (z0 + z1) / 2; if (z1 - z0 < .01) continue; const u = (5.4 - z) / w, k = u - Math.floor(u), open = u > 0 && u < 7 && k > .055 && k < .945;
        if (at(z) != null) { wall(s, z0, z1, 2.6, C, 'trim'); continue; }
        wall(s, z0, z1, fl(z), 1.58, 'white'); wall(s, z0, z1, 2.52, 2.62, 'white'); if (!open) wall(s, z0, z1, 1.58, 2.52, 'trim'); }
      for (const d of doors) { for (const z of [d - .67, d, d + .67]) b.box(s * (X - .01), 1.5, z, .05, 2.16, z === d ? .07 : .05, 'trim'); for (const z of [d - .56, d + .56]) b.rod([s * 1.08, .9, z], [s * 1.08, 2.0, z], .017, 6, 'yellow'); }
      b.box(s * (X - .015), 1.58, .2, .03, .035, 10.3, 'steel'); b.rod([s * (X - .02), 2.36, 4], [s * (X - .02), 2.36, -5], .006, 4, 'yellow');   // sill, bell cord
      b.box(s * .96, .74, 3.75, .5, .62, 1.24, 'white', .05, 2); b.box(s * .88, .98, -2.9, .66, .4, 1.3, 'white', .04, 2);   // wheel housings
      // rails and poles down the aisle
      for (const [z0, z1] of [[-5.2, 4.3]]) b.rod([s * .42, 2.3, z0], [s * .42, 2.3, z1], .017, 6, 'yellow');
      for (const z of [2.75, 1.15, -1.45, -3.4, -4.9]) b.rod([s * .42, fl(z), z], [s * .42, C, z], .018, 8, 'yellow');
      for (let i = 0; i < 9; i++) { const z = 3.8 - i * 1.0; b.rod([s * .42, 2.3, z], [s * .42, 2.12, z], .009, 4, 'trim'); b.box(s * .42, 2.09, z, .1, .06, .02, 'trim', .008, 1); }
    }
    // seats: a moulded shell, a pad, a grab rail along the top, on a leg to the wall
    const seat = (x, z, y, ry = 0) => { const S = Math.sin(ry), K = Math.cos(ry); b.at(p => [x + p[0] * K + p[2] * S, y + p[1], z - p[0] * S + p[2] * K], () => {
      b.box(0, .43, .02, .42, .055, .42, 'blue', .025, 2); b.box(0, .462, .03, .35, .02, .33, 'trim', .008, 1);
      b.at(p => [p[0], p[1], p[2] - (p[1] - .45) * .2], () => { b.box(0, .73, -.19, .42, .6, .05, 'blue', .024, 2); b.box(0, .74, -.158, .34, .46, .02, 'trim', .008, 1); });
    }); };
    const pair = (s, z) => { const y = fl(z); for (const x of [.62, 1.0]) seat(s * x, z, y); b.rod([s * .42, y + 1.05, z - .31], [s * 1.18, y + 1.05, z - .31], .015, 6, 'yellow'); b.rod([s * .42, y + 1.05, z - .31], [s * .44, y + .7, z - .25], .013, 5, 'yellow'); b.box(s * .81, y + .2, z - .02, .07, .42, .1, 'steel'); };
    for (const z of [2.5, 1.72, .94, .16, -.62, -1.28]) pair(1, z); for (const z of [2.5, 1.72, .94, -1.28]) pair(-1, z);
    for (const s of SIDES) { for (const z of [-2.0, -3.85, -4.6]) pair(s, z); for (const z of [-2.62, -3.12]) seat(s * .92, z, F1 + .12, -s * PI / 2); for (const z of [3.42, 3.88]) seat(s * .92, z, F0 + .3, -s * PI / 2); }
    for (let i = -2; i <= 2; i++) seat(i * .44, -5.2, F1);
    q([[-X, F1, zR], [X, F1, zR], [X, C, zR], [-X, C, zR]], 'white', [0, 0, 1]); b.box(0, 2.1, zR + .02, 1.7, .5, .02, 'trim', .008, 1);
    q([[-X, F0, 5.93], [X, F0, 5.93], [X, 1.2, 5.93], [-X, 1.2, 5.93]], 'trim', [0, 0, -1]); flat(-X, X, 1.18, 5.6, 6.0, 'trim', 1);
    // the driver's place (on the left), the fare box, the header over the screen
    b.box(0, .86, 5.78, 2.3, .84, .34, 'trim', .06, 2); b.at(p => [p[0], p[1] + (p[2] - 5.5) * .3, p[2]], () => { b.box(.62, 1.26, 5.56, .9, .12, .36, 'trim', .04, 2); for (const x of [.4, .62, .84]) b.box(x, 1.33, 5.52, .15, .02, .1, 'led'); });
    { const c = [.62, 1.27, 5.2], a = .95, P = (t, r) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r * Math.sin(1.57 - a), c[2] - Math.sin(t) * r * -Math.cos(1.57 - a)]; for (let i = 0; i < 18; i++) b.rod(P(i / 18 * PI * 2, .24), P((i + 1) / 18 * PI * 2, .24), .016, 5, 'void'); for (const t of [.3, 2.8, 4.7]) b.rod(c, P(t, .24), .012, 4, 'void'); b.rod(c, [.62, .8, 5.55], .035, 8, 'trim'); }
    b.box(.62, .72, 4.72, .3, .3, .3, 'trim', .03, 1); b.box(.62, .93, 4.75, .5, .12, .5, 'trim', .05, 2); b.box(.62, 1.35, 4.5, .5, .8, .12, 'trim', .05, 2); b.box(.62, 1.84, 4.48, .28, .2, .09, 'trim', .04, 2);
    b.box(.8, 1.25, 4.28, .78, 1.6, .04, 'steel', .015, 1); b.box(.8, 1.7, 4.255, .66, .6, .01, 'trim'); b.rod([.41, F0, 4.28], [.41, C, 4.28], .02, 8, 'yellow');
    b.box(-.12, .95, 5.3, .24, 1.0, .28, 'steel', .02, 1); b.box(-.12, 1.47, 5.3, .2, .06, .22, 'blue', .015, 1);
    b.box(0, 2.66, 5.72, 2.3, .3, .36, 'trim', .04, 1); b.box(0, 2.66, 5.52, .8, .12, .02, 'led');
    // the cut itself: bright torn metal round a dark core
    const cap = (z0, z1, y0, y1, sf, d = 0) => { for (const s of SIDES) q([[s * (.004 + d), y0, z0], [s * (.004 + d), y0, z1], [s * (.004 + d), y1, z1], [s * (.004 + d), y1, z0]], sf, [-s, 0, 0]); };
    const slab = (z0, z1, y0, y1, t = .025) => { cap(z0, z1, y0, y1, 'steel', .004); cap(z0 + t, z1 - t, y0 + t, y1 - t, 'trim'); };
    slab(-5.98, 5.98, C, 3.0); slab(-4.28, -.92, 3.0, 3.18); slab(1.62, 3.18, 3.0, 3.1); slab(-6.0, zStep, .36, F1); slab(zStep, 6.0, .35, F0, .018); slab(-6.03, zR, F1, C); slab(5.92, 6.03, F0, 1.18); slab(5.55, 5.98, 2.5, C);
    for (const [z, y, r] of [[-5.75, 1.0, .13], [-5.72, 1.4, .1], [-5.0, .58, .14], [-4.4, .6, .1], [-3.6, .58, .12]]) for (const s of SIDES) b.lathe([s * .012, y, z], 'x', s > 0 ? [[-.02, 0], [-.02, r], [.02, r]] : [[-.02, r], [.02, r], [.02, 0]], 14, 'steel');
    for (let i = 0; i < 9; i++) { const z = -5.6 + i * 1.32; cap(z, z + .07, C + .03, 2.97, 'alloy', -.002); }
    for (const s of SIDES) for (let i = 0; i < 26; i++) { const h = Math.abs(Math.sin(i * 12.9898 + s) * 43758.5453) % 1, z = -5.9 + i * .465, top = i % 2; b.tri([s * .006, top ? C : fl(z), z], [s * .006, top ? C : fl(z), z + .1 + h * .16], [-s * (.02 + h * .1) + s * .13, top ? C - .06 - h * .14 : fl(z) + .05 + h * .12, z + .06 + h * .1], 'steel'); }   // bent edges
  }

  // The cab of a medium truck: short sloping hood, raked screen, two doors. zf: its nose, zb: its back wall.
  function truckCab(b, q, zf, zb, o = {}) {
    const { hi, md, plate, win, lamp, mirror } = big(b, q), hw = o.hw || 1.1, zs = zf - .95, H = o.H || 2.32, sf = o.surf || 'paint', yh = 1.32;
    const lean = (p) => { const t = clamp((p[1] - 1.35) / (H - 1.35), 0, 1); return [p[0] * (1 - .09 * t), p[1], p[2] > zs - .3 ? p[2] - .42 * t : p[2]]; };
    b.at(lean, () => { b.box(0, (.62 + H) / 2, (zs + zb) / 2 + .02, hw * 2, H - .62, zs - zb + .04, sf, .13, n0(q));
      for (const s of SIDES) { const zd = zs - .55; if (md) plate('x', s, hw, zd, 1.85, .94, .74, 'trim', .06, .006); plate('x', s, hw, zd, 1.85, .84, .64, 'glass', .06, .012); if (hi) { for (const z of [zd + .5, zd - .5]) plate('x', s, hw, z, 1.4, .014, 1.36, 'void', 0, .004); b.box(s * (hw + .012), 1.36, zd - .36, .03, .04, .18, 'trim', .01, 1); } }
      if (md) plate('z', 1, zs + .04, 0, 1.86, 2.0, .82, 'gloss', .12, .006); plate('z', 1, zs + .04, 0, 1.86, 1.88, .72, 'glass', .1, .012); });
    // hood and front fenders, falling and narrowing to the nose
    const nose = p => { const t = clamp((p[2] - zs + .1) / (zf - zs + .1), 0, 1), u = clamp((p[1] - .75) / .6, 0, 1); return [p[0] * (1 - .13 * t * t), p[1] - .24 * t * t * u, p[2]]; };
    b.at(nose, () => { b.box(0, (.62 + yh) / 2, (zf + zs) / 2 - .12, hw * 2 - .02, yh - .62, zf - zs + .24, sf, .13, n0(q)); });
    const hx = hw * .87; plate('z', 1, zf, 0, .92, hw * 1.02, .34, 'void', .05, .004);
    if (md) { for (let i = 0; i < (hi ? 5 : 2); i++) b.box(0, .8 + i * (hi ? .062 : .15), zf + .012, hw * .98, .02, .03, 'chrome'); if (hi) b.box(0, .92, zf + .02, .16, .07, .02, 'chrome', .01, 1); }
    for (const s of SIDES) { lamp(s * (hx - .2), .92, zf + .005, .25, .2, 'core'); if (md) lamp(s * (hx - .02), .92, zf - .02, .06, .18, 'amber'); }
    b.box(0, .56, zf + .06, hw * 1.95, .24, .16, o.bumper || 'chrome', hi ? .05 : 0, 2); if (md) mirror(hw - .04, 1.82, zs - .02, .4);
    if (hi) { for (const s of SIDES) { b.box(s * (hw - .1), .5, zs - .55, .22, .06, .7, 'steel', .02, 1); b.rod([s * .1, 1.42, zs + .1], [s * .7, 1.62, zs + .02], .011, 4, 'void'); } for (let i = -2; i <= 2; i++) b.box(i * .3, H + .015, zs - .5, .1, .035, .05, 'amber', .01, 1); }
    b.box(0, .5, (zf + zb) / 2 - .1, hw * 1.5, .24, zf - zb - .2, 'floor');
  }
  function truck(b, q) {   // a box truck, 8.2 m
    const { hi, md, plate, axle, lamp } = big(b, q), zf = 4.1, zb = 1.95, bw = 1.2, z0 = -4.05, z1 = 1.82, y0 = .98, y1 = 3.42;
    truckCab(b, q, zf, zb);
    b.box(0, (y0 + y1) / 2, (z0 + z1) / 2, bw * 2, y1 - y0, z1 - z0, 'paint2', .05, q > 2 ? 2 : n0(q));
    if (md) {
      for (const s of SIDES) { for (const y of [y0 + .04, y1 - .04]) b.box(s * (bw + .004), y, (z0 + z1) / 2, .03, .09, z1 - z0 + .01, 'steel'); for (const z of [z0 + .03, z1 - .03]) b.box(s * (bw + .002), (y0 + y1) / 2, z, .03, y1 - y0, .07, 'steel'); if (hi) for (let i = 1; i < 10; i++) b.box(s * (bw + .002), (y0 + y1) / 2, lerp(z0, z1, i / 10), .01, y1 - y0 - .16, .03, 'paint2'); for (let i = 0; i < 4; i++) plate('x', s, bw, lerp(z0, z1, (i + .5) / 4), y0 + .04, .3, .05, i % 2 ? 'reflect' : 'white', 0, .022); }
      plate('z', -1, -z0, 0, 2.2, 2.16, 2.2, 'steel', .02, .004); if (hi) { for (let i = 1; i < 8; i++) plate('z', -1, -z0, 0, y0 + .12 + i * .28, 2.16, .018, 'trim', 0, .008); b.box(0, 1.25, z0 - .03, .3, .06, .04, 'trim', .01, 1); }
      b.box(0, .84, (z0 + z1) / 2, .9, .2, z1 - z0, 'floor'); b.box(0, .78, z0 - .02, 2.2, .12, .1, 'trim'); for (const s of SIDES) b.box(s * .8, .5, (z0 + z1) / 2 + .7, .5, .42, .9, 'steel', hi ? .08 : 0, 2); b.box(0, .5, z0 + .1, 1.9, .1, .1, 'steel');
      for (const s of SIDES) b.box(s * .9, .42, -3.55, .5, .5, .02, 'rubber');
    }
    for (const s of SIDES) lamp(s * 1.0, .78, z0 - .06, .2, .11, 'tail');
    axle(3.0, .44, 1.1, 'truck'); axle(-2.55, .44, 1.12, 'truck', 1, 0);
    if (md) for (const s of SIDES) { const x = uvOf('plate'); if (s < 0) b.quad([.62, .58, z0 - .06], [.3, .58, z0 - .06], [.3, .73, z0 - .06], [.62, .73, z0 - .06], 'print', x); }
  }
  function flatbed(b, q) {   // a flatbed, 12.4 m: the deck's top is at 1.25
    const { hi, md, axle, lamp } = big(b, q), zf = 6.2, zb = 4.0, z0 = -6.1, z1 = 3.85;
    truckCab(b, q, zf, zb); b.box(0, 1.17, (z0 + z1) / 2, 2.5, .16, z1 - z0, 'steel', hi ? .02 : 0, 1);
    for (const s of SIDES) { b.box(s * 1.245, 1.16, (z0 + z1) / 2, .04, .12, z1 - z0, 'orange'); b.box(s * .45, .92, (z0 + z1) / 2, .12, .34, z1 - z0, 'floor'); if (md) for (let i = 0; i < 8; i++) b.box(s * 1.25, 1.02, lerp(z0 + .5, z1 - .5, i / 7), .04, .1, .12, 'steel'); lamp(s * 1.0, .95, z0 - .02, .3, .12, 'tail'); }
    b.box(0, 1.95, z1 + .03, 2.3, 1.5, .08, 'steel', hi ? .02 : 0, 1); if (hi) for (let i = 0; i < 24; i++) b.box(0, 1.255, z0 + .2 + i * .41, 2.44, .012, .02, 'floor');
    axle(4.95, .5, 1.1); axle(-3.6, .5, 1.12, 'truck', 1, 0); axle(-4.75, .5, 1.12, 'truck', 1, 0);
  }
  // The tractor, 9.6 (bumper) back to 5.9: a long hood between round fenders, a raked screen, and a cab that runs
  // up over the sleeper in one curve to the height of the trailer.
  function tractor(b, q) {
    const { hi, md, plate, lamp } = big(b, q), zw = 8.5, r = .5;
    // cab: rows up the shape, each a plan outline from the middle of the front round to the back
    const front = [[.72, 7.98], [1.7, 8.0], [1.92, 7.97], [2.3, 7.75], [2.72, 7.46], [2.95, 7.27], [3.25, 6.98], [3.55, 6.64], [3.78, 6.3], [3.9, 6.02]], wide = [[.72, 1.08], [1.7, 1.12], [2.0, 1.115], [2.72, 1.06], [3.2, 1.07], [3.6, 1.05], [3.8, .99], [3.9, .86]];
    const ys = hi ? [.72, 1.05, 1.4, 1.75, 1.9, 1.98, 2.15, 2.35, 2.55, 2.66, 2.72, 2.8, 2.95, 3.1, 3.25, 3.4, 3.55, 3.68, 3.78, 3.86, 3.9] : md ? [.72, 1.9, 1.98, 2.66, 2.8, 3.25, 3.68, 3.9] : [.72, 1.98, 2.66, 3.4, 3.9], zb = 5.92;
    const plan = y => { const z = curve(front, y), w = curve(wide, y), n = hi ? 5 : 2, o = [[0, y, z]]; if (hi) o.push([w * .3, y, z - .012], [w * .58, y, z - .05]); o.push([w * .8, y, z - .12]); for (let i = 1; i <= n; i++) { const a = i / n * PI / 2; o.push([w * .8 + w * .2 * Math.sin(a), y, z - .12 - .3 * (1 - Math.cos(a))]); } const zA = z - .47, zD = Math.min(6.95, zA - .02); o.push([w, y, zA], [w, y, Math.min(7.0, zA - .01)], [w, y, zD - .05], [w, y, zb]); return o.map(p => [p[0], p[1], Math.max(p[2], zb)]); };
    const cab = ys.map(plan), nc = cab[0].length, nF = hi ? 4 : 2, isWin = i => ys[i] > 1.97 && ys[i + 1] < 2.67;
    b.grid(cab, (i, j) => isWin(i) ? j < nF ? 'glass' : j < nc - 4 ? hi && j === nF ? 'gloss' : 'paint' : j === nc - 4 ? 'glass' : j === nc - 3 ? 'gloss' : 'paint' : md && ys[i] > 1.89 && ys[i + 1] < 1.99 && j < nF ? 'gloss' : 'paint', 'out');
    { const top = cab[cab.length - 1]; for (let j = 0; j < nc - 1; j++) for (const s of SIDES) { const p = [s * top[j][0], top[j][1], top[j][2]], d = [s * top[j + 1][0], top[j + 1][1], top[j + 1][2]], c = [0, 3.93, 6.0]; s > 0 ? b.tri(c, p, d, 'paint') : b.tri(c, d, p, 'paint'); } b.face([cab.map(r => r[nc - 1]), cab.map(r => [-r[nc - 1][0], r[nc - 1][1], r[nc - 1][2]])], 'trim', [0, 0, -1]); }
    // hood: arched sections that fall and narrow to the grille
    const hood = (hi ? [9.47, 9.44, 9.36, 9.2, 8.95, 8.65, 8.3, 7.95] : md ? [9.47, 9.3, 8.8, 7.95] : [9.47, 8.9, 7.95]).map(z => { const u = clamp((9.47 - z) / 1.52, 0, 1), e = Math.sqrt(1 - (1 - Math.min(1, u * 9)) ** 2), w = lerp(.68, .98, Math.pow(u, .6)) - .06 * (1 - e), y = lerp(1.5, 1.88, Math.pow(u, .75)) - .07 * (1 - e), rr = lerp(.2, .34, u), n = hi ? 6 : 2, o = [[0, y + .045, z], [(w - rr) * .55, y + .035, z]]; for (let i = 0; i <= n; i++) { const a = i / n * PI / 2; o.push([w - rr + rr * Math.sin(a), y - rr + rr * Math.cos(a), z]); } o.push([w + .02, .72, z]); return o; });
    b.grid(hood, 'paint', 'out'); b.face([hood[0], hood[0].map(p => [0, p[1], p[2]])], 'paint', [0, 0, 1]); b.face([hood[0].map(p => [-p[0], p[1], p[2]]), hood[0].map(p => [0, p[1], p[2]])], 'paint', [0, 0, 1]);
    if (hi) for (const s of SIDES) { b.box(s * .985, 1.42, 8.02, .02, .8, .014, 'void'); b.at(p => [p[0] + s * (8.62 - p[2]) * .2, p[1], p[2]], () => { for (let i = 0; i < 5; i++) b.box(s * .905, 1.46 - i * .055, 8.62 + i * .015, .02, .02, .42, 'void'); }); }
    // grille: a tall chrome frame full of bars
    plate('z', 1, 9.47, 0, 1.09, 1.08, .68, 'chrome', .12, .008); plate('z', 1, 9.47, 0, 1.09, .98, .58, 'void', .09, .014);
    if (md) { for (let i = 0; i < (hi ? 8 : 4); i++) b.box(0, .85 + i * (hi ? .069 : .15), 9.492, .97, hi ? .022 : .03, .02, 'chrome'); if (hi) { for (const x of [-.25, 0, .25]) b.box(x, 1.09, 9.488, .012, .56, .014, 'trim'); b.box(0, 1.47, 9.488, .2, .05, .02, 'chrome', .01, 1); } }
    for (const s of SIDES) {
      // fender: an arc over the wheel that runs forward into the headlight pod
      const n = hi ? 16 : md ? 8 : 5, R = r + .15, A = []; for (let i = 0; i <= n; i++) { const t = lerp(-.05, PI + .12, i / n), c = Math.cos(t), k = Math.sin(t), z = zw + c * R * 1.04, y = r + Math.max(-.12, k) * R, q2 = f => [zw + c * R * 1.04 * f, r + Math.max(-.12, k) * R * f]; void z; void y; A.push([[.86, 1], [1.12, 1], [1.2, .965], [1.225, .9], [1.215, .84]].map(([x, f]) => { const [zz, yy] = q2(f); return [s * x, yy + (x < 1 ? .05 : 0), zz]; })); }
      b.face(A, 'paint', [s * 1.0, r, zw], true); b.face(A, 'paint', [s * 1.0, 9, zw], true);
      b.box(s * .93, .92, 9.24, .58, .52, .46, 'paint', hi ? .13 : md ? .08 : 0, hi ? 3 : 1); b.box(s * .93, .66, 9.17, .54, .3, .4, 'paint', hi ? .05 : 0, 1);
      b.face([[[s * .9, .72, zw - .3], [s * .9, 1.2, zw - .3]], [[s * .9, .72, 9.1], [s * .9, 1.2, 9.1]]], 'floor', [s, 0, 0]);
      if (hi) { b.box(s * .95, .97, 9.462, .4, .24, .03, 'trim', .05, 3); b.box(s * .95, .97, 9.474, .36, .2, .02, 'head', .045, 3); for (const x of [.86, 1.04]) b.lathe([s * x, .985, 9.48], 'z', [[0, .072], [.012, .07], [.004, .055], [.012, .02], [.013, 0]], 14, i => i < 1 ? 'chrome' : 'core'); b.box(s * .95, .85, 9.49, .32, .018, .01, 'core'); b.box(s * 1.21, .97, 9.3, .03, .1, .16, 'amber', .01, 1); }
      else { b.box(s * .95, .97, 9.475, .36, .2, .02, 'core'); }
      wheel(b, s * 1.05, zw, r, .3, q, 'truck');
      // step and tank fairing down the side, tanks behind it, stacks at the cab's back corners
      b.cyl([s * .92, .66, 6.1], 'z', .33, 1.45, hi ? 20 : md ? 10 : 6, 'alloy');
      if (md) { for (const z of [6.35, 7.25]) b.lathe([s * .92, .66, z], 'z', [[0, .335], [.05, .335]], hi ? 20 : 10, 'steel'); for (const y of [.5, .82]) b.box(s * 1.16, y, 7.0, .2, .035, .62, 'steel', hi ? .01 : 0, 1); }
      b.box(s * .98, .58, 7.68, .3, .34, .28, 'trim', hi ? .04 : 0, 1);
      b.lathe([s * 1.02, .9, 5.72], 'y', [[0, .075], [.7, .075], [.72, .105], [1.95, .105], [1.97, .075], [3.12, .075], [3.12, .062], [3.0, .06]], hi ? 14 : 6, i => i === 2 && md ? 'steel' : 'chrome');
      if (md) { plate('x', s, 1.108, 6.42, 2.32, .52, .46, 'gloss', .1, .004); plate('x', s, 1.108, 6.42, 2.32, .44, .38, 'glass', .08, .008); }
      if (hi) {
        for (const z of [7.56, 6.97]) b.box(s * 1.114, 1.44, z, .012, 1.05, .014, 'void'); b.box(s * 1.116, .92, 7.265, .012, .014, .59, 'void'); b.box(s * 1.13, 1.72, 7.1, .035, .035, .18, 'chrome', .012, 1); b.rod([s * 1.17, 1.05, 6.86], [s * 1.17, 2.3, 6.86], .017, 6, 'chrome'); for (const y of [1.05, 2.3]) b.rod([s * 1.1, y, 6.86], [s * 1.17, y, 6.86], .014, 5, 'chrome');
        for (const z of [6.68, 6.12]) b.box(s * 1.114, 1.25, z, .01, .5, .012, 'void'); for (const y of [1.0, 1.5]) b.box(s * 1.114, y, 6.4, .01, .012, .56, 'void');   // the locker under the bunk
      }
      if (md) { b.box(s * 1.34, 2.22, 7.72, .2, .6, .1, 'paint', hi ? .045 : 0, 2); b.box(s * 1.34, 2.3, 7.667, .16, .36, .01, 'chrome'); b.box(s * 1.34, 1.99, 7.667, .15, .13, .01, 'chrome'); for (const y of [2.02, 2.44]) b.rod([s * 1.08, y, 7.6], [s * 1.3, y, 7.72], .016, 5, 'trim'); }
      if (hi) b.rod([s * .16, 1.96, 7.99], [s * .72, 2.12, 7.86], .011, 4, 'void');
    }
    // bumper, visor, roof lamps, frame
    b.at(p => [p[0], p[1], p[2] - .13 * (p[0] / 1.2) ** 2], () => { const m = hi ? 8 : 2; for (const [y, h, d, sf] of [[.5, .3, .2, 'chrome'], [.31, .09, .14, 'trim']]) { const S = []; for (let i = 0; i <= m; i++) { const x = lerp(-1.2, 1.2, i / m); S.push([[x, y - h / 2, 9.4], [x, y - h / 2, 9.5 + d / 2 - .03], [x, y - h / 2 + .05, 9.5 + d / 2], [x, y + h / 2 - .05, 9.5 + d / 2], [x, y + h / 2, 9.5 + d / 2 - .03], [x, y + h / 2, 9.4]]); } b.face(S, sf, [0, .4, 9.3].map((v, k) => k === 1 ? y : v), true); b.face(S.map(r => r.slice().reverse()), sf, [0, y, 99], true); } if (md) { plate('z', 1, 9.6, 0, .5, .62, .12, 'void', .03, .004); for (const s of SIDES) lamp(s * .86, .5, 9.605, .18, .09, 'core', .02); } });
    if (md) { const u = uvOf('plate'); b.quad([-.155, .43, 9.612], [.155, .43, 9.612], [.155, .585, 9.612], [-.155, .585, 9.612], 'print', u); }
    if (md) { b.face([[[-1.0, 2.7, 7.4], [-1.0, 2.63, 7.74]], [[0, 2.76, 7.48], [0, 2.7, 7.84]], [[1.0, 2.7, 7.4], [1.0, 2.63, 7.74]]], 'gloss', [0, 1, .2]); b.face([[[-1.0, 2.69, 7.4], [-1.0, 2.62, 7.74]], [[0, 2.75, 7.48], [0, 2.69, 7.84]], [[1.0, 2.69, 7.4], [1.0, 2.62, 7.74]]], 'trim', [0, -1, -.2]); for (let i = -2; i <= 2; i++) b.box(i * .36, 2.86 - Math.abs(i) * .005, 7.37 - i * i * .02, .12, .045, .08, 'amber', hi ? .014 : 0, 1); }
    b.box(0, .78, 6.3, 1.0, .3, 6.2, 'floor'); b.box(0, 1.06, 5.1, 1.0, .08, 1.0, 'floor'); if (md) for (const s of SIDES) b.box(s * .95, .5, 3.85, .56, .62, .02, 'rubber');
  }
  function semi(b, q) {   // a conventional tractor and a 53 ft trailer, 19.3 m
    const { hi, md, plate, text, axle, lamp } = big(b, q), z0 = -9.65, z1 = 5.6;
    tractor(b, q);
    b.box(0, 2.62, (z0 + z1) / 2, 2.58, 2.86, z1 - z0, 'paint2', .04, q > 2 ? 2 : n0(q)); b.box(0, 1.05, (z0 + z1) / 2, 1.0, .25, z1 - z0 - .4, 'floor');
    if (md) for (const s of SIDES) { for (const y of [1.24, 4.0]) b.box(s * 1.292, y, (z0 + z1) / 2, .02, .1, z1 - z0, 'steel'); if (hi) for (let i = 1; i < 26; i++) b.box(s * 1.29, 2.62, lerp(z0, z1, i / 26), .012, 2.6, .035, 'paint2'); for (let i = 0; i < 9; i++) plate('x', s, 1.3, lerp(z0 + .6, z1 - .6, i / 8), 1.24, .4, .05, i % 2 ? 'reflect' : 'white', 0, .006); b.box(s * .95, .8, 2.6, .1, .85, .12, 'steel'); }
    if (md) { plate('z', -1, -z0, 0, 2.62, .03, 2.7, 'void', 0, .004); for (const x of [-.9, -.35, .35, .9]) b.rod([x, 1.25, z0 - .03], [x, 4.0, z0 - .03], .018, 5, 'steel'); b.box(0, .55, z0 + .1, 2.3, .1, .1, 'steel'); }
    for (const s of SIDES) lamp(s * 1.0, 1.08, z0 - .02, .34, .12, 'tail');
    for (const z of [5.75, 4.5, -7.9, -9.1]) axle(z, .5, 1.24, 'truck', 1, 0); if (md) text('plate', 'z', -1, -z0, .62, 1.3, .31, .155, 'print', .03);
  }
  function ambulance(b, q) {   // a van cab with a square body behind, 6.8 m
    const { hi, md, plate, win, text, axle, lamp, bar } = big(b, q), hw = 1.18, z0 = -3.4, z1 = 1.15, y0 = .55, y1 = 2.82;
    truckCab(b, q, 3.4, 1.05, { hw: 1.02, H: 2.18, bumper: 'chrome' });
    b.box(0, (y0 + y1) / 2, (z0 + z1) / 2, hw * 2, y1 - y0, z1 - z0, 'paint', .08, q > 2 ? 2 : n0(q));
    for (const s of SIDES) {
      plate('x', s, hw, (z0 + z1) / 2, 1.2, z1 - z0 - .1, .3, 'orange', 0, .003); if (md) { plate('x', s, hw, (z0 + z1) / 2, 1.42, z1 - z0 - .1, .05, 'orange', 0, .003); text('ambulance', 'x', s, hw, -1.0, 2.32, 2.0, .32); text('star', 'x', s, hw, -2.75, 2.3, .52, .52); }
      if (hi) { for (const [z, w, h, y] of [[.62, .8, 1.9, 1.72], [-.75, .9, .8, 1.05], [-2.9, .7, 1.9, 1.72]]) { for (const e of [-1, 1]) plate('x', s, hw, z + e * w / 2, y, .012, h, 'void', 0, .006); plate('x', s, hw, z, y + h / 2, w, .012, 'void', 0, .006); plate('x', s, hw, z, y - h / 2, w, .012, 'void', 0, .006); b.box(s * (hw + .015), y - .05, z - w / 2 + .1, .03, .12, .05, 'chrome', .01, 1); } }
      if (md) win('x', s, hw, .62, 2.12, .5, .42); lamp(s * .95, 1.02, z0 - .01, .16, .32, 'tail'); lamp(s * .95, 2.62, z0 - .01, .24, .14, 'beaconR'); if (md) { for (const z of [z0 + .3, z1 - .3]) plate('x', s, hw, z, 2.66, .26, .14, 'beaconR', .02, .014); lamp(s * .95, .78, z0 - .01, .16, .1, 'back'); }
      if (md) win('z', -1, -z0, s * .45, 2.05, .55, .5);
    }
    plate('z', 1, z1, 0, 2.55, 1.9, .2, 'white', .02, .004); if (md) { for (let i = 0; i < 5; i++) plate('z', 1, z1, -.8 + i * .4, 2.62, .26, .13, i % 2 ? 'white' : 'beaconR', .02, .012); plate('z', -1, -z0, 0, 1.3, .02, 1.9 - .1, 'void', 0, .008); text('ambulance', 'z', -1, -z0, 0, 2.62, 1.3, .2); text('plate', 'z', -1, -z0, -.6, .72, .31, .155, 'print', .02); }
    bar(2.24, 2.0, 1.5); b.box(0, .5, z0 - .1, 2.1, .1, .28, 'steel', hi ? .02 : 0, 1);
    axle(2.55, .39, 1.02, 'steel'); axle(-1.95, .39, 1.16, 'steel', 1);
  }
  function fire(b, q) {   // a pumper: flat crew cab, compartments behind roll-up doors, ladders, hose bed; 9.6 m
    const { hi, md, plate, win, text, axle, lamp, bar, mirror } = big(b, q), hw = 1.24, zf = 4.75, zc = 1.65, z0 = -4.75;
    b.at(p => { const t = clamp((p[1] - 1.5) / 1.4, 0, 1); return [p[0], p[1], p[2] > zf - .4 ? p[2] - .1 * t : p[2]]; }, () => {
      b.box(0, 1.76, (zf + zc) / 2, hw * 2, 2.36, zf - zc, k => k === 3 ? 'white' : 'paint', .12, n0(q));
      plate('z', 1, zf, 0, 2.12, 2.24, .96, 'gloss', .1, .004); for (const s of SIDES) win('z', 1, zf + .003, s * .53, 2.12, 1.0, .82); });
    b.box(0, 1.56, (zc + z0) / 2 - .02, hw * 2, 1.96, zc - z0, 'paint', .04, q > 2 ? 2 : n0(q));
    for (const s of SIDES) {
      plate('x', s, hw, 0, 1.12, zf - z0 - .3, .16, 'white', 0, .003);
      for (const z of [3.75, 2.35]) { win('x', s, hw, z, 2.12, .78, .74); if (hi) { for (const e of [-.5, .5]) plate('x', s, hw, z + e, 1.75, .014, 2.0, 'void', 0, .005); b.box(s * (hw + .02), 1.63, z - .36, .03, .05, .2, 'chrome', .01, 1); b.rod([s * (hw + .05), 1.2, z + .56], [s * (hw + .05), 2.2, z + .56], .014, 5, 'chrome'); } }
      plate('x', s, hw, 1.15, 1.55, .8, 1.7, 'steel', .02, .005);   // the pump panel: gauges, inlets
      if (hi) { for (let i = 0; i < 6; i++) b.cyl([s * (hw + (s > 0 ? 0 : .03)), 1.95 + (i % 2) * .2, 1.4 - Math.floor(i / 2) * .24], 'x', .055, .03, 12, 'chrome', 'white'); for (const y of [1.0, 1.35]) b.cyl([s > 0 ? hw : -hw - .14, y, 1.15 + (y > 1.2 ? .18 : -.1)], 'x', .09, .14, 12, 'chrome', 'trim'); }
      for (let i = 0; i < 4; i++) { const z = [.05, -1.15, -2.95, -4.15][i], w = 1.02, h = i === 2 ? 0 : 1.5; if (!h) continue; plate('x', s, hw, z, 1.72, w, h, 'steel', .02, .006); if (md) for (let k = 1; k < (hi ? 11 : 4); k++) plate('x', s, hw, z, .97 + k * h / (hi ? 11 : 4), w - .04, .014, 'trim', 0, .01); }
      plate('x', s, hw, -2.75, 2.1, 1.3, .74, 'steel', .02, .006); if (md) text('fdny', 'x', s, hw, 3.72, 1.4, .66, .25, 'decal', .009);
      lamp(s * .92, .98, zf + .01, .42, .2, 'core'); if (md) { lamp(s * .92, 1.24, zf + .01, .42, .15, 'beaconR'); lamp(s * 1.05, 1.1, z0 - .02, .16, .46, 'tail'); lamp(s * 1.05, 2.45, z0 - .02, .2, .2, 'beaconR'); }
    }
    plate('z', 1, zf, 0, 1.12, 1.2, .56, 'void', .04, .004); if (md) for (let i = 0; i < 6; i++) b.box(0, .9 + i * .09, zf + .014, 1.16, .03, .03, 'chrome');
    b.box(0, .62, zf + .22, hw * 2, .32, .5, 'chrome', hi ? .06 : 0, 2); if (hi) { b.box(0, .8, zf + .25, 1.6, .02, .4, 'steel'); b.cyl([.75, .74, zf + .47], 'z', .1, .06, 14, 'trim'); }
    plate('z', -1, -z0, 0, 1.6, 2.1, 1.6, 'steel', .02, .026); if (md) { const u = uvOf('chevron'); for (const s of SIDES) { const x0 = s > 0 ? 1.0 : -.55, x1 = s > 0 ? .55 : -1.0; b.quad([x0, .85, z0 - (hi ? .034 : .075)], [x1, .85, z0 - (hi ? .034 : .075)], [x1, 2.3, z0 - (hi ? .034 : .075)], [x0, 2.3, z0 - (hi ? .034 : .075)], 'print', u); } b.box(0, .6, z0 - .18, 2.3, .1, .4, 'steel', hi ? .02 : 0, 1); }
    // hose bed, ladders on the rack
    b.box(0, 2.58, -1.6, 1.7, .16, 5.6, 'hose', hi ? .05 : 0, 1); if (hi) for (let i = 0; i < 7; i++) b.box(-.72 + i * .24, 2.68, -1.7, .16, .09, 5.2, i % 2 ? 'hose' : 'white', .04, 1);
    for (const s of SIDES) { b.box(s * 1.06, 2.66, -1.6, .08, .3, 5.9, 'paint'); for (const e of [-.2, .2]) b.rod([s * .72 + e, 2.98, z0 + .2], [s * .72 + e, 3.02, 1.5], .028, md ? 6 : 4, 'alloy'); if (md) for (let i = 0; i < (hi ? 18 : 8); i++) { const z = lerp(z0 + .4, 1.3, i / (hi ? 17 : 7)); b.rod([s * .72 - .2, 3.0, z], [s * .72 + .2, 3.0, z], .017, 5, 'alloy'); } for (const z of [-3.6, .4]) b.box(s * .72, 2.86, z, .5, .24, .05, 'steel'); }
    bar(2.98, 4.15, 1.9, .34); if (md) mirror(hw - .02, 2.1, zf + .05, .46);
    axle(3.0 + .02, .52, hw); axle(-2.95, .52, hw, 'truck', 1); b.box(0, .62, 0, 1.9, .3, zf - z0 - .4, 'floor');
    if (md) text('plate', 'z', -1, -z0, 0, .95, .31, .155, 'print', .04);
  }
  function armored(b, q) {   // a police rescue truck: slab plates, small thick windows, big wheels; 6.0 m
    const { hi, md, plate, win, text, axle, lamp } = big(b, q), hw = 1.19, zf = 3.05;
    b.at(p => { const t = clamp((p[1] - 1.9) / .85, 0, 1); return [p[0] * (1 - .12 * t), p[1], p[2] > 1.3 ? p[2] - .32 * t : p[2]]; }, () => {
      b.box(0, 1.72, -.55, hw * 2, 2.06, 4.5, 'paint', .07, q > 2 ? 1 : n0(q));
      for (const s of SIDES) { for (const [z, w] of [[1.05, .72], [-.3, .42], [-1.3, .42]]) { if (md) plate('x', s, hw, z, 2.2, w + .16, .56, 'paint', .03, .02); win('x', s, hw + .018, z, 2.2, w, .4, 'glass', .03); } if (hi) { for (const z of [1.52, .5]) plate('x', s, hw, z, 1.72, .016, 1.75, 'void', 0, .004); for (const z of [.62, -2.5]) b.box(s * (hw + .03), 1.6, z, .05, .05, .2, 'steel', .01, 1); for (const z of [-.3, -1.3]) b.cyl([s > 0 ? hw * .98 : -hw * .98 - .06, 1.72, z], 'x', .055, .06, 10, 'steel', 'void'); b.rod([s * (hw + .07), 1.55, 1.3], [s * (hw + .07), 1.55, -2.5], .018, 5, 'steel'); } }
      for (const s of SIDES) win('z', 1, 1.7, s * .54, 2.26, .92, .46, 'glass', .03); });
    b.at(p => { const t = clamp((p[2] - 1.6) / 1.45, 0, 1), u = clamp((p[1] - .8) / .8, 0, 1); return [p[0] * (1 - .08 * t), p[1] - .22 * t * u, p[2]]; }, () => b.box(0, 1.15, 2.3, hw * 2 - .04, .98, 1.5, 'paint', .07, q > 2 ? 1 : n0(q)));
    plate('z', 1, zf, 0, 1.05, 1.1, .4, 'void', .02, .004); if (md) for (let i = 0; i < 5; i++) b.box(0, .9 + i * .08, zf + .012, 1.08, .022, .03, 'trim');
    b.box(0, .68, zf + .14, 2.25, .3, .24, 'trim', hi ? .03 : 0, 1); if (md) for (const s of SIDES) { b.box(s * .55, .95, zf + .2, .07, .6, .07, 'trim'); b.rod([s * .55, 1.2, zf + .2], [0, 1.2, zf + .2], .03, 6, 'trim'); }
    for (const s of SIDES) { lamp(s * .84, 1.08, zf + .005, .24, .2, 'core'); lamp(s * .95, 1.0, -2.82, .14, .26, 'tail'); b.box(s * (hw + .06), .72, .1, .3, .06, 2.1, 'steel', hi ? .02 : 0, 1); }
    b.lathe([0, 2.74, -.8], 'y', [[0, .52], [.26, .5], [.3, .42], [.3, 0]], hi ? 20 : 8, 'paint'); if (hi) { b.box(0, 3.1, -.62, .9, .16, .04, 'paint', .01, 1); plate('z', -1, 2.8, 0, 1.6, .95, 1.5, 'trim', .03, .004); plate('z', -1, 2.8, 0, 1.6, .9, 1.45, 'paint', .03, .012); win('z', -1, 2.82, 0, 2.1, .42, .26, 'glass', .02); }
    if (md) text('plate', 'z', -1, 2.8, -.7, 1.0, .31, .155, 'print', .02);
    b.box(0, .62, 0, 1.7, .3, 5.2, 'floor'); axle(1.95, .52, hw + .02); axle(-1.65, .52, hw + .02);
  }

  // ---------------------------------------------------------------- a 1941 saloon: separate fenders, tall hood, split screen, chrome
  const OLD = { L: 4.95, W: 1.86, H: 1.72, wb: 3.02, ax: 0, r: .385, yb: .34 };
  function old(b, q) {
    const hi = q > 2, md = q > 1, c = OLD, za = c.wb / 2, na = hi ? 9 : md ? 5 : 3, both = f => SIDES.forEach(f);
    // half cross-sections: from the centre line over the top and down the side. e: how square the shoulder is
    const sec = (z, w, yT, yB, e = 2.6, n = na, x0 = 0) => { const o = []; for (let i = 0; i <= n; i++) { const a = i / n * PI / 2, k = 2 / e; o.push([x0 + w * Math.pow(Math.sin(a), k), yB + (yT - yB) * Math.pow(Math.cos(a), k) * 1, z]); } return o; };
    const loft = (st, surf, n) => b.grid(st.map(s => sec(s[0], s[1], s[2], s[3], s[4], n)), surf, 'out');
    // tub and boot, then the hood, narrowing to a prow
    const tub = [[-2.3, .3, .74, .5, 2.2], [-2.24, .56, .95, .42, 2.4], [-2.05, .68, 1.08, .38, 2.7], [-1.7, .75, 1.14, .36, 3], [-1.2, .8, 1.17, .35, 3.4], [-.3, .82, 1.18, .34, 3.6], [.55, .8, 1.17, .34, 3.4], [.72, .78, 1.165, .34, 3.2]];
    const hood = [[.72, .76, 1.17, .42, 2.9], [1.1, .69, 1.155, .45, 2.7], [1.5, .59, 1.13, .48, 2.5], [1.85, .47, 1.09, .5, 2.4], [2.1, .35, 1.03, .52, 2.4], [2.2, .27, .97, .55, 2.4]];
    loft(md ? tub : [tub[0], tub[2], tub[4], tub[7]], 'paint'); loft(md ? hood : [hood[0], hood[3], hood[5]], 'paint');
    { const f = sec(2.2, .27, .97, .55, 2.4), m = [0, .75, 2.203]; for (let i = 0; i < f.length - 1; i++) { b.tri(m, f[i + 1], f[i], 'void'); b.tri(m, [-f[i][0], f[i][1], f[i][2]], [-f[i + 1][0], f[i + 1][1], f[i + 1][2]], 'void'); } const t = sec(-2.3, .3, .74, .5, 2.2), k = [0, .6, -2.31]; for (let i = 0; i < t.length - 1; i++) { b.tri(k, t[i], t[i + 1], 'paint'); b.tri(k, [-t[i + 1][0], t[i + 1][1], t[i + 1][2]], [-t[i][0], t[i][1], t[i][2]], 'paint'); } }
    // greenhouse: a rounded turret with small windows in thick pillars
    const belt = 1.12, roof = 1.6, P = [[.7, .34, 'p'], [.56, .24, 'g'], [-.16, -.18, 'p'], [-.28, -.28, 'g'], [-.98, -.86, 'p'], [-1.62, -1.1, '']], Vs = hi ? [0, .16, .4, .65, .88, 1] : [0, .18, .86, 1];
    const uc = []; for (let i = 0; i < P.length - 1; i++) { const n = hi ? 3 : 1; for (let k = 0; k < n; k++) uc.push([lerp(P[i][0], P[i + 1][0], k / n), lerp(P[i][1], P[i + 1][1], k / n), P[i][2]]); } uc.push([P[5][0], P[5][1], '']);
    const G = uc.map(([zb, zr], i) => { const u = i / (uc.length - 1), xb = lerp(.735, .7, u * u), xt = lerp(.55, .5, u * u); return Vs.map(v => [lerp(xb, xt, v) + .07 * v * (1 - v) * 2, lerp(belt, roof - .05 * (2 * u - .8) ** 2, v), lerp(zb, zr, v)]); });
    b.grid(G, (i, j) => uc[i][2] === 'g' && j > 0 && j < Vs.length - 2 ? 'glass' : 'paint', 'out');
    const Ws = hi ? [0, .1, .35, .62, .9, 1] : [0, .12, .9, 1], sw = (e, m, p) => Ws.map(w => { const k = 1 - (1 - w) ** p; return [e[0] * (1 - w), lerp(e[1], m[1], k), lerp(e[2], m[2], k)]; });
    const scr = (ci, bc, hc, flip, w1) => b.grid(Vs.map((v, i) => sw(G[ci][i], [0, lerp(bc[1], hc[1], v), lerp(bc[2], hc[2], v)], 2)), (i, j) => i > 0 && i < Vs.length - 2 && j > 0 && j < w1 ? 'glass' : 'paint', 'out');
    scr(0, [0, 1.17, .82], [0, 1.695, .42], true, Ws.length - 2); scr(G.length - 1, [0, 1.15, -1.78], [0, 1.67, -1.2], false, Ws.length - 1);
    b.grid(uc.map((u, i) => { const k = i / (uc.length - 1); return Ws.map(w => { const e = G[i][Vs.length - 1], s = 1 - (1 - w) ** 2.4; return [e[0] * (1 - w), lerp(e[1], lerp(1.695, 1.67, k) + .035 * Math.sin(PI * k), s), lerp(e[2], lerp(.42, -1.2, k), 1 - (1 - w) ** 2)]; }); }), 'paint', 'out');
    // pontoon fenders over open wheels: a rounded blade along z
    const fender = (z, a, d, top, sm) => both(s => {
      const n = hi ? 16 : md ? 9 : 5, m = hi ? 7 : md ? 4 : 2, R = c.r + .055, rows = [];
      for (let i = 0; i <= n; i++) { const u = i / n, zz = lerp(z + a, z - d, u), y = lerp(sm ? .5 : .42, top, Math.pow(Math.sin(PI * clamp(sm ? Math.pow(u, .7) * .92 + .06 : u * .9 + .08, 0, 1)), .62)), w = .3 * Math.pow(Math.sin(PI * clamp(u * .94 + .045, 0, 1)), .35), dz = Math.abs(zz - z), yb = dz < R ? c.r + Math.sqrt(R * R - dz * dz) : .4, row = [];
        for (let k = 0; k <= m; k++) { const t = -PI / 2 + PI * k / m; row.push([s * (.72 + (Math.sin(t) < 0 ? .25 : 1) * w * .72 * Math.sin(t)), Math.max(yb, y) - (Math.max(yb, y) - yb) * (1 - Math.pow(Math.cos(t), .6)), zz]); } rows.push(row); }
      b.grid(rows, 'paint', s > 0, false);
      const w = []; for (let i = 0; i <= 8; i++) { const t = PI * i / 8; w.push([[s * .9, c.r + Math.sin(t) * R, z + Math.cos(t) * R], [s * .5, c.r + Math.sin(t) * R, z + Math.cos(t) * R], [s * .5, .3, z + Math.cos(t) * R]]); } b.grid(w, 'floor', s > 0, false);
    });
    fender(za, .78, 1.12, .93, 1); fender(-za, .62, .92, .93, 0);
    for (const z of [za, -za]) both(s => wheel(b, s * .78, z, c.r, .18, q, 'old'));
    both(s => {
      b.box(s * .84, .4, -.05, .26, .045, 1.75, 'trim', hi ? .015 : 0, 1);   // running boards
      const hx = .6, hz = 2.12; if (md) { b.lathe([s * hx, .87, hz], 'z', [[-.32, .02], [-.2, .1], [-.02, .135], [.03, .135], [.045, .115], [.06, .07], [.066, 0]], hi ? 20 : 10, i => i < 2 ? 'paint' : i < 4 ? 'chrome' : 'core'); b.lathe([s * .72, .8, -2.2], 'z', [[-.05, 0], [-.04, .045], [.05, .05]], 10, i => i ? 'chrome' : 'tail'); }
      else { b.box(s * hx, .87, hz, .22, .22, .1, 'core'); b.box(s * .72, .8, -2.22, .1, .1, .06, 'tail'); }
      if (hi) { b.rod([s * .795, 1.07, -1.6], [s * .8, 1.07, .7], .011, 5, 'chrome'); b.rod([s * .73, 1.05, .8], [s * .3, .98, 2.14], .011, 5, 'chrome'); for (const z of [-.05, -.93]) { b.box(s * .835, .97, z + .1, .03, .03, .15, 'chrome', .01, 1); } for (const z of [.6, -.21, -1.0]) { let k = 1; while (tub[k][0] < z) k++; const u = (z - tub[k - 1][0]) / (tub[k][0] - tub[k - 1][0]), T0 = tub[k - 1].map((v, i) => lerp(v, tub[k][i], u)), L = [-.006, .006].map(d => sec(z + d, T0[1] + .003, T0[2], T0[3], T0[4]).slice(4).map(v => [s * v[0], v[1], v[2]])); b.grid(L, 'void', s < 0, false); } for (let i = 0; i < 6; i++) b.box(s * lerp(.72, .6, i / 6), .86, .95 + i * .09, .1, .02, .06, 'chrome', 0); b.lathe([s * .87, 1.24, .62], 'z', [[-.02, 0], [-.01, .06], [.02, .06], [.03, 0]], 12, 'chrome'); b.rod([s * .76, 1.13, .62], [s * .86, 1.22, .62], .01, 4, 'chrome'); }
    });
    if (md) { for (let i = -6; i <= 6; i++) { const x = i * .036, h = .4 * Math.sqrt(Math.max(.1, 1 - (i / 8.5) ** 2)); b.box(x, .745, 2.225 - Math.abs(i) * .004, .013, h, .03, 'chrome'); } b.box(0, 1.07, 2.12, .03, .05, .22, 'chrome', hi ? .012 : 0, 1); b.rod([0, 1.17, .815], [0, 1.69, .425], .016, hi ? 6 : 4, 'chrome'); }
    for (const [z, s] of [[2.42, 1], [-2.45, -1]]) { b.at(p => [p[0], p[1], p[2] - s * .16 * (p[0] / .9) ** 2], () => { const n = hi ? 8 : 2; for (let i = 0; i < n; i++) b.box(-.88 + (i + .5) * 1.76 / n, .5, z, 1.76 / n, .15, .05, 'chrome', 0, 1, '01'); if (md) for (const x of [-.38, .38]) b.box(x, .53, z + s * .03, .06, .26, .05, 'chrome', hi ? .02 : 0, 1); }); if (md) for (const x of [-.4, .4]) b.rod([x, .48, z - s * .05], [x, .48, z - s * .4], .02, 4, 'trim'); }
    b.box(0, .4, 0, 1.3, .14, 4.2, 'floor');
    if (md) { const u = uvOf('plate43'); b.quad([.16, .62, -2.44], [-.16, .62, -2.44], [-.16, .77, -2.44], [.16, .77, -2.44], 'print', u); b.quad([-.16, .3, 2.43], [.16, .3, 2.43], [.16, .43, 2.43], [-.16, .43, 2.43], 'print', u); }
    b.part('taxi', () => { b.box(0, 1.8, .1, .5, .16, .16, 'sign', hi ? .03 : 0, 1); if (md) { const u = uvOf('taxi'); b.quad([-.2, 1.74, .184], [.2, 1.74, .184], [.2, 1.86, .184], [-.2, 1.86, .184], 'sign', u); b.quad([.2, 1.74, .016], [-.2, 1.74, .016], [-.2, 1.86, .016], [.2, 1.86, .016], 'sign', u); } });
    b.part('check', () => both(s => { const u = uvOf('check'), x = s * .832; b.quad(...(s > 0 ? [[x, .86, .6], [x, .86, -1.1], [x, .99, -1.1], [x, .99, .6]] : [[x, .86, -1.1], [x, .86, .6], [x, .99, .6], [x, .99, -1.1]]), 'print', u); }));
  }

  // ---------------------------------------------------------------- the catalogue
  // An armoured prisoner transport, 7.7 m: a bluff conventional cab with slit windows and a plated box with chamfered
  // top edges, gun ports and two rear doors (part RL: they stand open on a bare cell with a bench down each side).
  function hauler(b, q) {
    const { hi, md, plate, win, text, axle, lamp, mirror } = big(b, q), hw = 1.13, bw = 1.25, zf = 3.72, zs = 2.52, zb = .86, H = 2.96, z0 = -3.66, z1 = .92, y0 = .92, yc = 2.86, y1 = 3.28, tw = 1.0;
    const Q = (P, sf, to) => b.face([[P[0], P[1]], [P[3], P[2]]], sf, to);
    // cab
    b.at(p => { const t = clamp((p[1] - 1.75) / (H - 1.75), 0, 1); return [p[0] * (1 - .1 * t), p[1], p[2] > zs - .3 ? p[2] - .5 * t : p[2]]; }, () => {
      b.box(0, (.66 + H) / 2, (zs + zb) / 2, hw * 2, H - .66, zs - zb, 'paint', .09, n0(q));
      if (md) plate('z', 1, zs, 0, 2.3, 2.02, .74, 'trim', .06, .01); for (const s of SIDES) plate('z', 1, zs, s * .49, 2.3, .88, .58, 'glass', .05, .018);
      for (const s of SIDES) {
        const zd = zs - .74; if (md) { plate('x', s, hw, zd, 1.66, 1.12, 1.86, 'void', .07, .004); plate('x', s, hw, zd, 1.66, 1.08, 1.82, 'paint', .06, .022); plate('x', s, hw, zd + .06, 2.24, .76, .54, 'trim', .05, .03); } plate('x', s, hw, zd + .06, 2.24, .64, .42, 'glass', .04, .036);
        if (hi) { b.box(s * (hw + .045), 1.72, zd - .38, .04, .05, .2, 'steel', .012, 1); for (const y of [1.05, 2.3]) b.cyl([s * (hw + .035), y, zd + .55], 'y', .025, .16, 8, 'steel'); b.cyl([s > 0 ? hw + .02 : -hw - .05, 1.86, zd + .06], 'x', .06, .03, 12, 'steel', 'void'); for (let i = 0; i < 6; i++) for (const e of [-.49, .49]) b.box(s * (hw + .024), .88 + i * .31, zd + e, .012, .026, .026, 'steel'); }
      }
    });
    // hood, falling to the nose, over a slatted grille
    b.at(p => { const t = clamp((p[2] - zs) / (zf - zs), 0, 1), u = clamp((p[1] - .9) / .8, 0, 1); return [p[0] * (1 - .12 * t * t), p[1] - .22 * t * u - .06 * t * t * u, p[2]]; }, () => {
      b.box(0, 1.24, (zs + zf) / 2 - .1, hw * 2 - .06, 1.02, zf - zs + .2, 'paint', .1, n0(q)); if (md) { b.box(0, 1.765, 3.05, 1.05, .05, .92, 'paint', .02, 1); if (hi) for (let i = 0; i < 5; i++) for (const s of SIDES) b.box(s * .26, 1.795, 2.8 + i * .09, .36, .012, .035, 'void'); }
    });
    plate('z', 1, zf, 0, 1.1, 1.16, .56, 'trim', .07, .01); plate('z', 1, zf, 0, 1.1, 1.02, .44, 'void', .05, .018); if (md) for (let i = 0; i < (hi ? 11 : 6); i++) b.box(-.45 + i * .9 / (hi ? 10 : 5), 1.1, zf + .03, hi ? .035 : .05, .44, .035, 'steel');
    for (const s of SIDES) {
      if (hi) { b.box(s * .79, 1.12, zf - .01, .33, .3, .07, 'trim', .04, 2); b.lathe([s * .79, 1.14, zf + .02], 'z', [[0, .115], [.03, .11], [.012, .085], [.03, .03], [.031, 0]], 18, i => i < 1 ? 'chrome' : 'core'); b.box(s * .79, .985, zf + .03, .22, .025, .02, 'amber'); } else lamp(s * .79, 1.12, zf, .24, .2, 'core');
      // squared-off arches of dark steel over the wheels
      for (const [z, r] of [[2.72, .52], [-1.95, .52], [-3.05, .52]]) if (md) { const x = z > 0 ? hw - .02 : bw - .02, R = r + .12, A = [], n = hi ? 14 : 8; for (let i = 0; i <= n; i++) { const t = lerp(-.05, PI + .05, i / n), c = Math.cos(t) * R, k = Math.sin(t) * R, g = 1.1; A.push([[s * (x + .13), r + k, z + c], [s * (x + .15), r + k * 1.04, z + c * 1.04], [s * (x + .13), r + k * g, z + c * g], [s * x, r + k * 1.16, z + c * 1.16]]); } b.face(A, 'trim', [s * 9, 9, z]); }
      b.box(s * (hw + .02), .5, zs - .74, .26, .07, .95, 'steel', hi ? .02 : 0, 1); b.box(s * (hw - .1), .62, zs - .74, .1, .26, .95, 'trim');
    }
    b.box(0, .72, zf + .14, 2.36, .34, .26, 'trim', hi ? .05 : 0, 2); if (md) { for (const s of SIDES) { b.box(s * .52, 1.02, zf + .22, .08, .78, .08, 'trim', .015, 1); b.box(s * .85, .56, zf + .29, .1, .1, .08, 'steel', .02, 1); } for (const y of [1.0, 1.36]) b.rod([-.86, y, zf + .24], [.86, y, zf + .24], .035, hi ? 8 : 5, 'trim'); }
    if (hi) text('plate', 'z', 1, zf + .27, 0, .73, .31, .155, 'print', .01);
    mirror(hw - .03, 2.12, zs - .06, .44);
    // the box
    const sec = z => [[-bw, y0, z], [-bw, yc, z], [-tw, y1, z], [tw, y1, z], [bw, yc, z], [bw, y0, z]], S0 = sec(z0), S1 = sec(z1); b.face([S0, S1], 'paint', [0, 1, 0]);
    for (let i = 1; i < 5; i++) b.tri(S1[0], S1[i + 1], S1[i], 'paint');
    b.box(0, y0 - .03, (z0 + z1) / 2, bw * 2 + .04, .12, z1 - z0 + .04, 'trim', hi ? .02 : 0, 1);
    for (const s of SIDES) {
      if (md) {
        for (let i = 0; i <= 4; i++) { const z = lerp(z0 + .05, z1 - .05, i / 4); b.box(s * (bw + .014), (y0 + yc) / 2, z, .03, yc - y0, .1, 'paint', hi ? .008 : 0, 1); Q([[s * (bw + .02), yc, z - .05], [s * (bw + .02), yc, z + .05], [s * (tw + .02), y1 + .015, z + .05], [s * (tw + .02), y1 + .015, z - .05]], 'paint', [s, 1, 0]); }
        b.box(s * (bw + .02), 1.36, (z0 + z1) / 2, .04, .1, z1 - z0, 'trim', hi ? .01 : 0, 1);
        for (let i = 0; i < 4; i++) { const z = lerp(z0 + .05, z1 - .05, (i + .5) / 4); if (i % 2) { plate('x', s, bw, z, 2.36, .66, .34, 'trim', .05, .02); plate('x', s, bw, z, 2.36, .54, .22, 'glass', .03, .028); } else { plate('x', s, bw, z, 2.4, .5, .24, 'trim', .02, .008); if (hi) for (let k = 0; k < 4; k++) b.box(s * (bw + .014), 2.32 + k * .055, z, .02, .018, .46, 'steel'); }
          if (hi) b.cyl([s > 0 ? bw : -bw - .04, 1.86, z], 'x', .075, .04, 14, 'steel', 'void'); }
        if (hi) for (let i = 0; i <= 4; i++) for (let k = 0; k < 8; k++) b.box(s * (bw + .032), 1.02 + k * .25, lerp(z0 + .05, z1 - .05, i / 4), .012, .03, .03, 'steel');
        plate('x', s, bw, z0 + .16, 1.14, .16, .07, 'reflect', 0, .03); plate('x', s, bw, z1 - .16, 1.14, .16, .07, 'amber', 0, .03);
      }
      b.box(s * .98, .6, -.45, .46, .46, 1.3, 'trim', hi ? .05 : 0, 2);   // tool lockers between the axles
      if (hi) { b.box(s * 1.215, .62, -.45, .02, .36, 1.16, 'steel', .008, 1); b.box(s * .95, .5, z0 + .03, .5, .5, .02, 'rubber'); }
    }
    if (md) { b.box(0, y1 + .03, -.9, .86, .07, .86, 'paint', .02, 1); if (hi) { b.cyl([-.25, y1 + .06, -.9], 'x', .02, .5, 6, 'steel'); for (const [x, z] of [[.5, .3], [-.5, -2.5]]) { b.box(x, y1 + .05, z, .42, .1, .34, 'trim', .03, 1); for (let i = 0; i < 4; i++) b.box(x, y1 + .105, z - .1 + i * .066, .34, .012, .02, 'void'); } } for (let i = -2; i <= 2; i++) b.box(i * .36, y1 - .02, z1 + .02, .13, .05, .06, 'amber', hi ? .012 : 0, 1); b.box(0, H + .03, 1.5, 1.2, .07, .2, 'trim', .02, 1); }
    // the back: a frame, the two doors in it or swung out from it
    const ow = 1.02, oy = 1.04, ot = 2.92, back = (x0, x1, a, d) => Q([[x0, a, z0], [x1, a, z0], [x1, d, z0], [x0, d, z0]], 'paint', [0, 0, -1]);
    back(-bw, bw, y0, oy); for (const s of SIDES) { back(...(s > 0 ? [ow, bw] : [-bw, -ow]), oy, yc); lamp(s * 1.14, 1.3, z0 - .005, .12, .34, 'tail'); if (md) lamp(s * 1.14, 1.62, z0 - .005, .12, .12, 'amber'); } b.tri([-bw, yc, z0], [-tw, y1, z0], [tw, y1, z0], 'paint'); b.tri([-bw, yc, z0], [tw, y1, z0], [bw, yc, z0], 'paint'); back(-ow, ow, ot - .06, yc);
    const leaf = s => { b.box(s * ow / 2, (oy + ot) / 2, z0 - .03, ow - .012, ot - oy, .07, 'paint', hi ? .015 : 0, 1); if (md) { plate('z', -1, -z0 + .065, s * ow / 2, 2.38, .5, .3, 'trim', .04, .006); plate('z', -1, -z0 + .065, s * ow / 2, 2.38, .38, .19, 'glass', .03, .014); plate('z', 1, z0 + .005, s * ow / 2, 1.98, ow - .16, 1.7, 'steel', .03, .004); b.rod([s * .1, oy + .1, z0 - .1], [s * .1, ot - .1, z0 - .1], .018, 6, 'steel'); b.box(s * .16, 1.7, z0 - .11, .2, .05, .04, 'steel', .01, 1); for (const y of [1.25, 1.98, 2.7]) b.box(s * (ow - .06), y, z0 - .075, .22, .09, .03, 'steel', .01, 1); } };
    b.less('RL', () => { for (const s of SIDES) leaf(s); });
    if (md) b.part('RL', () => {
      const a = 1.95, S = Math.sin(a), K = Math.cos(a), zi = .7, E = [-ow, ow], y9 = ot, y8 = oy - .02;
      for (const s of SIDES) b.at(p => { const dx = p[0] - s * ow, dz = p[2] - z0; return [s * ow + dx * K - s * dz * S, p[1], z0 + s * dx * S + dz * K]; }, () => leaf(s));
      Q([[E[0], y8, z0], [E[1], y8, z0], [E[1], y8, zi], [E[0], y8, zi]], 'steel', [0, 1, 0]); Q([[E[0], y9, z0], [E[1], y9, z0], [E[1], y9, zi], [E[0], y9, zi]], 'steel', [0, -1, 0]); Q([[E[0], y8, zi], [E[1], y8, zi], [E[1], y9, zi], [E[0], y9, zi]], 'steel', [0, 0, -1]);
      for (const s of SIDES) { Q([[s * ow, y8, z0], [s * ow, y8, zi], [s * ow, y9, zi], [s * ow, y9, z0]], 'steel', [-s, 0, 0]); b.box(s * .8, 1.46, -1.5, .4, .07, 4.1, 'trim', .015, 1); for (let i = 0; i < 5; i++) { const z = z0 + .4 + i * .85; b.box(s * .78, 1.24, z, .34, .4, .05, 'trim'); b.rod([s * .98, 1.95, z + .2], [s * .98, 2.12, z + .2], .02, 5, 'yellow'); } b.rod([s * .72, 2.6, z0 + .3], [s * .72, 2.6, zi - .2], .018, 6, 'yellow'); }
      b.box(0, ot - .03, -1.5, .16, .04, 3.4, 'core');
    });
    b.box(0, .74, z0 - .1, 2.3, .16, .24, 'trim', hi ? .03 : 0, 1); if (md) text('plate', 'z', -1, -z0 + .22, .72, .75, .31, .155, 'print', .01);
    b.box(0, .66, 0, 1.5, .3, 7.1, 'floor'); axle(2.72, .52, hw + .04); axle(-1.95, .52, bw, 'truck', 1); axle(-3.05, .52, bw, 'truck', 1);
  }

  // cab: belt, roof, half width and middle of the cabin, for what is seen through the glass
  const SHAPE = {
    bus: { L: 12.1, W: 2.56, H: 3.2, fn: bus, cab: [1.5, 2.6, 1.2, 0], hv: 1, crush: .35 }, truck: { L: 8.2, W: 2.4, H: 3.42, fn: truck, cab: [1.5, 2.2, 1, 2.6], hv: 1, crush: .4 }, flatbed: { L: 12.4, W: 2.5, H: 2.7, fn: flatbed, cab: [1.5, 2.2, 1, 4.7], hv: 1, crush: .4 },
    semi: { L: 19.3, W: 2.6, H: 4.05, fn: semi, cab: [1.95, 2.7, 1.02, 7.35], hv: 1, crush: .4 }, ambulance: { L: 6.8, W: 2.36, H: 2.85, fn: ambulance, cab: [1.5, 2.1, .95, 1.9], hv: 1, crush: .5 }, fire: { L: 9.6, W: 2.48, H: 3.1, fn: fire, cab: [1.7, 2.6, 1.15, 3], hv: 1, crush: .3 },
    hauler: { L: 7.7, W: 2.5, H: 3.35, fn: hauler, cab: [1.95, 2.6, 1.02, 1.7], hv: 1, crush: .3 }, armored: { L: 6.0, W: 2.4, H: 2.8, fn: armored, cab: [1.95, 2.5, 1.05, 1], hv: 1, crush: .3 }, old: { ...OLD, fn: old, cab: [1.2, 1.6, .66, -.2], crush: .8 },
  };
  for (const n in CAR) { const c = CAR[n]; SHAPE[n] = { L: c.L, W: c.W, H: c.H, car: c, cab: [curve(c.top, 0), c.roof, c.W / 2 - .12, (c.gh[0][1] + c.gh[2][1]) / 2], crush: 1 }; SHAPE[n + '+'] = { ...SHAPE[n], car: { ...c, open: 1 } }; }   // (+ the one whose doors can open: it costs half as much again)
  SHAPE['bus+'] = { ...SHAPE.bus, fn: (b, q) => { bus(b, q); busInside(b); } };   // (+ with everything inside it, for cut())
  const NAME = {
    taxi: ['sedan', PART.taxi, '#f2b60f'], police: ['sedan', PART.police, '#eef0f1'], nypd: ['suv', PART.police, '#eef0f1'], minitaxi: ['mini', PART.taxi, '#f2b60f'], nv200: ['mini', PART.taxi, '#f2b60f'], crossover: ['suv', 0],
    suv: ['suv', PART.rails], newsvan: ['van', PART.mast, '#eef0ee'], ems: ['ambulance', 0, '#eceeee'], ambulance: ['ambulance', 0, '#eceeee'], fire: ['fire', 0, '#a81712'], bus: ['bus', 0, '#dfe3e6'], oldtaxi: ['old', PART.taxi | PART.check, '#e8a51c'], hatch: ['compact', 0],
  };
  const kind = n => NAME[n] ? NAME[n][0] : SHAPE[n] ? n : 'sedan', lenOf = n => SHAPE[kind(n)].L;

  const GEO = {};
  function geo(shape, lod) {   // lod 0 close, 1 street, 2 far, 3 (cars only) one of a crowd
    const key = shape + lod; if (GEO[key]) return GEO[key];
    const s = SHAPE[shape], b = mesh(), q = 3 - lod;
    if (s.car) { if (q > 1) carBody(b, s.car, q); else if (q) carFar(b, s.car); else carDot(b, s.car); } else s.fn(b, q);
    const g = b.done(q > 2 ? 40 : q > 1 ? 48 : s.hv ? 30 : 55); g.userData.tris = g.index.count / 3; g.computeBoundingBox(); g.computeBoundingSphere(); return GEO[key] = g;
  }
  // what casts the shadow: one low shape for cars, one for boxes, a metre each way; scaled to each vehicle a little inside its skin
  let SHADE = null;
  function shades() {
    if (SHADE) return SHADE;
    const make = pts => { const b = mesh(), P = pts.map(([z, y, w]) => [w / 2, y, z]); for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; b.quad([-a[0], a[1], a[2]], [a[0], a[1], a[2]], [c[0], c[1], c[2]], [-c[0], c[1], c[2]], 'trim'); } const c = [0, .45, 0]; for (let i = 0; i < P.length; i++) { const a = P[i], d = P[(i + 1) % P.length]; b.tri([.48, c[1], c[2]], d, a, 'trim'); b.tri([-.48, c[1], c[2]], [-a[0], a[1], a[2]], [-d[0], d[1], d[2]], 'trim'); } const g = b.done(1); g.computeBoundingBox(); g.boundingBox.min.y = 0; g.deleteAttribute('uv'); g.deleteAttribute('aSurf'); return g; };
    return SHADE = { car: make([[.48, .04, .8], [.48, .45, .86], [.2, .62, .92], [.03, .96, .66], [-.23, .96, .66], [-.36, .66, .9], [-.48, .64, .84], [-.48, .04, .86]]), box: make([[.49, .04, .97], [.49, .96, .97], [-.49, .96, .97], [-.49, .04, .97]]) };
  }

  // ---------------------------------------------------------------- the one material
  let MATS = null; const MAT_OF = {};
  const glsl = v => { const s = String(+v.toFixed(4)); return /[.e]/.test(s) ? s : s + '.'; };
  function material(place = '') {
    if (MAT_OF[place]) return MAT_OF[place];
    const full = !window.LOOK || LOOK.state.tier === 'full', o = { color: '#ffffff', roughness: .4, metalness: .2, side: T.FrontSide };
    const MAT = MAT_OF[place] = full ? K.mat.physical({ ...o, clearcoat: 1, clearcoatRoughness: .05 }) : K.mat(o);
    MAT.name = 'Vehicles'; MAT.userData.keepEnv = true;
    const N = SURF.length, tab = SURF.map(s => new T.Color(s[1])).map(c => c.setRGB(c.r ** 1.5, c.g ** 1.5, c.b ** 1.5)), U = { uAtlas: { value: atlas(place) } };
    MAT.onBeforeCompile = sh => {
      sh.uniforms.uAtlas = U.uAtlas;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 aSurf; attribute vec4 aFx, aFy, aCab; attribute vec4 aCol2;
        varying vec2 vTx; varying vec3 vP, vEye; flat varying float vSf; flat varying vec4 vFx, vFy, vCab; flat varying vec4 vC2;
        float cHash( vec3 p ) { p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
        float cNoise( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f );
          return mix( mix( mix( cHash( i ), cHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( cHash( i + vec3( 0, 1, 0 ) ), cHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( cHash( i + vec3( 0, 0, 1 ) ), cHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( cHash( i + vec3( 0, 1, 1 ) ), cHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
        // a crash: one end shortened and buckled, the roof pushed down, panels folded along creases
        vec3 cCrash( vec3 p, float w, float seed, float crush, float belt ) {
          if ( crush < .6 ) w *= .45; vec3 s = vec3( seed * 7.3, seed * 3.1, seed * 5.7 ); float e = seed > .5 ? 1. : -1.;
          float a = cNoise( p * 1.7 + s ), b = cNoise( p * 4.6 + s.zxy ), r = 1. - abs( 2. * cNoise( p * vec3( 2.6, 3.4, 2.6 ) + s.yzx ) - 1. );
          float end = smoothstep( .8, 2.6, p.z * e + ( p.x * ( fract( seed * 9. ) - .5 ) ) );
          p.z -= e * end * w * crush * ( .35 + .55 * a );
          p.y += end * w * crush * smoothstep( .45, .95, p.y ) * ( .3 * r - .1 );
          float up = max( 0., p.y - belt ); p.y -= up * w * ( .35 + .55 * a ) * ( crush > .7 ? 1. : crush * .7 );
          p.x += up * w * ( fract( seed * 5. ) - .5 ) * .5 * crush;
          float side = smoothstep( .3, .8, abs( p.x ) );
          p.x -= sign( p.x ) * side * w * ( .2 * a * a + .1 * r * b );
          p.y -= w * ( .1 * r * smoothstep( .5, 1., p.y ) + .05 * ( b - .5 ) );
          p.z += w * .06 * ( b - .5 ); return p; }`)
        .replace('#include <beginnormal_vertex>', `
        vec3 cPos = position, cNor = normal; vSf = aSurf.x; vFx = aFx; vFy = aFy; vCab = aCab; vC2 = aCol2; vTx = uv; vP = position;
        int cMask = int( aFx.x + .5 ), cPart = int( aSurf.y + .5 ) & 2047, cLess = int( aSurf.y + .5 ) >> 11; bool cOff = ( cPart < 1000 && ( cMask & cPart ) != cPart ) || ( cMask & cLess ) != 0;
        if ( aFx.z > .01 && cPart < 1000 ) {
          vec3 t1 = normalize( abs( cNor.y ) < .9 ? cross( cNor, vec3( 0, 1, 0 ) ) : cross( cNor, vec3( 1, 0, 0 ) ) ), t2 = cross( cNor, t1 ); float cw = aFx.z;
          vec3 q0 = cCrash( cPos, cw, aFx.w, aFy.w, aCab.x ), q1 = cCrash( cPos + t1 * .05, cw, aFx.w, aFy.w, aCab.x ), q2 = cCrash( cPos + t2 * .05, cw, aFx.w, aFy.w, aCab.x );
          vec3 cn = cross( q1 - q0, q2 - q0 ); if ( dot( cn, cn ) > 1e-12 ) cNor = normalize( cn ); cPos = q0; }
        if ( cOff ) cPos = vec3( 0., .4, 0. );
        #ifdef USE_INSTANCING
          mat4 cM = modelMatrix * instanceMatrix;
        #else
          mat4 cM = modelMatrix;
        #endif
        { vec3 d = cameraPosition - cM[3].xyz; vEye = vec3( dot( cM[0].xyz, d ) / dot( cM[0].xyz, cM[0].xyz ), dot( cM[1].xyz, d ) / dot( cM[1].xyz, cM[1].xyz ), dot( cM[2].xyz, d ) / dot( cM[2].xyz, cM[2].xyz ) ); }
        vec3 objectNormal = cNor;`)
        .replace('#include <begin_vertex>', 'vec3 transformed = cPos;');
      const list = f => SURF.map((s, i) => f(s, i)).join(', ');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uAtlas; varying vec2 vTx; varying vec3 vP, vEye; flat varying float vSf; flat varying vec4 vFx, vFy, vCab; flat varying vec4 vC2;
        const vec3 cCol[${N}] = vec3[${N}]( ${list((s, i) => `vec3( ${tab[i].r.toFixed(3)}, ${tab[i].g.toFixed(3)}, ${tab[i].b.toFixed(3)} )`)} );
        const vec3 cFin[${N}] = vec3[${N}]( ${list(s => `vec3( ${glsl(s[2])}, ${glsl(s[3])}, ${glsl(s[4])} )`)} );
        float cH2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float cN2( vec2 x ) { vec2 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( mix( cH2( i ), cH2( i + vec2( 1, 0 ) ), f.x ), mix( cH2( i + vec2( 0, 1 ) ), cH2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
        float cN3( vec3 p ) { return ( cN2( p.xy + p.z * 1.7 ) + cN2( p.yz * 1.3 + p.x * 2.1 + 9.1 ) + cN2( p.zx * 1.1 + p.y * 1.9 + 4.7 ) ) / 3.; }
        float cRough, cMetal, cCoat; vec3 cEmit;
        // plate numbers: 1 a digit, 2 a letter (none that spell things), 0 a gap; for a car, a cab, 1943
        const int cPt[24] = int[24]( 2, 2, 2, 0, 1, 1, 1, 1, 1, 2, 1, 1, 0, 2, 0, 0, 1, 2, 0, 1, 1, 0, 1, 1 ), cLt[16] = int[16]( 11, 12, 13, 16, 17, 19, 21, 22, 23, 25, 27, 29, 31, 32, 33, 35 );
        const vec3 cInk[3] = vec3[3]( ${['#1b2440', '#16213d', '#d6a93a'].map(c => new T.Color(c).convertSRGBToLinear()).map(c => `vec3( ${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)} )`)} );
        vec3 cPlate( vec3 base, vec2 uv, vec2 gx, vec2 gy, int k ) {
          vec2 p = vec2( uv.x * 4. - float( k ), uv.y * 4. - 3. ); float n = k == 1 ? 6. : 8., x = ( p.x - .05 ) / .9 * n, y = ( p.y - ( k == 2 ? .547 : .455 ) ) / .56 + .5, i = floor( x );
          if ( x < 0. || x >= n || y < 0. || y > 1. ) return base; int t = cPt[ k * 8 + int( i ) ]; if ( t == 0 ) return base;
          float h = cH2( vec2( i + 1.3, vC2.w * 97. + 3.1 ) ), c = t == 1 ? floor( h * 9.99 ) : float( cLt[ int( h * 15.99 ) ] );
          vec2 s = vec2( 28. / 1024. * n * 4. / .9, 56. / 512. * 4. / .56 );
          return mix( base, cInk[ k ], textureGrad( uAtlas, vec2( ( c + x - i ) * 28. / 1024., ( 24. + y * 56. ) / 512. ), gx * s, gy * s ).a ); }`)
        .replace('#include <color_fragment>', `
        int cS = int( vSf + .5 ); vec3 cBase = cCol[ cS ], cF = cFin[ cS ]; cRough = cF.x; cMetal = cF.y; cCoat = cF.z; cEmit = vec3( 0. );
        vec3 cPaint = vec3( 1. );
        #if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
          cPaint = vColor.rgb;
        #endif
        float cLit = vFx.y, cBrk = mod( vFy.z, 4. ) > 1.5 ? 1. : 0., cBar = floor( vFy.z / 4. ), cSnow = fract( vFy.z ), wreck = vFx.z, burnt = vFy.x, cSeed = vFx.w * 19.;
        vec3 cWn = normalize( cross( dFdx( vP ), dFdy( vP ) ) );
        bool isPaint = cS == ${ID.paint} || cS == ${ID.decal};
        vec2 cGx = dFdx( vTx ), cGy = dFdy( vTx ), cUv = vTx; int cK = cS == ${ID.print} && vTx.y > .75 && vTx.x < .75 ? int( vTx.x * 4. ) : -1;
        if ( cK == 0 && mod( vFx.x, 2. ) > .5 ) { cK = 1; cUv.x += .25; }
        if ( isPaint ) cBase = cPaint; if ( cS == ${ID.paint2} ) cBase = vC2.rgb;
        if ( cS == ${ID.print} || cS == ${ID.decal} || cS == ${ID.sign} || cS == ${ID.led} ) { if ( vTx.x + vTx.y > 0. ) { vec4 t = textureGrad( uAtlas, cUv, cGx, cGy ); cBase = cS == ${ID.led} ? cBase : mix( cBase, t.rgb / max( t.a, .01 ), t.a ); if ( cK >= 0 ) cBase = cPlate( cBase, cUv, cGx, cGy, cK ); if ( cS == ${ID.led} ) cEmit = vec3( 1., .5, .1 ) * t.r * ( .3 + 2.2 * cLit ); if ( cS == ${ID.sign} ) cEmit = t.rgb * ( .1 + 1.6 * cLit ); } else if ( cS == ${ID.sign} ) cEmit = vec3( 1., .86, .56 ) * ( .05 + .7 * cLit ); }
        if ( cS == ${ID.core} ) cEmit = vec3( 1., .93, .8 ) * ( .06 + 3.2 * cLit );
        if ( cS == ${ID.tail} ) cBase *= .55 + .6 * step( .35, fract( vP.y * 34. ) ) * step( .12, fract( vP.x * 17. ) );
        if ( cS == ${ID.head} ) cEmit = vec3( 1., .93, .82 ) * .06 * cLit;
        if ( cS == ${ID.tail} ) cEmit = vec3( 1., .05, .03 ) * ( .03 + .75 * cLit + 2.4 * cBrk ) * ( .6 + .4 * step( .35, fract( vP.y * 34. ) ) );
        if ( cS == ${ID.amber} ) cEmit = vec3( 1., .4, .05 ) * .35 * cLit;
        if ( cS == ${ID.beaconR} ) cEmit = vec3( 1., .06, .05 ) * ( .04 + 1.9 * cLit * ( cBar > 1.5 ? 0. : cBar > .5 ? 1.7 : 1. ) );
        if ( cS == ${ID.beaconB} ) cEmit = vec3( .05, .16, 1. ) * ( .05 + 2.3 * cLit * ( cBar > .5 && cBar < 1.5 || cBar > 2.5 ? 0. : cBar > .5 ? 1.7 : 1. ) );
        if ( cS == ${ID.glass} ) {   // look in: out through the far windows, or at seats and a dark cabin
          vec3 d = normalize( vP - vEye ); float hw = vCab.z, tx = ( ( d.x > 0. ? hw : -hw ) - vP.x ) / ( abs( d.x ) < 1e-4 ? 1e-4 : d.x ), y1 = vP.y + d.y * tx, z1 = vP.z + d.z * tx;
          float thru = smoothstep( vCab.x + .02, vCab.x + .08, y1 ) * ( 1. - smoothstep( vCab.y - .1, vCab.y - .04, y1 ) ) * ( 1. - smoothstep( 1.0, 1.5, abs( z1 - vCab.w + .35 ) ) );
          float seat = 0.; for ( int i = 0; i < 2; i ++ ) { float zs = vCab.w + ( i == 0 ? -.05 : -.95 ), tz = ( zs - vP.z ) / ( abs( d.z ) < 1e-4 ? 1e-4 : d.z ); vec3 h = vP + d * tz; if ( tz > 0. && tz < 3. ) { float hx = abs( abs( h.x ) - hw * .47 ); seat = max( seat, ( 1. - smoothstep( .21, .24, hx ) ) * ( 1. - smoothstep( vCab.x + .02, vCab.x + .06, h.y ) ) + ( 1. - smoothstep( .1, .13, hx ) ) * ( 1. - smoothstep( vCab.x + .19, vCab.x + .22, h.y ) ) ); } }
          cBase = mix( cBase, vec3( .2, .235, .25 ), thru * .75 ); cBase = mix( cBase, vec3( .014 ), min( 1., seat ) );
        }
        // dirt off the road, thickest at the sills and behind the wheels; dust, rust and soot on a wreck; snow on what faces up
        float up = smoothstep( .55, .85, abs( cWn.y ) ), n1 = cN3( vP * 3.1 + cSeed ), n2 = cN3( vP * 11. + cSeed );
        float grime = vFy.y * smoothstep( .8, .15, vP.y ) * ( .3 + 1.5 * n1 * n2 ); if ( cS == 3 || cS == 4 || cS == 7 ) grime *= .5;
        if ( cS != ${ID.glass} && cS != ${ID.void} ) { cBase = mix( cBase, vec3( .23, .215, .19 ), min( .8, grime ) ); cRough = mix( cRough, .85, min( .9, grime * 1.2 ) ); cCoat *= 1. - min( .9, grime * 1.3 ); }
        if ( wreck > .01 ) {
float sc = smoothstep( .57, .72, cN3( vP * vec3( 7., 10., 6. ) + cSeed ) + wreck * .06 ) * smoothstep( .35, .6, n1 + wreck * .12 ), fine = smoothstep( .74, .84, cN2( vec2( vP.z * 2.2 + cSeed, vP.y * 90. ) ) ) * smoothstep( .45, .6, n1 );
          if ( isPaint || cS == ${ID.white} ) { cBase = mix( cBase, vec3( .13, .125, .12 ), min( 1., sc * .6 + fine * .5 ) * min( 1., wreck * 1.2 ) ); cRough = mix( cRough, .6, sc ); cCoat *= 1. - sc * .9; }
          if ( cS == ${ID.glass} ) { vec2 g = vec2( vP.z + vP.x * .7, vP.y * 1.2 ); float cell = 1.; vec2 gi = floor( g * 14. ), gf = fract( g * 14. ); float m1 = 9., m2 = 9.; for ( int a = -1; a <= 1; a ++ ) for ( int b = -1; b <= 1; b ++ ) { vec2 o = vec2( float( a ), float( b ) ), r = o + vec2( cH2( gi + o ), cH2( gi + o + 7.7 ) ) - gf; float l = dot( r, r ); if ( l < m1 ) { m2 = m1; m1 = l; } else if ( l < m2 ) m2 = l; }
            cell = 1. - smoothstep( 0., .1, sqrt( m2 ) - sqrt( m1 ) ); float gone = smoothstep( .5, .54, cN3( vP * 2.3 + cSeed * 1.3 ) + wreck * .14 - .05 );
            cBase = mix( cBase, vec3( .62, .68, .7 ), cell * .75 * min( 1., wreck * 1.6 ) ); cBase = mix( cBase, vec3( .012 ), gone ); cRough = mix( mix( cRough, .35, cell * wreck ), .95, gone ); cCoat *= 1. - gone; }
          float dust = wreck * ( .16 + .5 * up ) * ( .35 + 1.1 * n1 ); cBase = mix( cBase, vec3( .3, .285, .26 ), min( .6, dust * .75 ) ); cRough = mix( cRough, .93, min( 1., dust ) ); cCoat *= 1. - min( 1., dust * 1.1 ); cEmit *= 1. - wreck * .5; }
        if ( burnt > .01 ) { float ch = min( 1., burnt * ( .75 + .7 * n1 ) ), ru = smoothstep( .42, .72, n1 * .6 + n2 * .5 ); vec3 char_ = mix( vec3( .02, .018, .017 ), mix( vec3( .06, .034, .022 ), vec3( .075, .069, .065 ), smoothstep( .45, .8, n2 ) ), ru * .7 ); cBase = mix( cBase, char_, ch ); cRough = mix( cRough, .96, ch ); cMetal *= 1. - ch; cCoat *= 1. - ch; cEmit *= 1. - ch; }
        if ( cSnow > .01 && vP.y > .6 ) { float s = smoothstep( cS == ${ID.glass} ? .8 : .62, cS == ${ID.glass} ? .97 : .8, cWn.y ) * smoothstep( .42, .56, n1 * .7 + n2 * .3 + cSnow * .3 - ( vP.z > vCab.w + .6 ? .12 : 0. ) ); cBase = mix( cBase, vec3( .86, .89, .95 ), s ); cRough = mix( cRough, .9, s ); cMetal *= 1. - s; cCoat *= 1. - s; }
        diffuseColor.rgb = cBase;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cRough;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cMetal;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += cEmit;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat = cCoat;\n#endif')
        // The sky map has no street in it: what a panel mirrors below the roofline is dark walls, and below the horizon asphalt.
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        { vec3 rw = inverseTransformDirection( reflect( - geometry.viewDir, geometry.normal ), viewMatrix ); float az = atan( rw.z, rw.x ) * 5.; float line = .2 + .16 * mix( cH2( vec2( floor( az ), 3. ) ), cH2( vec2( floor( az ) + 1., 3. ) ), smoothstep( .44, .56, fract( az ) ) );
          float sky = smoothstep( line - .05 - cRough * .3, line + .05 + cRough * .3, rw.y ), k = mix( mix( .3, .16, smoothstep( .0, -.3, rw.y ) ), 1., sky );
          k *= mix( 1., .9 + .25 * step( .5, fract( rw.y * 22. ) ) * step( .3, fract( az * 6. ) ), ( 1. - sky ) * step( 0., rw.y ) * ( 1. - cRough ) );
          radiance *= mix( k, 1., .4 * cMetal );
          #ifdef USE_CLEARCOAT
            clearcoatRadiance *= k;
          #endif
        }`);
    };
    MAT.customProgramCacheKey = () => 'cars2';
    if (K.shared) K.shared(MAT); if (!MATS) { MATS = K.mat.lambert({ color: '#000000' }); if (K.shared) K.shared(MATS); }
    if (K.surface) K.surface.tame(MAT, .56);   // white trucks and vans in full sun keep their shape
    return MAT;
  }

  // ---------------------------------------------------------------- a fleet
  // An object three asks about the camera each time it is drawn (as it does its own LOD objects): it sorts its
  // vehicles by size on screen into the meshes of each level, leaving out those far outside the view.
  const PX = window.LOOK && LOOK.state.tier !== 'full' ? [95, 26] : [72, 17];   // pixels to a metre from which a vehicle gets level 0, 1
  const DOT = 6;   // ... and under which a car in a crowd of its kind is drawn as an outline
  const frus = new T.Frustum(), pm = new T.Matrix4(), v3 = new T.Vector3(), sph = new T.Sphere(), mw = new T.Matrix4(), QY = new T.Matrix4().makeRotationY(PI / 2);
  let made = 0;   // (every vehicle in the page gets its own plate)
  function entry(type, o, i) {
    const nm = NAME[type], shape = kind(type) + (o.doors && /[FR][LR]/.test(o.doors) && SHAPE[kind(type)].car ? '+' : ''), s = SHAPE[shape];
    const m = o.m ? o.m.clone() : new T.Matrix4().compose(new T.Vector3(o.x || 0, o.y || 0, o.z || 0), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new T.Vector3(o.s || 1, o.s || 1, o.s || 1));
    if (o.axis === 'x') m.multiply(QY);
    const k = o.len ? o.len / s.L : 1, u = clamp(k, .94, 1.06), fit = new T.Vector3(o.wid ? o.wid / s.W : u, o.hei ? o.hei / s.H : u, k);   // (the wheels stay all but round)
    let mask = nm ? nm[1] : 0; if (o.doors) for (const d of o.doors.split(' ')) mask |= PART[d] || 0; if (o.ad) mask |= PART.ad; if (o.mast) mask |= PART.mast; if (o.police) mask |= PART.police; if (o.taxi) mask |= PART.taxi;
    const seed = o.seed != null ? o.seed % 1 : ((i * .618034 + .37) % 1), c = new T.Color(o.col || (nm && nm[2]) || '#c9ccd1'), c2 = new T.Color(o.col2 || '#dcdad3');
    const num = (made++ * .7548777 + .21) % 1; if (s.car && (o.face != null ? o.face : mask & PART.taxi ? 0 : mask & PART.police ? 1 : num * 7 % 1 > .5)) mask |= PART.alt;   // (cabs and police cars all alike)
    return { shape, s, fit, col: c, m: m.clone().scale(fit), lod: -1, fx: [mask, o.lit ?? 0, o.wreck || 0, seed, o.burnt || 0, o.dirt ?? .3, Math.min(.99, o.snow || 0) + (o.brake ? 2 : 0), s.crush, c2.r, c2.g, c2.b, ...s.cab, num], r: Math.hypot(s.L, s.W, s.H) / 2 };
  }
  class Fleet extends T.Object3D {
    constructor() { super(); this.isLOD = true; this.autoUpdate = true; this.name = 'Vehicles'; this.userData.keep = true; this.list = []; this.sets = new Map(); this.cast = {}; this.dirty = true; this.cam = new Float32Array(33); }
    // three's LOD interface (the scene's own loops may call these)
    getObjectForDistance() { return null; }
    raycast() {}
    add(type, o) {
      if (type && type.isObject3D) return super.add(...arguments);
      const i = this.list.length, e = entry(type, o || {}, i);
      this.list.push(e); this.grow(e, i); this.dirty = true; return i;
    }
    set(i, m) { const e = this.list[i]; e.m.copy(m).scale(e.fit); this.shadow(e); this.dirty = true; }
    // which half of the light bar burns: 0 both, 1 the red, 2 the blue, 3 neither
    flash(i, k) { const e = this.list[i], z = e.fx[6] % 4 + 4 * k; if (e.fx[6] !== z) { e.fx[6] = z; this.dirty = true; } }
    lamps(i, lit) { const e = this.list[i]; if (e.fx[1] !== lit) { e.fx[1] = lit; this.dirty = true; } }
    hide(i, h = true) { const e = this.list[i]; if (!!e.hid !== h) { e.hid = h; this.shadow(e); this.dirty = true; } }
    flush() { for (const k in this.cast) this.cast[k].instanceMatrix.needsUpdate = true; }
    room(im, n, extra) {   // buffers double as the fleet grows (only while it is built)
      const cap = im.instanceMatrix.count; if (n <= cap) return; const nc = Math.max(n, cap * 2);
      const re = a => { const b = new T.InstancedBufferAttribute(new Float32Array(nc * a.itemSize), a.itemSize); b.array.set(a.array); return b; };
      im.instanceMatrix = re(im.instanceMatrix); if (extra) { im.instanceColor = re(im.instanceColor); for (const k of ['aFx', 'aFy', 'aCab', 'aCol2']) im.geometry.setAttribute(k, re(im.geometry.attributes[k])); }
    }
    grow(e) {
      const { shape, s } = e; let S = this.sets.get(shape);
      if (!S) {
        S = { n: 0, lv: (s.car ? [0, 1, 2, 3] : [0, 1, 2]).map(l => {
          const g0 = geo(shape, l), g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'aSurf']) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); g.boundingBox = g0.boundingBox; g.boundingSphere = g0.boundingSphere;
          for (const [k, n] of [['aFx', 4], ['aFy', 4], ['aCab', 4], ['aCol2', 4]]) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(4 * n), n));
          const im = new T.InstancedMesh(g, material(this.plates), 4); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(12), 3); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.name = 'Vehicles ' + shape + ' ' + l; im.userData.keep = im.userData.noContact = true; g.addEventListener('dispose', () => im.dispose()); super.add(im); return im;
        }) }; this.sets.set(shape, S);
      }
      S.n++; for (const im of S.lv) this.room(im, S.n, true);
      const k = s.hv ? 'box' : 'car'; let c = this.cast[k];
      if (!c) { material(this.plates); c = this.cast[k] = new T.InstancedMesh(shades()[k], MATS, 4); c.count = 0; c.castShadow = !this.noShadow; c.receiveShadow = false; c.frustumCulled = false; c.name = 'Vehicle shadows'; c.userData.keep = true; let n = 0; c.onBeforeRender = () => { n = c.count; c.count = 0; }; c.onAfterRender = () => { c.count = n; }; super.add(c); }
      this.room(c, c.count + 1); e.cast = c; e.ci = c.count++; this.shadow(e);
    }
    shadow(e) { mw.copy(e.m); if (e.hid) mw.makeScale(0, 0, 0); else { const w = 1 - e.fx[2] * .3 * Math.min(1, e.s.crush); mw.scale(v3.set(e.s.W * .95, e.s.H * .97 * w, e.s.L * .97)); } e.cast.setMatrixAt(e.ci, mw); e.cast.instanceMatrix.needsUpdate = true; }
    update(camera) {
      const a = camera.matrixWorldInverse.elements, p = camera.projectionMatrix.elements, w = this.matrixWorld.elements, C = this.cam; let same = !this.dirty;
      const h = viewH(); for (let i = 0; i < 16; i++) { if (Math.abs(C[i] - a[i]) > 1e-5 || Math.abs(C[16 + i] - w[i]) > 1e-5) same = false; C[i] = a[i]; C[16 + i] = w[i]; } const z = p[5] * h + p[0]; if (Math.abs(C[32] - z) > 1e-3) same = false; C[32] = z;
      if (same) return; this.dirty = false;
      frus.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const persp = camera.isPerspectiveCamera, k0 = p[5] * h / 2, sc = this.matrixWorld.getMaxScaleOnAxis(); v3.setFromMatrixPosition(camera.matrixWorld); const cx = v3.x, cy = v3.y, cz = v3.z;
      for (const S of this.sets.values()) { for (const im of S.lv) im.count = 0; S.at = [0, 0, 0]; S.dots = 0; } const seen = [];
      for (const e of this.list) {
        if (e.hid) continue; sph.center.setFromMatrixPosition(e.m).applyMatrix4(this.matrixWorld); sph.radius = (e.r + 1) * sc * Math.max(1, e.fit.z); if (!frus.intersectsSphere(sph)) continue;
        const c = sph.center, d = Math.max(.5, Math.hypot(c.x - cx, c.y - cy, c.z - cz) - e.r * .6 * sc), px = (persp ? k0 / d : k0) * sc * e.m.getMaxScaleOnAxis(); if (px < .12) continue;
        const hy = e.lod; let l = px > PX[0] * (hy === 0 ? .9 : 1) ? 0 : px > PX[1] * (hy === 1 || hy === 0 ? .9 : 1) ? 1 : 2; if (e.s.hv && l === 0 && px < PX[0] * 1.1) l = 1; e.lod = l; e.dot = px < DOT; const S = this.sets.get(e.shape); S.at[l]++; if (e.dot) S.dots++; seen.push(e);
      }
      for (const e of seen) {
        const S = this.sets.get(e.shape), l = e.dot && S.dots > 60 && S.lv[3] ? 3 : e.lod === 2 && S.at[2] < 9 && S.at[1] ? 1 : e.lod;   // (a few far ones join the street level's draw)
        const im = S.lv[l], n = im.count++, g = im.geometry.attributes, f = e.fx;
        e.m.toArray(im.instanceMatrix.array, n * 16); e.col.toArray(im.instanceColor.array, n * 3); const x = n * 4; for (let i = 0; i < 4; i++) { g.aFx.array[x + i] = f[i]; g.aFy.array[x + i] = f[4 + i]; g.aCab.array[x + i] = f[11 + i]; } for (let i = 0; i < 3; i++) g.aCol2.array[x + i] = f[8 + i]; g.aCol2.array[x + 3] = f[15];
      }
      for (const S of this.sets.values()) for (const im of S.lv) if (im.count) { im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; for (const k of ['aFx', 'aFy', 'aCab', 'aCol2']) im.geometry.attributes[k].needsUpdate = true; }
    }
  }
  // A piece of one vehicle, cut through by a plane across an axis ('x' or 'z') at `at`; side 1 keeps what is beyond it.
  // For the story's sawn bus, which has its inside modelled, and torn squad car, whose open face the caller closes.
  function cut(type, axis, side, o = {}, at = 0) {
    const e = entry(type, o, 0), g0 = geo(e.shape === 'bus' ? 'bus+' : e.shape, 0), N = ['position', 'normal', 'uv', 'aSurf'], A = N.map(k => g0.attributes[k]), out = N.map(() => []), ax = axis === 'x' ? 0 : 2, ix = g0.index.array;
    const at3 = i => A.map(a => { const r = []; for (let c = 0; c < a.itemSize; c++) r.push(a.array[i * a.itemSize + c] / (a.normalized ? { Int8Array: 127, Int16Array: 32767, Uint8Array: 255, Uint16Array: 65535 }[a.array.constructor.name] : 1)); return r; });
    for (let i = 0; i < ix.length; i += 3) {
      const P = [at3(ix[i]), at3(ix[i + 1]), at3(ix[i + 2])], D = P.map(v => side * (v[0][ax] - at)), Q = [];
      for (let k = 0; k < 3; k++) { const n = (k + 1) % 3; if (D[k] >= 0) Q.push(P[k]); if (D[k] >= 0 !== D[n] >= 0) { const u = D[k] / (D[k] - D[n]); Q.push(P[k].map((v, j) => j === 3 ? v : v.map((q, c) => q + (P[n][j][c] - q) * u))); } }
      for (let k = 2; k < Q.length; k++) for (const v of [Q[0], Q[k - 1], Q[k]]) v.forEach((q, j) => out[j].push(...q));
    }
    const g = new T.BufferGeometry(); N.forEach((k, j) => g.setAttribute(k, new T.Float32BufferAttribute(out[j], A[j].itemSize)));
    const inst = (k, v) => g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(v), v.length)); inst('aFx', e.fx.slice(0, 4)); inst('aFy', e.fx.slice(4, 8)); inst('aCab', e.fx.slice(11, 15)); inst('aCol2', [...e.fx.slice(8, 11), e.fx[15]]);
    const m = new T.InstancedMesh(g, material(), 1); m.setMatrixAt(0, e.m); m.setColorAt(0, e.col); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'Vehicle, cut'; m.userData.keep = m.userData.noContact = true; return m;
  }
  let vh = 0, vhAt = -1e9; const viewH = () => { const t = performance.now(); if (t - vhAt > 400) { vhAt = t; vh = innerHeight * Math.min(2, devicePixelRatio || 1) ** .5; } return vh; };

  const fleets = new WeakMap();
  // An everyday vehicle for a builder that only has a colour and a place: yellow is a cab, the rest a street's mix.
  const MIX = ['sedan', 'suv', 'compact', 'sedan', 'minivan', 'suv', 'sedan', 'van', 'compact', 'pickup', 'sedan', 'suv'];
  const any = (col, x, z) => { const c = new T.Color(col); if (c.r > .8 && c.g > .5 && c.b < .3) return Math.abs(Math.sin(x * 3.7 + z)) < .3 ? 'nv200' : 'taxi'; return MIX[Math.floor(Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453)) % MIX.length]; };
  // plates: 'dc' for a fleet with Washington's number plates; asked for before its first vehicle. Without it, New York's.
  const of = (parent, plates) => { let f = fleets.get(parent); if (!f) { f = new Fleet(); fleets.set(parent, f); parent.add(f); } if (plates && !f.list.length) f.plates = plates; return f; };
  return { of, any, cut, Fleet, kind, len: lenOf, SHAPE, PART, geo, mesh, material };
})();
