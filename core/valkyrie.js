// 616 | the Valkyrie: Hydra's flying wing from Captain America: The First Avenger (2011), inside and out.
// Span 165 m (540 ft), a round glazed nose, two intakes in the leading edge, two jets at the back, no tail, and eight Parasit
// flying bombs docked in the trailing edge with their propellers out behind.
//
//   const craft = VALKYRIE.build(S, { energy: .7, ...state });    S: a K.ctx scene.   craft.group is already in it
//   craft.set({ ... })     any part of the state; what is left out stays as it was
//     x y z       metres, the centre of the aircraft                    altitude   metres, for the instruments only
//     heading     degrees, 0 = north (-z), 90 = east (+x)               pitch      degrees, nose up +
//     bank        degrees, right wing down +                            speed      km/h, for the instruments only
//     power       0 to 1, or [left, right]: the two jets                boost      0 to 1: the Parasits' propellers (0: stopped)
//     elevator aileron rudder   -1 to 1 (nose up, roll right, yaw right +). There is no fin: the rudder opens one wing's spoiler
//     flap spoiler ramp   0 to 1                                        energy     0 to 1.5: cells, conduits and the light they give
//     tesseract   1: in its cradle   0: gone, the cradle broken and a hole burnt through the floor
//     lights      0 to 1: the cabin lamps
//   craft.update(t)        t in seconds: propellers, needles and the slow drift of the energy. Nothing here flashes.
//   craft.cams             name -> { p, t, fov, about } in the aircraft's own metres
//   craft.camera(name)     the same shot in the scene's metres, wherever the aircraft is: { p, t, fov, up }
//   craft.slots            name -> Object3D that rides with the aircraft: pilot (hip point on the seat), navigator, engineer,
//                          bay (cargo floor), gallery. All face forward (-z).
//   craft.attach(name, object, { x, y, z, ry, scale })   puts a figure or a prop there and returns a function that takes it off
//   craft.state            the state as it stands
//   VALKYRIE.parasit(S, { name, fold })    a Parasit on its own, nose towards -z. fold 1: propeller folded back
//
// From published descriptions and pictures of the film's design (Daniel Simon's, after the Horten 229 and the Northrop YB-35): the
// span, the plan, the nose, the intakes and jets, the Parasits, the red bands. Judged: everything inside (the size of the cabin, the
// instruments and their English labels, the cell room, the engines), the control surfaces, and how the Parasits are stowed.
//
// Local axes: x to the right wing, y up, z aft; the nose is at z = -27.8. Hull, lining, glass and floors come from the same
// curves (pod() and wing()), so a camera can go from outside to inside without anything moving or changing size.
// Not modelled: landing gear (its doors would be closed in flight) and the insides of the wing past x = 12.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, { rng, cv, tex } = K, V = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c);
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), D2R = PI / 180;

  // ---------- the two curves everything is cut from
  // smooth interpolation through rows [at, a, b, c...]
  const through = rows => { const n = rows.length, w = rows[0].length;
    const sl = rows.map((r, i) => r.map((_, k) => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(n - 1, i + 1)]; return (b[k] - a[k]) / (b[0] - a[0]); }));
    return v => { let i = 0; while (i < n - 2 && v > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1], h = b[0] - a[0], u = clamp((v - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u, out = [];
      for (let k = 1; k < w; k++) out.push((2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * sl[i][k] + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * sl[i + 1][k]); return out; }; };
  // half span, leading edge z, trailing edge z, height, thickness: a broad arrow, straight across the back in the middle
  const END = 82.5, BAND = 74;
  const plan = through([[0, -20.5, 19, 0, 5.9], [4, -19.6, 19, 0, 5.9], [10, -16, 18.6, .2, 5.7], [19, -8.8, 18.2, .4, 4.9], [28, -3.6, 18.8, .5, 3.9], [45, 5.4, 23.6, .6, 2.5], [62, 13.4, 27.6, .5, 1.6], [74, 19, 30.4, .25, .95], [END, 25.4, 33, -.1, .25]]);
  const half = c => 5 * (.2969 * Math.sqrt(c) - .126 * c - .3516 * c * c + .2843 * c ** 3 - .1036 * c ** 4);
  const wing = (x, c, top) => { const [le, te, y, t] = plan(Math.abs(x)), h = half(clamp(c, 0, 1)) * t; return V(x, y + (top ? 1.15 : -.85) * h, lerp(le, te, c)); };
  // the body: z, half width, half height, centre
  const hull = through([[-27.5, .9, .8, -.35], [-27, 1.75, 1.55, -.3], [-25.8, 2.75, 2.45, -.2], [-24, 3.4, 3, -.1], [-21.5, 3.85, 3.3, 0], [-18, 4.1, 3.4, .05], [-12, 4.2, 3.4, .1], [5, 4.2, 3.4, .1], [10, 3.8, 3, .35], [15, 2.6, 1.9, 1], [19, 1, .7, 1.6], [20.5, .25, .2, 1.75]]);
  const EX = 2 / 2.4, pw = v => Math.sign(v) * Math.abs(v) ** EX;
  const pod = (z, a, inset = 0) => { const [w, h, y] = hull(z); return V((w - inset) * pw(Math.sin(a)), y + (h - inset) * pw(Math.cos(a)), z); };   // a: from the top, clockwise seen from behind
  const HINGE = .78, FLOOR = -2, DECK = -1.15, WALK = -.9, FWD = -19, MID = -10, AFT = 13, RAMP = 7;
  const SURF = [['flapL', -26, -10.5], ['flapR', 10.5, 26], ['elevInL', -63, -55.5], ['elevInR', 55.5, 63], ['elevOutL', -72.5, -63.3], ['elevOutR', 63.3, 72.5]];
  const JET = 7.4, INTAKE = 18.5, DOCK = [28.5, 36.5, 44.5, 52.5], engineY = x => plan(Math.abs(x))[2] + .45;

  // ---------- geometry gathered by material
  function bag() {
    const B = {};
    return {
      add(mat, g, m, col) {
        const b = B[mat] || (B[mat] = { p: [], n: [], u: [], c: [], i: [] }), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K0 = g.attributes.color, o = b.p.length / 3, v = V(), nm = m && new T.Matrix3().getNormalMatrix(m), c = C(col || '#ffffff'), flip = m && m.determinant() < 0;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i); if (m) v.applyMatrix4(m); b.p.push(v.x, v.y, v.z);
          v.fromBufferAttribute(N, i); if (nm) v.applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z);
          b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
          if (K0) b.c.push(K0.getX(i), K0.getY(i), K0.getZ(i)); else b.c.push(c.r, c.g, c.b);
        }
        const I = g.index, n = I ? I.count : P.count, at = i => o + (I ? I.getX(i) : i);
        for (let i = 0; i < n; i += 3) flip ? b.i.push(at(i), at(i + 2), at(i + 1)) : b.i.push(at(i), at(i + 1), at(i + 2));
        g.dispose(); return this;
      },
      flush(parent, mats, o = {}) {
        const out = {};
        for (const k in B) {
          const b = B[k], g = new T.BufferGeometry(); if (!b.i.length) continue;
          g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i);
          const m = new T.Mesh(g, mats[k]); m.name = k; m.castShadow = !/glass|lamp|decal|energy/.test(k); m.receiveShadow = true; m.userData.noContact = true; if (o.keep) m.userData.keep = true; if (/glass/.test(k)) m.renderOrder = 6; parent.add(m); out[k] = m;
        }
        return out;
      },
    };
  }
  const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));
  const boxG = (w, h, d) => new T.BoxGeometry(w, h, d), cylG = (a, b, h, n = 12, open) => new T.CylinderGeometry(a, b, h, n, 1, !!open);
  // a rod between two points
  const rod = (B, mat, a, b, r, col, n = 6) => { const d = b.clone().sub(a), m = new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, 1, 1)); B.add(mat, cylG(r, r, d.length(), n, true), m, col); };
  const pipe = (B, mat, pts, r, col, n = 7) => B.add(mat, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), false, 'catmullrom', .12), pts.length * 7, r, n), null, col);
  // a sheet f(i, j) of nu by nv cells; keep(i, j) leaves cells out; colour and uv by the point
  function sheet(nu, nv, f, { flip, keep, col, uv } = {}) {
    const p = [], u = [], c = [], ix = [], g = new T.BufferGeometry();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i, j); p.push(q.x, q.y, q.z); const w = uv ? uv(q, i, j) : [q.x / 8, q.z / 8]; u.push(w[0], w[1]); if (col) { const k = col(q, i, j); c.push(k.r, k.g, k.b); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (keep && !keep(i, j)) continue; const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; flip ? ix.push(a, d, b, b, d, e) : ix.push(a, b, d, b, e, d); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); if (col) g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }

  // ---------- surfaces drawn on canvas
  const memo = {}, once = (k, f) => memo[k] || (memo[k] = K.shared ? K.shared(f()) : f());
  const stain = (g, x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const skinMap = () => once('skin', () => tex(cv(1024, 1024, (g, w) => {
    const R = rng(41); g.fillStyle = '#e6e6e4'; g.fillRect(0, 0, w, w);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) { const v = 222 + R() * 24 | 0; g.fillStyle = `rgba(${v},${v},${v - 2},.75)`; g.fillRect(x * 256, y * w / 6, 256, w / 6); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(70,66,60,${.02 + R() * .05})`; g.fillRect(R() * w, R() * w, 2 + R() * 5, 30 + R() * 200); }
    g.strokeStyle = 'rgba(40,42,44,.75)'; g.lineWidth = 2.4;
    for (let x = 0; x < 4; x++) { g.beginPath(); g.moveTo(x * 256 + 1, 0); g.lineTo(x * 256 + 1, w); g.stroke(); }
    for (let y = 0; y < 6; y++) { g.beginPath(); g.moveTo(0, y * w / 6 + 1); g.lineTo(w, y * w / 6 + 1); g.stroke(); }
    g.fillStyle = 'rgba(50,50,50,.5)';
    for (let x = 0; x < 4; x++) for (let k = 0; k < 85; k++) { g.fillRect(x * 256 + 9, k * 12, 2.5, 2.5); g.fillRect(x * 256 + 247, k * 12, 2.5, 2.5); }
    for (let y = 0; y < 6; y++) for (let k = 0; k < 85; k++) { g.fillRect(k * 12, y * w / 6 + 9, 2.5, 2.5); g.fillRect(k * 12, y * w / 6 - 9, 2.5, 2.5); }
    for (let i = 0; i < 9; i++) { const x = R() * 900, y = R() * 900; g.strokeStyle = 'rgba(40,42,44,.55)'; g.lineWidth = 1.6; g.strokeRect(x, y, 36 + R() * 50, 26 + R() * 30); }
  })));
  const paintMap = () => once('paint', () => tex(cv(512, 512, (g, w) => {
    const R = rng(12); g.fillStyle = '#ececea'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 900; i++) { const v = R() < .5 ? 60 : 255; g.fillStyle = `rgba(${v},${v},${v},${R() * .07})`; g.fillRect(R() * w, R() * w, 1 + R() * 26, 1 + R() * 5); }
    for (let i = 0; i < 60; i++) { stain(g, R() * w, R() * w, 20 + R() * 70, `60,48,34`, .04 + R() * .09); }
  })));
  const treadMap = () => once('tread', () => tex(cv(256, 256, (g, w) => {
    g.fillStyle = '#c8c8c4'; g.fillRect(0, 0, w, w); const R = rng(3);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.save(); g.translate(x * 16 + 8, y * 16 + 8); g.rotate((x + y) % 2 ? .8 : -.8); g.fillStyle = '#efefec'; g.fillRect(-5, -1.5, 10, 3); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-5, 1.5, 10, 1.4); g.restore(); }
    for (let i = 0; i < 40; i++) { stain(g, R() * w, R() * w, 14 + R() * 44, `30,24,18`, .05 + R() * .16); }
  })));
  const propMap = () => once('prop', () => tex(cv(512, 512, (g, w) => {
    const im = g.createImageData(w, w), h = w / 2;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const r = Math.hypot(x - h, y - h) / h, a = Math.atan2(y - h, x - h), s = ((a / (2 * PI) * 3 + 6 + r * .12) % 1), o = (y * w + x) * 4, tip = r > .9 && r < .975;
      let v = r > .985 || r < .12 ? 0 : (.2 + .62 * Math.exp(-s * 5)) * (1 - .3 * r); im.data[o] = tip ? 235 : 74; im.data[o + 1] = tip ? 120 : 76; im.data[o + 2] = tip ? 40 : 78; im.data[o + 3] = 255 * clamp(v, 0, 1); }
    g.putImageData(im, 0, 0);
  })));
  // the instruments: eight by four dials on one sheet. [name, unit, from, to, step, number divisor]
  const DIALS = [['ALTITUDE', 'm x 100', 0, 60, 10], ['AIRSPEED', 'km/h', 0, 800, 100], ['HEADING', 'deg', 0, 360, 30], ['CLIMB', 'm/s', -30, 30, 10], ['ENGINE L', '% rpm', 0, 120, 20], ['JET PIPE L', 'deg C x 100', 0, 10, 2], ['JET PIPE R', 'deg C x 100', 0, 10, 2], ['ENGINE R', '% rpm', 0, 120, 20],
    ['CELL A', 'charge %', 0, 150, 25], ['CELL B', 'charge %', 0, 150, 25], ['OIL', 'deg C', 0, 120, 20], ['COOLANT', 'deg C', 0, 120, 20], ['FUEL LEFT', 't', 0, 24, 4], ['FUEL RIGHT', 't', 0, 24, 4], ['OUTSIDE', 'deg C', -60, 20, 10], ['CABIN', 'kPa', 40, 110, 10],
    ['TURN', 'deg/s', -6, 6, 2], ['FLAP', 'deg', 0, 40, 10], ['CLOCK', 'h', 0, 12, 1], ['ICE', 'mm', 0, 30, 5]];
  const SWEEP = 135 * D2R, dialAngle = (i, v) => { const d = DIALS[i]; return d[0] === 'HEADING' || d[0] === 'CLOCK' ? -(v - d[2]) / (d[3] - d[2]) * 2 * PI : lerp(SWEEP, -SWEEP, clamp((v - d[2]) / (d[3] - d[2]), 0, 1)); };
  const dialMap = () => once('dials', () => tex(cv(2048, 1024, (g) => {
    g.fillStyle = '#0c0e0e'; g.fillRect(0, 0, 2048, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
    DIALS.forEach((d, i) => {
      const cx = (i % 8) * 256 + 128, cy = (i >> 3) * 256 + 128, full = d[0] === 'HEADING' || d[0] === 'CLOCK', n = Math.round((d[3] - d[2]) / d[4]);
      g.fillStyle = '#121514'; g.beginPath(); g.arc(cx, cy, 124, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#ece8d4';
      const sub = full ? 3 : 5;
      for (let k = 0; k <= n * sub; k++) { const v = d[2] + k / sub * d[4], a = -PI / 2 - dialAngle(i, v), big = k % sub === 0; g.lineWidth = big ? 5 : 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116); g.lineTo(cx + Math.cos(a) * (big ? 96 : 105), cy + Math.sin(a) * (big ? 96 : 105)); g.stroke();
        if (big && !(full && k === (d[0] === 'CLOCK' ? 0 : n * sub))) { g.font = '600 25px "Arial Narrow", Arial, sans-serif'; g.fillText(d[0] === 'HEADING' ? { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[v] || v / 10 : v, cx + Math.cos(a) * 76, cy + Math.sin(a) * 76); } }
      if (/ENGINE|JET|OIL|COOL|CELL/.test(d[0])) { g.lineWidth = 7; g.strokeStyle = '#d2542a'; g.beginPath(); g.arc(cx, cy, 119, -PI / 2 - dialAngle(i, lerp(d[2], d[3], .87)), -PI / 2 - dialAngle(i, d[3])); g.stroke(); }
      g.fillStyle = '#ece8d4'; g.font = '700 19px "Arial Narrow", Arial, sans-serif'; g.fillText(d[0], cx, full ? cy + 30 : cy + 92); g.font = '15px "Arial Narrow", Arial, sans-serif'; g.fillStyle = '#b9b49c'; g.fillText(d[1], cx, full ? cy + 48 : cy + 40);
    });
    // the free row: a chart of the ice, and labels
    g.fillStyle = '#e9e2c8'; g.fillRect(0, 768, 1024, 256); const R = rng(7); g.strokeStyle = '#9aa58e'; g.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 128, 768); g.lineTo(i * 128 + 60, 1024); g.stroke(); g.beginPath(); g.moveTo(0, 780 + i * 30); g.quadraticCurveTo(512, 760 + i * 30, 1024, 790 + i * 30); g.stroke(); }
    g.fillStyle = '#b8c3a2'; g.strokeStyle = '#4d5a48'; g.lineWidth = 2.5; for (const [x, y, s] of [[180, 880, 70], [330, 940, 40], [820, 850, 90]]) { g.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * 2 * PI, r = s * (.7 + R() * .45); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * .7); } g.closePath(); g.fill(); g.stroke(); }
    g.strokeStyle = '#b63a1c'; g.lineWidth = 3; g.setLineDash([14, 9]); g.beginPath(); g.moveTo(60, 1000); g.lineTo(470, 880); g.lineTo(700, 810); g.lineTo(980, 790); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#38402f'; g.font = 'italic 24px Georgia, serif'; g.fillText('pack ice', 560, 940); g.fillText('open leads', 610, 850); g.font = '20px Georgia, serif'; g.fillText('Sheet 7', 940, 1000);
    // horizon disc
    g.fillStyle = '#7fa6bf'; g.fillRect(1024, 768, 256, 128); g.fillStyle = '#6a5238'; g.fillRect(1024, 896, 256, 128); g.fillStyle = '#f4f1e2'; g.fillRect(1024, 893, 256, 6);
    for (let k = -3; k <= 3; k++) if (k) { const w = k % 2 ? 26 : 46; g.fillRect(1152 - w, 894 + k * 26, w * 2, 3); }
    // panel of labels
    g.fillStyle = '#20231f'; g.fillRect(1280, 768, 768, 256); g.fillStyle = '#d9d3ba'; g.font = '700 20px "Arial Narrow", Arial, sans-serif';
    ['CELL A', 'CELL B', 'CRADLE', 'CONDUIT L', 'CONDUIT R', 'DE-ICE', 'PUMPS', 'CABIN'].forEach((s, i) => { const x = 1280 + 96 * i + 48; g.fillText(s, x, 790); for (let k = 0; k < 4; k++) { g.fillStyle = '#0d0f0d'; g.fillRect(x - 13, 818 + k * 50, 26, 34); g.fillStyle = (i + k) % 3 ? '#cfcab4' : '#c8562c'; g.fillRect(x - 6, 822 + k * 50 + (i * 7 + k * 5) % 3 * 6, 12, 13); g.fillStyle = '#d9d3ba'; } });
  })));
  // Hydra's badge: a skull over six curling arms, white on black
  const badge = (g, r) => { g.fillStyle = '#e9e9e4'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#121416'; g.beginPath(); g.arc(0, 0, r * .92, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#e9e9e4'; g.lineCap = 'round';
    for (const s of [-1, 1]) for (const [a, l] of [[.35, .62], [.95, .66], [1.5, .6]]) { const c = Math.cos(a) * s, d = Math.sin(a), n = 14; for (let k = 0; k < n; k++) { const at = u => { const q = u * u * 1.9 * s, R = r * (.2 + l * Math.sin(u * 1.65)); return [(c * Math.cos(q) + d * Math.sin(q)) * R, (d * Math.cos(q) - c * Math.sin(q)) * R + r * .12]; }, p = at(k / n), e = at((k + 1) / n); g.lineWidth = r * lerp(.15, .035, k / n); g.beginPath(); g.moveTo(...p); g.lineTo(...e); g.stroke(); } }
    g.beginPath(); g.ellipse(0, -r * .3, r * .27, r * .31, 0, 0, 7); g.fill(); g.fillRect(-r * .15, -r * .12, r * .3, r * .25);
    g.fillStyle = '#121416'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * .115, -r * .27, r * .078, r * .09, s * .3, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, -r * .19); g.lineTo(r * .035, -r * .1); g.lineTo(-r * .035, -r * .1); g.fill(); for (const x of [-.08, 0, .08]) g.fillRect(x * r - r * .01, -r * .02, r * .02, r * .14); };
  const CITY = ['NEW YORK', 'BOSTON', 'CHICAGO'];                               // the left half: the badge. The right: names for the Parasits' noses
  const markMap = () => once('marks', () => tex(cv(1024, 512, (g) => {
    g.clearRect(0, 0, 1024, 512); g.save(); g.translate(256, 256); badge(g, 250); g.restore();
    g.fillStyle = '#e4e2d8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 118px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'; CITY.forEach((c, i) => g.fillText(c, 768, 85 + i * 170, 480));
  })));

  // ---------- the energy: a slow drift of light, the Tesseract's blue. One material per kind, all on the same two uniforms.
  const NOISE = 'float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}';
  function energyMat(kind, U) {
    const body = { core: `vec3 q=vec3(vP.x*2.2,vP.y*1.1-t*.35,vP.z*2.2);float a=n3(q+n3(q*1.7+t*.12)*1.6),f=smoothstep(.34,.0,abs(a-.5))*1.;float rim=1.-abs(dot(normalize(vN),normalize(vV)));k=(.35+1.5*f*f)*(1.-.55*rim);g=a;al=.35+.5*f;`,
      line: `float a=n3(vec3(vP*1.3)-vec3(t*.5,0.,t*.3));k=.55+.8*a;g=a;al=1.;` }[kind];
    return new T.ShaderMaterial({ uniforms: { t: U.t, e: U.e }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: `varying vec3 vP,vN,vV;varying vec2 vUv;uniform float t;void main(){vP=position;vUv=uv;vec3 p=position;vec4 m=modelViewMatrix*vec4(p,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec3 vP,vN,vV;varying vec2 vUv;uniform float t,e;${NOISE}void main(){float k,g,al;${body}vec3 c=mix(vec3(.05,.36,1.),vec3(.62,.9,1.),smoothstep(.42,.75,g));gl_FragColor=vec4(c*k*${{ core: '.72', line: '.95' }[kind]}*e,al*min(e*1.4,1.));\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}` });
  }

  // ---------- a Parasit: a flying bomb with a pilot, pushed by a three-bladed propeller with a pod on each blade. 9.1 m, nose at -z
  const HULK = '#2c3533', BANDS = '#a81f22';
  function blades(B, m, fold) {
    for (let i = 0; i < 3; i++) { const q = m.clone().multiply(M4(0, 0, 4.15, 0, 0, i * 2 * PI / 3 + PI)).multiply(M4(0, .2, 0, fold * 1.42));
      B.add('lining', sheet(4, 8, (a, j) => { const u = j / 8, w = lerp(.62, .34, u), tw = lerp(.75, .25, u), k = (a / 4 - .5) * w; return V(k * Math.cos(tw), u * 3, k * Math.sin(tw)); }), q, '#22282a');
      B.add('metal', new T.SphereGeometry(1, 12, 8), q.clone().multiply(M4(0, 3.08, 0, 0, .25, 0, .44, .17, .17)), '#8d9294'); }
  }
  function bomb(B, m, { name = 0, docked = false } = {}) {
    const a = (mt, g, q, c) => B.add(mt, g, q ? m.clone().multiply(q) : m, c), P = [[-4.55, .02], [-4.45, .24], [-4.1, .52], [-3.5, .79], [-2.7, .97], [-1.6, 1.05], [-.3, 1.02], [1, .88], [2.3, .64], [3.4, .44], [4, .36]], R = through(P);
    const body = new T.LatheGeometry(P.map(([z, r]) => new T.Vector2(r, z)), 28); body.rotateX(PI / 2); a('paint', body, null, HULK);
    a('brass', new T.SphereGeometry(.3, 16, 10), M4(0, 0, -4.3), '#b98f45'); a('paint', new T.LatheGeometry([[.3, 0], [.27, .35], [.12, .72], [.01, .8]].map(p => new T.Vector2(...p)), 16), M4(0, 0, 4.25, PI / 2), BANDS);
    const ring = (z, w, c) => a('paint', sheet(28, 1, (i, j) => { const t = i / 28 * 2 * PI, y = z + j * w, r = R(y)[0] + .028; return V(Math.cos(t) * r, Math.sin(t) * r, y); }, { flip: false }), null, c); ring(-2.35, .22, BANDS); ring(-2.5, .05, '#15191a'); ring(.6, .04, '#15191a');
    if (docked) return;
    a('paint', new T.SphereGeometry(1, 18, 10), M4(0, .82, .75, 0, 0, 0, .42, .42, 1.05), '#141a1d'); for (const z of [.2, .75, 1.3]) a('metal', new T.TorusGeometry(.42 * Math.sqrt(1 - ((z - .75) / 1.05) ** 2) + .01, .02, 5, 18), M4(0, .82, z), '#6b7375');
    const fin = (y0, y1, z0, z1, lean, q, c) => { const s = new T.Shape(); s.moveTo(z0, y0); s.lineTo(z1, y0); s.lineTo(z1 + .1, y1); s.lineTo(z0 + lean, y1); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }); g.translate(0, 0, -.035); a('paint', g, q.clone().multiply(M4(0, 0, 0, 0, -PI / 2)), c); };
    for (const r of [0, PI]) { fin(.35, 1.25, 2.1, 3.6, .7, M4(0, 0, 0, 0, 0, r), HULK); fin(1.25, 1.42, 2.8, 3.7, .14, M4(0, 0, 0, 0, 0, r), BANDS); }
    for (const r of [-1, 1]) { fin(.6, 1.35, -1.1, 1.2, .8, M4(0, -.1, 0, 0, 0, r * PI / 2 * .9), HULK); fin(.8, 1.2, -3.2, -2.5, .3, M4(0, 0, 0, 0, 0, r * 2.2), HULK); }   // wings folded short
    for (const s of [-1, 1]) {
      const patch = (z0, z1, t0, t1, u0, u1, v0, v1) => a('decal', sheet(10, 8, (i, j) => { const z = lerp(z0, z1, i / 10), t = lerp(t0, t1, j / 8), r = R(z)[0] + .02; return V(s * Math.cos(t) * r, Math.sin(t) * r, z); }, { flip: s < 0, uv: (q, i, j) => [lerp(u0, u1, s < 0 ? i / 10 : 1 - i / 10), lerp(v1, v0, j / 8)] }));
      patch(-4.02, -2.55, .32, -.32, .52, .98, 1 - (name * 170 + 170) / 512, 1 - name * 170 / 512); patch(-1.75, -.65, .55, -.55, 0, .5, 0, 1);
    }
  }
  const paints = () => { const std = o => new T.MeshStandardMaterial({ vertexColors: true, ...o }); return { metal: std({ map: paintMap(), metalness: .75, roughness: .38 }), paint: std({ map: paintMap(), metalness: .08, roughness: .62, envMapIntensity: .3 }), lining: std({ map: paintMap(), metalness: .05, roughness: .72, envMapIntensity: .25, side: T.DoubleSide }), brass: std({ metalness: .85, roughness: .32, envMapIntensity: .6 }), decal: new T.MeshStandardMaterial({ map: markMap(), transparent: true, roughness: .6, metalness: .1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }) }; };
  function parasit(S, { name = 0, fold = 0 } = {}) { const g = new T.Group(), B = bag(); bomb(B, M4(0, 0, 0), { name }); blades(B, M4(0, 0, 0), fold); B.flush(g, paints()); S.add(g); return g; }

  function build(S, opts = {}) {
    const G = new T.Group(); G.name = 'valkyrie'; G.rotation.order = 'YXZ'; G.userData.keep = true;
    const U = { t: { value: 0 }, e: { value: 1 } }, R = rng(907);
    const std = o => new T.MeshStandardMaterial({ vertexColors: true, ...o });
    const mats = {
      skin: std({ map: skinMap(), metalness: .72, roughness: .4 }), metal: std({ map: paintMap(), metalness: .75, roughness: .38 }),
      paint: std({ map: paintMap(), metalness: .08, roughness: .62, envMapIntensity: .3 }), lining: std({ map: paintMap(), metalness: .05, roughness: .72, envMapIntensity: .25, side: T.DoubleSide }),
      tread: std({ map: treadMap(), metalness: .35, roughness: .55, envMapIntensity: .3 }), rubber: std({ roughness: .85, metalness: 0, envMapIntensity: .3 }),
      brass: std({ metalness: .85, roughness: .32, envMapIntensity: .6 }), glass: new T.MeshStandardMaterial({ color: '#cfe4e6', transparent: true, opacity: .07, roughness: .04, metalness: 0, envMapIntensity: 1, depthWrite: false, side: T.DoubleSide }),
      dials: new T.MeshStandardMaterial({ map: dialMap(), emissiveMap: dialMap(), emissive: C('#fff3d6'), emissiveIntensity: .55, roughness: .5, vertexColors: true }),
      lamp: new T.MeshStandardMaterial({ color: '#000', emissive: C('#ffd9a0'), emissiveIntensity: 2.4 }), decal: new T.MeshStandardMaterial({ map: markMap(), transparent: true, roughness: .6, metalness: .1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
      energyCore: energyMat('core', U), energyLine: energyMat('line', U), jet: new T.MeshStandardMaterial({ color: '#000', emissive: C('#9fd2ff'), emissiveIntensity: 2 }), ice: new T.MeshBasicMaterial({ color: '#b9cbd8' }),
    };
    const B = bag();                                                                  // everything that stands still
    const ALU = C('#7b8184'), RING = C(BANDS), BOOT = C('#3a3f42'), DARK = C('#4a5053'), CREAM = '#a7a893', RIB = '#66705f', STEEL = '#7d8385', OCHRE = '#b9822c', RED = '#a63a22', COPPER = '#b8683a';

    // ---------- the wing
    const xs = [3.1]; for (let x = 4; x < END; x += x > 70 ? .9 : x > 30 ? 2 : 1) xs.push(x); for (const [, a, b] of SURF) if (a > 0) xs.push(a, b); xs.push(BAND - .02, BAND + .02, BAND + .98, BAND + 1.02, END); xs.sort((a, b) => a - b);
    const X = xs.filter((x, i) => !i || x - xs[i - 1] > .02), CH = 20, cAt = k => HINGE * (1 - Math.cos(k / CH * PI / 2));
    const tint = (q, c) => c < .02 ? BOOT : Math.abs(q.x) > BAND && Math.abs(q.x) < BAND + 1 ? RING : ALU;
    // a hinged or fixed trailing edge between two stations, closed at both ends
    function wedge(P, u0, u1, n, c0, colour) {
      const f = [], cs = [c0, .86, .93, 1], ring = [...cs.map(c => [c, 1]), ...cs.slice(0, -1).reverse().map(c => [c, 0])], m = ring.length;
      const g = sheet(m, n, (i, j) => { const [c, s] = ring[i % m]; return P(lerp(u0, u1, j / n), c, s); }, { col: q => colour(q, .9), flip: P.flip !== u1 < u0 }); f.push(g);
      for (const [u, k] of [[u0, 0], [u1, 1]]) { const p = ring.map(([c, s]) => P(u, c, s)), v = [], ix = []; p.forEach(q => v.push(q.x, q.y, q.z)); for (let i = 1; i < m - 1; i++) ix.push(0, i, i + 1); const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(v, 3)); h.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(m * 2), 2)); h.setIndex(ix.concat(ix.slice().reverse())); h.computeVertexNormals(); const N = h.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, k ? 1 : -1, 0, 0); f.push(h); }
      return f;
    }
    const moving = {};
    function hinged(name, P, u0, u1, n, colour, parent = G) {
      const a = P(u0, HINGE + .01, 1).add(P(u0, HINGE + .01, 0)).multiplyScalar(.5), b = P(u1, HINGE + .01, 1).add(P(u1, HINGE + .01, 0)).multiplyScalar(.5), g = new T.Group(), bb = bag(), m = M4(-a.x, -a.y, -a.z);
      wedge(P, u0, u1, n, HINGE + .012, colour).forEach(q => bb.add('skin', q, m, '#6d7376')); g.position.copy(a); bb.flush(g, mats, { keep: true }); parent.add(g); moving[name] = { g, axis: b.sub(a).normalize() };
    }
    const Wm = Object.assign((x, c, s) => wing(x, c, s), { flip: true });
    for (const sd of [-1, 1]) {
      const at = i => sd * X[i];
      B.add('skin', sheet(CH * 2, X.length - 1, (i, j) => { const k = i - CH; return wing(at(j), cAt(Math.abs(k)), k > 0); }, { col: (q, i) => tint(q, cAt(Math.abs(i - CH))), flip: sd < 0 }));
      B.add('rubber', sheet(1, X.length - 1, (i, j) => wing(at(j), HINGE, i), { flip: sd < 0 }), null, '#2b2e30');   // the rear spar, seen in the gaps
      const cuts = SURF.filter(s => s[1] * sd > 0).map(s => [Math.min(Math.abs(s[1]), Math.abs(s[2])), Math.max(Math.abs(s[1]), Math.abs(s[2]))]).sort((a, b) => a[0] - b[0]);
      let from = 3.1; for (const [a, b] of [...cuts, [END, END]]) { const lim = a - (a < END ? .04 : 0), parts = [[from, lim]]; for (const [p, r] of parts) if (r > p) wedge(Wm, sd * p, sd * r, Math.max(2, Math.ceil((r - p) / 1.5)), HINGE, () => ALU).forEach(g => B.add('skin', g, null, '#7b8184')); from = b + .04; }
    }
    for (const [n, a, b] of SURF) hinged(n, Wm, a, b, 8, () => C('#6d7376'));
    // spoilers: plates lying in the upper skin
    for (const sd of [-1, 1]) { const x0 = sd * 57, x1 = sd * 70, a = wing(x0, .6, 1), g = new T.Group(), bb = bag(); g.position.copy(a);
      bb.add('skin', sheet(8, 2, (i, j) => wing(lerp(x0, x1, i / 8), lerp(.6, .69, j / 2), 1).add(V(0, .035, 0)).sub(a), { flip: sd > 0, col: () => C('#6d7376') })); bb.add('lining', sheet(8, 2, (i, j) => wing(lerp(x0, x1, i / 8), lerp(.6, .69, j / 2), 1).add(V(0, .02, 0)).sub(a)), null, RED);
      bb.flush(g, mats, { keep: true }); G.add(g); moving['spoil' + (sd < 0 ? 'L' : 'R')] = { g, axis: wing(x1, .6, 1).sub(a).normalize().multiplyScalar(sd) }; }
    // the badge on both wings
    for (const sd of [-1, 1]) B.add('decal', sheet(16, 12, (i, j) => { const x = sd * 44 + lerp(-4, 4, i / 16), z = lerp(8.2, 16.2, j / 12), [le, te] = plan(Math.abs(x)); return wing(x, (z - le) / (te - le), 1).add(V(0, .035, 0)); }, { flip: true, uv: (q, i, j) => [i / 32, 1 - j / 12] }));

    // ---------- the intakes in the leading edge, the two jets, and the Parasits in the trailing edge
    const props = [];
    for (const sd of [-1, 1]) {
      const x = sd * INTAKE, y = plan(INTAKE)[2] - .1, z0 = plan(INTAKE)[0] - 4.6, seg = 36, ell = (z, r, up = 0) => i => { const a = i / seg * 2 * PI; return V(x + Math.cos(a) * r, y + up + Math.sin(a) * r, z); };
      const outer = [[z0, 3.05], [z0 - .22, 3.25], [z0 + .05, 3.5], [z0 + 1.6, 3.72], [z0 + 5, 3.6], [z0 + 9.5, 2.9, -.1], [z0 + 14, 1.9, -.1], [z0 + 17, 1, -.1]], inner = [[z0, 3.05], [z0 + 1.2, 2.85], [z0 + 4.4, 2.8]];
      B.add('skin', sheet(seg, outer.length - 1, (i, j) => ell(...outer[j])(i), { flip: true, col: (q, i, j) => j < 3 ? BOOT : ALU, uv: q => [Math.atan2(q.y - y, q.x - x) * .45, q.z / 8] })); B.add('lining', sheet(seg, 2, (i, j) => ell(...inner[j])(i)), null, '#3a4043');
      B.add('rubber', new T.CircleGeometry(2.8, 32), M4(x, y, z0 + 4.3, 0, PI), '#0b0d0e'); B.add('metal', new T.SphereGeometry(1, 20, 12), M4(x, y, z0 + 3.6, 0, 0, 0, .85, .85, 1.5), '#7c8284');
      for (let k = 0; k < 20; k++) B.add('metal', boxG(.42, 2, .05), M4(x, y, z0 + 3.7, 0, 0, k / 20 * 2 * PI).multiply(M4(0, 1.8, 0, 0, .7)), '#5b6265'); for (let k = 0; k < 4; k++) B.add('metal', boxG(.1, 2.1, .7), M4(x, y, z0 + 2.7, 0, 0, k / 4 * 2 * PI + .4).multiply(M4(0, 1.8, 0)), '#697073');
      // the jet: a long fairing over the wing, a ribbed nozzle, the hot ring inside it
      const jx = sd * JET, te = plan(JET)[1], jy = engineY(JET) - .1, prof = [[te - 9, .1], [te - 7.5, 1], [te - 5, 1.6], [te - 2, 1.78], [te + 1, 1.62], [te + 2.4, 1.42]], body = new T.LatheGeometry(prof.map(([z, r]) => new T.Vector2(r, z)), 32); body.rotateX(PI / 2); { const u = body.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.4, prof[i % prof.length][0] / 8); } B.add('skin', body, M4(jx, jy, 0), '#757b7e');
      B.add('metal', new T.TorusGeometry(1.42, .07, 8, 36), M4(jx, jy, te + 2.4), '#5a4a42'); for (const z of [.2, .9, 1.6]) B.add('metal', new T.TorusGeometry(1.7 - z * .1, .045, 6, 36), M4(jx, jy, te + z), '#5d6365');
      B.add('lining', cylG(1.38, 1.25, 2.2, 30, true), M4(jx, jy, te + 1.3, PI / 2), '#2a2523'); B.add('jet', new T.RingGeometry(.62, 1.22, 34), M4(jx, jy, te + .35)); B.add('metal', new T.ConeGeometry(.62, 1.9, 24), M4(jx, jy, te + 1.2, PI / 2), '#4d4744');
      for (const d of DOCK) {
        const X0 = sd * d, [, t1, y1] = plan(d), m = M4(X0, y1 + .05, t1 - 1.7); bomb(B, m, { docked: true });
        const g = new T.Group(), bl = new T.Group(), b2 = bag(); g.position.set(X0, y1 + .05, t1 - 1.7); blades(b2, M4(0, 0, 0), 0); b2.flush(bl, mats, { keep: true }); g.add(bl);
        const disc = new T.Mesh(new T.CircleGeometry(3.3, 48), new T.MeshStandardMaterial({ map: propMap(), transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .5 })); disc.position.z = 4.15; disc.userData.keep = disc.userData.noContact = true; disc.renderOrder = 5; g.add(disc); G.add(g); props.push({ g, bl, disc, dir: sd, a: d * 1.7 });
      }
    }

    // ---------- the body: hull, lining, glass and ramp, all cells of one grid
    const NA = 48, da = 2 * PI / NA, ZS = [-27.5, -27, -26.4, -25.8, -25, -24.1, -23.2, -22.3, -21.4, -20.5, -19.5, -18, -16, -14, -12, -10, -8, -6, -4, -3, -.8, 1, 3, 5, RAMP, 8, 9, 10, 11, 12, AFT, 14, 15, 16, 17, 18, 19, 19.8, 20.5], NZ = ZS.length - 1;
    const isGlass = (i, j) => ZS[j + 1] <= -21.3 && (i < 13 || i >= NA - 13) || ZS[j + 1] <= -24.9, isRamp = (i, j) => ZS[j] >= RAMP && ZS[j + 1] <= AFT && i >= 18 && i < 30;
    const isDoor = (i, j) => { const q = pod((ZS[j] + ZS[j + 1]) / 2, (i + .5) * da, .3); return ZS[j] >= -3.01 && ZS[j + 1] <= -.79 && Math.abs(q.x) > 2.5 && q.y > WALK - .15 && q.y < 1.35; };
    const hullUV = (q, i, j) => [i * da * 3.6 / 8 * .95, ZS[j] / 8], hullCol = (q, i, j) => (i <= 5 || i >= NA - 5) && q.z > -21.5 && q.z < -14.1 ? DARK : ALU;
    B.add('skin', sheet(NA, NZ, (i, j) => pod(ZS[j], i * da), { flip: true, keep: (i, j) => !isGlass(i, j) && !isRamp(i, j), uv: hullUV, col: hullCol }));
    B.add('glass', sheet(NA, NZ, (i, j) => pod(ZS[j], i * da, .03), { flip: true, keep: isGlass }));
    { const c = []; for (let i = 0; i <= NA; i++) c.push(pod(-27.5, i * da)); B.add('glass', sheet(NA, 1, (i, j) => j ? c[i] : V(0, -.35, -27.75), { flip: false })); }
    B.add('lining', sheet(NA, NZ, (i, j) => pod(ZS[j], i * da, .3), { keep: (i, j) => ZS[j + 1] <= AFT + .01 && j > 0 && !isGlass(i, j) && !isRamp(i, j) && !isDoor(i, j), uv: q => [q.z / 3, (q.y + q.x) / 3] }), null, CREAM);
    // the fillet between the body and the wing, above and below: from the body's shoulder to the wing's first station
    for (const sd of [-1, 1]) for (const top of [1, 0]) B.add('skin', sheet(3, 44, (i, j) => { const z = lerp(-19.2, 18.6, j / 44), [w, h, y] = hull(z), [le, te] = plan(3.1), xi = Math.min(1.7, w * .55), on = x => (h * Math.pow(Math.max(0, 1 - Math.min(1, x / w) ** 2.4), 1 / 2.4) + .01) * (top ? 1 : -1) + y, wy = wing(3.1, (z - le) / (te - le), top).y, e = i / 3, far = z > 8 ? wy : top ? Math.max(wy, on(3.1) - .06) : Math.min(wy, on(3.1) + .06);
      return V(sd * lerp(xi, 3.12, e), lerp(on(xi), far, e * e * .35 + e * .65), z); }, { flip: (sd > 0) === !!top, col: q => top && q.z < -14.1 && Math.abs(q.x) < 2.2 ? DARK : ALU }));
    // glazing bars: along the panes and round them
    const upper = i => i <= 13 || i >= NA - 13;
    for (const i of [0, 3, 6, 9, 13, 17, 21, 24, 27, 31, 35, 39, 42, 45]) for (let j = 0; j < (upper(i) ? 8 : 4); j++) rod(B, 'paint', pod(ZS[j], i * da, .03), pod(ZS[j + 1], i * da, .03), j > 3 && (i === 13 || i === NA - 13) ? .085 : .042, '#5b6265');
    for (const j of [0, 1, 2, 3, 4, 6, 8]) for (let i = 0; i < NA; i++) if (j < 5 || i < 13 || i >= NA - 13) rod(B, 'paint', pod(ZS[j], i * da, .03), pod(ZS[j], (i + 1) * da, .03), j === 8 ? .1 : .042, '#5b6265');
    // ring frames and stringers inside
    for (const z of [-20.4, -17.4, -15.9, -14.4, -12.9, -11.4, -8.5, -7, -5.5, -4, -3.1, -.7, .8, 2.3, 3.8, 5.3, 6.8]) { const gap = z === -3.1 || z === -.7; for (let i = 0; i < NA; i++) { const a = pod(z, i * da, .38), b = pod(z, (i + 1) * da, .38); if (a.y < FLOOR - .3 && b.y < FLOOR - .3) continue; const d = b.clone().sub(a), l = d.length(), m = a.clone().add(b).multiplyScalar(.5); B.add('paint', boxG(gap ? .1 : .13, l * 1.06, .16), new T.Matrix4().compose(m, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)), RIB); } }
    for (const i of [3, 6, 9, 39, 42, 45]) for (const [a, b] of [[-18.9, MID], [MID, 6.8]]) rod(B, 'paint', pod(a, i * da, .36), pod(b, i * da, .36), .035, RIB, 5);
    // ramp
    { const g = new T.Group(), bb = bag(), h = V(0, FLOOR - .05, RAMP), m = M4(0, -h.y, -h.z); g.position.copy(h);
      bb.add('skin', sheet(NA, NZ, (i, j) => pod(ZS[j], i * da), { flip: true, keep: isRamp, uv: hullUV, col: hullCol }), m);
      const rim = z => { const q = pod(z, 18 * da, .28); return V(Math.abs(q.x) + .02, q.y - .02, z); };
      bb.add('tread', sheet(2, 8, (i, j) => { const z = lerp(RAMP, AFT, j / 8); const q = rim(z); return V((i - 1) * q.x, q.y, z); }, { flip: true, uv: q => [q.x / 1.2, q.z / 1.2] }), m, '#8f948f');
      for (const s of [-1, 1]) rod(bb, 'paint', V(s * 1.5, FLOOR + .06, RAMP).sub(h), V(s * 1.2, rim(AFT - .2).y + .06, AFT - .2).sub(h), .05, OCHRE);
      bb.flush(g, mats, { keep: true }); G.add(g); moving.ramp = { g, axis: V(1, 0, 0) }; }
    // floors
    const wide = (z, y) => { const [w, h, c] = hull(z); return (w - .3) * Math.pow(1 - Math.min(1, Math.abs((y - c) / (h - .3))) ** 2.4, 1 / 2.4); };
    const floor = (z0, z1, y, n) => B.add('tread', sheet(2, n, (i, j) => { const z = lerp(z0, z1, j / n); return V((i - 1) * wide(z, y), y, z); }, { flip: true, uv: q => [q.x / 1.2, q.z / 1.2] }), null, y === DECK ? '#6d736b' : '#7f8580');
    const HZ = -12.55, HR = .62;                                                        // the hole's middle and half its square
    floor(-25.7, FWD, DECK, 8); floor(FWD, HZ - HR, FLOOR, 5); floor(HZ + HR, RAMP, FLOOR, 9);
    for (const s of [-1, 1]) B.add('tread', sheet(1, 1, (i, j) => { const z = HZ + (j ? HR : -HR); return V(s * (i ? wide(z, FLOOR) : HR), FLOOR, z); }, { flip: s > 0, uv: q => [q.x / 1.2, q.z / 1.2] }), null, '#7f8580');
    // bulkheads
    const bulk = (z, dw, y0, y1, col) => { const s = new T.Shape(), h = new T.Path(); for (let i = 0; i <= NA; i++) { const q = pod(z, i * da, .3); s[i ? 'lineTo' : 'moveTo'](q.x, q.y); } if (dw) { const r = Math.min(.35, dw * .4); h.moveTo(-dw, y0); h.lineTo(dw, y0); h.lineTo(dw, y1 - r); h.quadraticCurveTo(dw, y1, dw - r, y1); h.lineTo(-dw + r, y1); h.quadraticCurveTo(-dw, y1, -dw, y1 - r); h.closePath(); s.holes.push(h); }
      const g = new T.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }); { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 3, p.getY(i) / 3); } B.add('lining', g, M4(0, 0, z - .06), col);
      if (dw) { for (const s of [-1, 1]) B.add('paint', boxG(.12, y1 - y0, .26), M4(s * (dw + .05), (y0 + y1) / 2, z), RIB); B.add('paint', boxG(dw * 2 + .2, .12, .26), M4(0, y1 + .05, z), RIB); }
      for (let x = -3; x <= 3; x += .75) { const [w, h, c] = hull(z); const e = (h - .4) * Math.pow(1 - Math.min(.98, Math.abs(x) / (w - .3)) ** 2.4, 1 / 2.4), lo = Math.max(c - e, y0), hi = c + e; if (Math.abs(x) > dw + .15) B.add('paint', boxG(.07, hi - lo, .2), M4(x, (hi + lo) / 2, z), RIB); else if (hi > y1 + .3) B.add('paint', boxG(.07, hi - y1, .2), M4(x, (hi + y1) / 2, z), RIB); } };
    bulk(FWD, .55, DECK, .95, '#969883'); bulk(MID, 1.25, FLOOR, .95, '#969883'); bulk(AFT, 0, 0, 0, '#8b8d7b');
    for (let k = 0; k < 4; k++) B.add('tread', boxG(1.1, .05, .3), M4(0, DECK - .2 * (k + 1) + .02, FWD + .25 + k * .28), '#8f948f');   // steps down from the flight deck
    for (const s of [-1, 1]) { rod(B, 'paint', V(s * .62, DECK + .95, FWD + .15), V(s * .62, FLOOR + .95, FWD + 1.5), .025, OCHRE); rod(B, 'paint', V(s * .62, FLOOR, FWD + 1.5), V(s * .62, FLOOR + .95, FWD + 1.5), .025, OCHRE); }

    // ---------- lamps
    const lamp = (x, y, z, rx = 0, rz = 0) => { B.add('lamp', new T.SphereGeometry(.11, 10, 6), M4(x, y - .05, z, 0, 0, 0, 1, .6, 1)); B.add('paint', cylG(.15, .19, .08, 12), M4(x, y + .03, z, rx, 0, rz), RIB); };
    for (const z of [-17, -13.6, -7.8, -4.6, -.1, 3.1, 6]) for (const s of z < -10 ? [0] : [-1, 1]) { const q = pod(z, s * .62, .5); lamp(q.x, q.y, z); }
    const bulbs = [[0, 1.5, -21.2, '#ffd6a0', .5, 6], [0, 1.6, -4, '#ffd9a8', 1, 15], [0, 1.2, 3.8, '#ffd9a8', .8, 12], [8, 1, -1.9, '#ffd9a8', .7, 9]].map(([x, y, z, c, k, d]) => { const l = new T.PointLight(c, k, d, 1.6); l.position.set(x, y, z); l.userData.k = k; G.add(l); return l; });
    const glowLight = new T.PointLight('#8fc4ff', 1, 13, 1.5); glowLight.position.set(0, .4, -14.5); G.add(glowLight);

    // ---------- the flight deck
    const needles = [], dialAt = (i, x, y, z, r, rx, ry = 0, val) => {   // a dial at a point of a panel, its needle, its rim
      const m = M4(x, y, z, 0, ry, 0).multiply(new T.Matrix4().makeRotationX(rx)), g = new T.CircleGeometry(r, 24), u = g.attributes.uv, cx = (i % 8 + .5) / 8, cy = 1 - ((i >> 3) + .5) / 4;
      for (let k = 0; k < u.count; k++) u.setXY(k, cx + (u.getX(k) - .5) * .12, cy + (u.getY(k) - .5) * .24); B.add('dials', g, m.clone().multiply(M4(0, 0, .012)));
      B.add('metal', new T.TorusGeometry(r * 1.03, r * .1, 6, 22), m.clone().multiply(M4(0, 0, .012)), '#33373a'); needles.push({ i, m: m.clone().multiply(M4(0, 0, .02)), r, val }); };
    const st = Object.assign({ x: 0, y: 0, z: 0, heading: 0, pitch: 0, bank: 0, altitude: 420, speed: 410, power: .7, elevator: 0, aileron: 0, rudder: 0, flap: 0, spoiler: 0, ramp: 0, boost: 0, tesseract: 1, energy: .7, lights: 1, climb: 0, turn: 0 }, opts);
    const pwr = n => clamp(Array.isArray(st.power) ? st.power[n] : st.power, 0, 1), RX = -.22, PZ = -25.05;
    // the main panel, leaning back from the pilot
    const panelM = M4(0, -.36, PZ, RX); B.add('paint', new T.ExtrudeGeometry((() => { const s = new T.Shape(); s.moveTo(-1.55, -.42); s.lineTo(1.55, -.42); s.lineTo(1.6, .14); s.quadraticCurveTo(1.5, .36, 1.1, .38); s.lineTo(-1.1, .38); s.quadraticCurveTo(-1.5, .36, -1.6, .14); s.closePath(); return s; })(), { depth: .07, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }), panelM.clone().multiply(M4(0, 0, -.09)), '#2c332f');
    B.add('rubber', sheet(20, 3, (i, j) => { const x = lerp(-1.62, 1.62, i / 20), k = j / 3; return V(x, .4 - .05 * k * k - .2 * (x / 1.62) ** 4, -.12 + k * (.26 - .2 * (x / 1.62) ** 4)); }, { flip: true }), panelM, '#1c1f1d');   // glare shield
    const on = (i, x, y, r, val) => { const p = V(x, y, 0).applyMatrix4(panelM); dialAt(i, p.x, p.y, p.z, r, RX, 0, val); };
    on(1, -.62, .15, .15, () => st.speed); on(0, .62, .15, .15, () => st.altitude / 100); on(2, 0, -.22, .15, () => ((st.heading % 360) + 360) % 360); on(3, .31, .17, .115, () => st.climb); on(16, -.31, .17, .115, () => st.turn);
    [0, 1, 2, 3].forEach(n => on(4 + n, [-1.32, -1.04, 1.04, 1.32][n], .14, .115, () => n % 3 ? pwr(n >> 1) * 6 + 1.5 : pwr(n >> 1) * 100 + 4)); [8, 9].forEach((d, n) => on(d, [-1.32, 1.32][n], -.17, .125, () => st.energy * 100 - n * 3)); on(10, -1.02, -.2, .1, () => 62 + pwr(0) * 22); on(11, 1.02, -.2, .1, () => 58 + pwr(1) * 30); on(14, -.36, -.2, .115, () => -31); on(17, .36, -.2, .115, () => st.flap * 40); on(18, -.7, -.22, .1, () => 10.3); on(19, .7, -.22, .1, () => 6);
    // the artificial horizon
    const horizon = new T.Mesh(new T.CircleGeometry(.15, 32), mats.dials.clone()); { const h = horizon.geometry, u = h.attributes.uv; h.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(u.count * 3).fill(1), 3)); horizon.userData.uv = u.array.slice(); const p = V(0, .15, .014).applyMatrix4(panelM); horizon.position.copy(p); horizon.rotation.order = 'XYZ'; horizon.rotation.x = RX; horizon.userData.keep = true; G.add(horizon); }
    B.add('metal', new T.TorusGeometry(.155, .017, 6, 28), panelM.clone().multiply(M4(0, .15, .014)), '#33373a'); B.add('lamp', boxG(.13, .008, .004), panelM.clone().multiply(M4(0, .15, .024)));
    // side consoles, throttles, overhead panel
    for (const s of [-1, 1]) { B.add('paint', boxG(.55, .62, 2.1), M4(s * 1.62, DECK + .31, -23.6), '#3a423c'); { const g = new T.PlaneGeometry(1.5, .46), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, lerp(1280 / 2048, 1, u.getX(i)), lerp(0, .25, u.getY(i))); B.add('dials', g, M4(s * 1.6, DECK + .632, -23.7, -PI / 2, 0, s * PI / 2)); } for (let k = 0; k < 5; k++) { rod(B, 'metal', V(s * 1.42, DECK + .62, -24.3 + k * .24), V(s * 1.42, DECK + .74, -24.32 + k * .24), .008, STEEL); } B.add('brass', new T.TorusGeometry(.13, .014, 6, 20), M4(s * 1.34, DECK + .4, -23.1, 0, PI / 2), OCHRE); }
    B.add('paint', boxG(.42, .5, .55), M4(.62, DECK + .25, -24.45), '#3a423c');
    const levers = [0, 1, 2, 3].map(n => { const g = new T.Group(), bb = bag(); g.position.set(.49 + n * .088, DECK + .5, -24.45); rod(bb, 'metal', V(0, 0, 0), V(0, .24, 0), .009, STEEL); bb.add('paint', cylG(.024, .024, .06, 10), M4(0, .25, 0, 0, 0, PI / 2), n % 3 ? '#e4dfc9' : '#a81f22'); bb.flush(g, mats, { keep: true }); G.add(g); return g; });
    B.add('paint', boxG(1.5, .07, .75), M4(0, 1.62, -22.6, .16), '#2c332f'); { const g = new T.PlaneGeometry(1.4, .47), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, lerp(1280 / 2048, 1, u.getX(i)), lerp(0, .25, u.getY(i))); B.add('dials', g, M4(0, 1.58, -22.6, PI / 2 + .16)); }
    { const g = new T.PlaneGeometry(1.15, .62), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, lerp(0, .5, u.getX(i)), lerp(0, .25, u.getY(i))); B.add('dials', g, M4(-2.35, DECK + .8, -20.9, -PI / 2, 0, PI / 2), '#e8e4d6'); B.add('paint', boxG(.74, .05, 1.3), M4(-2.35, DECK + .765, -20.9), '#6b5a3e'); rod(B, 'paint', V(-2.1, DECK, -20.4), V(-2.1, DECK + .75, -20.4), .03, RIB); rod(B, 'paint', V(-2.1, DECK, -21.4), V(-2.1, DECK + .75, -21.4), .03, RIB); }   // the navigator's chart table
    // the engineer's board on the right
    B.add('paint', boxG(.18, 1.3, 1.7), M4(2.85, DECK + 1.2, -20.7), '#3a423c'); [[12, -.55, .3], [13, -.18, .3], [15, .19, .3], [10, .56, .3], [8, -.55, -.1], [9, -.18, -.1], [11, .19, -.1], [19, .56, -.1]].forEach(([i, z, y]) => dialAt(i, 2.75, DECK + 1.25 + y, -20.7 + z, .15, 0, -PI / 2, { 12: () => 17, 13: () => 16.4, 15: () => 84, 10: () => 78, 8: () => st.energy * 100, 9: () => st.energy * 97, 11: () => 81, 19: () => 6 }[i]));
    B.add('paint', boxG(.55, .8, .7), M4(-2.55, DECK + 1.55, -19.7), '#3b3f3b'); for (let k = 0; k < 6; k++) B.add('brass', cylG(.035, .035, .05, 10), M4(-2.26, DECK + 1.35 + (k % 2) * .3, -19.95 + (k >> 1) * .24, 0, 0, PI / 2), OCHRE);   // radio
    const pad = (w, h, d) => { const s = new T.Shape(), r = .05, x = w / 2 - .03, y = h / 2 - .03; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); const g = new T.ExtrudeGeometry(s, { depth: d - .06, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3, curveSegments: 4 }); g.translate(0, 0, -(d - .06) / 2); return g; };
    for (const x of [-.65, .65]) for (const z of [-22.9, -22.3]) rod(B, 'paint', V(x, 1.64, z), V(x, hull(z)[2] + (hull(z)[1] - .05) * Math.pow(1 - (Math.abs(x) / hull(z)[0]) ** 2.4, 1 / 2.4), z), .022, RIB);
    function seat(x, y, z, ry, col = '#4a3a28') { const m = M4(x, y, z, 0, ry), a = (mt, g, q, c) => B.add(mt, g, m.clone().multiply(q), c); a('rubber', pad(.54, .52, .12), M4(0, -.065, 0, PI / 2), col); for (const q of [.14, .4, .66]) a('rubber', pad(.54, .25, .12), M4(0, q, .27 + q * .12, .12), col); a('rubber', pad(.32, .2, .1), M4(0, .93, .385, .12), col); a('paint', boxG(.5, .8, .03), M4(0, .42, .4, .12), RIB); a('paint', boxG(.5, .05, .5), M4(0, -.16, 0), RIB); a('metal', cylG(.07, .12, y - .16 - DECK, 10), M4(0, (DECK - y - .16) / 2, 0), STEEL); for (const s of [-1, 1]) { a('paint', boxG(.06, .05, .42), M4(s * .32, .22, .06), RIB); a('paint', boxG(.04, .3, .05), M4(s * .32, .08, .22), RIB); a('lining', boxG(.05, .8, .02), M4(s * .13, .45, .235, -.12), '#9c8f6c'); } }
    seat(0, -.45, -23.9, 0); seat(-1.45, -.6, -20.9, PI / 2); seat(1.75, -.6, -20.7, -PI / 2);
    // the wheel, moving with the controls
    const yoke = new T.Group(); { const bb = bag(); bb.add('rubber', new T.TorusGeometry(.17, .017, 7, 22, PI * 1.36), M4(0, 0, 0, 0, 0, -PI * .18 + PI), '#1c1d1c'); bb.add('metal', boxG(.3, .03, .02), M4(0, 0, 0), STEEL); bb.add('metal', cylG(.045, .045, .05, 12), M4(0, 0, 0, PI / 2), '#d5521f'); const ax = bag(); rod(ax, 'metal', V(0, 0, 0), V(0, -.03, -.5), .022, STEEL); const w = new T.Group(); bb.flush(w, mats, { keep: true }); ax.flush(yoke, mats, { keep: true }); yoke.add(w); yoke.userData.w = w; } yoke.position.set(0, -.27, -24.42); yoke.rotation.x = -.1; G.add(yoke);
    for (const s of [-1, 1]) { B.add('tread', boxG(.13, .2, .03), M4(s * .2, DECK + .22, -24.95, -.5), STEEL); rod(B, 'metal', V(s * .2, DECK, -25.05), V(s * .2, DECK + .2, -24.97), .015, STEEL); }
    for (const s of [-1, 1]) { B.add('paint', cylG(.1, .1, .55, 12), M4(s * 2.75, DECK + .3, -22.3), '#7f8a5b'); B.add('paint', new T.SphereGeometry(.1, 12, 6), M4(s * 2.75, DECK + .575, -22.3), '#7f8a5b'); pipe(B, 'rubber', [[s * 2.75, DECK + .65, -22.3], [s * 2.7, DECK + .95, -22.8], [s * 1.7, DECK + .72, -23.4]], .018, '#2a2c2b'); }

    // ---------- the cell room: two glass columns, their coils, the conduits that leave them
    const cond = bag(), hollow = (pts, r) => { cond.add('energyLine', new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', .1), pts.length * 9, r * .55, 8)); pipe(B, 'glass', pts, r); };
    for (const s of [-1, 1]) {
      const x = s * 1.95, z = -14.4, y0 = FLOOR, h = 3.1; B.add('paint', cylG(1, 1.12, .55, 24), M4(x, y0 + .275, z), '#4a544d'); B.add('metal', cylG(.96, .96, .1, 24), M4(x, y0 + .6, z), STEEL); B.add('paint', cylG(1.02, .92, .45, 24), M4(x, y0 + .62 + h + .2, z), '#4a544d');
      cond.add('energyCore', cylG(.55, .55, h, 28, true), M4(x, y0 + .62 + h / 2, z)); cond.add('energyCore', cylG(.2, .2, h, 14, true), M4(x, y0 + .62 + h / 2, z)); B.add('glass', cylG(.78, .78, h, 32, true), M4(x, y0 + .62 + h / 2, z));
      for (let k = 0; k < 7; k++) B.add('brass', new T.TorusGeometry(.83, k % 3 ? .035 : .075, 8, 32), M4(x, y0 + .8 + k * (h - .3) / 6, z, PI / 2), k % 3 ? COPPER : '#8f6a33'); for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; rod(B, 'metal', V(x + Math.cos(a) * .93, y0 + .55, z + Math.sin(a) * .93), V(x + Math.cos(a) * .93, y0 + .75 + h, z + Math.sin(a) * .93), .04, STEEL); }
      for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; B.add('brass', cylG(.05, .05, .09, 6), M4(x + Math.cos(a) * .95, y0 + .6, z + Math.sin(a) * .95), OCHRE); }
      // conduits: aft along the bay's ceiling, out through the wing
      const c = q => pod(q, s * .42, .62), a = c(-14.4), b = c(-9.6), d = c(-3.4), e = c(5.8); hollow([[x, 1.95, z], [a.x, a.y - .1, -13], [b.x, b.y, -10], [d.x, d.y, -3.4], [e.x, e.y, 5.8]], .085);
      hollow([[d.x + s * .02, d.y - .05, -3.3], [s * 3, 1.75, -2.6], [s * 3.9, 1.2, -2.55], [s * 8, 1.32, -2.55], [s * 12, 1.4, -2.55]], .075);
      // switchgear along the walls
      for (const [zz, w] of [[-17.3, 1.3], [-11.7, 1.5]]) { B.add('paint', boxG(.45, 1.9, w), M4(s * 3.05, FLOOR + 1.0, zz), '#55605a'); const n = Math.floor(w / .42); for (let k = 0; k < n; k++) dialAt([8, 11, 10, 9][k % 4], s * 2.815, FLOOR + 1.6, zz + (k - (n - 1) / 2) * .4, .15, 0, -s * PI / 2, () => 74 + k * 6); for (let k = 0; k < n * 2; k++) { B.add('paint', boxG(.04, .16, .1), M4(s * 2.81, FLOOR + 1.15, zz + (k - n + .5) * .2), k % 3 ? '#1f2321' : RED); rod(B, 'metal', V(s * 2.8, FLOOR + 1.15, zz + (k - n + .5) * .2), V(s * 2.7, FLOOR + 1.22, zz + (k - n + .5) * .2), .01, STEEL); } B.add('lamp', new T.SphereGeometry(.03, 8, 5), M4(s * 2.82, FLOOR + 1.84, zz)); for (let k = 0; k < 4; k++) B.add('metal', boxG(.02, .03, w * .8), M4(s * 2.82, FLOOR + .3 + k * .12, zz), '#2f3634'); }
      for (let k = 0; k < 3; k++) pipe(B, k === 1 ? 'brass' : 'paint', [[s * (2.55 + k * .16), FLOOR + .1, -16.4 + k * .1], [s * (2.75 + k * .14), FLOOR + 2.4 + k * .1, -16.4 + k * .1], [s * (2.5 - k * .1), FLOOR + 3.5 + k * .12, -14], [s * (2.5 - k * .1), FLOOR + 3.5 + k * .12, -10.2]], .045 + (k === 0) * .025, [RED, COPPER, '#6c7a80'][k]);
      B.add('brass', new T.TorusGeometry(.17, .02, 6, 20), M4(s * 2.45, FLOOR + 1.35, -16.35, 0, PI / 2), RED); for (let k = 0; k < 3; k++) B.add('brass', boxG(.02, .34, .02), M4(s * 2.45, FLOOR + 1.35, -16.35, k * PI / 3), RED);
      B.add('paint', cylG(.28, .28, .7, 16), M4(s * .95, FLOOR + .3, -17.6, PI / 2, 0, 0), '#5b6c72'); B.add('metal', cylG(.12, .12, .4, 12), M4(s * .95, FLOOR + .3, -17.05, PI / 2), STEEL); pipe(B, 'brass', [[s * .95, FLOOR + .55, -17.6], [s * 1.05, FLOOR + .8, -17.2], [s * 1.5, FLOOR + .45, -15.5]], .04, COPPER);
    }
    // the Tesseract's cradle between the columns: four claws on a drum. The cube, and what is left when it has gone: bent claws and a hole
    // burnt through the floor and the hull, with the ice below it
    const cube = new T.Group(), burnt = new T.Group(); { const z = -14.4, y = FLOOR; B.add('paint', cylG(.42, .55, .5, 20), M4(0, y + .25, z), '#4a544d'); B.add('metal', cylG(.36, .4, .4, 20), M4(0, y + .7, z), STEEL); for (const k of [.52, .92]) B.add('brass', new T.TorusGeometry(.41, .03, 6, 26), M4(0, y + k, z, PI / 2), COPPER);
      for (const s of [-1, 1]) hollow([[s * .3, y + .75, z], [s * .62, y + .62, z], [s * .95, y + .5, z]], .06);
      const claws = (G2, open) => { const bb = bag(); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, o = open ? [.5, .85, .6, 1.1][k] : 0, at = (r, h) => V(Math.cos(a) * r, y + h, z + Math.sin(a) * r); pipe(bb, 'metal', [at(.3, .88), at(.36 + o * .1, 1.08), at(.3 + o * .3, 1.32), at(.15 + o * .55, 1.46 - o * .1)], .035, open ? '#3d3a38' : STEEL); } bb.flush(G2, mats, { keep: true }); G2.userData.keep = true; G.add(G2); };
      claws(cube, false); claws(burnt, true); const c = new T.Mesh(boxG(.17, .17, .17), new T.MeshStandardMaterial({ color: '#0a2a55', emissive: C('#5fb4ff'), emissiveIntensity: 2.6 })); c.position.set(0, y + 1.2, z); c.rotation.set(.6, .7, 0); c.userData.keep = c.userData.noContact = true; cube.add(c);
      const cb = bag(); cb.add('energyCore', new T.SphereGeometry(.34, 20, 14), M4(0, y + 1.2, z)); cb.flush(cube, mats, { keep: true });
      const hb = bag(), n = 48, edge = k => HR * (.68 + .1 * Math.sin(k * 2.1) + .07 * Math.sin(k * 5.3 + 1) + .05 * Math.sin(k * 11)), rim = (k, q, h) => { const a = k / n * 2 * PI, r = edge(a) * q; return V(Math.cos(a) * r, y + h, HZ + Math.sin(a) * r); };
      hb.add('tread', sheet(n, 1, (i, j) => { if (!j) return rim(i, 1, .004); const a = i / n * 2 * PI, d = HR / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return V(Math.cos(a) * d, y, HZ + Math.sin(a) * d); }, { flip: false, uv: q => [q.x / 1.2, q.z / 1.2], col: (q, i, j) => C(j ? '#7f8580' : '#0c0c0d') }));
      hb.add('lining', sheet(n, 4, (i, j) => rim(i, 1 + .06 * Math.sin(j * 3 + i), -j * .36), { col: (q, i, j) => C(['#1b1a1a', '#26262a', '#1a1a1c', '#2b2c30', '#1b1c1f'][j]) })); hb.add('ice', sheet(n, 1, (i, j) => rim(i, j, -1.45), { flip: true })); hb.flush(burnt, mats, { keep: true });
      const gb = bag(); gb.add('energyLine', new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: n }, (_, k) => rim(k, 1.01, -.02)), true), 88, .016, 6, true)); gb.add('energyLine', new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: n }, (_, k) => rim(k, 1.05, -1.42)), true), 88, .02, 6, true)); gb.flush(burnt, mats, { keep: true });
      const plate = bag(); plate.add('tread', sheet(1, 1, (i, j) => V((i ? 1 : -1) * HR, y, HZ + (j ? HR : -HR)), { flip: true, uv: q => [q.x / 1.2, q.z / 1.2] }), null, '#7f8580'); plate.flush(cube, mats, { keep: true }); }
    // ---------- the cargo bay: two Parasits on cradles either side of the walkway, a hoist on a rail
    B.add('metal', boxG(.18, .24, 16), M4(0, 2.62, -1.9), '#6f7679'); B.add('metal', boxG(.32, .04, 16), M4(0, 2.5, -1.9), '#6f7679'); B.add('paint', boxG(.55, .36, .8), M4(0, 2.28, 4.1), OCHRE); B.add('paint', cylG(.17, .17, .7, 14), M4(0, 2.22, 4.1, 0, 0, PI / 2), '#434a47'); for (const s of [-1, 1]) rod(B, 'metal', V(s * .07, 2.1, 4.1), V(s * .07, 1.35, 4.1), .012, STEEL); B.add('metal', boxG(.22, .24, .12), M4(0, 1.3, 4.1), OCHRE); B.add('metal', new T.TorusGeometry(.1, .025, 6, 14, PI * 1.5), M4(0, 1.09, 4.1, 0, 0, PI * .75), STEEL);
    for (const s of [-1, 1]) {
      const X0 = s * 1.98, Y0 = -.42, m = M4(X0, Y0, -2.1); bomb(B, m, { name: s < 0 ? 0 : 1 }); blades(B, m, 1);
      for (const z of [-4.3, -.6]) { const r = z < -3 ? .98 : .85; B.add('paint', boxG(1.9, .22, .34), M4(X0, FLOOR + .13, z), OCHRE); for (const q of [-1, 1]) { B.add('paint', boxG(.14, .72, .3), M4(X0 + q * .72, FLOOR + .5, z, 0, 0, q * -.35), OCHRE); B.add('rubber', boxG(.1, .42, .32), M4(X0 + q * r * .82, Y0 - r * .56, z, 0, 0, q * -.95), '#1d1f1f'); }
        pipe(B, 'rubber', Array.from({ length: 9 }, (_, k) => { const a = -.35 + k / 8 * (PI + .7); return [X0 + Math.cos(a) * (r + .04), Y0 + Math.sin(a) * (r + .04), z]; }), .03, '#8d8058', 5); }
      B.add('metal', boxG(.09, .07, 11), M4(X0 - .55, FLOOR + .035, -2.4), '#565c5e'); B.add('metal', boxG(.09, .07, 11), M4(X0 + .55, FLOOR + .035, -2.4), '#565c5e');
      // overhead shackles, and the bay's own fittings along the walls
      for (const z of [-3.6, -.9]) { rod(B, 'metal', V(X0, 2.75, z), V(X0, Y0 + 1.05, z), .035, STEEL); B.add('paint', boxG(.22, .16, .4), M4(X0, Y0 + 1.1, z), '#a81f22'); }
      B.add('paint', boxG(.5, 1.7, 1.1), M4(s * 3.1, FLOOR + .9, -8.9), '#55605a'); for (let k = 0; k < 3; k++) B.add('metal', boxG(.02, .03, .8), M4(s * 2.84, FLOOR + 1.45 + k * .09, -8.9), '#2f3634'); B.add('metal', boxG(.03, .16, .03), M4(s * 2.83, FLOOR + .95, -8.6), STEEL);
      for (let k = 0; k < 3; k++) { const y = FLOOR + .24 + k * .46; B.add('paint', cylG(.18, .18, 1.5, 14), M4(s * 3.05, y, 5.9, PI / 2), '#7f8a5b'); B.add('paint', new T.SphereGeometry(.18, 14, 7), M4(s * 3.05, y, 5.15), '#7f8a5b'); B.add('paint', boxG(.46, .05, 1.5), M4(s * 3.05, y - .21, 5.9), RIB); }
      for (const z of [-9.4, -6.2, 1.1, 3, 6.4]) B.add('metal', new T.TorusGeometry(.06, .013, 5, 12), M4(s * .95, FLOOR + .05, z, 0, PI / 2), STEEL);
    }
    B.add('tread', boxG(.08, .015, 16), M4(-.82, FLOOR + .012, -1.4), OCHRE); B.add('tread', boxG(.08, .015, 16), M4(.82, FLOOR + .012, -1.4), OCHRE);

    // ---------- the wing galleries: a grating between two spars, tanks ahead, an engine behind
    for (const s of [-1, 1]) {
      // the inside of the wing's own skin, as far out as the galleries look
      B.add('lining', sheet(40, 24, (i, j) => { const x = s * lerp(3.1, 15, j / 24), k = i - 20, c = HINGE * (1 - Math.cos(Math.abs(k) / 20 * PI / 2)), q = wing(x, c, k > 0); q.y += (k > 0 ? -.13 : .13) * Math.min(1, c * 12); q.z += .3 * (1 - c); return q; }, { uv: q => [q.x / 3, q.z / 3] }), null, '#565e52'); B.add('lining', sheet(1, 24, (i, j) => { const q = wing(s * lerp(3.1, 15, j / 24), HINGE - .006, i); q.y += i ? -.06 : .06; return q; }), null, '#464d43'); B.add('lining', sheet(1, 20, (i, j) => { const q = wing(s * 15, HINGE * j / 20, i); q.y += i ? -.06 : .06; return q; }), null, '#464d43');
      const g0 = 3.55, g1 = 12, len = g1 - g0, mid = s * (g0 + g1) / 2; B.add('tread', boxG(len, .05, 2.1), M4(mid, WALK - .03, -1.9), '#6f7570'); const top = x => { const [le, te] = plan(x); return Math.min(wing(x, (-3.05 - le) / (te - le), 1).y, wing(x, (-.72 - le) / (te - le), 1).y) - .3; };
      B.add('lining', sheet(8, 3, (i, j) => { const x = s * lerp(g0, g1, i / 8), z = lerp(-3.02, -.78, j / 3), [le, te] = plan(Math.abs(x)); return V(x, wing(x, (z - le) / (te - le), 1).y - .22, z); }), null, CREAM);
      for (let k = 0; k < 4; k++) B.add('tread', boxG(.3, .05, 1.3), M4(s * (g0 - .2 - k * .27), WALK - .22 * (k + 1), -1.9), '#8f948f');
      for (const [z, eng] of [[-3, 0], [-.8, 1]]) {   // spars with lightening holes; the rear one is cut away at the engine
        const sh = new T.Shape(); sh.moveTo(g0, WALK - .1); sh.lineTo(g1, WALK - .1); for (let k = 8; k >= 0; k--) { const x = lerp(g0, g1, k / 8); sh.lineTo(x, top(x) + .05); } sh.closePath();
        for (let x = 4.35; x < 11.8; x += .98) { if (eng && x > 5.9 && x < 9) continue; for (const [y, r] of [[-.25, .33], [.75, .36]]) { const h = new T.Path(); h.absarc(x, y, r, 0, 2 * PI, true); sh.holes.push(h); } if (top(x) > 2) { const h = new T.Path(); h.absarc(x, 1.62, .24, 0, 2 * PI, true); sh.holes.push(h); } }
        if (eng) { const h = new T.Path(); h.moveTo(6.15, -.7); h.lineTo(8.65, -.7); h.lineTo(8.65, 1.75); h.lineTo(6.15, 1.75); h.closePath(); sh.holes.push(h); for (const [x, y, w, hh] of [[6.15, .52, .12, 2.6], [8.65, .52, .12, 2.6], [7.4, -.72, 2.6, .12], [7.4, 1.78, 2.6, .12]]) B.add('paint', boxG(w, hh, .2), M4(s * x, y, z), OCHRE); rod(B, 'paint', V(s * 6.2, 0, z - .05), V(s * 8.6, 0, z - .05), .025, OCHRE); }
        const g = new T.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false, curveSegments: 10 }); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 3, u.getY(i) / 3); } B.add('lining', g, M4(0, 0, z - .025, 0, 0, 0, s, 1, 1), '#8f927c');
        for (let x = 3.9; x < 12; x += 1.96) B.add('paint', boxG(.09, top(x) - WALK + .1, .14), M4(s * x, (top(x) + WALK) / 2, z), RIB);
      }
      for (let k = 0; k < 4; k++) { const x = s * (5.35 + k * 1.95); B.add('paint', cylG(.72, .72, 1.75, 20), M4(x, .35, -4.2, 0, 0, PI / 2), '#7c8a72'); for (const q of [-.6, .6]) B.add('paint', new T.TorusGeometry(.735, .03, 5, 24), M4(x + q, .35, -4.2, 0, PI / 2), RIB); }   // tanks
      for (let k = 0; k < 4; k++) rod(B, k === 2 ? 'brass' : 'paint', V(s * g0, WALK + .25 + k * .13, -2.86), V(s * g1, WALK + .25 + k * .13, -2.86), .03 + (k === 0) * .02, [RED, '#6c7a80', COPPER, OCHRE][k]);
      for (const x of [5, 7.4, 9.8, 11.6]) lamp(s * x, top(x) - .08, -1.55); rod(B, 'paint', V(s * g0, WALK + 1, -1), V(s * 6, WALK + 1, -1), .022, OCHRE); rod(B, 'paint', V(s * 8.8, WALK + 1, -1), V(s * g1, WALK + 1, -1), .022, OCHRE);
      B.add('lining', boxG(.06, 3.6, 2.3), M4(s * (g1 + .02), .8, -1.9), '#8b8d7b'); B.add('paint', cylG(.55, .55, .08, 22), M4(s * (g1 - .04), .3, -1.9, 0, 0, PI / 2), '#5b645c'); B.add('brass', new T.TorusGeometry(.2, .02, 6, 20), M4(s * (g1 - .12), .3, -1.9, 0, PI / 2), RED);
      // the engine: a jet, its compressor facing forward, a ring of burners, the tailpipe running aft to the nozzle outside
      const ex = s * JET, ey = engineY(JET) - .1, at = (z, r = 0, a = 0) => M4(ex + Math.cos(a) * r, ey + Math.sin(a) * r, z, PI / 2), drum = (z0, z1, r0, r1, mt, c) => B.add(mt, cylG(r1, r0, z1 - z0, 30), at((z0 + z1) / 2), c);
      drum(-.55, .1, .86, .9, 'metal', '#8b9194'); drum(.1, 1.15, .9, .62, 'metal', '#7c8386'); drum(1.15, 3.4, .5, .5, 'metal', '#5d6466'); drum(3.4, 4.2, .82, .92, 'metal', '#7a5236'); drum(4.2, plan(JET)[1] - 5, .92, 1.05, 'metal', '#6a5a50');
      B.add('rubber', new T.CircleGeometry(.8, 30), M4(ex, ey, -.56, 0, PI), '#101314'); B.add('metal', new T.SphereGeometry(.26, 16, 10), M4(ex, ey, -.58, 0, 0, 0, 1, 1, 1.4), '#a4a9ab'); for (let k = 0; k < 22; k++) B.add('metal', boxG(.13, .5, .02), M4(ex, ey, -.62, 0, 0, k / 22 * 2 * PI).multiply(M4(0, .52, 0, 0, .7)), '#9aa0a2'); B.add('metal', new T.TorusGeometry(.86, .05, 8, 36), M4(ex, ey, -.55), '#a81f22');
      for (const [z, r] of [[.1, .92], [1.15, .72], [3.4, .86], [4.2, .95]]) { B.add('metal', new T.TorusGeometry(r, .04, 6, 34), M4(ex, ey, z), STEEL); for (let k = 0; k < 18; k++) B.add('metal', cylG(.022, .022, .11, 6), at(z, r + .03, k / 18 * 2 * PI), '#3d4244'); }
      for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI + .2; B.add('metal', cylG(.2, .17, 1.9, 14), at(2.3, .68, a), '#8d7a68'); B.add('metal', new T.SphereGeometry(.17, 12, 7), at(1.36, .68, a), '#8d9293'); rod(B, 'brass', V(ex + Math.cos(a) * .92, ey + Math.sin(a) * .92, 1.05), V(ex + Math.cos(a) * .8, ey + Math.sin(a) * .8, 1.45), .016, COPPER, 5); } B.add('brass', new T.TorusGeometry(.93, .025, 6, 36), M4(ex, ey, 1.05), COPPER);
    }

    cond.flush(G, mats, { keep: true }); G.traverse(o => { if (/^energy/.test(o.name)) { o.renderOrder = 4; o.castShadow = o.receiveShadow = false; } }); G.add(cube, burnt);
    for (const [x, c] of [[-81.6, '#ff3a26'], [81.6, '#37ff7a']]) { const q = wing(x, .3, 1), m = new T.Mesh(new T.SphereGeometry(.2, 10, 8), new T.MeshStandardMaterial({ color: '#000', emissive: C(c), emissiveIntensity: 3 })); m.position.copy(q); m.userData.keep = m.userData.noContact = true; G.add(m); }
    const fixed = B.flush(G, mats, { keep: true });

    // the needles, one draw for all of them
    const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.Float32BufferAttribute([-.045, -.2, 0, .045, -.2, 0, .03, .1, 0, -.03, .1, 0, 0, .84, 0], 3)); ng.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); ng.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
    const needle = new T.InstancedMesh(ng, new T.MeshStandardMaterial({ color: '#f3ecd2', emissive: C('#ffe9b8'), emissiveIntensity: .7, side: T.DoubleSide }), needles.length); needle.frustumCulled = false; needle.userData.keep = needle.userData.noContact = true; G.add(needle);

    // ---------- where people and things go
    const slot = (x, y, z, ry = 0) => { const o = new T.Object3D(); o.position.set(x, y, z); o.rotation.y = ry; G.add(o); return o; };
    const slots = { pilot: slot(0, -.45, -23.9), navigator: slot(-1.45, -.6, -20.9, PI / 2), engineer: slot(1.75, -.6, -20.7, -PI / 2), bay: slot(0, FLOOR, 3.4), gallery: slot(5.4, WALK, -1.9, -PI / 2) };
    // where to look from. In a cabin the camera stands where a person could.
    const cams = {
      pilot: { p: [.62, .66, -22.75], t: [-.05, -.02, -25.6], fov: 74, about: 'Over the pilot\'s shoulder, past the panel and out through the nose' },
      face: { p: [-1.05, .42, -25.9], t: [.1, -.02, -23.7], fov: 58, about: 'The pilot, from inside the nose' },
      cockpit: { p: [-1.5, .95, -20.2], t: [.25, -.12, -24.4], fov: 68, about: 'The flight deck from beside the bulkhead door' },
      panel: { p: [0, .3, -24.12], t: [0, -.32, -25.05], fov: 62, about: 'The main instruments' },
      stations: { p: [.75, .75, -23.1], t: [-.3, -.35, -19.6], fov: 72, about: 'Looking aft: chart table, engineer\'s board and the door to the cell room' },
      cells: { p: [.42, 1.05, -10.7], t: [-.06, -1.05, -13.7], fov: 72, about: 'The cell room: the Tesseract\'s cradle, and the way it left' },
      bay: { p: [.25, .85, 6.4], t: [-.05, -.5, -3], fov: 70, about: 'The cargo bay looking forward' },
      bayAft: { p: [.35, .35, -9.5], t: [-.5, -.5, -1], fov: 70, about: 'The cargo bay looking aft to the ramp' },
      gallery: { p: [3.75, .72, -1.95], t: [8.4, .3, -1.85], fov: 72, about: 'Along the right wing, between the spars' },
      engine: { p: [6.2, .75, -2.5], t: [7.55, .42, .5], fov: 72, about: 'The right-hand jet through the opening in the rear spar' },
    };

    // ---------- state
    const Q = new T.Quaternion(), mN = new T.Matrix4();
    const turn = (n, a) => moving[n].g.quaternion.copy(Q.setFromAxisAngle(moving[n].axis, a));
    function pose() {
      G.position.set(st.x, st.y, st.z); G.rotation.set(st.pitch * D2R, -st.heading * D2R, -st.bank * D2R);
      // + lowers a trailing edge. The outer surfaces work as elevons: together for pitch, against each other for roll.
      for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R', down = a => s < 0 ? a : a; turn('flap' + n, down(st.flap * 40 * D2R)); turn('elevIn' + n, down(clamp(-st.elevator * 24 - s * st.aileron * 10, -28, 28) * D2R)); turn('elevOut' + n, down(clamp(-st.elevator * 12 - s * -st.aileron * -24, -28, 28) * D2R)); turn('spoil' + n, -clamp(st.spoiler + Math.max(0, s * st.aileron - .3) * .8 + Math.max(0, s * st.rudder) * .8, 0, 1) * 55 * D2R); }
      turn('ramp', st.ramp * 24 * D2R);
      levers.forEach((g, n) => { g.rotation.x = lerp(.65, -.65, pwr(n >> 1)); }); yoke.userData.w.rotation.z = -st.aileron * 1.2; yoke.position.z = -24.38 + st.elevator * .1;
      U.e.value = Math.max(0, st.energy); glowLight.intensity = .85 * st.energy + .25; cube.visible = st.tesseract > 0; burnt.visible = !cube.visible; mats.jet.emissiveIntensity = .15 + 2.6 * (pwr(0) + pwr(1)) / 2; for (const l of bulbs) l.intensity = l.userData.k * st.lights; mats.lamp.emissiveIntensity = 2.4 * st.lights;
      needles.forEach((n, k) => { mN.copy(n.m).multiply(new T.Matrix4().makeRotationZ(dialAngle(n.i, n.val ? n.val() : 0))).scale(V(n.r, n.r, 1)); needle.setMatrixAt(k, mN); }); needle.instanceMatrix.needsUpdate = true;
      const u = horizon.geometry.attributes.uv, a = horizon.userData.uv, b = st.bank * D2R, c = Math.cos(b), s = Math.sin(b), lift = clamp(st.pitch, -25, 25) / 25 * .3;
      for (let i = 0; i < u.count; i++) { const x = (a[i * 2] - .5) * .66, y = (a[i * 2 + 1] - .5) * .66, rx = x * c - y * s, ry = x * s + y * c; u.setXY(i, (1152 + rx * 256) / 2048, 1 - (896 - (ry + lift) * 256) / 1024); } u.needsUpdate = true;
      G.updateMatrixWorld(true);
    }
    let last = 0;
    const craft = {
      group: G, state: st, slots, cams, parts: { props, moving, fixed, mats },
      set(o) { Object.assign(st, o); pose(); return craft; },
      update(t) { const dt = clamp(t - last, 0, .1); last = t; U.t.value = t;
        for (const p of props) { const k = clamp(st.boost, 0, 1), fast = k > .12; p.a += p.dir * dt * (fast ? 1.6 + k * 1.4 : k * 40); p.bl.visible = !fast; p.disc.visible = fast; p.bl.rotation.z = p.disc.rotation.z = p.a; p.disc.material.opacity = .7 + .3 * k; }   // a turning propeller is a disc that drifts slowly, so it never strobes
      },
      camera(name) { const c = cams[name]; G.updateMatrixWorld(true); return { p: V(...c.p).applyMatrix4(G.matrixWorld).toArray(), t: V(...c.t).applyMatrix4(G.matrixWorld).toArray(), fov: c.fov, up: V(0, 1, 0).applyQuaternion(G.getWorldQuaternion(new T.Quaternion())).toArray() }; },
      attach(name, o, { x = 0, y = 0, z = 0, ry = 0, scale = 1 } = {}) { const s = slots[name]; if (!s) throw new Error('no slot ' + name); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(scale); o.userData.keep = true; s.add(o); return () => s.remove(o); },
    };
    pose(); craft.update(0); S.add(G); return craft;
  }
  window.VALKYRIE = { build, parasit, wing, pod, plan, DIALS, SPAN: 165 };
})();
