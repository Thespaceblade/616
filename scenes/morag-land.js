// 616 | Morag's land (scenes/morag.js says what the place is): the height of the ground, the pointed rocks and the arches. Shapes only: no scene, no light.
//
//   const L = MORAG_LAND.make({ seed })
//     L.H(x, z)       height of the ground, metres. The water in the hollows stands at y = 0
//     L.mid(z)        x of the valley's middle there        L.half(z)   half the width of its floor
//     L.way(x, z)     0 to 1: how near the dry way from the opening view to the temple (1: on it)
//     L.wet(x, z)     0 to 1: how wet the ground is
//   MORAG_LAND.fang(seed, { tall, planes, lean, fine })    one pointed, angular rock about 2 m across and `tall` times as high, origin at its foot
//   MORAG_LAND.arch(seed, { span, rise, thick, deep, fine })   an arch of rock, metres, feet at x = -span/2 and span/2, origin on the ground between them
//   Both return a THREE.BufferGeometry with flat faces and colours (strata, dark and wet at the foot).
//
// Metres, +y up, north is -z. The valley runs north from the origin; the temple stands at its head, at TEMPLE.
// SOURCED (docs/guardians-2014.md): pointed, angular "angry rocks", gigantic arches, a sea bed fallen dry, wet dark ground, the White Desert and the
// canyons of Arizona as models. JUDGED: every size and distance, the valley's course, where the temple stands.
window.MORAG_LAND = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, min, max, abs, floor, hypot, exp, sqrt, atan2 } = Math, TAU = PI * 2;
  const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const TEMPLE = [-24, -470];

  // ------------------------------------------------------------------ noise
  const rand = (i, j, s) => { let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  function noise(x, y, s = 0) { const i = floor(x), j = floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const a = rand(i, j, s), b = rand(i + 1, j, s), c = rand(i, j + 1, s), d = rand(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fbm = (x, y, s = 0, n = 4) => { let t = 0, a = .5, w = 0; for (let i = 0; i < n; i++) { t += a * noise(x, y, s + i); w += a; a *= .5; const q = x * 1.62 - y * 1.21 + 3.7; y = x * 1.21 + y * 1.62 + 8.1; x = q; } return t / w; };
  // Pointed rocks as a height: in every cell of a loose net stands a crooked pyramid, and the highest one counts. 0 to about 1.
  // Each cell's pyramid is worked out once and kept.
  const CELLS = new Map(), NONE = [];
  function cell(p, q, s, keep) {
    let net = CELLS.get(s); if (!net) CELLS.set(s, net = new Map()); const id = (p + 32768) * 65536 + q + 32768, had = net.get(id); if (had) return had;
    let c = NONE; if (rand(p, q, s + 9) <= keep) { const a0 = rand(p, q, s + 4) * TAU; c = [p + .15 + .7 * rand(p, q, s + 2), q + .15 + .7 * rand(p, q, s + 3), .35 + .65 * rand(p, q, s + 1), 1 / (.62 + .25 * rand(p, q, s + 5))];
      for (let k = 0; k < 5; k++) { const a = a0 + k * TAU / 5 + (rand(p, q, s + 20 + k) - .5) * .8, m = .85 + 1.1 * rand(p, q, s + 30 + k); c.push(cos(a) * m, sin(a) * m); } }
    net.set(id, c); return c;
  }
  function peaks(x, z, size, s, keep = 1) {
    const u = x / size, v = z / size, i = floor(u), j = floor(v); let top = 0;
    for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) {
      const c = cell(p, q, s, keep); if (!c.length || c[2] <= top) continue; const dx = u - c[0], dz = v - c[1]; let far = 0;
      for (let k = 4; k < 14; k += 2) { const d = dx * c[k] + dz * c[k + 1]; if (d > far) far = d; }
      const y = c[2] * (1 - far * c[3]); if (y > top) top = y;
    }
    return top;
  }

  // ------------------------------------------------------------------ the lie of the land
  function make({ seed = 1 } = {}) {
    const sd = (seed | 0) * 101;
    const mid = z => { const near = sm(40, -120, z); return near * (34 * sin(z / 128 + 1.1) + 9 * sin(z / 47)) + (z < -330 ? sm(-330, -450, z) * (TEMPLE[0] - near * (34 * sin(z / 128 + 1.1) + 9 * sin(z / 47))) : 0); };
    const half = z => 66 + 30 * noise(z / 120, 3, sd + 1) + 70 * sm(-60, 140, z) - 26 * sm(-300, -420, z);
    const way = (x, z) => z > 60 || z < -480 ? 0 : sm(13, 4, abs(x - mid(z) - 7 * sin(z / 31)));
    const H = (x, z) => {
      const wx = x + 16 * (fbm(x / 70, z / 70, sd + 11, 2) - .5), wz = z + 16 * (fbm(x / 70 + 9, z / 70, sd + 13, 2) - .5), m = mid(wz);
      const end = wz < -478 ? -478 - wz : 0, side = abs(wx - m) - half(wz), out = max(side, end * 1.3), R = hypot(x, z + 200);
      // the floor of the old sea: low swells, hollows that hold water, plates of rock broken at the edge
      let y = (fbm(x / 62, z / 62, sd + 21, 3) - .47) * 9 + (fbm(x / 13, z / 13, sd + 25, 2) - .5) * 1.1 + max(0, peaks(x, z, 26, sd + 27, .30) - .45) * 5;
      const w = way(x, z); if (w > 0) y = lerp(y, .45 + max(0, y - .45), w);
      // the walls: pointed rocks standing on one another, cut into beds
      if (out > -10) {
        const k = sm(-10, 70, out), big = peaks(wx, wz, 150, sd + 41, .80) * 150 * sm(-4, 120, out) * lerp(1, .55, sm(700, 1500, R)), small = peaks(wx, wz, 47, sd + 51, .9) * 44 * k, fine = (peaks(wx, wz, 17, sd + 61) * 13 + peaks(wx, wz, 6.5, sd + 65) * 3.4) * k;
        let r = max(big + small * .45, small * 1.15) + fine + 3 * k; const bed = 11, f = r / bed, i = floor(f), t = f - i; r = lerp(r, (i + sm(.25, .8, t)) * bed, .42 * sm(5, 25, r)); y += r;
      }
      if (R > 900) y += peaks(x, z, 640, sd + 71, .72) * 520 * sm(900, 2300, R) + peaks(x, z, 210, sd + 75, .8) * 110 * sm(900, 1700, R);
      // the temple's forecourt lies level
      const dt = max(abs(x - TEMPLE[0]) / 30, abs(z - TEMPLE[1] - 16) / 26), c = sm(1.35, .9, dt); if (c > 0) y = lerp(y, .8, c);
      return y;
    };
    const wet = (x, z) => { const y = H(x, z); return clamp(sm(5, .2, y) * .85 + .35 * sm(.45, .7, fbm(x / 24, z / 24, sd + 81, 3)), 0, 1); };
    return { H, mid, half, way, wet, seed };
  }

  // ------------------------------------------------------------------ rocks
  // Colour of a point of rock: beds of pale and dark sand blown stone, dark and wet up to `line` metres
  const TONES = [[.40, .345, .29], [.335, .285, .24], [.46, .405, .34], [.30, .262, .232], [.375, .315, .262]];
  function tone(x, y, z, n, s, line) {
    const b = y * .55 + noise(x * .13, z * .13, s) * 1.7, i = floor(b), k = sm(.72, 1, b - i), A = TONES[((i + s) % 5 + 5) % 5], B = TONES[((i + 1 + s) % 5 + 5) % 5], g = .82 + .36 * noise(x * .9 + y, z * .9, s + 3), up = 1 + .10 * max(0, n), wet = 1 - .56 * sm(line, line * .25, y + (noise(x * .4, z * .4, s + 5) - .5) * line * .6);
    return [0, 1, 2].map(c => lerp(A[c], B[c], k) * g * up * wet);
  }
  // Triangles with flat faces from a net of points; `size`: metres to a unit, for the beds
  function faceted(P, I, s, size, line) {
    const n = I.length, p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
    let o = 0; for (let i = 0; i < n; i += 3) {
      const t = [I[i], I[i + 1], I[i + 2]].map(k => P[k]); a.set(...t[1]).sub(d.set(...t[0])); b.set(...t[2]).sub(d); a.cross(b); if (a.lengthSq() < 1e-14) continue; a.normalize();
      for (const v of t) { p.set(v, o); q.set([a.x, a.y, a.z], o); c.set(tone(v[0] * size, v[1] * size, v[2] * size, a.y, s, line), o); o += 3; }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p.slice(0, o), 3)); g.setAttribute('normal', new T.BufferAttribute(q.slice(0, o), 3)); g.setAttribute('color', new T.BufferAttribute(c.slice(0, o), 3)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  // A block cut by planes: seen from inside, each direction ends at the nearest plane. That gives long flat faces that meet in edges and a point.
  function fang(seed, { tall = 2.4, planes = 11, lean = .25, fine = 10, size = 6, line = 1.6 } = {}) {
    const R = K.rng(seed * 733 + 5), cut = []; for (let i = 0; i < planes; i++) { const a = (i + R() * .8) / planes * TAU, up = R() < .62 ? .10 + R() * .30 : -.12 + R() * .2, l = hypot(1, up); cut.push([cos(a) / l, up / l, sin(a) / l, .52 + R() * .48]); }
    for (let i = 0; i < 3; i++) { const a = R() * TAU, up = .7 + R() * .8, l = hypot(1, up); cut.push([cos(a) / l, up / l, sin(a) / l, .82 + R() * .34]); }
    const la = R() * TAU, lx = cos(la) * lean, lz = sin(la) * lean, w = fine * 2, P = [], I = [];
    for (let j = 0; j <= fine; j++) for (let i = 0; i < w; i++) {
      const e = lerp(-.42, PI / 2, j / fine), a = (i + (j % 2) * .5) / w * TAU, d = [cos(e) * cos(a), sin(e), cos(e) * sin(a)]; let r = 1.5; for (const [x, y, z, k] of cut) { const q = d[0] * x + d[1] * y + d[2] * z; if (q > 1e-3) r = min(r, k / q); }
      r *= 1 + .07 * (noise(d[0] * 4 + seed, d[1] * 6 + d[2] * 3, seed) - .5); const y = d[1] * r * tall * (d[1] > 0 ? 1 : .35); P.push([d[0] * r + lx * max(0, y), y, d[2] * r + lz * max(0, y)]);
    }
    for (let j = 0; j < fine; j++) for (let i = 0; i < w; i++) { const k = (i + 1) % w, a = j * w + i, b = j * w + k, c = a + w, d = b + w; if (j % 2) I.push(a, c, d, a, d, b); else I.push(a, c, b, b, c, d); }
    return faceted(P, I, seed, size, line);
  }
  // An arch: an uneven, angular beam of rock along a bow, thick at the feet, thinnest a little off its crown
  function arch(seed, { span = 90, rise = 62, thick = 17, deep = 24, fine = 40, line = 7 } = {}) {
    const R = K.rng(seed * 419 + 7), N = 9, P = [], I = [], cut = Array.from({ length: N }, (_, i) => .78 + .44 * R()), thin = .5 + (R() - .5) * .22, skew = (R() - .5) * .3;
    for (let j = 0; j <= fine; j++) {
      const u = j / fine, a = PI * (1 - u), x = cos(a) * span / 2 * (1 + .10 * sin(a * 2 + seed)), y = max(0, sin(a)) ** .72 * rise * (1 + skew * (u - .5)) - (1 - sin(a)) * 6, foot = abs(u - thin) * 2, w = lerp(.50, 1.75, foot ** 2.1), tx = -sin(a) * span / 2, ty = cos(a) * rise, tl = hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, z0 = (noise(u * 3, seed, 7) - .5) * deep * .7;
      for (let i = 0; i < N; i++) { const b = i / N * TAU + .3, k = cut[i] * w * (1 + .42 * (noise(u * 9 + i * 1.7, i * .9, seed) - .5) + .22 * (noise(u * 23, i * 2.1, seed + 4) - .5)), A = cos(b) * thick / 2 * k, B = sin(b) * deep / 2 * k; P.push([x - nx * A, y - ny * A, z0 + B]); }
    }
    for (let j = 0; j < fine; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N, a = j * N + i, b = j * N + k, c = a + N, d = b + N; if ((i + j) % 2) I.push(a, b, c, b, d, c); else I.push(a, d, c, a, b, d); }
    return faceted(P, I, seed, 1, line);
  }
  return { TEMPLE, make, fang, arch, noise, fbm, peaks, tone, faceted, TONES };
})();
