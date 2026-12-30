// 616 | The armor library: the suits of Iron Man (2008), in three families.
//
//   articulated   mark2, mark3     core/characters.js's jointed Iron Man, refinished, with one set of added plates shared by both
//   scrap         mark1            its own body: bent, bolted plate over canvas, hoses, fuel tanks, a flamethrower on each forearm
//   heavy         monger           its own body, 3 m tall: hydraulics, a head sunk between the shoulders, a rotary gun, a missile pod
//
//   ARMOR.build(S, name, { x, y, z, ry, scale, pose }) -> the figure: standing on y, facing +z, its own right side at -x
//   ARMOR.pose(fig, pose, k = 1, from = 'stand')       pose: a name in ARMOR.POSES, or an object of the same kind; k mixes it in from `from`
//   ARMOR.figure(S, name, { pose })                    the same figure, not put in the scene: for a scene's armor slot
//   ARMOR.ground(fig)                                  puts the lower foot back on the ground after a pose
//   ARMOR.SUITS[name]                                  { label, family, poses }
//
// Every suit has the rig core/characters.js gives a figure (trunk, head, legs, knees, feet, hands, arms[i].reach), first of a pair on -x, so
// whatever poses one of those poses these too, and all four take the same pose numbers. Empties mark where effects start, +z the way they go:
// thruster_*, repulsor_*, reactor, flamethrower_*, gun_*. A figure is made of one mesh for each joint and surface.
window.ARMOR = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const spow = (s, e) => Math.sign(s) * Math.pow(Math.abs(s), e), SIDES = [-1, 1], side = s => (s < 0 ? 'right' : 'left');

  // ================================================================ surfaces
  const MATS = {}, once = (k, f) => MATS[k] || (MATS[k] = K.shared ? K.shared(f()) : f());
  // A sheet of worked metal, 1 m across: patches of tone, grime, scratches, and what is asked for on top.
  function sheet(key, { base, tone = 26, rust = 0, scratch = 260, seams = 0, seed = 3 }) {
    const n = 512, R = K.rng(seed), col = K.cv(n, n, g => {
      g.fillStyle = base; g.fillRect(0, 0, n, n);
      const blot = (x, y, r, c) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (x + dx + r < 0 || x + dx - r > n || y + dy + r < 0 || y + dy - r > n) continue; const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } };
      for (let i = 0; i < 90; i++) { const d = R() < .5 ? 0 : 255; blot(R() * n, R() * n, 20 + R() * 90, `rgba(${d},${d},${d},${(tone / 255 * R()).toFixed(3)})`); }
      for (let i = 0; i < rust; i++) blot(R() * n, R() * n, 5 + R() * R() * 52, `rgba(${112 + R() * 40 | 0},${54 + R() * 22 | 0},${22 + R() * 14 | 0},${(.12 + R() * .4).toFixed(2)})`);
      for (let i = 0; i < scratch; i++) { const x = R() * n, y = R() * n, a = R() < .7 ? (R() - .5) * .5 : R() * PI, l = 6 + R() * R() * 90, w = R() < .5; g.strokeStyle = w ? `rgba(255,255,255,${.05 + R() * .16})` : `rgba(0,0,0,${.06 + R() * .2})`; g.lineWidth = .5 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    });
    const R2 = K.rng(seed + 9), bump = K.cv(n, n, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); for (let i = 0; i < 520; i++) { const x = R2() * n, y = R2() * n, r = 3 + R2() * R2() * 34, d = R2() < .5 ? 0 : 255, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${d},${d},${d},${.05 + R2() * .13})`); q.addColorStop(1, `rgba(${d},${d},${d},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } });
    const wrap = (c, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; }; return { map: wrap(col, true), bumpMap: wrap(bump) };
  }
  const metal = (key, o, rough, met, bump, env = 1.1) => once(key, () => { const s = sheet(key, o), m = new T.MeshStandardMaterial({ ...s, bumpScale: bump, roughness: rough, metalness: met }); m.envMapIntensity = env; m.name = key; return m; });
  const plain = (key, color, rough, met, env = 1) => once(key, () => { const m = K.std(color, rough, met); m.envMapIntensity = env; m.name = key; return m; });
  const glow = (key, color, k) => once(key, () => { const m = K.emis(color, k); m.name = key; return m; });
  const SURF = {
    scrap: () => ({ plate: metal('scrap plate', { base: '#77756f', tone: 60, rust: 70, scratch: 420, seed: 5 }, .52, .72, .006), patch: metal('scrap patch', { base: '#56544f', tone: 60, rust: 120, scratch: 300, seed: 17 }, .62, .66, .008), dark: plain('scrap dark', '#24231f', .7, .5), bare: plain('scrap bare', '#a5a29a', .38, .85), canvas: metal('scrap canvas', { base: '#38332a', tone: 40, scratch: 700, seed: 23 }, .96, 0, .004, .5), hose: plain('scrap hose', '#141412', .62, .1), brass: plain('scrap brass', '#8d6a35', .42, .8), hole: plain('scrap hole', '#050505', 1, 0, 0), light: glow('scrap light', '#d9f2ff', 2.4) }),
    heavy: () => ({ plate: metal('heavy plate', { base: '#6d7176', tone: 40, rust: 6, scratch: 420, seed: 31 }, .4, .82, .003, 1.15), patch: metal('heavy dark plate', { base: '#3f4348', tone: 40, rust: 4, scratch: 320, seed: 37 }, .46, .78, .003), dark: plain('heavy dark', '#1c1e21', .55, .6), bare: plain('heavy bare', '#b9bdc1', .24, .95, 1.2), hose: plain('heavy hose', '#121315', .55, .15), brass: plain('heavy brass', '#7f6a44', .4, .8), hole: plain('heavy hole', '#050506', 1, 0, 0), light: glow('heavy light', '#dff3ff', 2.6) }),
  };

  // ================================================================ parts: shapes gathered by joint and surface, one mesh for each
  function forge(M) {
    const bins = new Map(), m4 = new T.Matrix4(), n3 = new T.Matrix3(), v = V(), Q = new T.Quaternion(), E = new T.Euler();
    const put = (joint, mat, geo, m = m4.identity()) => {
      const k = joint.uuid + mat; let b = bins.get(k); if (!b) bins.set(k, b = { joint, mat, p: [], n: [], u: [], i: [] }); const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, o = b.p.length / 3, flip = m.determinant() < 0; n3.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); b.n.push(v.x, v.y, v.z); b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
      const I = geo.index, c = I ? I.count : P.count; for (let i = 0; i < c; i += 3) { const a = I ? I.getX(i) : i, d = I ? I.getX(i + 1) : i + 1, e = I ? I.getX(i + 2) : i + 2; b.i.push(o + a, o + (flip ? e : d), o + (flip ? d : e)); }
    };
    const at = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new T.Matrix4().compose(V(...p), Q.setFromEuler(E.set(r[0], r[1], r[2], 'YXZ')).clone(), typeof s === 'number' ? V(s, s, s) : V(...s)), along = (a, b) => { const d = V(...b).sub(V(...a)), L = d.length(); return [new T.Matrix4().compose(V(...a).addScaledVector(d, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)), L]; };
    const flat = (P, U, F) => { const p = [], u = []; for (const f of F) for (const i of f) { p.push(...P[i]); u.push(...U(P[i], f)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g; };
    const F = {
      M, at, put,
      // a block with its edges cut back by c; taper: how much smaller its top is in x and z
      block(j, mat, w, h, d, m, { c = .012, taper = [1, 1] } = {}) {
        const X = w / 2, Y = h / 2, Z = d / 2, P = []; c = Math.min(c, X * .9, Y * .9, Z * .9); const k = (x, y, z) => { const t = (y + Y) / h; P.push([x * lerp(1, taper[0], t), y, z * lerp(1, taper[1], t)]); return P.length - 1; }, id = {};
        for (const a of [-1, 1]) for (const b of [-1, 1]) for (const e of [-1, 1]) { id['x' + a + b + e] = k(a * X, b * (Y - c), e * (Z - c)); id['y' + a + b + e] = k(a * (X - c), b * Y, e * (Z - c)); id['z' + a + b + e] = k(a * (X - c), b * (Y - c), e * Z); }
        const FC = [], quad = (a, b, e, f) => { const A = V(...P[a]), n = V(...P[b]).sub(A).cross(V(...P[e]).sub(A)), o = V(...P[a]).add(V(...P[b])).add(V(...P[e])); if (n.dot(o) < 0) FC.push([a, e, b], f == null ? [] : [a, f, e]); else FC.push([a, b, e], f == null ? [] : [a, e, f]); };
        for (const s of [-1, 1]) { quad(id[`x${s}-1-1`], id[`x${s}1-1`], id[`x${s}11`], id[`x${s}-11`]); quad(id[`y-1${s}-1`], id[`y1${s}-1`], id[`y1${s}1`], id[`y-1${s}1`]); quad(id[`z-1-1${s}`], id[`z1-1${s}`], id[`z11${s}`], id[`z-11${s}`]); }
        for (const a of [-1, 1]) for (const b of [-1, 1]) { quad(id[`x${a}${b}-1`], id[`x${a}${b}1`], id[`y${a}${b}1`], id[`y${a}${b}-1`]); quad(id[`x${a}-1${b}`], id[`x${a}1${b}`], id[`z${a}1${b}`], id[`z${a}-1${b}`]); quad(id[`y-1${a}${b}`], id[`y1${a}${b}`], id[`z1${a}${b}`], id[`z-1${a}${b}`]); for (const e of [-1, 1]) quad(id[`x${a}${b}${e}`], id[`y${a}${b}${e}`], id[`z${a}${b}${e}`]); }
        put(j, mat, flat(P, (p, f) => { const a = P[f[0]], b = P[f[1]], e = P[f[2]], n = V(...b).sub(V(...a)).cross(V(...e).sub(V(...a))), ax = Math.abs(n.x) > Math.abs(n.y) && Math.abs(n.x) > Math.abs(n.z) ? 0 : Math.abs(n.y) > Math.abs(n.z) ? 1 : 2; return ax === 0 ? [p[2], p[1]] : ax === 1 ? [p[0], p[2]] : [p[0], p[1]]; }, FC.filter(f => f.length)), m);
      },
      // a plate bent round an axis. rows: [y, x radius, z radius, x, z, squareness (2 = ellipse)]; angles from a0 to a1, 0 in front, a quarter turn at +x
      plate(j, mat, rows, a0 = -PI, a1 = PI, { t = .012, m, seg, soft = 4 } = {}) {
        const full = a1 - a0 > TAU - .001, nu = seg || Math.max(4, Math.ceil((a1 - a0) / .2)), R = []; for (let i = 0; i < rows.length - 1; i++) for (let q = 0; q < (rows.length > 2 ? soft : 1); q++) R.push(row(rows, i + q / (rows.length > 2 ? soft : 1))); R.push(row(rows, rows.length - 1));
        const pos = [], uv = [], idx = [], pt = (r, a, d) => { const e = 2 / (r[5] || 2); return [r[3] + (r[1] - d) * spow(Math.sin(a), e), r[0], r[4] + (r[2] - d) * spow(Math.cos(a), e)]; }, W = nu + 1, nv = R.length, grid = (d, back) => { const o = pos.length / 3; R.forEach(r => { for (let i = 0; i < W; i++) { const a = a0 + (a1 - a0) * i / nu; pos.push(...pt(r, a, d)); uv.push(a * Math.max(r[1], r[2]), r[0]); } }); for (let k = 0; k < nv - 1; k++) for (let i = 0; i < nu; i++) { const a = o + k * W + i, b = a + 1, c = a + W, e = c + 1; back ? idx.push(a, e, b, a, c, e) : idx.push(a, b, e, a, e, c); } };
        grid(0, false); if (t) grid(t, true);
        if (t) { const rim = (A, B) => { const o = pos.length / 3; A.forEach((p, i) => { pos.push(...p, ...B[i]); uv.push(i * .02, 0, i * .02, t); }); for (let i = 0; i < A.length - 1; i++) { const a = o + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }, line = (r, d) => Array.from({ length: W }, (_, i) => pt(r, a0 + (a1 - a0) * i / nu, d));
          rim(line(R[0], 0), line(R[0], t)); rim(line(R[nv - 1], t), line(R[nv - 1], 0)); if (!full) { rim(R.map(r => pt(r, a0, t)), R.map(r => pt(r, a0, 0))); rim(R.map(r => pt(r, a1, 0)), R.map(r => pt(r, a1, t))); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (full) { const N = g.attributes.normal; for (let o = 0; o < nv * W * (t ? 2 : 1); o += W) { const x = N.getX(o) + N.getX(o + nu), y = N.getY(o) + N.getY(o + nu), z = N.getZ(o) + N.getZ(o + nu), l = Math.hypot(x, y, z) || 1; N.setXYZ(o, x / l, y / l, z / l); N.setXYZ(o + nu, x / l, y / l, z / l); } } put(j, mat, g, m);
      },
      // where such a plate's surface is, and which way it faces: for bolts and fittings
      on(rows, i, a, off = 0) { const r = row(rows, i), e = 2 / (r[5] || 2), p = V(r[3] + r[1] * spow(Math.sin(a), e), r[0], r[4] + r[2] * spow(Math.cos(a), e)), n = V(Math.sin(a) / r[1], 0, Math.cos(a) / r[2]).normalize(); return { p: p.addScaledVector(n, off), n }; },
      bolt(j, mat, p, n, r = .009, h = .007) { put(j, mat, once6(), new T.Matrix4().compose(p.clone().addScaledVector(n, h * .4), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), n), V(r, h, r))); },
      // bolts along a row of a plate, or down one angle of it
      bolts(j, mat, rows, i, a0, a1, n, r, m) { for (let k = 0; k < n; k++) { const q = F.on(rows, Array.isArray(i) ? lerp(i[0], i[1], k / Math.max(1, n - 1)) : i, n > 1 ? lerp(a0, a1, k / (n - 1)) : a0); if (m) { q.p.applyMatrix4(m); q.n.transformDirection(m); } F.bolt(j, mat, q.p, q.n, r); } },
      rod(j, mat, a, b, r, r2 = r, seg = 12) { const [m, L] = along(a, b); put(j, mat, new T.CylinderGeometry(r2, r, L, seg), m); },
      ring(j, mat, p, n, R, r, seg = 24) { put(j, mat, new T.TorusGeometry(R, r, 8, seg), new T.Matrix4().compose(V(...p), new T.Quaternion().setFromUnitVectors(V(0, 0, 1), V(...n).normalize()), V(1, 1, 1))); },
      ball(j, mat, p, r, m) { put(j, mat, new T.SphereGeometry(1, 18, 12), m || at(p, [0, 0, 0], r)); },
      hose(j, mat, pts, r, seg = 18) { put(j, mat, new T.TubeGeometry(K.curve(pts), seg, r, 8), at()); },
      // a hydraulic ram: a dark barrel and a bright rod with an eye at each end
      ram(j, a, b, r, open = .5) { const A = V(...a), c = A.clone().lerp(V(...b), 1 - open * .5).toArray(); F.rod(j, 'dark', a, c, r); F.rod(j, 'bare', c, b, r * .52); F.rod(j, 'plate', A.clone().lerp(V(...c), .92).toArray(), c, r * 1.18); F.ball(j, 'dark', a, r * 1.25); F.ball(j, 'dark', b, r * 1.05); },
      finish() { for (const b of bins.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setIndex(b.i); const o = new T.Mesh(g, M[b.mat]); o.name = b.joint.name + ' ' + b.mat; o.castShadow = b.mat !== 'light'; o.receiveShadow = true; o.userData.dynamic = true; b.joint.add(o); } },
    };
    return F;
  }
  let six; const once6 = () => six || (six = new T.CylinderGeometry(.8, 1, 1, 6));
  function row(rows, x) { const i = Math.min(rows.length - 1, Math.floor(x)), j = Math.min(rows.length - 1, i + 1), k = x - i, a = rows[i], b = rows[j], p = rows[Math.max(0, i - 1)], q = rows[Math.min(rows.length - 1, j + 1)], D = [0, 0, 0, 0, 0, 2]; return D.map((d, n) => { const f = r => r[n] ?? d; if (n === 0 || rows.length < 3) return lerp(f(a), f(b), k); const u = [f(p), f(a), f(b), f(q)], m0 = (u[2] - u[0]) / 2, m1 = (u[3] - u[1]) / 2, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * u[1] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * u[2] + (k3 - k2) * m1; }); }

  // ================================================================ a body of its own: joints at real places, limbs hanging straight at rest
  const REACH = .622;   // shoulder to wrist of core/characters.js's figures: pose numbers are written for it, and scaled to other arms
  function skeleton(name, d) {
    const g = (n, to, x, y, z) => { const o = new T.Group(); o.name = n; o.position.set(x, y, z); to.add(o); return o; }, fig = new T.Group(); fig.name = name;
    const body = g('body', fig, 0, d.hip, 0), trunk = g('trunk', body, 0, 0, 0), head = g('head', trunk, 0, d.neck[0], d.neck[1]), arms = [], hands = [], legs = [], knees = [], feet = [];
    for (const s of SIDES) {
      const L = side(s), leg = g('hip ' + L, body, s * d.hipX, 0, 0), knee = g('knee ' + L, leg, 0, -d.thigh, 0), foot = g('foot ' + L, knee, 0, -d.shin, 0); legs.push(leg); knees.push(knee); feet.push(foot);
      const sh = g('shoulder ' + L, trunk, s * d.shoulder[0], d.shoulder[1], d.shoulder[2]), el = g('elbow ' + L, sh, 0, -d.upper, 0), hand = g('hand ' + L, el, 0, -d.fore, 0), a = d.upper, b = d.fore, k = (a + b) / REACH, X = V(), Y = V(), Z = V(), M = new T.Matrix4(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), wrist = { hint: null, bend: 1.15, axis: null }, palm = V(-s, 0, 0);
      const frame = (dir, pole, q) => { Y.copy(dir).negate(); Z.copy(pole).negate().addScaledVector(Y, pole.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1).addScaledVector(Y, -Y.z); Z.normalize(); X.crossVectors(Y, Z); return q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); };
      const reach = (x, y, z, px = s, py = -1, pz = -.48) => {
        const t = V(x, y, z).multiplyScalar(k).sub(sh.position), D = clamp(t.length(), Math.abs(a - b) + .02, (a + b) * .9995), dir = t.normalize(), pole = V(px, py, pz); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-6) pole.set(0, 0, -1); pole.normalize();
        const c = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1), e = dir.clone().multiplyScalar(a * c).addScaledVector(pole, a * Math.sqrt(1 - c * c)), up = e.clone().normalize(), lo = dir.clone().multiplyScalar(D).sub(e).normalize(); frame(up, pole, q0); frame(lo, pole, q1); sh.quaternion.copy(q0); el.quaternion.copy(q0).invert().multiply(q1);
        hand.quaternion.identity(); if (wrist.hint) { const want = V(...wrist.hint).normalize().applyQuaternion(q1.clone().invert()), n = palm.clone(), tw = Math.atan2(want.x * n.z - want.z * n.x, want.x * n.x + want.z * n.z); if (Math.hypot(want.x, want.z) > .05) hand.quaternion.setFromAxisAngle(V(0, 1, 0), tw); const now = n.applyQuaternion(hand.quaternion), ang = now.angleTo(want), bd = new T.Quaternion().setFromUnitVectors(now, want); if (ang > wrist.bend) bd.slerp(new T.Quaternion(), 1 - wrist.bend / ang); hand.quaternion.premultiply(bd); }
      };
      arms.push({ shoulder: sh, elbow: el, hand, wrist, palm: hand, reach, upper: sh, fore: el }); hands.push(hand);
    }
    Object.defineProperty(fig, 'rig', { value: { body, trunk, head, arms, hands, legs, knees, feet, hip: d.hip, sole: d.hip - d.thigh - d.shin } }); return fig;
  }
  const node = (name, to, p, dir) => { const o = new T.Group(); o.name = name; o.position.set(...p); o.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dir).normalize()); to.add(o); return o; };

  // ================================================================ poses: the numbers of core/flight.js, plus bend (the trunk alone, forward)
  // Pairs are [right, left] or once for both. hand [x out, y, z] from the hips; pole: where the elbow points; palm: the way it faces. foot: toes down.
  const REST = { bend: 0, twist: 0, nod: 0, look: 0, hip: [0, .05], knee: 0, foot: 0, hand: [.4, -.02, .06], pole: [1, -.2, -.8], palm: [-1, 0, .25] };
  const POSES = {
    stand: { hip: [[-.05, .07], [.03, .07]], knee: [.06, .02] },
    walk: { bend: .1, twist: .1, hip: [[-.42, .05], [.3, .05]], knee: [.34, .42], foot: [.02, .3], hand: [[.42, .04, -.12], [.42, .06, .24]] },
    hover: { bend: .04, nod: .1, hip: [[-.2, .09], [.05, .07]], knee: [.42, .16], foot: .45, hand: [.43, .1, .14], pole: [1, .1, -.7], palm: [.3, -1, .12] },
    blast: { twist: -.12, nod: .05, hip: [[-.24, .1], [.12, .1]], knee: [.4, .2], foot: .4, hand: [[.2, .56, .62], [.44, .12, .06]], pole: [[1, -1, -.2], [1, .1, -.8]], palm: [[0, .12, 1], [.2, -1, .1]] },
    torch: { bend: .06, twist: -.34, nod: .05, look: -.45, hip: [[-.24, .1], [.2, .1]], knee: [.24, .16], foot: [0, 0], hand: [[.6, .43, .34], [.5, .16, .28]], pole: [[.4, -1, -.4], [1, -.2, -.7]], palm: [[0, -1, 0], [-1, -.2, .2]] },
    brace: { bend: .1, twist: .1, nod: .05, hip: [[.2, .13], [-.3, .13]], knee: [.22, .34], foot: [0, 0], hand: [[.42, .4, .56], [.56, .14, .2]], pole: [[1, -.5, -.4], [1, -.1, -.7]], palm: [[-1, 0, 0], [-1, -.2, .3]] },
  };
  const two = (v, n) => (Array.isArray(REST[n]) ? (Array.isArray(v[0]) ? v : [v, v]) : Array.isArray(v) ? v : [v, v]);
  const mix = (a, b, k) => { const o = {}; for (const n in REST) { const x = a[n] ?? REST[n], y = b[n] ?? REST[n]; if (['bend', 'twist', 'nod', 'look'].includes(n)) o[n] = lerp(x, y, k); else { const X = two(x, n), Y = two(y, n); o[n] = [0, 1].map(i => (Array.isArray(X[i]) ? X[i].map((v, j) => lerp(v, Y[i][j], k)) : lerp(X[i], Y[i], k))); } } return o; };
  function pose(fig, p, k = 1, from = 'stand') {
    const r = fig.rig, own = SUITS[fig.userData.armor]?.poses || {}, of = n => (typeof n === 'string' ? { ...POSES[n], ...own[n] } : n); if (typeof p === 'string' && !POSES[p]) throw new RangeError('Unknown pose ' + p); const q = mix(of(from), of(p), k);
    r.trunk.rotation.set(q.bend, q.twist, 0); r.head.rotation.set(q.nod, q.look - q.twist * .5, 0);
    for (let i = 0; i < 2; i++) { const s = SIDES[i], h = q.hand[i], e = q.pole[i], w = q.palm[i], a = r.arms[i]; r.legs[i].rotation.set(q.hip[i][0], 0, s * q.hip[i][1]); r.knees[i].rotation.set(q.knee[i], 0, 0); r.feet[i].rotation.set(q.foot[i] - (q.foot[i] > .1 ? 0 : q.hip[i][0] + q.knee[i]), 0, 0); if (a.wrist) { a.wrist.axis = null; a.wrist.bend = 1.15; a.wrist.hint = [s * w[0], w[1], w[2]]; } a.reach(s * h[0], h[1], h[2], s * e[0], e[1], e[2]); }
    return fig;
  }
  const _a = V(), _b = V();
  function ground(fig) { const r = fig.rig, o = fig.userData.rest || { y: r.hip, sole: r.sole }; r.body.position.y = o.y; fig.updateMatrixWorld(true); const k = fig.getWorldScale(_b).y, y0 = fig.getWorldPosition(_b).y, low = Math.min(...r.feet.map(f => f.getWorldPosition(_a).y)); r.body.position.y -= (low - y0) / k - o.sole; fig.updateMatrixWorld(true); return fig; }

  // ================================================================ scrap: the Mark I
  function mark1() {
    const fig = skeleton('Mark I', { hip: 1.02, hipX: .175, thigh: .45, shin: .43, shoulder: [.37, .53, -.01], upper: .33, fore: .32, neck: [.63, .03] }), F = forge(SURF.scrap()), r = fig.rig, { trunk: B, head: H, body: P } = r, R = K.rng(41);
    // hips: canvas, a leather belt, hung plates
    F.plate(P, 'canvas', [[-.17, .15, .14, 0, 0, 2.4], [-.08, .23, .17, 0, 0, 2.4], [.02, .235, .175, 0, 0, 2.3], [.1, .225, .17, 0, 0, 2.3]], -PI, PI, { t: 0 });
    const belt = [[.0, .252, .192, 0, 0, 2.4], [.075, .25, .19, 0, 0, 2.4]]; F.plate(P, 'dark', belt); F.bolts(P, 'bare', belt, .5, -PI, PI * .86, 14, .009); F.block(P, 'bare', .085, .07, .02, F.at([0, .038, .2]), { c: .008 });
    const cod = [[-.2, .1, .15, 0, .02, 2.6], [-.08, .16, .185, 0, .012, 2.6], [.01, .19, .2, 0, .01, 2.6]]; F.plate(P, 'plate', cod, -.75, .75, { t: .014 }); F.bolts(P, 'bare', cod, 1.75, -.6, .6, 5); F.plate(P, 'patch', [[-.2, .14, .17, 0, -.02, 2.6], [.01, .2, .2, 0, -.012, 2.6]], PI - .8, PI + .8, { t: .014 });
    for (const s of SIDES) { const m = F.at([s * .27, -.07, .01], [0, 0, s * .2]); F.block(P, 'plate', .026, .25, .2, m, { c: .01, taper: [1, .86] }); for (const y of [-.09, .09]) for (const z of [-.07, .07]) F.bolt(P, 'bare', V(s * .013, y, z).applyMatrix4(m), V(s, 0, 0).transformDirection(m), .011); }
    // the trunk under its plates, and three bands across the belly
    F.plate(B, 'canvas', [[.02, .222, .165, 0, 0, 2.3], [.2, .222, .168, 0, 0, 2.3], [.36, .25, .185, 0, 0, 2.3], [.55, .25, .17, 0, -.01, 2.3], [.63, .16, .13, 0, 0, 2]], -PI, PI, { t: 0 });
    for (let i = 0; i < 3; i++) { const y = .07 + i * .078, b = [[y, .238 + i * .006, .19 + i * .006, 0, .004, 2.6], [y + .096, .252 + i * .006, .204 + i * .006, 0, .004, 2.6]]; F.plate(B, i % 2 ? 'patch' : 'plate', b, -1.28 + i * .05, 1.28 - i * .05, { t: .012 }); F.bolts(B, 'bare', b, .3, -1.1, 1.1, 2, .01); }
    // breastplate: one bent sheet with a rolled edge, patched, the reactor behind a hole cut in it
    const chest = [[.27, .272, .222, 0, .008, 2.7], [.36, .322, .252, 0, .006, 2.8], [.47, .338, .262, 0, 0, 2.8], [.56, .315, .236, 0, -.006, 2.7], [.625, .255, .18, 0, -.012, 2.5]]; F.plate(B, 'plate', chest, -1.34, 1.34, { t: .018, seg: 26 });
    F.bolts(B, 'bare', chest, .22, -1.2, 1.2, 12, .011); F.bolts(B, 'bare', chest, 3.55, -1.05, 1.05, 8, .011); for (const s of SIDES) F.bolts(B, 'bare', chest, [.6, 3.1], s * 1.24, s * 1.24, 5, .011);
    F.block(B, 'patch', .15, .11, .016, F.at([.17, .535, .226], [-.2, .42, -.06]), { c: .005 }); F.block(B, 'patch', .13, .08, .016, F.at([-.2, .335, .232], [.1, -.5, .05]), { c: .005 }); F.hose(B, 'bare', [[-.3, .44, .135], [-.23, .45, .212], [-.13, .455, .252]], .006, 10); F.hose(B, 'bare', [[.13, .33, .243], [.22, .325, .214], [.29, .33, .14]], .006, 10);   // beads of weld
    const y = .455, z = .266; F.rod(B, 'dark', [0, y, z - .05], [0, y, z + .008], .092, .088, 28); F.ring(B, 'plate', [0, y, z + .008], [0, 0, 1], .088, .015, 28); F.rod(B, 'light', [0, y, z], [0, y, z + .014], .036, .036, 20); F.ring(B, 'light', [0, y, z + .013], [0, 0, 1], .062, .0085, 28); F.ring(B, 'brass', [0, y, z + .014], [0, 0, 1], .043, .005, 24);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; F.rod(B, 'brass', [Math.sin(a) * .045, y + Math.cos(a) * .045, z + .016], [Math.sin(a) * .078, y + Math.cos(a) * .078, z + .016], .0055, .0055, 6); if (i % 2) F.bolt(B, 'bare', V(Math.sin(a) * .103, y + Math.cos(a) * .103, z + .002), V(0, 0, 1), .009); }
    // back: a plate, two fuel tanks strapped on, a valve, the lines that feed the arms
    const back = [[.1, .24, .19, 0, -.01, 2.6], [.3, .28, .215, 0, -.01, 2.7], [.5, .32, .225, 0, -.015, 2.7], [.62, .25, .16, 0, -.02, 2.4]]; F.plate(B, 'plate', back, PI - 1.3, PI + 1.3, { t: .016 }); F.bolts(B, 'bare', back, 2.6, PI - 1.1, PI + 1.1, 8, .011); F.bolts(B, 'bare', back, .2, PI - 1.1, PI + 1.1, 8, .011);
    for (const s of SIDES) { const x = s * .105, zb = -.31; F.rod(B, 'patch', [x, .14, zb], [x, .5, zb], .078, .078, 22); F.ball(B, 'patch', [x, .5, zb], [.078, .05, .078]); F.ball(B, 'patch', [x, .14, zb], [.078, .05, .078]); F.rod(B, 'brass', [x, .54, zb], [x, .59, zb], .02); F.ring(B, 'bare', [x, .6, zb], [0, 1, .2], .03, .006, 14); for (const yy of [.22, .42]) F.ring(B, 'dark', [x, yy, zb], [0, 1, 0], .079, .009, 22);
      F.hose(B, 'hose', [[x, .57, zb], [s * .2, .68, zb + .02], [s * .3, .67, -.16], [s * .38, .6, -.13]], .016); F.hose(B, 'hose', [[x, .1, zb], [s * .17, .04, -.25], [s * .25, .1, -.13], [s * .262, .2, -.03]], .012); }
    F.block(B, 'dark', .1, .2, .08, F.at([0, .33, -.25]), { c: .01 }); F.rod(B, 'bare', [-.1, .33, -.33], [.1, .33, -.33], .011);
    // a collar that the helmet sits down in
    const col = [[.57, .225, .19, 0, .0, 2.2], [.655, .2, .178, 0, .018, 2.2], [.715, .19, .17, 0, .024, 2.2]]; F.plate(B, 'patch', col, .5, TAU - .5, { t: .014, seg: 28 }); F.bolts(B, 'bare', col, 1.4, .7, TAU - .7, 11, .009);
    // helmet: a bucket of flat sheet, a face welded on, slits to see and breathe through
    const pot = [[-.02, .128, .142, 0, .012, 2.7], [.1, .136, .154, 0, .01, 2.8], [.24, .134, .152, 0, .006, 2.8], [.315, .12, .136, 0, .002, 2.6], [.35, .078, .09, 0, 0, 2.3], [.356, .004, .004, 0, 0, 2]]; F.plate(H, 'plate', pot, -PI, PI, { t: 0, seg: 36 });
    const mask = [[-.035, .118, .15, 0, .02, 3], [.06, .138, .168, 0, .014, 3.2], [.17, .141, .17, 0, .012, 3.2], [.262, .136, .163, 0, .008, 3.1]]; F.plate(H, 'patch', mask, -1.02, 1.02, { t: .012, seg: 18 }); F.bolts(H, 'bare', mask, 2.8, -.86, .86, 6, .0085); for (const s of SIDES) F.bolts(H, 'bare', mask, [.25, 2.3], s * .94, s * .94, 4, .0085);
    const brow = [[.196, .147, .18, 0, .014, 3.2], [.222, .149, .184, 0, .013, 3.2], [.24, .142, .172, 0, .012, 3.2]]; F.plate(H, 'plate', brow, -.98, .98, { t: .014, seg: 18 });
    for (const s of SIDES) { F.block(H, 'hole', .064, .02, .02, F.at([s * .059, .178, .177], [0, s * .1, s * .1]), { c: .003 }); F.block(H, 'plate', .078, .008, .014, F.at([s * .06, .1615, .182], [0, s * .1, s * .1]), { c: .002 }); F.rod(H, 'dark', [s * .128, .12, -.005], [s * .158, .12, -.005], .036, .032, 14); F.bolt(H, 'bare', V(s * .157, .12, -.005), V(s, 0, 0), .014); F.hose(H, 'bare', [[s * .082, .15, .177], [s * .09, .08, .173], [s * .078, .0, .164]], .0045, 8); }
    F.block(H, 'hole', .112, .018, .02, F.at([0, .068, .177]), { c: .003 }); F.block(H, 'plate', .13, .009, .014, F.at([0, .0525, .18]), { c: .002 }); F.block(H, 'plate', .13, .009, .014, F.at([0, .0835, .183]), { c: .002 }); for (const x of [-.03, 0, .03]) F.rod(H, 'dark', [x, .055, .186], [x, .081, .187], .0032, .0032, 6); F.block(H, 'plate', .024, .075, .016, F.at([0, .128, .183], [-.02, 0, 0]), { c: .006, taper: [.6, 1] }); F.block(H, 'patch', .022, .016, .24, F.at([0, .352, 0]), { c: .006 });
    r.arms.forEach((a, i) => {
      const s = SIDES[i], U = a.shoulder, E = a.elbow, W = a.hand;
      // shoulder: a square guard of three sheets over a ball joint
      F.ball(U, 'dark', [0, 0, 0], .1); const cap = [[-.17, .142, .15, s * .012, 0, 3.4], [-.04, .152, .16, s * .008, 0, 3.4], [.07, .138, .148, 0, 0, 3.2], [.128, .085, .1, -s * .01, 0, 2.8], [.136, .006, .006, -s * .01, 0, 2]], mid = s * PI / 2; F.plate(U, 'plate', cap, mid - 2.0, mid + 2.0, { t: .016, seg: 30 }); F.bolts(U, 'bare', cap, .25, mid - 1.8, mid + 1.8, 11, .011); const lip = [[-.2, .154, .162, s * .014, 0, 3.4], [-.13, .158, .166, s * .013, 0, 3.4]]; F.plate(U, 'patch', lip, mid - 1.7, mid + 1.7, { t: .014, seg: 24 });
      F.block(U, 'patch', .012, .11, .15, F.at([s * .166, -.02, 0], [0, 0, s * .03]), { c: .005 }); for (const yy of [-.055, .015]) for (const zz of [-.055, .055]) F.bolt(U, 'bare', V(s * .172, yy, zz), V(s, 0, 0), .009);
      // upper arm: canvas, a ram, a strap
      F.plate(U, 'canvas', [[-.33, .066, .07, 0, 0, 2], [-.2, .078, .082, 0, 0, 2], [-.05, .08, .085, 0, 0, 2]], -PI, PI, { t: 0 }); F.ram(U, [s * .05, -.15, -.088], [s * .03, -.32, -.092], .016, .8); F.ring(U, 'dark', [0, -.245, 0], [0, 1, 0], .079, .009, 20);
      // elbow: a pinned hinge
      F.rod(E, 'dark', [-.082, 0, 0], [.082, 0, 0], .05, .05, 18); for (const q of SIDES) { F.block(E, 'plate', .014, .14, .07, F.at([q * .083, -.03, 0]), { c: .005 }); F.bolt(E, 'bare', V(q * .09, 0, 0), V(q, 0, 0), .022, .012); }
      // forearm: a drum wider than the arm in it, with flanges, and the flamethrower along the outside
      const drum = [[-.3, .098, .1, 0, 0, 2.3], [-.2, .108, .112, 0, 0, 2.3], [-.09, .104, .11, 0, 0, 2.3], [-.045, .086, .092, 0, 0, 2.2]]; F.plate(E, 'plate', drum, -PI, PI, { t: .012, seg: 28 }); for (const [k, m] of [[.12, 'patch'], [2.1, 'patch']]) { const w = row(drum, k), b = [[w[0] - .016, w[1] + .012, w[2] + .012, 0, 0, 2.3], [w[0] + .016, w[1] + .012, w[2] + .012, 0, 0, 2.3]]; F.plate(E, m, b, -PI, PI, { t: .012, seg: 28 }); F.bolts(E, 'bare', b, .5, -PI, PI * .83, 12, .008); } F.hose(E, 'bare', [[-s * .03, -.28, .103], [-s * .034, -.18, .114], [-s * .03, -.1, .111]], .005, 8);
      const fx = s * .142; F.block(E, 'dark', .04, .16, .05, F.at([s * .118, -.17, 0]), { c: .008 }); F.rod(E, 'patch', [fx, -.05, 0], [fx, -.27, 0], .03, .03, 18); F.rod(E, 'bare', [fx, -.27, 0], [fx, -.39, 0], .017, .017, 14); F.rod(E, 'dark', [fx, -.375, 0], [fx, -.44, 0], .024, .034, 18); F.rod(E, 'hole', [fx, -.4405, 0], [fx, -.4415, 0], .025, .025, 16); F.rod(E, 'brass', [fx + s * .036, -.2, 0], [fx + s * .036, -.41, 0], .006, .006, 8); F.hose(E, 'brass', [[fx + s * .036, -.41, 0], [fx + s * .034, -.45, 0], [fx + s * .012, -.462, 0]], .005, 8); F.hose(E, 'hose', [[fx, -.05, 0], [s * .15, .01, -.03], [s * .125, .045, -.075], [s * .07, .03, -.1]], .015); node('flamethrower_' + side(s), E, [fx, -.45, 0], [0, -1, 0]);
      glove(F, W, s, 1.16);
    });
    r.legs.forEach((L, i) => {
      const s = SIDES[i], N = r.knees[i], Ft = r.feet[i];
      F.plate(L, 'canvas', [[-.46, .088, .092, 0, 0, 2.1], [-.25, .112, .12, 0, 0, 2.1], [-.05, .125, .135, 0, 0, 2.1], [.02, .11, .12, 0, 0, 2.1]], -PI, PI, { t: 0 });
      const th = [[-.37, .112, .122, 0, .004, 2.7], [-.22, .128, .138, 0, .004, 2.7], [-.07, .137, .148, 0, .004, 2.7]]; F.plate(L, 'plate', th, -1.3 + s * .35, 1.3 + s * .35, { t: .014 }); F.bolts(L, 'bare', th, .2, -1.1 + s * .35, 1.1 + s * .35, 6, .01); F.bolts(L, 'bare', th, 1.8, -1.1 + s * .35, 1.1 + s * .35, 6, .01); for (const yy of [-.15, -.3]) F.ring(L, 'dark', [0, yy, 0], [0, 1, 0], .126 + yy * .03, .009, 22);
      F.ram(L, [s * .05, -.1, -.135], [s * .03, -.44, -.112], .019, .7);
      F.rod(N, 'dark', [-.1, 0, 0], [.1, 0, 0], .056, .056, 18); for (const q of SIDES) F.bolt(N, 'bare', V(q * .1, 0, 0), V(q, 0, 0), .026, .014); const kc = [[-.095, .078, .09, 0, .03, 3], [0, .094, .108, 0, .032, 3], [.085, .078, .086, 0, .03, 3]]; F.plate(N, 'patch', kc, -1.15, 1.15, { t: .016 }); F.bolts(N, 'bare', kc, 1, -.85, .85, 3, .011);
      // greave: flares down over the boot
      const gr = [[-.4, .138, .15, 0, .006, 2.8], [-.28, .126, .136, 0, .004, 2.7], [-.13, .12, .13, 0, 0, 2.6], [-.06, .1, .108, 0, 0, 2.4]]; F.plate(N, 'plate', gr, -PI, PI, { t: .014, seg: 30 }); F.bolts(N, 'bare', gr, .22, -1.2, 1.2, 7, .011); F.bolts(N, 'bare', gr, [.5, 2.4], s * 1.5, s * 1.5, 5, .011); const st = [[-.3, .14, .15, 0, .004, 2.8], [-.17, .134, .144, 0, .002, 2.7]]; F.plate(N, 'patch', st, -.7, .7, { t: .012 }); F.bolts(N, 'bare', st, .5, -.55, .55, 2, .012); F.ram(N, [-s * .075, -.1, -.125], [-s * .06, -.36, -.148], .015, .7);
      // boot: a block on a thick tread, a toe plate, a heel
      F.block(Ft, 'dark', .2, .035, .36, F.at([0, -.122, .05]), { c: .008 }); F.block(Ft, 'plate', .19, .1, .33, F.at([0, -.062, .048]), { c: .022, taper: [.8, .82] }); F.block(Ft, 'patch', .2, .065, .12, F.at([0, -.078, .172], [.12, 0, 0]), { c: .02, taper: [.86, .8] }); for (const x of [-.055, 0, .055]) F.bolt(Ft, 'bare', V(x, -.046, .175), V(0, 1, .12).normalize(), .01); F.block(Ft, 'patch', .17, .085, .05, F.at([0, -.07, -.115]), { c: .012 });
    });
    node('reactor', B, [0, y, z + .03], [0, 0, 1]); F.finish(); fig.userData.own = true; return fig;
  }
  // A hand of plates: a palm, three joints to a finger, half closed.
  function glove(F, W, s, k, n = 4, curl = .42) {
    const S = q => q * k; F.rod(W, 'dark', [0, S(.03), 0], [0, S(-.025), 0], S(.044), S(.05), 16); F.block(W, 'plate', S(.042), S(.1), S(.105), F.at([s * S(.004), S(-.06), 0]), { c: S(.012) }); F.block(W, 'patch', S(.014), S(.07), S(.085), F.at([s * S(.028), S(-.058), 0]), { c: S(.005) });
    const w = S(.105) / n; for (let f = 0; f < n; f++) { let p = V(0, S(-.108), S(.0525) - w * (f + .5)), a = curl * .55; const l = [S(.042), S(.033), S(.026)]; for (let j = 0; j < 3; j++) { const d = V(-s * Math.sin(a), -Math.cos(a), 0), e = p.clone().addScaledVector(d, l[j]); F.rod(W, j % 2 ? 'patch' : 'plate', p.toArray(), e.toArray(), w * .43, w * .38, 10); F.ball(W, 'dark', p.toArray(), w * .43); p = e; a += curl * .8; } F.ball(W, 'plate', p.toArray(), w * .37); }
    let p = V(-s * S(.012), S(-.035), S(.055)), a = .5; for (const l of [S(.045), S(.036)]) { const e = p.clone().add(V(-s * Math.sin(a) * l * .7, -Math.cos(a) * l, l * .42)); F.rod(W, 'plate', p.toArray(), e.toArray(), w * .5, w * .43, 10); F.ball(W, 'dark', p.toArray(), w * .5); p = e; a += .35; } F.ball(W, 'plate', p.toArray(), w * .43);
  }

  // ================================================================ heavy: the Iron Monger
  function monger() {
    const fig = skeleton('Iron Monger', { hip: 1.36, hipX: .33, thigh: .6, shin: .56, shoulder: [.8, .98, -.04], upper: .56, fore: .6, neck: [.98, .3] }), F = forge(SURF.heavy()), r = fig.rig, { trunk: B, head: H, body: P } = r;
    // pelvis: a cast block between two big bearings
    F.block(P, 'patch', .5, .26, .42, F.at([0, -.04, 0]), { c: .05, taper: [1.1, 1] }); F.plate(P, 'plate', [[-.34, .1, .2, 0, .06, 3], [-.16, .2, .28, 0, .02, 3], [.02, .27, .29, 0, 0, 3]], -.8, .8, { t: .03 }); F.plate(P, 'plate', [[-.28, .14, .22, 0, -.04, 3], [.04, .28, .28, 0, 0, 3]], PI - .8, PI + .8, { t: .03 }); for (const s of SIDES) { F.rod(P, 'dark', [s * .2, 0, 0], [s * .36, 0, 0], .15, .15, 26); F.block(P, 'plate', .05, .36, .34, F.at([s * .53, -.02, 0], [0, 0, s * .16]), { c: .025, taper: [1, .8] }); for (const z of [-.1, .1]) F.bolt(P, 'bare', V(s * .565, .04, z), V(s, .1, 0).normalize(), .02, .014); }
    // waist: rings and rams, no plate
    for (let i = 0; i < 5; i++) F.ring(B, i % 2 ? 'dark' : 'patch', [0, .12 + i * .055, 0], [0, 1, 0], .235 + i * .008, .036, 30); F.rod(B, 'dark', [0, .02, 0], [0, .42, 0], .22, .25, 26); for (const s of SIDES) { F.ram(B, [s * .2, .06, .2], [s * .36, .5, .27], .036, .8); F.ram(B, [s * .22, .06, -.2], [s * .38, .5, -.3], .04, .8); F.hose(B, 'hose', [[s * .1, .05, .26], [s * .13, .22, .36], [s * .16, .42, .38]], .022); F.hose(B, 'hose', [[s * .3, .05, .06], [s * .4, .24, .05], [s * .44, .46, .06]], .026); }
    const gut = [[.1, .23, .3, 0, .03, 2.8], [.26, .27, .36, 0, .03, 2.8], [.4, .33, .41, 0, .02, 2.8]]; F.plate(B, 'patch', gut, -.52, .52, { t: .03 }); F.bolts(B, 'bare', gut, 1, -.4, .4, 2, .018);
    // chest: a wedge, broadest at the shoulders, in overlapping plates
    const core = [[.38, .4, .38, 0, 0, 2.8], [.62, .58, .48, 0, 0, 2.9], [.88, .68, .52, 0, 0, 2.9], [1.08, .58, .44, 0, -.04, 2.7], [1.18, .34, .28, 0, -.1, 2.4], [1.215, .12, .1, 0, -.1, 2], [1.22, .004, .004, 0, -.1, 2]]; F.plate(B, 'patch', core, -PI, PI, { t: 0, seg: 44 });
    const front = [[.42, .42, .44, 0, .01, 2.9], [.6, .57, .54, 0, .01, 3], [.8, .655, .585, 0, .01, 3], [.93, .66, .56, 0, .0, 2.9]]; for (const s of SIDES) { F.plate(B, 'plate', front, s > 0 ? .1 : -1.16, s > 0 ? 1.16 : -.1, { t: .035, seg: 16 }); F.bolts(B, 'bare', front, .2, s * .3, s * 1.0, 4, .018); F.bolts(B, 'bare', front, [.5, 2.8], s * 1.08, s * 1.08, 4, .018); const pec = [[.68, .655, .615, 0, .01, 3], [.86, .7, .62, 0, .0, 3], [.985, .665, .52, 0, -.02, 2.8]]; F.plate(B, 'plate', pec, s > 0 ? .3 : -1.22, s > 0 ? 1.22 : -.3, { t: .03, seg: 14 }); F.bolts(B, 'bare', pec, 1.7, s * .45, s * 1.05, 4, .018);
      // ribs, the strakes that run up to the neck
      for (let i = 0; i < 3; i++) { const b = [[.44 + i * .09, .47 + i * .055, .45 + i * .03, 0, -.01, 2.8], [.505 + i * .09, .515 + i * .055, .48 + i * .03, 0, -.01, 2.8]]; F.plate(B, i % 2 ? 'patch' : 'plate', b, s > 0 ? 1.12 : -2.0, s > 0 ? 2.0 : -1.12, { t: .03, seg: 8 }); } F.block(B, 'patch', .1, .34, .1, F.at([s * .27, 1.02, .4], [-.85, s * .2, s * .1]), { c: .025, taper: [.7, 1] }); F.hose(B, 'hose', [[s * .16, .9, .5], [s * .21, 1.05, .4], [s * .16, 1.13, .16]], .024); }
    const y = .7, z = .585; F.rod(B, 'dark', [0, y, z - .14], [0, y, z + .03], .19, .18, 36); F.ring(B, 'plate', [0, y, z + .03], [0, 0, 1], .175, .03, 36); F.rod(B, 'light', [0, y, z + .02], [0, y, z + .04], .07, .07, 26); F.ring(B, 'light', [0, y, z + .04], [0, 0, 1], .118, .015, 36); F.ring(B, 'bare', [0, y, z + .042], [0, 0, 1], .084, .01, 30); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; F.rod(B, 'bare', [Math.sin(a) * .09, y + Math.cos(a) * .09, z + .046], [Math.sin(a) * .15, y + Math.cos(a) * .15, z + .046], .009, .009, 6); if (i % 2) F.bolt(B, 'bare', V(Math.sin(a) * .176, y + Math.cos(a) * .176, z + .055), V(0, 0, 1), .014); }
    // back: an engine, its stacks, the hump the arms hang from
    const back = [[.4, .42, .42, 0, -.01, 2.8], [.64, .6, .54, 0, -.02, 2.9], [.9, .7, .6, 0, -.03, 2.9], [1.1, .62, .52, 0, -.06, 2.8], [1.2, .4, .32, 0, -.1, 2.5], [1.25, .16, .12, 0, -.12, 2.2], [1.255, .01, .01, 0, -.12, 2]]; F.plate(B, 'plate', back, PI - 1.25, PI + 1.25, { t: .035, seg: 26 }); F.bolts(B, 'bare', back, 2.5, PI - 1.05, PI + 1.05, 9, .02); F.bolts(B, 'bare', back, .4, PI - 1, PI + 1, 7, .02); F.block(B, 'patch', .52, .56, .24, F.at([0, .8, -.66]), { c: .05, taper: [.86, .8] }); for (let i = 0; i < 5; i++) F.block(B, 'dark', .4, .03, .05, F.at([0, .62 + i * .08, -.775], [-.1, 0, 0]), { c: .008 });
    for (const s of SIDES) { F.rod(B, 'dark', [s * .36, .62, -.62], [s * .4, 1.24, -.74], .085, .075, 20); F.rod(B, 'plate', [s * .398, 1.2, -.733], [s * .406, 1.32, -.757], .094, .094, 20); F.rod(B, 'hole', [s * .4061, 1.3205, -.7571], [s * .4062, 1.322, -.7575], .07, .07, 18); F.rod(B, 'patch', [s * .3, .42, -.5], [s * .3, .3, -.62], .1, .13, 20); F.rod(B, 'hole', [s * .3, .299, -.6205], [s * .3, .297, -.622], .105, .105, 18); node('thruster_back_' + side(s), B, [s * .3, .29, -.63], [0, -.7, -.7]); F.hose(B, 'hose', [[s * .24, .56, -.72], [s * .5, .62, -.66], [s * .62, .84, -.5], [s * .74, .98, -.26]], .035); F.block(B, 'patch', .34, .16, .42, F.at([s * .52, 1.12, -.1], [0, 0, -s * .2]), { c: .045, taper: [.8, .85] }); }
    // the missile pod, on the left of the back, clear of the shoulder under it
    { const x = .5, yy = 1.43, zz = -.2; F.block(B, 'dark', .16, .22, .2, F.at([x, yy - .2, zz]), { c: .02 }); F.block(B, 'patch', .34, .25, .5, F.at([x, yy, zz]), { c: .035 }); F.block(B, 'plate', .37, .05, .4, F.at([x, yy + .12, zz - .03]), { c: .015 }); for (let k = 0; k < 6; k++) { const c = [x + (k % 3 - 1) * .1, yy + .035 - (k / 3 | 0) * .1, zz + .25]; F.ring(B, 'plate', c, [0, 0, 1], .04, .008, 16); F.rod(B, 'hole', [c[0], c[1], c[2] - .002], [c[0], c[1], c[2] + .003], .035, .035, 14); F.put(B, 'brass', new T.ConeGeometry(.024, .05, 12), F.at(c, [PI / 2, 0, 0])); } }
    // head: small, low between the shoulders, a visor and a jaw
    F.rod(H, 'dark', [0, -.12, -.1], [0, .06, -.02], .16, .13, 24); const pot = [[-.06, .13, .14, 0, .02, 2.6], [.06, .165, .19, 0, .02, 2.7], [.18, .17, .2, 0, .005, 2.7], [.28, .145, .17, 0, -.02, 2.5], [.335, .085, .1, 0, -.03, 2.2], [.345, .004, .004, 0, -.03, 2]]; F.plate(H, 'plate', pot, -PI, PI, { t: 0, seg: 36 });
    const face = [[-.075, .1, .16, 0, .04, 2.8], [.03, .15, .215, 0, .03, 3], [.13, .172, .23, 0, .018, 3], [.155, .172, .226, 0, .016, 3]]; F.plate(H, 'patch', face, -1, 1, { t: .02, seg: 18 }); const brow = [[.178, .178, .243, 0, .012, 3], [.215, .178, .236, 0, .005, 3], [.29, .152, .19, 0, -.012, 2.7]]; F.plate(H, 'plate', brow, -1.05, 1.05, { t: .022, seg: 18 }); F.block(H, 'plate', .05, .15, .05, F.at([0, .265, .165], [-.7, 0, 0]), { c: .015, taper: [.6, 1] });
    for (const s of SIDES) { F.block(H, 'light', .072, .013, .012, F.at([s * .076, .1665, .237], [0, s * .24, s * .14]), { c: .003 }); F.rod(H, 'dark', [s * .155, .1, -.01], [s * .2, .1, -.01], .055, .05, 18); F.block(H, 'plate', .035, .15, .09, F.at([s * .118, .02, .185], [0, s * .75, s * .16]), { c: .012, taper: [1, .8] }); F.hose(H, 'hose', [[s * .19, .08, -.02], [s * .24, -.02, -.02], [s * .22, -.12, -.1]], .016); } for (let i = 0; i < 4; i++) F.block(H, 'hole', .1 - i * .011, .011, .014, F.at([0, .045 - i * .024, .2435 - i * .007], [-.1, 0, 0]), { c: .002 });
    r.arms.forEach((a, i) => {
      const s = SIDES[i], U = a.shoulder, E = a.elbow, W = a.hand, mid = s * PI / 2;
      F.rod(U, 'dark', [-s * .22, 0, 0], [s * .1, 0, 0], .19, .19, 28); F.ball(U, 'dark', [0, 0, 0], .22); const cap = [[-.26, .28, .31, s * .05, 0, 2.7], [-.04, .315, .345, s * .04, 0, 2.7], [.16, .27, .3, s * .01, 0, 2.6], [.28, .15, .18, -s * .03, 0, 2.4], [.305, .006, .006, -s * .03, 0, 2]]; F.plate(U, 'plate', cap, mid - 1.95, mid + 1.95, { t: .035, seg: 36 }); F.bolts(U, 'bare', cap, .25, mid - 1.7, mid + 1.7, 9, .02);
      const over = [[-.12, .335, .3, s * .05, 0, 2.8], [.06, .325, .29, s * .04, 0, 2.8], [.2, .25, .22, s * .02, 0, 2.6]]; F.plate(U, 'patch', over, mid - .8, mid + .8, { t: .03, seg: 14 }); F.bolts(U, 'bare', over, .4, mid - .6, mid + .6, 3, .02); F.plate(U, 'plate', [[-.36, .24, .26, s * .05, 0, 2.7], [-.22, .275, .3, s * .05, 0, 2.7]], mid - 1.6, mid + 1.6, { t: .03, seg: 26 });
      // upper arm: a strut with rams either side
      F.rod(U, 'dark', [0, -.1, 0], [0, -.56, 0], .12, .11, 24); F.plate(U, 'patch', [[-.5, .15, .165, 0, 0, 2.5], [-.32, .175, .19, 0, 0, 2.5]], mid - 1.3, mid + 1.3, { t: .025 }); F.ram(U, [0, -.2, .17], [0, -.55, .16], .036, .8); F.ram(U, [0, -.2, -.17], [0, -.55, -.16], .036, .8);
      F.rod(E, 'dark', [-.19, 0, 0], [.19, 0, 0], .13, .13, 28); for (const q of SIDES) { F.rod(E, 'plate', [q * .17, 0, 0], [q * .21, 0, 0], .145, .13, 28); F.bolt(E, 'bare', V(q * .21, 0, 0), V(q, 0, 0), .05, .03); }
      // forearm: the biggest part of the arm
      F.rod(E, 'dark', [0, -.08, 0], [0, -.6, 0], .13, .12, 22); const fa = [[-.56, .185, .2, 0, 0, 2.7], [-.4, .225, .245, 0, 0, 2.7], [-.2, .235, .255, 0, 0, 2.7], [-.08, .185, .2, 0, 0, 2.6]]; F.plate(E, 'plate', fa, mid - 2.35, mid + 2.35, { t: .03, seg: 36 }); F.bolts(E, 'bare', fa, .25, mid - 2.1, mid + 2.1, 9, .017); const fb = [[-.47, .235, .25, 0, 0, 2.8], [-.24, .26, .275, 0, 0, 2.8]]; F.plate(E, 'patch', fb, mid - .9, mid + .9, { t: .03 }); F.bolts(E, 'bare', fb, .5, mid - .7, mid + .7, 4, .02); F.ring(E, 'patch', [0, -.57, 0], [0, 1, 0], .165, .03, 28); F.hose(E, 'hose', [[-s * .1, .06, -.17], [-s * .17, -.12, -.23], [-s * .17, -.36, -.22], [-s * .1, -.56, -.14]], .025);
      if (s < 0) {   // the gun: six barrels in two collars on the back of the right forearm, fed by a belt from behind
        const zg = -.0, xg = -.36; F.block(E, 'dark', .16, .3, .2, F.at([-.29, -.26, zg]), { c: .025 }); F.rod(E, 'patch', [xg, -.1, zg], [xg, -.42, zg], .1, .1, 24); F.rod(E, 'plate', [xg, -.4, zg], [xg, -.46, zg], .112, .112, 24); const gun = new T.Group(); gun.name = 'barrels'; gun.position.set(xg, -.46, zg); E.add(gun); for (let k = 0; k < 6; k++) { const q = k / 6 * TAU, c = [Math.cos(q) * .062, 0, Math.sin(q) * .062]; F.rod(gun, 'dark', c, [c[0], -.56, c[2]], .021, .021, 12); F.rod(gun, 'hole', [c[0], -.5601, c[2]], [c[0], -.5615, c[2]], .013, .013, 10); } for (const yy of [-.12, -.34, -.53]) F.rod(gun, 'patch', [0, yy, 0], [0, yy - .025, 0], .094, .094, 24); F.rod(gun, 'bare', [0, 0, 0], [0, -.5, 0], .02); fig.rig.barrels = gun; node('gun_right', E, [xg, -1.05, zg], [0, -1, 0]);
        // rounds from a box on top of the forearm down into the breech
        F.block(E, 'patch', .2, .3, .17, F.at([-.17, -.24, .31]), { c: .03 }); F.block(E, 'dark', .15, .04, .12, F.at([-.17, -.41, .31]), { c: .01 }); for (let k = 0; k < 9; k++) { const p = K.curve([[-.27, -.24, .33], [-.345, -.245, .3], [-.385, -.25, .2], [-.37, -.25, .09]]).getPoint(k / 8); F.rod(E, 'brass', [p.x, p.y - .05, p.z], [p.x, p.y + .05, p.z], .014, .014, 8); }
      }
      glove(F, W, s, 2.35, 3, .5);
    });
    r.legs.forEach((L, i) => {
      const s = SIDES[i], N = r.knees[i], Ft = r.feet[i], out = s * .3;
      F.ball(L, 'dark', [0, 0, 0], .19); F.rod(L, 'dark', [0, -.05, 0], [0, -.6, 0], .15, .13, 24); const th = [[-.5, .19, .21, 0, .01, 2.7], [-.3, .235, .26, s * .01, .01, 2.8], [-.08, .24, .265, s * .02, .01, 2.8], [.04, .2, .22, s * .02, 0, 2.6]]; F.plate(L, 'plate', th, -1.45 + out, 1.45 + out, { t: .03, seg: 24 }); F.bolts(L, 'bare', th, .3, -1.2 + out, 1.2 + out, 6, .018); F.bolts(L, 'bare', th, 2, -1.2 + out, 1.2 + out, 6, .018); F.plate(L, 'patch', [[-.42, .25, .27, s * .01, .012, 2.8], [-.2, .265, .285, s * .015, .012, 2.8]], -.6 + out, .6 + out, { t: .025 }); F.plate(L, 'patch', [[-.44, .19, .2, 0, -.02, 2.6], [-.12, .22, .235, 0, -.02, 2.6]], PI - .75, PI + .75, { t: .025 }); F.ram(L, [-s * .16, -.1, -.13], [-s * .13, -.58, -.12], .04, .8); F.ram(L, [s * .19, -.14, -.17], [s * .15, -.58, -.14], .034, .8);
      F.rod(N, 'dark', [-.19, 0, 0], [.19, 0, 0], .13, .13, 28); for (const q of SIDES) { F.rod(N, 'plate', [q * .17, 0, 0], [q * .215, 0, 0], .14, .125, 28); F.bolt(N, 'bare', V(q * .215, 0, 0), V(q, 0, 0), .05, .03); } const kc = [[-.17, .13, .16, 0, .06, 3], [0, .165, .195, 0, .065, 3], [.16, .125, .15, 0, .05, 3]]; F.plate(N, 'plate', kc, -1, 1, { t: .035 }); F.bolts(N, 'bare', kc, 1, -.7, .7, 3, .02);
      const sh = [[-.5, .255, .28, 0, .01, 2.9], [-.36, .245, .265, 0, .01, 2.9], [-.18, .22, .24, 0, .005, 2.8], [-.07, .17, .19, 0, 0, 2.6]]; F.rod(N, 'dark', [0, -.05, 0], [0, -.56, 0], .14, .14, 22); F.plate(N, 'plate', sh, -1.75, 1.75, { t: .032, seg: 28 }); F.bolts(N, 'bare', sh, .2, -1.4, 1.4, 8, .018); F.plate(N, 'patch', [[-.44, .27, .295, 0, .012, 2.9], [-.2, .245, .265, 0, .01, 2.9]], -.62, .62, { t: .028 }); F.plate(N, 'patch', [[-.46, .23, .25, 0, -.02, 2.7], [-.14, .2, .22, 0, -.02, 2.6]], PI - 1.05, PI + 1.05, { t: .028 }); for (const q of SIDES) F.ram(N, [q * .1, -.06, -.2], [q * .1, -.52, -.24], .032, .8);
      // foot: two toes and a heel on a plate
      F.rod(Ft, 'dark', [-.15, 0, 0], [.15, 0, 0], .085, .085, 20); F.block(Ft, 'plate', .4, .13, .5, F.at([0, -.09, .03]), { c: .04, taper: [.72, .72] }); F.block(Ft, 'dark', .43, .05, .62, F.at([0, -.175, .06]), { c: .012 }); for (const q of SIDES) { F.block(Ft, 'patch', .19, .11, .22, F.at([q * .107, -.115, .3], [.16, 0, 0]), { c: .03, taper: [.85, .72] }); F.bolt(Ft, 'bare', V(q * .107, -.06, .29), V(0, 1, .16).normalize(), .02, .014); } F.block(Ft, 'patch', .3, .14, .13, F.at([0, -.115, -.24], [-.12, 0, 0]), { c: .03, taper: [.8, .7] }); node('thruster_' + side(s), Ft, [0, -.2, .03], [0, -1, 0]);
    });
    node('reactor', B, [0, y, z + .07], [0, 0, 1]); F.finish(); fig.userData.own = true; return fig;
  }

  // ================================================================ articulated: the Mark II and the Mark III on the jointed Iron Man
  const FINISH = {
    mark2: { red: ['#ccd1d6', .22, .82], gold: ['#b4bac0', .26, .82], dark: '#3a3e43', trim: ['#a3a9af', .3, .82], light: '#dcf3ff' },
    mark3: { red: ['#a00f17', .24, .78], gold: ['#cf963a', .26, .8], dark: '#1b1c1f', trim: ['#7e0b12', .3, .78], light: '#dcf3ff' },
  };
  // The pose comes first: the figure's shell is laid on its joints once, and only then takes its finish, so its panel lines stay where they are.
  // In core/characters.js wrist.bend is how far a wrist turns back. Here, as in core/flight.js, it is the most it may: it turns as far as the palm asks.
  function wrists(arms) { for (const a of arms) { const lay = a.orient, W = a.wrist, d = V(), h = V(); a.orient = () => { const most = W.bend; if (!W.axis) { d.subVectors(a.hand.position, a.elbow.position).normalize(); const up = -h.fromArray(W.hint).normalize().dot(d); W.bend = clamp(Math.asin(clamp(up, -1, 1)), -most, most); } lay(); W.bend = most; }; } }
  // The figure's head node is in the middle of the helmet. Turned about that point, a head tipped back for flight swings its base off the neck; so it
  // turns about the top of the neck instead. The node keeps its place, its scale and the meaning of its rotation: only its matrix differs.
  const NECK = [0, .662, -.008];
  function hinge(head) { const n = V(...NECK), arm = V(), at = V(); head.updateMatrix = function () { arm.copy(this.position).sub(n).applyQuaternion(this.quaternion); this.matrix.compose(at.copy(n).add(arm), this.quaternion, this.scale); this.matrixWorldNeedsUpdate = true; }; }
  function articulated(S, name, p) {
    const C = FINISH[name], fig = CH.figure({ add: () => {}, up: () => {}, scene: S.scene, cam: S.cam }, 'ironman', 0, 0, { pose: 'stand', lod: 0 }), r = fig.rig; hinge(r.head); fig.updateMatrixWorld(true);
    { const b = new T.Box3().setFromObject(fig); fig.userData.rest = { y: r.body.position.y, sole: Math.min(...r.feet.map(f => f.getWorldPosition(V()).y)) - b.min.y}; } fig.userData.armor = name; wrists(r.arms); pose(fig, p); CH.settle(fig, 0);
    const paint = (m, [c, rough, met], tag) => once(`${name} ${tag} ${m.uuid}`, () => { const k = m.clone(); k.defines = { ...m.defines }; k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; k.color.set(c); k.roughness = rough; k.metalness = met; k.envMapIntensity = 1.2; return k; });
    fig.traverse(o => { if (!o.isMesh || !o.material.color) return; o.userData.dynamic = true; const h = o.material.color.getHexString(); if (h === 'c21c28') o.material = paint(o.material, C.red, 'red'); else if (h === 'e2aa48') o.material = paint(o.material, C.gold, 'gold'); else if (h === '1d2126' && name === 'mark2') o.material = paint(o.material, [C.dark, .5, .6], 'joint'); });
    const own = (key, c) => once(name + key, () => { const m = metal(name + key + ' sheet', { base: '#f4f4f4', tone: 8, scratch: name === 'mark2' ? 240 : 70, seed: 51 }, c[1], c[2], .0008, 1.2); m.color.set(c[0]); return m; });
    dress(fig, r, forge({ plate: own(' shell', C.red), patch: own(' trim', C.trim), gold: own(' second', C.gold), dark: plain('suit dark', '#17181b', .5, .6), bare: plain('suit bare', '#aeb4ba', .25, .85), light: glow('suit light', C.light, 2.6), hole: plain('suit hole', '#060607', 1, 0, 0) })); pack(fig, [r.body, r.trunk, r.head, ...r.legs, ...r.knees, ...r.feet, ...r.arms.flatMap(a => [a.shoulder, a.elbow, a.hand, a.palm])]); return fig;
  }
  // One mesh for each moving joint and surface: what hangs from a joint without a joint of its own in between moves with it.
  function pack(fig, joints) {
    const J = new Set([fig, ...joints.filter(Boolean)]), bins = new Map(), v = V(); fig.updateMatrixWorld(true);
    fig.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position?.count) return; let j = o.parent, seen = o.visible; while (!J.has(j)) { seen = seen && j.visible; j = j.parent; } const A = o.geometry.attributes, k = j.uuid + o.material.uuid + !!A.color + o.castShadow; if (!bins.has(k)) bins.set(k, { j, m: o.material, cast: o.castShadow, color: !!A.color, list: [], all: [] }); bins.get(k).all.push(o); if (seen) bins.get(k).list.push(o); });
    for (const b of bins.values()) {
      const pos = [], nor = [], uv = [], col = [], idx = [], inv = b.j.matrixWorld.clone().invert(), m = new T.Matrix4(), n = new T.Matrix3();
      for (const o of b.list) { const g = o.geometry, A = g.attributes, at = pos.length / 3, c = g.index ? g.index.count : A.position.count; if (!A.normal) g.computeVertexNormals(); m.multiplyMatrices(inv, o.matrixWorld); n.getNormalMatrix(m); const turn = m.determinant() < 0;
        for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(n).normalize(); nor.push(v.x, v.y, v.z); uv.push(A.uv ? A.uv.getX(i) : 0, A.uv ? A.uv.getY(i) : 0); if (b.color) col.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); }
        for (let i = 0; i < c; i += 3) { const q = d => at + (g.index ? g.index.getX(i + d) : i + d); idx.push(q(0), q(turn ? 2 : 1), q(turn ? 1 : 2)); } }
      for (const o of b.all) o.parent.remove(o); if (!pos.length) continue;
      const g = new T.BufferGeometry(); for (const [k, a, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ...(b.color ? [['color', col, 3]] : [])]) g.setAttribute(k, new T.Float32BufferAttribute(a, w)); g.setIndex(idx);
      const o = new T.Mesh(g, b.m); o.name = b.j.name + ' part'; o.castShadow = b.cast; o.receiveShadow = true; o.userData.dynamic = true; b.j.add(o);
    }
  }
  // The plates both suits carry over the jointed figure: shoulders, gauntlets, hip pods, back flaps, calves and boots.
  function dress(fig, r, F) {
    fig.updateMatrixWorld(true); const down = V(0, -1, 0);
    // neck: a dark column that stays inside the helmet however far it tips, ribs at the throat, and a collar that stands up round the jaw
    { const B = r.trunk, z = NECK[2], col = [[.57, .078, .08, 0, z, 2], [.64, .07, .074, 0, z, 2], [.7, .066, .07, 0, z + .002, 2], [.75, .056, .058, 0, z + .006, 2]]; F.plate(B, 'dark', col, -PI, PI, { t: 0, seg: 28 });
      for (const y of [.668, .688, .708]) F.ring(B, 'dark', [0, y, z + .001], [0, 1, 0], .069, .005, 28);
      F.plate(B, 'plate', [[.575, .112, .108, 0, z - .004, 2.1], [.62, .095, .094, 0, z - .002, 2.1], [.662, .09, .09, 0, z, 2.1]], .42, PI * 2 - .42, { t: .01, seg: 30 }); F.plate(B, 'patch', [[.57, .104, .106, 0, z, 2.1], [.612, .09, .096, 0, z + .002, 2.1], [.634, .086, .092, 0, z + .002, 2.1]], -.5, .5, { t: .008, seg: 10 }); }
    // a frame at a joint whose -y runs along the limb to the next one
    const limb = (o, to) => { const d = o.worldToLocal(to.getWorldPosition(V())), g = new T.Group(); g.name = 'limb'; g.quaternion.setFromUnitVectors(down, d.clone().normalize()); o.add(g); g.L = d.length(); return g; };
    r.arms.forEach((a, i) => {
      const s = SIDES[i], mid = s * PI / 2, U = limb(a.shoulder, a.elbow), E = limb(a.elbow, a.hand), H = r.hands[i];
      const cap = [[-.125, .112, .118, s * .004, 0, 2.3], [-.05, .122, .13, s * .002, 0, 2.4], [.03, .112, .122, -s * .004, 0, 2.3], [.085, .07, .082, -s * .014, 0, 2.2], [.104, .02, .026, -s * .022, 0, 2]]; F.plate(U, 'plate', cap, mid - 1.5, mid + 1.5, { t: .01, seg: 24 }); F.plate(U, 'patch', [[-.142, .108, .114, s * .004, 0, 2.3], [-.108, .118, .125, s * .003, 0, 2.3]], mid - 1.35, mid + 1.35, { t: .01, seg: 20 }); F.plate(U, 'gold', [[-.045, .13, .1, s * .002, 0, 2.4], [.028, .121, .092, -s * .004, 0, 2.3]], mid - .5, mid + .5, { t: .009, seg: 8 });
      // gauntlet: a sleeve that flares to the wrist, and a flap on its outside
      const gl = [[-.27, .078, .082, 0, 0, 2.5], [-.2, .09, .094, 0, 0, 2.5], [-.11, .096, .1, 0, 0, 2.4], [-.05, .084, .088, 0, 0, 2.3]]; F.plate(E, 'plate', gl, mid - 1.75, mid + 1.75, { t: .009, seg: 24 }); F.plate(E, 'patch', [[-.235, .096, .062, 0, 0, 2.8], [-.12, .108, .07, 0, 0, 2.8]], mid - .75, mid + .75, { t: .01, seg: 10 }); F.plate(E, 'gold', [[-.285, .076, .08, 0, 0, 2.5], [-.262, .085, .089, 0, 0, 2.5]], -PI, PI, { t: .008, seg: 24 });
    });
    r.knees.forEach((N, i) => {
      const s = SIDES[i], G = limb(N, r.feet[i]), L = G.L, k = -L;
      // calf: a shell behind, two flaps, a cuff over the ankle
      F.plate(G, 'plate', [[k * .8, .088, .098, 0, -.004, 2.4], [k * .52, .108, .122, 0, -.008, 2.4], [k * .3, .108, .124, 0, -.01, 2.4], [k * .2, .092, .1, 0, -.008, 2.3]], PI - 1.35, PI + 1.35, { t: .01, seg: 22 }); for (const q of SIDES) F.plate(G, 'patch', [[k * .66, .112, .124, 0, -.01, 2.6], [k * .34, .121, .135, 0, -.012, 2.6]], PI + q * .62 - .42, PI + q * .62 + .42, { t: .01, seg: 7 });
      F.plate(G, 'plate', [[k * 1.04, .098, .108, 0, .004, 2.6], [k * .94, .094, .102, 0, .002, 2.5], [k * .82, .09, .098, 0, 0, 2.4]], -PI, PI, { t: .01, seg: 28 }); F.plate(G, 'gold', [[k * .835, .096, .104, 0, 0, 2.4], [k * .8, .095, .103, 0, 0, 2.4]], -PI, PI, { t: .009, seg: 28 });
      // boot, on the ground under the foot whatever the foot's own frame is
      const B = r.feet[i], y = -fig.userData.rest.sole, Q = new T.Group(); Q.name = 'boot'; Q.position.y = y; B.add(Q); F.block(Q, 'dark', .128, .026, .335, F.at([0, .013, .045]), { c: .006 }); F.block(Q, 'plate', .124, .078, .31, F.at([0, .062, .042]), { c: .022, taper: [.72, .74] }); F.block(Q, 'plate', .122, .055, .13, F.at([0, .052, .142], [.16, 0, 0]), { c: .02, taper: [.78, .62] }); F.block(Q, 'gold', .05, .012, .13, F.at([0, .1, .1], [.3, 0, 0]), { c: .004 }); F.block(Q, 'patch', .112, .07, .05, F.at([0, .06, -.104], [-.14, 0, 0]), { c: .014, taper: [.8, .8] });
      node('thruster_' + side(s), Q, [0, 0, .03], [0, -1, 0]);
    });
    // hip pods, and two flaps that lie on the back
    for (const s of SIDES) { const p = CH.surface(fig, s * PI / 2, .0, .012), x = Math.max(Math.abs(p.x ?? p[0]), .15); F.rod(r.trunk, 'plate', [s * (x - .03), -.02, 0], [s * (x + .02), -.03, 0], .058, .05, 24); F.ring(r.trunk, 'gold', [s * (x + .019), -.03, 0], [s, -.2, 0], .036, .006, 20); F.rod(r.trunk, 'dark', [s * (x + .016), -.0295, 0], [s * (x + .022), -.031, 0], .03, .03, 18); }
    for (const s of SIDES) { const g = [], nu = 6, nv = 8, idx = [], uv = []; for (const off of [.018, .004]) for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const y = lerp(.3, .52, v / nv), p = CH.surface(fig, PI + s * lerp(.14, .62, u / nu) * lerp(.8, 1, v / nv), y, off * (off > .01 && (u % nu === 0 || v % nv === 0) ? .75 : 1)); g.push(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]); uv.push(u * .02, v * .03); } const w = nu + 1, n = w * (nv + 1), tri = (a, b, c) => idx.push(...(s < 0 ? [a, b, c] : [a, c, b])); for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = v * w + u; tri(a, a + 1, a + w + 1); tri(a, a + w + 1, a + w); } const rim = (a, b) => { tri(a, a + n, b + n); tri(a, b + n, b); }; for (let u = 0; u < nu; u++) { rim(u, u + 1); rim(nv * w + u + 1, nv * w + u); } for (let v = 0; v < nv; v++) { rim((v + 1) * w, v * w); rim(v * w + nu, (v + 1) * w + nu); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(g, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); F.put(r.trunk, 'plate', q); }
    // a bezel that seats the reactor in the chest
    F.ring(r.trunk, 'bare', [0, .45, .198], [0, 0, 1], .073, .009, 32); node('reactor', r.trunk, [0, .45, .225], [0, 0, 1]);
    for (const [i, s] of SIDES.entries()) node('repulsor_' + side(s), r.arms[i].palm || r.hands[i], [0, -.052, .032], [0, 0, 1]);
    F.finish();
  }

  // ================================================================ the list
  const SUITS = {
    mark1: { label: 'Iron Man, Mark I', family: 'scrap', make: mark1, poses: { stand: { hip: [[-.05, .06], [.04, .06]], knee: [.08, .03], hand: [.5, -.03, .06] }, walk: { hand: [[.52, .02, -.08], [.52, .05, .26]] } } },
    mark2: { label: 'Iron Man, Mark II', family: 'articulated', make: (S, p) => articulated(S, 'mark2', p), poses: {} },
    mark3: { label: 'Iron Man, Mark III', family: 'articulated', make: (S, p) => articulated(S, 'mark3', p), poses: {} },
    monger: { label: 'Iron Monger', family: 'heavy', make: monger, poses: { stand: { bend: .04, hip: [[-.1, .1], [.06, .1]], knee: [.16, .06], hand: [.62, -.02, .14] }, walk: { bend: .1, hand: [[.62, .06, -.02], [.62, .08, .3]] } } },
  };
  function build(S, name, { x = 0, y = 0, z = 0, ry = 0, scale = 1, pose: p = 'stand' } = {}) {
    const d = SUITS[name]; if (!d) throw new RangeError('Unknown suit ' + name); const fig = d.make(S, p); fig.userData.armor = name; fig.name = d.label; pose(fig, p); if (scale !== 1) fig.scale.multiplyScalar(scale); fig.position.set(x, y, z); fig.rotation.y = ry; S.add(fig); ground(fig); return fig;
  }
  const figure = (S, name, o) => build({ add: () => {}, up: () => {}, scene: S.scene, cam: S.cam }, name, o);
  return { SUITS, POSES, build, figure, pose, ground, node };
})();
