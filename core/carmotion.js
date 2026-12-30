// 616 | vehicles in motion, and things that change size. For any vehicle of core/cars.js and for any object; no scene, story or
// character in it. Everything is a function of the time t it is given: the same t gives the same picture, in a still or a loop.
//
//   const road = CARMOTION.road(points, heights, { half, lift })   a road's centre line, [x, z] every metre or so, and its height at each
//     road.length, road.at(s, w) -> { x, y, z, ry }   s metres along it, w metres to the left      road.ground(x, z) -> height
//     road.curve(s)   how sharply it turns there, 1/m, + to the left                               road.index(i) -> s of point i
//   const car = CARMOTION.vehicle('van', { col, dirt, lit, brake ... })     a THREE.Group: a body and wheels of its own (options as CARS.add)
//     car.place(pose, ground)   sets it down. Its tyres are fitted to ground(x, z), each on its own suspension.
//       { x, z, ry }            where it is and which way it faces (front +z, + turns left)
//       steer, spin             front wheels (radians, + left), how far the wheels have rolled (metres)
//       roll, pitch, heave      the body on its springs: + to the right, + nose down, metres up
//       lean                    the whole vehicle tipped up on two wheels, radians, + on to the right-hand pair
//       air: { x, y, z, rx, rz }  off the ground: where its middle is, nose down, tipped right; the wheels hang
//       size                    1 is life size; the tyres still sit on the ground
//     car.contacts   for each wheel { x, y, z, gap, up }: its lowest point, metres above the ground, whether it hangs clear
//     car.seat(name, figure)    'driver' | 'passenger' | 'rearLeft' | 'rearRight': puts an object in that seat, where it stays. The glass is
//                               then clear and there is a cabin. A figure is seated, in metres, front +z, origin on the cabin floor.
//   CARMOTION.drive(road, { s: t => metres, w, slide, wb })   -> t => pose. Works out heading, steering, roll and pitch from how
//                               s changes with t. slide: how far the tail is out, radians, + nose to the left; the wheels steer against it.
//   CARMOTION.marks(car, pose, ground, { from, to, wheels, width, dark })      tyre marks, laid down as t passes; .set(t)
//   CARMOTION.kickUp(car, pose, ground, { from, to, rate, wheels, col ... })   -> a list of puffs off its tyres, for puffs()
//   CARMOTION.puffs(list, { sun })      smoke and dust; .set(t)     CARMOTION.flecks(list)    leaves, petals, chips; .set(t)
//
//   CARMOTION.resize(object, o)      from one size to another, for a vehicle, a person or a prop
//     from, to        sizes, 1 as it was made          at: [x, y, z]   the point of the object that keeps its place (default: its feet)
//     start, dur      when; or call .show(k) with how far along it is, 0 to 1, for a still       size: t => size   instead of these four
//     place: (t, size) => matrix   for an object that also moves. A vehicle: give `car`, `pose` and `ground` instead
//     ghosts, gap     how many outlines of its earlier sizes trail it, and seconds between them (while it grows, of the sizes to come:
//                     the earlier ones are inside it)      tint, strength
//     bend            0..1 how much the air round it bends the picture (needs S; not on phones)
//     .set(t)         shows it at t        .group   add this to the scene (the object itself stays where it is)      .size(t)
window.CARMOTION = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor, sqrt, exp, log } = Math;
  const lerp = (a, b, u) => a + (b - a) * u, clamp = (x, a, b) => min(b, max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rand = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };

  // ---------------------------------------------------------------- a road
  function road(P, h, o = {}) {
    const n = P.length, W = o.half || 3, lift = o.lift || 0, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const D = P.map((p, i) => { const a = P[max(0, i - 2)], b = P[min(n - 1, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    const seg = s => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= s ? a = m : b = m; } return [a, (s - S[a]) / (S[a + 1] - S[a])]; };
    const dir = s => { const [i, u] = seg(clamp(s, 0, S[n - 1])), x = lerp(D[i][0], D[i + 1][0], u), z = lerp(D[i][1], D[i + 1][1], u); return atan2(x, z); };
    // which cross-section of the road a point lies on
    const ground = (x, z) => {
      let m = 1e9, j = 0; const d = i => (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; for (let i = 0; i < n; i += 4) { const q = d(i); if (q < m) { m = q; j = i; } } for (let i = max(0, j - 4), e = min(n - 1, j + 4); i <= e; i++) { const q = d(i); if (q <= m) { m = q; j = i; } }
      const f = i => (x - P[i][0]) * D[i][0] + (z - P[i][1]) * D[i][1]; let i = j; while (i > 0 && f(i) < 0) i--; while (i < n - 2 && f(i + 1) > 0) i++; i = min(i, n - 2);
      const g = u => { const dx = lerp(D[i][0], D[i + 1][0], u), dz = lerp(D[i][1], D[i + 1][1], u); return (x - lerp(P[i][0], P[i + 1][0], u)) * dx + (z - lerp(P[i][1], P[i + 1][1], u)) * dz; };
      let a = 0, b = 1, A = g(0), B = g(1), u = A / (A - B || 1); for (let k = 0; k < 3; k++) { const q = g(u); q > 0 ? (a = u, A = q) : (b = u, B = q); u = a + (b - a) * A / (A - B || 1); }
      return lerp(h[i], h[i + 1], clamp(u, 0, 1)) + lift;
    };
    const at = (s, w = 0) => { const [i, u] = seg(clamp(s, 0, S[n - 1])), ry = dir(s), x = lerp(P[i][0], P[i + 1][0], u) + cos(ry) * w, z = lerp(P[i][1], P[i + 1][1], u) - sin(ry) * w; return { x, z, y: ground(x, z), ry }; };
    const curve = s => { let d = dir(s + 1.6) - dir(s - 1.6); d = atan2(sin(d), cos(d)); return d / 3.2; };
    return { length: S[n - 1], half: W, at, dir, curve, ground, index: i => S[clamp(floor(i), 0, n - 2)] + (i - floor(i)) * (S[floor(i) + 1] - S[floor(i)] || 0) };
  }

  // Heading, steering, roll and pitch out of a car's progress along a road.
  function drive(R, o) {
    const s = o.s, w = o.w || (() => 0), slide = o.slide || (() => 0), H = .12, wb = o.wb || 2.8, soft = o.soft ?? 1;
    return t => {
      const a = s(t - H), b = s(t), c = s(t + H), v = (c - a) / (2 * H), acc = (c - 2 * b + a) / (H * H), p = R.at(b, w(t)), k = R.curve(b), sl = slide(t), dw = (w(t + H) - w(t - H)) / max(.5, abs(c - a)), e = o.pose ? o.pose(t) : {};
      return { x: p.x, z: p.z, ry: p.ry + sl + Math.atan(dw), steer: clamp(Math.atan(wb * k * 1.1) - sl * 1.15, -.62, .62), spin: b, roll: clamp(v * v * k * .0075 * soft, -.1, .1), pitch: clamp(-acc * .0065 * soft, -.06, .06), v, slip: abs(sl) * v, ...e };
    };
  }

  // ---------------------------------------------------------------- a vehicle with wheels of its own
  const GLASS = 2, cut = {}, MATS = {};
  // The library's mesh of one shape, taken apart: body, glass, and each wheel about its own hub. Parts it does not wear are left out.
  function pieces(shape, lod, mask) {
    const key = [shape, lod, mask].join(); if (cut[key]) return cut[key];
    const g = CARS.geo(shape, lod), ix = g.index.array, p = g.attributes.position.array, f = g.attributes.aSurf.array, body = [], glass = [], wh = [];
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i], v = Math.round(f[a * 2 + 1]), part = v & 2047, less = v >> 11, own = part & 1023; if ((mask & own) !== own || mask & less) continue; (part & 1024 ? wh : Math.round(f[a * 2]) === GLASS ? glass : body).push(ix[i], ix[i + 1], ix[i + 2]); }
    // the wheels: by side, then by gaps along the length
    const hubs = []; for (const side of [1, -1]) { const t = []; for (let i = 0; i < wh.length; i += 3) { const x = (p[wh[i] * 3] + p[wh[i + 1] * 3] + p[wh[i + 2] * 3]) / 3; if (x * side > 0) t.push([(p[wh[i] * 3 + 2] + p[wh[i + 1] * 3 + 2] + p[wh[i + 2] * 3 + 2]) / 3, i]); }
      t.sort((a, b) => a[0] - b[0]); let c = null, end = -1e9; for (const [z, i] of t) { if (!c || z - end > .16) { c = { ix: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; hubs.push(c); } end = z; for (let k = 0; k < 3; k++) { const q = wh[i + k]; c.ix.push(q); for (let a = 0; a < 3; a++) { c.lo[a] = min(c.lo[a], p[q * 3 + a]); c.hi[a] = max(c.hi[a], p[q * 3 + a]); } } } }
    const take = (list, at) => { const q = new T.BufferGeometry(), map = new Map(), src = []; const idx = list.map(i => { let j = map.get(i); if (j === undefined) { j = src.length; map.set(i, j); src.push(i); } return j; }); for (const [n, w] of [['position', 3], ['normal', 3], ['uv', 2], ['aSurf', 2]]) { const a = g.attributes[n].array, b = new Float32Array(src.length * w); src.forEach((i, j) => { for (let k = 0; k < w; k++) b[j * w + k] = a[i * w + k] - (at && n === 'position' ? at[k] : 0); }); q.setAttribute(n, new T.BufferAttribute(b, w)); } q.setIndex(idx); return q; };
    const wheels = hubs.map(c => { const at = c.lo.map((v, a) => (v + c.hi[a]) / 2); return { at, r: (c.hi[1] - c.lo[1]) / 2, w: c.hi[0] - c.lo[0], geo: take(c.ix, at) }; }), zs = wheels.map(w => w.at[2]), front = max(...zs) - (max(...zs) - min(...zs)) * .3;
    for (const w of wheels) w.front = w.at[2] > front; return cut[key] = { body: take(body), glass: take(glass), whole: take([...body, ...glass]), wheels };
  }
  function vehicle(type, o = {}) {
    const e = CARS.entry(type, o, o.id || 0), mask = e.fx[0], P = pieces(e.shape, o.lod || 0, mask), root = new T.Group(), body = new T.Group(), sh = e.s, mat = CARS.material(), hv = !!sh.hv;
    root.name = 'Vehicle, moving'; root.matrixAutoUpdate = true; root.add(body);
    const inst = (geo, m = mat, x = {}) => { const g = new T.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setIndex(geo.index); const a = (n, v) => g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(v), v.length)); a('aFx', e.fx.slice(0, 4)); a('aFy', e.fx.slice(4, 8)); a('aCab', e.fx.slice(11, 15)); a('aCol2', [...e.fx.slice(8, 11), e.fx[15]]);
      const q = new T.InstancedMesh(g, m, 1); q.setMatrixAt(0, new T.Matrix4()); q.setColorAt(0, e.col); q.castShadow = x.cast ?? true; q.receiveShadow = true; q.frustumCulled = false; q.userData.keep = q.userData.noContact = true; q.name = x.name || 'Vehicle part'; return q; };
    let shell = inst(P.whole); body.add(shell);
    const wheels = P.wheels.map(w => { const hub = new T.Group(), tyre = inst(w.geo); hub.add(tyre); root.add(hub); return { ...w, hub, tyre, x: w.at[0], z: w.at[2], y: w.at[1] }; });
    const droop = o.droop ?? (hv ? .1 : .095), bump = o.bump ?? .07, mid = o.middle || [0, sh.H * .42, 0], contacts = wheels.map(() => ({ x: 0, y: 0, z: 0, gap: 0, up: false }));
    const Q = new T.Quaternion(), M = new T.Matrix4(), O = V(), up = V(), fw = V(), lf = V(), v = V(), E = new T.Euler(), A = V(), q2 = new T.Quaternion(), PV = V();
    // How far the lowest point of a tyre is above the ground, with its hub e up from where it was made.
    const RIM = 20, low = V(), clear = (w, e, s, st, ground, out) => {
      let m = 1e9; const c = cos(st), k = sin(st); for (const sx of [-.42, .42]) for (let i = 0; i < RIM; i++) { const a = PI + (i / (RIM - 1) - .5) * 2.2, ry = cos(a) * w.r, rz = sin(a) * w.r, lx = sx * w.w, x = lx * c + rz * k, z = rz * c - lx * k; v.set(w.x + x, w.y + e + ry, w.z + z).multiplyScalar(s).applyQuaternion(Q).add(O); const g = v.y - ground(v.x, v.z); if (g < m) { m = g; low.copy(v); } }
      if (out) { out.x = low.x; out.y = low.y; out.z = low.z; out.gap = m; } return m;
    };
    const car = Object.assign(root, { body, wheels, contacts, type, shape: sh, wb: max(...P.wheels.map(w => w.at[2])) - min(...P.wheels.map(w => w.at[2])), middle: mid, seats: {} });
    car.place = (p, ground) => {
      const s = p.size ?? 1, st = p.steer || 0, ext = wheels.map(() => 0);
      if (p.air) {
        const a = p.air; Q.setFromEuler(E.set(a.rx || 0, p.ry || 0, a.rz || 0, 'YXZ')); O.set(a.x, a.y, a.z).sub(v.set(...mid).multiplyScalar(s).applyQuaternion(Q)); ext.fill(-droop);
        // coming down, the tyres that reach the ground are pushed up
        let deep = 0; for (const w of wheels) deep = max(deep, -clear(w, bump, s, w.front ? st : 0, ground)); O.y += deep;   // (and past the end of their springs, the whole of it)
        wheels.forEach((w, i) => { const g = clear(w, -droop, s, w.front ? st : 0, ground, contacts[i]); if (g < 0) { ext[i] = min(bump, -droop - g / s); clear(w, ext[i], s, w.front ? st : 0, ground, contacts[i]); } contacts[i].up = contacts[i].gap > .01; });
      } else {
        // the plane of the four tyres, twice over: tilting it moves them
        Q.setFromEuler(E.set(0, p.ry || 0, 0)); O.set(p.x, ground(p.x, p.z), p.z);
        for (let n = 0; n < 3; n++) { const f = V(), r = V(), l = V(), d = V(); let nf = 0, nl = 0; for (const w of wheels) { v.set(w.x, 0, w.z).multiplyScalar(s).applyQuaternion(Q).add(O); v.y = ground(v.x, v.z); (w.front ? f : r).add(v); nf += w.front; (w.x > 0 ? l : d).add(v); nl += w.x > 0; }
          f.divideScalar(nf); r.divideScalar(wheels.length - nf); l.divideScalar(nl); d.divideScalar(wheels.length - nl); fw.subVectors(f, r).normalize(); lf.subVectors(l, d).normalize(); up.crossVectors(fw, lf).normalize(); lf.crossVectors(up, fw); Q.setFromRotationMatrix(M.makeBasis(lf, up, fw)); }
        const lean = p.lean || 0, side = lean > 0 ? -1 : 1, bears = w => !lean || w.x * side > 0;
        if (lean) { const w = wheels.find(bears), px = (abs(w.x) + w.w * .42) * side * s; A.set(px, 0, 0).applyQuaternion(Q); q2.setFromAxisAngle(v.set(0, 0, 1), lean); Q.multiply(q2); O.add(A).sub(PV.set(px, 0, 0).applyQuaternion(Q)); }
        const yu = v.set(0, 1, 0).applyQuaternion(Q).y;
        for (let n = 0; n < 4; n++) { let m = 0, c = 0; for (const w of wheels) if (bears(w)) { m += clear(w, 0, s, w.front ? st : 0, ground); c++; } O.y -= m / c; }
        const fit = () => { let over = 0; wheels.forEach((w, i) => { const a = w.front ? st : 0; let e = 0; for (let n = 0; n < 5; n++) e -= clear(w, e, s, a, ground) / (s * yu); over = max(over, e - bump); ext[i] = clamp(e, -droop, bump); clear(w, ext[i], s, a, ground, contacts[i]); contacts[i].up = contacts[i].gap > .01; }); return over; };
        const over = fit(); if (over > 0) { O.y += over * s * yu; fit(); }
      }
      root.position.copy(O); root.quaternion.copy(Q); root.scale.setScalar(s);
      const hr = .38; body.rotation.set(p.pitch || 0, 0, p.roll || 0); body.position.set(0, hr, 0).sub(v.set(0, hr, 0).applyEuler(body.rotation)); body.position.y += p.heave || 0;
      wheels.forEach((w, i) => { w.hub.position.set(w.x, w.y + ext[i], w.z); w.hub.rotation.y = w.front ? st : 0; w.tyre.rotation.x = (p.spin || 0) / (w.r * s) % (2 * PI); }); car.ext = ext; root.updateMatrix(); return car;
    };
    car.frame = (p, ground) => { car.place(p, ground); return root.matrix.clone(); };
    // Somebody in it: glass one can see through, and something to sit in.
    const cab = sh.cab, X = cab[2] * .5, FL = (sh.car ? sh.car.yb : .55) + .1, SEAT = { driver: [X, .1], passenger: [-X, .1], rearLeft: [X, -.82], rearRight: [-X, -.82] };
    const cabin = () => {
      if (car.cabin) return; const M1 = MATS.lining || (MATS.lining = keep(new T.MeshStandardMaterial({ color: '#17181a', roughness: .95, side: T.BackSide }))), M2 = MATS.trim || (MATS.trim = keep(new T.MeshStandardMaterial({ color: '#2a2b2e', roughness: .85 }))), M3 = MATS.clear || (MATS.clear = keep(new T.MeshStandardMaterial({ color: '#0d1214', roughness: .04, metalness: .2, transparent: true, opacity: .3, depthWrite: false })));
      body.remove(shell); shell = inst(P.body); const lining = new T.Mesh(P.body, M1), glass = new T.Mesh(P.glass, M3), g = car.cabin = new T.Group(); g.add(lining, glass); glass.renderOrder = 3;
      const box = (w, h, d, x, y, z, rx = 0) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), M2); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); }, z0 = cab[3], b = cab[0]; for (const [x, z, w] of [[X, .1, .5], [-X, .1, .5], ...(sh.car && !sh.car.bed && !sh.car.cargo ? [[0, -.82, cab[2] * 1.7]] : [])]) { box(w, .16, .52, x, FL + .3, z0 + z); box(w, .62, .12, x, FL + .64, z0 + z - .3, -.2); box(min(w, .27), .19, .09, x, FL + 1.03, z0 + z - .37, -.1); }
      box(cab[2] * 1.9, .2, .34, 0, b - .12, z0 + .92); box(cab[2] * 1.9, .04, 2.6, 0, FL, z0 - .1); const wheel = new T.Mesh(new T.TorusGeometry(.18, .016, 8, 24), M2); wheel.position.set(X, b - .03, z0 + .62); wheel.rotation.x = -.45; g.add(wheel);
      g.traverse(m => { if (m.isMesh) { m.userData.keep = m.userData.noContact = true; m.name = 'Cabin'; } }); body.add(shell, g);
    };
    car.seat = (name, fig) => { const a = SEAT[name]; if (!a) throw new Error('no seat ' + name + ' in a ' + type); cabin(); const g = new T.Group(); g.position.set(a[0], FL + .02, cab[3] + a[1] + .12); g.add(fig); body.add(g); car.seats[name] = g; return g; };
    // one light mesh of it as it was made, for its outlines (resize)
    car.outline = () => { const L = pieces(e.shape, 1, mask), out = [[L.whole, new T.Matrix4()]]; for (const w of L.wheels) out.push([w.geo, new T.Matrix4().makeTranslation(...w.at)]); return merge(out); };
    return car;
  }
  const keep = m => { if (window.K && K.shared) K.shared(m); return m; };
  function merge(list) {
    const P = [], N = [], n3 = new T.Matrix3(), v = V(); for (const [g, m] of list) { const p = g.attributes.position, n = g.attributes.normal, ix = g.index, c = ix ? ix.count : p.count; n3.getNormalMatrix(m); for (let i = 0; i < c; i++) { const j = ix ? ix.getX(i) : i; v.fromBufferAttribute(p, j).applyMatrix4(m); P.push(v.x, v.y, v.z); n ? v.fromBufferAttribute(n, j).applyMatrix3(n3).normalize() : v.set(0, 1, 0); N.push(v.x, v.y, v.z); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.computeBoundingSphere(); return g;
  }
  // An object's solid meshes in its own frame, as one.
  function bake(o) {
    o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), out = []; o.traverse(m => { if (!m.isMesh || !m.visible || !m.geometry.attributes.position || (m.material.transparent && m.material.opacity < .9)) return; const w = inv.clone().multiply(m.matrixWorld); if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { const q = new T.Matrix4(); m.getMatrixAt(i, q); out.push([m.geometry, w.clone().multiply(q)]); } else out.push([m.geometry, w]); }); return merge(out);
  }

  // ---------------------------------------------------------------- what tyres leave behind
  const FOG = () => T.UniformsUtils.clone(T.UniformsLib.fog), LOGV = '\n#include <logdepthbuf_vertex>', LOGF = '\n#include <logdepthbuf_fragment>', HEADV = '#include <common>\n#include <logdepthbuf_pars_vertex>\n#include <fog_pars_vertex>', HEADF = '#include <common>\n#include <logdepthbuf_pars_fragment>\n#include <fog_pars_fragment>', OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n#include <fog_fragment>\n';
  const HASH = 'float h1( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }\nfloat n2( vec2 x ) { vec2 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( i ), h1( i + vec2( 1, 0 ) ), f.x ), mix( h1( i + vec2( 0, 1 ) ), h1( i + vec2( 1, 1 ) ), f.x ), f.y ); }\n';
  const extra = (m, name, order = 0) => { m.name = name; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = order; m.userData.keep = m.userData.noContact = true; return m; };
  function marks(car, pose, ground, o = {}) {
    const { from = 0, to = 1, step = .02, width = .17, dark = () => 1 } = o, which = o.wheels || car.wheels.map((w, i) => i), P = [], A = [], ix = []; const lines = which.map(() => []);
    for (let t = from; t <= to + 1e-6; t += step) { const p = pose(t); car.place(p, ground); which.forEach((w, k) => { const c = car.contacts[w]; lines[k].push(c.up || p.air ? null : [c.x, c.z, t, dark(t, w), p.size ?? 1]); }); }
    lines.forEach((L, k) => { let last = -1; L.forEach((c, i) => { if (!c) { last = -1; return; } const a = L[i - 1] || c, b = L[i + 1] || c; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = hypot(dx, dz) || 1; dx /= l; dz /= l; const w = width / 2 * c[4], n = P.length / 3; for (const s of [-1, 1]) { const x = c[0] - dz * w * s, z = c[1] + dx * w * s; P.push(x, ground(x, z) + .008, z); A.push(c[2], c[3], s, k + i * step * 9); } if (last >= 0) ix.push(last, last + 2, last + 1, last + 1, last + 2, last + 3); last = n; }); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(A, 4)); g.setIndex(ix);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { ...FOG(), uT: { value: 0 }, uCol: { value: new T.Color(o.col || '#0d0b0a').convertSRGBToLinear() } },
      vertexShader: `${HEADV}\nattribute vec4 aM; varying vec4 vM; void main() { vM = aM; vec4 mvPosition = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * mvPosition; ${LOGV}\n#include <fog_vertex>\n }`,
      fragmentShader: `${HEADF}\n${HASH}uniform float uT; uniform vec3 uCol; varying vec4 vM; void main() { ${LOGF}\n if ( vM.x > uT ) discard; float e = 1. - smoothstep( .55, 1., abs( vM.z ) ), a = vM.y * e * ( .55 + .45 * n2( vec2( vM.z * 3., vM.w * 14. ) ) ) * ( .8 + .2 * step( .3, abs( fract( vM.z * 2.5 ) - .5 ) * 2. ) ); gl_FragColor = vec4( uCol, a * .78 ); ${OUT} }` });
    const mesh = extra(new T.Mesh(g, m), 'Tyre marks', 1); mesh.set = t => { m.uniforms.uT.value = t; }; return mesh;
  }
  function kickUp(car, pose, ground, o = {}) {
    const { from = 0, to = 1, rate = 40, col = '#d8d2ca', size = .5, grow = 1.5, life = 1.6, alpha = .5, seed = 1, rise = .5, back = .25, side = .9, power = () => 1 } = o, which = o.wheels || car.wheels.map((w, i) => i).filter(i => !car.wheels[i].front), out = [], n = Math.round((to - from) * rate);
    for (let i = 0; i < n; i++) { const r = k => rand(seed * 71.3 + i * 5.17 + k * 1.93), t = from + (i + r(0)) / rate, k = power(t); if (k < .03) continue; const p = pose(t); if (p.air) continue; car.place(p, ground); const w = which[floor(r(1) * which.length)], c = car.contacts[w]; if (c.up) continue; const s = p.size ?? 1, h = .02, a = pose(t - h), vx = (p.x - a.x) / h, vz = (p.z - a.z) / h, L = car.wheels[w].x > 0 ? 1 : -1, ox = cos(p.ry) * L, oz = -sin(p.ry) * L;
      out.push({ t, x: c.x + (r(2) - .5) * .3 * s, y: c.y + .06 * s, z: c.z + (r(3) - .5) * .3 * s, vx: vx * back + ox * side * s * r(4) + (r(5) - .5) * .7, vy: rise * s * (.5 + r(6)), vz: vz * back + oz * side * s * r(4) + (r(7) - .5) * .7, size: size * s * (.7 + .6 * r(8)), grow: grow * s, life: life * (.6 + .7 * r(9)), alpha: alpha * k, col }); }
    return out;
  }
  // Smoke and dust: each puff leaves (x, y, z) at t with a speed the air soon takes from it, and spreads and thins.
  function puffs(list, o = {}) {
    const n = list.length, g = new T.InstancedBufferGeometry(), at = new Float32Array(n * 4), ve = new Float32Array(n * 4), sz = new Float32Array(n * 4), co = new Float32Array(n * 4), c = new T.Color(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    list.forEach((p, i) => { at.set([p.x, p.y, p.z, p.t || 0], i * 4); ve.set([p.vx || 0, p.vy || 0, p.vz || 0, p.drag ?? 2.4], i * 4); sz.set([p.size ?? .5, p.grow ?? 1, p.life ?? 1.5, p.seed ?? rand(i * 3.7)], i * 4); c.set(p.col || '#d8d2ca').convertSRGBToLinear(); co.set([c.r, c.g, c.b, p.alpha ?? .5], i * 4); });
    for (const [k, a] of [['aAt', at], ['aVe', ve], ['aSz', sz], ['aCo', co]]) g.setAttribute(k, new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...FOG(), uT: { value: 0 }, uSun: { value: V(...(o.sun || [.5, .7, .4])).normalize() }, uLit: { value: o.light ?? 2.2 } },
      vertexShader: `${HEADV}\nattribute vec4 aAt, aVe, aSz, aCo; uniform float uT; uniform vec3 uSun; varying vec2 vQ; varying vec4 vCo; varying vec3 vL; varying float vS;
        void main() { float a = uT - aAt.w, u = a / aSz.z; vQ = position.xy; vCo = aCo; vS = aSz.w * 57.; vL = normalize( ( viewMatrix * vec4( uSun, 0. ) ).xyz );
          float k = ( 1. - exp( - aVe.w * max( a, 0. ) ) ) / aVe.w, r = aSz.x + aSz.y * sqrt( max( u, 0. ) ); vCo.a *= smoothstep( 0., .06, u ) * pow( max( 0., 1. - u ), 1.35 );
          vec3 p = aAt.xyz + aVe.xyz * k; p.y += r * .55; vec4 mvPosition = modelViewMatrix * vec4( p, 1. ); float an = aSz.w * 6.28 + a * ( aSz.w - .5 ); mvPosition.xy += mat2( cos( an ), sin( an ), - sin( an ), cos( an ) ) * position.xy * r; vL.xy = mat2( cos( an ), - sin( an ), sin( an ), cos( an ) ) * vL.xy;
          gl_Position = a < 0. || u > 1. ? vec4( 2., 2., 2., 1. ) : projectionMatrix * mvPosition; ${LOGV}\n#include <fog_vertex>\n }`,
      fragmentShader: `${HEADF}\n${HASH}uniform float uLit; varying vec2 vQ; varying vec4 vCo; varying vec3 vL; varying float vS;
        float fb( vec2 p ) { return .5 * n2( p ) + .28 * n2( p * 2.1 + 3.7 ) + .15 * n2( p * 4.3 + 9.1 ) + .07 * n2( p * 9. + 1.3 ); }
        void main() { ${LOGF}\n float r = length( vQ ), f = fb( vQ * 1.9 + vS ), d = clamp( 1. - r, 0., 1. ), b = smoothstep( .08, .62, d + ( f - .5 ) * 1.05 ) * smoothstep( 0., .22, d );
          vec2 e = vec2( .22, 0. ); vec3 nn = normalize( vec3( vQ * .8 - vec2( fb( ( vQ + e ) * 1.9 + vS ) - f, fb( ( vQ + e.yx ) * 1.9 + vS ) - f ) * 3., .75 ) ); float l = .5 + .5 * dot( nn, vL );
          gl_FragColor = vec4( vCo.rgb * mix( vec3( .52, .54, .58 ), vec3( 1.04, 1., .93 ), smoothstep( .15, .95, l ) ) * uLit, vCo.a * b ); ${OUT} }` });
    const mesh = extra(new T.Mesh(g, m), 'Smoke and dust', 6); mesh.set = t => { m.uniforms.uT.value = t; }; return mesh;
  }
  // Leaves, petals, chips: small flat pieces thrown at t that tumble, fall and lie where they land (floor: their ground height).
  function flecks(list, o = {}) {
    const n = list.length, quad = new T.BufferGeometry(); quad.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, -.35, .1, .08, -.5, .5, 0, .1, .1, -.06, .5, -.4, .05, .3], 3)); quad.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]); quad.computeVertexNormals();
    const m = new T.InstancedMesh(quad, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8, color: '#ffffff' }), max(1, n)), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = V(), s = V(), c = new T.Color(); list.forEach((f, i) => m.setColorAt(i, c.set(f.col || '#5b7a3a')));
    const land = list.map(f => { const G = f.g ?? 9.8, h = f.y - (f.floor ?? f.y - 5), v = f.vy || 0; return (v + sqrt(max(0, v * v + 2 * G * h))) / G; });
    extra(m, 'Flecks'); m.castShadow = o.cast ?? true; m.receiveShadow = true; m.count = n;
    m.set = t => { list.forEach((f, i) => { const a = t - f.t, b = clamp(a, 0, land[i]), G = f.g ?? 9.8, on = a >= 0 && a < (f.life ?? 1e9), w = 5 + 12 * rand(i * 2.3); p.set(f.x + (f.vx || 0) * b, f.y + (f.vy || 0) * b - G / 2 * b * b + .012, f.z + (f.vz || 0) * b); const down = a >= land[i]; q.setFromEuler(e.set(down ? (rand(i) - .5) * .5 : b * w + i, i * 2.4 + b * 3, down ? 0 : b * w * .7)); m.setMatrixAt(i, M.compose(p, q, s.setScalar(on ? f.size ?? .06 : 0))); }); m.instanceMatrix.needsUpdate = true; }; return m;
  }

  // ---------------------------------------------------------------- from one size to another
  const mix = (a, b, k) => exp(lerp(log(a), log(b), k));   // the same share of its size in every moment
  function resize(object, o = {}) {
    const { from = 1, to = .25, start = 0, dur = .8, at = [0, 0, 0], ghosts = 4, gap = dur / 6, strength = 1, tint = '#ffe2a8', bend = .8, seed = 1 } = o, group = new T.Group(); group.name = 'Change of size';
    const size = o.size || (t => mix(from, to, ss(0, 1, (t - start) / dur))), base = object.matrix.clone(); object.updateMatrix(); base.copy(object.matrix); const car = o.car, P = V(...at), M = new T.Matrix4();
    const place = o.place || (car ? ((t, s) => car.frame({ ...o.pose(t), size: s }, o.ground)) : (t, s) => base.clone().multiply(M.makeTranslation(P.x, P.y, P.z)).multiply(new T.Matrix4().makeScale(s, s, s)).multiply(new T.Matrix4().makeTranslation(-P.x, -P.y, -P.z)));
    const geo = o.outline || (car ? car.outline() : bake(object)), sp = geo.boundingSphere, g = new T.InstancedBufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); const al = new T.InstancedBufferAttribute(new Float32Array(ghosts * 2), 2); g.setAttribute('aG', al);
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...FOG(), uTint: { value: new T.Color(tint).convertSRGBToLinear() }, uLine: { value: 1 / (sp.radius * .1) } },
      vertexShader: `${HEADV}\nattribute vec2 aG; varying vec3 vN, vE, vP; varying vec2 vG; void main() { vG = aG; vP = position; vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4( position, 1. ); vN = mat3( modelViewMatrix ) * mat3( instanceMatrix ) * normal; vE = - mvPosition.xyz; gl_Position = aG.x > .003 ? projectionMatrix * mvPosition : vec4( 2., 2., 2., 1. ); ${LOGV}\n#include <fog_vertex>\n }`,
      // the edge of the thing as it was, and level lines round it, as on a map
      fragmentShader: `${HEADF}\nuniform vec3 uTint; uniform float uLine; varying vec3 vN, vE, vP; varying vec2 vG; void main() { ${LOGF}\n float f = 1. - abs( dot( normalize( vN ), normalize( vE ) ) ), y = vP.y * uLine, w = fwidth( y ), l = ( 1. - smoothstep( w * .7, w * 1.7, abs( fract( y ) - .5 ) ) ) * ( 1. - smoothstep( .25, .6, w ) ), e = pow( f, 3.4 );
        gl_FragColor = vec4( mix( uTint * 1.25, vec3( 2.1, 2.05, 1.95 ), e * .55 ), vG.x * clamp( e * .6 + l * .26, 0., 1. ) ); ${OUT} }` });
    const im = extra(new T.InstancedMesh(g, mat, ghosts), 'Earlier sizes', 5); group.add(im);
    // the air: a pane that only moves what is seen through it (LOOK.warp)
    let pane = null; if (bend && o.S && window.LOOK?.warp) {
      const pm = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { uR: { value: 1 }, uK: { value: 0 }, tDepth: { value: null }, wPx: { value: new T.Vector2() }, wZ: { value: new T.Vector2() } },
        vertexShader: 'uniform float uR; varying vec2 vQ; varying vec2 vK; void main() { vQ = position.xy; vec4 mv = modelViewMatrix * vec4( 0., 0., 0., 1. ); vK = vec2( uR * projectionMatrix[ 1 ][ 1 ] / max( - mv.z, .001 ) * .5, - mv.z ); mv.xy += position.xy * uR; gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uK, uR; uniform sampler2D tDepth; uniform vec2 wPx, wZ; varying vec2 vQ, vK; void main() { float z = wZ.x / ( wZ.y - texture2D( tDepth, gl_FragCoord.xy * wPx ).x ), r = length( vQ ), a = smoothstep( 1., .78, r ) * smoothstep( .22, .5, r ) * smoothstep( vK.y + uR * .75, vK.y + uR * 1.3, z ); gl_FragColor = vec4( ( r > 0. ? vQ / r : vQ ) * sin( ( r - .25 ) * 21. ) * a * uK * vK.x * .085, 0., 0. ); }' });
      pane = new T.Mesh(new T.PlaneGeometry(2, 2), pm); pane.frustumCulled = false; pane.name = 'Bent air'; o.S && LOOK.warp(o.S, pane);
    }
    const Z = new T.Matrix4().makeScale(0, 0, 0), C = V(), rest = al.array; let now = null;
    const api = { group, object, size, at: P, set(t) {
      now = t; const s = size(t), way = size(t + gap * .5) > s * 1.001 ? 1 : -1; let top = s, busy = 0;
      for (let i = 0; i < ghosts; i++) { const q = t + way * (i + 1) * gap, z = size(q), d = abs(log(z / s)), a = strength * ss(.04, .3, d) * (1 - .55 * i / ghosts) * .8; rest[i * 2] = a; im.setMatrixAt(i, a > .003 ? place(q, z) : Z); if (a > .003) { top = max(top, z); busy = max(busy, ss(.04, .3, d)); } } al.needsUpdate = im.instanceMatrix.needsUpdate = true; im.visible = busy > 0;
      const m = place(t, s); if (car) car.place({ ...o.pose(t), size: s }, o.ground); else { object.matrixAutoUpdate = true; m.decompose(object.position, object.quaternion, object.scale); }
      if (pane) { C.copy(sp.center).applyMatrix4(m); pane.position.copy(C); pane.updateMatrixWorld(); const r = sqrt(s * top) * sp.radius * 1.25; pane.material.uniforms.uR.value = r; pane.material.uniforms.uK.value = bend * strength * busy; pane.visible = busy > .01; }
      return api;
    }, show: k => { let a = 0, b = 1; const e = clamp(k, 0, 1); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; ss(0, 1, m) < e ? a = m : b = m; } return api.set(start + (e >= 1 ? 1 : e <= 0 ? 0 : a) * dur); },
      // dust drawn off it as it changes: a ring from where it meets the ground, thrown out as it grows and drawn in as it shrinks
      dust(q = {}) { const n = q.count ?? 60, out = [], a0 = q.from ?? start, a1 = q.to ?? start + dur; for (let i = 0; i < n; i++) { const r = k => rand(seed * 37.1 + i * 7.9 + k * 2.3), t = lerp(a0, a1, (i + r(0)) / n), s = size(t), m = place(t, s), grows = size(t + .05) > s, a = r(1) * 2 * PI, R = sp.radius * s * .75, v = (q.speed ?? 2.4) * (.5 + r(2)) * sqrt(s) * (grows ? 1.5 : .8); C.set(P.x, P.y, P.z).applyMatrix4(m); const y = q.floor != null ? q.floor : C.y; out.push({ t, x: C.x + cos(a) * R * (grows ? .6 : 1), y: y + .05, z: C.z + sin(a) * R * (grows ? .6 : 1), vx: cos(a) * v * (grows ? 1 : .6), vy: .25 + .5 * r(3), vz: sin(a) * v * (grows ? 1 : .6), size: .16 * sp.radius * s * (.6 + .8 * r(4)), grow: .4 * sp.radius * s, life: (q.life ?? 1) * (.6 + .8 * r(5)), alpha: q.alpha ?? .4, col: q.col || '#cfc3b4' }); } return out; },
      get time() { return now; } };
    return api;
  }
  return { road, drive, vehicle, marks, kickUp, puffs, flecks, resize, bake, mix, ease: ss, rand };
})();
