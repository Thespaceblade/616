// 616 — Leipzig/Halle Airport, Apron 1: the two halves of the Avengers run at each other across the open concrete, a breath before they meet.
//
// The place is real. data/s/leipzig.json (OpenStreetMap contributors, ODbL; tools/scene-data/leipzig_osm.py) gives, as
// surveyed: every building outline, the apron, taxiways, runways, aircraft lead-in lines, roads, railway and woods.
// Heights are surveyed for the large hangars and the GAT, and published for the mall over the railway (19 m) and the
// central terminal (26 m). Judged by eye: all other heights (pier 10.5 m, Terminal B 19, car park 17, control tower 60),
// every facade, the jet bridges, the paving up to the pier, what is parked where, the markings beyond the lead-in lines,
// the light masts and the wind turbines.
// The people are the film's two sides, built on the figure kit in the suits of Captain America: Civil War.
//   From the east, making for the quinjet: Captain America, the Winter Soldier, Falcon, Scarlet Witch, Hawkeye, Ant-Man
//   From the west, sent to stop them: Iron Man (Mark 46), War Machine, Black Widow, Black Panther, Vision, Spider-Man
//
// Everything is built in the pier's own frame, turned 14.9 degrees from the map: +x along the pier (about east),
// +z away from the terminal (about south). W() takes a point of it to the scene's metres.
(() => {
  const T = THREE, PI = Math.PI, A = 14.9 * PI / 180, CA = Math.cos(A), SA = Math.sin(A);
  const W = (x, y, z) => [x * CA - z * SA, y, x * SA + z * CA], inv = (x, z) => [x * CA + z * SA, -x * SA + z * CA];
  const { rng, cv, tex } = K, lerp = (a, b, u) => a + (b - a) * u;
  const std = (o, extra) => { const m = new T.MeshStandardMaterial({ roughness: .8, metalness: 0, ...o }); return Object.assign(m, extra); };
  const over = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 2 });

  // ---------- one mesh per surface: triangles gathered by material
  function yard(root) {
    const lays = new Map();
    const of = m => { let l = lays.get(m); if (!l) lays.set(m, l = { p: [], n: [], u: [], c: [] }); return l; };
    const col = new T.Color();
    const api = {
      tri(m, a, b, c, n, ua, ub, uc, k = '#fff') { const l = of(m); col.set(k); l.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { l.n.push(...n); l.c.push(col.r, col.g, col.b); } l.u.push(...ua, ...ub, ...uc); },
      quad(m, a, b, c, d, n, u0, v0, u1, v1, k) { api.tri(m, a, b, c, n, [u0, v0], [u1, v0], [u1, v1], k); api.tri(m, a, c, d, n, [u0, v0], [u1, v1], [u0, v1], k); },
      // walls of a ring, uv in tiles of tw x th metres
      wall(m, ring, y0, y1, tw, th, k) { const s = area(ring) > 0 ? 1 : -1, n = ring.length; let run = 0;
        for (let i = 0; i < n; i++) { let a = ring[i], b = ring[(i + 1) % n]; if (s < 0) { a = ring[(n - i) % n]; b = ring[n - 1 - i]; } const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, u0 = L > tw * 1.5 ? 0 : run / tw, u1 = L > tw * 1.5 ? Math.round(L / tw) : (run + L) / tw; run += L;
          api.quad(m, [b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [nx, 0, nz], u1, 0, u0, (y1 - y0) / th, k); } },
      flat(m, ring, y, t = 1, k, up = 1) { const c = ring.map(p => new T.Vector2(p[0], p[1])); let f; try { f = T.ShapeUtils.triangulateShape(c, []); } catch (e) { return; }
        for (const [a, b, d] of f) { let A = ring[a], B = ring[b], D = ring[d]; if (((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0])) * up > 0) [B, D] = [D, B]; api.tri(m, [A[0], y, A[1]], [B[0], y, B[1]], [D[0], y, D[1]], [0, up, 0], [A[0] / t, A[1] / t], [B[0] / t, B[1] / t], [D[0] / t, D[1] / t], k); } },
      // a flat band along a line
      band(m, pts, w, y, k, t = 6) { let run = 0; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .01) continue;
        const dir = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, d = dir(a, b), side = (p, e) => { const s = [d[0] + (e ? e[0] : d[0]), d[1] + (e ? e[1] : d[1])], l = Math.hypot(...s) || 1, nx = -s[1] / l, nz = s[0] / l, c = Math.max(.5, nx * -d[1] + nz * d[0]); return [nx / c * w / 2, nz / c * w / 2]; };
        const p = side(a, i ? dir(pts[i - 1], a) : null), q = side(b, i + 2 < pts.length ? dir(b, pts[i + 2]) : null);
        api.quad(m, [a[0] + p[0], y, a[1] + p[1]], [b[0] + q[0], y, b[1] + q[1]], [b[0] - q[0], y, b[1] - q[1]], [a[0] - p[0], y, a[1] - p[1]], [0, 1, 0], run / t, 0, (run + L) / t, w / t, k); run += L; } },
      box(m, x, y, z, w, h, d, k, t = 4) { const X = [x - w / 2, x + w / 2], Z = [z - d / 2, z + d / 2]; api.wall(m, [[X[0], Z[0]], [X[1], Z[0]], [X[1], Z[1]], [X[0], Z[1]]], y, y + h, t, t, k); api.flat(m, [[X[0], Z[0]], [X[1], Z[0]], [X[1], Z[1]], [X[0], Z[1]]], y + h, t, k); api.flat(m, [[X[0], Z[0]], [X[1], Z[0]], [X[1], Z[1]], [X[0], Z[1]]], y, t, k, -1); },
      // a surface through rows of points; smooth
      skin(m, rows, k, flip, shut) { const g = [], nr = rows.length, nc = rows[0].length, V = (i, j) => rows[i][j], N = [];
        for (let i = 0; i < nr; i++) { N.push([]); for (let j = 0; j < nc; j++) { const a = V(Math.max(0, i - 1), j), b = V(Math.min(nr - 1, i + 1), j), c = V(i, shut ? (j - 1 + nc - 1) % (nc - 1) : Math.max(0, j - 1)), d = V(i, shut ? (j + 1) % (nc - 1) : Math.min(nc - 1, j + 1));
          const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1, s = flip ? -1 : 1; N[i].push(n.map(q => q / l * s)); } }
        const l = of(m), put = (i, j) => { col.set(typeof k === 'function' ? k(i, j) : k || '#fff'); l.p.push(...V(i, j)); l.n.push(...N[i][j]); l.c.push(col.r, col.g, col.b); l.u.push(j / (nc - 1), i / (nr - 1)); };
        for (let i = 0; i + 1 < nr; i++) for (let j = 0; j + 1 < nc; j++) for (const [a, b] of flip ? [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]] : [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]]) put(i + a, j + b); },
      finish(name, o = {}) { for (const [m, l] of lays) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(l.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(l.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(l.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(l.c, 3));
        m.vertexColors = true; const e = new T.Mesh(g, m); e.name = name; e.castShadow = !!o.cast; e.receiveShadow = true; e.userData.keep = true; if (!o.cast) e.userData.noContact = true; if (m.userData.order != null) e.renderOrder = m.userData.order; root.add(e); } lays.clear(); },
    };
    return api;
  }
  const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
  const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  // a ring pushed outward by d
  function swell(r, d) { const s = area(r) > 0 ? 1 : -1, n = r.length; return r.map((p, i) => { const a = r[(i + n - 1) % n], b = r[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, n1 = [(p[1] - a[1]) / l1 * s, -(p[0] - a[0]) / l1 * s], n2 = [(b[1] - p[1]) / l2 * s, -(b[0] - p[0]) / l2 * s], k = d / Math.max(.4, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k]; }); }

  // ---------- surfaces, all painted here
  function surfaces(small) {
    const M = {}, mapped = (c, o = {}) => { const t = tex(c); t.anisotropy = 16; return std({ map: t, ...o }); };
    const speck = (c, R, n, w, h, lo, hi, a, s = 2) => { for (let i = 0; i < n; i++) { const v = lerp(lo, hi, R()) | 0; c.fillStyle = `rgba(${v},${v},${v * .97 | 0},${a})`; c.fillRect(R() * w, R() * h, 1 + R() * s, 1 + R() * s); } };
    const blot = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.55, `rgba(${rgb},${a * .55})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
    { // apron concrete: 30 m of it, slabs of 7.5 m with sealed joints, each poured a little differently
      const N = small ? 1024 : 2048, k = N / 2048, R = rng(616), S = N / 4, height = cv(N, N, c => { c.fillStyle = '#9a9a9a'; c.fillRect(0, 0, N, N); });
      const hc = height.getContext('2d');
      const c0 = cv(N, N, c => {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 92 + R() * 24 | 0; c.fillStyle = `rgb(${v},${v - 2},${v - 9})`; c.fillRect(i * S, j * S, S, S); }
        speck(c, R, 60000 * k * k, N, N, 50, 170, .13, 2 * k); speck(hc, R, 40000 * k * k, N, N, 90, 220, .3, 2 * k);
        for (let i = 0; i < 70; i++) blot(c, R() * N, R() * N, (40 + R() * 190) * k, R() < .6 ? '48,46,42' : '146,142,131', .08 + R() * .11);
        // broomed finish: fine streaks across each slab
        for (let i = 0; i < 2600; i++) { const x = R() * N, y = R() * N, v = R() < .5 ? 70 : 230; c.fillStyle = `rgba(${v},${v},${v},.045)`; c.fillRect(x, y, (60 + R() * 260) * k, 1); }
        const line = (ctx, x0, y0, x1, y1, w, s) => { ctx.strokeStyle = s; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
        for (let i = 0; i <= 4; i++) for (const [a, b, d, e] of [[i * S, 0, i * S, N], [0, i * S, N, i * S]]) { line(c, a, b, d, e, 9, 'rgba(70,68,63,.28)'); line(c, a, b, d, e, 3.4, 'rgba(30,30,31,.92)'); line(hc, a, b, d, e, 4.4, '#1c1c1c'); }
        // cracks run with sealant, a few corners patched
        for (let q = 0; q < 5; q++) { let x = R() * N, y = R() * N, a = R() * 6.3; const pts = [[x, y]]; for (let i = 0; i < 26; i++) { a += (R() - .5) * .7; x += Math.cos(a) * 24 * k; y += Math.sin(a) * 24 * k; pts.push([x, y]); } for (const [ctx, s, w] of [[c, 'rgba(38,37,36,.75)', 3], [hc, '#303030', 3]]) { ctx.strokeStyle = s; ctx.lineWidth = w * k; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.stroke(); } }
        for (let q = 0; q < 4; q++) { const x = (R() * 4 | 0) * S + 6 * k, y = (R() * 4 | 0) * S + 6 * k, w = (60 + R() * 90) * k, h = (50 + R() * 90) * k; c.fillStyle = 'rgba(138,136,128,.6)'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(45,44,42,.7)'; c.lineWidth = 2 * k; c.strokeRect(x, y, w, h); }
      });
      const b = tex(height, false); b.anisotropy = 8; M.apron = mapped(c0, { roughness: .9, bumpMap: b, bumpScale: .012 });
    }
    M.tar = mapped(cv(512, 512, c => { const R = rng(9); c.fillStyle = '#56585a'; c.fillRect(0, 0, 512, 512); speck(c, R, 16000, 512, 512, 30, 150, .22, 2); for (let i = 0; i < 14; i++) blot(c, R() * 512, R() * 512, 30 + R() * 70, '30,30,32', .1); }), { roughness: .94, ...over(1) });
    M.grass = mapped(cv(512, 512, c => { const R = rng(31); c.fillStyle = '#76804f'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { const h = 58 + R() * 34, l = 24 + R() * 26; c.fillStyle = `hsla(${h},${22 + R() * 18}%,${l}%,.35)`; c.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 5); } for (let i = 0; i < 30; i++) blot(c, R() * 512, R() * 512, 30 + R() * 80, R() < .5 ? '140,134,88' : '70,86,50', .14); }), { roughness: 1 });
    M.field = std({ roughness: 1, ...over(1) });
    M.paint = std({ roughness: .75, ...over(5) });
    M.black = std({ roughness: .85, ...over(4) });
    const soft = (draw, o) => { const t = tex(cv(512, 512, draw)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; const m = std({ map: t, transparent: true, depthWrite: false, roughness: .6, ...over(3), ...o }); m.userData.order = 1; return m; };
    M.oil = soft(c => { const R = rng(77); for (let i = 0; i < 60; i++) { const a = R() * 6.3, d = R() ** 1.6 * 170; blot(c, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 14 + R() * 60, '26,24,22', .1 + R() * .22); } for (let i = 0; i < 60; i++) { const a = R() * 6.3, d = 90 + R() * 150; blot(c, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 3 + R() * 9, '22,20,19', .55); } });
    M.rub = soft(c => { const R = rng(78); for (let i = 0; i < 300; i++) { const y = 256 + (R() + R() + R() - 1.5) * 190, a = .04 + R() * .1; c.fillStyle = `rgba(24,24,25,${a})`; c.fillRect(0, y, 512, 1 + R() * 8); } const g = c.getImageData(0, 0, 512, 512); for (let i = 0; i < g.data.length; i += 4) { const x = (i / 4) % 512, e = Math.min(1, Math.min(x, 511 - x) / 110); g.data[i + 3] *= e; } c.putImageData(g, 0, 0); }, { roughness: .9 });
    // glass: panes that differ, frames between, a floor edge; 6 m wide
    const curtain = (cols, rows, seed, sky, frame) => cv(768, 512, c => { const R = rng(seed), w = 768 / cols, h = 512 / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const v = R(), g = c.createLinearGradient(0, j * h, 0, (j + 1) * h), q = (s, l) => `hsl(${sky + R() * 8},${s}%,${l}%)`; g.addColorStop(0, q(18, 50 + v * 12)); g.addColorStop(1, q(16, 27 + v * 12)); c.fillStyle = g; c.fillRect(i * w, j * h, w, h); if (R() < .3) { c.fillStyle = `rgba(18,22,26,${.1 + R() * .25})`; c.fillRect(i * w, j * h + h * .55, w, h * .45); } }
      c.fillStyle = frame; for (let i = 0; i <= cols; i++) c.fillRect(i * w - 3, 0, 6, 512); for (let j = 0; j <= rows; j++) c.fillRect(0, j * h - 4, 768, 8); });
    const glass = c => mapped(c, { roughness: .16, metalness: .35, envMapIntensity: 1.25 });
    M.glass = glass(curtain(4, 2, 5, 202, '#d8dbdc')); M.glassD = glass(curtain(5, 4, 6, 208, '#8b9297'));
    M.panel = mapped(cv(512, 256, c => { const R = rng(12); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const v = 222 + R() * 14 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(i * 128, j * 128, 128, 128); c.fillStyle = 'rgba(60,64,68,.55)'; c.fillRect(i * 128, j * 128, 128, 2); c.fillRect(i * 128, j * 128, 2, 128); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(90,86,78,.06)'; c.fillRect(R() * 512, 0, 2 + R() * 6, 256); } }), { roughness: .5, metalness: .25 });
    M.base = mapped(cv(1024, 256, c => { const R = rng(13); c.fillStyle = '#6d7276'; c.fillRect(0, 0, 1024, 256); for (let i = 0; i < 8; i++) { const x = i * 128, k = R(); c.fillStyle = k < .3 ? '#23272a' : k < .55 ? '#8f9498' : k < .75 ? '#3a4045' : '#767b80'; c.fillRect(x + 10, 50, 108, 206); if (k > .3 && k < .55) for (let y = 56; y < 250; y += 12) { c.fillStyle = 'rgba(40,44,48,.5)'; c.fillRect(x + 10, y, 108, 3); } if (k >= .75) { c.fillStyle = '#2c3135'; c.fillRect(x + 40, 110, 48, 146); c.fillStyle = '#d6b23a'; c.fillRect(x + 32, 110, 5, 146); } } c.fillStyle = '#54595d'; c.fillRect(0, 0, 1024, 26); }), { roughness: .7 });
    M.decks = mapped(cv(512, 256, c => { const R = rng(14); c.fillStyle = '#b9b6ae'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#24272a'; c.fillRect(0, 20, 512, 130); for (let i = 0; i < 6; i++) { c.fillStyle = `hsla(${R() * 360},20%,${30 + R() * 40}%,.7)`; c.fillRect(20 + i * 84, 112, 56, 38); } c.fillStyle = '#a5a29a'; for (let i = 0; i < 5; i++) c.fillRect(i * 128 - 8, 0, 16, 256); }), { roughness: .85 });
    M.rooms = mapped(cv(512, 256, c => { const R = rng(15); c.fillStyle = '#cfccc4'; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 6; i++) { const v = 45 + R() * 30 | 0; c.fillStyle = `rgb(${v},${v + 8},${v + 14})`; c.fillRect(i * 85 + 14, 70, 58, 120); c.fillStyle = 'rgba(240,240,238,.8)'; c.fillRect(i * 85 + 42, 70, 3, 120); } }), { roughness: .8 });
    M.roof = mapped(cv(256, 256, c => { const R = rng(16); c.fillStyle = '#a4a5a3'; c.fillRect(0, 0, 256, 256); speck(c, R, 4000, 256, 256, 70, 210, .15); }), { roughness: .95 });
    M.shell = std({ roughness: .34, metalness: .12, envMapIntensity: 1.1 }); M.steel = std({ roughness: .42, metalness: .55 }); M.matt = std({ roughness: .85 });
    // a line of trees seen from afar
    { const t = tex(cv(1024, 256, c => { const R = rng(17); for (let q = 0; q < 3; q++) for (let i = 0; i < 90; i++) { const x = R() * 1024, h = 90 + R() * 120 - q * 34, l = 15 + q * 6 + R() * 6; c.fillStyle = `hsl(${78 + R() * 26},${20 + R() * 10}%,${l}%)`; for (const o of [-1024, 0, 1024]) for (let j = 0; j < 9; j++) { c.beginPath(); c.arc(x + o + (R() - .5) * 40, 256 - h * (.55 + R() * .42), 12 + R() * 17, 0, 7); c.fill(); } c.fillRect(x - 24, 256 - h * .6, 48, h * .6); } c.fillStyle = 'hsl(84,22%,14%)'; c.fillRect(0, 175, 1024, 81); })); t.wrapT = T.ClampToEdgeWrapping; M.trees = std({ map: t, alphaTest: .5, side: T.DoubleSide, roughness: 1 }); }
    M.crown = std({ roughness: 1 });
    return M;
  }

  // ---------- the ground: fields, runways, taxiways, apron, paint
  function ground(root, D, M) {
    const Y = yard(root), R = rng(1927), ring = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(inv(r[i] / 10, r[i + 1] / 10)); return o; };
    Y.flat(M.grass, [[-9000, -9000], [9000, -9000], [9000, 9000], [-9000, 9000]], -.02, 34, '#e9ecd8');
    // flat Saxon farmland past the fence: long strips of plough, stubble, rape and winter wheat
    const crops = ['#a59a63', '#8d9152', '#6f7d45', '#b3a56c', '#7d6b4c', '#97a058', '#5f7340', '#bcae7a'];
    for (let i = 0; i < 210; i++) { const a = R() * 6.3, d = 1500 + R() * 5200, x = Math.cos(a) * d, z = Math.sin(a) * d - 200; if (z > -1050 && z < 2000 && Math.abs(x) < 3000) continue; const w = 160 + R() * 420, h = 120 + R() * 260, t = (R() < .5 ? 0 : 1.57) + .12 * R(), c = Math.cos(t), s = Math.sin(t); Y.flat(M.field, [[-w, -h], [w, -h], [w, h], [-w, h]].map(([p, q]) => [x + p * c - q * s, z + p * s + q * c]), -.01, 1, crops[R() * crops.length | 0]); }
    const aprons = D.apron.map(ring), main = aprons.find(r => inside(0, 0, r));
    for (const [c, l] of D.road) { const w = { motorway: 11.5, trunk: 9, primary: 8, secondary: 7.5, tertiary: 7 }[c] || 5.5; Y.band(M.tar, ring(l), w, 0, c === 'service' ? '#d6d6d2' : '#c4c6c8'); }
    for (const l of D.rail) Y.band(M.tar, ring(l), 3.2, 0, '#b39c86');
    for (const l of D.taxi) { const p = ring(l); Y.band(M.tar, p, 25, 0, '#dcdcd6', 20); }
    for (const [w, l] of D.runway) Y.band(M.tar, ring(l), w / 10 + 8, 0, '#d0d0cc', 40);
    const C = M.apron.clone(); Object.assign(C, over(2)); for (const r of aprons) Y.flat(C, r, 0, 30); Y.flat(C, [[-545, 14], [432, 14], [432, 60], [-545, 60]], 0, 30); Y.flat(C, [[-206, -96], [74, -96], [74, -58], [-206, -58]], 0, 30);   // the survey's apron stops short of the taxi lane; the paving between is judged
    // paint. Lead-in lines come from the survey; the rest follows the usual pattern of a stand.
    const yel = '#d9a92c', whi = '#dcdcd6', red = '#b2392c', P = (pts, w, c, edge) => { if (edge) Y.band(M.black, pts, w + .14, 0, '#2b2b2b'); Y.band(M.paint, pts, w, 0, c); };
    for (const l of D.taxi) P(ring(l), .3, yel);
    for (const l of D.stand) { const p = ring(l); P(p, Math.hypot(...p[0]) < 320 ? .16 : .3, yel, Math.abs(p[0][0]) < 320); }
    for (const [w, l] of D.runway) { const p = ring(l), a = p[0], b = p[p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let s = 80; s < L - 80; s += 60) P([[a[0] + d[0] * s, a[1] + d[1] * s], [a[0] + d[0] * (s + 30), a[1] + d[1] * (s + 30)]], .9, whi); for (const e of [-1, 1]) { const o = e * (w / 20 - 1), n = [-d[1] * o, d[0] * o]; P([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]]], .9, whi); } }
    for (const x of STANDS) {
      for (const [z, w] of [[-57.6, 5], [-53.2, 3.4], [-49.4, 3.4]]) P([[x - w / 2, z], [x + w / 2, z]], .3, yel, 1);          // where the nose wheel stops, by type
      for (const s of [-1, 1]) { P([[x + s * 3.4, -64], [x + s * 5.4, -50], [x + s * 20.5, -38], [x + s * 20.5, -20], [x + s * 9, -12]], .16, red); P([[x + s * 23.4, -64], [x + s * 23.4, -8]], .15, whi); }
      for (let i = 0; i < 7; i++) P([[x + 21.4 + .25, -36 + i * 2.2], [x + 23 - .2, -34.6 + i * 2.2]], .16, red);           // no parking for the ground crews
      number(P, String(STANDS.indexOf(x) + 1), x + 2.6, -46, 2.2, yel);
      Y.quad(M.oil, [x - 4, .004, -51], [x + 4, .004, -51], [x + 4, .004, -59], [x - 4, .004, -59], [0, 1, 0], 0, 0, 1, 1);
      for (const s of [-1, 1]) Y.quad(M.oil, [x + s * 5.7 - 3, .004, -36], [x + s * 5.7 + 3, .004, -36], [x + s * 5.7 + 3, .004, -43], [x + s * 5.7 - 3, .004, -43], [0, 1, 0], 0, 0, 1, 1);
    }
    // the service road across the head of the stands and the one along the taxiway
    for (const z of [-66, -59.2]) for (let x = -300; x < 180; x += 1) { if (z === -59.2 && x % 6 > 3) continue; P([[x, z], [x + 1.02, z]], .14, whi); }
    for (const z of [20.5, 27.5]) P([[-520, z], [420, z]], .16, whi, 1); for (let x = -520; x < 420; x += 9) P([[x, 24], [x + 4.5, 24]], .14, whi);
    P([[-520, 34], [420, 34]], .2, red); P([[-520, 34.7], [420, 34.7]], .2, whi);
    // rubber and drips where the traffic goes
    const flat = (m, x, z, w, d, a) => { const c = Math.cos(a) / 2, s = Math.sin(a) / 2, q = (p, r) => [x + p * w * c - r * d * s, .005, z + p * w * s + r * d * c]; Y.quad(m, q(-1, 1), q(1, 1), q(1, -1), q(-1, -1), [0, 1, 0], 0, 0, 1, 1); };
    for (const x of STANDS) for (const s of [-3.8, 0, 3.8]) for (let i = 0; i < 4; i++) flat(M.rub, x + s + (R() - .5) * .3, -44 + i * 27, 30, s ? 1.5 : .8, PI / 2);
    for (let i = 0; i < 40; i++) flat(M.rub, -260 + R() * 470, 21 + R() * 6, 14 + R() * 16, .8 + R(), (R() - .5) * .16);
    for (let i = 0; i < 16; i++) flat(M.rub, R() * 80 - 40, -26 + R() * 46, 9 + R() * 13, 1.1, R() * 3.1);
    for (let i = 0; i < 90; i++) { const s = .5 + R() ** 2 * 3.6; flat(M.oil, R() * 260 - 130, -60 + R() * 82, s, s * (.6 + R() * .6), R() * 3); }
    for (const [x, z, s] of [[-12.2, 5.2, 1.1], [-20.5, 5.4, 1.5], [-6, 4.6, 1.3], [-1, -6, 2.4], [-27, -4, 2.2]]) flat(M.oil, x, z, s, s * .8, x);
    Y.finish('Ground');
    return { main, ring };
  }
  // stand numbers, in seven strokes
  function number(P, t, x, z, h, c) { const SEG = { 1: 'cf', 2: 'abged', 3: 'abgcd'.replace('g', 'g'), 4: 'fgbc', 5: 'afgcd', 6: 'afgedc' }; let o = x; for (const d of t) { const w = h * .5, a = [[0, 0], [w, 0]], S = { a, b: [[w, 0], [w, h / 2]], c: [[w, h / 2], [w, h]], d: [[0, h], [w, h]], e: [[0, h / 2], [0, h]], f: [[0, 0], [0, h / 2]], g: [[0, h / 2], [w, h / 2]] }; for (const s of d === '1' ? 'bc' : SEG[d] || '') P(S[s].map(([p, q]) => [o + p, z + q]), .28, c); o += w + .7; } }
  const STANDS = [-180, -125, -69.5, -15, 39.5, 94.5];      // the six stands on the pier: the survey's lead-in lines
  const FINGERS = [-200.8, -147, -93.2, -39.3, 15, 68.5];   // and the pier's six fingers, whose tips are at z = -69.5

  // ---------- the buildings
  function buildings(root, D, M, ring) {
    const Y = yard(root);
    for (const [part, hd, , r] of D.b) {
      const p = ring(r), h = hd / 10, far = Math.min(...p.map(q => Math.hypot(...q)));
      if (part === 'pier') { Y.wall(M.base, p, 0, 4.1, 14, 4.1); Y.wall(M.glass, p, 4.1, 9.2, 6, 5.1); const o = swell(p, .55); Y.wall(M.panel, o, 9.2, h, 6, 3, '#f4f5f5'); Y.wall(M.panel, swell(p, .16), 3.8, 4.35, 6, 3, '#d4d7d9'); Y.flat(M.panel, o, 9.2, 6, '#c9cccd', -1); Y.flat(M.roof, o, h, 8); }
      else if (part === 'terminal') { Y.wall(M.base, p, 0, 4.4, 14, 4.4); Y.wall(M.glassD, p, 4.4, h - 2.6, 7.5, 6.5); const o = swell(p, 2.4); Y.wall(M.panel, o, h - 2.6, h - .6, 6, 3, '#eef0f1'); Y.flat(M.panel, o, h - 2.6, 6, '#c9cccd', -1); Y.flat(M.roof, o, h - .6, 8);
        for (let i = 0; i < 7; i++) { const x = -90 + i * 18; Y.box(M.glassD, x, h - .6, -134, 5, 2.2, 62, '#dfe5e8', 7); } for (let i = 0; i < 5; i++) Y.box(M.panel, -78 + i * 21, h - .6, -104, 5, 2.6, 3.6, '#c2c6c8'); }
      else if (part === 'mall') { Y.wall(M.glassD, p, h - 13, h - 1.2, 7.5, 5.9); Y.wall(M.panel, swell(p, .8), h - 1.2, h, 6, 3, '#eef0f1'); Y.flat(M.roof, swell(p, .8), h, 8); Y.flat(M.panel, p, h - 13, 6, '#b8bcbe', -1); for (let z = -455; z < -180; z += 22) for (const s of [-5, 5]) Y.box(M.matt, 3 + s, 0, z, 1.1, h - 13, 1.1, '#a9aaa6'); }
      else if (part === 'central') { Y.wall(M.glassD, p, 0, h - 1.5, 7.5, 7.5); const o = swell(p, 3); Y.wall(M.panel, o, h - 1.5, h, 6, 3, '#f0f2f3'); Y.flat(M.panel, o, h - 1.5, 6, '#c9cccd', -1); Y.flat(M.roof, o, h, 8); }
      else if (part === 'parking') { Y.wall(M.decks, p, 0, h, 12, 3.4); Y.flat(M.roof, p, h - 1, 8, '#d5d2c9'); }
      else if (part === 'tower') { const c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]), at = (rr, n = 16) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 2 * PI) * rr, c[1] + Math.sin(i / n * 2 * PI) * rr]);
        const lathe = (m, rows, k) => Y.skin(m, rows.map(([y, rr]) => { const o = at(rr); o.push(o[0]); return o.map(q => [q[0], y, q[1]]); }), k, true, true);
        Y.wall(M.rooms, p, 0, 9, 8, 4); Y.flat(M.roof, p, 9, 8); lathe(M.matt, [[8, 4.3], [44, 3.6], [48, 6.6], [49.5, 7.6]], '#d3d2cc'); lathe(M.panel, [[49.5, 7.6], [52.5, 7.6]], '#eceded'); lathe(M.glassD, [[52.5, 7], [57, 8.3]], '#9fb0ba'); lathe(M.panel, [[57, 8.8], [58.2, 8.8], [59.2, 5]], '#e6e8e8'); Y.flat(M.roof, at(5), 59.2, 8); Y.box(M.steel, c[0], 59.2, c[1], .5, 9, .5, '#c8ccce'); }
      else if (part === 'hangar') { Y.wall(M.panel, p, 0, h, 8, 6, h > 30 ? '#dfe3e6' : '#c3c9cd'); Y.wall(M.panel, swell(p, .12), h * .1, h * .72, 14, 26, '#aab3ba'); Y.wall(M.panel, swell(p, .5), h - 2.4, h, 8, 6, '#7f97a6'); Y.flat(M.roof, swell(p, .5), h, 8); }
      else if (part === 'roof') { Y.wall(M.panel, p, h - .5, h, 6, 3, '#e4e6e7'); Y.flat(M.roof, p, h, 8); Y.flat(M.panel, p, h - .5, 6, '#c9cccd', -1); if (far < 900) p.forEach((q, i) => i % 2 || Y.box(M.steel, q[0], 0, q[1], .25, h - .5, .25, '#9ba1a5')); }
      else { const big = Math.abs(area(p)) > 900; Y.wall(big ? M.panel : M.rooms, p, 0, h, big ? 6 : 8, big ? 6 : 3.4, big ? '#d3d5d2' : '#e8e2d6'); Y.flat(M.roof, p, h, 8, h < 8 && !big ? '#b98a76' : '#dadad6'); }
    }
    Y.finish('Airport', { cast: true });
    // woods, as cut-out edges with a crown behind; and more of them where the survey stops, to close the horizon
    const Z = yard(root), R = rng(404), H = 17;
    for (const r of D.wood) { const p = ring(r), d = Math.min(...p.map(q => Math.hypot(...q))); if (d < 130) continue; const h = H * (.75 + R() * .4); Z.wall(M.trees, p, -1, h, h * 4.2, h + 1, '#e6e9dd'); Z.flat(M.crown, swell(p, -5), h * .74, 9, '#4b5733'); }
    for (let i = 0; i < 150; i++) { const a = i / 150 * 2 * PI + R() * .06, d = 4300 + R() * 2600, x = Math.cos(a) * d, z = Math.sin(a) * d, w = 180 + R() * 420, e = .3 * (R() - .5), tx = -Math.sin(a + e), tz = Math.cos(a + e), h = 14 + R() * 12; Z.quad(M.trees, [x - tx * w, -1, z - tz * w], [x + tx * w, -1, z + tz * w], [x + tx * w, h, z + tz * w], [x - tx * w, h, z - tz * w], [-Math.cos(a), .4, -Math.sin(a)], 0, 0, w / 38, 1, '#e6e9dd'); }
    // wind turbines on the plain
    for (const [a, d] of [[-1.72, 5200], [-1.64, 5600], [-1.57, 5100], [-1.28, 6000], [-1.2, 5500], [-.62, 5400], [-.5, 5900], [-2.3, 5600]]) { const x = Math.cos(a) * d, z = Math.sin(a) * d; Z.box(M.matt, x, 0, z, 4, 110, 4, '#dfe3e6'); const t = R() * 2; for (let i = 0; i < 3; i++) { const q = t + i * 2.094, c = Math.cos(q), s = Math.sin(q); Z.quad(M.matt, [x - s * 1.8, 110 + c * -1.8, z + 4], [x + s * 1.8, 110 + c * 1.8, z + 4], [x + c * 46 + s * .4, 110 + s * 46, z + 4], [x + c * 46 - s * .4, 110 + s * 46, z + 4], [0, 0, 1], 0, 0, 1, 1, '#e6eaec'); } }
    Z.finish('Horizon');
  }

  // ---------- a twin-engined airliner, 37.6 m, nose to -z, its nose at the origin. No airline's colours.
  function airliner(Y, M, X, Z, liv) {
    const at = (x, y, z) => [X + x, y, Z + z], n = 26, prof = [[0, .05, 2.95], [.25, .5, 2.98], [.8, .93, 3.08], [1.7, 1.35, 3.25], [2.9, 1.68, 3.42], [4.4, 1.9, 3.55], [6, 1.975, 3.6], [24, 1.975, 3.6], [27, 1.86, 3.7], [30, 1.52, 3.98], [33, 1.05, 4.36], [36, .52, 4.72], [37.4, .2, 4.9]];
    const lerpP = z => { let i = 0; while (i < prof.length - 2 && z > prof[i + 1][0]) i++; const a = prof[i], b = prof[i + 1], u = (z - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };
    const zs = [0, .25, .8, 1.7, 2.9, 4.4, 6, 12, 18, 24, 25.5, 27, 28.5, 30, 31.5, 33, 34.5, 36, 37.4];
    const ringAt = (z, k = 1) => { const [r, y] = lerpP(z), o = []; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI; o.push(at(Math.sin(a) * r * k, y + Math.cos(a) * r * k, z)); } return o; };
    Y.skin(M.shell, zs.map(z => ringAt(z)), (i, j) => { const c = Math.cos(j / n * 2 * PI); return c < -.62 ? '#b9bec2' : c < -.38 && zs[i] > 1 ? liv.line : zs[i] > 30 ? liv.tail : '#dfe2e2'; }, false, true);
    // windows, doors and the cockpit glass sit a finger proud of the skin
    const patch = (z0, z1, a0, a1, c, m = M.glassP) => { for (const s of [-1, 1]) { const q = (z, a) => { const [r, y] = lerpP(z); return at(s * Math.sin(a) * (r + .012), y + Math.cos(a) * (r + .012), z); }, N = [s * Math.sin((a0 + a1) / 2), Math.cos((a0 + a1) / 2), 0]; const k = [q(z0, a0), q(z1, a0), q(z1, a1), q(z0, a1)]; s > 0 ? Y.quad(m, k[1], k[0], k[3], k[2], N, 0, 0, 1, 1, c) : Y.quad(m, ...k, N, 0, 0, 1, 1, c); } };
    for (let z = 5.7; z < 30.6; z += .53) if (Math.abs(z - 14.6) > .1) patch(z, z + .25, 1.3, 1.47, '#1b2228');
    for (const z of [4.35, 31.2]) { patch(z, z + .05, .98, 2, '#6f767b'); patch(z + .82, z + .87, .98, 2, '#6f767b'); patch(z, z + .87, .95, .985, '#6f767b'); }
    for (const [z0, z1, a0, a1] of [[1.32, 1.95, .1, .62], [1.55, 2.3, .66, .98], [2.36, 2.86, .8, 1.12]]) patch(z0, z1, a0, a1, '#14191e');
    // wings: root chord 7, tip 1.6, swept 27 degrees, a little dihedral
    const foil = (x, z, ch, y, t) => [[0, 0], [.04, .5], [.15, .9], [.38, 1], [.7, .55], [1, .02], [.7, -.3], [.38, -.55], [.12, -.5], [0, 0]].map(([u, v]) => at(x, y + v * t, z + u * ch));
    for (const s of [-1, 1]) {
      Y.skin(M.shell, [[1.2, 11.7, 7.6, 2.35, .52], [2, 12.1, 7, 2.4, .46], [6.2, 14.6, 4.4, 2.75, .27], [16.4, 20, 1.75, 3.65, .1], [16.9, 20.6, 1.1, 3.75, .05]].map(q => foil(s * q[0], ...q.slice(1))), '#c9ced2', s > 0, false);
      Y.skin(M.shell, [[16.8, 20.7, 1.1, 3.7, .05], [17.15, 21.5, .75, 5.5, .04]].map(([x, z, c, y, t]) => [[0, 0], [.5, 1], [1, 0], [.5, -1], [0, 0]].map(([u, v]) => at(s * (x + v * t), y, z + u * c))), liv.tail, s > 0, false);
      Y.skin(M.shell, [[.4, 32.6, 3.5, 4.9, .2], [6.1, 36.2, 1.4, 5.35, .07]].map(q => foil(s * q[0], ...q.slice(1))), '#d3d7da', s > 0, false);
      // engine: cowl, lip, fan, spinner, core
      const ex = s * 5.75, ey = 1.52, lathe = (m, rows, k, flip) => Y.skin(m, rows.map(([z, r]) => Array.from({ length: 21 }, (_, i) => at(ex + Math.sin(i / 20 * 2 * PI) * r, ey + Math.cos(i / 20 * 2 * PI) * r, z))), k, flip, true);
      lathe(M.shell, [[11.2, .9], [11.5, 1.03], [12.4, 1.13], [13.6, 1.1], [14.9, .88]], liv.cowl); lathe(M.steel, [[11.2, .9], [11.14, .86], [11.3, .8]], '#dfe3e6', true); lathe(M.matt, [[11.3, .8], [11.9, .82]], '#4b5157', true);
      lathe(M.matt, [[11.88, .84], [11.9, .26]], (i, j) => j % 2 ? '#22262a' : '#4a5056', true); lathe(M.steel, [[11.9, .27], [11.7, .22], [11.45, .02]], '#7d868c', true); lathe(M.steel, [[14.5, .62], [15.6, .36], [16, .05]], '#6d6761');
      Y.box(M.shell, ex, 2.4, Z * 0 + 0, 0, 0, 0);
      Y.skin(M.shell, [[-.16, 0], [.16, 0]].map(([o]) => [at(ex + o, 2.5, 12.2), at(ex + o, 2.75, 14.2), at(ex + o, 2.4, 16), at(ex + o, 2.2, 14.6), at(ex + o, 2.5, 12.2)]), '#c9ced2', false, false);
      for (const o of [-.46, .46]) wheel(Y, M, X + s * 3.8 + o, .57, Z + 17.6, .57, .36); Y.box(M.steel, X + s * 3.8, .5, Z + 17.6, .22, 2, .22, '#9aa1a6'); Y.box(M.matt, X + s * 3.8, .5, Z + 17.6, .9, .14, .14, '#777d82');
      Y.quad(M.shell, ...(s > 0 ? [at(4.25, .75, 17), at(4.25, .75, 18.2), at(4.2, 2.3, 18.2), at(4.2, 2.3, 17)] : [at(-4.25, .75, 18.2), at(-4.25, .75, 17), at(-4.2, 2.3, 17), at(-4.2, 2.3, 18.2)]), [s, 0, 0], 0, 0, 1, 1, '#e2e5e6');
    }
    for (const o of [-.25, .25]) wheel(Y, M, X + o, .38, Z + 5, .38, .22); Y.box(M.steel, X, .38, Z + 5, .16, 1.7, .16, '#b4babf');
    Y.skin(M.shell, [[5.4, 29.6, 6.4, .2], [6.6, 31, 5.2, .18], [11.7, 35.4, 2.2, .08]].map(([y, z, c, t]) => [[0, 0], [.25, 1], [.7, .6], [1, 0], [.7, -.6], [.25, -1], [0, 0]].map(([u, v]) => at(v * t, y, z + u * c))), liv.tail, false, true);
    for (const s of [-1, 1]) { const q = (y, z) => at(s * .215, y, z), m = liv.mark; const pts = [q(8, 33.9), q(8, 36), q(10, 36.6), q(10, 35.7)]; s > 0 ? Y.quad(M.shell, pts[1], pts[0], pts[3], pts[2], [1, 0, 0], 0, 0, 1, 1, m) : Y.quad(M.shell, ...pts, [-1, 0, 0], 0, 0, 1, 1, m); }
  }
  const turned = (root, x, z, ry) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); return g; };
  function wheel(Y, M, x, y, z, r, w) { const c = 14, ring = (X, R) => Array.from({ length: c + 1 }, (_, i) => [X, y + Math.cos(i / c * 2 * PI) * R, z + Math.sin(i / c * 2 * PI) * R]); Y.skin(M.matt, [ring(x - w / 2, .02), ring(x - w / 2, r * .55)], '#8d9397', false, true); Y.skin(M.matt, [ring(x - w / 2, r * .55), ring(x - w / 2, r * .93), ring(x - w * .3, r), ring(x + w * .3, r), ring(x + w / 2, r * .93), ring(x + w / 2, r * .55)], '#1a1b1c', false, true); Y.skin(M.matt, [ring(x + w / 2, r * .55), ring(x + w / 2, .02)], '#8d9397', false, true); }

  // A jet bridge from a finger's tip to a door: rotunda, two telescoping tunnels, a cab, the drive legs, a crew stair.
  function bridgeTo(Y, M, k, fx, dx, dz) {
    const a = [fx, -68.2], L = Math.hypot(dx - a[0], dz - a[1]), d = [(dx - a[0]) / L, (dz - a[1]) / L], n = [-d[1], d[0]], y0 = 4.35, y1 = 3.3;
    const tube = (s0, s1, w, h, m, c, drop = 0) => { const P = (s, o, y) => [a[0] + d[0] * s + n[0] * o, lerp(y0, y1, s / L) + y - drop, a[1] + d[1] * s + n[1] * o], N = [n[0], 0, n[1]], u = (s1 - s0) / 6;
      Y.quad(m, P(s1, w, 0), P(s0, w, 0), P(s0, w, h), P(s1, w, h), N, 0, 0, u, 1, c); Y.quad(m, P(s0, -w, 0), P(s1, -w, 0), P(s1, -w, h), P(s0, -w, h), N.map(q => -q), 0, 0, u, 1, c);
      Y.quad(M.panel, P(s0, w, h), P(s0, -w, h), P(s1, -w, h), P(s1, w, h), [0, 1, 0], 0, 0, 1, u, '#d9dcdd'); Y.quad(M.panel, P(s0, -w, 0), P(s0, w, 0), P(s1, w, 0), P(s1, -w, 0), [0, -1, 0], 0, 0, 1, u, '#8f9598');
      Y.quad(M.matt, P(s1, -w, 0), P(s1, w, 0), P(s1, w, h), P(s1, -w, h), [d[0], 0, d[1]], 0, 0, 1, 1, '#5d6367'); Y.quad(M.matt, P(s0, w, 0), P(s0, -w, 0), P(s0, -w, h), P(s0, w, h), [-d[0], 0, -d[1]], 0, 0, 1, 1, '#5d6367'); };
    const drum = Array.from({ length: 12 }, (_, i) => [a[0] + Math.cos(i / 6 * PI) * 2.1, a[1] + Math.sin(i / 6 * PI) * 2.1]); Y.wall(M.panel, drum, 3.9, 7.4, 3, 3.5, '#e6e8e8'); Y.flat(M.roof, drum, 7.4, 6); Y.flat(M.panel, drum, 3.9, 6, '#8f9598', -1); k.cyl('matte', '#8f9498', a[0], 0, a[1], .55, 3.9, 12);
    tube(1.6, L * .58, 1.35, 2.5, M.glass, '#e9edee'); tube(L * .5, L - 3, 1.6, 2.9, M.panel, '#eef0f0', .2); tube(L - 3.2, L, 1.95, 3.1, M.panel, '#8795a0', .25);
    const g = s => [a[0] + d[0] * s, a[1] + d[1] * s], b = g(L - 6.5), yb = lerp(y0, y1, (L - 6.5) / L) - .2; for (const o of [-1.5, 1.5]) { const x = b[0] + n[0] * o, z = b[1] + n[1] * o; k.box('paint', '#d3d6d7', x, .7, z, .34, yb - .5, .34); k.cyl('matte', '#17181a', x - .16, .45, z, .45, .32, 14, 0, PI / 2); } k.box('paint', '#c99a2b', b[0], .5, b[1], 3.6, .3, .5, Math.atan2(d[0], d[1]) + 0);
    const t = g(L - 4.4); for (let i = 0; i < 12; i++) k.box('metal', '#8f959a', t[0] + n[0] * (2.2 + i * .28), .25 + i * 0 + (11 - i) * .27, t[1] + n[1] * (2.2 + i * .28), .3, .05, .9, Math.atan2(d[0], d[1])); for (const e of [-.45, .45]) k.rod('metal', '#b9bec2', [t[0] + n[0] * 2.1 + d[0] * e, 4.2, t[1] + n[1] * 2.1 + d[1] * e], [t[0] + n[0] * 5.4 + d[0] * e, 1.1, t[1] + n[1] * 5.4 + d[1] * e], .03);
  }

  // ---------- what works on an apron. All of it in the kit's own frame, forward +z.
  function gear(k) {
    const tyre = (x, z, r = .3, w = .22) => { k.add('matte', 'cyl14', '#161718', x + w / 2, r, z, r * 2, w, r * 2, 0, 0, PI / 2); k.add('metal', 'cyl8', '#a4aab0', x + w / 2 + .01, r, z, r, w + .02, r, 0, 0, PI / 2); };
    const four = (w, l, r = .3) => { for (const s of [-1, 1]) for (const e of [-1, 1]) tyre(s * w, e * l, r); };
    const bagCols = ['#24303f', '#6b1f24', '#3b3f42', '#1c1d20', '#7a5a38', '#2f5a4a', '#8a8d90', '#a2622a', '#43325c'];
    const G = {
      suitcase(x, y, z, ry = 0, o = {}) { const c = o.c || k.pick(bagCols), w = o.w || k.rnd(.42, .56), h = o.h || k.rnd(.58, .78), d = k.rnd(.22, .3); k.push(x, y, z, ry, 1, o.rx || 0, o.rz || 0); k.box('paint', c, 0, .04, 0, w, h, d); for (const s of [-.28, 0, .28]) k.box('paint', c, s * w, .06, 0, .035, h - .04, d + .025); k.box('metal', '#2b2d30', 0, h + .04, 0, w * .36, .05, .035); for (const s of [-1, 1]) k.box('matte', '#141414', s * w * .4, 0, 0, .05, .05, d * .8); k.pop(); },
      tug(x, z, ry, c = '#d8d9d6') { k.push(x, 0, z, ry); four(.66, .85, .34); k.box('paint', c, 0, .36, 0, 1.4, .42, 2.9); k.box('paint', c, 0, .78, .95, 1.36, .36, .95, 0, 0, 0, [.94, .9]); k.box('paint', c, 0, .78, -1.0, 1.36, .24, .8); k.box('matte', '#202326', 0, .78, -.2, .56, .16, .5); k.box('matte', '#202326', 0, .92, -.46, .56, .5, .1, 0, -.12); k.rod('matte', '#17181a', [0, .95, .55], [0, 1.24, .2], .025); k.add('matte', 'cyl12', '#17181a', 0, 1.22, .2, .4, .03, .4, -.6); for (const s of [-1, 1]) { k.box('paint', '#2d3134', s * .66, .78, -.35, .06, 1.25, .06); k.box('paint', '#2d3134', s * .66, .98, .5, .05, 1.05, .05); k.glow('#fff4da', s * .46, .84, 1.44, .2, .12, .03, 1.2); } k.box('paint', c, 0, 2.02, .06, 1.44, .07, 1.2); k.cyl('lit', '#ff9a1f', 0, 2.09, .1, .07, .14, 8); k.box('paint', '#c89a22', 0, .42, 1.46, 1.42, .16, .06); k.box('metal', '#6e7479', 0, .3, -1.55, .14, .12, .3); k.pop(); },
      cart(x, z, ry, o = {}) { k.push(x, o.y || 0, z, ry, 1, o.rx || 0, o.rz || 0); four(.62, 1.02, .22); k.box('metal', '#7c8387', 0, .3, 0, 1.5, .12, 2.9); k.box('paint', o.c || '#dfe1df', 0, 1.86, 0, 1.56, .07, 2.96); for (const s of [-1, 1]) for (const e of [-1, 1]) k.box('metal', '#9aa1a5', s * .72, .42, e * 1.42, .06, 1.46, .06); for (const e of [-1, 1]) k.box('paint', o.c || '#dfe1df', 0, .42, e * 1.42, 1.44, 1.44, .035); k.box('metal', '#9aa1a5', 0, .95, 0, .04, .04, 2.8); k.box('paint', '#2d4a63', -.73, 1.1, 0, .02, .76, 2.8); k.rod('metal', '#6e7479', [0, .3, 1.45], [0, .3, 2.2], .035);
        if (!o.empty) for (let i = 0; i < 9; i++) G.suitcase(k.rnd(-.4, .4), .42 + (i > 4 ? .56 : 0), -1.1 + (i % 5) * .54, 1.57, { w: .5, h: .5 }); k.pop(); },
      dolly(x, z, ry, box = 1) { k.push(x, 0, z, ry); four(.72, .8, .2); k.box('metal', '#80878c', 0, .34, 0, 1.75, .14, 2.2); for (let i = -3; i < 4; i++) k.add('metal', 'cyl8', '#b3b9bd', .8, .5, i * .3, .09, 1.6, .09, 0, 0, PI / 2); if (box) { k.box('metal', '#b9c0c4', 0, .56, 0, 1.52, .5, 1.9); k.box('metal', '#aeb6ba', 0, 1.06, 0, 1.52, 1.08, 1.9, 0, 0, 0, [1, 1]); k.box('paint', '#2d4a63', .765, .7, 0, .015, 1.3, 1.6); for (const e of [-.9, 0, .9]) k.box('metal', '#8d959a', .78, .58, e, .03, 1.55, .05); } k.pop(); },
      stairs(x, z, ry) { k.push(x, 0, z, ry); four(.82, 1.9, .4); k.box('paint', '#e6e7e4', 0, .5, -.2, 1.9, .5, 6.2); k.box('paint', '#e6e7e4', 0, 1, -2.5, 1.9, 1.05, 1.5, 0, 0, 0, [.94, .82, -.05]); k.box('glass', '#1f2a32', 0, 1.35, -2.55, 1.92, .5, 1.1); k.box('glass', '#1f2a32', 0, 1.35, -3.2, 1.6, .5, .12); for (let i = 0; i < 14; i++) k.box('metal', '#9aa1a5', 0, .95 + i * .185, -1.3 + i * .3, 1.35, .05, .32); for (const s of [-1, 1]) { k.push(s * .74, 1.1, 1.0, 0, 1, -.55); k.box('paint', '#2f6f86', 0, -.35, 0, .05, 1.2, 5.3); k.pop(); k.rod('metal', '#d1d5d7', [s * .74, 1.9, -1.4], [s * .74, 4.65, 3], .03); k.box('metal', '#8a9196', s * .6, .9, 2.4, .1, 2.4, .1); } k.box('metal', '#9aa1a5', 0, 3.45, 3.6, 1.5, .08, 1.5); for (const s of [-1, 1]) k.box('paint', '#2f6f86', s * .74, 3.5, 3.6, .05, 1.1, 1.5); k.pop(); },
      belt(x, z, ry) { k.push(x, 0, z, ry); four(.78, 1.5, .32); k.box('paint', '#cfa32c', 0, .4, 0, 1.7, .5, 4); k.box('paint', '#cfa32c', -.55, .9, -1.1, .55, .4, .9); k.push(.25, 1.55, .4, 0, 1, -.3); k.box('paint', '#e2e4e1', 0, -.12, 0, .86, .16, 7.6); k.box('matte', '#1b1c1d', 0, .05, 0, .66, .03, 7.5); for (const s of [-1, 1]) k.box('metal', '#aab0b4', s * .42, .06, 0, .03, .2, 7.4); k.pop(); k.rod('metal', '#6e7479', [.25, .8, 1.2], [.25, 1.9, 2.1], .06); k.pop(); },
      gpu(x, z, ry) { k.push(x, 0, z, ry); four(.6, .8, .24); k.box('paint', '#dadcd8', 0, .34, 0, 1.36, 1.15, 2.4); k.box('matte', '#2a2d30', .69, .6, 0, .01, .6, 1.5); k.box('matte', '#2a2d30', 0, .7, 1.21, .9, .5, .01); k.box('paint', '#c89a22', 0, 1.49, -.4, .8, .02, .9); k.rod('metal', '#6e7479', [0, .34, 1.2], [0, .2, 2.2], .035); k.pop(); },
      tanker(x, z, ry) { k.push(x, 0, z, ry); for (const e of [-3.6, -2.4, 2.9]) for (const s of [-1.05, 1.05]) tyre(s, e, .5, .34); k.box('matte', '#2b2e31', 0, .7, -.4, 1.1, .3, 9); k.box('paint', '#eceeea', 0, .75, 3.9, 2.4, 2.1, 1.9, 0, 0, 0, [.97, .9, -.06]); k.box('glass', '#1a242c', 0, 1.75, 4.78, 2.1, .8, .12, 0, -.09); for (const s of [-1, 1]) k.box('glass', '#1a242c', s * 1.18, 1.75, 4.1, .06, .74, .9); k.add('paint', 'cyl20', '#e8eae6', 0, 1.95, -4.9, 2.4, 7.5, 1.9, PI / 2); k.box('paint', '#b5452f', 0, 1.9, -1.15, 2.43, .16, 7.2); for (const s of [-1, 1]) k.box('metal', '#9ea5a9', s * 1.05, .75, -.4, .3, .5, 3); k.box('metal', '#9ea5a9', 0, 2.9, -1.2, .7, .08, 5.6); for (const s of [-1, 1]) k.rod('metal', '#c3c8cb', [s * .35, 3.3, -4], [s * .35, 3.3, 1.6], .02); k.pop(); },
      mast(x, z) { k.cyl('matte', '#a3a6a4', x, 0, z, .75, .7, 12); k.cyl('metal', '#b7bcbf', x, .7, z, .3, 25, 10, 0, 0, [.5, .5]); k.box('metal', '#878e93', x, 25, z, 3.4, .16, 1.6); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { k.box('paint', '#6f767b', x - 1.35 + i * .9, 25.3, z + s * .7, .7, .55, .2, 0, s * .6); k.glow('#f4f5ee', x - 1.35 + i * .9, 25.34, z + s * .82, .58, .4, .02, .9); } for (let y = 2; y < 25; y += .6) k.box('metal', '#8d9499', x, y, z + .32, .34, .03, .03); },
      ext(x, z) { k.push(x, 0, z, k.rnd(6)); k.cyl('paint', '#b32a22', 0, .16, 0, .14, .78, 10); k.ball('paint', '#b32a22', 0, .84, 0, .14, .7); k.cyl('metal', '#2b2d30', 0, 1.0, 0, .04, .14, 6); for (const s of [-1, 1]) k.add('matte', 'cyl10', '#17181a', s * .2 + .03, .16, 0, .32, .06, .32, 0, 0, PI / 2); k.rod('metal', '#55595c', [0, .9, -.14], [0, 1.15, -.4], .02); k.pop(); },
      chock(x, z, ry = 0) { k.push(x, 0, z, ry); k.add('paint', 'wedge', '#d8a728', 0, 0, .12, .7, .2, .22); k.pop(); },
    };
    return G;
  }

  // ---------- six suits the figure kit does not have, each laid over the nearest body it does
  const MAT = new Map();
  const mat = (c, rough = .7, metal = 0, o) => { const key = c + rough + metal + JSON.stringify(o || 0); if (!MAT.has(key)) MAT.set(key, K.shared(new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...o }))); return MAT.get(key); };
  const lamp = (c, k = 2) => mat('#000000', .6, 0, { emissive: c, emissiveIntensity: k });
  const both = { side: T.DoubleSide }, GEO = {}, geo = (key, f) => GEO[key] || (GEO[key] = K.shared(f()));
  const V3 = p => new T.Vector3(...p), ballG = () => geo('ball', () => new T.SphereGeometry(1, 18, 12)), boxG = () => geo('box', () => new T.BoxGeometry(1, 1, 1));
  function on(parent, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
  function limb(parent, m, a, b, r0, r1, u0 = 0, u1 = 1, seg = 12) { const p = V3(a).lerp(V3(b), u0), d = V3(a).lerp(V3(b), u1).sub(p), L = d.length(), o = on(parent, new T.CylinderGeometry(r1, r0, L, seg), m); o.position.copy(p).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(L)); return o; }
  const pipe = (parent, m, r, pts, seg = 12, rad = 5) => on(parent, new T.TubeGeometry(K.curve(pts), seg, r, rad), m);
  // a surface given by f(u, v) -> [x, y, z]
  function sheet(parent, m, f, nu = 14, nv = 14) { const p = [], ix = [], uv = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); if (i && j) { const a = j * (nu + 1) + i, b = a - nu - 1; ix.push(b - 1, a - 1, a, b - 1, a, b); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return on(parent, g, m); }
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skinTo = c => Object.fromEntries(SKINS.map(s => [s, c]));
  const each = (root, f) => root.traverse(o => { if (o.isMesh && o.material && o.material.color) f(o, '#' + o.material.color.getHexString(), o.material.defines || {}); });
  const armOf = (f, i) => { const a = f.rig.arms[i]; return [a.bindA, a.bindE, a.bindW]; };
  const legOf = i => { const s = i ? 1 : -1; return [[s * .096, 0, 0], [s * .13, -.432, .048], [s * .145, -.848, 0]]; };
  // a line drawn on the chest or back: [angle round the trunk (0 is the front), height] points
  const trace = (f, m, r, pts, off = .012) => pipe(f.rig.trunk, m, r, pts.map(([a, y]) => CH.surface(f, a, y, off)));
  // a patch of the trunk between two angles and two heights
  const patch = (f, m, a0, a1, y0, y1, off = .014, bow = 0) => sheet(f.rig.trunk, m, (u, v) => CH.surface(f, lerp(a0, a1, u), lerp(y1, y0, v) - bow * Math.sin(u * PI) * v, off), 14, 10);

  // the borrowed body carries a blade on its back; these two do not
  const unarmed = f => { const g = f.rig.trunk.children.find(c => c.isGroup && Math.abs(c.position.y - .319) < .002 && Math.abs(c.position.z + .219) < .002); if (g) f.rig.trunk.remove(g); return f; };

  const SUIT = {
    // Bucky: dark jacket with the left sleeve gone, and the whole arm in banded steel with the red star
    wintersoldier(into, x, z, o) {
      const f = CH.figure(into, 'civilian', x, z, { scale: .99, ...o, build: 'heroic', outfit: 'tailored', hair: 'long', beard: '' });
      each(f, (m, c, D) => { if (D.NYC_HAIR) { m.scale.y *= .8; m.position.y += .022; } });
      STK.dress(f, { ...skinTo('#dba27e'), '#323541': '#1d2026', ...Object.fromEntries(['#e9e7e1', '#5a1d24', '#22252e', '#1f3352', '#3a3d44'].map(c => [c, '#33191d'])), '#161922': '#1b1d23', '#513227': '#2c1d16' });
      const steel = mat('#aeb5bb', .3, .82), seam = mat('#4c5258', .45, .7), strap = mat('#0e0f12', .55), [a, e, w] = armOf(f, 1), arm = f.rig.arms[1];
      for (let i = 0; i < 6; i++) { limb(arm.upper, steel, a, e, .098 - i * .0045, .094 - i * .0045, .05 + i * .16, .19 + i * .16); limb(arm.upper, seam, a, e, .091 - i * .0042, .091 - i * .0042, .18 + i * .16, .22 + i * .16); }
      for (let i = 0; i < 6; i++) { limb(arm.fore, steel, e, w, .073 - i * .0045, .07 - i * .0045, .02 + i * .16, .165 + i * .16); limb(arm.fore, seam, e, w, .067 - i * .0042, .067 - i * .0042, .15 + i * .16, .19 + i * .16); }
      on(arm.upper, ballG(), steel, [a[0] + .012, a[1] + .004, a[2]], [.105, .1, .102]); on(arm.fore, ballG(), seam, e, [.07, .07, .07]);
      each(f.rig.hands[1], m => { m.material = steel; });
      const st = new T.Shape(); for (let i = 0; i < 10; i++) { const t = i * PI / 5, r = i % 2 ? .4 : 1; st[i ? 'lineTo' : 'moveTo'](r * Math.sin(t), r * Math.cos(t)); }
      on(arm.upper, new T.ExtrudeGeometry(st, { depth: .15, bevelEnabled: false }), mat('#b3141f', .45, .2), [a[0] + .097, a[1] - .035, a[2]], [.042, .042, .1], [0, PI / 2, 0]);
      for (const y of [.2, .3, .4]) { trace(f, strap, .011, [[-.75, y + .03], [-.3, y], [.3, y], [.75, y + .03]], .024); on(f.rig.trunk, boxG(), seam, CH.surface(f, .12, y, .034), [.03, .026, .012]); }
      CH.layer(f, strap, .045, .1, .026); for (const s of [-1, 1]) { const [h, k] = legOf(s > 0 ? 1 : 0); limb(f.rig.legs[s > 0 ? 1 : 0].children[0], strap, h, k, .098, .094, .4, .48); on(f.rig.legs[s > 0 ? 1 : 0].children[0], boxG(), strap, [h[0] + s * .085, -.2, .02], [.04, .13, .075]); }
      return f;
    },
    // Wanda: a long dark red coat over a black bodice, red light gathering in both hands
    scarletwitch(into, x, z, o) {
      const f = CH.figure(into, 'civilian', x, z, { scale: .98, ...o, build: 'female', outfit: 'mj', hair: 'long', hands: 'cast' });
      each(f, (m, c) => { if (c === '#fe8227' || c === '#000000') m.visible = false; });
      STK.dress(f, { ...skinTo('#e7b990'), '#282b39': '#6b1220', '#161922': '#131318', '#301c19': '#4e2718' });
      const red = mat('#6b1220', .55, 0, both), black = mat('#121115', .5), T0 = f.rig.trunk;
      patch(f, black, -.62, .62, .06, .47, .012, .03); for (let i = 0; i < 5; i++) trace(f, mat('#6b1220', .5), .004, [[-.2, .12 + i * .07], [0, .1 + i * .07], [.2, .12 + i * .07]], .02);
      for (const s of [-1, 1]) trace(f, red, .014, [[s * .62, .06], [s * .66, .28], [s * .6, .47], [s * .42, .56]], .018);
      CH.layer(f, black, .05, .095, .022);
      // skirts of the coat, open in front, blown back
      sheet(T0, red, (u, v) => { const a = .55 + u * (2 * PI - 1.1), p = CH.surface(f, a, .06, .02), g = 1 + v * .75, back = (1 - Math.cos(a)) / 2; return [p[0] * g + .018 * Math.sin(u * 30) * v, .06 - .72 * v + .1 * v * v * back, p[2] * g - v * v * .3 * back + .02 * Math.cos(u * 26) * v]; }, 36, 10);
      trace(f, mat('#8d8f94', .3, .8), .004, [[-.5, .55], [0, .5], [.5, .55]], .012);
      const hot = new T.MeshBasicMaterial({ color: '#e0061c', transparent: true, opacity: .85, depthWrite: false });
      const mist = new T.SpriteMaterial({ map: tex(cv(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 63); g.addColorStop(0, 'rgba(255,70,80,.85)'); g.addColorStop(.3, 'rgba(225,12,34,.5)'); g.addColorStop(1, 'rgba(190,0,24,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); })), transparent: true, depthWrite: false });
      f.rig.hands.forEach((h, i) => {
        for (let k = 0; k < 3; k++) { const pts = []; for (let j = 0; j <= 12; j++) { const t = j / 12 * 4.6 + k * 1.7 + i, r = .1 + .035 * Math.sin(t * 2.1 + k); pts.push([Math.cos(t) * r, -.07 + .07 * Math.sin(t * 1.4 + k * 2), Math.sin(t) * r + .03]); } const p = pipe(h, hot, .0045, pts, 32, 4); p.castShadow = p.receiveShadow = false; p.userData.keep = true; }
        { const m = new T.Sprite(mist); m.scale.setScalar(.7); m.position.set(0, -.06, .04); m.userData.keep = true; h.add(m); }
      });
      return f;
    },
    // Scott: red panels on black, silver piping, the closed helmet with its red eyes
    antman(into, x, z, o) {
      const f = unarmed(CH.figure(into, 'bullseye', x, z, { scale: .99, ...o })), red = mat('#a3161f', .5, .1), silver = mat('#aab0b6', .32, .75), dark = mat('#1a1b1f', .55), T0 = f.rig.trunk, H = f.rig.head;
      each(f, (m, c) => { let p = m.parent; while (p && p !== H && p !== f) p = p.parent; if (p === H || c === '#acbdc9') m.visible = false; });
      STK.dress(f, { '#0d0f12': '#1d1e22', '#15171c': '#1a1b1f' });
      for (const s of [-1, 1]) {
        patch(f, red, s * .12, s * 1.15, .3, .55, .013); patch(f, red, s * 2.0, s * 2.95, .25, .55, .013); patch(f, red, s * .75, s * 1.6, .1, .28, .013);
        trace(f, silver, .0065, [[s * .1, .56], [s * .1, .4], [s * .24, .29], [s * .72, .27], [s * .68, .1]], .02);
        const i = s > 0 ? 1 : 0, [a, e, w] = armOf(f, i), [h, k, n] = legOf(i), thigh = f.rig.legs[i].children[0], shin = f.rig.knees[i].children[0];
        on(f.rig.arms[i].upper, ballG(), red, [a[0] + s * .006, a[1] + .004, a[2]], [.092, .085, .09]); limb(f.rig.arms[i].upper, red, a, e, .073, .066, .3, .78); limb(f.rig.arms[i].fore, red, e, w, .062, .05, .22, .8); limb(f.rig.arms[i].fore, silver, e, w, .054, .052, .8, .86);
        limb(thigh, red, h, k, .102, .086, .3, .78); limb(shin, red, k, n, .076, .064, .15, .5); limb(shin, silver, k, n, .066, .064, .5, .54); on(shin, ballG(), dark, [k[0], k[1], k[2] + .035], [.055, .06, .045]);
      }
      CH.layer(f, dark, .04, .1, .02); on(T0, geo('disc', () => new T.CylinderGeometry(1, 1, 1, 20)), silver, CH.surface(f, 0, .07, .025), [.036, .018, .036], [PI / 2, 0, 0]); on(T0, geo('disc'), lamp('#ff3b2a', 1.4), CH.surface(f, 0, .07, .035), [.02, .012, .02], [PI / 2, 0, 0]);
      // helmet: shell, brow, two red eyes, the breathing plate and its pipes
      on(H, ballG(), silver, [0, .022, -.004], [.128, .163, .15]); on(H, ballG(), dark, [0, .03, -.03], [.134, .158, .142]); on(H, ballG(), silver, [0, -.075, .045], [.092, .082, .098]);
      for (const s of [-1, 1]) { on(H, ballG(), dark, [s * .054, .012, .108], [.05, .042, .044], [0, s * .42, s * -.2]); on(H, ballG(), lamp('#e0121e', .75), [s * .056, .012, .118], [.039, .031, .041], [0, s * .42, s * -.2]); pipe(H, dark, .012, [[s * .05, -.105, .115], [s * .11, -.1, .07], [s * .135, -.05, .0], [s * .12, .02, -.06]]); on(H, geo('disc'), silver, [s * .132, .012, -.005], [.034, .02, .034], [0, 0, PI / 2]); pipe(H, silver, .0055, [[s * .1, .1, .03], [s * .085, .185, -.01], [s * .07, .22, -.05]]); }
      on(H, boxG(), silver, [0, .085, .118], [.03, .12, .04], [-.5, 0, 0]); for (let i = 0; i < 4; i++) on(H, boxG(), dark, [0, -.06 - i * .019, .143 - i * .004], [.07 - i * .008, .007, .012]);
      on(T0, boxG(), dark, [0, .4, -.18], [.19, .22, .07]); on(T0, boxG(), silver, [0, .4, -.218], [.1, .15, .012]);
      return f;
    },
    // Rhodes: the kit's armour in gunmetal, with the gun on the right shoulder and the pod on the left
    warmachine(into, x, z, o) {
      const f = CH.figure(into, 'ironman', x, z, { scale: 1.03, ...o }), g = f.children[0], T0 = f.rig.trunk, fly = o.pose === 'fly', gun = mat('#2b2e33', .42, .7), plate = mat('#5a6067', .38, .75), dark = mat('#17191c', .5, .6);
      STK.dress(f, { '#c21c28': '#474c54', '#ce2030': '#474c54', '#e2aa48': '#989ea5' }); g.scale.x *= 1.1; g.scale.z *= 1.08;
      const mount = new T.Group(); mount.position.set(-.2, .66, -.06); mount.scale.setScalar(1.5); if (fly) mount.rotation.x = -PI / 2; T0.add(mount);
      on(mount, boxG(), gun, [0, .02, -.02], [.12, .1, .26]); on(mount, boxG(), plate, [0, .085, -.06], [.1, .05, .16]); on(mount, geo('disc', () => new T.CylinderGeometry(1, 1, 1, 20)), dark, [0, .07, .12], [.05, .1, .05], [PI / 2, 0, 0]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; on(mount, geo('disc'), dark, [Math.cos(a) * .03, .07 + Math.sin(a) * .03, .33], [.0105, .38, .0105], [PI / 2, 0, 0]); } for (const q of [.27, .5]) on(mount, geo('disc'), gun, [0, .07, q], [.045, .02, .045], [PI / 2, 0, 0]);
      const pod = new T.Group(); pod.position.set(.2, .68, -.06); if (fly) pod.rotation.x = -PI / 2; T0.add(pod); on(pod, boxG(), gun, [0, 0, 0], [.14, .12, .25]); for (let i = 0; i < 6; i++) on(pod, geo('disc'), dark, [(i % 3 - 1) * .04, ((i / 3 | 0) - .5) * .05, .126], [.015, .01, .015], [PI / 2, 0, 0]);
      on(T0, boxG(), plate, [0, .42, -.2], [.3, .3, .12]); f.rig.hands.forEach(h => on(h, boxG(), dark, [0, .07, -.045], [.035, .2, .035]));
      return f;
    },
    // T'Challa: black weave under fine silver lines, the necklace and cat ears
    blackpanther(into, x, z, o) {
      const f = unarmed(CH.figure(into, 'bullseye', x, z, o)), H = f.rig.head, silver = mat('#b9c0c8', .28, .85), black = mat('#0e0f12', .42, .25), T0 = f.rig.trunk;
      each(f, (m, c) => { let p = m.parent; while (p && p !== H && p !== f) p = p.parent; if (c === '#acbdc9' || p === H && c !== '#0d0f12') m.visible = false; });
      STK.dress(f, { '#0d0f12': '#131519', '#15171c': '#0e0f12', '#161922': '#0e0f12' });
      for (const s of [-1, 1]) {
        for (const q of [[[.06, .5], [.34, .43], [.7, .33], [.95, .16]], [[.05, .4], [.22, .32], [.4, .2], [.46, .08]], [[.5, .52], [.95, .42], [1.4, .28]], [[2.9, .5], [2.4, .4], [2.1, .22]]]) trace(f, silver, .0042, q.map(([a, y]) => [s * a, y]), .013);
        const i = s > 0 ? 1 : 0, [a, e, w] = armOf(f, i), A = f.rig.arms[i];
        for (const u of [.3, .62]) limb(A.upper, silver, a, e, .0745 - u * .012, .0745 - u * .012, u, u + .025); for (const u of [.25, .5, .78]) limb(A.fore, silver, e, w, .064 - u * .014, .064 - u * .014, u, u + .025);
        // ears, eyes, the lines of the mask
        on(H, new T.ConeGeometry(.034, .07, 10), black, [s * .076, .168, -.012], [1, 1, .55], [-.1, 0, s * -.3]);
        on(H, ballG(), lamp('#dfe8f2', .9), [s * .047, .02, .123], [.027, .0115, .014], [0, s * .42, s * .3]);
        pipe(H, silver, .003, [[s * .012, .125, .121], [s * .03, .06, .142], [s * .07, .045, .125], [s * .108, .02, .07]]); pipe(H, silver, .003, [[s * .02, -.03, .15], [s * .06, -.055, .122], [s * .095, -.03, .078]]);
      }
      for (let i = 0; i < 13; i++) { const a = (i - 6) * .13, p = CH.surface(f, a, .545 - .05 * Math.cos(a * 1.6), .016); on(T0, new T.ConeGeometry(.0085, .04, 6), silver, p, [1, 1, 1], [PI, 0, 0]); }
      trace(f, silver, .006, [[-.95, .57], [-.5, .535], [0, .515], [.5, .535], [.95, .57]], .014); CH.layer(f, mat('#1c1e23', .5, .3), .045, .09, .016);
      return f;
    },
    // Vision: crimson face, green and gold, the yellow stone, a long pale-gold cape
    vision(into, x, z, o) {
      const f = CH.figure(into, 'sentry', x, z, { scale: 1.01, ...o }), H = f.rig.head, T0 = f.rig.trunk, green = mat('#27574d', .45, .3), gold = mat('#c79f4a', .35, .65), skin = '#8d1f2e';
      each(f, (m, c, D) => { if (D.NYC_HAIR) m.visible = false; });
      STK.dress(f, { ...skinTo(skin), '#c08a1c': '#27574d', '#182c49': '#8a7546', '#161922': '#1b3b35' });
      // cap of metal over the crown and down behind the ears; seams on the face
      sheet(H, green, (u, v) => { const a = (u - .5) * 2 * PI, front = Math.pow(Math.max(0, Math.cos(a)), 2), t = v * lerp(2.15, 1.02, front); return [Math.sin(t) * Math.sin(a) * .119, .026 + Math.cos(t) * .152, -.012 + Math.sin(t) * Math.cos(a) * .143]; }, 40, 18).material = mat('#27574d', .4, .35, both);
      on(H, ballG(), lamp('#ffd23a', 2.2), [0, .098, .118], [.017, .022, .012]); on(H, new T.TorusGeometry(.021, .004, 6, 18), gold, [0, .098, .121], [1, 1.2, 1], [-.35, 0, 0]);
      for (const s of [-1, 1]) {
        pipe(H, gold, .0028, [[s * .03, .1, .122], [s * .075, .075, .1], [s * .1, .02, .06], [s * .092, -.05, .055], [s * .05, -.09, .095]]);
        trace(f, gold, .008, [[s * .05, .56], [s * .3, .46], [s * .62, .3], [s * .4, .1]], .014); trace(f, gold, .006, [[s * .12, .4], [s * .24, .28], [s * .2, .1]], .014);
        const i = s > 0 ? 1 : 0, [a, e, w] = armOf(f, i), [h, k] = legOf(i); limb(f.rig.arms[i].upper, gold, a, e, .07, .069, .5, .55); limb(f.rig.arms[i].fore, gold, e, w, .061, .058, .3, .36); limb(f.rig.legs[i].children[0], gold, h, k, .094, .092, .55, .59);
      }
      on(T0, geo('disc', () => new T.CylinderGeometry(1, 1, 1, 20)), gold, CH.surface(f, 0, .43, .016), [.032, .016, .032], [PI / 2, 0, 0]);
      return f;
    },
  };

  const GX = STANDS[3];     // the line between the crews is the lead-in line of the empty stand
  // Runners. Each stride is [thigh, splay, knee, foot] for the leading leg, then for the trailing one; the lowest boot is put on the ground.
  const STRIDE = {
    drive:  [[-1.05, .02, 1.2, -.16], [.6, .02, .36, .12]],     // knee driving up, the other leg pushing off
    strike: [[-.72, .02, .22, -.12], [.42, .02, 1.3, .45]],     // heel about to land, the other shin folded up behind
    push:   [[-1.3, .02, 1.65, .05], [.5, .02, .06, .5]],       // the last of the push, off the toes
    bound:  [[-1.5, .1, 1.75, .3], [.75, .08, .5, .6]],         // in the air
  };
  // o.arms: [x, y, z, pole] for each hand in the trunk's frame; by default they pump against the legs.
  function sprint(f, k, { stride = 'drive', lean = .4, leap = 0, arms = [] } = {}) {
    const r = f.rig, [a, b] = STRIDE[stride], L = k > 0 ? [b, a] : [a, b];
    r.trunk.rotation.set(lean, -k * .2, 0, 'YXZ'); r.head.rotation.set(-lean * .85, k * .12, 0);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, fore = (k > 0) !== !!i, h = arms[i] || (fore ? [s * .25, .4, .36, [s, -.8, -.5]] : [s * .4, .2, -.24, [s * .5, .1, -1]]);
      r.arms[i].reach(h[0], h[1], h[2], ...h[3]);
      r.legs[i].rotation.set(L[i][0], 0, L[i][1]); r.knees[i].rotation.x = L[i][2]; r.feet[i].rotation.x = L[i][3];
    }
    f.position.y = 0; f.updateWorldMatrix(true, true);
    const b3 = new T.Box3(); for (const q of r.feet) q.traverse(o => { if (o.isMesh && o.geometry.attributes.position.count) b3.expandByObject(o, true); }); f.position.y = .004 - b3.min.y + leap;
  }
  // Flyers: the whole body pitched into the flight, eyes kept on the other side, legs trailing.
  function glide(f, { pitch = 0, bank = 0, look, arms = [], legs }) {
    const r = f.rig; f.rotation.order = 'YXZ'; f.rotation.x = pitch; f.rotation.z = bank;
    if (look != null) r.head.rotation.set(look, 0, 0);
    arms.forEach((h, i) => h && r.arms[i].reach(h[0], h[1], h[2], ...h[3]));
    if (legs) legs.forEach((l, i) => { r.legs[i].rotation.set(l[0], 0, l[1]); r.knees[i].rotation.x = l[2]; r.feet[i].rotation.x = l[3]; });
  }

  // name: side (1 comes from the east, -1 from the west), kind, metres back from the line, z, how far the body is turned
  // from the other side towards the camera, options. lead: the leading leg of a runner. fly: a flyer's pose. y, leap: metres off the concrete.
  const CAST = {
    cap:     [1, 'cap', 2.0, .9, .1, { hands: 'fist', lead: -1, stride: 'drive', arms: [null, [.2, .42, .42, [1, -.6, -.2]]] }],
    bucky:   [1, 'wintersoldier', 3.9, .1, .1, { hands: 'fist', lead: 1, stride: 'push' }],
    antman:  [1, 'antman', 3.0, -2.5, .05, { hands: 'fist', lead: 1, stride: 'strike', lean: .3 }],
    hawkeye: [1, 'hawkeye', 6.2, .6, .1, { pose: 'shoot-bow' }],
    wanda:   [1, 'scarletwitch', 5.3, -2.0, .3, { y: 1.5, fly: { pitch: .28, look: -.2, arms: [[-.56, .2, .34, [-1, -.6, -.4]], [.5, .52, .42, [1, -.7, -.3]]], legs: [[.12, -.03, .25, .5], [-.3, .03, .75, .55]] } }],
    falcon:  [1, 'falcon', 4.3, -3.2, .1, { pose: 'fly', y: 4.1, fly: { pitch: -.12, bank: .16 } }],
    panther: [-1, 'blackpanther', 1.9, .8, .1, { hands: 'fist', lead: 1, stride: 'push', lean: .52 }],
    spidey:  [-1, 'spiderman-homecoming', 3.6, -.9, .1, { hands: 'fist', leap: .95, lead: -1, stride: 'bound', lean: .3 }],
    widow:   [-1, 'blackwidow', 5.6, .4, .1, { hands: 'fist', lead: -1, stride: 'strike', lean: .34 }],
    ironman: [-1, 'ironman', 2.9, -2.6, .1, { pose: 'fly', armor: 'xlvi', y: 2.9, fly: { pitch: -.3, arms: [[-.4, -.02, -.1, [-1, 0, -.6]], [.4, .98, .06, [1, 0, -.5]]] } }],
    vision:  [-1, 'vision', 5.7, -2.4, .25, { y: 2.1, fly: { pitch: .5, look: -.45, arms: [[-.4, .02, -.16, [-.5, .1, -1]], [.4, .02, -.16, [.5, .1, -1]]], legs: [[.1, -.02, .12, .5], [-.12, .02, .42, .5]] } }],
    rhodey:  [-1, 'warmachine', 6.4, -3.6, .1, { pose: 'fly', y: 4.5, fly: { pitch: -.08 } }],
  };
  const RUNNERS = Object.keys(CAST).filter(n => CAST[n][5].lead);
  // close: a narrow view (phone, tablet) brings the two sides in
  function cast(into, close) {
    const run = {};
    for (const n in CAST) { const [side, kind, back, z, turn, o] = CAST[n], f = run[n] = (SUIT[kind] || ((g, ...a) => CH.figure(g, kind, ...a)))(into, GX + side * back * close, z, { ry: -side * (PI / 2 - turn), lod: 0, ...o });
      f.name = n; if (o.lead) sprint(f, o.lead, o); if (o.fly) glide(f, o.fly); }
    return run;
  }

  // ---------- a high, bright deck of cloud with thin places in it, seen in true perspective
  function clouds(S) {
    const m = new T.Mesh(new T.SphereGeometry(5000, 48, 24, 0, 2 * PI, 0, PI / 2 + .02), new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * v, 1.)).xyww; }',
      fragmentShader: `varying vec3 v;
        float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
        float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * n(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 7.3; a *= .52; } return s; }
        void main(){ vec3 d = normalize(v); float y = max(d.y, .012); vec2 p = d.xz / (y + .09) * .62;
          vec2 w = vec2(fb(p * .8 + 3.1), fb(p * .8 + 11.7)) - .5; float a = fb(p * vec2(.95, 1.5) + w * 1.5), b = fb(p * vec2(2.6, 3.8) + w * 2.4 + 5.), c = fb(p * .42 + 21.);
          float deck = a * .66 + b * .34, thin = smoothstep(.56, .3, deck + (c - .5) * .5), belly = smoothstep(.42, .74, deck);
          vec3 lit = vec3(.80, .83, .85), dark = vec3(.40, .45, .50), blue = vec3(.42, .56, .70);
          vec3 col = mix(lit, dark, belly * .85); col = mix(col, mix(vec3(.98, .97, .94), blue, smoothstep(.35, .9, thin)), thin * .8);
          col = mix(vec3(.74, .78, .80), col, smoothstep(.0, .2, d.y));
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` })); m.frustumCulled = false; m.renderOrder = -999; m.name = 'Cloud'; m.userData.keep = true; m.userData.noContact = true; S.add(m);
  }

  // ---------- the scene
  async function build(S) {
    S.key = 'leipzig'; S.year = 2016; S.anchors = S.anchors || {};
    const q = new URLSearchParams(location.search), small = innerWidth < 760, tall = innerWidth < innerHeight * .8, pause = SC._h.pause;
    const pre = { tod: 'afternoon', weather: 'broken', sky: { top: '#8a97a3', mid: '#cfd6da', bot: '#98a0a4', fog: '#c6cdd0', near: 900, far: 7600 }, li: { sky: '#dde4e9', ground: '#5b5a52', hemi: 1.2, sunCol: '#fff6e6', sun: 2, dir: [-.45, .62, .6] }, lit: .1, exp: 1 };
    S.shadowSoft = .045; S.shadowSpan = 64;   // the sun is through the cloud: shadows with a shape, and out as far as the parked airliners
    S.lookAs = 'overcast'; const p = LOOK.pick(S, 'leipzig', { leipzig: pre }); S._pre = pre; K.sky(S, pre.sky); K.lights(S, { ...pre.li, size: 160 }); S.exposure = 1;
    clouds(S); S.skyOwn = true;
    const v = window.V616 && V616.d ? '?v=' + V616.d : '', res = await fetch('data/s/leipzig.json' + v); if (!res.ok) throw new Error('leipzig HTTP ' + res.status);
    const D = await res.json(), root = new T.Group(); root.name = 'Apron frame'; root.rotation.y = -A; S.add(root); root.updateMatrixWorld(true);
    const M = surfaces(small); M.glassP = std({ side: T.DoubleSide, roughness: .1, metalness: .4, ...over(2) }); await pause();
    const { ring } = ground(root, D, M); await pause();
    buildings(root, D, M, ring); await pause();
    const into = { add: o => root.add(o), up: S.up, scene: S.scene }, k = STK.kit(into, { seed: 1604 }), G = gear(k), rnd = k.rnd;
    // The gear is drawn merged, so each piece leaves its footprint for the dark patch where it meets the ground (look.js contacts).
    const foot = (x, z, ry, w, l, parent = root) => { const o = new T.Object3D(); o.name = 'Footprint'; o.position.set(x, 0, z); o.rotation.y = ry || 0; o.userData.feet = [new T.Box3(new T.Vector3(-w / 2, 0, -l / 2), new T.Vector3(w / 2, 1, l / 2))]; parent.add(o); };
    const gearFeet = (x, z, ry, parent) => { const c = Math.cos(ry), s = Math.sin(ry); for (const [p, q, w, l] of [[-3.8, 17.6, 1.4, 1.1], [3.8, 17.6, 1.4, 1.1], [0, 5, .8, .8]]) foot(x + p * c + q * s, z - p * s + q * c, ry, w, l, parent); };
    for (const [n, w, l] of [['tug', 1.5, 2.9], ['cart', 1.5, 2.9], ['dolly', 1.7, 2.2], ['stairs', 1.9, 6.2], ['belt', 1.7, 4], ['gpu', 1.4, 2.4], ['tanker', 2.4, 10.5]]) { const f = G[n]; G[n] = (x, z, ry, ...a) => { f(x, z, ry, ...a); foot(x, z, ry, w, l); }; }
    { const f = G.suitcase; G.suitcase = (x, y, z, ry, o = {}) => { f(x, y, z, ry, o); const d = o.rx ? .33 : 0; if (y < .3) foot(x + Math.sin(ry) * d, z + Math.cos(ry) * d, ry, .5, o.rx ? .66 : .27); }; }
    { const f = k.trafficCone; k.trafficCone = (x, z, t) => { const v = f.call(k, x, z, t); foot(x, z, 0, .4, .4); return v; }; }
    { const f = k.car; k.car = (x, z, ry, ...a) => { const v = f.call(k, x, z, ry, ...a); foot(x, z, ry, 1.9, 4.7); return v; }; }

    // on the stands: four airliners at the pier, one stand empty behind the gap, others further along
    const Y = yard(root), L1 = { line: '#c8752f', tail: '#c8752f', cowl: '#eef0f0', mark: '#f3efe4' }, L2 = { line: '#2b5f70', tail: '#1f4d5e', cowl: '#1f4d5e', mark: '#e8c25a' }, L3 = { line: '#d9dcdd', tail: '#8a2f3a', cowl: '#f0f1f0', mark: '#f2ede2' };
    [[STANDS[0], L2], [STANDS[1], L3], [STANDS[2], L1], [STANDS[5], L3]].forEach(([x, l]) => { airliner(Y, M, x, -57, l); gearFeet(x, -57, 0); }); await pause();
    { const g = turned(root, GX + 6.4, -37.5, PI / 2 - .16), Z = yard(g); airliner(Z, M, 0, 0, L2); gearFeet(0, 0, 0, g); Z.finish('Pushed back', { cast: true }); G.tug(GX + 2.6, -37.2, PI / 2 - .1); k.rod('paint', '#d8a728', [GX + 4, .5, -37.3], [GX + 11, .5, -36.9], .07); }
    FINGERS.forEach((fx, i) => { const s = STANDS[i]; if (i === 3) bridgeTo(Y, M, k, fx, fx + 13, -55); else if (i === 4) bridgeTo(Y, M, k, fx, fx + 12, -55); else bridgeTo(Y, M, k, fx, s - 2.05, -52.3); });
    Y.finish('On the stands', { cast: true }); await pause();
    for (const s of STANDS) if (s !== -15 && s !== 39.5) { const x = s; for (const o of [-1, 1]) { G.chock(x + o * .45, -51.2, 0); G.chock(x + o * 4, -38.3, 0); k.trafficCone(x + o * 17.6, -35.5); k.trafficCone(x + o * 6, -58.6); } G.belt(x + 5.2, -46.8, -PI / 2); for (let i = 0; i < 4; i++) G.cart(x + 12.6, -47 + i * 3.6, .1 * Math.sin(i)); G.tug(x + 12.4, -51, PI); G.gpu(x - 4.6, -58.5, 1.2); }
    G.tanker(28, -41, PI + .12); G.stairs(-60, -31, -PI / 2); G.tug(-9.5, -60.8, PI / 2); G.gpu(-21, -57, .4); G.tanker(-104, -44, .1); G.stairs(104, -36, PI / 2);
    for (const x of [-42.5, 12, 67, 122, -97.5, -152.5]) G.mast(x, -62.4); for (const x of [-42.5, 12, 67]) G.ext(x + 1.6, -61);
    for (const [x, z, ry, type, col] of [[-26, -62.6, PI / 2, 'van', '#e9ebea'], [52, -62.6, -PI / 2, 'pickup', '#d9b43a'], [-74, 24, PI / 2, 'van', '#dfe2e1'], [118, -62.5, PI / 2, 'truck', '#eceeed'], [70, 25.6, -PI / 2, 'suv', '#e2c04a'], [-140, -62.6, -PI / 2, 'van', '#e9ebea']]) k.car(x, z, ry, { type, col, lit: .4 });
    { const R = rng(33); for (const r of D.road) { if (r[0] === 'service' || R() > .5) continue; const l = ring(r[1]); for (let i = 0; i + 1 < l.length; i++) if (R() < .25) k.car((l[i][0] + l[i + 1][0]) / 2, (l[i][1] + l[i + 1][1]) / 2, Math.atan2(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]), { type: k.pick(['sedan', 'van', 'suv', 'truck']), lit: .3 }); } }
    // left in a hurry: a baggage train across the middle distance, a cart over on its side, its load across the slabs
    G.tanker(48, -45, PI + .12); G.stairs(34, -58, .3);
    G.tug(GX - 9.4, -14.6, 1.75); for (let i = 0; i < 3; i++) G.cart(GX - 12.9 - i * 3.6, -14 + i * .7, 1.75 - i * .02);
    G.cart(GX + 9.8, -9.4, .7, { rz: 1.45, y: .84, empty: true }); for (const [x, z, rx, ry] of [[7.6, -8.6, 1.5, .4], [6.5, -10.4, 0, 1], [8.3, -6.6, 1.5, 2], [5.6, -7.6, 1.5, 1.2], [11, -6.4, 0, .3], [4.6, -9.6, 1.5, 2.6], [9.6, -5.2, 1.5, .9], [-7.4, -7.6, 1.5, .3], [-9, -5.4, 1.5, 1.9], [4.7, 2.9, 1.5, .7]]) G.suitcase(GX + x, rx ? .14 : 0, z, ry, { rx });
    G.dolly(GX + 15, -12, .5); G.dolly(GX + 18, -11.2, .7); G.dolly(GX - 21, -21, 1.2, 0); G.belt(GX - 27, -29, .6); G.ext(GX + 12.4, -13.2);
    for (const [x, z, t] of [[-9.2, 3.4, 0], [-7.6, -5, 0], [9.6, -2.6, 0], [-11, 1.2, 0], [12.5, 2.6, 0], [1.2, -9, 1], [-3.2, -10.4, 0], [2.2, -17, 0], [-2.4, -24, 0]]) k.trafficCone(GX + x, z, t);
    k.small(); k.papers(GX + 7.4, -7.2, 3.4, 30); k.rubble(GX - 2.4, .4, .8, 9, ['#a7a59c', '#8f8d85'], { dust: false, heap: .05, big: .22 }); await pause();
    const run = cast(into, tall ? .72 : innerWidth < 1200 ? .8 : 1); await pause();
    // grit thrown up behind the runners' feet
    { const R = rng(9); for (const n of RUNNERS) { const f = run[n]; if (!f) continue; const b = -1, h = f.rotation.y, dx = Math.sin(h) * b, dz = Math.cos(h) * b; for (let i = 0; i < 9; i++) k.rock('matte', k.pick(['#a7a59c', '#8f8d85', '#c4c1b6']), f.position.x + dx * (.3 + R() * .9) + (R() - .5) * .3, .04 + R() * .42, f.position.z + dz * (.3 + R() * .9) + (R() - .5) * .3, .02 + R() * .04, .02 + R() * .03, .02 + R() * .04, R() * 6); k.smoke([[f.position.x + dx * .7, .16, f.position.z + dz * .7, 1.2, .7, .16], [f.position.x + dx * 1.3, .24, f.position.z + dz * 1.3, 1.6, .74, .1]]); } }
    k.finish('Apron');

    S.near = .25; S.far = 12000; S.camPlanned = true; S.swing = 0; S.still = .5; S.maxPolar = PI * .62; S.camFloor = .35; S.solid = () => 0;
    const cam = (a, b, fov) => ({ p: W(...a), t: W(...b), fov });
    S.cam = tall ? cam([GX + .2, 2.5, 20], [GX + .2, 3.1, 0], 58) : innerWidth < 1200 ? cam([GX + .2, 2.3, 17], [GX + .2, 2.4, 0], 58) : cam([GX + .2, 2.1, 12.2], [GX + .2, 2.2, 0], 52);
    if (q.get('lcam')) { const c = q.get('lcam').replace(/m/g, '-').split('_').map(Number); c[0] += GX; c[3] += GX; S.cam = cam(c.slice(0, 3), c.slice(3, 6), c[6] || 45); }
    S.orbit = { az: [-.55, .55], dist: [.55, 2], polar: [1.0, 1.79] };
    for (const n in run) S.anchors[n] = run[n];
    STK.hold(S); await pause(true); SC._h.batchScene(S);
  }
  SC.leipzig = { at: [51.41856, 12.22113], r: 3000, bare: true, away: true, noClear: true, build, building: 'Building the airport' };
})();
