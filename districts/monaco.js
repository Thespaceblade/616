// 616 | Monaco: the harbour front of Port Hercule between the Tabac corner and the swimming pool. The real quays, streets, buildings,
// hills and Grand Prix line from open data (data/monaco, made by tools/monaco). The place only: nothing of any event, and nothing of
// race week, which is districts/monaco-race.js.
//   MONACO.site(S, o)      -> a kit: the ground (k.H), the water (k.wet), the buildings (k.B), the circuit (k.lap) and the batches
//   MONACO.ground(k)       the hill, the quays with their walls, the streets       MONACO.sea(k)      the harbour
//   MONACO.buildings(k, { at })   the town: walls with their windows, balconies and awnings near `at`, tiled and flat roofs
//   MONACO.hills(k)        the Tete de Chien and the coast behind                  MONACO.trees(k)
//   MONACO.line(pts, step) a line walked at equal steps: [{ x, z, tx, tz, rx, rz, s }], r to the right of the way it runs
//   MONACO.ribbon(solid, line, [o0, y0], [o1, y1])   a strip along such a line, from o0 to o1 metres right of it
// Metres, +x east, +z south, y = 0 the water. The solids and skins come from the London set (districts/london.js), loaded first.
window.MONACO = (() => {
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor, ceil, round } = Math;
  const { Solid, wind, area, inset } = LONDON, { pts, inside, near, lerp, clamp, small, skin, aged } = LONDON.parts;
  const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
  const QUAY = 2;                                    // the quays above the water (tools/monaco/build.py)
  let data = null;
  const load = () => data || (data = fetch(`data/monaco/harbour.json${window.V616 && V616.d ? '?v=' + V616.d : ''}`).then(r => { if (!r.ok) throw new Error('data/monaco ' + r.status); return r.json(); }).catch(e => { data = null; throw e; }));
  function field(g) {                                // a grid of heights, read as the triangles it is drawn with
    const raw = atob(g.h), h = new Float32Array(raw.length / 2); for (let i = 0; i < h.length; i++) { const v = raw.charCodeAt(2 * i) | raw.charCodeAt(2 * i + 1) << 8; h[i] = (v > 32767 ? v - 65536 : v) / 10; }
    const cell = (i, j) => h[clamp(j, 0, g.nz - 1) * g.nx + clamp(i, 0, g.nx - 1)];
    const at = (x, z) => { const u = (x - g.x0) / g.cell, v = (z - g.z0) / g.cell, i = floor(u), j = floor(v), a = u - i, b = v - j; return a + b < 1 ? cell(i, j) + (cell(i + 1, j) - cell(i, j)) * a + (cell(i, j + 1) - cell(i, j)) * b : cell(i + 1, j + 1) + (cell(i, j + 1) - cell(i + 1, j + 1)) * (1 - a) + (cell(i + 1, j) - cell(i + 1, j + 1)) * (1 - b); };
    return { ...g, cellAt: cell, at };
  }

  function line(P, step = 2) {
    const out = [], R = []; let s = 0, u = 0; const n = P.length, q = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i + 1 < n; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n - 1, i + 2)], m = max(1, ceil(hypot(c[0] - b[0], c[1] - b[1]) / .5)); for (let j = 0; j < m; j++) R.push([q(a[0], b[0], c[0], d[0], j / m), q(a[1], b[1], c[1], d[1], j / m)]); } R.push(P[n - 1]);
    for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]); while (u <= L) { out.push({ x: lerp(a[0], b[0], L ? u / L : 0), z: lerp(a[1], b[1], L ? u / L : 0), s }); s += step; u += step; } u -= L; }
    out.forEach((p, i) => { const a = out[max(0, i - 1)], b = out[min(out.length - 1, i + 1)], l = hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.rx = -p.tz; p.rz = p.tx; }); return out;
  }
  // o and y may be numbers or functions of the point; uv in metres: across, along
  const val = (v, p) => typeof v === 'function' ? v(p) : v;
  function ribbon(sol, L, a, b, o = {}) {
    for (let i = 0; i + 1 < L.length; i++) { const p = L[i], q = L[i + 1], P = (w, e) => { const u = val(e[0], w); return [w.x + w.rx * u, val(e[1], w), w.z + w.rz * u]; }, f = o.uv || (() => 0);
      const uv = f && o.uv ? [[val(b[0], p), p.s], [val(b[0], q), q.s], [val(a[0], q), q.s], [val(a[0], p), p.s]].map(e => [e[0] * o.uv[0], e[1] * o.uv[1]]) : 0;
      sol.quad(P(p, b), P(q, b), P(q, a), P(p, a), uv); }
  }

  async function site(S, o = {}) {
    const D = await load(), k = { S, D, o, day: true, night: false, at: o.at || [0, 0], R: K.rng(1929), sum: {} };
    for (const n of ['old', 'flat', 'office', 'far', 'plain', 'roof', 'stone', 'paint', 'metal', 'road', 'pave', 'rail', 'glass', 'cloth', 'marks']) k[n] = new Solid();
    k.g = field(D.g); k.G = field(D.G); k.H = (x, z) => k.g.at(x, z);
    k.water = D.sea.map(([r, ...h]) => ({ r: pts(r), holes: h.map(pts) })); k.wet = (x, z) => k.water.some(w => inside(w.r, x, z) && !w.holes.some(q => inside(q, x, z)));
    k.shore = []; for (const w of k.water) for (const r of [w.r, ...w.holes]) r.forEach((a, i) => k.shore.push([a, r[(i + 1) % r.length]]));
    k.B = D.b.map(([y, e, r, kind, lev, , ring, ...holes], i) => { const R = wind(pts(ring)), c = R.reduce((s, p) => [s[0] + p[0] / R.length, s[1] + p[1] / R.length], [0, 0]); return { i, y: y / 10, e: e / 10, kind, lev, ring: R, holes: holes.map(q => wind(pts(q), true)), c }; });
    const boxes = k.B.map(b => { const X = b.ring.map(p => p[0]), Z = b.ring.map(p => p[1]); return [min(...X), min(...Z), max(...X), max(...Z), b]; });
    k.house = (x, z) => { for (const [a, b, c, d, q] of boxes) if (x > a && x < c && z > b && z < d && inside(q.ring, x, z)) return q; return null; };
    k.lap = pts(D.circuit); k.solid = (x, z) => { const h = k.house(x, z); return h ? h.y + h.e + 1 : max(k.H(x, z), 0) + .5; };
    k.finish = () => finish(k); return k;
  }

  // ---------------------------------------------------------------- surfaces
  // Walls: a tile of four bays by four storeys, drawn once in greys and near-whites and multiplied by each building's colour.
  //   old   La Condamine: tall windows with louvred shutters, a rail at the sill, a string course at every floor
  //   flat  the towers since the sixties: glazed doors the width of the flat behind a balcony's rail, in the shade of the one above
  //   office  bands of glass
  const tiles = {}, BAY = 3.2, FLOOR = 3.1;
  function wallTile(name) {
    if (tiles[name]) return tiles[name]; const N = small() ? 512 : 1024, q = N / 4, R = K.rng(name.length * 331 + 7), mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, c = mk(), g = c.getContext('2d'), c2 = mk(), r = c2.getContext('2d');
    g.fillStyle = '#ececea'; g.fillRect(0, 0, N, N); r.fillStyle = '#e0e0e0'; r.fillRect(0, 0, N, N); const u = v => v * q;
    for (let i = 0; i < 1500; i++) { const s = 2 + R() * N / 40, v = R() < .6 ? 90 : 255; g.fillStyle = `rgba(${v},${v},${v},${.05 * R()})`; g.fillRect(R() * N, R() * N, s * .5, s * 2.5); }
    const box = (x, y, w, h, col, rough) => { g.fillStyle = col; g.fillRect(x, y, w, h); if (rough != null) { const v = round(rough * 255); r.fillStyle = `rgb(${v},${v},${v})`; r.fillRect(x, y, w, h); } };
    const pane = (x, y, w, h) => { const d = .75 + R() * .5, G = g.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, `rgb(${22 * d | 0},${28 * d | 0},${34 * d | 0})`); G.addColorStop(1, `rgb(${58 * d | 0},${68 * d | 0},${76 * d | 0})`); g.fillStyle = G; g.fillRect(x, y, w, h); r.fillStyle = '#242424'; r.fillRect(x, y, w, h); if (R() < .45) box(x, y, w * (.2 + .3 * R()), h, `rgba(214,206,190,${.45 + .4 * R()})`, .8); };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = u(i), y = u(j);
      if (name === 'old') {
        const w = .3 + .02 * R(), x0 = x + u(.5 - w / 2), y0 = y + u(.16), h = u(.66); box(x0 - u(.035), y0 - u(.045), u(w + .07), h + u(.07), '#f8f8f6'); pane(x0, y0, u(w), h); box(x0 + u(w / 2) - 2, y0, 4, h, '#eceae2', .8); box(x0, y0 + h * .3, u(w), 3, '#eceae2', .8);
        const sh = ['#93a596', '#a9b3ad', '#8ea0a8', '#b9b4a4'][(i * 3 + j) % 4], shut = R() < .16; for (const s of [0, 1]) { const sx = shut ? x0 + s * u(w / 2) : s ? x0 + u(w + .02) : x0 - u(w / 2 + .02); box(sx, y0, u(w / 2), h, sh, .75); g.fillStyle = 'rgba(0,0,0,.2)'; for (let t = 0; t < 22; t++) g.fillRect(sx + 3, y0 + h * t / 22 + 2, u(w / 2) - 6, 2); }
        g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x0, y0, u(w), u(.03)); g.fillStyle = 'rgba(40,40,40,.75)'; for (let t = 0; t <= 9; t++) g.fillRect(x0 + u(w) * t / 9 - 1, y0 + h * .62, 2, h * .38); g.fillRect(x0, y0 + h * .61, u(w), 4);
        box(x, y + u(.94), q, u(.04), '#ffffff'); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + u(.98), q, u(.02));
      } else if (name === 'flat') {
        box(x, y, q, q, '#a9a49b', .9); const w = .8; pane(x + u(.06), y + u(.12), u(w), u(.7)); for (const t of [0, .33, .66, 1]) box(x + u(.06 + w * t) - 3, y + u(.12), 6, u(.7), '#d9d9d6', .6); box(x + u(.9), y, u(.1), q, '#cfcac0', .9);
        if (R() < .3) box(x + u(.04), y + u(.1), u(.84), u(.14), ['#d8b28a', '#e6dcc4', '#c98f68'][(i + j) % 3], .9);
        const G = g.createLinearGradient(0, y, 0, y + u(.5)); G.addColorStop(0, 'rgba(12,14,18,.62)'); G.addColorStop(1, 'rgba(12,14,18,0)'); g.fillStyle = G; g.fillRect(x, y, q, u(.5));
        box(x, y + u(.68), q, u(.3), '#f4f2ee', .85); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + u(.97), q, u(.03)); g.fillRect(x, y + u(.68), q, 2);
      } else { pane(x, y + u(.2), q, u(.55)); for (const t of [0, .5]) box(x + u(t), y + u(.2), 5, u(.55), '#c6c8c8', .5); box(x, y + u(.75), q, u(.05), '#ffffff'); }
    }
    const t = K.tex(c, true); t.anisotropy = 8; const t2 = K.tex(c2, true); t2.encoding = T.LinearEncoding; return tiles[name] = { map: t, rough: t2 };
  }
  // Racing asphalt, eight metres of it: a fine aggregate, darker where the tyres run, patched and cracked.
  let tar = null;
  function asphalt() {
    if (tar) return tar; const N = small() ? 512 : 2048, R = K.rng(777), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, N, N);
    const all = (x, y, s, f) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) if (x + a > -s && x + a < N + s && y + b > -s && y + b < N + s) f(x + a, y + b); };
    for (let i = 0; i < 260; i++) { const s = N * (.03 + .13 * R() * R()), v = R() < .5 ? 20 : 255, a = .02 + .035 * R(); all(R() * N, R() * N, s * 2, (x, y) => { const G = g.createRadialGradient(x, y, 0, x, y, s); G.addColorStop(0, `rgba(${v},${v},${v},${a * 1.6})`); G.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = G; g.beginPath(); g.ellipse(x, y, s, s * 1.0, 0, 0, 7); g.fill(); }); }
    const n = small() ? 60000 : 420000; for (let i = 0; i < n; i++) { const v = R() < .56 ? 30 : 250; g.fillStyle = `rgba(${v},${v},${v},${.05 + .2 * R()})`; const s = 1 + R() * N / 900; g.fillRect(R() * N, R() * N, s, s); }
    g.lineCap = 'round'; for (let i = 0; i < 7; i++) { let x = R() * N, y = R() * N, a = R() * 6.3; g.strokeStyle = `rgba(20,20,20,${.25 + .2 * R()})`; g.lineWidth = N / 900; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 26; j++) { a += (R() - .5) * .9; x += cos(a) * N * .012; y += sin(a) * N * .012; g.lineTo(x, y); } g.stroke(); }
    tar = K.tex(c, true); tar.anisotropy = 16; return tar;
  }

  function finish(k) {
    const sm = small(), std = (o, bump) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...(bump && !sm ? { bumpMap: o.map, bumpScale: bump } : {}), ...o }), rep = (t, u, v = u) => { const m = t.clone(); m.needsUpdate = true; m.repeat.set(u, v); return m; };
    const put = (s, m, name, o) => { const q = s.mesh(m, { name, ...o }); if (q) { q.userData.keep = true; k.S.add(q); } return q; };
    for (const n of ['old', 'flat', 'office']) { const t = wallTile(n); put(k[n], std({ map: t.map, roughnessMap: t.rough, roughness: 1, metalness: 0, envMapIntensity: 1.2 }), 'Walls ' + n); }
    put(k.far, std({ map: wallTile('old').map, roughness: .95 }), 'The town behind', { cast: false });
    put(k.plain, aged(std({}), .1), 'Plaster'); put(k.stone, aged(std({ roughness: .8 }), .1), 'Stone');
    put(k.roof, aged(std({ map: rep(skin('slate'), 1 / 2.6, 1 / 2.2) }, .02), .5), 'Tiles'); put(k.pave, aged(std({ map: rep(skin('flags'), 1 / 2.6) }), .3), 'Paving', { cast: false });
    put(k.road, aged(std({ map: rep(asphalt(), 1 / 8), roughness: .93 }), .25), 'Asphalt', { cast: false });
    put(k.paint, std({ roughness: .42, metalness: .05 }), 'Painted'); put(k.metal, std({ roughness: .38, metalness: .75 }), 'Metal'); put(k.rail, std({ roughness: .5, metalness: .3, side: T.DoubleSide }), 'Guardrail');
    put(k.marks, std({ roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 'Road marks', { cast: false });
    put(k.glass, std({ roughness: .06, metalness: .2, envMapIntensity: 1.8 }), 'Glass', { cast: false }); put(k.cloth, std({ roughness: .9, side: T.DoubleSide }), 'Cloth');
  }

  // ---------------------------------------------------------------- the ground
  function ground(k) {
    const { g, H } = k, P = [], C = [], c = new T.Color(), town = C_('#8d877b'), green = C_('#56633a'), rock = C_('#a39b87'), built = (x, z) => k.B.length && x > k.D.win[0] && x < k.D.win[2] && z > k.D.win[1] && z < k.D.win[3];
    function C_(h) { return new T.Color(h); }
    const col = (x, z, y) => { const sl = hypot(H(x + 9, z) - H(x - 9, z), H(x, z + 9) - H(x, z - 9)) / 18, n = hash(floor(x / 23) * 3.1 + floor(z / 23) * 7.7); c.copy(town).lerp(green, clamp((sl - .28) * 2.2 + (y > 70 ? .45 : 0) + (n - .5) * .4, 0, .95)).lerp(rock, clamp((sl - .85) * 1.6, 0, .9)); return c; };
    for (let j = 0; j + 1 < g.nz; j++) for (let i = 0; i + 1 < g.nx; i++) {
      const q = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]].map(([a, b]) => [g.x0 + a * g.cell, g.cellAt(a, b), g.z0 + b * g.cell]); if (q.every(p => p[1] < -1.5)) continue;
      for (const n of [0, 1, 2, 1, 3, 2]) { P.push(...q[n]); const e = col(q[n][0], q[n][2], q[n][1]); C.push(e.r, e.g, e.b); }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const m = new T.Mesh(geo, aged(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), .5)); m.receiveShadow = true; m.name = 'Ground'; m.userData.keep = true; k.S.add(m);
    // the level quays, and their walls down into the water
    k.pave.tint('#c4bdaf'); for (const [r, ...h] of k.D.quay) k.pave.flat(wind(pts(r)), QUAY + .03, h.map(q => wind(pts(q), true)));
    for (const [a, b] of k.shore) { const l = hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (mx < -130 || mx > 420 || mz < -210 || mz > 345) continue; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, s = k.wet(mx + nx * .3, mz + nz * .3) ? 1 : -1, [p, q] = s > 0 ? [a, b] : [b, a], ox = nx * s, oz = nz * s;
      const w = (y0, y1, t, d) => { k.stone.tint(t); k.stone.quad([q[0] + ox * d, y0, q[1] + oz * d], [p[0] + ox * d, y0, p[1] + oz * d], [p[0] + ox * d, y1, p[1] + oz * d], [q[0] + ox * d, y1, q[1] + oz * d]); }; w(-3, .35, '#4c4d40', 0); w(.35, QUAY - .3, '#a59d8c', 0); w(QUAY - .3, QUAY + .1, '#cbc4b4', .12);
      k.stone.quad([q[0] + ox * .12, QUAY + .1, q[1] + oz * .12], [p[0] + ox * .12, QUAY + .1, p[1] + oz * .12], [p[0] - ox * .5, QUAY + .1, p[1] - oz * .5], [q[0] - ox * .5, QUAY + .1, q[1] - oz * .5]); }
    // pontoons, streets and squares
    for (const r of k.D.pier) { const R = wind(pts(r)); k.stone.tint('#b5ad9d'); k.stone.prism(R, .5, .95); }
    const lift = (x, z) => hypot(x - k.at[0], z - k.at[1]) < 170 ? .07 : .3;
    const lap = k.o.race ? line(k.lap, 4) : [], near = p => lap.some(q => hypot(q.x - p.x, q.z - p.z) < 9);          // the race lays its own asphalt there
    for (const [kind, w, lay, l] of k.D.road) { if (lay > 0 || kind === 'raceway') continue; const all = line(pts(l), 5), runs = [[]]; for (const p of all) near(p) ? runs.push([]) : runs[runs.length - 1].push(p); k.road.tint(kind === 'pedestrian' ? '#8c8579' : '#55565a'); const y = p => max(H(p.x, p.z), QUAY) + lift(p.x, p.z), h = w / 20; for (const L of runs) if (L.length > 1) ribbon(k.road, L, [-h, y], [h, y]); }
    for (const r of k.D.pool) { k.glass.tint('#1f7f9c'); k.glass.flat(wind(pts(r)), QUAY + .3); }
  }

  function sea(k) {
    const g = new Solid(); g.tint('#ffffff'); const F = 5200; g.quad([-F, 0, F], [F, 0, F], [F, 0, -F], [-F, 0, -F]);        // one sheet; the land stands in it
    const n = LONDON.ripples().clone(); n.needsUpdate = true; n.repeat.set(1 / 9, 1 / 9); const m = new T.MeshStandardMaterial({ color: '#1f5c6b', roughness: .1, metalness: .1, normalMap: n, normalScale: new T.Vector2(.42, .42), envMapIntensity: 1.25 });
    const q = g.mesh(m, { cast: false, name: 'Harbour' }); q.userData.keep = true; k.S.add(q); if (!k.S.still) k.S.up(t => n.offset.set(t * .012, t * .02)); return q;
  }

  // The coarse ground beyond the town: limestone and scrub, up to the Tete de Chien.
  function hills(k) {
    const G = k.G, P = [], C = [], a = new T.Color('#5f6d46'), b = new T.Color('#b0a890'), h = new T.Color('#8d8a7c'), c = new T.Color(), e = k.g, x1 = e.x0 + (e.nx - 1) * e.cell, z1 = e.z0 + (e.nz - 1) * e.cell, H2 = (x, z) => x > e.x0 && x < x1 && z > e.z0 && z < z1 ? min(G.at(x, z), e.at(x, z)) - 9 : G.at(x, z);
    for (let j = 0; j + 1 < G.nz; j++) for (let i = 0; i + 1 < G.nx; i++) {
      const q = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]].map(([u, v]) => { const x = G.x0 + u * G.cell, z = G.z0 + v * G.cell; return [x, H2(x, z), z]; }); if (q.every(p => p[1] < -1) || q.every(p => p[0] > e.x0 + 60 && p[0] < x1 - 60 && p[2] > e.z0 + 60 && p[2] < z1 - 60)) continue;
      const sl = hypot(q[2][1] - q[0][1], q[1][1] - q[0][1]) / G.cell, y = q[0][1], r = hash(i * 1.7 + j * 9.1); c.copy(a).lerp(h, y < 160 && sl < .4 ? .6 * r + .25 : 0).lerp(b, clamp((sl - .5) * 1.5 + (r - .5) * .3 + (y > 380 ? .2 : 0), 0, .9));
      for (const n of [0, 1, 2, 1, 3, 2]) { P.push(...q[n]); C.push(c.r, c.g, c.b); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.name = 'Hills'; m.userData.keep = true; k.S.add(m);
  }

  // ---------------------------------------------------------------- buildings
  // Colours of the town: La Condamine's ochres, pinks and creams; the towers' whites, creams and tans.
  const WARM = ['#ecd3a4', '#e6bd93', '#efdcb8', '#e2a98c', '#f0e3c8', '#dcb27c', '#eccbb4', '#e9d9a8', '#d99f7c', '#f3ead6'], TOWER = ['#efe9dc', '#e4d3b4', '#f2eee4', '#d9c3a0', '#e8dfd0', '#ddd6c8'], TILE = ['#b0694a', '#a65e42', '#bb7a58', '#9b5a43'];
  function buildings(k, o = {}) {
    const at = o.at || k.at, tone = o.tone || {}; let n = 0;
    for (const b of k.B) {
      n++; const d = hypot(b.c[0] - at[0], b.c[1] - at[1]), A = abs(area(b.ring)), type = b.kind === 'office' ? 'office' : b.lev >= 8 || b.e > 25 ? 'flat' : 'old', s = k[type], r = hash(b.i + 1), y0 = b.y - 4, y1 = b.y + b.e, fl = b.e / b.lev;
      if (b.kind === 'roof') { k.paint.tint('#d8d4ca'); k.paint.prism(b.ring, y1 - .4, y1, { floor: 1 }); continue; }
      const c = tone[b.i] || (type === 'old' ? WARM : TOWER)[floor(r * (type === 'old' ? WARM : TOWER).length)];
      for (const [R, hole] of [[b.ring, 0], ...b.holes.map(q => [q, 1])]) R.forEach((a, i) => {
        const e = R[(i + 1) % R.length], L = hypot(e[0] - a[0], e[1] - a[1]); if (L < .2) return; const nx = (e[1] - a[1]) / L, nz = -(e[0] - a[0]) / L, bays = L < 2.2 ? 0 : max(1, round(L / BAY)), mx = (a[0] + e[0]) / 2, mz = (a[1] + e[1]) / 2; s.tint(c, .96);
        // the ground floor and what the slope hides of the wall are plain
        k.plain.tint(c, .9); k.plain.quad([e[0], y0, e[1]], [a[0], y0, a[1]], [a[0], b.y + .4, a[1]], [e[0], b.y + .4, e[1]]);
        if (!bays) { k.plain.quad([e[0], b.y + .4, e[1]], [a[0], b.y + .4, a[1]], [a[0], y1, a[1]], [e[0], y1, e[1]]); return; }
        const v = b.lev / 4, u = bays / 4, o_ = floor(r * 4) / 4; s.quad([e[0], b.y + .4, e[1]], [a[0], b.y + .4, a[1]], [a[0], y1, a[1]], [e[0], y1, e[1]], [[o_, 0], [o_ + u, 0], [o_ + u, v], [o_, v]]);
        if (hole || L < 6 || d > 430 || nx * (at[0] - mx) + nz * (at[1] - mz) < 0) return;         // what the harbour front cannot see stays flat
        const ry = atan2(nx, nz), M = f => { for (const q of [k.plain, k.stone, k.metal, k.cloth, k.glass]) { q.st.push(q.m); q.m = new T.Matrix4().makeRotationY(ry).setPosition(e[0], 0, e[1]); } f(); for (const q of [k.plain, k.stone, k.metal, k.cloth, k.glass]) q.m = q.st.pop(); };
        M(() => {
          if (type === 'flat') for (let f = 1; f < b.lev; f++) { const y = b.y + .4 + (b.e - .4) * f / b.lev, g0 = L > 14 ? .8 : .3; k.plain.tint(c, 1.02); k.plain.box(g0, y - .12, 0, L - g0, y + .08, 1.35, ''); k.plain.box(g0, y + .08, 1.24, L - g0, y + .98, 1.35, ''); for (const x of [g0, L - g0 - .1]) k.plain.box(x, y + .08, 0, x + .1, y + .98, 1.3, '');
              if (d < 260) { const w = L / bays; for (let i = 1; i < bays; i++) if (hash(b.i * 3 + i * 7 + f) < .3) k.plain.box(i * w - .05, y + .08, 0, i * w + .05, y + fl - .14, 1.25, ''); for (let i = 0; i < bays; i++) if (hash(b.i + i * 5.3 + f * 11) < .16) { k.cloth.tint(['#d9a06c', '#efe4cc', '#c97f55'][b.i % 3]); k.cloth.quad([i * w + .2, y + fl - .75, 1.75], [i * w + w - .2, y + fl - .75, 1.75], [i * w + w - .2, y + fl - .2, .05], [i * w + .2, y + fl - .2, .05]); } } }
          else if (type === 'old') {
            k.stone.tint('#f0e9da'); k.stone.box(-.1, y1 - .5, 0, L + .1, y1 - .1, .4, ''); if (d < 330) { const w = L / bays; for (let f = 1; f < b.lev; f++) for (let i = 0; i < bays; i++) if (hash(b.i * 7 + i * 3.7 + f * 1.3) < .32) { const y = b.y + .4 + (b.e - .4) * f / b.lev + .28, x = (i + .5) * w; k.stone.box(x - .85, y - .12, 0, x + .85, y, .72, ''); k.metal.tint('#4a4d4c'); k.metal.box(x - .85, y + .82, .66, x + .85, y + .88, .72, ''); for (let q = 0; q <= 6; q++) k.metal.box(x - .84 + q * .275, y, .68, x - .82 + q * .275, y + .82, .7, ''); } }
          }
        });
      });
      // roofs: flat with a parapet and its plant, or tiles that fall to the eaves
      if (type === 'old' && !b.holes.length && A < 900 && r < .72) { k.roof.tint(TILE[b.i % 4]); let R = null, m = 0; for (const t of [6, 4.5, 3.2, 2.2, 1.4]) { R = inset(b.ring, t); if (R && area(R) > 0) { m = t; break; } R = null; } const E = inset(b.ring, -.45) || b.ring; if (R) { E.forEach((a, i) => { const j = (i + 1) % E.length, q = E[j]; k.roof.quad([q[0], y1 - .1, q[1]], [a[0], y1 - .1, a[1]], [R[i][0], y1 + m * .36, R[i][1]], [R[j][0], y1 + m * .36, R[j][1]]); }); k.roof.flat(R, y1 + m * .36); } else k.roof.flat(b.ring, y1 + .1); }
      else { k.plain.tint('#b9b2a4'); k.plain.flat(b.ring, y1 - .02, b.holes); if (d < 500) for (const R of [b.ring, ...b.holes]) R.forEach((a, i) => { const e = R[(i + 1) % R.length], L = hypot(e[0] - a[0], e[1] - a[1]); if (L < .6) return; const nx = (e[1] - a[1]) / L, nz = -(e[0] - a[0]) / L; k.plain.tint(c, .98); const w = .22, h = .85; k.plain.quad([e[0], y1, e[1]], [a[0], y1, a[1]], [a[0], y1 + h, a[1]], [e[0], y1 + h, e[1]]); k.plain.quad([a[0] - nx * w, y1, a[1] - nz * w], [e[0] - nx * w, y1, e[1] - nz * w], [e[0] - nx * w, y1 + h, e[1] - nz * w], [a[0] - nx * w, y1 + h, a[1] - nz * w]); k.plain.quad([e[0], y1 + h, e[1]], [a[0], y1 + h, a[1]], [a[0] - nx * w, y1 + h, a[1] - nz * w], [e[0] - nx * w, y1 + h, e[1] - nz * w]); });
        if (A > 150 && inside(b.ring, ...b.c)) { k.plain.tint('#d8d2c6'); k.plain.at(b.c[0], y1, b.c[1], r * 3, s => s.box(-2.2, 0, -1.8, 2.2, 2.6, 1.8)); } }
    }
    // the town behind, plain: walls that carry the same windows, and a lid
    for (const [y, h, ring] of k.D.B) { const R = wind(pts(ring)), i = ring[0], y0 = y / 10 - 4, y1 = (y + h) / 10, lev = max(1, round(h / 31)), c = (h > 240 ? TOWER : WARM)[floor(hash(i) * (h > 240 ? 6 : 10))]; k.far.tint(c, .92); R.forEach((a, j) => { const e = R[(j + 1) % R.length], L = hypot(e[0] - a[0], e[1] - a[1]); if (L < 1) return; const u = max(1, round(L / BAY)) / 4; k.far.quad([e[0], y0, e[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [e[0], y1, e[1]], [[0, -4 / 12.4], [u, -4 / 12.4], [u, lev / 4], [0, lev / 4]]); }); if (h < 240) k.roof.tint(TILE[i & 3]), k.roof.flat(R, y1); else k.plain.tint('#b9b2a4'), k.plain.flat(R, y1); n++; }
    k.sum.buildings = n;
  }

  function trees(k, o = {}) { LONDON.trees({ S: k.S, D: k.D, H: k.H, at: o.at || k.at, sum: k.sum }, { near: 150, cols: ['#4f6136', '#5d6c3f', '#435530', '#6b7748', '#566a43'], ...o }); }

  return { site, ground, sea, hills, buildings, trees, line, ribbon, asphalt, QUAY, hash };
})();
