// 616 NYC | district life: the ordinary traffic and passers-by a district puts on its own streets.
// Cheap on purpose: every car is one instance of a shared model (core/cars.js), every walker five instances, and all of
// them move from one per-frame update. A scene that stages its own traffic or crowd asks its district to leave
// these out (K.districts.use(S, D, id, { without: ['traffic', 'crowd'] })).
//
//   K.districts.life.traffic(group, ctx, {
//     lines: [{ pts: [[x, z], ...] in the direction of travel, lanes, cls (1 avenue, 0 street), speed, half }],
//     cars,                 how many moving cars (thinned by ctx.detail)
//     taxi: .45,            share of yellow cabs
//     buses: 0,             city buses on the cls 1 lines
//     parked: [[x, z, ry]], y: road height })
//   Lines of different cls stop for each other in turn where they cross (a two-phase signal).
//   K.districts.life.people(group, ctx, {
//     paths: [{ pts: [[x, z], ...], half }]   walked both ways, spread half metres to either side
//     walkers,              how many (thinned by ctx.detail)
//     stand: [[x, z, ry]],  people standing still
//     y: number | (x, z) => height })
(() => {
  'use strict';
  const T = THREE, pi = Math.PI, rng = K.rng;
  // ---- one vertex-coloured model from boxes and drums; white parts take the instance's colour
  function model() {
    const P = [], N = [], C = [], c = new T.Color(), m4 = new T.Matrix4(), e = new T.Euler();
    const add = (g, col, x, y, z, rx = 0, ry = 0, rz = 0) => {
      g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m4.makeRotationFromEuler(e.set(rx, ry, rz)).setPosition(x, y, z));
      const p = g.attributes.position.array, n = g.attributes.normal.array; c.set(col);
      for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b); }
    };
    return {
      box: (col, x, y, z, w, h, d, rx, ry, rz) => add(new T.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz),
      ball: (col, x, y, z, r) => add(new T.IcosahedronGeometry(r, 0), col, x, y, z),
      // a box whose top is narrower and shorter than its base (a cabin)
      cabin: (col, x, y, z, w, h, d, tw, td, shift = 0) => { const g = new T.BoxGeometry(w, h, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * tw / w); p.setZ(i, p.getZ(i) * td / d + shift); } g.computeVertexNormals(); add(g, col, x, y, z); },
      geo: () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; },
    };
  }
  let GEO = null;
  function geos() {
    if (GEO) return GEO;
    const leg = model(); leg.box('#ffffff', 0, -.42, 0, .13, .84, .15); leg.box('#2a2622', 0, -.84, .04, .13, .07, .25);
    const top = model(); top.cabin('#ffffff', 0, 1.15, 0, .3, .58, .2, .4, .22); for (const sx of [-1, 1]) top.box('#ffffff', sx * .245, 1.13, 0, .09, .56, .1);
    const head = model(); head.ball('#ffffff', 0, 1.6, 0, .115); head.box('#ffffff', 0, 1.46, 0, .08, .08, .08); head.box('#3a2a20', 0, 1.67, -.02, .2, .1, .22);
    for (const sx of [-1, 1]) head.box('#ffffff', sx * .245, .82, 0, .07, .09, .08);
    return GEO = { leg: leg.geo(), top: top.geo(), head: head.geo() };
  }
  // ---- a polyline with distance along it
  function line(pts) {
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = L[L.length - 1];
    let k = 0;
    const at = (s, out) => {
      s = Math.max(0, Math.min(len - 1e-3, s));
      if (L[k] > s) k = 0; while (k < pts.length - 2 && L[k + 1] < s) k++;
      const a = pts[k], b = pts[k + 1], u = (s - L[k]) / (L[k + 1] - L[k] || 1), dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1;
      out.x = a[0] + dx * u; out.z = a[1] + dz * u; out.dx = dx / d; out.dz = dz / d; return out;
    };
    return { pts, L, len, at };
  }
  const cross = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-6) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null; };

  const PAINT = ['#f2c318', '#1d1f23', '#c9ccd1', '#e8e6e0', '#3d4246', '#6b0f14', '#22344f', '#8a8f96', '#2f4f3a', '#b9b2a4'];
  function traffic(G, ctx, o) {
    const R = rng(o.seed || 41), y = o.y ?? .05, lines = o.lines.map(l => ({ ...l, ...line(l.pts), stops: [] }));
    // where an avenue and a street cross, each stops short of the other
    for (const a of lines) for (const b of lines) if (a !== b && a.cls !== b.cls) for (let i = 0; i < a.pts.length - 1; i++) for (let j = 0; j < b.pts.length - 1; j++) { const t = cross(a.pts[i], a.pts[i + 1], b.pts[j], b.pts[j + 1]); if (t != null) a.stops.push(a.L[i] + t * (a.L[i + 1] - a.L[i]) - (b.half || 6) - 3); }
    for (const l of lines) l.stops.sort((p, q) => p - q);
    const total = lines.reduce((n, l) => n + l.len * l.lanes, 0), want = Math.round((o.cars || 0) * ctx.detail), lanes = [], cars = [];
    for (const l of lines) for (let q = 0; q < l.lanes; q++) {
      const lane = { l, off: (q - (l.lanes - 1) / 2) * 3.2 + (l.shift || 0), cars: [] }; lanes.push(lane);
      const n = Math.round(want * l.len / total), bus = l.cls === 1 && q === l.lanes - 1 && (o.buses || 0) > 0;
      for (let i = 0; i < n; i++) { const c = { lane, s: (i + R() * .7) / n * l.len, v: 0, vmax: (l.speed || 9) * (.85 + R() * .3), bus: bus && i % 5 === 2, taxi: R() < (o.taxi ?? .45), col: 0 }; c.len = c.bus ? 13.5 : 6.5; c.col = c.bus ? '#f1f1ee' : c.taxi ? PAINT[0] : PAINT[1 + (R() * (PAINT.length - 1)) | 0]; lane.cars.push(c); cars.push(c); }
    }
    const parked = o.parked || [], M = new T.Matrix4(), P = {}, fleet = new CARS.Fleet(), lit = ctx.night ? 1 : 0; fleet.name = 'Traffic'; fleet.noShadow = ctx.phone; G.add(fleet);
    const put = (x, z, dx, dz) => { const e = M.elements; e[0] = dz; e[1] = 0; e[2] = -dx; e[3] = 0; e[4] = 0; e[5] = 1; e[6] = 0; e[7] = 0; e[8] = dx; e[9] = 0; e[10] = dz; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1; return M; };
    M.identity(); cars.forEach((c, i) => c.i = fleet.add(c.bus ? 'bus' : c.taxi ? i % 4 ? 'taxi' : 'nv200' : CARS.any(c.col, i, 3), { m: M, col: c.col, lit }));
    parked.forEach(([x, z, ry]) => { const col = PAINT[1 + (R() * (PAINT.length - 1)) | 0]; fleet.add(CARS.any(col, x, z), { m: put(x, z, Math.sin(ry), Math.cos(ry)), col }); });
    let clock = 0;
    const step = dt => {
      clock += dt; const ph = clock % 46, green = [ph > 27 && ph < 43, ph < 24];
      for (const lane of lanes) {
        const cs = lane.cars; if (!cs.length) continue; cs.sort((a, b) => b.s - a.s);
        for (let i = 0; i < cs.length; i++) {
          const c = cs[i], l = lane.l; let lim = i ? cs[i - 1].s - (cs[i - 1].len + c.len) / 2 - 1.2 : 1e9;
          if (!green[l.cls]) for (const s of l.stops) if (s + 1.5 > c.s + c.len / 2) { lim = Math.min(lim, s - c.len / 2); break; }
          const tv = Math.max(0, Math.min(c.vmax, (lim - c.s) * 1.1)); c.v += (tv - c.v) * Math.min(1, dt * 2.5); c.s = Math.min(c.s + c.v * dt, Math.max(c.s, lim));
        }
        if (cs[0].s >= lane.l.len - 1 && cs[cs.length - 1].s > 9) { const c = cs.shift(); c.s = 0; cs.push(c); }
      }
    };
    const draw = () => { for (const c of cars) { const l = c.lane.l; l.at(c.s, P); fleet.set(c.i, put(P.x - P.dz * c.lane.off, P.z + P.dx * c.lane.off, P.dx, P.dz)); } };
    for (let i = 0; i < 240; i++) step(.25);                       // run it in, so the first frame is mid-traffic
    draw();
    if (cars.length) { let last = null; ctx.up(t => { const dt = last == null ? 0 : Math.max(0, Math.min(.1, t - last)); last = t; if (dt) { step(dt); draw(); } }); }
    return { cars: cars.length, parked: parked.length };
  }

  const SKIN = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e', '#774835', '#bd805f'];
  const TOPS = ['#1d1f24', '#3b3f47', '#8f2c2c', '#2e4a6b', '#c9c3b6', '#4c5a3a', '#e8e4da', '#b9772e', '#5b3a6e', '#2f7f8a', '#d9c15a', '#6c5a48'];
  const LEGS = ['#22262e', '#2f3a52', '#4a4038', '#1b1b1d', '#6a6f78', '#3a4a66', '#8a7d68'];
  function people(G, ctx, o) {
    const R = rng(o.seed || 43), g = geos(), paths = (o.paths || []).map(p => ({ ...p, ...line(p.pts) })), total = paths.reduce((n, p) => n + p.len, 0) || 1;
    const yAt = typeof o.y === 'function' ? o.y : () => o.y ?? 0, stand = o.stand || [];
    const walkers = [];
    const want = Math.round((o.walkers || 0) * ctx.detail);
    for (const p of paths) { const n = Math.round(want * p.len / total); for (let i = 0; i < n; i++) walkers.push({ p, s: R() * p.len, dir: R() < .5 ? 1 : -1, v: 1.05 + R() * .55, off: (R() * 2 - 1) * (p.half || 1.5), ph: R() * 6, k: .92 + R() * .16 }); }
    const still = stand.filter((_, i) => ctx.detail >= 1 || R() < ctx.detail), n = walkers.length + still.length; if (!n) return { walkers: 0 };
    const cloth = K.std('#fff', .85, 0, { vertexColors: true });
    const top = new T.InstancedMesh(g.top, cloth, n), head = new T.InstancedMesh(g.head, cloth, n), leg = new T.InstancedMesh(g.leg, cloth, n * 2);
    for (const m of [top, head, leg]) { m.frustumCulled = false; m.castShadow = !ctx.phone && ctx.lod === 'near'; m.name = 'Passers-by'; G.add(m); }
    const col = new T.Color(), M = new T.Matrix4(), L = new T.Matrix4(), P = {};
    for (let i = 0; i < n; i++) { top.setColorAt(i, col.set(TOPS[(R() * TOPS.length) | 0])); head.setColorAt(i, col.set(SKIN[(R() * SKIN.length) | 0])); col.set(LEGS[(R() * LEGS.length) | 0]); leg.setColorAt(i * 2, col); leg.setColorAt(i * 2 + 1, col); }
    const body = (i, x, y, z, dx, dz, k, swing) => {
      const e = M.elements; e[0] = dz * k; e[1] = 0; e[2] = -dx * k; e[3] = 0; e[4] = 0; e[5] = k; e[6] = 0; e[7] = 0; e[8] = dx * k; e[9] = 0; e[10] = dz * k; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
      top.setMatrixAt(i, M); head.setMatrixAt(i, M);
      for (let s = 0; s < 2; s++) { const a = s ? -swing : swing, c = Math.cos(a), sn = Math.sin(a), f = L.elements, hx = s ? .085 : -.085; f[0] = 1; f[1] = 0; f[2] = 0; f[3] = 0; f[4] = 0; f[5] = c; f[6] = sn; f[7] = 0; f[8] = 0; f[9] = -sn; f[10] = c; f[11] = 0; f[12] = hx; f[13] = .86; f[14] = 0; f[15] = 1; L.premultiply(M); leg.setMatrixAt(i * 2 + s, L); }
    };
    still.forEach(([x, z, ry, yy], q) => body(walkers.length + q, x, yy ?? yAt(x, z), z, Math.sin(ry), Math.cos(ry), .94 + R() * .14, 0));
    const draw = t => {
      for (let i = 0; i < walkers.length; i++) {
        const w = walkers[i], p = w.p; let s = (w.s + w.dir * w.v * t) % (2 * p.len); if (s < 0) s += 2 * p.len; const back = s > p.len; if (back) s = 2 * p.len - s;
        p.at(s, P); const d = (w.dir > 0) === !back ? 1 : -1, x = P.x - P.dz * w.off, z = P.z + P.dx * w.off, a = t * w.v * 3.6 + w.ph;
        body(i, x, yAt(x, z) + Math.abs(Math.sin(a)) * .025, z, P.dx * d, P.dz * d, w.k, Math.sin(a) * .5);
      }
      top.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = leg.instanceMatrix.needsUpdate = true;
    };
    draw(7);
    if (walkers.length) ctx.up(draw);
    return { walkers: walkers.length, standing: still.length };
  }

  K.districts.life = { traffic, people, line };
})();
