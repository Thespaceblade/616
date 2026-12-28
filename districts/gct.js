// 616 | district: Midtown East round Grand Central. Grand Central Terminal with its 42nd Street front (the
// three great windows between paired columns, the cornice, the clock under Mercury, Hercules and Minerva, the
// copper roof), the Park Avenue Viaduct that climbs from 40th Street on three arches, bridges 42nd at Pershing Square
// (the cafe under its middle arch), wraps the terminal on three sides and leaves through the arches of the Helmsley Building, the Chrysler Building to its
// spire, and the streets between: 42nd Street, Vanderbilt and Lexington Avenues with lamps, signals, subway
// stairs, newsstands, cabs and people. The lot behind the terminal (200 Park Avenue) belongs to the MCU registry
// (mcu-sites.js): the district only lays the forecourts that join the viaduct to whatever tower stands there
// that year, or runs the viaduct past the real building before 2012.
// Survey: OpenStreetMap (districts/gct-data.js, made by tools/districts/osm.py gct). Measurements below are
// read off it, in the avenue frame: X across the avenues (east-south-east), Z downtown, metres from the middle
// of the terminal. The deck of the viaduct is 9.45 m above the street (towers.js carries it through the tower).
(() => {
  'use strict';
  const DATA = (K.districtData || {}).gct; if (!DATA || !K.districts) return;
  const T = THREE, { std, rng, cv, tex, C, Batch } = K, pi = Math.PI;
  const GRID = K.GRID, UP = K.UP, EAST = K.EAST;
  const at2 = (e, u) => [EAST[0] * e + UP[0] * u, EAST[1] * e + UP[1] * u];       // avenue frame -> district metres
  const toEU = (x, z) => [x * EAST[0] + z * EAST[1], x * UP[0] + z * UP[1]];
  const W = (X, Z) => at2(X, -Z);                                                 // local (X, Z) -> district metres
  const L2 = (x, z) => { const [e, u] = toEU(x, z); return [e, -u]; };            // district metres -> local
  const pts = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
  const ringL = f => pts(f).map(p => L2(p[0], p[1]));
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const DECK = 9.45;
  const GCT = ringL(DATA.gct), CHR = ringL(DATA.chr), HELM = ringL(DATA.helm);
  // Grand Central above the deck: the viaduct runs round it on the roof of its own ground floor
  const UB = { x0: -47, x1: 47, z0: -43, z1: 47 };
  const BR = { x0: -9.5, x1: 7.5, z0: 60, flat: 172, z1: 229 };     // the bridge from 40th Street: level to `flat`, then the ramp down to 40th's north kerb
  const PIERS = [97.5, 135], CAFE = { x0: -8.6, x1: 6.6, z0: 91.5, z1: 148 };      // its two granite piers, and the building closed in under the centre arch (the city's lot: 92 to 148)
  const CUT = { x0: -5, x1: 2.2, z0: 257, z1: 308 };               // the Park Avenue Tunnel's way up to 40th Street, between its retaining walls
  const HB = { x0: -59, x1: 46, z0: -238, z1: -178, pw: [-12.5, 12.5] };   // the Helmsley Building and its two portals
  const CH = { cx: 200, cz: 30.5 };                                 // the Chrysler Building's axis

  // ------------------------------------------------------------------ instanced parts
  const GEO = {
    box: new T.BoxGeometry(), cyl: new T.CylinderGeometry(1, 1, 1, 10), cyl6: new T.CylinderGeometry(1, 1, 1, 6), col: new T.CylinderGeometry(.86, 1, 1, 12),
    oct: new T.CylinderGeometry(1, 1, 1, 8), ball: new T.IcosahedronGeometry(1, 1), globe: new T.IcosahedronGeometry(1, 0), cone: new T.CylinderGeometry(0, 1, 1, 12), get crown() { return K.leaves.clump(true); },
    half: new T.CircleGeometry(1, 20, 0, pi), disc: new T.CircleGeometry(1, 28),
    tri: (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); return g; })(),
  };
  // Lots of parts in one material as one mesh, the colours in the vertices. Each part's footprint is kept for the
  // contact shadows (look.js), which would otherwise see one large thing.
  const BAKE = 2500, inked = new WeakMap();
  function bake(m, lots) {
    const p = [], n = [], c = [], feet = [], v = new T.Vector3(), nm = new T.Matrix3();
    for (const { g, list } of lots) {
      const P = g.attributes.position, N = g.attributes.normal, I = g.index, len = I ? I.count : P.count;
      if (!g.boundingBox) g.computeBoundingBox();
      for (const [M, col] of list) {
        const flip = M.determinant() < 0; nm.getNormalMatrix(M); feet.push(g.boundingBox.clone().applyMatrix4(M));
        for (let i = 0; i < len; i++) {
          const j = flip ? i - i % 3 + 2 - i % 3 : i, k = I ? I.getX(j) : j;
          v.fromBufferAttribute(P, k).applyMatrix4(M); p.push(v.x, v.y, v.z);
          v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); c.push(col.r, col.g, col.b);
        }
      }
    }
    const geo = new T.BufferGeometry(); for (const [k, a] of [['position', p], ['normal', n], ['color', c]]) geo.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    if (!inked.has(m)) { const q = m.clone(); q.vertexColors = true; inked.set(m, q); }
    const me = new T.Mesh(geo, inked.get(m)); me.userData.feet = feet; return me;
  }
  function kit() {
    const groups = new Map(); let parent = new T.Matrix4();
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn) { const prev = parent; parent = parent.clone().multiply(mat(x, y, z, 1, 1, 1, 0, ry, 0)); fn(); parent = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([parent.clone().multiply(tr), C(col)]); }
    const put = (g, m, col, x, y, z, w, h, d, rx, ry, rz) => part(GEO[g], m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => put('box', m, col, x, y, z, w, h, d, rx, ry, rz);
    // a box given by its corners
    const blk = (m, col, x0, x1, y0, y1, z0, z1) => put('box', m, col, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    const cyl = (m, col, x, y, z, r, h, g = 'cyl', rx = 0, rz = 0) => put(g, m, col, x, y, z, r, h, r, rx, 0, rz);
    const ball = (m, col, x, y, z, w, h = w, d = w, g = 'ball') => put(g, m, col, x, y, z, w, h, d);
    function rod(m, col, a, b, r, g = 'cyl6') { const A = new T.Vector3(...a), B = new T.Vector3(...b), u = B.clone().sub(A); part(GEO[g], m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), u.clone().normalize()), new T.Vector3(r, u.length(), r))); }
    function finish(group, name, shadow) {
      // a draw call for every shape is a lot for a few hundred triangles: the small lots of one material go into one mesh
      const small = new Map(), count = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
      for (const q of groups.values()) if (!q.m.map && !q.m.userData.flat && count(q.g) * q.list.length <= BAKE) { if (!small.has(q.m)) small.set(q.m, []); small.get(q.m).push(q); }
      for (const [m, lots] of small) {
        if (lots.length < 2) continue;
        const me = bake(m, lots); me.castShadow = !!shadow; me.receiveShadow = true; me.name = name; me.frustumCulled = false; group.add(me);
        for (const q of lots) groups.delete(q.g.uuid + m.uuid);
      }
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { im.setMatrixAt(i, a); im.setColorAt(i, b); });
        im.castShadow = !!shadow && !m.userData.flat; im.receiveShadow = !m.userData.flat; im.name = name; im.frustumCulled = false; group.add(im);
      }
      groups.clear();
    }
    return { at, put, box, blk, cyl, ball, rod, finish };
  }
  // flat-shaded coloured surfaces: walls, caps, roofs
  function poly() {
    const P = [], Cc = [], N = [], c = new T.Color();
    function tri(a, b, d, col) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; c.set(col);
      for (const p of [a, b, d]) { P.push(p[0], p[1], p[2]); Cc.push(c.r, c.g, c.b); N.push(nx, ny, nz); }
    }
    const quad = (a, b, d, e, col) => { tri(a, b, d, col); tri(a, d, e, col); };
    function cap(ring, y, col) { for (const f of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(p[0], p[1])), [])) { const q = f.map(i => ring[i]); if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) > 0) q.reverse(); tri(...q.map(p => [p[0], y, p[1]]), col); } }
    function walls(ring, y0, y1, col) { for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col); } }
    const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    function box(x0, x1, z0, z1, y0, y1, col, top = col) { const r = rect(x0, x1, z0, z1); walls(r, y0, y1, col); cap(r, y1, top); }
    // a hipped roof on a rectangle: the ridge runs along the longer side, `inset` in from each end (a point when it reaches the middle)
    function hip(x0, x1, z0, z1, y0, y1, inset, col) {
      const alongX = x1 - x0 >= z1 - z0, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
      const r0 = alongX ? [Math.min(xm, x0 + inset), y1, zm] : [xm, y1, Math.min(zm, z0 + inset)], r1 = alongX ? [Math.max(xm, x1 - inset), y1, zm] : [xm, y1, Math.max(zm, z1 - inset)];
      const a = [x0, y0, z0], b = [x1, y0, z0], d = [x1, y0, z1], e = [x0, y0, z1];
      if (alongX) { quad(a, b, r1, r0, col); quad(d, e, r0, r1, col); tri(e, a, r0, col); tri(b, d, r1, col); }
      else { quad(b, d, r1, r0, col); quad(e, a, r0, r1, col); tri(a, b, r0, col); tri(d, e, r1, col); }
    }
    function mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return new T.Mesh(g, mat); }
    return { tri, quad, cap, walls, box, hip, rect, mesh, get n() { return P.length / 9; } };
  }

  // ------------------------------------------------------------------ wall textures (drawn once, shared by every build)
  const cache = {}, once = (k, f) => cache[k] || (cache[k] = f());
  const keep = t => { K.shared(t); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  const TILE = {
    // [metres across, metres up, painter(g, emissive?)]
    chr: [13.6, 14.8, (g, e, R) => {            // the Chrysler's white brick, grey spandrels in vertical bands
      g.fillStyle = e ? '#000' : '#d3d0c8'; g.fillRect(0, 0, 256, 256);
      for (let b = 0; b < 4; b++) for (let f = 0; f < 4; f++) {
        const x = b * 64 + 18, y = f * 64;
        if (!e) { g.fillStyle = '#74797d'; g.fillRect(x, y, 28, 64); g.fillStyle = '#26323b'; g.fillRect(x + 2, y + 6, 24, 34); g.fillStyle = '#59636b'; g.fillRect(x + 13, y + 6, 2, 34); }
        else if (R() < .34) { g.fillStyle = R() < .5 ? '#ffd9a0' : '#e8f0ff'; g.fillRect(x + 2, y + 6, 24, 34); }
      }
    }],
    chrBase: [6.4, 15, (g, e) => {             // polished black granite at the pavement, three floors of white brick over it
      g.fillStyle = e ? '#000' : '#d3d0c8'; g.fillRect(0, 0, 256, 256);
      if (!e) { g.fillStyle = '#1b1d20'; g.fillRect(0, 150, 256, 106); g.fillStyle = '#c9ced2'; g.fillRect(0, 146, 256, 4); }
      g.fillStyle = e ? '#6b5a3c' : '#0d1216'; g.fillRect(28, 168, 200, 80);
      for (let f = 0; f < 3; f++) for (let b = 0; b < 2; b++) { g.fillStyle = e ? '#000' : '#26323b'; g.fillRect(34 + b * 128, 12 + f * 48, 60, 30); }
    }],
    helm: [14.4, 15.2, (g, e, R) => {           // limestone, plain windows
      g.fillStyle = e ? '#000' : '#bfb49b'; g.fillRect(0, 0, 256, 256);
      for (let b = 0; b < 4; b++) for (let f = 0; f < 4; f++) {
        const x = b * 64 + 19, y = f * 64 + 10;
        if (!e) { g.fillStyle = '#a69b83'; g.fillRect(x - 3, y + 40, 32, 4); g.fillStyle = '#28323a'; g.fillRect(x, y, 26, 40); g.fillStyle = '#4c5257'; g.fillRect(x + 12, y, 2, 40); g.fillRect(x, y + 19, 26, 2); }
        else if (R() < .3) { g.fillStyle = '#ffd9a0'; g.fillRect(x, y, 26, 40); }
      }
      if (!e) for (let y = 0; y < 256; y += 64) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, y, 256, 2); }
    }],
    gctBase: [28, DECK - .35, (g, e, R) => {         // the terminal's ground floor: rusticated stone, a lit shopfront in each bay (four, all different)
      g.fillStyle = e ? '#000' : '#a5997f'; g.fillRect(0, 0, 1024, 256);
      if (!e) { for (let y = 0; y < 256; y += 28) { g.fillStyle = 'rgba(60,50,35,.22)'; g.fillRect(0, y, 1024, 2); for (let x = (y / 28 % 2) * 32; x < 1024; x += 64) g.fillRect(x, y, 2, 28); } g.fillStyle = '#93886f'; g.fillRect(0, 0, 1024, 14); }
      const SHOP = [['BOOKS', '#3b5a49', '#f0e6c8'], ['NEWS & GIFTS', '#7a2a22', '#f4ecd8'], ['FLORIST', '#2f4a5c', '#f0ead8'], ['BAKERY', '#4b3524', '#f2d79a']];
      SHOP.forEach(([name, col, ink], b) => {
        const x = b * 256 + 34, w = 188, gr = g.createLinearGradient(0, 118, 0, 246); gr.addColorStop(0, e ? '#8a6c3c' : '#c79a5a'); gr.addColorStop(.55, e ? '#5a4424' : '#7a5c38'); gr.addColorStop(1, e ? '#1c140a' : '#2a2119');
        g.fillStyle = gr; g.fillRect(x, 96, w, 150);
        for (let r = 0; r < 4; r++) { for (let i = 0; i < 29; i++) { const h = 5 + R() * 9; g.fillStyle = e ? '#3a2c14' : ['#7d3f34', '#b09a58', '#47606c', '#b8b09c', '#5f7050', '#6a4c5e', '#94683c', '#3a3430'][Math.floor(R() * 8)]; if (R() < .86) g.fillRect(x + 5 + i * 6.2, 160 + r * 21 - h, 4 + R() * 2, h); } g.fillStyle = e ? '#20180c' : '#33271c'; g.fillRect(x + 3, 160 + r * 21, w - 6, 2.5); }
        for (let i = 0; i < 4; i++) { g.fillStyle = '#ffeec4'; g.fillRect(x + 14 + i * 46, 134, 24, 3); }
        if (!e) {
          g.fillStyle = 'rgba(205,225,235,.17)'; g.beginPath(); g.moveTo(x + 20, 246); g.lineTo(x + 74, 132); g.lineTo(x + 108, 132); g.lineTo(x + 54, 246); g.fill();
          g.fillStyle = '#20282a'; g.fillRect(x + 80, 146, 30, 100); g.fillStyle = '#93a8ae'; g.fillRect(x + 84, 150, 22, 80); g.fillStyle = '#d8b45a'; g.fillRect(x + 102, 190, 3, 14);          // the door
          g.fillStyle = col; g.fillRect(x, 100, w, 26); g.fillStyle = ink; g.font = '700 19px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x + w / 2, 114);
          g.strokeStyle = '#5b6a55'; g.lineWidth = 5; g.strokeRect(x, 96, w, 150); g.fillStyle = '#5b6a55'; g.fillRect(x, 126, w, 4); g.fillRect(x + 40, 130, 3, 116); g.fillRect(x + 146, 130, 3, 116);
        }
      });
    }, 1024],
    granite: [6, 3.2, (g, e) => {              // the approach ramp and the piers: grey granite in courses
      g.fillStyle = e ? '#000' : '#a39d91'; g.fillRect(0, 0, 256, 256); if (e) return;
      const R = rng(40); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = c * 85.3 + (r % 2) * 42, k = R(); for (const o of [0, -256]) { g.fillStyle = k < .33 ? 'rgba(255,250,238,.10)' : k < .66 ? 'rgba(40,36,30,.10)' : 'rgba(90,96,104,.10)'; g.fillRect(x + o, r * 64, 85.3, 64); g.fillStyle = 'rgba(38,34,28,.5)'; g.fillRect(x + o, r * 64, 2, 64); } g.fillRect(0, r * 64, 256, 2.5); }
      for (let i = 0; i < 1500; i++) { g.fillStyle = R() < .5 ? 'rgba(30,28,26,.16)' : 'rgba(255,255,255,.14)'; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
    }],
    gctCafe: [5.4, 5.3, (g, e, R) => {         // the cafe under the centre arch: green frames, lamps and tables behind the glass
      g.fillStyle = e ? '#000' : '#2f4a3e'; g.fillRect(0, 0, 256, 256);
      for (let b = 0; b < 2; b++) {
        const x = b * 128 + 8, w = 112, gr = g.createLinearGradient(0, 40, 0, 210); gr.addColorStop(0, e ? '#6b4a20' : '#8a6a3c'); gr.addColorStop(.5, e ? '#8a5f2a' : '#6a4c2c'); gr.addColorStop(1, e ? '#2a1c0c' : '#2a1f16'); g.fillStyle = gr; g.fillRect(x, 40, w, 172);
        for (const lx of [24, 60, 94]) { g.fillStyle = '#ffe9b8'; g.beginPath(); g.ellipse(x + lx, 82 + (lx % 7), 8, 6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(20,14,8,.7)'; g.fillRect(x + lx - .7, 40, 1.4, 38); }
        if (!e) { for (let i = 0; i < 4; i++) { const px = x + 10 + i * 27 + R() * 8; g.fillStyle = '#e9e2d0'; g.fillRect(px - 9, 178, 20, 3); g.fillStyle = '#15100c'; g.fillRect(px, 181, 2, 31); g.fillRect(px + 12, 160, 7, 52); }
          g.fillStyle = 'rgba(200,225,235,.16)'; g.beginPath(); g.moveTo(x + 14, 212); g.lineTo(x + 58, 40); g.lineTo(x + 84, 40); g.lineTo(x + 40, 212); g.fill(); }
        g.fillStyle = e ? '#000' : '#3f6152'; g.fillRect(x + 54, 40, 4, 172); g.fillRect(x, 92, w, 4); for (const m of [27, 82]) g.fillRect(x + m, 40, 2, 52);
      }
      if (!e) { g.fillStyle = '#25392f'; g.fillRect(0, 212, 256, 44); g.fillStyle = '#4b6b5c'; for (let b = 0; b < 4; b++) { g.strokeStyle = '#4b6b5c'; g.lineWidth = 2; g.strokeRect(b * 64 + 9, 220, 46, 28); } g.fillStyle = '#d8b45a'; g.fillRect(0, 24, 256, 3); }
    }],
    gctSide: [13.4, 24.55, (g, e) => {         // the terminal above the deck: an arched window to each bay, the cornice over
      g.fillStyle = e ? '#000' : '#a99d85'; g.fillRect(0, 0, 256, 256);
      if (!e) { for (let y = 40; y < 256; y += 21) { g.fillStyle = 'rgba(60,50,35,.12)'; g.fillRect(0, y, 256, 1.5); } g.fillStyle = '#958a72'; g.fillRect(0, 0, 256, 10); g.fillStyle = '#b9ad95'; g.fillRect(0, 10, 256, 12); g.fillStyle = '#8e836b'; g.fillRect(0, 22, 256, 5); for (let x = 4; x < 256; x += 12) g.fillRect(x, 27, 6, 5); }
      g.fillStyle = e ? '#7a6034' : '#1c252b'; g.beginPath(); g.moveTo(56, 232); g.lineTo(56, 100); g.ellipse(128, 100, 72, 40, 0, pi, 0); g.lineTo(200, 232); g.closePath(); g.fill();
      if (!e) { g.strokeStyle = '#5b6a55'; g.lineWidth = 3; for (let x = 74; x < 200; x += 18) { g.beginPath(); g.moveTo(x, 232); g.lineTo(x, 66); g.stroke(); } for (let y = 100; y < 232; y += 26) { g.beginPath(); g.moveTo(56, y); g.lineTo(200, y); g.stroke(); } g.lineWidth = 6; g.strokeStyle = '#b9ad95'; g.beginPath(); g.moveTo(56, 232); g.lineTo(56, 100); g.ellipse(128, 100, 72, 40, 0, pi, 0); g.lineTo(200, 232); g.stroke(); }
    }],
  };
  function tile(kind) {
    return once('t:' + kind, () => {
      const [tw, th, paint, px = 256] = TILE[kind];
      return { tw, th, map: keep(tex(cv(px, 256, g => paint(g, false, rng(7))))), emi: keep(tex(cv(px, 256, g => paint(g, true, rng(7))))) };
    });
  }
  const glassTex = e => once('glass' + (e ? 'e' : ''), () => keep(tex(cv(128, 256, g => {       // one great window: bronze mullions over the glass
    g.fillStyle = e ? '#9a7a44' : '#202a31'; g.fillRect(0, 0, 128, 256);
    g.strokeStyle = e ? '#1a1206' : '#46523f'; g.lineWidth = 2; for (let x = 0; x <= 128; x += 21.3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y <= 256; y += 28) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
    g.lineWidth = 5; for (const x of [42.6, 85.3]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  }))));
  // lettering: the arches' plaques, the cafe's sign, the terminal's name over its street doors
  // one sheet, a row each: [text, ground, ink]; a sign takes its row's part of it
  const WORDS = [['PERSHING SQUARE', '#3c5247', '#d9c48c'], ['PERSHING SQUARE', '#2b4537', '#e8c878'], ['GRAND CENTRAL TERMINAL', '#4a4030', '#f0d48c']];
  const wordTex = () => once('words', () => { const t = tex(cv(768, 256, g => WORDS.forEach(([txt, bg, ink], i) => { const y = i * 64; g.fillStyle = bg; g.fillRect(0, y, 768, 64); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(6, y + 6, 756, 52); g.fillStyle = ink; g.font = '700 42px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 384, y + 34, 720); }))); K.shared(t); t.anisotropy = 8; return t; });
  const clockTex = () => once('clock', () => { const t = tex(cv(256, 256, g => {
    g.fillStyle = '#f4ecd4'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#3a3226'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.stroke();
    g.fillStyle = '#2a241b'; g.font = '700 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = i * pi / 6; g.save(); g.translate(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.rotate(a); g.fillText(s, 0, 0); g.restore(); });
    g.strokeStyle = '#2a241b'; g.lineCap = 'round'; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 52, 128 - 30); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 30, 128 - 84); g.stroke();
  })); K.shared(t); return t; });

  // ================================================================== the district
  function build(G, ctx) {
    const near = ctx.lod === 'near', night = ctx.night, year = ctx.year || 9999, R = rng(1913), thin = ctx.detail < 1;
    const some = () => !thin || R() < ctx.detail;
    const Q = new T.Group(); Q.rotation.y = GRID; Q.name = 'Grand Central (avenue frame)'; G.add(Q);
    const anchors = { labels: [], deckY: DECK };
    const M = {
      stone: std('#fff', .86), metal: std('#fff', .4, .7), steel: std('#fff', .22, .85), paint: std('#fff', .45, .2), copper: std('#fff', .7, .15),
      glass: std('#fff', .1, .5), lit: new T.MeshBasicMaterial({ color: '#fff' }),
    };
    M.lit.userData.flat = true;
    const A = kit(), Af = kit(), P = poly();
    const STONE = '#a99d85', STONE2 = '#b9ad95', COPPER = '#5d8a7c', ASPHALT = '#45474b', GIRDER = '#4c6156', BRONZE = '#5b6a55';
    // textured walls, one batch a texture
    const TB = {};
    function wall(kind, a, b, y0, y1) {
      const t = tile(kind), bt = TB[kind] || (TB[kind] = new Batch()), own = kind.startsWith('gct'), v0 = own ? 0 : y0 / t.th, v1 = own ? (y1 - y0) / t.th : y1 / t.th, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .05) return;
      const q = kind === 'gctBase' || !own ? 4 : 1, u1 = Math.max(1, Math.round(L / t.tw * q)) / q, f = kind === 'gctBase' ? -1 : 1;      // whole bays along a face (the shops' names read from the street)
      bt.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [-dz / L, 0, dx / L], [[0, v0], [f * u1, v0], [f * u1, v1], [0, v1]]);
    }
    const tring = (kind, ring, y0, y1, top) => { for (let i = 0; i < ring.length; i++) wall(kind, ring[i], ring[(i + 1) % ring.length], y0, y1); if (top) P.cap(ring, y1, top); };
    const tbox = (kind, x0, x1, z0, z1, y0, y1, top) => tring(kind, P.rect(x0, x1, z0, z1), y0, y1, top);

    // a stone parapet along a deck edge, with a lamp standard every so often
    function parapet(x0, z0, x1, z1, y, lamps = true) {
      const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
      A.box(M.stone, STONE, (x0 + x1) / 2, y + .5, (z0 + z1) / 2, .45, 1.0, L, 0, ry); if (!near) return;
      Af.box(M.stone, STONE2, (x0 + x1) / 2, y + 1.06, (z0 + z1) / 2, .6, .14, L, 0, ry);
      if (lamps) for (let s = 6; s < L - 3; s += 19) { const x = x0 + (x1 - x0) * s / L, z = z0 + (z1 - z0) * s / L; lamp(x, y + 1.1, z, 3.4); }
    }
    function lamp(x, y, z, h, twin) {
      Af.cyl(M.metal, '#2c332f', x, y + h / 2, z, .09, h, 'cyl6'); Af.cyl(M.metal, '#2c332f', x, y + .25, z, .2, .5, 'cyl6');
      if (twin) { for (const s of [-.55, .55]) { Af.box(M.metal, '#2c332f', x + s / 2, y + h - .1, z, .55, .06, .06); Af.ball(night ? M.lit : M.stone, night ? '#ffe9c0' : '#f1eee4', x + s, y + h + .12, z, .26, .32, .26, 'globe'); } }
      else Af.ball(night ? M.lit : M.stone, night ? '#ffe9c0' : '#f1eee4', x, y + h + .25, z, .3, .36, .3, 'globe');
    }

    // ================================================================ Grand Central Terminal
    {
      // the ground floor under the viaduct: the whole lot, shopfronts to the street; its roof is the roadway
      tring('gctBase', GCT, 0, DECK - .35);
      P.walls(GCT, DECK - .35, DECK, GIRDER); P.cap(GCT, DECK, ASPHALT);
      // the building above: stone walls with arched windows on three sides
      const { x0, x1, z0, z1 } = UB, yT = 34;
      wall('gctSide', [x0, z1], [x0, z0], DECK, yT); wall('gctSide', [x1, z0], [x1, z1], DECK, yT); wall('gctSide', [x0, z0], [x1, z0], DECK, yT);
      wall('gctSide', [x0, z1], [-33.5, z1], DECK, yT); wall('gctSide', [33.5, z1], [x1, z1], DECK, yT);
      P.cap(P.rect(x0, x1, z0, z1), yT, '#8d8a82');
      P.walls(P.rect(x0, x1, z0, z1), yT, yT + 1.1, STONE2);
      // the copper roof over the concourse, and its cresting
      P.hip(-41, 41, -38, 40, yT + .4, 44.2, 26, COPPER);
      // ---- the 42nd Street front: three great arched windows between paired columns
      const zf = z1 + 2;
      const sh = new T.Shape(); sh.moveTo(-33.5, DECK); sh.lineTo(33.5, DECK); sh.lineTo(33.5, 30); sh.lineTo(-33.5, 30); sh.lineTo(-33.5, DECK);
      for (const cx of [-21, 0, 21]) { const h = new T.Path(); h.moveTo(cx - 5.5, 11.6); h.lineTo(cx + 5.5, 11.6); h.lineTo(cx + 5.5, 23.5); h.absarc(cx, 23.5, 5.5, 0, pi, false); h.lineTo(cx - 5.5, 11.6); sh.holes.push(h); }
      const front = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 2, bevelEnabled: false, curveSegments: near ? 14 : 6 }), std(STONE, .86)); front.position.z = z1; front.castShadow = front.receiveShadow = true; front.name = 'Grand Central front'; Q.add(front);
      const gm = std('#fff', .62, 0, { map: glassTex(false), emissiveMap: glassTex(true), emissive: '#ffd9a0', emissiveIntensity: night ? 1.1 : .12 });
      for (const cx of [-21, 0, 21]) { const w = new T.Mesh(new T.PlaneGeometry(11.4, 17.8), gm); w.position.set(cx, 20.3, z1 + .5); Q.add(w); }
      // entablature, cornice, attic
      A.blk(M.stone, STONE, -34.2, 34.2, 30, 32.2, z1, zf + .5); A.blk(M.stone, STONE2, -35.5, 35.5, 32.2, 33.3, z1, zf + 2.2); A.blk(M.stone, STONE, -34, 34, 33.3, 36.4, z1, zf);
      A.blk(M.stone, STONE2, -34.4, 34.4, 36.4, 36.9, z1 - .2, zf + .3);
      if (near) {
        for (let x = -34.5; x <= 34.5; x += 1.15) Af.box(M.stone, STONE, x, 31.85, zf + 1.3, .55, .55, 1.5);            // modillions under the cornice
        for (const cx of [-31.9, -28.5, -12.5, -8.7, 8.7, 12.5, 28.5, 31.9]) {                                          // the paired columns
          A.box(M.stone, STONE2, cx, DECK + 1.1, zf + .9, 2.5, 2.2, 2.5); A.cyl(M.stone, STONE2, cx, 20.1, zf + .9, 1.0, 17.0, 'col');
          Af.box(M.stone, STONE2, cx, 11.75, zf + .9, 2.2, .5, 2.2); Af.box(M.stone, STONE2, cx, 28.9, zf + .9, 2.0, .9, 2.0); Af.box(M.stone, STONE2, cx, 29.6, zf + .9, 2.5, .5, 2.5);
        }
        for (const cx of [-21, 0, 21]) {                                                                                // keystones and sills
          Af.box(M.stone, STONE2, cx, 29.3, zf + .15, 1.3, 1.7, .5); Af.box(M.stone, STONE2, cx, 11.5, zf + .2, 11.8, .4, .7);
          for (let k = 0; k <= 10; k++) { const a = k * pi / 10; Af.box(M.stone, STONE2, cx + Math.cos(a) * 5.75, 23.5 + Math.sin(a) * 5.75, zf + .12, .5, 1.85, .3, 0, 0, a - pi / 2); }
        }
        for (const sx of [-1, 1]) Af.box(M.copper, COPPER, sx * 41, yT + 1.25, 0, .25, .5, 78);                         // copper cresting
        Af.box(M.copper, COPPER, 0, yT + 1.25, 40, 82, .5, .25); Af.box(M.copper, COPPER, 0, 44.4, 1, 30, .5, .5);
      }
      // ---- the clock, and Mercury over it with Hercules and Minerva (the Glory of Commerce, in stone)
      A.blk(M.stone, STONE, -10, 10, 36.9, 38.3, z1 + .2, zf + .2);
      A.cyl(M.stone, STONE2, 0, 41, zf - .1, 2.75, 1.0, near ? 'cyl' : 'oct', pi / 2);
      { const cm = new T.MeshBasicMaterial({ map: clockTex(), color: night ? '#fff2d2' : '#e9e2d0' }), cl = new T.Mesh(GEO.disc, cm); cl.scale.set(2.05, 2.05, 1); cl.position.set(0, 41, zf + .42); cl.name = 'Grand Central clock'; Q.add(cl); }
      A.at(0, 0, zf - .3, 0, () => {
        const S1 = '#b5aa92', S2 = '#a59a82';
        if (!near) { A.box(M.stone, S1, 0, 47, 0, 3.2, 6.5, 1.6); A.box(M.stone, S1, -6, 40.4, 0, 5.5, 3.6, 1.6); A.box(M.stone, S1, 6, 40.4, 0, 5.5, 3.6, 1.6); return; }
        // Mercury, standing on the clock, right arm raised, the caduceus in his left, cloak blown behind
        for (const s of [-.42, .42]) A.box(M.stone, S1, s, 45.2, 0, .62, 2.9, .7, 0, 0, s * .12);
        A.box(M.stone, S1, 0, 47.9, 0, 1.75, 2.6, .95); A.box(M.stone, S1, 0, 49.35, 0, 2.3, .5, 1.0); A.ball(M.stone, S1, 0, 50.25, .05, .52, .62, .55);
        A.box(M.stone, S2, 0, 50.75, .05, 1.5, .16, 1.0); for (const s of [-1, 1]) A.box(M.stone, S2, s * .72, 51.05, 0, .7, .14, .34, 0, 0, s * .6);        // the winged hat
        A.rod(M.stone, S1, [1.05, 49.3, 0], [2.3, 51.6, .2], .26); A.rod(M.stone, S1, [-1.05, 49.3, 0], [-1.9, 47.6, .5], .26);
        A.rod(M.stone, S2, [-1.9, 46.2, .6], [-2.0, 50.2, .6], .08); A.ball(M.stone, S2, -2.0, 50.35, .6, .22); for (const s of [-1, 1]) A.box(M.stone, S2, -2.0 + s * .32, 49.8, .6, .55, .12, .16, 0, 0, s * .5);
        A.box(M.stone, S2, .5, 47.2, -.75, 3.4, 4.2, .35, .12, 0, -.2);
        // the eagle at his feet, wings out
        A.ball(M.stone, S2, 0, 44.1, .5, .75, .7, .8); A.ball(M.stone, S2, 0, 44.75, .95, .32); for (const s of [-1, 1]) A.box(M.stone, S2, s * 1.9, 44.5, .25, 2.8, .9, .3, 0, 0, s * .32);
        // Hercules to the left, Minerva to the right, seated against the clock
        for (const s of [-1, 1]) {
          A.box(M.stone, S1, s * 4.4, 40.6, .1, 1.6, 2.7, 1.1, 0, 0, -s * .5); A.ball(M.stone, S1, s * 3.45, 42.35, .15, .5, .58, .52);
          A.box(M.stone, S1, s * 6.6, 39.25, .25, 3.6, .8, .9, 0, 0, s * .1); A.box(M.stone, S1, s * 8.3, 39.0, .3, .8, 1.3, .8);
          A.rod(M.stone, S1, [s * 4.9, 41.6, .3], [s * 6.4, 40.3, .6], .24);
          if (s > 0) { A.box(M.stone, S2, s * 3.45, 43.0, .15, .9, .3, .95); A.rod(M.stone, S2, [s * 7.2, 38.5, .7], [s * 7.0, 43.2, .7], .07); }       // her helmet and spear
          else A.rod(M.stone, S2, [s * 7.4, 38.5, .7], [s * 6.2, 41.0, .9], .2);                                                                        // his club
        }
        for (let k = 0; k < 9; k++) { const a = pi * (.12 + k * .095); Af.ball(M.stone, S2, Math.cos(a) * 3.05, 41 + Math.sin(a) * 3.05, .25, .42, .42, .4, 'globe'); }   // the garland round the dial
      });
      if (near) {
        // the bronze Commodore on his pedestal before the middle window, and the cast-iron eagles on the corners
        Af.box(M.stone, STONE2, 0, DECK + 1.6, zf + 2.6, 2.2, 3.2, 2.2); Af.box(M.stone, STONE2, 0, DECK + .2, zf + 2.6, 3.0, .4, 3.0);
        Af.box(M.metal, '#3d4a40', 0, DECK + 4.5, zf + 2.6, .9, 2.6, .6); Af.ball(M.metal, '#3d4a40', 0, DECK + 6.1, zf + 2.6, .3, .36, .3); Af.box(M.metal, '#3d4a40', 0, DECK + 4.1, zf + 2.75, 1.25, 1.9, .5);
        for (const sx of [-1, 1]) A.at(sx * 56, DECK + 1.1, 56.5, sx * pi / 4, () => { Af.box(M.stone, STONE2, 0, .9, 0, 1.6, 1.8, 1.6); Af.ball(M.metal, '#2c332f', 0, 2.6, 0, .6, .9, .7); Af.ball(M.metal, '#2c332f', 0, 3.5, .35, .3); for (const w of [-1, 1]) Af.box(M.metal, '#2c332f', w * 1.3, 2.9, -.1, 2.2, .9, .2, 0, 0, w * .5); });
        // the roadway: a kerb and walk against the building, a double yellow line round it and down the bridge
        const PAINT = '#d9b23a', WALK = '#8f8b82';
        Af.blk(M.stone, WALK, -33, 33, DECK, DECK + .16, zf + 2, zf + 4.4); for (const sx of [-1, 1]) Af.blk(M.stone, WALK, sx * 47, sx * 50.5, DECK, DECK + .16, UB.z0, zf);
        for (const o of [-.18, .18]) {
          Af.blk(M.paint, PAINT, -1 + o - .07, -1 + o + .07, DECK + .01, DECK + .03, 61, BR.flat);
          for (const sx of [-1, 1]) { Af.blk(M.paint, PAINT, sx * 12, sx * 54, DECK + .01, DECK + .03, 55.3 + o - .07, 55.3 + o + .07); Af.blk(M.paint, PAINT, sx * 55.3 + o - .07, sx * 55.3 + o + .07, DECK + .01, DECK + .03, UB.z0, 54); }
        }
        for (let z = 66; z < BR.flat - 4; z += 9) for (const x of [-5.2, 3.2]) Af.blk(M.paint, '#d8d8d2', x - .07, x + .07, DECK + .01, DECK + .03, z, z + 3);
        // flags over the entrance
        for (const cx of [-10.6, 10.6]) { Af.rod(M.metal, '#c9ced2', [cx, 30.5, zf + 1], [cx, 36.5, zf + 5.5], .07); Af.box(M.paint, cx < 0 ? '#b22234' : '#2a4a8a', cx, 34.6, zf + 5.0, .05, 2.2, 3.0, .64); }
      }
      // the deck round the terminal: parapets on its outer edge, lamp standards on them
      parapet(-61, 59.7, BR.x0, 59.7, DECK); parapet(BR.x1, 59.7, 60, 59.7, DECK); parapet(-60.7, -43, -60.7, 59.7, DECK); parapet(59.7, -43, 59.7, 59.7, DECK);
      anchors.gct = W(0, 0); anchors.hero = [W(-1, 57)[0], DECK, W(-1, 57)[1]];      // where the bridge lands on the roadway before the terminal
      anchors.labels.push(['Grand Central Terminal', W(0, 20)[0], 60, W(0, 20)[1]], ['Park Avenue Viaduct', W(0, 64)[0], 14, W(0, 64)[1]]);
    }

    // ================================================================ the viaduct from 40th Street (the Pershing Square bridge)
    // After the landmark report (LP-1127, 1980): a granite-faced ramp under stone balustrades from 40th to 41st Street,
    // then three low arches between granite piers, their spandrels sheathed in sheet metal painted green, an iron
    // railing of plain and foliate panels over them, a plaque reading "Pershing Square" at the crown of each arch on
    // both sides, a carved frieze on each pier and a lamp post over it. The middle arch has been closed in since 1939
    // (since 1999 it is a cafe, its glass front towards 42nd Street); 42nd and 41st Streets run under the other two.
    {
      const { x0, x1, z0, flat, z1 } = BR, xm = (x0 + x1) / 2, w = x1 - x0, GREEN = '#5a7565', SHEET = '#4c6156';
      M.under = std('#fff', .9, 0, { emissive: '#4a4c46', emissiveIntensity: night ? .25 : .55 });      // the soffit: the street's light comes back up at it
      A.blk(M.stone, ASPHALT, x0 + .1, x1 - .1, DECK - .8, DECK, z0, flat); A.blk(M.under, '#8a8f86', x0 + .2, x1 - .2, DECK - .9, DECK - .8, z0, flat);
      // the ramp: granite walls rising from 40th Street
      const yAt = z => DECK * (z1 - z) / (z1 - flat);
      P.quad([x0, 0, z1], [x1, 0, z1], [x1, DECK, flat], [x0, DECK, flat], ASPHALT);
      { const t = tile('granite'), bt = TB.granite || (TB.granite = new Batch()), uv = (y, z) => [z / t.tw, y / t.th];
        for (const [x, n] of [[x0 - .3, -1], [x1 + .3, 1]]) { bt.quad([x, 0, z1], [x, 0, flat], [x, DECK, flat], [x, .02, z1], [n, 0, 0], [uv(0, z1), uv(0, flat), uv(DECK, flat), uv(.02, z1)]); P.quad([x, 0, z1], [x - n * .8, 0, z1], [x - n * .8, DECK, flat], [x, DECK, flat], STONE2); }
        for (const x of [x0, x1]) P.quad([x - .3, 0, z1 + .02], [x + .3, 0, z1 + .02], [x + .3, 1.3, z1 + .02], [x - .3, 1.3, z1 + .02], STONE2); }
      P.quad([x0, 0, flat], [x1, 0, flat], [x1, DECK, flat], [x0, DECK, flat], STONE);
      for (const x of [x0, x1]) {
        // its balustrade: a plinth and a coping up the slope, turned balusters between, a block every so often
        A.rod(M.stone, STONE, [x, .22, z1], [x, DECK + .22, flat], .44, 'box'); A.rod(M.stone, STONE2, [x, 1.12, z1], [x, DECK + 1.12, flat], .5, 'box');
        if (near) for (let z = flat + .6, i = 0; z < z1 - .3; z += .8, i++) { const y = yAt(z); if (i % 9 === 0) Af.box(M.stone, STONE2, x, y + .62, z, .62, 1.3, .7); else if (some()) Af.cyl(M.stone, STONE2, x, y + .68, z, .13, .76, 'cyl6'); }
        else A.rod(M.stone, STONE, [x, .65, z1], [x, DECK + .65, flat], .16, 'box');
        A.box(M.stone, STONE2, x, .85, z1 + .3, 1.1, 1.7, 1.1); A.box(M.stone, STONE2, x, 1.8, z1 + .3, 1.35, .22, 1.35);
      }
      // the two piers, and the abutments the outer arches land on
      const pier = (z, d, wing) => { tbox('granite', x0 - .5, x1 + .5, z - d, z + d, 0, DECK - .8, '#8d8a82'); for (const s of [-1, 1]) {
        const x = s < 0 ? x0 - .5 : x1 + .5; A.box(M.stone, STONE2, x, .55, z, 1.5, 1.1, d * 2 + .5); A.box(M.stone, STONE2, x, DECK - .35, z, 1.5, .9, d * 2 + .5);
        if (wing) A.box(M.stone, STONE, x + s * .3, DECK / 2 - .2, z, .9, DECK - 1.6, d * 1.15);
        A.box(M.stone, STONE2, s < 0 ? x0 : x1, DECK + .62, z, 1.0, 1.25, d * 2);
        if (near) {
          Af.box(M.stone, STONE2, x + s * .8, 6.6, z, .16, 1.5, d * 1.15); for (let k = -3; k <= 3; k++) { Af.ball(M.stone, STONE, x + s * .9, 6.6 + (k & 1 ? .22 : -.18), z + k * d * .155, .16, .34, .19, 'globe'); }     // the carved frieze
          lamp(s < 0 ? x0 : x1, DECK + 1.25, z, 3.9, true);
        } } };
      for (const z of PIERS) pier(z, 2.3, true);
      // three arches: on each face the sheet metal between the curve and the deck, on the lines between open ribs
      const ends = [61.2, PIERS[0] - 2.3, PIERS[0] + 2.3, PIERS[1] - 2.3, PIERS[1] + 2.3, flat], n = near ? 12 : 6, crown = DECK - 1.55, spring = 3.5;
      const words = new Batch();      // (nx, nz: the way a sign faces)
      const plate = (x, y, z, L, h, nx, nz, row) => { const tx = nz * L / 2, tz = -nx * L / 2, v = 1 - row / 4, u = v - .25; words.quad([x - tx, y - h / 2, z - tz], [x + tx, y - h / 2, z + tz], [x + tx, y + h / 2, z + tz], [x - tx, y + h / 2, z - tz], [nx, 0, nz], [[0, u], [1, u], [1, v], [0, v]]); };
      for (let i = 0; i < 6; i += 2) {
        const a = ends[i], b = ends[i + 1], q = k => { const u = 2 * k / n - 1; return [a + (b - a) * k / n, spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.3))]; };
        for (const s of [-1, 1]) {
          const x = s < 0 ? x0 : x1;
          for (let k = 0; k < n; k++) {
            const [za, ya] = q(k), [zb, yb] = q(k + 1); P.quad([x, ya, za], [x, yb, zb], [x, DECK - .1, zb], [x, DECK - .1, za], SHEET);
            A.rod(M.metal, GREEN, [x + s * .04, ya, za], [x + s * .04, yb, zb], .3, 'box'); if (near && k) Af.box(M.metal, GREEN, x + s * .06, (ya + DECK) / 2, za, .12, DECK - ya, .16);
          }
          A.blk(M.metal, GREEN, x - .18, x + .18, DECK - .35, DECK + .08, a, b);
          if (near) { Af.box(M.metal, GREEN, x + s * .16, DECK - .35, (a + b) / 2, .2, 1.15, 5.6); plate(x + s * .28, DECK - .35, (a + b) / 2, 5.2, .82, s, 0, 0); }
          // the iron railing over it: posts, two rails, plain panels of bars and foliate ones between
          A.blk(M.metal, SHEET, x - .07, x + .07, DECK + 1.0, DECK + 1.12, a, b); A.blk(M.metal, SHEET, x - .06, x + .06, DECK + .08, DECK + .22, a, b);
          if (!near) { A.blk(M.metal, SHEET, x - .03, x + .03, DECK + .2, DECK + 1.0, a, b); continue; }
          const m = Math.round((b - a) / 1.75), pw = (b - a) / m;
          for (let k = 0; k <= m; k++) { const z = a + k * pw; Af.box(M.metal, GREEN, x, DECK + .62, z, .16, 1.22, .16); if (k === m) break;
            const c = z + pw / 2; if (k % 3 === 1) { for (const t of [-1, 1]) Af.rod(M.metal, GREEN, [x, DECK + .22, c - t * pw * .42], [x, DECK + 1.0, c + t * pw * .42], .05, 'box'); Af.box(M.metal, GREEN, x, DECK + .61, c, .07, .36, .36, pi / 4); }
            else for (let j = 1; j < (thin ? 4 : 6); j++) Af.box(M.metal, SHEET, x, DECK + .61, z + pw * j / (thin ? 4 : 6), .035, .8, .035); }
        }
        // under the deck: cross-beams, and the inner ribs over the two streets
        for (let z = a + 1.6; z < b; z += near ? 3.1 : 9) A.blk(M.under, GREEN, x0 + .3, x1 - .3, DECK - 1.45, DECK - .9, z - .14, z + .14);
        if (near && i !== 2) { for (const x of [-5.2, -1, 3.2]) for (let k = 0; k < n; k++) { const p = q(k), r = q(k + 1); A.rod(M.under, GREEN, [x, p[1], p[0]], [x, r[1], r[0]], .24, 'box'); if (k) A.rod(M.under, GREEN, [x, p[1], p[0]], [x, DECK - .9, p[0]], .1, 'box'); }
          for (let z = a + 6; z < b - 4; z += 7) for (const x of [-7.4, 5.4]) Af.box(M.lit, night ? '#ffe9c0' : '#f4ead0', x, DECK - 1.55, z, .5, .12, 1.1); }      // the lamps over the roadway
      }
      // the cafe under the middle arch, out to a glass front in the 42nd Street arch and back to 41st Street
      { const c = CAFE, h = 5.3, gz = PIERS[0] - 2.3, sz = PIERS[1] + 2.3;
        for (const [a, b] of [[c.z0, gz], [PIERS[0] + 2.3, PIERS[1] - 2.3], [sz, c.z1]]) { wall('gctCafe', [c.x0, a], [c.x0, b], 0, h); wall('gctCafe', [c.x1, b], [c.x1, a], 0, h); if (a !== c.z0) for (const x of [c.x0, c.x1]) A.blk(M.paint, SHEET, x - .05, x + .05, h, DECK - .9, a, b); }
        wall('gctCafe', [c.x1, c.z0], [c.x0, c.z0], 0, h); wall('gctCafe', [c.x0, c.z1], [c.x1, c.z1], 0, h);
        A.blk(M.paint, '#33503f', c.x0 - .2, c.x1 + .2, h, h + 1.25, c.z0 - .2, gz); A.blk(M.paint, '#33503f', c.x0 - .2, c.x1 + .2, h, h + .9, sz, c.z1 + .2);
        if (near) {
          for (const [z, s] of [[c.z0, -1], [c.z1, 1]]) {      // doors in the middle of each end, an awning over them
            Af.box(M.metal, '#24382e', xm, 1.45, z + s * .08, 2.7, 2.9, .2); for (const x of [-.62, .62]) { Af.box(M.glass, '#5f7480', xm + x, 1.45, z + s * .2, 1.05, 2.4, .04); Af.box(M.steel, '#d8b45a', xm + x * .3, 1.3, z + s * .25, .05, .7, .05); }
            Af.box(M.paint, '#8f2b22', xm, 3.35, z + s * .8, 4.2, .1, 1.7, s * .32); Af.box(M.paint, '#f0e6cc', xm, 3.02, z + s * 1.62, 4.2, .3, .05);
          }
          plate(xm, h + .63, c.z0 - .23, 11.5, 1.0, 0, -1, 1);
        } }
      // the terminal's street doors, under the bridge where it lands
      A.blk(M.stone, STONE2, x0 - .6, x0 + .9, 0, DECK - .8, z0, 61.4); A.blk(M.stone, STONE2, x1 - .9, x1 + .6, 0, DECK - .8, z0, 61.4); A.blk(M.under, STONE2, x0, x1, 6.2, DECK - .8, z0, 61.2);
      if (near) {
        Af.box(M.metal, '#6b5a34', xm, 3.05, 60.25, 14.6, 6.1, .3);
        for (let k = 0; k < 6; k++) { const x = xm - 6 + k * 2.4; Af.box(M.lit, night ? '#ffdf9e' : '#c9a566', x, 4.6, 60.43, 2.0, 2.2, .04); for (const t of [-.5, .5]) { Af.box(M.glass, '#6b6a58', x + t, 1.5, 60.43, .9, 2.6, .05); Af.box(M.steel, '#d8b45a', x + t * .2, 1.4, 60.5, .05, .8, .05); } }
        Af.box(M.metal, '#4a4030', xm, 3.45, 61.6, 15, .28, 2.5);
        plate(xm, 6.95, 61.24, 12.6, 1.05, 0, 1, 2);
        { const m = words.mesh(new T.MeshStandardMaterial({ map: wordTex(), roughness: .55, emissive: '#ffffff', emissiveMap: wordTex(), emissiveIntensity: night ? .8 : .25 }), false); m.name = 'Pershing Square signs'; Q.add(m); }
        // the road over the ramp: the double yellow line and the lanes carry on down it
        const strip = (x, za, zb, wd, col) => P.quad([x - wd, yAt(zb) + .03, zb], [x + wd, yAt(zb) + .03, zb], [x + wd, yAt(za) + .03, za], [x - wd, yAt(za) + .03, za], col);
        for (const o of [-.18, .18]) strip(xm + o, flat, z1 - 2, .07, '#d9b23a'); for (let z = flat + 2; z < z1 - 6; z += 9) for (const x of [-5.2, 3.2]) strip(x, z, z + 3, .07, '#d8d8d2');
      }
      // ---- the Park Avenue Tunnel comes up between 39th and 40th Streets, one lane in a cut between low walls. The ground
      // is flat here, so the depth is painted: the lane darkens to the portal at the south end.
      { const c = CUT, cm = (c.x0 + c.x1) / 2, y = ctx.map ? .7 : .16, lane = new Batch();
        const t = once('cut' + (night ? 'n' : ''), () => { const q = tex(cv(64, 256, g => { const gr = g.createLinearGradient(0, 256, 0, 0); for (const [o, v] of [[0, 92], [.3, 62], [.6, 30], [.8, 9], [1, 2]]) { const k = Math.round(v * (night ? .3 : 1)); gr.addColorStop(o, `rgb(${k},${k},${k + 2})`); } g.fillStyle = gr; g.fillRect(0, 0, 64, 256); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 5, 256); g.fillRect(59, 0, 5, 256); })); K.shared(q); return q; });
        lane.quad([c.x0, y, c.z0], [c.x0, y, c.z1], [c.x1, y, c.z1], [c.x1, y, c.z0], [0, 1, 0], [[0, 0], [0, 1], [1, 1], [1, 0]]);
        { const m = lane.mesh(new T.MeshBasicMaterial({ map: t }), false); m.name = 'Park Avenue Tunnel'; Q.add(m); }
        for (const x of [c.x0 - .2, c.x1 + .2]) { A.blk(M.stone, STONE, x - .25, x + .25, 0, 1.0, c.z0, c.z1); A.blk(M.stone, STONE2, x - .33, x + .33, 1.0, 1.14, c.z0, c.z1); if (near) { Af.blk(M.metal, SHEET, x - .03, x + .03, 1.55, 1.62, c.z0, c.z1); for (let z = c.z0 + .4; z < c.z1; z += 2.2) Af.box(M.metal, SHEET, x, 1.36, z, .06, .48, .06); } }
        A.blk(M.stone, STONE2, c.x0 - .5, c.x1 + .5, 0, 1.9, c.z1 - .3, c.z1 + .5);
        if (near) { Af.box(M.paint, '#e2b01c', cm, 1.45, c.z1 - .36, 4.6, .5, .05); for (let k = -4; k <= 4; k++) Af.box(M.paint, '#17181a', cm + k * .5, 1.45, c.z1 - .4, .16, .5, .03, 0, 0, .5); }
      }
      // ---- the paint on the streets the bridge crosses, where the survey's own lanes stop short of it (a scene's streets
      // carry their own up to there; the map's are drawn from further off)
      if (near && !ctx.map) {
        const Y = .066, YEL = '#d3aa34', WH = '#c4c3ba', bar = (col, xa, xb, za, zb) => Af.blk(M.paint, col, xa, xb, Y, Y + .012, za, zb);
        for (const o of [-.17, .17]) for (const [a, b] of [[-136, -76], [-60, -29], [-22, 20], [27, 52], [60, 136]]) bar(YEL, a, b, 76.6 + o - .06, 76.6 + o + .06);      // 42nd Street is two-way: a double yellow line
        for (let x = -21; x < 20; x += 6) for (const z of [70, 73.3, 79.9, 83.2]) bar(WH, x, x + 3, z - .06, z + .06);
        for (const xc of [-14.6, 12.6]) { for (let z = 93; z < 149; z += 7.5) bar(WH, xc - .06, xc + .06, z, z + 3); for (let z = 171; z < 226; z += 7.5) bar(WH, xc - .06, xc + .06, z, z + 3);      // the service roads either side of it
          for (const z of [90, 150.4, 167.6, 226.5]) bar(WH, xc - 4, xc + 4, z - .2, z + .2); }
        for (let x = -17; x < 17; x += 6) for (const z of [157, 161.4]) bar(WH, x, x + 3, z - .06, z + .06);      // 41st Street
        for (const [z, a, b] of [[88.2, -19, -10.4], [88.2, 8.4, 17], [152.4, -19, -10.4], [152.4, 8.4, 17], [166.2, -19, -10.4], [166.2, 8.4, 17], [230.6, -19, 17]]) for (let x = a + .4; x < b - .4; x += 1.15) bar(WH, x, x + .56, z - 1.4, z + 1.4);      // the crossings
        for (const [x, z, r] of [[-3, 71.5, .4], [9, 81, .4], [-14, 119, .4], [12, 134, .4], [2, 163, .4], [-13, 200, .4], [12, 188, .4]]) Af.put('oct', M.metal, '#4a4a48', x, Y, z, r, .02, r);
      }
      anchors.labels.push(['Pershing Square', W(xm, 120)[0], 14, W(xm, 120)[1]]);
    }

    // ================================================================ 200 Park Avenue: what joins the viaduct to the lot behind the terminal
    const tw = window.MCU && MCU.tower && MCU.tower.forYear ? MCU.tower.forYear(year) : null;
    {
      const slab = (x0, x1, z0, z1, top) => { A.blk(M.stone, top, x0 + .1, x1 - .1, DECK - 1.0, DECK, z0, z1); for (const x of [x0, x1]) Af.blk(M.metal, GIRDER, x - .12, x + .12, DECK - 1.05, DECK - .02, z0, z1); };
      const legs = (x0, x1, z0, z1, top, step = 15) => { for (let x = x0 + 4; x < x1 - 2; x += step) for (const z of [z0 + 2.5, z1 - 2.5]) A.blk(M.stone, STONE, x - .7, x + .7, 0, DECK - 1.0, z - .7, z + .7); slab(x0, x1, z0, z1, top); };
      if (tw) {
        // a tower stands on the lot (the registry builds it, and carries the avenue through its podium): forecourts
        // at deck level join the viaduct round the terminal to it, and it to the Helmsley Building's arches
        const v = tw.variant, pave = v === 'stark2012' ? '#6f7478' : v === 'avengers' ? '#8a9096' : v === 'watchtower' ? '#4d555c' : '#7c8388', trim = v === 'stark2012' ? '#b99775' : v === 'avengers' ? '#a8b2bc' : v === 'watchtower' ? '#404d57' : '#c0ccce';
        const tc = L2(...K.districts.get('gct').fromLL(MCU.tower.at[0], MCU.tower.at[1])), south = tc[1] + 31.5, north = tc[1] - 31.5;
        legs(-61, 61, south, UB.z0, pave); legs(-61, 61, HB.z1, north, pave);
        for (const sx of [-60.7, 60.7]) { parapet(sx, south, sx, UB.z0, DECK); parapet(sx, HB.z1, sx, north, DECK); }
        // the forecourts' edge against the tower, either side of the avenue's way through
        for (const z of [south, north]) for (const s of [-1, 1]) A.blk(M.metal, trim, s > 0 ? tc[0] + 11 : -61, s > 0 ? 61 : tc[0] - 11, DECK, DECK + .5, z - .25, z + .25);
        if (near) {
          const zs = (south + UB.z0) / 2, zn = (north + HB.z1) / 2;
          for (const z of [zs, zn]) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
            const x = tc[0] + s * (17 + k * 11);
            if (v === 'watchtower') { Af.box(M.stone, '#8b8f93', x, DECK + .45, z, 3.6, .9, .7); Af.cyl(M.metal, '#2c3238', x, DECK + .5, z + 3, .16, 1.0, 'cyl6'); }                                       // barriers and bollards
            else if (v === 'avengers' || v === 'newavengers') { Af.cyl(M.metal, '#c9ced2', x, DECK + 4.5, z, .08, 9, 'cyl6'); Af.box(M.paint, v === 'avengers' ? '#b3d4e3' : '#31527a', x + .8, DECK + 7.9, z, 1.5, 1.9, .04); }   // flagpoles
            else { Af.box(M.metal, trim, x, DECK + .4, z, 3.4, .8, 1.5); Af.ball(M.stone, '#4f7a3a', x, DECK + 1.5, z, 1.3, 1.1, .9); }                                                                  // planters
          }
          for (const z of [zs, zn]) Af.box(M.metal, trim, tc[0], DECK + .02, z, .2, .04, Math.abs(z === zs ? south - UB.z0 : north - HB.z1) - 2);      // the centre line into the tower
        }
        anchors.tower = { x: tc[0], south, north, variant: v };
      } else {
        // before 2012 the real building stands there: the viaduct runs past it on either side, then bridges 45th Street
        for (const s of [-1, 1]) { const xa = s < 0 ? -61 : 48, xb = s < 0 ? -48 : 61; legs(xa, xb, -156, UB.z0, ASPHALT, 30); parapet(s * 60.7, -156, s * 60.7, UB.z0, DECK); }
        legs(-61, 61, HB.z1, -156, ASPHALT); for (const sx of [-60.7, 60.7]) parapet(sx, HB.z1, sx, -156, DECK);
      }
    }

    // ================================================================ the Helmsley Building: the avenue leaves through its two arches
    {
      const { x0, x1, z0, z1, pw } = HB, yB = 65, hw = 5.2, top = DECK + 8.2;
      // the base in five blocks, leaving the two portals; over each portal the wall carries on
      const xs = [x0, pw[0] - hw, pw[0] + hw, pw[1] - hw, pw[1] + hw, x1];
      for (let i = 0; i < 5; i++) { if (i % 2 === 0) tbox('helm', xs[i], xs[i + 1], z0, z1, 0, yB); else { tbox('helm', xs[i], xs[i + 1], z0, z1, top, yB); P.cap(P.rect(xs[i], xs[i + 1], z0, z1), top, '#2a2c2e'); } }
      P.cap(P.rect(x0, x1, z0, z1), yB, '#8d8a82');
      for (const px of pw) {
        // inside: the roadway dropping to street level on the uptown side
        P.quad([px - hw, DECK, z1], [px + hw, DECK, z1], [px + hw, 0, z0], [px - hw, 0, z0], ASPHALT);
        for (const s of [-1, 1]) { const x = px + s * (hw - .08); P.quad([x, 0, z1], [x, 0, z0], [x, top, z0], [x, top, z1], '#3a3c3e'); }
        P.quad([px - hw, top - .05, z1], [px + hw, top - .05, z1], [px + hw, top - .05, z0], [px - hw, top - .05, z0], '#2a2c2e');
        P.quad([px - hw, 0, z1], [px + hw, 0, z1], [px + hw, DECK, z1], [px - hw, DECK, z1], STONE);
        // the arch round each mouth
        for (const [z, y0] of [[z1 + .25, DECK], [z0 - .25, 0]]) {
          A.blk(M.stone, STONE2, px - hw - 1, px - hw, y0, top - 2, z - .35, z + .35); A.blk(M.stone, STONE2, px + hw, px + hw + 1, y0, top - 2, z - .35, z + .35);
          for (let k = 0; k <= 8; k++) { const a = k * pi / 8; A.box(M.stone, STONE2, px + Math.cos(a) * (hw + .5), top - 2 + Math.sin(a) * 2.6, z, 1.0, 2.3, .7, 0, 0, a - pi / 2); }
          A.put('half', M.lit, '#191b1d', px, top - 2, z + (z > z1 ? -.17 : .17), hw + .2, hw + .2, 1, 0, z > z1 ? 0 : pi);      // the dark of the arch over the opening
        }
      }
      // the tower, its green-gold pyramid and the lantern
      const tx0 = -17, tx1 = 21, tz0 = -234, tz1 = -189, cx = 2, cz = -211.5;
      tbox('helm', tx0, tx1, tz0, tz1, yB, 130); P.walls(P.rect(tx0 - .6, tx1 + .6, tz0 - .6, tz1 + .6), 128.5, 131, STONE2); P.cap(P.rect(tx0 - .6, tx1 + .6, tz0 - .6, tz1 + .6), 131, '#8d8a82');
      P.hip(tx0 + 1, tx1 - 1, tz0 + 1, tz1 - 1, 131, 151, 99, '#7c9a86');
      A.cyl(M.stone, STONE2, cx, 155.5, cz, 3.6, 9, 'oct'); A.ball(M.copper, '#7c9a86', cx, 160, cz, 3.7, 4.6, 3.7); A.cyl(M.steel, '#d9b45a', cx, 167.5, cz, .5, 9, 'cyl6'); A.ball(M.steel, '#d9b45a', cx, 164.8, cz, 1.1, 1.3, 1.1, 'globe');
      if (near) {
        for (const [a, b] of [[tx0 + 1, tz0 + 1], [tx1 - 1, tz0 + 1], [tx1 - 1, tz1 - 1], [tx0 + 1, tz1 - 1]]) { Af.rod(M.steel, '#d9b45a', [a, 131, b], [cx, 151, cz], .22); Af.cyl(M.stone, STONE2, a, 134, b, 1.2, 6, 'oct'); Af.put('cone', M.copper, '#7c9a86', a, 138.5, b, 1.3, 3, 1.3); }
        // the clock over Park Avenue on the uptown face, a figure reclining either side
        Af.cyl(M.stone, STONE2, cx, 70, tz0 - .4, 2.6, .8, 'cyl', pi / 2); Af.put('disc', M.lit, night ? '#fff2d2' : '#ece4cf', cx, 70, tz0 - .85, 2.0, 2.0, 1, 0, pi);
        for (const s of [-1, 1]) { Af.box(M.stone, STONE2, cx + s * 4.3, 69.2, tz0 - .6, 3.4, 1.4, 1.0, 0, 0, s * .35); Af.ball(M.stone, STONE2, cx + s * 3.1, 70.9, tz0 - .6, .5); }
        Af.blk(M.stone, STONE2, x0 - .4, x1 + .4, yB - 1.6, yB + .9, z0 - .4, z0 + .2); Af.blk(M.stone, STONE2, x0 - .4, x1 + .4, yB - 1.6, yB + .9, z1 - .2, z1 + .4);
      }
      anchors.labels.push(['Helmsley Building', W(cx, cz)[0], 180, W(cx, cz)[1]]);
      anchors.helmsley = W(cx, cz);
    }

    // ================================================================ the Chrysler Building
    {
      const { cx, cz } = CH, STEEL = '#cdd5db', SEAM = '#8d989f';
      // the base fills the lot for four floors; wings on 43rd and 42nd Streets step back; the shaft rises between
      tring('chrBase', CHR, 0, 15, '#8d8a82');
      tbox('chr', 168, 232, 0, 19, 15, 50, '#8d8a82'); tbox('chr', 174, 226, 6, 19, 50, 70, '#8d8a82'); tbox('chr', 176, 223, 8, 19, 70, 80, '#8d8a82');
      tbox('chr', 168, 221, 44, 63, 15, 50, '#8d8a82'); tbox('chr', 174, 221, 44, 57, 50, 70, '#8d8a82'); tbox('chr', 176, 223, 44, 54, 70, 80, '#8d8a82');
      tbox('chr', 183, 217, 9, 54, 15, 90, '#8d8a82'); tbox('chr', 186, 214, 13, 48, 90, 200, '#8d8a82');
      // dark vertical bands up the middle of each face of the shaft
      for (const o of [-3.4, 0, 3.4]) for (const [a, b, c, d] of [[199.2 + o, 200.8 + o, 12.9, 12.9], [199.2 + o, 200.8 + o, 48.1, 48.1], [185.9, 185.9, 29.7 + o, 31.3 + o], [214.1, 214.1, 29.7 + o, 31.3 + o]]) P.quad([a, 92, c], [b, 92, d], [b, 199, d], [a, 199, c], '#5d6368');
      // the 31st floor: the frieze of hubcaps, and the winged radiator caps on the corners
      A.blk(M.stone, '#5d6368', 182.7, 217.3, 84.5, 88, 8.7, 54.3);
      if (near) {
        for (let k = 0; k < 9; k++) { const x = 185 + k * 3.75; for (const z of [8.6, 54.4]) Af.put('disc', M.steel, STEEL, x, 86.2, z, 1.1, 1.1, 1, 0, z < 20 ? pi : 0); }
        for (let k = 0; k < 11; k++) { const z = 11.5 + k * 4; for (const x of [182.6, 217.4]) Af.put('disc', M.steel, STEEL, x, 86.2, z, 1.1, 1.1, 1, 0, x < 200 ? -pi / 2 : pi / 2); }
        for (const [x, z] of [[183, 9], [217, 9], [217, 54], [183, 54]]) {
          const dx = Math.sign(x - cx), dz = Math.sign(z - cz), a = Math.atan2(dx, dz);
          A.at(x, 90, z, a, () => { A.ball(M.steel, STEEL, 0, 2.0, 1.2, 1.5, 2.0, 1.5); A.cyl(M.steel, STEEL, 0, 4.3, 1.2, .55, .9, 'cyl6'); for (const s of [-1, 1]) A.box(M.steel, STEEL, s * 2.6, 2.6, .6, 3.6, 1.5, .3, 0, s * .5, s * .45); A.box(M.steel, SEAM, 0, .5, 1.0, 4.4, 1.0, 3.2); });
        }
        // the 61st floor: eight eagles' heads thrust out from the corners
        for (const [x, z] of [[186, 13], [214, 13], [214, 48], [186, 48]]) for (const turn of [0, 1]) {
          const dx = Math.sign(x - cx), dz = Math.sign(z - cz), a = turn ? (dx > 0 ? pi / 2 : -pi / 2) : (dz > 0 ? 0 : pi);
          A.at(x - (turn ? 0 : dx * 1.6), 197.2, z - (turn ? dz * 1.6 : 0), a, () => { A.box(M.steel, STEEL, 0, 0, 1.6, 1.3, 1.5, 4.4, -.12); A.ball(M.steel, STEEL, 0, .35, 4.2, .85, .8, 1.3); A.put('cone', M.steel, SEAM, 0, .1, 5.5, .35, 1.2, .35, pi / 2 + .5); for (const s of [-1, 1]) A.box(M.steel, SEAM, s * .85, -.1, 1.4, .25, 1.3, 3.4, -.12, s * .1); });
        }
        // the entrances: tall dark portals on Lexington Avenue and on 42nd Street
        for (const [x, z, ry] of [[167.8, 31, -pi / 2], [200, 63.2, 0]]) A.at(x, 0, z, ry, () => { A.box(M.stone, '#15171a', 0, 6, 0, 9, 12, .5); A.box(night ? M.lit : M.glass, night ? '#ffe2ae' : '#3a4850', 0, 5.4, .28, 6.4, 9.6, .08); for (let k = -2; k <= 2; k++) A.box(M.steel, STEEL, k * 1.3, 5.4, .36, .12, 9.6, .08); A.box(M.steel, STEEL, 0, 3.2, .4, 6.4, .25, .1); });
      }
      // the crown: seven terraced arches to each face, triangular windows in every one, and the spire
      const tiers = near ? 7 : 4;
      for (let i = 0; i < tiers; i++) {
        const k = near ? i : i * 2, r = 14 - 1.7 * k, y = 200 + k * 8.2, hh = near ? 8.2 : 16.4;
        A.blk(M.steel, STEEL, cx - r, cx + r, y, y + hh, cz - r, cz + r);
        for (let f = 0; f < 4; f++) {
          const a = f * pi / 2, nx = Math.sin(a), nz = Math.cos(a), px = cx + nx * (r + .03), pz = cz + nz * (r + .03);
          A.put('half', M.steel, STEEL, px, y + 7, pz, r, r, 1, 0, a);
          if (!near) continue;
          const n = Math.max(3, Math.round(r * .8));
          for (let j = 0; j < n; j++) { const b = (j + .5) * pi / n, tx = Math.cos(b) * r * .56, ty = Math.sin(b) * r * .56; Af.put('tri', night ? M.lit : M.glass, night ? '#fff6dc' : '#1c2a33', px + nz * tx + nx * .06, y + 7 + ty, pz - nx * tx + nz * .06, r * .19, r * .36, 1, 0, a, b - pi / 2); }
          for (let j = 0; j <= 10; j++) { const b = j * pi / 10; Af.box(M.steel, SEAM, px + nz * Math.cos(b) * r * .87 + nx * .05, y + 7 + Math.sin(b) * r * .87, pz - nx * Math.cos(b) * r * .87 + nz * .05, .16, r * .24, .12, 0, a, b - pi / 2); }
        }
      }
      A.put('cone', M.steel, STEEL, cx, 287.5, cz, 2.7, 63, 2.7);
      anchors.labels.push(['Chrysler Building', W(cx, cz)[0], 330, W(cx, cz)[1]]);
      anchors.chrysler = W(cx, cz);
    }

    // ---- the meshes of the fixed city
    const dbl = { side: T.DoubleSide };
    for (const kind in TB) {
      const t = tile(kind), m = TB[kind].mesh(std('#fff', .84, 0, { map: t.map, emissiveMap: t.emi, emissive: '#ffffff', emissiveIntensity: night ? .85 : 0, ...dbl }), true);
      m.name = 'Grand Central walls: ' + kind; Q.add(m);
    }
    { const m = P.mesh(std('#fff', .85, 0, { vertexColors: true, ...dbl })); m.castShadow = m.receiveShadow = true; m.name = 'Grand Central masses'; Q.add(m); }

    // ================================================================ the streets
    if (near) {
      const D0 = K.districts.get('gct');
      const lot = (x, z) => { const p = L2(x, z); return pip(p[0], p[1], GCT) || pip(p[0], p[1], CHR) || (p[0] > HB.x0 && p[0] < HB.x1 && p[1] > HB.z0 && p[1] < HB.z1) || (p[0] > BR.x0 - 2 && p[0] < BR.x1 + 2 && p[1] > 55 && p[1] < BR.z1); };
      const open = (x, z) => !lot(x, z) && !ctx.built(x, z);
      const ST = new T.Group(); ST.name = 'Grand Central streets'; G.add(ST);       // street furniture is placed in district metres
      const Sk = kit();
      // subway stairs: green railings round the way down, a globe either side
      pts(DATA.entrances).forEach(([x, z]) => {
        if (!open(x, z) || !some()) return;
        Sk.at(x, 0, z, GRID, () => {
          for (const sx of [-.95, .95]) Sk.box(M.paint, '#1f5a3a', sx, .62, 0, .07, 1.05, 3.9);
          Sk.box(M.paint, '#1f5a3a', 0, .62, -1.95, 1.9, 1.05, .07); Sk.box(M.stone, '#17191b', 0, .2, 0, 1.75, .06, 3.7); Sk.box(M.paint, '#101214', 0, 2.35, 1.95, 1.9, .3, .06);
          for (const sx of [-.95, .95]) { Sk.cyl(M.paint, '#1f5a3a', sx, 1.35, 1.95, .05, 2.7, 'cyl6'); Sk.ball(night ? M.lit : M.stone, sx < 0 ? '#3fd06a' : '#f4f4ec', sx, 2.82, 1.95, .2, .2, .2, 'globe'); }
        });
      });
      // newsstands on the corners: a steel kiosk, its front open under a canopy
      for (const [e, u] of [[-82, -89], [38, -89], [118, -63.5], [-100, -63.5], [-80.5, 22], [146, -100], [-80.5, 100]]) {
        const [x, z] = at2(e, u); if (!open(x, z)) continue;
        Sk.at(x, 0, z, GRID + (Math.abs(e) > 90 || u > 0 ? pi / 2 : 0), () => {
          Sk.box(M.metal, '#4d5a52', 0, 1.35, 0, 3.6, 2.7, 1.9); Sk.box(M.metal, '#39443e', 0, 2.8, .35, 4.0, .14, 2.9); Sk.box(night ? M.lit : M.paint, night ? '#ffe9c0' : '#e8e2d2', 0, 1.6, .96, 3.0, 1.3, .05);
          for (let k = -2; k <= 2; k++) Sk.box(M.paint, ['#c8102e', '#f2c400', '#1d4f9c', '#e8e2d2', '#0b6b3a'][k + 2], k * .6, 1.0, 1.02, .5, .34, .06);
        });
      }
      for (const [x, z] of pts(DATA.trees)) if (open(x, z)) { Sk.cyl(M.stone, '#4a3a2c', x, 1.6, z, .12, 3.2, 'cyl6'); if (ctx.season === 'winter') for (let i = 0; i < 4; i++) { const a = i * 1.57 + x; Sk.rod(M.stone, '#4a3a2c', [x, 2.8, z], [x + Math.cos(a) * 1.3, 5.2 + (i & 1) * .7, z + Math.sin(a) * 1.3], .05); } else Sk.put('crown', K.leaves.mat, '#4f7a3a', x, 4.6, z, 1.7, 1.9, 1.7, 0, x); }
      // bus stops: a glass shelter
      for (const [x, z] of pts(DATA.bus)) if (open(x, z) && some()) Sk.at(x, 0, z, GRID, () => { Sk.box(M.metal, '#3a4046', 0, 2.5, 0, 1.5, .08, 4.2); for (const s of [-2, 2]) Sk.cyl(M.metal, '#3a4046', -.6, 1.25, s, .05, 2.5, 'cyl6'); Sk.box(M.glass, '#33434c', -.68, 1.3, 0, .04, 2.0, 4.0); });
      // lamp posts and signals: a scene's own streets already carry them (city-detail.js); the map's do not
      if (ctx.map) {
        for (const [x, z] of pts(DATA.lamps)) if (open(x, z)) { Sk.cyl(M.metal, '#5b6066', x, 4.5, z, .09, 9, 'cyl6'); Sk.box(M.metal, '#5b6066', x, 8.9, z, 1.9, .08, .1, 0, GRID); Sk.ball(night ? M.lit : M.stone, '#f1eee4', x, 8.75, z, .28, .16, .28, 'globe'); }
        for (const [x, z] of pts(DATA.signals)) if (open(x, z)) { Sk.cyl(M.metal, '#3a4046', x, 2.6, z, .08, 5.2, 'cyl6'); Sk.box(M.paint, '#d8b21c', x, 4.6, z, .34, .95, .3, 0, GRID); for (let k = 0; k < 3; k++) Sk.box(M.lit, ['#ff4a3a', '#5a4a12', '#123a1c'][k], x + Math.sin(GRID) * .16, 4.9 - k * .3, z + Math.cos(GRID) * .16, .16, .16, .04, 0, GRID); }
      }
      Sk.finish(ST, 'Grand Central street furniture', false);

      // ---- cabs, cars and buses on the streets and over the viaduct; people on the pavements
      const life = K.districts.life, yR = ctx.map ? .6 : .05;
      if (life && ctx.has('traffic')) {
        const lines = [];
        for (const [av, lanes, two, f] of DATA.drive) {
          const p = pts(f);
          if (two) { const n = Math.max(1, Math.round(lanes / 2)), shift = n * 1.7; lines.push({ pts: p, lanes: n, cls: av, speed: av ? 9 : 7, shift }, { pts: p.slice().reverse(), lanes: n, cls: av, speed: av ? 9 : 7, shift }); }
          else lines.push({ pts: p, lanes: Math.min(3, lanes), cls: av, speed: av ? 9 : 6, half: av ? 6 : 4 });
        }
        life.traffic(G, ctx, { lines, cars: 120, taxi: .45, buses: 3, y: yR });
        const up = [[2.8, 170], [2.8, 64], [9, 53.5], [48, 53.5], [54.5, 46], [54.5, -40]].map(p => W(p[0], p[1])), down = [[-54.5, -40], [-54.5, 46], [-48, 53.5], [-11, 53.5], [-4.8, 64], [-4.8, 170]].map(p => W(p[0], p[1]));
        life.traffic(G, ctx, { lines: [{ pts: up, lanes: 1, cls: 1, speed: 7, half: 2 }, { pts: down, lanes: 1, cls: 1, speed: 7, half: 2 }], cars: 12, taxi: .6, buses: 0, y: DECK + .02 });
      }
      if (life && ctx.has('crowd')) {
        const paths = DATA.paths.map(p => pts(p[1])).filter(l => l.length > 1).map(l => ({ pts: l, half: 1.3 }));
        paths.push({ pts: [W(-58, 63.5), W(58, 63.5)], half: 1.6 }, { pts: [W(-14.5, 92), W(-14.5, 147)], half: 2.2 });
        life.people(G, ctx, { paths, walkers: 300, y: ctx.map ? .64 : .17 });
      }
      // ---- night: warm light on the terminal's front and under the bridge (local, no shadows)
      if (night && !ctx.phone) for (const [X, Y, Z, col, pow] of [[0, 16, 62, '#ffd9a8', 2.4], [0, 5, 105, '#ffe2b8', 1.6], [200, 12, 70, '#ffe6c4', 1.6]]) { const l = new T.PointLight(col, pow, 120, 1.5); l.position.set(X, Y, Z); Q.add(l); }
    }
    A.finish(Q, 'Grand Central', true); Af.finish(Q, 'Grand Central details', false);
    // the terminal's front for whoever swarms it, in metres uptown of its middle: the facade's plane, the face of its columns, the deck's parapet
    anchors.terminal = { front: -(UB.z1 + 2), cols: -(UB.z1 + 4), edge: -59.5, bridge: BR };
    anchors.W = W; anchors.local = L2; anchors.bridge = BR; anchors.cut = CUT; anchors.towerZ = anchors.tower ? (anchors.tower.south + anchors.tower.north) / 2 : 0; anchors.rampY = z => z < BR.flat ? DECK : z < BR.z1 ? DECK * (BR.z1 - z) / (BR.z1 - BR.flat) : 0; anchors.rings = { gct: GCT, chrysler: CHR, helmsley: HELM };
    anchors.way = way;
    return anchors;
  }

  // Which way the street at a point runs, for whatever a scene leaves standing in it: 1 when (dx, dz) is the legal
  // direction or the street is two-way or not known here, -1 when it is against the traffic. District metres.
  // The survey's one-way carriageways: Madison Avenue uptown, Lexington Avenue downtown, 41st, 44th and 46th Streets
  // east, 45th Street west; 43rd and 47th by the grid's rule (odd streets west). 42nd Street, Park and Vanderbilt
  // Avenues are two-way.
  const STREETS = [[-160, 1], [6, -1], [89, 1], [169, -1], [248, 1], [328, -1]], AVES = [[-156, 1], [155, -1]];
  function way(x, z, dx, dz) {
    const [e, u] = toEU(x, z), [de, du] = toEU(dx, dz), cross = Math.abs(de) > Math.abs(du);
    const hit = (cross ? STREETS : AVES).find(([c]) => Math.abs((cross ? u : e) - c) < 12);
    return hit && hit[1] * (cross ? de : du) < 0 ? -1 : 1;
  }
  // the deck of the viaduct, for anything that needs to stand on it
  const onDeck = (x, z) => { const p = L2(x, z); if (p[0] > BR.x0 && p[0] < BR.x1 && p[1] >= 59 && p[1] < BR.z1) return p[1] < BR.flat ? DECK : DECK * (BR.z1 - p[1]) / (BR.z1 - BR.flat); return pip(p[0], p[1], GCT) && !(p[0] > UB.x0 && p[0] < UB.x1 && p[1] > UB.z0 && p[1] < UB.z1 + 2) ? DECK : 0; };

  const D0 = K.districts.register('gct', { name: 'Grand Central', at: DATA.at, r: 340, build });      // once for its lat/lon helpers, then with the footprint
  const grow = (ring, k) => { const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length; return ring.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / d * k, z + (z - cz) / d * k]; }); };
  const foot = [GCT, CHR, P4(HB.x0, HB.x1, HB.z0, HB.z1), P4(CAFE.x0 + 3.5, CAFE.x1 - 3.5, CAFE.z0 + 2.5, CAFE.z1 - 2.5)].map(r => grow(r.map(p => W(p[0], p[1])), 2.5).map(([x, z]) => D0.toLL(x, z)));
  function P4(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
  K.districts.register('gct', {
    name: 'Grand Central', at: DATA.at, r: 340, build, footprint: foot, height: onDeck,
    budget: { near: 150000, far: 6500, phone: 80000 },
  });
})();
