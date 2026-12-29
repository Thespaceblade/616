// 616 — San Francisco: the shared set. Real hills, streets, kerbs, cable car tracks and buildings from open data (data/sf, made
// by tools/sf) for a few hundred metres round each place. Places only: nothing of any film.
//   SF.site(S, name, o)   -> a kit: the ground (k.H), what is where (k.surf), the houses (k.B) and the batches everything goes into
//   SF.houses(k)          every building with its real outline, height and bay windows    (districts/sf-houses.js)
//   SF.streets(k)         roadway, pavements, kerbs with their driveway cuts, tracks, markings, the yards between
//   SF.trees(k) SF.lamps(k) SF.cars(k) SF.cableCar(k, ...)  what stands in the street        (districts/sf-street.js)
//   SF.backdrop(k)        the rest of the city past the edge: its hills, blocks, towers, bay and bridge
// Metres, +x east, +z south, y = 0 at the street at the site's own origin (tools/sf/sites.py). The solids, the ripples and the
// way light falls come from the London set (districts/london.js, districts/london-light.js), which must be loaded first.
window.SF = (() => {
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor, ceil, round, sqrt } = Math;
  const { Solid, wind, area } = LONDON, { inside, lerp, clamp, small, aged, skin: lskin } = LONDON.parts;
  const pts = f => { const p = []; for (let i = 0; i < f.length; i += 2) p.push([f[i] / 10, f[i + 1] / 10]); return p; };
  const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
  const store = {}, load = n => store[n] || (store[n] = fetch(`data/sf/${n}.json${window.V616 && V616.d ? '?v=' + V616.d : ''}`).then(r => { if (!r.ok) throw new Error('data/sf/' + n + ' ' + r.status); return r.json(); }).catch(e => { delete store[n]; throw e; }));

  // The London solid with one frame shared by all of them, so a house front sets it once: x along the wall as you face it, y up,
  // z out towards you.
  let E = [1, 0, 0, 0, 0, 1];                       // cos, sin (of the x axis), then x, y, z of the origin; and a scale
  E = { c: 1, s: 0, x: 0, y: 0, z: 0 };
  class Batch extends Solid {
    tri(a, b, c, ua, ub, uc, na, nb, nc) {
      const { c: C, s: Z, x: X, y: Y, z: W } = E, ax = X + a[0] * C - a[2] * Z, ay = Y + a[1], az = W + a[0] * Z + a[2] * C, bx = X + b[0] * C - b[2] * Z, by = Y + b[1], bz = W + b[0] * Z + b[2] * C, cx = X + c[0] * C - c[2] * Z, cy = Y + c[1], cz = W + c[0] * Z + c[2] * C;
      let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const l = hypot(nx, ny, nz); if (l < 1e-7) return; nx /= l; ny /= l; nz /= l;
      const up = abs(ny) > .8, h = hypot(nx, nz) || 1, hx = up ? 1 : nz / h, hz = up ? 0 : -nx / h, { p, n, u, c: q, k } = this;
      p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      if (na) for (const v of [na, nb, nc]) n.push(v[0] * C - v[2] * Z, v[1], v[0] * Z + v[2] * C); else n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      if (ua) u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]); else if (up) u.push(ax, az, bx, bz, cx, cz); else u.push(ax * hx + az * hz, ay, bx * hx + bz * hz, by, cx * hx + cz * hz, cy);
      q.push(k[0], k[1], k[2], k[0], k[1], k[2], k[0], k[1], k[2]);
    }
    at(x, y, z, ry, f) { frame(x, y, z, cos(ry || 0), -sin(ry || 0), () => f(this)); return this; }
  }
  // x axis (c, s) in x and z; z axis (-s, c)
  function frame(x, y, z, c, s, f) { const o = E; E = { c: o.c * c - o.s * s, s: o.s * c + o.c * s, x: o.x + x * o.c - z * o.s, y: o.y + y, z: o.z + x * o.s + z * o.c }; try { f(); } finally { E = o; } }

  // ---------------------------------------------------------------- surfaces
  const skins = {};
  function skin(name) {                             // small tiles, drawn once: pale grey, multiplied by the colour of each face
    if (skins[name]) return skins[name]; const N = small() ? 256 : 512, R = K.rng(name.length * 53 + 9), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, N, N);
    const tone = (x, y, w, h, a) => { const v = R() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * R()})`; g.fillRect(x, y, w, h); }, specks = (n, a, s) => { for (let i = 0; i < n; i++) { const v = R() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * R()})`; g.fillRect(R() * N, R() * N, s * (.5 + R()), s * (.5 + R())); } };
    const crack = (n, a, w) => { for (let i = 0; i < n; i++) { let x = R() * N, y = R() * N, t = R() * 6.3; g.strokeStyle = `rgba(20,18,16,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { t += (R() - .5) * 1.1; x += cos(t) * N * .03; y += sin(t) * N * .03; g.lineTo(x, y); } g.stroke(); } };
    if (name === 'siding') { const h = N / 9; for (let j = 0; j < 9; j++) { tone(0, j * h, N, h, .07); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, j * h, N, h * .1); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, (j + .9) * h, N, h * .1); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, (j + .78) * h, N, h * .12); if (R() < .6) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(R() * N, j * h, 1, h); } } }
    if (name === 'shingle') { const h = N / 8; for (let j = 0; j < 8; j++) { for (let x = -R() * 20, w; x < N; x += w) { w = N * (.05 + .06 * R()); const q = (R() - .5) * h * .12; tone(x, j * h, w, h, .3); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, j * h, N / 200, h); g.fillRect(x, (j + .9) * h + q, w, h * .1 - q); } } }
    if (name === 'scallop') { const h = N / 8, w = N / 8; g.fillStyle = '#6e6e6e'; g.fillRect(0, 0, N, N); for (let j = -1; j < 9; j++) for (let i = -1; i < 9; i++) { const x = (i + (j & 1) / 2) * w, v = 200 + 40 * R() | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x + 2, j * h - h * .4); g.lineTo(x + w - 2, j * h - h * .4); g.lineTo(x + w - 2, j * h + h * .45); g.arc(x + w / 2, j * h + h * .45, w / 2 - 2, 0, PI); g.closePath(); g.fill(); } }
    if (name === 'stucco') { specks(9000, .1, N / 160); specks(500, .06, N / 22); }
    if (name === 'walk') { specks(9000, .12, N / 220); specks(260, .06, N / 14); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) tone(i * N / 3, j * N / 3, N / 3, N / 3, .09); g.fillStyle = 'rgba(30,28,24,.5)'; for (let i = 0; i < 3; i++) { g.fillRect(i * N / 3, 0, N / 110, N); g.fillRect(0, i * N / 3, N, N / 110); } for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(30,28,26,.3)'; g.beginPath(); g.ellipse(R() * N, R() * N, N / 150 * (1 + R()), N / 170, 0, 0, 7); g.fill(); } crack(3, .25, 1); }
    if (name === 'slab') { specks(12000, .13, N / 200); specks(300, .05, N / 12); crack(7, .28, 1.2); g.fillStyle = 'rgba(25,23,20,.42)'; g.fillRect(0, 0, N / 190, N); g.fillRect(0, 0, N, N / 190); }
    if (name === 'tar') { specks(16000, .2, N / 240); specks(200, .07, N / 12); crack(9, .3, 1.4); }
    if (name === 'pavers') { const h = N / 16, w = N / 8; g.fillStyle = '#8e8a86'; g.fillRect(0, 0, N, N); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const v = 165 + 80 * R() | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect((i + (j & 1) / 2) * w + 1.5, j * h + 1.5, w - 3, h - 3); } specks(3000, .1, N / 200); }
    if (name === 'gravel') { specks(14000, .3, N / 200); }
    if (name === 'grass') { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, N, N); for (let i = 0; i < 16000; i++) { const v = 90 + 165 * R() | 0; g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = 1 + R(); const x = R() * N, y = R() * N, a = R() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * 7, y + sin(a) * 7); g.stroke(); } }
    if (name === 'tile') { const h = N / 10, w = N / 12; for (let j = 0; j < 10; j++) for (let i = 0; i < 12; i++) { const G = g.createLinearGradient(i * w, 0, (i + 1) * w, 0), v = R() * 50 | 0; G.addColorStop(0, '#444'); G.addColorStop(.45, `rgb(${235 - v},${235 - v},${235 - v})`); G.addColorStop(1, '#555'); g.fillStyle = G; g.fillRect(i * w, j * h, w, h); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(i * w, (j + .9) * h, w, h * .1); } }
    // a stretch of wall seen from far off, four storeys by four windows
    if (name === 'block') { const q = N / 4; g.fillStyle = '#dedede'; g.fillRect(0, 0, N, N); specks(2500, .05, N / 60); for (let i = 0; i < 4; i++) if (i % 2) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect((i + .14) * q, 0, q * .5, N); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect((i + .64) * q, 0, q * .12, N); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect((i + .02) * q, 0, q * .12, N); }
      for (let j = 0; j < 4; j++) { g.fillStyle = '#f4f4f4'; g.fillRect(0, j * q, N, q * .05); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, (j + .05) * q, N, q * .025); for (let i = 0; i < 4; i++) for (const [x, w] of i % 2 ? [[.21, .16], [.42, .16]] : [[.5, .22]]) { const v = 62 + 60 * R() | 0; g.fillStyle = '#f7f7f7'; g.fillRect((i + x - .035) * q, (j + .24) * q, (w + .07) * q, q * .55); g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect((i + x) * q, (j + .28) * q, w * q, q * .46); g.fillStyle = 'rgba(245,245,245,.9)'; g.fillRect((i + x) * q, (j + .5) * q, w * q, q * .025); if (R() < .4) { g.fillStyle = 'rgba(200,192,176,.8)'; g.fillRect((i + x) * q, (j + .28) * q, w * q, q * .2); } } } }
    if (name === 'tower') { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, N, N); const q = N / 8; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = 44 + 40 * R() | 0; g.fillStyle = `rgb(${v},${v + 5},${v + 12})`; g.fillRect((i + .17) * q, (j + .16) * q, q * .66, q * .62); } }
    const t = K.tex(c, true); t.anisotropy = 8; return skins[name] = t;
  }

  // Windows and doors, sixteen to a sheet: white joinery over dark glass, and a second sheet saying which of it shines.
  const PANE = { sash: 0, blind: 1, shade: 2, plain: 3, grid: 4, triple: 5, steel: 6, slide: 7, garage: 8, lites: 9, boards: 10, door: 11, doors: 12, shop: 13, lobby: 14, dark: 15 };
  let sheets = null; function panes() {
    if (sheets) return sheets; const N = small() ? 1024 : 2048, q = N / 4, a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = b.width = b.height = N; const g = a.getContext('2d'), r = b.getContext('2d'), R = K.rng(4242); r.fillStyle = '#00d000'; r.fillRect(0, 0, N, N);
    let X = 0, Y = 0; const F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + x * q, Y + y * q, w * q, h * q); };
    const glass = (x, y, w, h, o = {}) => { const G = g.createLinearGradient(X + x * q, Y + y * q, X + (x + w * .4) * q, Y + (y + h) * q); G.addColorStop(0, '#3b4650'); G.addColorStop(.5, '#1c2329'); G.addColorStop(1, '#0f1317'); g.fillStyle = G; g.fillRect(X + x * q, Y + y * q, w * q, h * q);
      if (o.drape) for (const s of [0, 1]) { const dw = w * o.drape; for (let i = 0; i < 6; i++) F(s ? x + w - dw + i * dw / 6 : x + i * dw / 6, y, dw / 6 + .002, h, i & 1 ? '#8f897c' : '#a39c8d'); }
      if (o.blind) { F(x, y, w, h * o.blind, '#a7a294'); for (let i = 0; i < h * o.blind * 42; i++) F(x, y + i / 42, w, .006, '#7d786c'); }
      r.fillStyle = '#001a00'; r.fillRect(X + x * q, Y + y * q, w * q, h * q); };
    const cell = (n, f) => { X = (n % 4) * q; Y = floor(n / 4) * q; g.fillStyle = '#efefec'; g.fillRect(X, Y, q, q); f(); };
    const edge = (x, y, w, h) => { F(x - .008, y - .008, w + .016, .012, 'rgba(0,0,0,.45)'); F(x - .008, y, .012, h, 'rgba(0,0,0,.35)'); };
    const hung = o => { for (const [y, h] of [[.05, .43], [.52, .43]]) { edge(.09, y, .82, h); glass(.09, y, .82, h, o && (o.blind ? { ...o, blind: min(1, max(0, (o.blind - (y > .5 ? .5 : 0)) * 2)) } : o)); } F(.05, .48, .9, .012, 'rgba(0,0,0,.4)'); };
    cell(0, () => hung({ drape: .2 })); cell(1, () => hung({ blind: .62 })); cell(2, () => hung({ blind: .34, drape: .14 })); cell(3, () => hung());
    cell(4, () => { for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) for (let m = 0; m < 2; m++) { const x = .06 + i * .45 + m * .218; edge(x, .05 + j * .23, .2, .21); glass(x, .05 + j * .23, .2, .21); } });
    cell(5, () => { for (const [x, w] of [[.03, .2], [.27, .46], [.77, .2]]) { edge(x, .06, w, .2); glass(x, .06, w, .2); edge(x, .3, w, .64); glass(x, .3, w, .64, { drape: x === .27 ? .16 : 0 }); } });
    cell(6, () => { g.fillStyle = '#5a5f60'; g.fillRect(X, Y, q, q); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) glass(.03 + i * .24, .03 + j * .19, .22, .17); });
    cell(7, () => { glass(.04, .05, .45, .9, { drape: .1 }); glass(.51, .05, .45, .9); });
    const panel = (x, y, w, h) => { F(x, y, w, h, 'rgba(0,0,0,.24)'); F(x + .012, y + .012, w - .012, h - .012, 'rgba(255,255,255,.5)'); F(x + .012, y + .012, w - .026, h - .026, '#e2e2de'); };
    cell(8, () => { for (let j = 0; j < 4; j++) { F(0, j * .25, 1, .012, 'rgba(0,0,0,.5)'); for (let i = 0; i < 4; i++) panel(.03 + i * .24, .04 + j * .25, .21, .17); } });
    cell(9, () => { for (let j = 1; j < 4; j++) { F(0, j * .25, 1, .012, 'rgba(0,0,0,.5)'); for (let i = 0; i < 4; i++) panel(.03 + i * .24, .04 + j * .25, .21, .17); } for (let i = 0; i < 4; i++) glass(.035 + i * .24, .05, .2, .15); });
    cell(10, () => { for (let i = 0; i < 14; i++) { F(i / 14, 0, .006, 1, 'rgba(0,0,0,.4)'); F(i / 14, 0, 1 / 14, 1, `rgba(0,0,0,${R() * .07})`); } F(.495, 0, .012, 1, 'rgba(0,0,0,.7)'); F(0, .1, 1, .02, 'rgba(0,0,0,.2)'); });
    cell(11, () => { panel(.12, .58, .33, .34); panel(.55, .58, .33, .34); edge(.13, .08, .74, .44); glass(.13, .08, .74, .44, { drape: .3 }); F(.89, .52, .05, .04, '#8a7444'); });
    cell(12, () => { for (const x of [.04, .54]) { panel(x + .04, .62, .34, .3); edge(x + .04, .08, .34, .48); glass(x + .04, .08, .34, .48, { drape: .3 }); } F(.494, 0, .012, 1, 'rgba(0,0,0,.6)'); });
    cell(13, () => { F(0, .84, 1, .16, '#55524c'); glass(.02, .03, .47, .8); glass(.51, .03, .47, .8); F(.02, .2, .96, .014, '#d8d8d4'); });
    cell(14, () => { g.fillStyle = '#4a4338'; g.fillRect(X, Y, q, q); glass(.04, .03, .44, .94); glass(.52, .03, .44, .94); for (let i = 0; i < 9; i++) F(.06 + i * .105, .03, .01, .94, '#7b6c4e'); F(.03, .3, .94, .012, '#7b6c4e'); });
    cell(15, () => glass(0, 0, 1, 1));
    const m = K.tex(a, true), v = K.tex(b, false); m.anisotropy = v.anisotropy = 8; for (const t of [m, v]) t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return sheets = { m, v };
  }
  // one of them on the wall at hand: from (x0, y0) to (x1, y1), z out from it
  function pane(k, n, x0, y0, x1, y1, z, col = '#ffffff', v = 1) { const i = PANE[n], e = .004, a = (i % 4) / 4 + e, b = (i % 4 + 1) / 4 - e, t = 1 - floor(i / 4) / 4 - e, d = 1 - (floor(i / 4) + 1) / 4 + e; k.pane.tint(col, v); k.pane.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [[a, d], [b, d], [b, t], [a, t]]); }

  // ---------------------------------------------------------------- a site
  const relief = g => { const raw = atob(g.h), h = new Float32Array(g.nx * g.nz); let first = 0; for (let j = 0, i = 0; j < g.nz; j++) { let at = first; for (let q = 0; q < g.nx; q++, i++) { const v = raw.charCodeAt(i); at += v > 127 ? v - 256 : v; if (!q) first = at; h[i] = at; } } return h; };
  const surface = (g, h, s) => (x, z) => { const u = clamp((x - g.x0) / g.cell, 0, g.nx - 1.001), v = clamp((z - g.z0) / g.cell, 0, g.nz - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * g.nx + i, A = h[q], B = h[q + 1], C = h[q + g.nx], D = h[q + g.nx + 1]; return s * (a + b < 1 ? A + (B - A) * a + (C - A) * b : D + (C - D) * (1 - a) + (B - D) * (1 - b)); };
  const GROUND = { yard: 0, walk: 1, road: 2, bed: 3, house: 4 };
  async function site(S, name, o = {}) {
    const [D, C] = await Promise.all([load(name), load('city')]), H0 = surface(D.g, relief(D.g), .02), [x0, z0, x1, z1] = D.win;
    const k = { S, D, C, name, o, H: H0, H0, win: D.win, R: K.rng(name.length * 911 + 7), year: o.year || 2024, sum: {}, mouths: [], eyes: o.eyes || [[0, 0]], night: false };
    for (const n of ['siding', 'shingle', 'scallop', 'stucco', 'brick', 'ashlar', 'trim', 'tile', 'roof', 'pane', 'paint', 'metal', 'wood', 'glass', 'walk', 'slab', 'tar', 'pavers', 'yard', 'kerb', 'mark', 'far', 'tower', 'hill', 'sign', 'rail']) k[n] = new Batch();
    k.B = D.b.map(([g, t, p, yr, st, use, ring, e, bays], i) => { const r = pts(ring), X = r.map(q => q[0]), Z = r.map(q => q[1]), b = { i, g: g / 100, top: t / 100, peak: p / 100, yr, st, use, ring: r, e, bays: [], area: abs(area(r)), box: [min(...X), min(...Z), max(...X), max(...Z)] }; for (let j = 0; j < bays.length; j += 4) b.bays.push([bays[j], bays[j + 1] / 10, bays[j + 2] / 10, bays[j + 3] / 10]); b.x = (b.box[0] + b.box[2]) / 2; b.z = (b.box[1] + b.box[3]) / 2; b.d = min(...k.eyes.map(q => hypot(max(b.box[0] - q[0], 0, q[0] - b.box[2]), max(b.box[1] - q[1], 0, q[1] - b.box[3])))); return b; });
    // what is where, in half metres
    const s = 2, W = (x1 - x0) * s, Hh = (z1 - z0) * s, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(s, 0, 0, s, -x0 * s, -z0 * s); const fill = (l, v) => { g.fillStyle = g.strokeStyle = `rgb(${v * 40},0,0)`; g.lineWidth = .3; for (const f of l) { g.beginPath(); for (let i = 0; i < f.length; i += 2) g[i ? 'lineTo' : 'moveTo'](f[i] / 10, f[i + 1] / 10); g.closePath(); g.fill(); g.stroke(); } };
    fill(D.walk, 1); fill(D.bed || [], 3); fill(D.road.concrete.concat(D.road.asphalt), 2); if (D.curl) { g.strokeStyle = 'rgb(80,0,0)'; g.lineWidth = D.curl.w / 10; g.beginPath(); pts(D.curl.l).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); } fill(D.b.map(b => b[6]), 4);
    const px = g.getImageData(0, 0, W, Hh).data; k.surf = (x, z) => { const i = floor((x - x0) * s), j = floor((z - z0) * s); return i < 0 || j < 0 || i >= W || j >= Hh ? -1 : round(px[4 * (j * W + i)] / 40); };
    if (D.curl) { const q = D.curl.bed, f = surface(q, relief(q), .02), a = q.x0 + 1, b = q.z0 + 1, e = q.x0 + (q.nx - 2) * q.cell, d = q.z0 + (q.nz - 2) * q.cell; k.H = (x, z) => { if (x < a || x > e || z < b || z > d) return H0(x, z); const t = clamp(min(x - a, e - x, z - b, d - z) / 1.5, 0, 1); return lerp(H0(x, z), f(x, z), t); }; }
    // how high above the ground a piece lies: as asked, but never through the brick beside it; and how far off the brick is
    k.tuck = (x, z, up) => up; k.offBrick = () => 99; if (D.curl) { const P = pts(D.curl.l), n = P.length, w = D.curl.w / 20, near = (x, z) => { let m = 1e9, j = 0; for (let i = 0; i < n; i++) { const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < m) { m = d; j = i; } } return [sqrt(m) - w, j]; }; k.offBrick = (x, z) => near(x, z)[0]; k.floorOf = (x, z) => D.curl.h[near(x, z)[1]] / 100; k.tuck = (x, z, up) => { const [d, j] = near(x, z); return d > .55 || j < 6 || j > n - 7 ? up : min(up, D.curl.h[j] / 100 - k.H(x, z) - (up > 0 ? .12 : .2)); }; }
    const cells = new Map(); for (const b of k.B) for (let i = floor(b.box[0] / 16); i <= floor(b.box[2] / 16); i++) for (let j = floor(b.box[1] / 16); j <= floor(b.box[3] / 16); j++) { const q = i * 4096 + j; (cells.get(q) || cells.set(q, []).get(q)).push(b); }
    k.house = (x, z) => (cells.get(floor(x / 16) * 4096 + floor(z / 16)) || []).find(b => x > b.box[0] && x < b.box[2] && z > b.box[1] && z < b.box[3] && inside(b.ring, x, z));
    k.solid = (x, z) => { const b = k.house(x, z), y = (k.floorAt ? k.floorAt(x, z) : k.H(x, z)) + .55; return b ? max(y, b.top, b.peak) + 1 : y; }; k.keep = []; k.blocked = (x, y, z) => k.keep.some(q => hypot(x - q[0], z - q[1]) < q[2] && y < q[3] && !(y < q[4]));      // where the camera may not go: [x, z, radius, top, bottom]
    k.post = (x, z, h, r = .55) => k.keep.push([x, z, r, k.H(x, z) + h]);
    k.lift = (x, z) => { let c = 0; for (const m of k.mouths) { const a = x - m.x, b = z - m.z; if (abs(a) > 7 || abs(b) > 7) continue; const u = abs(a * m.tx + b * m.tz), v = abs(a * m.nx + b * m.nz); c = max(c, clamp((m.w / 2 + .75 - u) / .7, 0, 1) * clamp((1.35 - v) / .9, 0, 1)); } return .15 - .125 * c; };
    // the ground as it is walked on, with its slope over r metres to each side: for the shade where things touch it (core/look.js).
    // Where it steps, at a wall or beside the brick, nothing flat lies on it: a depth no patch is drawn at.
    k.lie = (x, z, r) => { const H = k.floorAt || k.H, y = H(x, z), a = H(x + r, z), b = H(x - r, z), c = H(x, z + r), d = H(x, z - r), q = k.offBrick(x, z); return q > 0 && q < r + 1.1 || max(abs(a + b - 2 * y), abs(c + d - 2 * y)) > .3 ? [-1e4, 0, 0] : [y + (k.surf(x, z) === 1 ? k.lift(x, z) : 0), (a - b) / (2 * r), (c - d) / (2 * r)]; };
    // the yard or park reached from a point without crossing a street, on a 2 m grid
    k.region = (x, z) => { const nx = ceil((x1 - x0) / 2), nz = ceil((z1 - z0) / 2), on = new Uint8Array(nx * nz), q = [[floor((x - x0) / 2), floor((z - z0) / 2)]]; while (q.length) { const [i, j] = q.pop(); if (i < 0 || j < 0 || i >= nx || j >= nz || on[j * nx + i] || k.surf(x0 + i * 2 + 1, z0 + j * 2 + 1) !== 0) continue; on[j * nx + i] = 1; q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } return (a, b) => { const i = floor((a - x0) / 2), j = floor((b - z0) / 2); return i >= 0 && j >= 0 && i < nx && j < nz && !!on[j * nx + i]; }; };
    k.finish = () => finish(k); return k;
  }

  // Flat pieces laid over the ground: each is cut along the ground's own triangles, so nothing floats or sinks.
  function drape(k, b, list, up, o = {}) {
    const { x0, z0, cell: c } = o.grid || k.D.g, y = o.H || k.H, half = (r, f) => { const q = []; for (let i = 0; i < r.length; i++) { const a = r[i], e = r[(i + 1) % r.length], u = f(a), v = f(e); if (u >= -1e-9) q.push(a); if (u > 1e-9 && v < -1e-9 || u < -1e-9 && v > 1e-9) { const t = u / (u - v); q.push([a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t]); } } return q; };
    for (const f of list) { const r = pts(f), Z = r.map(p => p[1]), j0 = floor((min(...Z) - z0) / c), j1 = floor((max(...Z) - z0 - 1e-6) / c);
      for (let j = j0; j <= j1; j++) { const za = z0 + j * c, row = half(half(r, p => p[1] - za), p => za + c - p[1]); if (row.length < 3) continue; const X = row.map(p => p[0]), i0 = floor((min(...X) - x0) / c), i1 = floor((max(...X) - x0 - 1e-6) / c);
        for (let i = i0; i <= i1; i++) { const xa = x0 + i * c, sq = half(half(row, p => p[0] - xa), p => xa + c - p[0]); if (sq.length < 3) continue; const g = p => (p[0] - xa) + (p[1] - za) - c;
          for (const t of [half(sq, p => -g(p)), half(sq, g)]) { if (t.length < 3) continue; if (area(t) < 0) t.reverse(); if (area(t) < 2e-3) continue; const P = t.map(p => [p[0], y(p[0], p[1]) + (typeof up === 'function' ? up(p[0], p[1]) : up), p[1]]); for (let m = 1; m + 1 < P.length; m++) b.tri(P[0], P[m + 1], P[m]); } } } }
  }
  // a line resampled so that no step is longer than d; [x, z, the way it runs]
  function walkAlong(P, d) { const o = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, ceil(L / d)); if (L < .01) continue; for (let j = 0; j < n + (i + 2 === P.length ? 1 : 0); j++) o.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n), (b[0] - a[0]) / L, (b[1] - a[1]) / L]); } return o; }
  // a band along a line, lying on the ground: from a to b metres to the right of it
  function band(k, s, P, a, b, y, o = {}) { const q = walkAlong(P, o.step || 1), e = i => { const [x, z, dx, dz] = q[i], p = q[max(0, i - 1)], m = hypot(dx + p[2], dz + p[3]) || 1, tx = (dx + p[2]) / m, tz = (dz + p[3]) / m, f = 1 / max(.5, tx * dx + tz * dz), g = w => { const X = x - tz * w * f, Z = z + tx * w * f; return [X, (o.H || k.H)(X, Z) + y, Z]; }; return [g(a), g(b)]; }; let p = e(0), at = 0; for (let i = 1; i < q.length; i++) { const n = e(i); at += hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (!(o.dash && at % (o.dash * 2) > o.dash) && !(o.where && !o.where(q[i][0], q[i][1]))) s.quad(p[0], p[1], n[1], n[0]); p = n; } }

  function streets(k) {
    const { D, H } = k, lift = k.lift;
    // a plain bed under all of it, so that the hairlines where two pieces meet show ground and not the bay far below
    { const [x0, z0, x1, z1] = k.win, q = 4, nx = ceil((x1 - x0) / q), nz = ceil((z1 - z0) / q), v = (i, j) => { const x = min(x1, x0 + i * q), z = min(z1, z0 + j * q); return [x, min(H(x, z), k.offBrick(x, z) < 4 ? k.floorOf(x, z) : 1e9) - .3, z]; }, V = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) V.push(v(i, j)); k.tar.tint('#67645e'); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const e = j * (nx + 1) + i; k.tar.quad(V[e + nx + 1], V[e + nx + 2], V[e + 1], V[e]); } }
    k.slab.tint('#838079'); drape(k, k.slab, D.road.concrete, (x, z) => k.tuck(x, z, 0)); k.tar.tint('#6b6966'); drape(k, k.tar, D.road.asphalt, (x, z) => k.tuck(x, z, 0));
    k.walk.tint('#a5a199'); drape(k, k.walk, D.walk, (x, z) => k.tuck(x, z, lift(x, z))); k.yard.tint(k.o.yard || '#7b8160'); drape(k, k.yard, D.yard, (x, z) => k.tuck(x, z, .12));
    // kerbs: a stone's width, dropped at each driveway; red where nobody may stop, near the corners
    for (const f of D.kerb) { const q = walkAlong(pts(f), .7); for (let i = 0; i + 1 < q.length; i++) { const [X, W, dx, dz] = q[i], x = X - dx * .04, z = W - dz * .04, u = q[i + 1][0] + dx * .04, w = q[i + 1][1] + dz * .04; if (k.surf(x - dz * .7, z + dx * .7) !== 2 && k.surf(x + dz * .7, z - dx * .7) !== 2) continue; const off = k.offBrick(x, z); if (off < .9) continue; const a = lift(x, z), b = lift(u, w), y = H(x, z), v = H(u, w), r = abs(dx * (q[min(q.length - 1, i + 6)][3]) - dz * (q[min(q.length - 1, i + 6)][2])) + abs(dx * q[max(0, i - 6)][3] - dz * q[max(0, i - 6)][2]) > .12, s = k.kerb; s.tint(r && off > 9 ? '#7d4038' : '#a19d94', .86 + .22 * hash(i)); const n = .08, A = [[x + dz * n, z - dx * n], [x - dz * n, z + dx * n]], B = [[u + dz * n, w - dx * n], [u - dz * n, w + dx * n]], p = (e, h) => [e[0], h, e[1]];
      s.quad(p(A[0], y - .25), p(B[0], v - .25), p(B[0], v + b + .014), p(A[0], y + a + .014)); s.quad(p(B[1], v - .25), p(A[1], y - .25), p(A[1], y + a + .014), p(B[1], v + b + .014)); s.quad(p(A[0], y + a + .014), p(B[0], v + b + .014), p(B[1], v + b + .014), p(A[1], y + a + .014)); } }
    // the cable car's tracks: two rails and the slot the grip reaches down through, steel covers, a band of older concrete
    const steel = '#4e4c49'; for (const f of D.rail) { const P = pts(f); k.mark.tint('#625e57'); band(k, k.mark, P, -.98, .98, .02); k.rail.tint(steel); for (const w of [-.535, .535]) band(k, k.rail, P, w - .05, w + .05, .045); k.rail.tint('#45423e'); band(k, k.rail, P, -.09, .09, .043); k.rail.tint('#161514'); band(k, k.rail, P, -.017, .017, .048); k.rail.tint('#6a6762'); walkAlong(P, 9).forEach(([x, z, dx, dz], i) => { if (i % 2) frame(x, H(x, z), z, dx, dz, () => { const s = (H(x + dx, z + dz) - H(x - dx, z - dz)) / 2; k.metal.quad([-.4, .03 - .4 * s, .42], [.4, .03 + .4 * s, .42], [.4, .03 + .4 * s, .12], [-.4, .03 - .4 * s, .12]); }); }); }
    // zebra crossings, bar by bar, only on the roadway
    k.mark.tint('#cfccc2'); for (const f of D.cross) { const P = pts(f); for (const [x, z, dx, dz] of walkAlong(P, .95)) if (k.surf(x, z) === 2 && !(k.o.noCross && k.o.noCross(x, z))) band(k, k.mark, [[x - dz * 1.5, z + dx * 1.5], [x + dz * 1.5, z - dx * 1.5]], -.2, .2, .032, { step: .75 }); }
    for (const [col, w, a, b, l, dash] of k.o.lines || []) { k.mark.tint(col); band(k, k.mark, l, a - w / 2, a + w / 2, .034, { dash, where: b ? (x, z) => k.surf(x, z) === 2 && b(x, z) : (x, z) => k.surf(x, z) === 2 }); }
    // the edge of what is modelled goes down behind the first houses of the backdrop
    const [x0, z0, x1, z1] = k.win; k.yard.tint('#6b6a5c'); for (const [a, b] of [[[x0, z1], [x0, z0]], [[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]]]) { const q = walkAlong([a, b], 4); for (let i = 0; i + 1 < q.length; i++) { const p = q[i], e = q[i + 1], y = k.H0(p[0], p[1]) + .1, v = k.H0(e[0], e[1]) + .1; k.yard.quad([e[0], v - 9, e[1]], [p[0], y - 9, p[1]], [p[0], y, p[1]], [e[0], v, e[1]]); k.yard.quad([p[0], y - 9, p[1]], [e[0], v - 9, e[1]], [e[0], v, e[1]], [p[0], y, p[1]]); } }
  }
  // steps up a public way: each a tread and its riser, following the ground, with a rail on either side
  function steps(k, P, w, o = {}) {
    const q = walkAlong(P, .12), H = o.H || k.H, rise = .155; let y = H(q[0][0], q[0][1]) + .04, from = 0; const s = o.on || k.trim; s.tint(o.col || '#9d988e');
    const flip = H(q[q.length - 1][0], q[q.length - 1][1]) < y; if (flip) { q.reverse(); for (const p of q) { p[2] = -p[2]; p[3] = -p[3]; } y = H(q[0][0], q[0][1]) + .04; }
    const tread = (i, j, y) => { const [x, z, dx, dz] = q[i], L = hypot(q[j][0] - x, q[j][1] - z); if (L < .02) return; const c = (q[j][0] - x) / L, e = (q[j][1] - z) / L; frame(x, 0, z, c, e, () => { s.box(0, y - rise - .5, -w / 2, L + .03, y, w / 2); }); };
    for (let i = 1; i < q.length; i++) if (H(q[i][0], q[i][1]) + .04 > y + rise || i === q.length - 1) { tread(from, i, y); from = i; y += rise; }
    if (o.cheek !== false) for (const e of [-1, 1]) { const A = walkAlong(P, .8); for (let i = 0; i + 1 < A.length; i++) { const f = (p, w) => [p[0] - p[3] * e * w, p[1] + p[2] * e * w], a = f(A[i], w / 2 - .02), b = f(A[i + 1], w / 2 - .02), c = f(A[i], w / 2 + .16), d = f(A[i + 1], w / 2 + .16), ya = H(A[i][0], A[i][1]) + .3, yb = H(A[i + 1][0], A[i + 1][1]) + .3, V = (p, y) => [p[0], y, p[1]], q = (...v) => e > 0 ? s.quad(...v) : s.quad(v[1], v[0], v[3], v[2]); q(V(b, yb - 1), V(a, ya - 1), V(a, ya), V(b, yb)); q(V(c, ya - 1.6), V(d, yb - 1.6), V(d, yb), V(c, ya)); q(V(a, ya), V(c, ya), V(d, yb), V(b, yb)); } }
    if (o.rail === false) return; const c = o.railCol || '#1f2322'; k.paint.tint(c); const R = walkAlong(P, 1.5); for (const e of o.sides || [-1, 1]) { let p = null; for (const [x, z, dx, dz] of R) { const X = x - dz * e * (w / 2 + .07), Z = z + dx * e * (w / 2 + .07), y = H(x, z) + .2, n = [X, y + .92, Z]; k.paint.bar([X, y - .3, Z], n, .035); if (p) { k.paint.bar(p, n, .045); k.paint.bar([p[0], p[1] - .45, p[2]], [n[0], n[1] - .45, n[2]], .025); } p = n; } }
  }

  // ---------------------------------------------------------------- the city round about
  function backdrop(k, o = {}) {
    const { C, D, S } = k, g = C.g, h = relief(g), Y = surface(g, h, .5), at = SF.SITES[k.name], KZ = 110574, KX = 111320 * cos(at[0] * PI / 180), kx = 111320 * cos(C.at[0] * PI / 180), dx = (C.at[1] - at[1]) * KX, dz = (at[0] - C.at[0]) * KZ, f = KX / kx, sea = -D.datum, X = x => x * f + dx, Z = z => z + dz;
    const [x0, z0, x1, z1] = k.win, ground = (x, z) => Y((x - dx) / f, z - dz) - D.datum, out = (x, z, m = 0) => x < x0 - m || x > x1 + m || z < z0 - m || z > z1 + m; k.cityAt = ground;
    const parks = C.park.map(p => { const r = []; for (let i = 0; i < p.length; i += 2) r.push([X(p[i]), Z(p[i + 1])]); const xs = r.map(q => q[0]), zs = r.map(q => q[1]); return { r, b: [min(...xs), min(...zs), max(...xs), max(...zs)] }; }), park = (x, z) => parks.some(p => x > p.b[0] && x < p.b[2] && z > p.b[1] && z < p.b[3] && inside(p.r, x, z)); k.park = park;
    // hills: the land the houses stand on, let down a little so that the modelled streets lie over it, left out under them
    const c = g.cell, low = (x, z) => { const y = ground(x, z), a = max(x0 - x, x - x1, z0 - z, z - z1); return y + D.datum < 1.2 ? sea - 3 : y - (a < 60 ? 2.5 : .6); };
    for (let j = 0; j + 1 < g.nz; j++) for (let i = 0; i + 1 < g.nx; i++) { const a = X(g.x0 + i * c), b = X(g.x0 + (i + 1) * c), u = Z(g.z0 + j * c), v = Z(g.z0 + (j + 1) * c); if (a > x0 && b < x1 && u > z0 && v < z1) continue; const y = [low(a, u), low(b, u), low(b, v), low(a, v)]; if (max(...y) < sea - 1) continue; k.hill.tint(park((a + b) / 2, (u + v) / 2) ? '#5a6643' : hypot(a, u) > 700 ? '#76736b' : '#6f6d66', .92 + .14 * hash(i * 31 + j)); k.hill.quad([a, y[3], v], [b, y[2], v], [b, y[1], u], [a, y[0], u]); }
    const COL = ['#d3cab8', '#c9b996', '#b9bcb4', '#d6c4a6', '#9fa9a6', '#cda78c', '#a9b8bd', '#dcd6c6', '#a98668', '#c29f88', '#cfc9bb', '#8f9c97', '#d3c7a2', '#b48f86', '#e2ddcf', '#7f8d96'], ROOF = ['#8f8b84', '#a19d96', '#77736d', '#b3afa8', '#6b6762'], raw = atob(C.round[k.name]), N = raw.length / 8, b2 = i => raw.charCodeAt(i), i16 = i => { const v = b2(i) | b2(i + 1) << 8; return v > 32767 ? v - 65536 : v; }; let n = 0;
    const box = (s, x, z, l, w, t, y, h, col, uv) => frame(x, 0, z, cos(t), sin(t), () => { s.tint(col); for (const [a, b, L] of [[[-l, w], [l, w], 2 * l], [[l, w], [l, -w], 2 * w], [[l, -w], [-l, -w], 2 * l], [[-l, -w], [-l, w], 2 * w]]) { const m = max(1, round(L / uv)) / 4, v = max(1, round((h - y) / 3.2)) / 4; s.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], [[0, 0], [m, 0], [m, v], [0, v]]); s.quad([a[0], y - 9, a[1]], [b[0], y - 9, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], [[.005, .93], [.01, .93], [.01, .931], [.005, .931]]); } });
    for (let i = 0; i < N; i++) { const e = i * 8, x = i16(e) / 10, z = i16(e + 2) / 10, l = b2(e + 4) / 4, w = b2(e + 5) / 4, t = b2(e + 6) / 255 * PI, H = b2(e + 7) / 5; if (!out(x, z, -3) || o.clear && o.clear(x, z)) continue; const g0 = ground(x, z), r = hash(i * 1.7), d = hypot(x, z), hy = g0 + H, C_ = cos(t), S_ = sin(t), y = max(hy - H * 1.9, min(g0, ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([p, q]) => ground(x + C_ * l * p - S_ * w * q, z + S_ * l * p + C_ * w * q)))), col = COL[floor(r * COL.length)]; n++; box(k.far, x, z, l, w, t, y, hy, col, 3); k.roof.tint(ROOF[floor(hash(i) * ROOF.length)]); frame(x, 0, z, cos(t), sin(t), () => k.roof.quad([-l, hy - .1, w], [l, hy - .1, w], [l, hy - .1, -w], [-l, hy - .1, -w])); if (d < 330) { k.trim.tint(col, 1.06); frame(x, 0, z, cos(t), sin(t), () => { k.trim.box(-l - .25, hy - .5, -w - .25, l + .25, hy + .12, w + .25, ''); if (r > .35) k.far.box(-l * .3, hy, -w * .25, l * .1, hy + 2.2, w * .2); }); } }
    const TOW = ['#cfcac0', '#8f8c86', '#b9ab98', '#d9d6cf', '#6f7479', '#a99c8b', '#c2c4c4', '#4f4a46', '#d2c7b4', '#8a949b'];
    C.tall.forEach(([gy, H, r], i) => { const p = []; for (let j = 0; j < r.length; j += 2) p.push([X(r[j]), Z(r[j + 1])]); const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length; if (!out(cx, cz, -2) || o.noTall && o.noTall(cx, cz, H)) return; const y = gy - D.datum, R = wind(p), s = k.tower; s.tint(TOW[floor(hash(i * 3.1) * TOW.length)]); let u = 0; R.forEach((a, j) => { const b = R[(j + 1) % R.length], L = hypot(b[0] - a[0], b[1] - a[1]), U = u + L / 28; s.quad([b[0], y - 8, b[1]], [a[0], y - 8, a[1]], [a[0], y + H, a[1]], [b[0], y + H, b[1]], [[u, -8 / 28], [U, -8 / 28], [U, H / 28], [u, H / 28]].map(q => [-q[0], q[1]])); u = U; }); k.roof.tint('#7a7772'); k.roof.flat(R, y + H); if (H > 60) { const [bx, bz, l, w] = [cx, cz, 5, 4]; k.roof.box(bx - l, y + H, bz - w, bx + l, y + H + 5, bz + w); } });
    K.water(S, { w: 24000, d: 24000, y: sea + .2, col: o.water || '#48616b', rep: 700, rough: .3 });
    // across the bay: Yerba Buena and Treasure Islands, Alcatraz, Angel Island, Marin and the hills behind Oakland, drawn in to where the haze lets them show
    const P = (la, lo) => [(lo - at[1]) * KX, (at[0] - la) * KZ], blob = (la, lo, rx, rz, h, col, m = 1) => { let [x, z] = P(la, lo); x *= m; z *= m; rx *= m; rz *= m; const q = 28, L = 5; k.hill.tint(col); const v = (i, j) => { const a = i / q * 2 * PI, r = 1 - j / L, e = 1 + .16 * sin(a * 3 + la * 90) + .1 * sin(a * 7 + lo * 40); return [x + cos(a) * rx * r * e, sea - 1 + h * m * (1 - r * r) * (.86 + .14 * sin(a * 2 + j)) + (m < 1 ? 0 : 0), z + sin(a) * rz * r * e]; }; for (let j = 0; j < L; j++) for (let i = 0; i < q; i++) k.hill.quad(v(i + 1, j), v(i, j), v(i, j + 1), v(i + 1, j + 1)); };
    blob(37.8098, -122.3660, 420, 330, 104, '#5f6a4d'); blob(37.8235, -122.3705, 560, 900, 7, '#8a8a7c'); blob(37.8267, -122.4230, 250, 130, 40, '#8d8872'); blob(37.8600, -122.4310, 1400, 1200, 235, '#6b7558'); blob(37.8500, -122.4850, 1500, 1500, 190, '#6b7558');
    for (let i = 0; i < 17; i++) { const la = 37.70 + i * .017; blob(la, -122.205 - i * .0038 + .014 * sin(i * 2), 2600, 2100, 330 + 120 * sin(i * 1.3), i % 2 ? '#7b8474' : '#747d6d', .42); }
    k.sum.round = n;
  }

  // ---------------------------------------------------------------- into the scene
  function finish(k) {
    const S = k.S, tex = (n, w, h = w, own) => { const t = (own || skin)(n).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / w, 1 / h); return t; };
    // Every finish is the engine's (core/surfaces.js), by name and bare: the numbers below are the scene's own, no wear or limit is added.
    const std = (as, t, rough, bump, x = {}) => K.surface(as, { bare: true, map: t || null, vertexColors: true, roughness: rough, metalness: 0, ...(as === 'glass' ? { envMapIntensity: 1 } : {}), ...(t && bump && !small() ? { bumpMap: t, bumpScale: bump } : {}), ...x });
    const put = (n, m, name, o) => { const q = k[n].mesh(m, { name, ...o }); k.sum.tris = (k.sum.tris || 0) + k[n].p.length / 9; if (q) { q.userData.keep = true; S.add(q); } k[n].p = k[n].n = k[n].u = k[n].c = null; };
    put('siding', aged(std('paint', tex('siding', 1.26), .72, .02), .3), 'Siding'); put('shingle', aged(std('timber', tex('shingle', 1.3), .86, .02), .4), 'Shingle'); put('scallop', aged(std('timber', tex('scallop', 1.3), .8, .02), .3), 'Scallops'); put('stucco', aged(std('plaster', tex('stucco', 1.7), .88, .008), .42), 'Stucco'); put('brick', aged(std('stone', tex('brick', 2.25, 2.4, lskin), .92, .012), .5), 'Brick'); put('ashlar', aged(std('stone', tex('ashlar', 4.4, 3.6, lskin), .86, .02), .38), 'Masonry');
    put('trim', aged(std('paint', null, .66), .26), 'Trim'); put('tile', std('stone', tex('tile', 2.4), .8, .03), 'Tiles'); put('roof', std('matte', tex('gravel', 2.2), .96), 'Roofs'); put('wood', std('timber', tex('wood', 1.3, 1.3, lskin), .74, .01), 'Timber');
    const w = panes(); put('pane', K.surface('glass', { bare: true, map: w.m, roughnessMap: w.v, roughness: 1, metalness: .06, vertexColors: true, envMapIntensity: 1.15 }), 'Windows', { cast: false });
    put('paint', std('paint', null, .5, 0, { metalness: .08 }), 'Painted'); put('metal', std('metal', null, .42, 0, { metalness: .55 }), 'Metal', { cast: false }); put('glass', std('glass', null, .08, 0, { metalness: .3 }), 'Glass');
    put('walk', aged(std('concrete', tex('walk', 2.75), .93, .012), .42), 'Paving', { cast: false }); put('slab', aged(std('concrete', tex('slab', 4.6), .92, .01), .5), 'Road', { cast: false }); put('tar', aged(std('matte', tex('tar', 3.4), .94, .012), .4), 'Road', { cast: false }); put('pavers', aged(std('stone', tex('pavers', 1.72, 1.72), .88, .02), .4), 'Road', { cast: false }); put('yard', aged(std('matte', tex('grass', 2.4), .97), .5), 'Grass', { cast: false });
    put('kerb', aged(std('concrete', null, .82), .35), 'Paving');   // (one of the floors, for the shade at the foot of things)
    put('mark', aged(std('paint', null, .8, 0, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), .5), 'Markings', { cast: false });
    put('rail', std('steelwork', null, .5, 0, { metalness: .35, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 'Rails', { cast: false });
    put('far', std('matte', tex('block', 1), .82), 'Blocks'); put('tower', std('concrete', tex('tower', 1), .5, 0, { metalness: .1 }), 'Towers'); put('hill', std('matte', null, .97), 'Hills', { cast: false });
    if (k.signs) put('sign', K.surface('enamel', { bare: true, map: k.signs(), vertexColors: true, roughness: .55, metalness: 0, side: T.DoubleSide }), 'Signs');
  }
  const SITES = { california: [37.79195, -122.40925], lombard: [37.80210, -122.41860], buenavista: [37.76695, -122.44393] };
  return { site, streets, steps, backdrop, drape, band, walkAlong, frame, pane, skin, hash, pts, Batch, SITES };
})();
