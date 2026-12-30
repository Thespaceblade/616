// 616 | the Boreas: an experimental flying wing of the 1940s, inside and out. An original aircraft, not one from a film.
// Span 84 m, length 48 m, four buried engines driving pusher propellers through long shafts, twin canted fins, a glazed nose.
//
//   const craft = BOREAS.build(S, { energy: .7, ...state });      S: a K.ctx scene.   craft.group is already in it
//   craft.set({ ... })     any part of the state; what is left out stays as it was
//     x y z       metres, the centre of the aircraft                    altitude   metres, for the instruments only
//     heading     degrees, 0 = north (-z), 90 = east (+x)               pitch      degrees, nose up +
//     bank        degrees, right wing down +                            speed      km/h, for the instruments only
//     power       0 to 1, or [e1, e2, e3, e4] from the left wing tip    elevator aileron rudder   -1 to 1 (nose up, roll right, yaw right +)
//     flap spoiler ramp   0 to 1                                        energy     0 to 1.5: cells, conduits, leading-edge strips, wake
//     lights      0 to 1: the cabin lamps
//   craft.update(t)        t in seconds: propellers, needles and the slow drift of the energy. Nothing here flashes.
//   craft.cams             name -> { p, t, fov, about } in the aircraft's own metres
//   craft.camera(name)     the same shot in the scene's metres, wherever the aircraft is: { p, t, fov, up }
//   craft.slots            name -> Object3D that rides with the aircraft: pilot (hip point on the seat), navigator, engineer,
//                          bay (cargo floor), gallery. All face forward (-z).
//   craft.attach(name, object, { x, y, z, ry, scale })   puts a figure or a prop there and returns a function that takes it off
//   craft.state            the state as it stands
//
// Local axes: x to the right wing, y up, z aft; the nose is at z = -27.5. Hull, lining, glass and floors come from the same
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
  // half span, leading edge z, trailing edge z, height, thickness: a crescent, raised over the engines and drooped at the tips
  const plan = through([[0, -18.5, 16, 0, 5.6], [4, -17.4, 15.4, 0, 5.4], [10, -11.6, 13, .35, 4.5], [18, -3.6, 11, 1.3, 3.1], [27, 4.5, 12.6, 1.9, 1.9], [36, 12, 17.4, 1, 1], [42, 18.2, 20.6, -.7, .3]]);
  const half = c => 5 * (.2969 * Math.sqrt(c) - .126 * c - .3516 * c * c + .2843 * c ** 3 - .1036 * c ** 4);
  const wing = (x, c, top) => { const [le, te, y, t] = plan(Math.abs(x)), h = half(clamp(c, 0, 1)) * t; return V(x, y + (top ? 1.15 : -.85) * h, lerp(le, te, c)); };
  // the body: z, half width, half height, centre
  const hull = through([[-27.5, .9, .55, -.55], [-27, 1.5, .95, -.5], [-25.8, 2.35, 1.6, -.35], [-24, 3.05, 2.2, -.15], [-21.5, 3.65, 2.8, 0], [-18, 4, 3.2, .05], [-12, 4.2, 3.4, .1], [5, 4.2, 3.4, .1], [10, 3.8, 3, .35], [15, 2.6, 1.9, 1], [19, 1, .7, 1.6], [20.5, .25, .2, 1.75]]);
  const EX = 2 / 2.4, pw = v => Math.sign(v) * Math.abs(v) ** EX;
  const pod = (z, a, inset = 0) => { const [w, h, y] = hull(z); return V((w - inset) * pw(Math.sin(a)), y + (h - inset) * pw(Math.cos(a)), z); };   // a: from the top, clockwise seen from behind
  const HINGE = .78, FLOOR = -2, DECK = -1.15, WALK = -.9, FWD = -19, MID = -10, AFT = 13, RAMP = 7;
  const SURF = [['flapL', -11.7, -9.3], ['flapR', 9.3, 11.7], ['elevInL', -27, -20.6], ['elevInR', 20.6, 27], ['elevOutL', -34, -27.3], ['elevOutR', 27.3, 34]];
  const ENG = [-13.7, -7.4, 7.4, 13.7], engineY = x => plan(Math.abs(x))[2] + .45;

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
  const DIALS = [['ALTITUDE', 'm x 100', 0, 60, 10], ['AIRSPEED', 'km/h', 0, 800, 100], ['HEADING', 'deg', 0, 360, 30], ['CLIMB', 'm/s', -30, 30, 10], ['ENGINE 1', 'rpm x 100', 0, 30, 5], ['ENGINE 2', 'rpm x 100', 0, 30, 5], ['ENGINE 3', 'rpm x 100', 0, 30, 5], ['ENGINE 4', 'rpm x 100', 0, 30, 5],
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
      if (/ENGINE|OIL|COOL|CELL/.test(d[0])) { g.lineWidth = 7; g.strokeStyle = '#d2542a'; g.beginPath(); g.arc(cx, cy, 119, -PI / 2 - dialAngle(i, lerp(d[2], d[3], .87)), -PI / 2 - dialAngle(i, d[3])); g.stroke(); }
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
    ['CELL A', 'CELL B', 'STRIPS', 'CONDUIT L', 'CONDUIT R', 'DE-ICE', 'PUMPS', 'CABIN'].forEach((s, i) => { const x = 1280 + 96 * i + 48; g.fillText(s, x, 790); for (let k = 0; k < 4; k++) { g.fillStyle = '#0d0f0d'; g.fillRect(x - 13, 818 + k * 50, 26, 34); g.fillStyle = (i + k) % 3 ? '#cfcab4' : '#c8562c'; g.fillRect(x - 6, 822 + k * 50 + (i * 7 + k * 5) % 3 * 6, 12, 13); g.fillStyle = '#d9d3ba'; } });
  })));
  const markMap = () => once('marks', () => tex(cv(1024, 512, (g) => {
    g.clearRect(0, 0, 1024, 512); g.fillStyle = '#1f2a33'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 200px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'; g.fillText('B-07', 330, 130); g.font = '700 104px "Arial Narrow", Arial, sans-serif'; g.fillText('BOREAS', 330, 330); g.font = '600 50px "Arial Narrow", Arial, sans-serif'; g.fillText('POLAR SURVEY FLIGHT', 330, 430);
    // the badge: a wind rose, its north point long
    g.translate(840, 256); g.fillStyle = '#1f2a33'; g.beginPath(); g.arc(0, 0, 168, 0, 7); g.fill(); g.strokeStyle = '#e8b04a'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 150, 0, 7); g.stroke();
    for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * PI / 4); const l = k === 0 ? 140 : k % 2 ? 66 : 104, w = k % 2 ? 13 : 24; g.fillStyle = k === 0 ? '#e2622a' : '#efe9d6'; g.beginPath(); g.moveTo(0, -l); g.lineTo(w, -w); g.lineTo(0, 0); g.fill(); g.fillStyle = k === 0 ? '#b8451a' : '#c3bca4'; g.beginPath(); g.moveTo(0, -l); g.lineTo(-w, -w); g.lineTo(0, 0); g.fill(); g.restore(); }
  })));
  const crateMap = () => once('crate', () => tex(cv(512, 512, (g, w) => {
    const R = rng(5); for (let i = 0; i < 6; i++) { const v = 150 + R() * 34; g.fillStyle = `rgb(${v + 32},${v + 4},${v - 40})`; g.fillRect(0, i * w / 6, w, w / 6 - 3); g.fillStyle = 'rgba(60,40,20,.8)'; g.fillRect(0, (i + 1) * w / 6 - 4, w, 4); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(70,46,22,${R() * .13})`; g.fillRect(R() * w, R() * w, 20 + R() * 120, 1 + R() * 2); }
    g.fillStyle = 'rgba(120,88,52,.95)'; g.fillRect(0, 0, 46, w); g.fillRect(w - 46, 0, 46, w); g.fillStyle = 'rgba(28,26,24,.85)'; g.textAlign = 'center'; g.font = '800 64px "Arial Narrow", Arial, sans-serif'; g.fillText('BOREAS', w / 2, 210); g.font = '700 40px "Arial Narrow", Arial, sans-serif'; g.fillText('WEATHER STATION', w / 2, 276); g.fillText('NO. 7  THIS SIDE UP', w / 2, 330);
  })));

  // ---------- the energy: a slow drift of light, green through gold. One material per kind, all on the same two uniforms.
  const NOISE = 'float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}';
  function energyMat(kind, U) {
    const body = { core: `vec3 q=vec3(vP.x*2.2,vP.y*1.1-t*.35,vP.z*2.2);float a=n3(q+n3(q*1.7+t*.12)*1.6),f=smoothstep(.34,.0,abs(a-.5))*1.;float rim=1.-abs(dot(normalize(vN),normalize(vV)));k=(.35+1.5*f*f)*(1.-.55*rim);g=a;al=.35+.5*f;`,
      line: `float a=n3(vec3(vP*1.3)-vec3(t*.5,0.,t*.3));k=.55+.8*a;g=a;al=1.;`,
      strip: `float a=n3(vec3(vP.x*.35,t*.25,vP.z*.35));k=(.35+.9*a)*sin(clamp(vUv.y,0.,1.)*3.1416);g=a;al=.9*sin(clamp(vUv.y,0.,1.)*3.1416);`,
      wake: `float a=n3(vec3(vUv.x*9.-t*.5,vUv.y*2.,3.)),b=n3(vec3(vUv.x*26.-t*.9,vUv.y*.6,9.));float e=sin(vUv.y*3.1416);k=(.35+1.1*a*b)*1.1;g=.25+.75*vUv.y;al=e*pow(1.-vUv.x,1.6)*smoothstep(0.,.03,vUv.x)*(.18+.6*a*b);` }[kind];
    return new T.ShaderMaterial({ uniforms: { t: U.t, e: U.e }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: kind === 'wake' ? T.DoubleSide : T.FrontSide, fog: false,
      vertexShader: `varying vec3 vP,vN,vV;varying vec2 vUv;uniform float t;void main(){vP=position;vUv=uv;vec3 p=position;${kind === 'wake' ? 'p.y+=sin(uv.x*11.-t*.8+position.x)*uv.x*2.2;p.x+=sin(uv.x*7.-t*.6)*uv.x*1.6;' : ''}vec4 m=modelViewMatrix*vec4(p,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec3 vP,vN,vV;varying vec2 vUv;uniform float t,e;${NOISE}void main(){float k,g,al;${body}vec3 c=mix(vec3(.08,.95,.4),vec3(1.,.66,.14),smoothstep(.42,.75,g));gl_FragColor=vec4(c*k*${{ core: '.72', line: '.95', strip: '2.6', wake: '1.9' }[kind]}*e,al*min(e*1.4,1.));\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}` });
  }

  function build(S, opts = {}) {
    const G = new T.Group(); G.name = 'boreas'; G.rotation.order = 'YXZ'; G.userData.keep = true;
    const U = { t: { value: 0 }, e: { value: 1 } }, R = rng(907);
    const std = o => new T.MeshStandardMaterial({ vertexColors: true, ...o });
    const mats = {
      skin: std({ map: skinMap(), metalness: .72, roughness: .4 }), metal: std({ map: paintMap(), metalness: .75, roughness: .38 }),
      paint: std({ map: paintMap(), metalness: .08, roughness: .62, envMapIntensity: .3 }), lining: std({ map: paintMap(), metalness: .05, roughness: .72, envMapIntensity: .25, side: T.DoubleSide }),
      tread: std({ map: treadMap(), metalness: .35, roughness: .55, envMapIntensity: .3 }), rubber: std({ roughness: .85, metalness: 0, envMapIntensity: .3 }), crate: std({ map: crateMap(), roughness: .85, envMapIntensity: .3 }),
      brass: std({ metalness: .85, roughness: .32, envMapIntensity: .6 }), glass: new T.MeshStandardMaterial({ color: '#cfe4e6', transparent: true, opacity: .13, roughness: .04, metalness: 0, envMapIntensity: 1.3, depthWrite: false, side: T.DoubleSide }),
      dials: new T.MeshStandardMaterial({ map: dialMap(), emissiveMap: dialMap(), emissive: C('#fff3d6'), emissiveIntensity: .55, roughness: .5, vertexColors: true }),
      lamp: new T.MeshStandardMaterial({ color: '#000', emissive: C('#ffd9a0'), emissiveIntensity: 2.4 }), decal: new T.MeshStandardMaterial({ map: markMap(), transparent: true, roughness: .6, metalness: .1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
      energyCore: energyMat('core', U), energyLine: energyMat('line', U), energyStrip: energyMat('strip', U), energyWake: energyMat('wake', U),
    };
    const B = bag();                                                                  // everything that stands still
    const ALU = C('#bfc3c3'), ORANGE = C('#d5521f'), BOOT = C('#25282b'), DARK = C('#39423f'), CREAM = '#a7a893', RIB = '#66705f', STEEL = '#7d8385', OCHRE = '#b9822c', RED = '#a63a22', COPPER = '#b8683a';

    // ---------- the wing
    const xs = [3.1]; for (let x = 4; x < 42; x += x > 36 ? .75 : 1) xs.push(x); for (const [, a, b] of SURF) if (a > 0) xs.push(a, b); xs.push(36.98, 37.02, 42); xs.sort((a, b) => a - b);
    const X = xs.filter((x, i) => !i || x - xs[i - 1] > .02), CH = 20, cAt = k => HINGE * (1 - Math.cos(k / CH * PI / 2));
    const tint = (q, c) => c < .02 ? BOOT : Math.abs(q.x) > 37 ? ORANGE : ALU;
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
      wedge(P, u0, u1, n, HINGE + .012, colour).forEach(q => bb.add('skin', q, m, '#aeb2b2')); g.position.copy(a); bb.flush(g, mats, { keep: true }); parent.add(g); moving[name] = { g, axis: b.sub(a).normalize() };
    }
    const Wm = Object.assign((x, c, s) => wing(x, c, s), { flip: true });
    for (const sd of [-1, 1]) {
      const at = i => sd * X[i];
      B.add('skin', sheet(CH * 2, X.length - 1, (i, j) => { const k = i - CH; return wing(at(j), cAt(Math.abs(k)), k > 0); }, { col: (q, i) => tint(q, cAt(Math.abs(i - CH))), flip: sd < 0 }));
      B.add('rubber', sheet(1, X.length - 1, (i, j) => wing(at(j), HINGE, i), { flip: sd < 0 }), null, '#2b2e30');   // the rear spar, seen in the gaps
      const cuts = SURF.filter(s => s[1] * sd > 0).map(s => [Math.min(Math.abs(s[1]), Math.abs(s[2])), Math.max(Math.abs(s[1]), Math.abs(s[2]))]).sort((a, b) => a[0] - b[0]);
      let from = 3.1; for (const [a, b] of [...cuts, [42, 42]]) { const lim = a - (a < 42 ? .04 : 0), parts = from < 37 && lim > 37 ? [[from, 37], [37, lim]] : [[from, lim]]; for (const [p, r] of parts) if (r > p) wedge(Wm, sd * p, sd * r, Math.max(2, Math.ceil(r - p)), HINGE, q => p >= 37 ? ORANGE : ALU).forEach(g => B.add('skin', g, null, p >= 37 ? '#d5521f' : '#bfc3c3')); from = b + .04; }
    }
    for (const [n, a, b] of SURF) hinged(n, Wm, a, b, 6, () => C('#aab0b1'));
    // spoilers: plates lying in the upper skin
    for (const sd of [-1, 1]) { const x0 = sd * 21, x1 = sd * 26.6, a = wing(x0, .6, 1), g = new T.Group(), bb = bag(); g.position.copy(a);
      bb.add('skin', sheet(8, 2, (i, j) => wing(lerp(x0, x1, i / 8), lerp(.6, .69, j / 2), 1).add(V(0, .035, 0)).sub(a), { flip: sd > 0, col: () => C('#9aa1a3') })); bb.add('lining', sheet(8, 2, (i, j) => wing(lerp(x0, x1, i / 8), lerp(.6, .69, j / 2), 1).add(V(0, .02, 0)).sub(a)), null, RED);
      bb.flush(g, mats, { keep: true }); G.add(g); moving['spoil' + (sd < 0 ? 'L' : 'R')] = { g, axis: wing(x1, .6, 1).sub(a).normalize().multiplyScalar(sd) }; }
    // fins, canted inwards, standing on the wing
    for (const sd of [-1, 1]) {
      const bx = sd * 19, base = wing(bx, .5, 1), cant = .2, F = Object.assign((u, c, s) => { const ch = lerp(7, 3.4, u), t = lerp(.8, .3, u), h = half(clamp(c, 0, 1)) * t * (s ? 1 : -1), y = -.35 + u * 6.8; return V(bx - sd * y * Math.sin(cant) + h * Math.cos(cant), base.y + y * Math.cos(cant), base.z - 1.6 + u * 3.6 + c * ch); }, { flip: false });
      const n = 8, col = q => q.y > base.y + 5.2 ? ORANGE : ALU;
      B.add('skin', sheet(CH * 2, 14, (i, j) => { const k = i - CH, u = [0, .1, .2, .3, .4, .5, .6, .7, .795, .805, .85, .9, .94, .98, 1][j]; return F(u, cAt(Math.abs(k)), k > 0); }, { col, flip: false, uv: q => [q.y / 8, q.z / 8] }));
      B.add('rubber', sheet(1, 1, (i, j) => F(j, HINGE, i), {}), null, '#2b2e30'); B.add('skin', sheet(CH, 1, (i, j) => F(1, cAt(i), j), { flip: true }), null, '#d5521f');
      hinged('rudder' + (sd < 0 ? 'L' : 'R'), F, .06, .97, n, col); wedge(F, .972, 1, 1, HINGE, () => ORANGE).forEach(g => B.add('skin', g, null, '#d5521f'));
      B.add('decal', sheet(6, 6, (i, j) => F(lerp(.68, .3, j / 6), lerp(.16, .56, i / 6), sd > 0).add(V(sd * .03, 0, 0)), { flip: sd < 0, uv: (q, i, j) => { const k = sd > 0 ? 1 - i / 6 : i / 6; return [lerp(.655, .985, k), 1 - lerp(.17, .83, j / 6)]; } }));
    }
    // markings on the left upper surface and the right lower one
    const mark = (x0, x1, c0, c1, top, u0, u1, v0, v1, fl) => B.add('decal', sheet(16, 10, (i, j) => { const x = lerp(x0, x1, i / 16), z = lerp(c0, c1, j / 10), [le, te] = plan(Math.abs(x)); return wing(x, (z - le) / (te - le), top).add(V(0, top ? .03 : -.03, 0)); }, { flip: fl, uv: (q, i, j) => [lerp(u0, u1, i / 16), 1 - lerp(v0, v1, j / 10)] }));
    mark(-34, -22.4, 8.2, 13, 1, .02, .63, .02, .94, true); mark(22.4, 34, 13, 8.2, 0, .02, .63, .02, .94, true); mark(23.4, 27.4, 6.4, 10.4, 1, .655, .985, .17, .83, true);

    // ---------- engines: scoops in the leading edge, nacelles over the trailing edge, two propellers each, turning against each other
    const props = [];
    ENG.forEach((x, n) => {
      const [le, te] = plan(Math.abs(x)), y = engineY(x), z0 = le - .9, seg = 26, ell = (z, rx, ry) => (i) => { const a = i / seg * 2 * PI; return V(x + Math.cos(a) * rx, plan(Math.abs(x))[2] + .1 + Math.sin(a) * ry, z); };
      const outer = [[z0, 1.5, .72], [z0 - .1, 1.62, .82], [z0 + .1, 1.75, .93], [z0 + 1.2, 1.9, 1.08], [z0 + 3, 1.85, 1.05], [z0 + 5.4, 1.4, .7]], inner = [[z0, 1.5, .72], [z0 + .6, 1.42, .66], [z0 + 2, 1.5, .8]];
      B.add('skin', sheet(seg, outer.length - 1, (i, j) => ell(...outer[j])(i), { flip: true, col: (q, i, j) => j < 3 ? BOOT : ALU })); B.add('lining', sheet(seg, inner.length - 1, (i, j) => ell(...inner[j])(i)), null, '#2c3134');
      B.add('rubber', new T.CircleGeometry(1, 24), M4(x, plan(Math.abs(x))[2] + .1, z0 + 1.95, 0, PI, 0, 1.5, .8, 1), '#0c0e0f'); for (let k = -5; k <= 5; k++) B.add('metal', boxG(.05, 1.25 * Math.sqrt(1 - (k / 6.5) ** 2), .5), M4(x + k * .24, plan(Math.abs(x))[2] + .1, z0 + 1.1), '#6d7476');
      B.add('metal', new T.SphereGeometry(1, 14, 10), M4(x, plan(Math.abs(x))[2] + .1, z0 + 1, 0, 0, 0, .42, .3, .7), '#8b9092');
      const prof = [[te - 8, .05], [te - 7.2, .55], [te - 5.6, 1.02], [te - 3.6, 1.24], [te - 1.4, 1.2], [te + .5, 1.02], [te + 1.3, .86]].map(([z, r]) => new T.Vector2(r, z)), body = new T.LatheGeometry(prof, 28); body.rotateX(PI / 2);
      { const u = body.attributes.uv, p = body.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 8, -p.getY(i) / 8); } B.add('skin', body, M4(x, y, 0, 0, 0, 0, 1, -1, 1), '#aeb4b5');
      for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * PI; B.add('metal', boxG(.24, .03, .62), M4(x + Math.cos(a) * 1.13, y + Math.sin(a) * 1.13, te + .35, 0, 0, 0).multiply(new T.Matrix4().makeRotationZ(a - PI / 2)).multiply(new T.Matrix4().makeRotationX(-.32)), '#8a9092'); }
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) B.add('metal', cylG(.09, .11, .75, 8), M4(x + s * 1.1, y + .42 - k * .02, te - 3.6 + k * .85, PI / 2 - .25, 0, s * .4), '#4a3c34');
      B.add('rubber', cylG(.84, .84, .06, 24), M4(x, y, te + 1.3, PI / 2), '#1b1d1e');
      for (const k of [0, 1]) {
        const g = new T.Group(), bb = bag(), z = te + 1.62 + k * .72; g.position.set(x, y, z);
        bb.add('metal', k ? new T.LatheGeometry([[.6, -.3], [.58, 0], [.45, .5], [.24, .95], [.01, 1.15]].map(p => new T.Vector2(...p)), 20) : cylG(.62, .7, .62, 20), M4(0, 0, 0, PI / 2), k ? '#d5521f' : '#a9afb0');
        const bl = new T.Group(), b2 = bag();
        for (let i = 0; i < 3; i++) { const blade = sheet(2, 10, (a, j) => { const r = .5 + j / 10 * 2.15, w = .19 * Math.sin(PI * clamp(.2 + j / 10 * .72, 0, 1)) + .03, tw = lerp(.95, .3, j / 10) * (k ? -1 : 1), q = (a - 1) * w * 1.35; return V(q * Math.cos(tw), r, q * Math.sin(tw)); }, { col: q => q.y > 2.38 ? ORANGE : C('#3a3d3f') }); b2.add('lining', blade, M4(0, 0, 0, 0, 0, i * 2 * PI / 3)); }
        bb.flush(g, mats, { keep: true }); b2.flush(bl, mats, { keep: true }); g.add(bl);
        const disc = new T.Mesh(new T.CircleGeometry(2.68, 48), new T.MeshStandardMaterial({ map: propMap(), transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .5 })); disc.userData.keep = true; disc.userData.noContact = true; disc.scale.x = k ? -1 : 1; disc.renderOrder = 5; g.add(disc);
        G.add(g); props.push({ g, bl, disc, n, dir: k ? -1 : 1, a: n * .7 + k });
      }
    });

    // ---------- the body: hull, lining, glass and ramp, all cells of one grid
    const NA = 48, da = 2 * PI / NA, ZS = [-27.5, -27, -26.4, -25.8, -25, -24.1, -23.2, -22.3, -21.4, -20.5, -19.5, -18, -16, -14, -12, -10, -8, -6, -4, -3, -.8, 1, 3, 5, RAMP, 8, 9, 10, 11, 12, AFT, 14, 15, 16, 17, 18, 19, 19.8, 20.5], NZ = ZS.length - 1;
    const isGlass = (i, j) => ZS[j + 1] <= -21.3 && (i < 13 || i >= NA - 13), isRamp = (i, j) => ZS[j] >= RAMP && ZS[j + 1] <= AFT && i >= 18 && i < 30;
    const isDoor = (i, j) => { const q = pod((ZS[j] + ZS[j + 1]) / 2, (i + .5) * da, .3); return ZS[j] >= -3.01 && ZS[j + 1] <= -.79 && Math.abs(q.x) > 2.5 && q.y > WALK - .15 && q.y < 1.35; };
    const hullUV = (q, i, j) => [i * da * 3.6 / 8 * .95, ZS[j] / 8], hullCol = (q, i, j) => (i <= 5 || i >= NA - 5) && q.z > -21.5 && q.z < -14.1 ? DARK : ALU;
    B.add('skin', sheet(NA, NZ, (i, j) => pod(ZS[j], i * da), { flip: true, keep: (i, j) => !isGlass(i, j) && !isRamp(i, j), uv: hullUV, col: hullCol }));
    B.add('glass', sheet(NA, NZ, (i, j) => pod(ZS[j], i * da, .03), { flip: true, keep: isGlass }));
    { const c = []; for (let i = 0; i <= NA; i++) c.push(pod(-27.5, i * da)); B.add('glass', sheet(NA, 1, (i, j) => j ? c[i] : V(0, -.55, -27.55), { flip: false, keep: i => i < 13 || i >= NA - 13 })); B.add('skin', sheet(NA, 1, (i, j) => j ? c[i] : V(0, -.55, -27.55), { flip: true, keep: i => i >= 13 && i < NA - 13 })); }
    B.add('lining', sheet(NA, NZ, (i, j) => pod(ZS[j], i * da, .3), { keep: (i, j) => ZS[j + 1] <= AFT + .01 && j > 0 && !isGlass(i, j) && !isRamp(i, j) && !isDoor(i, j), uv: q => [q.z / 3, (q.y + q.x) / 3] }), null, CREAM);
    // glazing bars: along the panes and round them
    const bars = [0, 3, 6, 9, 13, NA - 3, NA - 6, NA - 9, NA - 13], rings = [0, 2, 4, 6, 8];
    for (const i of bars) for (let j = 0; j < 8; j++) rod(B, 'paint', pod(ZS[j], i * da, .03), pod(ZS[j + 1], i * da, .03), i % NA === 13 || i === NA - 13 ? .085 : .045, '#5b645c');
    for (const j of rings) for (let i = -13; i < 13; i++) rod(B, 'paint', pod(ZS[j], i * da, .03), pod(ZS[j], (i + 1) * da, .03), j === 8 ? .1 : .045, '#5b645c');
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
    floor(-25.7, FWD, DECK, 8); floor(FWD, RAMP, FLOOR, 12);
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
    const glowLight = new T.PointLight('#b4ffcb', 1, 13, 1.5); glowLight.position.set(0, .4, -14.5); G.add(glowLight);

    // ---------- the flight deck
    const needles = [], dialAt = (i, x, y, z, r, rx, ry = 0, val) => {   // a dial at a point of a panel, its needle, its rim
      const m = M4(x, y, z, 0, ry, 0).multiply(new T.Matrix4().makeRotationX(rx)), g = new T.CircleGeometry(r, 24), u = g.attributes.uv, cx = (i % 8 + .5) / 8, cy = 1 - ((i >> 3) + .5) / 4;
      for (let k = 0; k < u.count; k++) u.setXY(k, cx + (u.getX(k) - .5) * .12, cy + (u.getY(k) - .5) * .24); B.add('dials', g, m.clone().multiply(M4(0, 0, .012)));
      B.add('metal', new T.TorusGeometry(r * 1.03, r * .1, 6, 22), m.clone().multiply(M4(0, 0, .012)), '#33373a'); needles.push({ i, m: m.clone().multiply(M4(0, 0, .02)), r, val }); };
    const st = Object.assign({ x: 0, y: 0, z: 0, heading: 0, pitch: 0, bank: 0, altitude: 420, speed: 410, power: .7, elevator: 0, aileron: 0, rudder: 0, flap: 0, spoiler: 0, ramp: 0, energy: .7, lights: 1, climb: 0, turn: 0 }, opts);
    const pwr = n => clamp(Array.isArray(st.power) ? st.power[n] : st.power, 0, 1), RX = -.22, PZ = -25.05;
    // the main panel, leaning back from the pilot
    const panelM = M4(0, -.36, PZ, RX); B.add('paint', new T.ExtrudeGeometry((() => { const s = new T.Shape(); s.moveTo(-1.55, -.42); s.lineTo(1.55, -.42); s.lineTo(1.6, .14); s.quadraticCurveTo(1.5, .36, 1.1, .38); s.lineTo(-1.1, .38); s.quadraticCurveTo(-1.5, .36, -1.6, .14); s.closePath(); return s; })(), { depth: .07, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }), panelM.clone().multiply(M4(0, 0, -.09)), '#2c332f');
    B.add('rubber', sheet(20, 3, (i, j) => { const x = lerp(-1.62, 1.62, i / 20), k = j / 3; return V(x, .4 - .05 * k * k - .2 * (x / 1.62) ** 4, -.12 + k * (.26 - .2 * (x / 1.62) ** 4)); }, { flip: true }), panelM, '#1c1f1d');   // glare shield
    const on = (i, x, y, r, val) => { const p = V(x, y, 0).applyMatrix4(panelM); dialAt(i, p.x, p.y, p.z, r, RX, 0, val); };
    on(1, -.62, .15, .15, () => st.speed); on(0, .62, .15, .15, () => st.altitude / 100); on(2, 0, -.22, .15, () => ((st.heading % 360) + 360) % 360); on(3, .31, .17, .115, () => st.climb); on(16, -.31, .17, .115, () => st.turn);
    [0, 1, 2, 3].forEach(n => on(4 + n, [-1.32, -1.04, 1.04, 1.32][n], .14, .115, () => pwr(n) * 26 + 2)); [8, 9].forEach((d, n) => on(d, [-1.32, 1.32][n], -.17, .125, () => st.energy * 100 - n * 3)); on(10, -1.02, -.2, .1, () => 62 + pwr(0) * 22); on(11, 1.02, -.2, .1, () => 58 + pwr(3) * 30); on(14, -.36, -.2, .115, () => -31); on(17, .36, -.2, .115, () => st.flap * 40); on(18, -.7, -.22, .1, () => 10.3); on(19, .7, -.22, .1, () => 6);
    // the artificial horizon
    const horizon = new T.Mesh(new T.CircleGeometry(.15, 32), mats.dials.clone()); { const h = horizon.geometry, u = h.attributes.uv; h.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(u.count * 3).fill(1), 3)); horizon.userData.uv = u.array.slice(); const p = V(0, .15, .014).applyMatrix4(panelM); horizon.position.copy(p); horizon.rotation.order = 'XYZ'; horizon.rotation.x = RX; horizon.userData.keep = true; G.add(horizon); }
    B.add('metal', new T.TorusGeometry(.155, .017, 6, 28), panelM.clone().multiply(M4(0, .15, .014)), '#33373a'); B.add('lamp', boxG(.13, .008, .004), panelM.clone().multiply(M4(0, .15, .024)));
    // side consoles, throttles, overhead panel
    for (const s of [-1, 1]) { B.add('paint', boxG(.55, .62, 2.1), M4(s * 1.62, DECK + .31, -23.6), '#3a423c'); { const g = new T.PlaneGeometry(1.5, .46), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, lerp(1280 / 2048, 1, u.getX(i)), lerp(0, .25, u.getY(i))); B.add('dials', g, M4(s * 1.6, DECK + .632, -23.7, -PI / 2, 0, s * PI / 2)); } for (let k = 0; k < 5; k++) { rod(B, 'metal', V(s * 1.42, DECK + .62, -24.3 + k * .24), V(s * 1.42, DECK + .74, -24.32 + k * .24), .008, STEEL); } B.add('brass', new T.TorusGeometry(.13, .014, 6, 20), M4(s * 1.34, DECK + .4, -23.1, 0, PI / 2), OCHRE); }
    B.add('paint', boxG(.42, .5, .55), M4(.62, DECK + .25, -24.45), '#3a423c');
    const levers = [0, 1, 2, 3].map(n => { const g = new T.Group(), bb = bag(); g.position.set(.49 + n * .088, DECK + .5, -24.45); rod(bb, 'metal', V(0, 0, 0), V(0, .24, 0), .009, STEEL); bb.add('paint', cylG(.024, .024, .06, 10), M4(0, .25, 0, 0, 0, PI / 2), n % 3 ? '#e4dfc9' : '#d5521f'); bb.flush(g, mats, { keep: true }); G.add(g); return g; });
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
    // ---------- the cargo bay: crates, drums, canisters, a tracked snow tractor, a hoist on a rail
    B.add('metal', boxG(.18, .24, 16), M4(0, 2.62, -1.9), '#6f7679'); B.add('metal', boxG(.32, .04, 16), M4(0, 2.5, -1.9), '#6f7679'); B.add('paint', boxG(.55, .36, .8), M4(0, 2.28, 4.1), OCHRE); B.add('paint', cylG(.17, .17, .7, 14), M4(0, 2.22, 4.1, 0, 0, PI / 2), '#434a47'); for (const s of [-1, 1]) rod(B, 'metal', V(s * .07, 2.1, 4.1), V(s * .07, .95, 4.1), .012, STEEL); B.add('metal', boxG(.22, .24, .12), M4(0, .85, 4.1), OCHRE); B.add('metal', new T.TorusGeometry(.1, .025, 6, 14, PI * 1.5), M4(0, .64, 4.1, 0, 0, PI * .75), STEEL);
    const crate = (x, y, z, w, h, d, ry = 0) => B.add('crate', boxG(w, h, d), M4(x, FLOOR + y + h / 2, z, 0, ry), C('#ffffff').lerp(C('#b99a72'), R() * .5));
    for (const s of [-1, 1]) {
      crate(s * 2.35, 0, -8.6, 1.3, 1.25, 1.7); crate(s * 2.3, 1.25, -8.5, 1.15, 1, 1.4, .05 * s); crate(s * 2.4, 0, -6.6, 1.2, 1.1, 1.6, -.03); crate(s * 2.4, 1.1, -6.7, 1, .8, 1.2, .08);
      const drum = (x, z, c, y = 0) => { B.add('paint', cylG(.29, .29, .88, 18), M4(x, FLOOR + .44 + y, z), c); for (const k of [.06, .3, .58, .84]) B.add('paint', new T.TorusGeometry(.295, .014, 5, 20), M4(x, FLOOR + k + y, z, PI / 2), c); };
      for (let k = 0; k < 6; k++) drum(s * (2.85 - (k % 2) * .63), 1.2 + (k >> 1) * .64, [RED, '#4c5f66', OCHRE][(k + (s > 0)) % 3]);
      for (let k = 0; k < 3; k++) { const y = FLOOR + .24 + k * .46; B.add('paint', cylG(.2, .2, 2, 14), M4(s * 2.75, y, 4.7, PI / 2), '#dcd6c2'); B.add('paint', cylG(.205, .205, .16, 14), M4(s * 2.75, y, 4.1, PI / 2), '#d5521f'); B.add('paint', new T.SphereGeometry(.2, 14, 7), M4(s * 2.75, y, 3.7), '#dcd6c2'); B.add('paint', boxG(.5, .05, 2), M4(s * 2.75, y - .22, 4.7), RIB); }
      // lashings and nets
      for (const z of [-9.1, -8.1, -7, -6.2]) pipe(B, 'rubber', [[s * 1.55, FLOOR + .02, z], [s * 1.66, FLOOR + 1.3, z], [s * 1.75, FLOOR + (z < -7.5 ? 2.28 : 1.93), z], [s * 2.9, FLOOR + (z < -7.5 ? 2.3 : 1.95), z]], .018, '#8d8058', 5);
      for (const z of [-9.4, -6.2, 1.1, 3, 6.4]) B.add('metal', new T.TorusGeometry(.06, .013, 5, 12), M4(s * 1.5, FLOOR + .05, z, 0, PI / 2), STEEL);
      for (let k = 0; k < 4; k++) B.add('paint', boxG(.42, .04, .55), M4(s * 3.2, FLOOR + .5, -5.4 + 0 * k), '#8d8058');
    }
    B.add('tread', boxG(.12, .015, 17), M4(-1.3, FLOOR + .012, -1.4), OCHRE); B.add('tread', boxG(.12, .015, 17), M4(1.3, FLOOR + .012, -1.4), OCHRE);
    { // the snow tractor
      const m = M4(0, FLOOR, -.4), a = (mt, g, q, c) => B.add(mt, g, m.clone().multiply(q), c), OR = '#c9501f';
      for (const s of [-1, 1]) { const sh = new T.Shape(); sh.absarc(-1.25, .36, .34, PI / 2, PI * 1.5); sh.absarc(1.25, .36, .34, -PI / 2, PI / 2); sh.closePath(); a('rubber', new T.ExtrudeGeometry(sh, { depth: .42, bevelEnabled: false, curveSegments: 9 }), M4(s * .82 - .21, 0, 0, 0, PI / 2, 0).multiply(M4(0, 0, 0)), '#26282a'); for (let k = 0; k < 5; k++) a('metal', cylG(.24, .24, .04, 14), M4(s * 1.055, .36, -1.2 + k * .6, 0, 0, PI / 2), '#5d6466'); for (let k = 0; k < 14; k++) { a('metal', boxG(.44, .05, .07), M4(s * .82, .72, -1.3 + k * .2), '#3c4042'); a('metal', boxG(.44, .05, .07), M4(s * .82, .025, -1.3 + k * .2), '#3c4042'); } }
      a('paint', boxG(1.2, .5, 2.9), M4(0, .85, 0), OR); a('paint', boxG(1.5, 1, 1.5), M4(0, 1.55, .45), OR); a('paint', boxG(1.56, .07, 1.6), M4(0, 2.08, .45), '#e4dfc9'); a('paint', boxG(1.1, .4, 1), M4(0, 1.25, -.8), OR); for (let k = 0; k < 6; k++) a('metal', boxG(.9, .03, .02), M4(0, 1.1 + k * .055, -1.31), '#2b2f2f'); a('rubber', boxG(1.25, .5, .02), M4(0, 1.72, -.31), '#1b2529'); for (const s of [-1, 1]) { a('rubber', boxG(.02, .46, 1.1), M4(s * .757, 1.72, .45), '#1b2529'); a('lamp', cylG(.09, .09, .03, 12), M4(s * .42, 1.32, -1.315, PI / 2)); a('metal', new T.TorusGeometry(.1, .018, 6, 14), M4(s * .42, 1.32, -1.32), STEEL); pipe(B, 'rubber', [[s * 1.0, FLOOR + .7, -1.5], [s * 1.45, FLOOR + .05, -1.9]], .02, '#8d8058'); pipe(B, 'rubber', [[s * 1.0, FLOOR + .7, .7], [s * 1.45, FLOOR + .05, 1.1]], .02, '#8d8058'); } }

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
      // the engine: two rows of nine cylinders round a crankcase, the shaft running aft to the propellers
      const ex = s * 7.4, ey = engineY(7.4) - .1, ez = 1; B.add('metal', cylG(.42, .42, 1.5, 22), M4(ex, ey, ez, PI / 2), '#8b9194'); B.add('metal', cylG(.3, .4, .4, 20), M4(ex, ey, ez - .94, PI / 2), '#a4a9ab'); B.add('paint', cylG(.2, .2, .16, 16), M4(ex, ey, ez - 1.2, PI / 2), '#33506b'); rod(B, 'metal', V(ex, ey, ez + .7), V(ex, ey + .06, plan(7.4)[1] - 3), .09, STEEL, 12);
      for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) { const a = (k + r * .5) / 9 * 2 * PI, q = M4(ex, ey, ez - .42 + r * .72).multiply(new T.Matrix4().makeRotationZ(a)); B.add('metal', cylG(.15, .15, .5, 12), q.clone().multiply(M4(0, .64, 0)), '#6b6f70'); if (!r) for (let f = 0; f < 5; f++) B.add('metal', cylG(.185, .185, .022, 12), q.clone().multiply(M4(0, .48 + f * .08, 0)), '#8d9293'); B.add('paint', boxG(.22, .14, .3), q.clone().multiply(M4(0, .93, 0)), '#33506b'); rod(B, 'brass', V(-.1, .5, -.26).applyMatrix4(q), V(-.1, .92, -.17).applyMatrix4(q), .016, COPPER, 5); if (!r) rod(B, 'rubber', V(.1, .42, -.3).applyMatrix4(q), V(.12, .98, -.1).applyMatrix4(q), .012, '#c0752f', 5); }
      B.add('brass', new T.TorusGeometry(.5, .05, 8, 30), M4(ex, ey, ez - .72), '#7a5236'); B.add('brass', new T.TorusGeometry(1.06, .07, 8, 34), M4(ex, ey, ez + .62), '#6a4a38');
    }

    // ---------- lines of light on the wing, and the wake
    const strip = bag();
    for (const sd of [-1, 1]) for (const top of [0, 1]) strip.add('energyStrip', sheet(40, 1, (i, j) => { const x = sd * lerp(16.2, 36.4, i / 40); return wing(x, lerp(.03, .085, j), top).add(V(0, top ? .025 : -.025, 0)); }, { flip: (sd > 0) !== !!top, uv: (q, i, j) => [i / 40, j] }));
    for (const sd of [-1, 1]) strip.add('energyWake', sheet(60, 6, (i, j) => { const a = wing(sd * 41.6, 1, 1); return V(a.x + sd * (j / 6 - .5) * 1.4, a.y + (j / 6 - .5) * 2.6 * (.35 + i / 60), a.z - .6 + i / 60 * 74); }, { uv: (q, i, j) => [i / 60, j / 6] }));
    strip.flush(G, mats, { keep: true }); cond.flush(G, mats, { keep: true }); G.traverse(o => { if (/^energy/.test(o.name)) { o.renderOrder = 4; o.castShadow = o.receiveShadow = false; } });
    for (const [x, c] of [[-41.7, '#ff3a26'], [41.7, '#37ff7a']]) { const q = wing(x, .3, 1), m = new T.Mesh(new T.SphereGeometry(.14, 10, 8), new T.MeshStandardMaterial({ color: '#000', emissive: C(c), emissiveIntensity: 3 })); m.position.copy(q); m.userData.keep = m.userData.noContact = true; G.add(m); }
    const fixed = B.flush(G, mats, { keep: true });

    // the needles, one draw for all of them
    const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.Float32BufferAttribute([-.045, -.2, 0, .045, -.2, 0, .03, .1, 0, -.03, .1, 0, 0, .84, 0], 3)); ng.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); ng.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
    const needle = new T.InstancedMesh(ng, new T.MeshStandardMaterial({ color: '#f3ecd2', emissive: C('#ffe9b8'), emissiveIntensity: .7, side: T.DoubleSide }), needles.length); needle.frustumCulled = false; needle.userData.keep = needle.userData.noContact = true; G.add(needle);

    // ---------- where people and things go
    const slot = (x, y, z, ry = 0) => { const o = new T.Object3D(); o.position.set(x, y, z); o.rotation.y = ry; G.add(o); return o; };
    const slots = { pilot: slot(0, -.45, -23.9), navigator: slot(-1.45, -.6, -20.9, PI / 2), engineer: slot(1.75, -.6, -20.7, -PI / 2), bay: slot(0, FLOOR, 3.4), gallery: slot(5.4, WALK, -1.9, -PI / 2) };
    // where to look from. In a cabin the camera stands where a person could.
    const cams = {
      pilot: { p: [0, .36, -23.72], t: [0, .12, -25.2], fov: 74, about: 'From the pilot\'s seat, over the panel and out through the nose' },
      cockpit: { p: [-1.5, .95, -20.2], t: [.25, -.12, -24.4], fov: 68, about: 'The flight deck from beside the bulkhead door' },
      panel: { p: [0, .3, -24.12], t: [0, -.32, -25.05], fov: 62, about: 'The main instruments' },
      stations: { p: [.75, .75, -23.1], t: [-.3, -.35, -19.6], fov: 72, about: 'Looking aft: chart table, engineer\'s board and the door to the cell room' },
      cells: { p: [0, .1, -10.6], t: [0, .15, -14.6], fov: 72, about: 'The cell room between the flight deck and the bay' },
      bay: { p: [1.15, .75, 6.3], t: [-.25, -.35, -3], fov: 70, about: 'The cargo bay looking forward' },
      bayAft: { p: [-1.35, .6, -9.3], t: [.3, -.55, 1], fov: 70, about: 'The cargo bay looking aft to the ramp' },
      gallery: { p: [3.75, .72, -1.95], t: [8.4, .3, -1.85], fov: 72, about: 'Along the right wing, between the spars' },
      engine: { p: [6.2, .75, -2.5], t: [7.55, .42, .5], fov: 72, about: 'Engine 3 through the opening in the rear spar' },
    };

    // ---------- state
    const Q = new T.Quaternion(), mN = new T.Matrix4();
    const turn = (n, a) => moving[n].g.quaternion.copy(Q.setFromAxisAngle(moving[n].axis, a));
    function pose() {
      G.position.set(st.x, st.y, st.z); G.rotation.set(st.pitch * D2R, -st.heading * D2R, -st.bank * D2R);
      // + lowers a trailing edge. The outer surfaces work as elevons: together for pitch, against each other for roll.
      for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R', down = a => s < 0 ? a : a; turn('flap' + n, down(st.flap * 40 * D2R)); turn('elevIn' + n, down(clamp(-st.elevator * 24 - s * st.aileron * 10, -28, 28) * D2R)); turn('elevOut' + n, down(clamp(-st.elevator * 12 - s * -st.aileron * -24, -28, 28) * D2R)); turn('rudder' + n, -st.rudder * 25 * D2R); turn('spoil' + n, -clamp(st.spoiler + Math.max(0, s * st.aileron - .3) * .8, 0, 1) * 55 * D2R); }
      turn('ramp', st.ramp * 24 * D2R);
      levers.forEach((g, n) => { g.rotation.x = lerp(.65, -.65, pwr(n)); }); yoke.userData.w.rotation.z = -st.aileron * 1.2; yoke.position.z = -24.42 + st.elevator * .1;
      U.e.value = Math.max(0, st.energy); glowLight.intensity = .85 * st.energy; for (const l of bulbs) l.intensity = l.userData.k * st.lights; mats.lamp.emissiveIntensity = 2.4 * st.lights;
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
        for (const p of props) { const k = pwr(p.n), fast = k > .12; p.a += p.dir * dt * (fast ? 1.6 + k * 1.4 : k * 40); p.bl.visible = !fast; p.disc.visible = fast; p.bl.rotation.z = p.disc.rotation.z = p.a; p.disc.material.opacity = .7 + .3 * k; }   // a turning propeller is a disc that drifts slowly, so it never strobes
      },
      camera(name) { const c = cams[name]; G.updateMatrixWorld(true); return { p: V(...c.p).applyMatrix4(G.matrixWorld).toArray(), t: V(...c.t).applyMatrix4(G.matrixWorld).toArray(), fov: c.fov, up: V(0, 1, 0).applyQuaternion(G.getWorldQuaternion(new T.Quaternion())).toArray() }; },
      attach(name, o, { x = 0, y = 0, z = 0, ry = 0, scale = 1 } = {}) { const s = slots[name]; if (!s) throw new Error('no slot ' + name); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(scale); o.userData.keep = true; s.add(o); return () => s.remove(o); },
    };
    pose(); craft.update(0); S.add(G); return craft;
  }
  window.BOREAS = { build, wing, pod, DIALS, SPAN: 84 };
})();
