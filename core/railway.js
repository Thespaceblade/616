// 616 | A narrow-gauge mountain railway: the line, its bridges, a wartime freight train that follows it, and what happens to
// something that falls off. The engine and wagons here are a general wartime steam freight train of no particular railway; Hydra's
// own train is in core/schnellzug.js, which adds its vehicles to this file's. Metres; a vehicle faces +z, stands on the rails at y = 0, and has +x on its left. dev/hydra-train.html shows all of it.
//
//   const line = RAILWAY.line([[x, y, z], ...], { closed: true });        the middle of the track, at the height of the rail tops
//     line.length   line.at(s) -> { p, t, yaw, cant }   line.frame(s, m4)   line.point(s, x, y) -> a point beside the track at s
//   RAILWAY.track(S, line, { gaps: [[s0, s1]] })                           rails, sleepers and ballast; no ballast in a gap (a bridge)
//   RAILWAY.viaduct(S, line, s0, s1, { ground, span })                     stone arches on piers that go down to ground(x, z)
//   RAILWAY.trestle(S, line, s0, s1, { ground, bay })                      steel girders on lattice towers
//   RAILWAY.gallery(S, line, s0, s1, { side })                             an avalanche gallery, open on one side
//   RAILWAY.poles(S, line, { side, every })                                telegraph poles and their wires
//
//   const train = RAILWAY.train(S, line, { cars: ['engine', 'tender', 'van', 'flat', 'tank', 'crates', 'guard'], s: 120, speed: 13 });
//     train.s, train.speed   where the front of the engine is, and metres a second; train.place(s) puts it somewhere
//     train.car(i)           a vehicle, or train.car('van', 1) for the second van
//     train.steam, train.powder   turn the plume and the snow off with .rate = 0
//   Doors.   car.doors lists their names. car.door('left', .6) sets one, 0 shut to 1 open; car.door('left') reads it;
//     car.swing('left', 1, 1.2) moves it there in 1.2 s of the scene's clock.
//       van: left, right (sliding), front, rear (hinged)     guard: front, rear (hinged)     engine: left, right (cab)
//   Attachment points.   car.points lists their names; car.point('roof') is an empty Object3D that rides along, facing out or forward.
//     car.attach('sillL', object, { x, y, z, ry, hang }) puts anything on one (a figure of core/characters.js, a prop). hang: metres
//     from its origin up to its hands, for something hanging from a rail. car.detach(object) gives it back to the scene where it is.
//       van: roof, roofFront, roofRear, sillL, sillR, railL, railR, interior, interiorFront, interiorRear, ladderFront, ladderRear
//       guard: roof, platform, interior     flat, crates: deck     engine: cab, cabRight, running, front     tender: coal     tank: walkway
//   Falling.   const f = RAILWAY.fall(S, object, { velocity, ground, wind, spin, pivot, delay, powder });
//     Any Object3D, attached or not. It keeps the speed it had, loses it to the air, tumbles, trails snow and goes into the drift at
//     ground(x, z) in a burst of powder. f.at(seconds) shows any moment of it; f.play() runs it; f.reset() puts the object back where
//     it hung; f.done; f.onLand. An object with userData.flail(seconds) has it called on the way down.
//   RAILWAY.dummy()          a canvas test dummy, 1.75 m, to try points and falls with
//
// Reduced motion is the caller's business (scenes/hydra-train.js stops the train). Nothing here reads the page.
window.RAILWAY = (() => {
  'use strict';
  const T = THREE, { rng, cv, tex, C } = K, { PI, sin, cos, min, max, abs, hypot, atan2, sqrt, exp, round, ceil, floor } = Math, TAU = PI * 2;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  const ease = k => k * k * (3 - 2 * k), once = (() => { const m = {}; return (k, f) => m[k] ??= f(); })();
  const GAUGE = 1, RAIL = .53;
  const lite = () => !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full');

  // ---------- surfaces
  // Snow lies on whatever faces up. Read in the part's own frame, so it travels with the train.
  function snowy(m, amount, lo = .7) {
    m.onBeforeCompile = sh => {
      sh.uniforms.snowK = { value: amount };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp; varying float vRy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp = position; vRy = normalize( mat3( modelMatrix ) * objectNormal ).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vRp; varying float vRy; uniform float snowK; float vSnow;
        float rH( vec3 p ) { return fract( sin( dot( p, vec3( 12.99, 78.23, 37.72 ) ) ) * 43758.55 ); }
        float rN( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
          return mix( mix( mix( rH( i ), rH( i + vec3( 1, 0, 0 ) ), f.x ), mix( rH( i + vec3( 0, 1, 0 ) ), rH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( rH( i + vec3( 0, 0, 1 ) ), rH( i + vec3( 1, 0, 1 ) ), f.x ), mix( rH( i + vec3( 0, 1, 1 ) ), rH( i + 1. ), f.x ), f.y ), f.z ); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { float n = .6 * rN( vRp * 1.7 ) + .4 * rN( vRp * 7. ); vSnow = smoothstep( ${lo.toFixed(2)}, ${(lo + .2).toFixed(2)}, vRy + ( n - .5 ) * .34 ) * snowK;
          // rime: a thin frost blown on the sides
          vSnow = max( vSnow, smoothstep( .3, .95, n ) * .07 * snowK * step( - .5, vRy ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .83, .87, .92 ), vSnow ); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, .92, vSnow );')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - vSnow;');
    };
    m.customProgramCacheKey = () => 'rail-snow' + lo; m.userData.keep = true; return m;
  }
  const paintTex = () => once('paint', () => {     // 2 m of sheet steel: seams, rivets, streaks
    const R = rng(47), b = cv(512, 512, c => { c.fillStyle = '#999'; c.fillRect(0, 0, 512, 512); });
    const h = b.getContext('2d'), a = cv(512, 512, c => {
      c.fillStyle = '#e6e6e6'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 5000; i++) { const v = 130 + R() * 125 | 0; c.fillStyle = `rgba(${v},${v},${v},.16)`; c.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 3); }
      for (let i = 0; i < 90; i++) { const x = R() * 512, y = R() * 512, l = 40 + R() * 200, g = c.createLinearGradient(0, y, 0, y + l), q = R() < .4 ? '96,60,38' : '40,38,36'; g.addColorStop(0, `rgba(${q},${.1 + R() * .2})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(x, y, 1 + R() * 6, l); }
      for (const y of [0, 256]) { c.fillStyle = 'rgba(20,20,20,.5)'; c.fillRect(0, y, 512, 2); h.fillStyle = '#555'; h.fillRect(0, y, 512, 3); }
      for (const x of [0, 256]) { c.fillStyle = 'rgba(20,20,20,.4)'; c.fillRect(x, 0, 2, 512); h.fillStyle = '#555'; h.fillRect(x, 0, 3, 512); }
      const riv = (x, y) => { h.fillStyle = '#fff'; h.beginPath(); h.arc(x, y, 3.6, 0, 7); h.fill(); c.fillStyle = 'rgba(30,28,26,.28)'; c.beginPath(); c.arc(x + 1, y + 2, 4, 0, 7); c.fill(); };
      for (let i = 0; i < 16; i++) for (const y of [12, 244, 268, 500]) riv(16 + i * 32, y); for (let i = 1; i < 15; i++) for (const x of [12, 244, 268, 500]) riv(x, 16 + i * 32);
    });
    return { map: K.shared(tex(a)), bumpMap: K.shared(tex(b, false)) };
  });
  const plankTex = () => once('plank', () => {     // 2 m of boards, running along u
    const R = rng(48), b = cv(256, 256, c => { c.fillStyle = '#aaa'; c.fillRect(0, 0, 256, 256); }), h = b.getContext('2d');
    const a = cv(256, 256, c => { for (let i = 0; i < 12; i++) { const y = i * 256 / 12, v = 175 + R() * 65 | 0; c.fillStyle = `rgb(${v},${v - 4},${v - 10})`; c.fillRect(0, y, 256, 22); for (let j = 0; j < 40; j++) { c.fillStyle = `rgba(40,30,20,${R() * .16})`; c.fillRect(R() * 200, y + R() * 21, 30 + R() * 160, 1); } c.fillStyle = 'rgba(20,14,10,.75)'; c.fillRect(0, y, 256, 1.6); h.fillStyle = '#333'; h.fillRect(0, y, 256, 2.5); const e = R() * 256; c.fillRect(e, y, 1.5, 21); } });
    return { map: K.shared(tex(a)), bumpMap: K.shared(tex(b, false)) };
  });
  const stoneTex = () => once('stone', () => {     // 4 m of coursed masonry
    const R = rng(49), b = cv(512, 512, c => { c.fillStyle = '#222'; c.fillRect(0, 0, 512, 512); }), h = b.getContext('2d');
    const a = cv(512, 512, c => { c.fillStyle = '#77736c'; c.fillRect(0, 0, 512, 512); for (let j = 0; j < 9; j++) { const y = j * 512 / 9, H = 512 / 9 - 4; let x = -R() * 60; while (x < 512) { const w = 46 + R() * 66, v = 150 + R() * 80 | 0, q = `rgb(${v},${v - 2 - R() * 4 | 0},${v - 6 - R() * 8 | 0})`; for (const o of [0, -512]) { c.fillStyle = q; c.fillRect(x + o, y, w - 4, H); const l = 130 + R() * 90 | 0; h.fillStyle = `rgb(${l},${l},${l})`; h.fillRect(x + o, y, w - 4, H); } x += w; if (x > 455) { const v2 = 160 + R() * 60 | 0; c.fillStyle = `rgb(${v2},${v2 - 6},${v2 - 14})`; c.fillRect(x, y, 512 - x - 4, H); h.fillStyle = '#bbb'; h.fillRect(x, y, 512 - x - 4, H); break; } } }
      for (let i = 0; i < 9000; i++) { const v = R() * 255 | 0; c.fillStyle = `rgba(${v},${v},${v},.1)`; c.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 2); }
      for (let i = 0; i < 40; i++) { const x = R() * 512, g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(30,30,28,.3)'); g.addColorStop(1, 'rgba(30,30,28,0)'); c.fillStyle = g; c.fillRect(x, 0, 2 + R() * 14, 512); } });
    return { map: K.shared(tex(a)), bumpMap: K.shared(tex(b, false)) };
  });
  // One set of materials for a scene; every part's colour is on its vertices.
  function mats(S) {
    if (S._rail) return S._rail;
    const std = o => new T.MeshStandardMaterial({ vertexColors: true, ...o }), M = {
      paint: snowy(std({ roughness: .58, metalness: .3, ...paintTex(), bumpScale: .006 }), .92), steel: snowy(std({ roughness: .5, metalness: .62 }), .7, .74),
      wood: snowy(std({ roughness: .92, ...plankTex(), bumpScale: .008 }), .9), cloth: snowy(std({ roughness: 1 }), 1, .5), stone: snowy(std({ roughness: .94, ...stoneTex(), bumpScale: .03 }), 1, .62),
      inPaint: std({ roughness: .7, metalness: .15, ...paintTex(), bumpScale: .004, side: T.DoubleSide }), inWood: std({ roughness: .92, ...plankTex(), bumpScale: .008 }),
      bare: std({ roughness: .38, metalness: .85 }), glass: std({ roughness: .1, metalness: .4, envMapIntensity: 1.4 }), lamp: new T.MeshBasicMaterial({ vertexColors: true, color: C('#ffffff').multiplyScalar(2.2) }),
      moving: std({ roughness: .5, metalness: .6 }),
    };
    for (const m of Object.values(M)) m.userData.keep = true;
    return S._rail = M;
  }

  // ---------- a part under construction: triangles gathered by material, colours on the vertices
  class Parts {
    constructor() { this.l = {}; this.m = null; }
    of(n) { return this.l[n] ||= { p: [], n: [], u: [], c: [] }; }
    at(m, f) { const o = this.m; this.m = o ? o.clone().multiply(m) : m; f(this); this.m = o; return this; }
    v(L, p, n, u, c) { if (this.m) { p = p.clone().applyMatrix4(this.m); n = n.clone().transformDirection(this.m); } L.p.push(p.x, p.y, p.z); L.n.push(n.x, n.y, n.z); L.u.push(u[0], u[1]); L.c.push(c.r, c.g, c.b); }
    quad(mat, col, a, b, c, d, n, uv, ns) {
      const L = this.of(mat), k = C(col); a = a.isVector3 ? a : V(...a); b = b.isVector3 ? b : V(...b); c = c.isVector3 ? c : V(...c); d = d.isVector3 ? d : V(...d);
      const f = V().subVectors(c, a).cross(V().subVectors(d, b)).normalize(); if (n && f.dot(n) < 0) { [b, d] = [d, b]; f.negate(); if (ns) ns = [ns[0], ns[3], ns[2], ns[1]]; if (uv) uv = [uv[0], uv[3], uv[2], uv[1]]; }
      if (!uv) { const ax = abs(f.x), ay = abs(f.y), az = abs(f.z), g = ay > ax && ay > az ? p => [p.z / 2, p.x / 2] : ax > az ? p => [p.z / 2, p.y / 2] : p => [p.x / 2, p.y / 2]; uv = [g(a), g(b), g(c), g(d)]; }
      const N = ns || [f, f, f, f], P = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) this.v(L, P[i], N[i], uv[i], k); return this;
    }
    // a box about its middle; bevel takes the edge off the long outline
    box(mat, col, x, y, z, w, h, d, r) {
      if (r) { const m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(1, 1, 1)); return this.at(m, () => this.box(mat, col, 0, 0, 0, w, h, d)); }
      const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2], q = (a, b, c, e, n) => this.quad(mat, col, a, b, c, e, n);
      q([X[0], Y[1], Z[0]], [X[0], Y[1], Z[1]], [X[1], Y[1], Z[1]], [X[1], Y[1], Z[0]], V(0, 1, 0)); q([X[0], Y[0], Z[0]], [X[1], Y[0], Z[0]], [X[1], Y[0], Z[1]], [X[0], Y[0], Z[1]], V(0, -1, 0));
      for (const s of [0, 1]) { q([X[s], Y[0], Z[0]], [X[s], Y[1], Z[0]], [X[s], Y[1], Z[1]], [X[s], Y[0], Z[1]], V(s ? 1 : -1, 0, 0)); q([X[0], Y[0], Z[s]], [X[1], Y[0], Z[s]], [X[1], Y[1], Z[s]], [X[0], Y[1], Z[s]], V(0, 0, s ? 1 : -1)); }
      return this;
    }
    // a round bar, pipe, drum or cone from a to b
    rod(mat, col, a, b, r0, r1 = r0, n = 8, caps = true) {
      a = a.isVector3 ? a : V(...a); b = b.isVector3 ? b : V(...b); const ax = b.clone().sub(a), l = ax.length() || 1e-6; ax.divideScalar(l);
      const u = (abs(ax.y) > .9 ? V(1) : V(0, 1)).cross(ax).normalize(), w = ax.clone().cross(u), P = [], N = []; for (let i = 0; i <= n; i++) { const t = i / n * TAU, d = u.clone().multiplyScalar(cos(t)).addScaledVector(w, sin(t)); N.push(d); P.push([a.clone().addScaledVector(d, r0), b.clone().addScaledVector(d, r1)]); }
      for (let i = 0; i < n; i++) { const g = max(r0, r1) * TAU / 2; this.quad(mat, col, P[i][0], P[i + 1][0], P[i + 1][1], P[i][1], N[i].clone().add(N[i + 1]), [[i / n * g, 0], [(i + 1) / n * g, 0], [(i + 1) / n * g, l / 2], [i / n * g, l / 2]], [N[i], N[i + 1], N[i + 1], N[i]]); }
      if (caps) { const L = this.of(mat), k = C(col); for (const e of [0, 1]) { const c = e ? b : a, r = e ? r1 : r0, nn = e ? ax : ax.clone().negate(); if (r < 1e-3) continue; for (let i = 0; i < n; i++) { const A = P[i][e], B = P[i + 1][e]; for (const [p, uv] of e ? [[c, [0, 0]], [A, [.3, 0]], [B, [.3, .3]]] : [[c, [0, 0]], [B, [.3, .3]], [A, [.3, 0]]]) this.v(L, p, nn, uv, k); } } }
      return this;
    }
    path(mat, col, pts, r, n = 6) { for (let i = 0; i + 1 < pts.length; i++) this.rod(mat, col, pts[i], pts[i + 1], r, r, n, i === 0 || i === pts.length - 2); return this; }
    // a turned shape along z: [[z, r], ...]
    turn(mat, col, x, y, prof, n = 20) { for (let i = 0; i + 1 < prof.length; i++) if (prof[i][0] !== prof[i + 1][0] || prof[i][1] !== prof[i + 1][1]) this.rod(mat, col, [x, y, prof[i][0]], [x, y, prof[i + 1][0] + (prof[i][0] === prof[i + 1][0] ? 1e-4 : 0)], prof[i][1], prof[i + 1][1], n, i === 0 || i === prof.length - 2); return this; }
    ring(mat, col, c, r, t, n = 18, axis = 'x') { const p = i => { const a = i / n * TAU; return axis === 'x' ? V(c[0], c[1] + cos(a) * r, c[2] + sin(a) * r) : axis === 'z' ? V(c[0] + cos(a) * r, c[1] + sin(a) * r, c[2]) : V(c[0] + cos(a) * r, c[1], c[2] + sin(a) * r); }; for (let i = 0; i < n; i++) this.rod(mat, col, p(i), p(i + 1), t, t, 5, false); return this; }
    // an outline in x, y carried from z0 to z1; smooth: rounded rather than folded
    prism(mat, col, out, z0, z1, { open = false, ends = true, smooth = false } = {}) {
      const n = out.length, c = out.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), E = [];
      const N = i => { const a = out[i], b = out[(i + 1) % n], v = V(b[1] - a[1], a[0] - b[0], 0).normalize(); if (v.x * ((a[0] + b[0]) / 2 - c[0]) + v.y * ((a[1] + b[1]) / 2 - c[1]) < 0) v.negate(); return v; };
      let run = 0; for (let i = 0; i < (open ? n - 1 : n); i++) { const a = out[i], b = out[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), m = N(i), na = smooth && (i || !open) ? m.clone().add(N((i + n - 1) % n)).normalize() : m, nb = smooth && (i < n - 2 || !open) ? m.clone().add(N((i + 1) % n)).normalize() : m;
        this.quad(mat, col, [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], m, [[z0 / 2, run / 2], [z0 / 2, (run + l) / 2], [z1 / 2, (run + l) / 2], [z1 / 2, run / 2]], [na, nb, nb, na]); run += l; }
      if (ends) for (const f of T.ShapeUtils.triangulateShape(out.map(p => new T.Vector2(...p)), [])) for (const [z, s] of [[z0, -1], [z1, 1]]) { let P = f.map(i => V(out[i][0], out[i][1], z)); if (V().subVectors(P[1], P[0]).cross(V().subVectors(P[2], P[0])).z * s < 0) P.reverse(); for (const p of P) this.v(this.of(mat), p, V(0, 0, s), [p.x / 2, p.y / 2], C(col)); }
      return this;
    }
    geometry(n) { const L = this.l[n], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(L.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(L.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(L.c, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
    into(root, M, name, o = {}) { const out = []; for (const n in this.l) { if (!this.l[n].p.length) continue; const m = new T.Mesh(this.geometry(n), M[n]); m.name = name + ' ' + n; m.castShadow = o.cast ?? !(n === 'lamp' || n === 'inWood'); m.receiveShadow = n !== 'lamp'; m.userData.keep = m.userData.noContact = true; root.add(m); out.push(m); } return out; }
  }

  // ---------- the line
  function line(pts, { closed = true, step = 1 } = {}) {
    const curve = new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), closed, 'centripetal'); curve.arcLengthDivisions = pts.length * 24;
    const length = curve.getLength(), n = ceil(length / step), P = curve.getSpacedPoints(n), yaw = [], raw = [], bend = [];
    const ix = i => closed ? (i % n + n) % n : clamp(i, 0, n), turn = a => atan2(sin(a), cos(a));
    for (let i = 0; i <= n; i++) { const a = P[ix(i - 1)], b = P[ix(i + 1)]; raw.push(b.clone().sub(a).normalize()); yaw.push(atan2(raw[i].x, raw[i].z)); }
    for (let i = 0; i <= n; i++) { let k = 0; for (let j = -8; j < 8; j++) k += turn(yaw[ix(i + j + 1)] - yaw[ix(i + j)]); bend.push(k / 16 / (length / n)); }
    const at = s => { let u = (closed ? (s % length + length) % length : clamp(s, 0, length)) / length * n, i = min(n - 1, floor(u)), k = u - i, t = raw[i].clone().lerp(raw[i + 1], k).normalize(), b = mix(bend[i], bend[i + 1], k); return { p: P[i].clone().lerp(P[i + 1], k), t, yaw: atan2(t.x, t.z), bend: b, cant: clamp(-b * 5, -.07, .07) }; };
    const X = V(), Y = V(), UP = V(0, 1, 0), rot = new T.Matrix4();
    const basis = (p, t, cant, m = new T.Matrix4()) => { X.crossVectors(UP, t).normalize(); Y.crossVectors(t, X); m.makeBasis(X, Y, t).setPosition(p); return m.multiply(rot.makeRotationZ(cant)); };
    const frame = (s, m) => { const a = at(s); return basis(a.p, a.t, a.cant, m); }, fm = new T.Matrix4();
    return { length, closed, at, frame, basis, point: (s, x, y) => V(x, y, 0).applyMatrix4(frame(s, fm)), steps: n };
  }
  const span = (line, a, b) => line.closed && b < a ? b + line.length - a : b - a;
  const within = (line, s, a, b) => { const L = line.length; s = (s % L + L) % L; a = (a % L + L) % L; b = (b % L + L) % L; return a <= b ? s >= a && s <= b : s >= a || s <= b; };

  // A strip swept along the line: out is its section in x, y (left to right), with a colour for each edge.
  function sweep(line, s0, s1, out, step, tile = 2) {
    const n = max(1, ceil((s1 - s0) / step)), p = [], nn = [], u = [], c = [], ix = [], m = new T.Matrix4(), v = V(), col = out.map(o => C(o[2] || '#fff')); let k = 0;
    const N = out.slice(0, -1).map((a, i) => { const b = out[i + 1]; return V(-(b[1] - a[1]), b[0] - a[0], 0).normalize(); });
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; line.frame(s, m); let run = 0; for (let j = 0; j + 1 < out.length; j++) { const a = out[j], b = out[j + 1], l = hypot(b[0] - a[0], b[1] - a[1]); for (const [q, r, h] of [[a, run, j], [b, run + l, j + 1]]) { v.set(q[0], q[1], 0).applyMatrix4(m); p.push(v.x, v.y, v.z); v.copy(N[j]).transformDirection(m); nn.push(v.x, v.y, v.z); u.push(s / tile, r / tile); c.push(col[h].r, col[h].g, col[h].b); } run += l; } }
    const w = (out.length - 1) * 2; for (let i = 0; i < n; i++) for (let j = 0; j < w; j += 2) { k = i * w + j; ix.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g;
  }
  const lay = (S, g, m, name, cast) => { const q = new T.Mesh(g, m); q.name = name; q.castShadow = !!cast; q.receiveShadow = true; q.userData.keep = q.userData.noContact = true; S.add(q); return q; };

  function track(S, line, { gaps = [], pieces = 14, sleeper = .66 } = {}) {
    const M = mats(S), L = line.length, bed = snowy(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, ...gravel(), bumpScale: .03 }), 1, .8), R = rng(1943);
    const sl = new Parts(); sl.box('wood', '#5a4a3c', 0, -.235, 0, 1.9, .15, .22); for (const s of [-1, 1]) { sl.box('wood', '#3b3835', s * RAIL, -.15, 0, .2, .025, .17); for (const e of [-1, 1]) sl.box('wood', '#2e2b29', s * RAIL + e * .068, -.125, 0, .03, .05, .05); }
    const base = sl.geometry('wood'), wood = M.wood.clone(); snowy(wood, .85, .82); wood.customProgramCacheKey = () => 'rail-sleeper';
    { const f = wood.onBeforeCompile; wood.onBeforeCompile = sh => { f(sh); sh.vertexShader = sh.vertexShader.replace('vRp = position;', '#ifdef USE_INSTANCING\n vRp = ( instanceMatrix * vec4( position, 1. ) ).xyz;\n#else\n vRp = position;\n#endif\n'); }; }
    const X = RAIL, rail = (x, s) => [[x - .055, -.13, '#5d4a3e'], [x - .012, -.11, '#5a483d'], [x - .012, -.045, '#5a483d'], [x - .033, -.035, '#6d6660'], [x - .033, 0, '#c9ced2'], [x + .033, 0, '#c9ced2'], [x + .033, -.035, '#6d6660'], [x + .012, -.045, '#5a483d'], [x + .012, -.11, '#5a483d'], [x + .055, -.13, '#5d4a3e']];
    for (let i = 0; i < pieces; i++) {
      const a = i / pieces * L, b = (i + 1) / pieces * L;
      for (const x of [-X, X]) lay(S, sweep(line, a, b, rail(x), 2.2), M.bare, 'Rails', false);
      // ballast, broken where a bridge carries the track
      let from = null; const run = []; for (let s = a; s <= b + .01; s += 1) { const g = gaps.some(q => within(line, min(s, b), ...q)); if (!g && from == null) from = min(s, b); if ((g || s + 1 > b + .01) && from != null) { run.push([from, g ? min(s, b) : b]); from = null; } }
      for (const [c, d] of run) if (d - c > .3) lay(S, sweep(line, c, d, [[-2.75, -1.25, '#cfd4d8'], [-1.62, -.24, '#a5a39f'], [-1.0, -.2, '#8f8a84'], [-.5, -.23, '#8a857e'], [0, -.2, '#a4a19c'], [.5, -.23, '#8a857e'], [1.0, -.2, '#8f8a84'], [1.62, -.24, '#a5a39f'], [2.75, -1.25, '#cfd4d8']], 2.2, 1.6), bed, 'Ballast', false);
      const n = round((b - a) / sleeper), g = base.clone(), q = new T.InstancedMesh(g, wood, n), m = new T.Matrix4(), j = new T.Matrix4(), box = new T.Box3(); for (let k = 0; k < n; k++) { line.frame(a + (k + .5) * (b - a) / n, m); box.expandByPoint(V().setFromMatrixPosition(m)); m.multiply(j.makeRotationY((R() - .5) * .05).setPosition((R() - .5) * .06, 0, 0)); q.setMatrixAt(k, m); }
      box.getBoundingSphere(g.boundingSphere = new T.Sphere()); g.boundingSphere.radius += 2; q.receiveShadow = true; q.userData.keep = q.userData.noContact = true; q.name = 'Sleepers'; S.add(q);
    }
  }
  const gravel = () => once('gravel', () => { const R = rng(50), b = cv(256, 256, c => { c.fillStyle = '#444'; c.fillRect(0, 0, 256, 256); }), h = b.getContext('2d'); const a = cv(256, 256, c => { c.fillStyle = '#6f6c68'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 90 + R() * 130 | 0, x = R() * 256, y = R() * 256, r = 2 + R() * 4; for (const o of [0, -256, 256]) { c.fillStyle = `rgb(${v},${v - 3},${v - 7})`; h.fillStyle = `rgb(${v},${v},${v})`; for (const k of [c, h]) { k.beginPath(); k.ellipse(x + o, y, r, r * .7, R() * 3, 0, 7); k.fill(); } } } }); return { map: K.shared(tex(a)), bumpMap: K.shared(tex(b, false)) }; });

  // ---------- bridges
  function viaduct(S, line, s0, s1, { ground, span: want = 11.5, colour = '#a3a29f' } = {}) {
    const M = mats(S), L = span(line, s0, s1), n = max(1, round(L / want)), w = L / n, pier = 1.9, r = (w - pier) / 2, H = 1.75, top = -.42, spring = top - .95 - r, P = new Parts(), at = (s, x, y) => line.point(s, x, y), low = '#7f7d79';
    const f = new T.Matrix4(), side = (s, x) => V(x, 0, 0).transformDirection(line.frame(s, f));
    for (let i = 0; i < n; i++) {
      const c = s0 + (i + .5) * w, N = 16, arch = k => { const a = PI * (1 - k / N); return [c + cos(a) * r, spring + sin(a) * r]; };
      for (let k = 0; k < N; k++) { const [a, ya] = arch(k), [b, yb] = arch(k + 1);
        for (const x of [-1, 1]) { P.quad('stone', colour, at(a, x * H, ya), at(b, x * H, yb), at(b, x * H, top), at(a, x * H, top), side(a, x), [[a / 4, ya / 4], [b / 4, yb / 4], [b / 4, top / 4], [a / 4, top / 4]]);
          // the ring of voussoirs, a little proud
          const e = .42, q = (k2, o) => { const t = PI * (1 - k2 / N); return at(c + cos(t) * (r + o), x * (H + .07), spring + sin(t) * (r + o)); }; P.quad('stone', k % 2 ? '#cfc8bb' : '#aca599', q(k, 0), q(k + 1, 0), q(k + 1, e), q(k, e), side(a, x)); }
        P.quad('stone', low, at(a, -H, ya), at(a, H, ya), at(b, H, yb), at(b, -H, yb), V(0, spring + sin(PI * (1 - (k + .5) / N)) * r > spring ? -1 : 0, 0), [[0, k * .3], [.9, k * .3], [.9, (k + 1) * .3], [0, (k + 1) * .3]]); }
    }
    for (let i = 0; i <= n; i++) {        // piers, tapering, on footings in the rock
      const s = s0 + i * w, m = line.frame(s, new T.Matrix4()), c = V().setFromMatrixPosition(m), e = i === 0 || i === n ? pier * .9 : pier / 2, g = min(...[[-2, -2], [2, -2], [-2, 2], [2, 2], [0, 0]].map(([x, z]) => { const q = V(x, 0, z).applyMatrix4(m); return ground(q.x, q.z); })) - c.y - 1.5;
      for (const x of [-1, 1]) P.quad('stone', colour, at(s - pier / 2, x * H, spring), at(s + pier / 2, x * H, spring), at(s + pier / 2, x * H, top), at(s - pier / 2, x * H, top), side(s, x), [[s / 4, spring / 4], [(s + pier) / 4, spring / 4], [(s + pier) / 4, top / 4], [s / 4, top / 4]]);
      if (g > spring - .4) continue; const tall = spring - g, tap = tall * .035;
      P.at(m, q => { const ring = (y, k) => [V(-H - k, y, -e - k), V(H + k, y, -e - k), V(H + k, y, e + k), V(-H - k, y, e + k)], A = ring(spring, .02), B = ring(g, tap), O = [V(0, 0, -1), V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0)];
        for (let j = 0; j < 4; j++) { const a = A[j], b = A[(j + 1) % 4], c2 = B[(j + 1) % 4], d = B[j], l = a.distanceTo(b); q.quad('stone', colour, a, b, c2, d, O[j], [[0, spring / 4], [l / 4, spring / 4], [(l + tap) / 4, g / 4], [-tap / 4, g / 4]]); }
        q.box('stone', '#cbc4b7', 0, spring - .14, 0, H * 2 + .34, .28, e * 2 + .34); if (tall > 14) { const y = g + tall * .45, t = tap * .55; q.box('stone', '#c6bfb2', 0, y, 0, H * 2 + t * 2 + .3, .32, e * 2 + t * 2 + .3); } });
    }
    P.into(S.scene, M, 'Viaduct'); const E = 1.4;
    for (const x of [-1, 1]) { const o = x * H, i = x * (H - .34), prof = [[o + x * .1, top - .34, '#a49d91'], [o + x * .16, top - .1, '#bdb6a9'], [o + x * .16, top + .02, '#d5cfc3'], [o, top + .02, '#bdb6a9'], [o, top + .78, '#c4bdb0'], [o + x * .07, top + .8, '#d8d2c6'], [o + x * .07, top + .94, '#e4e2de'], [i - x * .05, top + .94, '#e4e2de'], [i - x * .05, top + .8, '#d8d2c6'], [i, top + .78, '#b2ab9e'], [i, top + .1, '#a49d91']]; if (x > 0) prof.reverse(); lay(S, sweep(line, s0 - E, s0 + L + E, prof, 1.6, 4), M.stone, 'Parapet', true); }
    lay(S, sweep(line, s0 - E, s0 + L + E, [[-H, top + .1, '#b7bcc0'], [-1, top + .17, '#97928b'], [1, top + .17, '#97928b'], [H, top + .1, '#b7bcc0']], 1.6, 2), M.stone, 'Bridge deck', true);
    return { s0, s1: s0 + L, kind: 'viaduct' };
  }

  function trestle(S, line, s0, s1, { ground, bay = 15, colour = '#5e4a41' } = {}) {
    const M = mats(S), L = span(line, s0, s1), n = max(1, round(L / bay)), w = L / n, P = new Parts(), at = (s, x, y) => line.point(s, x, y), G = 1.05, y0 = -.55, y1 = -2.5, dark = '#4a3b35';
    const bar = (a, b, r = .05, c = colour) => P.rod('steel', c, a, b, r, r, 4, false);
    for (let i = 0; i < n; i++) { const a = s0 + i * w, N = 6; for (const x of [-G, G]) for (let k = 0; k < N; k++) { const u = a + w * k / N, v = a + w * (k + 1) / N; bar(at(u, x, y0), at(v, x, y0), .11); bar(at(u, x, y1), at(v, x, y1), .11); bar(at(u, x, y0), at(u, x, y1), .07); bar(k % 2 ? at(u, x, y1) : at(u, x, y0), k % 2 ? at(v, x, y0) : at(v, x, y1), .065); }
      for (let k = 0; k <= N; k++) { const u = a + w * k / N; bar(at(u, -G, y1), at(u, G, y1), .06); bar(at(u, -1.9, y0 + .08), at(u, 1.9, y0 + .08), .08, dark); if (k < N) bar(at(u, -G, y1), at(u + w / N, G, y1), .04); } }
    for (let i = 0; i <= n; i++) {
      const s = s0 + i * w, m = line.frame(s, new T.Matrix4()), c = V().setFromMatrixPosition(m), base = (x, z) => { const q = V(x, 0, z).applyMatrix4(m); return ground(q.x, q.z) - c.y; }, g = max(base(0, 0), -70) - .2; if (i === 0 || i === n) { P.at(m, q => q.box('stone', '#b9b3a8', 0, (y1 + min(g, y1 - 2)) / 2 - 1, 0, 4, abs(min(g, y1 - 2) - y1) + 2, 2.6)); continue; } if (g > y1 - 1) continue;
      const tall = y1 - g, k = .085, leg = (x, z, y) => { const d = y1 - y; return V(x * (G + d * k), y, z * (.75 + d * k * .55)).applyMatrix4(m); }, tiers = max(1, round(tall / 7));
      for (const x of [-1, 1]) for (const z of [-1, 1]) { let gy = g; for (let q = 0; q < 6; q++) { const d = y1 - gy; gy = max(-90, base(x * (G + d * k), z * (.75 + d * k * .55))) - .1; } const f = leg(x, z, min(gy, y1 - 1.5)); P.box('stone', '#aaa499', f.x, f.y - .7, f.z, 1.7, 2.4, 1.7); bar(leg(x, z, y1), f, .13); }
      for (let t = 0; t < tiers; t++) { const a = y1 - tall * t / tiers, b = y1 - tall * (t + 1) / tiers; for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { bar(leg(...p, a), leg(...q, b), .05); bar(leg(...q, a), leg(...p, b), .05); if (t) bar(leg(...p, a), leg(...q, a), .075); } }
    }
    for (const x of [-1.95, 1.95]) { for (let s = 0; s <= L; s += 2.4) bar(at(s0 + s, x, y0 + .08), at(s0 + s, x, .62), .03, dark); for (let s = 0; s < L; s += 2.4) for (const y of [.12, .62]) bar(at(s0 + s, x, y), at(s0 + min(L, s + 2.4), x, y), .026, dark); }
    P.into(S.scene, M, 'Trestle'); lay(S, sweep(line, s0, s0 + L, [[-1.95, -.4, '#8b8074'], [-.85, -.38, '#7d7267']], 2, 2), M.wood, 'Walkway', true); lay(S, sweep(line, s0, s0 + L, [[.85, -.38, '#7d7267'], [1.95, -.4, '#8b8074']], 2, 2), M.wood, 'Walkway', true);
    return { s0, s1: s0 + L, kind: 'trestle' };
  }

  function gallery(S, line, s0, s1, { side = 1 } = {}) {       // side: the open side, +1 left
    const M = mats(S), P = new Parts(), at = (s, x, y) => line.point(s, x, y), n = round((s1 - s0) / 3.6), w = (s1 - s0) / n, f = new T.Matrix4(), con = '#a7a49d';
    for (let i = 0; i <= n; i++) P.at(line.frame(s0 + i * w, new T.Matrix4()), q => { q.box('stone', con, side * 2.55, 1.6, 0, .55, 5.4, .62); q.box('stone', '#bab6ae', side * 2.3, 4.12, 0, 1, .36, .5); q.box('stone', '#97938b', 0, 4.35, 0, 5.4, .34, .42); });
    P.into(S.scene, M, 'Gallery'); const a = s0 - .6, b = s1 + .6, X = x => x * side, flip = p => side > 0 ? p : p.reverse();
    lay(S, sweep(line, a, b, flip([[X(-9), 8.6, '#fff'], [X(-3), 5.6, '#fff'], [X(3.2), 4.86, '#fff'], [X(3.2), 4.5, '#8f8b84'], [X(2.9), 4.5, '#77736d']]), 1.8, 4), M.stone, 'Gallery roof', true).material.side = T.DoubleSide;
    lay(S, sweep(line, a, b, flip([[X(3), 4.5, '#6b6862'], [X(-2.7), 4.7, '#6b6862'], [X(-2.7), -1.4, '#7d7972']]).reverse(), 1.8, 4), M.stone, 'Gallery inside', true);
    for (const s of [a, b]) { const Q = new Parts(), d = V(0, 0, s === a ? -1 : 1).transformDirection(line.frame(s, f)); Q.quad('stone', con, at(s, X(-9), 8.6), at(s, X(-3), 5.6), at(s, X(-2.7), 4.5), at(s, X(-9), 3), d); Q.quad('stone', con, at(s, X(-3), 5.6), at(s, X(3.2), 4.86), at(s, X(3.2), 4.5), at(s, X(-2.7), 4.5), d); Q.quad('stone', con, at(s, X(-9), 3), at(s, X(-2.7), 4.5), at(s, X(-2.7), -1.6), at(s, X(-9), -1.6), d); Q.into(S.scene, M, 'Gallery end'); }
  }

  function poles(S, line, { side = 1, every = 38, off = 3.4, skip = [] } = {}) {
    const P = new Parts(); P.rod('wood', '#4b3e33', [0, -2, 0], [0, 6.4, 0], .13, .09, 7); for (const y of [5.4, 6]) { P.box('wood', '#4b3e33', 0, y, 0, 1.5, .1, .1); for (const x of [-.65, -.3, .3, .65]) P.rod('wood', '#dfe4e2', [x, y + .05, 0], [x, y + .2, 0], .035, .03, 5); }
    const L = line.length, n = floor(L / every), g = P.geometry('wood'), list = [], m = new T.Matrix4(); for (let i = 0; i < n; i++) { const s = i * L / n; if (!skip.some(q => within(line, s, ...q))) list.push(s); }
    const q = new T.InstancedMesh(g, S._rail.wood, list.length), seg = []; const top = (s, x, y) => { const a = line.at(s), p = line.point(s, side * off, 0); return p.add(V(cos(a.yaw) * x, y, -sin(a.yaw) * x)); };
    list.forEach((s, i) => { const a = line.at(s), p = line.point(s, side * off, 0); q.setMatrixAt(i, m.makeRotationY(a.yaw).setPosition(p)); const e = list[(i + 1) % list.length]; if (span(line, s, e) > every * 2.6) return; for (const y of [5.62, 6.22]) for (const x of [-.65, -.3, .3, .65]) { const A = top(s, x, y), B = top(e, x, y); let o = A; for (let k = 1; k <= 6; k++) { const t = k / 6, r = A.clone().lerp(B, t); r.y -= .55 * 4 * t * (1 - t); seg.push(o, r); o = r; } } });
    q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.userData.keep = q.userData.noContact = true; q.name = 'Telegraph poles'; S.add(q);
    const w = new T.LineSegments(new T.BufferGeometry().setFromPoints(seg), new T.LineBasicMaterial({ color: '#2f3133', transparent: true, opacity: .55 })); w.name = 'Wires'; S.add(w);
  }

  // ---------- vehicles. Each builder fills P (what never moves) and says what does.
  const HULL = '#4d544c', HULL2 = '#5b5f55', DARK = '#26282a', FRAME = '#1f2123', MARK = '#d9d6cc', OCHRE = '#a8772c', RED = '#7e2f26', WOOD = '#8a7354';
  const stencil = (text, sub) => once('st' + text + sub, () => K.shared(tex(cv(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(224,221,210,.9)'; c.textBaseline = 'middle'; c.font = '700 74px "Arial Narrow", Arial, sans-serif'; c.fillText(text, 8, 44); c.font = '600 30px "Arial Narrow", Arial, sans-serif'; c.fillText(sub, 10, 104); const R = rng(text.length * 7 + sub.length); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${R() * .6})`; c.fillRect(R() * w, R() * h, 1 + R() * 4, 1 + R() * 3); } }))));
  function letter(on, text, sub, x, y, z, w, ry) { const m = new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshStandardMaterial({ map: stencil(text, sub), transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; m.userData.noContact = true; on.add(m); return m; }
  const pt = (x, y, z, ry = 0) => ({ x, y, z, ry });

  function under(P, len, a) {        // solebars, buffer beams, couplers, brake gear, steps
    const e = len / 2; for (const s of [-1, 1]) { P.box('steel', FRAME, s * .86, .84, 0, .1, .24, len - .1); P.box('steel', DARK, 0, .84, s * (e - .06), 2.3, .3, .12); P.rod('steel', '#34373a', [0, .78, s * e], [0, .78, s * (e + .34)], .09, .09, 8); P.rod('steel', '#45484b', [0, .78, s * (e + .32)], [0, .78, s * (e + .4)], .2, .22, 12); P.path('steel', '#17181a', [[s * .5, .74, s * e], [s * .54, .45, s * (e + .16)], [s * .5, .52, s * (e + .36)]], .035, 5); }
    for (let z = -e + 1.2; z < e - 1; z += 1.5) P.box('steel', FRAME, 0, .82, z, 1.7, .16, .1);
    // truss rods and an air tank between the bogies
    for (const s of [-1, 1]) P.path('steel', '#2b2d30', [[s * .8, .72, -a + .3], [s * .8, .36, -a * .35], [s * .8, .36, a * .35], [s * .8, .72, a - .3]], .025, 5); P.rod('steel', '#33373a', [.42, .5, -.7], [.42, .5, .7], .19, .19, 10); P.box('steel', '#2b2d30', -.45, .52, .1, .5, .34, .6);
  }
  function roofArc(w, y, rise, n = 10) { const o = []; for (let i = 0; i <= n; i++) { const k = i / n * 2 - 1; o.push([k * w / 2, y + rise * (1 - k * k * (1.15 - .15 * k * k))]); } return o; }

  const BUILD = {
    // A steel covered wagon: sliding doors in both sides, a door in each end, a walkway along the roof, and room to stand inside.
    van(P, o, on) {
      const len = 10.4, a = 3.35, e = len / 2, W = 1.24, F = 1.04, E = 3.18, D = 1.2, DH = 2.98, hue = o.colour || HULL, R = rng(o.seed || 3); under(P, len, a);
      P.box('wood', '#4a4138', 0, F - .05, 0, W * 2, .1, len); P.quad('inWood', '#8b7a63', [-W, F + .012, -e], [W, F + .012, -e], [W, F + .012, e], [-W, F + .012, e], V(0, 1, 0), [[-e / 2, 0], [-e / 2, W], [e / 2, W], [e / 2, 0]]);
      // sides: sheets outside, a second skin inside, posts between; open where the door is
      for (const s of [-1, 1]) {
        for (const [z0, z1] of [[-e, -D], [D, e]]) { const c = (z0 + z1) / 2, l = z1 - z0; P.box('paint', hue, s * W, (F + E) / 2, c, .05, E - F, l); P.quad('inPaint', '#6b6d64', [s * (W - .03), F, z0], [s * (W - .03), F, z1], [s * (W - .03), E, z1], [s * (W - .03), E, z0], V(-s, 0, 0)); for (let z = z0 + .05; z <= z1 - .02; z += (l - .1) / 4) { P.box('paint', '#434a43', s * (W + .045), (F + E) / 2, z, .07, E - F, .09); P.box('inPaint', '#565a52', s * (W - .07), (F + E) / 2, z, .07, E - F, .06); } for (const y of [F + .72, F + 1.42]) P.box('inWood', '#7c6a52', s * (W - .06), y, c, .04, .14, l); }
        P.box('paint', hue, s * W, (DH + E) / 2, 0, .05, E - DH, D * 2); P.box('steel', '#2c2f31', s * (W + .13), DH + .06, D * .95, .05, .07, D * 4.2); P.box('steel', '#2c2f31', s * (W + .13), F - .02, D * .95, .05, .05, D * 4.2);
        for (const z of [-D, D]) P.box('steel', '#3a3e3f', s * (W + .02), (F + DH) / 2, z, .1, DH - F, .08);
        // a grab rail along the side, and a step board under it
        for (const [z0, z1] of [[-e + .35, -D - .3], [D + 2.75 > e ? e : e - .1, e]]) if (z1 - z0 > .5) rail(P, s, z0, z1); rail(P, s, D + .28, e - .35);
        P.box('wood', '#57493b', s * (W + .13), F - .32, 0, .26, .05, len - 1.4); for (let z = -e + 1; z < e; z += 1.68) P.box('steel', DARK, s * (W + .02), F - .24, z, .3, .16, .05);
        P.box('steel', '#383b3d', s * (W + .02), .5, 0, .34, .05, .7); for (const z of [-.3, .3]) P.box('steel', '#383b3d', s * (W - .02), .66, z, .05, .36, .05);
      }
      // ends, each with a doorway and a ladder beside it
      for (const s of [-1, 1]) {
        const z = s * e, d = .42, H = F + 1.98; for (const q of [-1, 1]) { P.box('paint', hue, q * (W + d) / 2, (F + E) / 2, z, W - d, E - F, .05); P.box('paint', '#434a43', q * (d + .05), (F + H) / 2, z + s * .04, .08, H - F, .07); P.box('paint', '#434a43', q * (W - .06), (F + E) / 2, z + s * .04, .1, E - F, .08); }
        P.box('paint', hue, 0, (H + E) / 2, z, d * 2, E - H, .05); P.prism('paint', hue, [...roofArc(W * 2, E - .02, .44)], z - .025, z + .025); P.box('steel', '#3a3e3f', 0, F - .02, z + s * .16, .9, .05, .34);
        const lx = s * -.86; for (const q of [-.2, .2]) P.rod('steel', '#3b3f41', [lx + q, F - .3, z + s * .13], [lx + q, E + .5, z + s * .13], .02, .02, 5); for (let y = F - .1; y < E + .4; y += .3) P.rod('steel', '#3b3f41', [lx - .2, y, z + s * .13], [lx + .2, y, z + s * .13], .016, .016, 5);
        P.box('paint', RED, s * .98, F + .3, z + s * .06, .13, .13, .1); P.rod('lamp', '#5a1512', [s * .98, F + .3, z + s * .1], [s * .98, F + .3, z + s * .13], .05, .05, 8);
      }
      const arc = roofArc(W * 2 + .16, E, .48), inn = roofArc(W * 2 - .06, E - .03, .42); P.prism('paint', '#5a5f5a', arc, -e - .1, e + .1, { open: true, ends: false, smooth: true }); P.prism('inPaint', '#5f625b', inn.slice().reverse(), -e, e, { open: true, ends: false }); for (let z = -e + .8; z < e; z += 1.25) { P.prism('inPaint', '#4e524b', roofArc(W * 2 - .1, E - .09, .42), z - .03, z + .03); P.prism('paint', '#4b514b', roofArc(W * 2 + .19, E + .015, .485), z - .03, z + .03, { open: true, ends: false, smooth: true }); }
      for (const s of [-1, 1]) { P.box('paint', '#40463f', s * (W + .06), E - .04, 0, .1, .1, len + .2); P.box('wood', '#6b5b48', s * .17, E + .57, 0, .3, .045, len + .3); } for (let z = -e + .3; z < e; z += 1.6) P.box('steel', DARK, 0, E + .52, z, .72, .06, .06);
      for (const z of [-2.6, 2.6]) { P.rod('steel', '#3b3f41', [.72, E + .28, z], [.72, E + .52, z], .13, .11, 10); P.rod('steel', '#3b3f41', [.72, E + .55, z], [.72, E + .62, z], .2, .06, 10); }
      // cargo: crates and drums at both ends, the middle kept clear
      const crate = (x, y, z, w, h, d, c = '#7b6a48') => { P.box('inWood', c, x, y + h / 2, z, w, h, d); for (const q of [-1, 1]) { P.box('inWood', '#5d4f35', x, y + h / 2, z + q * d * .36, w + .03, h + .03, .07); } P.box('steel', '#3b3b38', x + (x < 0 ? w / 2 + .01 : -w / 2 - .01), y + h * .55, z, .03, .08, .16); };
      if (o.load !== false) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = (i % 2 ? .72 : -.72), z = s * (2.35 + floor(i / 2) * .98), h = .5 + R() * .3; crate(x, F, z, .8, h, .86, i % 3 ? '#7b6a48' : '#5e6247'); if (R() < .72) crate(x, F + h, z + (R() - .5) * .1, .7, .42, .74, '#80704f'); } for (let i = 0; i < 3; i++) P.rod('inPaint', '#4a5146', [-.72 + i * .05, F, 1.55 + i * .02 - (i === 2 ? 2.9 : 0)], [-.72 + i * .05, F + .86, 1.55 + i * .02 - (i === 2 ? 2.9 : 0)], .28, .28, 14); }
      for (const z of [-2.2, 2.2]) { P.rod('steel', '#2f3234', [0, E + .32, z], [0, E - .06, z], .012, .012, 4); P.rod('steel', '#3f4244', [0, E - .1, z], [0, E - .02, z], .13, .05, 10); P.rod('lamp', '#ffb765', [0, E - .19, z], [0, E - .1, z], .045, .05, 8); }
      letter(on, '' + (o.no || 2204), '12 t   LÜ 11,2 m', W + .03, F + 1.72, -3.05, 1.9, PI / 2); letter(on, '' + (o.no || 2204), '12 t   LÜ 11,2 m', -W - .03, F + 1.72, -3.05, 1.9, -PI / 2);
      const slab = s => { const q = new Parts(), w = D * 2 + .12, h = DH - F + .02; q.box('paint', '#525a50', 0, h / 2, 0, .06, h, w); for (const y of [.12, h / 2, h - .12]) q.box('paint', '#434a43', s * .045, y, 0, .05, .12, w); for (const z of [-1, 1]) q.box('paint', '#434a43', s * .045, h / 2, z * (w / 2 - .06), .05, h, .12); for (const k of [-1, 1]) q.box('paint', '#434a43', s * .045, h * .5, 0, .045, .09, hypot(w, h) * .47, [k * .7, 0, 0]); q.rod('steel', '#8d9294', [s * .11, h * .42, -w / 2 + .22], [s * .11, h * .62, -w / 2 + .22], .02, .02, 6); q.box('steel', '#2c2f31', s * .05, h * .5, -w / 2 + .07, .08, .12, .16); q.box('paint', OCHRE, s * .071, h - .32, w * .32, .01, .2, .3); return q; };
      const leaf = s => { const q = new Parts(); q.box('paint', '#525a50', .42, .98, 0, .84, 1.94, .045); q.box('paint', '#434a43', .42, 1, s * .03, .66, .09, .03); q.box('paint', '#434a43', .42, 1.8, s * .03, .66, .09, .03); q.box('paint', '#434a43', .42, .2, s * .03, .66, .09, .03); q.rod('steel', '#8d9294', [.74, .92, s * .05], [.74, .92, s * .12], .02, .02, 6); q.rod('steel', '#8d9294', [.74, .92, s * .11], [.6, .92, s * .11], .018, .018, 6); return q; };
      return { len, a, gap: .8, wheels: 'bogie', doors: {
        left: { part: slab(1), slide: [W + .09, F, 0, 0, 0, D * 2 + .1] }, right: { part: slab(-1), slide: [-W - .09, F, 0, 0, 0, D * 2 + .1] },
        front: { part: leaf(1), hinge: [-.42, F + .02, e + .03, 0, 1.9] }, rear: { part: leaf(1), hinge: [.42, F + .02, -e - .03, PI, 1.9] } },
        points: { roof: pt(0, E + .6, 0), roofFront: pt(0, E + .6, 3.9), roofRear: pt(0, E + .6, -3.9), sillL: pt(W - .22, F + .02, 0, PI / 2), sillR: pt(-W + .22, F + .02, 0, -PI / 2), railL: pt(W + .16, F + 1.32, D + 1.6, -PI / 2), railR: pt(-W - .16, F + 1.32, D + 1.6, PI / 2), interior: pt(0, F + .02, 0), interiorFront: pt(0, F + .02, 1.75, PI), interiorRear: pt(0, F + .02, -1.75), ladderFront: pt(-.86, F - .1, e + .36, PI), ladderRear: pt(.86, F - .1, -e - .36) } };
    },
    // A flat wagon: something large and square under a tarpaulin, lashed down.
    flat(P, o, on) {
      const len = 10.4, a = 3.35, e = len / 2, F = 1.04, W = 1.22; under(P, len, a); P.box('wood', '#6d5c48', 0, F - .05, 0, W * 2, .1, len); for (const s of [-1, 1]) { P.box('steel', '#3f4543', s * (W + .02), F - .1, 0, .07, .22, len); for (let z = -e + .5; z < e; z += 1.55) { P.box('steel', '#33383a', s * (W + .07), F + .3, z, .07, .95, .09); } P.box('wood', '#6b5a45', s * (W - .02), F + .16, 0, .06, .24, len - .3); P.box('wood', '#6b5a45', 0, F + .2, s * (e - .05), W * 2 - .1, .36, .07); }
      // the load: a sheet drawn over it, sagging between the high points
      const R = rng(o.seed || 9), nz = 30, nx = 18, lx = .98, z0 = -4.1, z1 = 4.1, H = (u, v) => { const bump = 1.5 + .32 * exp(-(((v - .3) / .16) ** 2)) + .22 * exp(-(((v - .72) / .13) ** 2)), k = abs(u); return F + .02 + bump * (k < .72 ? 1 - .05 * (k / .72) ** 2 : 1 - .05 - .93 * ((k - .72) / .28) ** .82); };
      const pos = (i, j) => { const v = j / nz, u = i / nx * 2 - 1, k = abs(u), end = min(1, min(v, 1 - v) / .07), fold = .035 * sin(v * 60 + sin(i) * 2) * (k > .7 ? 1 : .25); let y = F + .02 + (H(u, v) - F - .02) * (end < 1 ? .1 + .9 * end ** .6 : 1); return V(Math.sign(u) * (k < .72 ? k / .72 * lx * .94 : lx * .94 + (k - .72) / .28 * .13) + fold * Math.sign(u), y + .02 * sin(i * 1.7 + j * .9), mix(z0, z1, v) + (end < 1 ? 0 : .02 * sin(i * 2.1))); };
      const G = [], NN = []; for (let j = 0; j <= nz; j++) { G.push([]); for (let i = 0; i <= nx; i++) G[j].push(pos(i, j)); } for (let j = 0; j <= nz; j++) { NN.push([]); for (let i = 0; i <= nx; i++) NN[j].push(G[min(nz, j + 1)][i].clone().sub(G[max(0, j - 1)][i]).cross(G[j][min(nx, i + 1)].clone().sub(G[j][max(0, i - 1)])).normalize()); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) P.quad('cloth', (i * 7 + j * 3) % 9 ? '#5a5d48' : '#565945', G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i], NN[j][i], null, [NN[j][i], NN[j][i + 1], NN[j + 1][i + 1], NN[j + 1][i]]);
      for (const v of [.12, .3, .5, .7, .88]) { const j = round(v * nz), L = G[j].map(p => p.clone().add(V(0, .02, 0))); L.unshift(V(-W, F, L[0].z)); L.push(V(W, F, L[0].z)); L.forEach((p, i) => { if (i && i < L.length - 1) p.x *= 1.015; }); P.path('wood', '#a08f6d', L, .016, 4); }
      letter(on, '' + (o.no || 3117), '15 t', W + .06, F - .1, 3.6, .8, PI / 2);
      return { len, a, gap: .8, wheels: 'bogie', points: { deck: pt(0, F, e - .55), load: pt(0, F + 1.85, -1.2) } };
    },
    // An open wagon of crates and drums under netting ropes.
    crates(P, o, on) {
      const len = 10.4, a = 3.35, e = len / 2, F = 1.04, W = 1.22, R = rng(o.seed || 21), hue = o.colour || HULL2; under(P, len, a); P.box('wood', '#6d5c48', 0, F - .05, 0, W * 2, .1, len);
      for (const s of [-1, 1]) { for (const y of [.14, .42, .7]) { P.box('wood', '#6f6350', s * W, F + y, 0, .05, .25, len - .1); P.box('wood', '#6f6350', 0, F + y, s * (e - .04), W * 2, .25, .05); } for (let z = -e + .1; z <= e; z += (len - .2) / 7) P.box('steel', hue, s * (W + .04), F + .38, z, .06, .95, .1); P.box('steel', hue, s * W, F + .86, 0, .09, .05, len); P.box('steel', hue, 0, F + .86, s * (e - .04), W * 2, .05, .09); }
      const col = ['#7b6a48', '#6c6d4d', '#85744f', '#5f6349', '#77643f']; let z = -e + .75, i = 0; while (z < e - .5) { const d = .85 + R() * .35; if (i % 4 === 3) { for (const x of [-.8, -.2, .4, .95]) { const h = .92; P.rod('paint', ['#4c5347', '#7a3b2e', '#3f4a52'][floor(R() * 3)], [x, F, z], [x, F + h, z], .28, .28, 14); for (const q of [.3, .62]) P.ring('steel', '#33383a', [x, F + h * q, z], .285, .012, 14, 'y'); } z += .72; } else { for (const x of [-.6, .6]) { const h = .7 + R() * .3; P.box('wood', col[floor(R() * 5)], x, F + h / 2, z, 1.08, h, d); for (const q of [-1, 1]) P.box('wood', '#594c36', x, F + h / 2, z + q * d * .37, 1.11, h + .03, .08); if (R() < .72) { const h2 = .45 + R() * .32, c2 = col[floor(R() * 5)]; P.box('wood', c2, x + (R() - .5) * .16, F + h + h2 / 2, z, .9, h2, d * .82, [0, (R() - .5) * .2, 0]); } } z += d + .06; } i++; }
      letter(on, '' + (o.no || 3340), '14 t', W + .035, F + .42, -2.6, 1.4, PI / 2);
      return { len, a, gap: .8, wheels: 'bogie', points: { deck: pt(0, F + 1.1, 0) } };
    },
    tank(P, o, on) {
      const len = 9.4, a = 3, e = len / 2, F = 1.04, r = .98, Y = F + r + .22; under(P, len, a); P.box('steel', FRAME, 0, F - .05, 0, 2.2, .08, len);
      P.turn('paint', '#59605a', 0, Y, [[-e + .55, .02], [-e + .58, .5], [-e + .7, .84], [-e + .95, r], [e - .95, r], [e - .7, .84], [e - .58, .5], [e - .55, .02]], 26); for (const z of [-2.7, -1.3, 1.3, 2.7]) P.ring('steel', '#3b4040', [0, Y, z], r + .015, .03, 26, 'z');
      for (const z of [-2.7, 2.7]) for (const s of [-1, 1]) P.box('steel', DARK, s * .62, F + .22, z, .5, .5, .3, [0, 0, s * .5]);
      P.rod('paint', '#59605a', [0, Y + r - .1, 0], [0, Y + r + .32, 0], .42, .42, 16); P.rod('steel', '#3b4040', [0, Y + r + .32, 0], [0, Y + r + .38, 0], .47, .47, 16); P.path('steel', '#3b4040', [[.3, Y + r + .36, 0], [.3, Y + r + .5, 0], [-.3, Y + r + .5, 0], [-.3, Y + r + .36, 0]], .02, 5);
      for (const s of [-1, 1]) { P.box('wood', '#6b5b48', s * .72, Y + r - .1, 0, .3, .04, 3.4); for (const z of [-1.6, 0, 1.6]) { P.rod('steel', '#3b4040', [s * .86, Y + r - .1, z], [s * .86, Y + r + .72, z], .018, .018, 5); } P.rod('steel', '#3b4040', [s * .86, Y + r + .72, -1.6], [s * .86, Y + r + .72, 1.6], .018, .018, 5); }
      for (const q of [-.18, .18]) P.path('steel', '#3b4040', [[1.12, F, q], [1.08, Y + .3, q], [.8, Y + r - .06, q]], .02, 5); for (let y = F + .2; y < Y + .8; y += .3) { const x = y < Y + .3 ? 1.1 : mix(1.08, .8, (y - Y - .3) / .62); P.rod('steel', '#3b4040', [x, y, -.18], [x, y, .18], .015, .015, 5); }
      P.box('paint', OCHRE, 0, Y, e - .5, .5, .34, .1); letter(on, '' + (o.no || 5061), '9 000 L', r + .012, Y + .1, 2.02, 1.15, PI / 2);
      return { len, a, gap: .8, wheels: 'bogie', points: { walkway: pt(.72, Y + r - .08, .9), walkwayR: pt(-.72, Y + r - .08, -.9) } };
    },
    // The guard's van, last: a cabin with windows, a stove pipe, and an open platform behind.
    guard(P, o, on) {
      const len = 8.6, a = 2.7, e = len / 2, W = 1.22, F = 1.04, E = 3.1, z0 = -e + 1.35, z1 = e, hue = '#5a5348'; under(P, len, a); P.box('wood', '#6d5c48', 0, F - .05, 0, W * 2, .1, len); P.quad('inWood', '#8b7a63', [-W, F + .012, z0], [W, F + .012, z0], [W, F + .012, z1], [-W, F + .012, z1], V(0, 1, 0));
      for (const s of [-1, 1]) { const win = [[-.9, .1], [1.3, 2.3]], y0 = F + 1.05, y1 = F + 1.75; let z = z0; for (const [a0, b0] of [...win, [z1, z1]]) { P.box('wood', hue, s * W, (F + E) / 2, (z + a0) / 2, .06, E - F, a0 - z); if (a0 < z1) { P.box('wood', hue, s * W, (F + y0) / 2, (a0 + b0) / 2, .06, y0 - F, b0 - a0); P.box('wood', hue, s * W, (y1 + E) / 2, (a0 + b0) / 2, .06, E - y1, b0 - a0); P.box('glass', '#28343a', s * (W - .01), (y0 + y1) / 2, (a0 + b0) / 2, .02, y1 - y0, b0 - a0); for (const q of [a0, (a0 + b0) / 2, b0]) P.box('paint', '#3c4039', s * (W + .02), (y0 + y1) / 2, q, .06, y1 - y0, .05); P.box('paint', '#3c4039', s * (W + .03), y0 - .03, (a0 + b0) / 2, .1, .06, b0 - a0 + .14); } z = b0; }
        for (let q = z0 + .02; q <= z1; q += (z1 - z0 - .04) / 4) P.box('paint', '#403d35', s * (W + .035), (F + E) / 2, q, .05, E - F, .08); rail(P, s, z0 + .2, z1 - .3, F + .9);
        P.box('steel', '#383b3d', s * (W - .1), .5, -e + .5, .34, .05, .6); }
      for (const [z, s] of [[z0, -1], [z1, 1]]) { for (const q of [-1, 1]) P.box('wood', hue, q * (W + .4) / 2, (F + E) / 2, z, W - .4, E - F, .06); P.box('wood', hue, 0, (F + 1.98 + E) / 2, z, .8, E - F - 1.98, .06); P.prism('wood', hue, roofArc(W * 2, E - .02, .4), z - .03, z + .03); }
      P.prism('cloth', '#4c4f4e', roofArc(W * 2 + .2, E, .44), -e - .12, e + .1, { open: true, ends: false, smooth: true }); P.prism('inPaint', '#5c574a', roofArc(W * 2, E - .03, .38).reverse(), -e, e, { open: true, ends: false }); for (const s of [-1, 1]) P.box('paint', '#3c4039', s * (W + .08), E - .03, 0, .08, .1, len + .2);
      // platform rails, brake wheel, tail lamps
      for (const s of [-1, 1]) { P.rod('steel', '#33383a', [s * 1.14, F, -e + .08], [s * 1.14, E + .02, -e + .08], .03, .03, 6); for (const y of [.5, 1.02]) { P.rod('steel', '#33383a', [s * 1.14, F + y, -e + .08], [s * .34, F + y, -e + .08], .022, .022, 6); } P.rod('steel', '#33383a', [s * .34, F, -e + .08], [s * .34, F + 1.02, -e + .08], .022, .022, 6); P.box('paint', DARK, s * .96, F + 1.3, -e, .2, .26, .2); P.rod('lamp', '#c22418', [s * .96, F + 1.3, -e - .1], [s * .96, F + 1.3, -e - .125], .07, .07, 12); }
      P.rod('steel', '#33383a', [.7, F, -e + .5], [.7, F + 1.05, -e + .5], .025, .025, 6); P.ring('steel', '#8b8f90', [.7, F + 1.05, -e + .5], .2, .018, 16, 'y'); P.path('steel', '#2c2e30', [[-.6, E + .3, 2.6], [-.6, E + .95, 2.6]], .075, 9); P.rod('steel', '#2c2e30', [-.6, E + 1, 2.6], [-.6, E + 1.1, 2.6], .16, .03, 9);
      P.rod('lamp', '#ffb765', [0, E - .12, 1.2], [0, E - .02, 1.2], .06, .05, 8); P.box('inWood', '#7c6a52', -.85, F + .42, 1.4, .6, .06, 2.6); P.box('inPaint', '#33383a', .85, F + .45, 2.6, .5, .9, .5); letter(on, '' + (o.no || 71), 'Zugführer', W + .036, F + .52, .7, 1.2, PI / 2);
      const leaf = () => { const q = new Parts(); q.box('wood', '#544d42', .4, .98, 0, .8, 1.94, .045); q.box('glass', '#28343a', .4, 1.42, 0, .42, .5, .055); q.rod('steel', '#a58a4c', [.7, .92, .03], [.7, .92, .1], .025, .025, 7); return q; };
      return { len, a, gap: .8, wheels: 'bogie', doors: { front: { part: leaf(), hinge: [-.4, F + .02, z1 + .03, 0, 1.9] }, rear: { part: leaf(), hinge: [.4, F + .02, z0 - .03, PI, 1.9] } }, points: { roof: pt(0, E + .46, 0), platform: pt(-.3, F, -e + .7, PI), interior: pt(0, F + .02, .8) } };
    },
    tender(P, o, on) {
      const len = 6.6, a = 1.95, e = len / 2, F = 1.1, W = 1.2, T1 = 2.72, R = rng(4); under(P, len, a); P.box('paint', DARK, 0, F - .04, 0, W * 2 + .1, .1, len);
      P.prism('paint', HULL, [[-W, F], [W, F], [W, T1 - .3], [W - .02, T1], [-W + .02, T1], [-W, T1 - .3]], -e + .1, e - .5); for (const s of [-1, 1]) { P.box('paint', HULL, s * (W - .1), T1 + .22, .2, .05, .5, len - 1.6); P.box('paint', '#3f463f', s * (W + .01), T1 - .02, -.2, .05, .06, len - .7); P.box('paint', OCHRE, s * (W + .008), F + .42, -.2, .012, .05, len - 1); P.rod('steel', '#8b8f90', [s * (W + .06), F, e - .42], [s * (W + .06), T1 + .2, e - .42], .02, .02, 6); }
      P.box('paint', HULL, 0, T1 + .22, -1.95, W * 2 - .2, .5, .05); P.rod('steel', '#3a3e3f', [0, T1, -2.55], [0, T1 + .16, -2.55], .3, .3, 14); P.rod('steel', '#3a3e3f', [0, T1 + .16, -2.55], [0, T1 + .2, -2.55], .34, .34, 14);
      for (let i = 0; i < 260; i++) { const x = (R() * 2 - 1) * (W - .2), z = mix(-1.85, 2.3, R()), h = .5 * (1 - (x / W) ** 2) * (1 - ((z - .2) / 2.4) ** 2); const s = .1 + R() * .16; P.box('steel', ['#141517', '#1d1e21', '#26272b'][i % 3], x, T1 + h + (R() - .5) * .08, z, s, s * .8, s * 1.1, [R() * 3, R() * 3, R() * 3]); } P.prism('steel', '#141517', [[-W + .14, T1], [-.6, T1 + .34], [0, T1 + .46], [.6, T1 + .34], [W - .14, T1]], -1.9, 2.5);
      P.box('paint', DARK, 0, T1 + .55, -3.12, .3, .3, .22); P.rod('lamp', '#7f7a68', [0, T1 + .55, -3.24], [0, T1 + .55, -3.26], .11, .11, 14); letter(on, '47', '', W + .02, F + 1.05, -.1, 1.5, PI / 2); letter(on, '47', '', -W - .02, F + 1.05, -.1, 1.5, -PI / 2);
      return { len, a, gap: .32, wheels: 'bogie', points: { coal: pt(0, T1 + .55, .6) } };
    },
    // The engine: a 2-8-0 with a snow plough, smoke plates and a closed cab. Of no particular class.
    engine(P, o, on) {
      const len = 9.6, a = 1.95, e = len / 2, B = 2.02, r = .74, y = (z, x, h, w, l, c = FRAME) => P.box('steel', c, x, h, z, w, .3, l);
      for (const s of [-1, 1]) { P.box('steel', FRAME, s * .4, .82, .2, .07, .5, len - 1); P.box('paint', DARK, s * 1.06, 1.36, .5, .42, .05, 6.6); P.box('paint', OCHRE, s * 1.275, 1.355, .5, .012, .06, 6.6); }
      // plough: two faces meeting in a blade
      for (const s of [-1, 1]) { P.quad('paint', '#3a3f3d', [0, .1, e + .72], [s * 1.28, .1, e - .12], [s * 1.34, 1.12, e - .3], [0, .98, e + .36], V(s, .3, 1)); P.quad('steel', '#1b1c1e', [0, .1, e + .7], [s * 1.28, .1, e - .14], [s * 1.34, 1.12, e - .32], [0, .98, e + .34], V(-s, -.3, -1)); P.quad('paint', OCHRE, [0, .72, e + .492], [s * 1.31, .74, e - .222], [s * 1.325, .92, e - .245], [0, .87, e + .437], V(s, .3, 1)); }
      P.box('paint', RED, 0, 1.06, e - .32, 2.36, .34, .1); P.rod('steel', '#45484b', [0, 1.06, e - .3], [0, 1.06, e - .02], .1, .1, 8);
      // boiler, smokebox, firebox
      P.turn('paint', '#2d3031', 0, B, [[e - 1.0, .02], [e - 1.02, .4], [e - 1.1, .7], [e - 1.2, r + .03], [e - 2.55, r + .03]], 28); P.turn('paint', HULL, 0, B, [[e - 2.55, r], [e - 6.2, r + .04]], 28); P.rod('steel', '#4a4d4f', [0, B, e - 1.01], [0, B, e - .96], .1, .08, 10); for (const k of [0, PI / 2]) P.box('steel', '#8b8f90', 0, B, e - .94, .5, .035, .03, [0, 0, k + .4]); P.ring('steel', '#3b3e40', [0, B, e - 1.06], .56, .02, 26, 'z');
      for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; P.box('steel', '#3b3e40', cos(t) * .62, B + sin(t) * .62, e - 1.06, .06, .1, .05, [0, 0, t]); }
      for (const z of [e - 2.56, e - 3.5, e - 4.5, e - 5.5, e - 6.15]) P.ring('steel', z === e - 2.56 ? '#26292a' : '#8c7a4a', [0, B, z], r + (e - z - 2.55) * .011 + .006, .02, 28, 'z'); P.prism('paint', HULL, [[-.84, 1.15], [.84, 1.15], [.86, B + .1], [.72, B + .6], [.42, B + .8], [0, B + .86], [-.42, B + .8], [-.72, B + .6], [-.86, B + .1]], e - 7.4, e - 6.15);
      // chimney, domes, whistle, generator
      const Zc = e - 1.75; P.rod('steel', '#232526', [0, B + r - .06, Zc], [0, B + r + .12, Zc], .34, .21, 18); P.rod('steel', '#232526', [0, B + r + .12, Zc], [0, 3.42, Zc], .21, .25, 18, false); P.rod('steel', '#232526', [0, 3.38, Zc], [0, 3.46, Zc], .29, .29, 18); P.rod('steel', '#0a0a0a', [0, 3.461, Zc], [0, 3.463, Zc], .22, .22, 18);
      for (const [z, h, c, q] of [[e - 3.3, .46, HULL, .34], [e - 4.7, .52, HULL, .36]]) { P.rod('paint', c, [0, B + r - .1, z], [0, B + r + h * .7, z], q + .03, q, 18, false); P.rod('paint', c, [0, B + r + h * .7, z], [0, B + r + h * .95, z], q, q * .62, 18, false); P.rod('paint', c, [0, B + r + h * .95, z], [0, B + r + h, z], q * .62, .05, 18); }
      P.rod('bare', '#c6a052', [.25, B + r + .1, e - 5.6], [.25, B + r + .36, e - 5.6], .035, .04, 8); P.rod('bare', '#c6a052', [-.12, B + r + .1, e - 5.75], [-.12, B + r + .32, e - 5.75], .06, .05, 8); P.rod('steel', '#3b3e40', [-.36, B + r + .02, e - 2.45], [-.36, B + r + .02, e - 2.05], .13, .13, 10);
      for (const s of [-1, 1]) { P.path('bare', '#b08d4a', [[s * (r + .1), B + .28, e - 1.3], [s * (r + .12), B + .28, e - 6.2]], .02, 6); for (let z = e - 1.6; z > e - 6; z -= 1.1) P.rod('steel', '#3b3e40', [s * r * .9, B + .22, z], [s * (r + .12), B + .28, z], .018, .018, 5); P.path('steel', '#33373a', [[s * .7, B - .3, e - 1.8], [s * .9, B - .5, e - 2], [s * .92, 1.42, e - 2.1]], .06, 8); P.path('steel', '#5e4a36', [[s * .5, B + .62, e - 3.3], [s * .8, B + .25, e - 3.4], [s * .86, 1.42, e - 3.5]], .022, 5); }
      for (const s of [-1, 1]) { P.box('paint', HULL, s * 1.16, B + .32, e - 1.75, .035, 1.5, 1.5); P.box('paint', '#3f463f', s * 1.14, B + 1.05, e - 1.75, .05, .05, 1.5); for (const z of [e - 1.2, e - 2.3]) P.rod('steel', '#33373a', [s * .66, B + .5, z], [s * 1.14, B + .55, z], .018, .018, 5); letter(on, '47', '', s * 1.182, B + .12, e - 1.55 - s * .15, 1.05, s * PI / 2); }
      // pumps and tanks on the running boards
      P.rod('steel', '#3a3e40', [1.02, 1.42, e - 3.9], [1.02, 2.28, e - 3.9], .16, .16, 12); P.rod('steel', '#4a4e50', [1.02, 1.78, e - 3.9], [1.02, 1.9, e - 3.9], .2, .2, 12); for (const s of [-1, 1]) P.rod('paint', '#3b413c', [s * 1.02, 1.62, e - 6.1], [s * 1.02, 1.62, e - 4.7], .2, .2, 12); P.box('paint', '#3b413c', -1.02, 1.62, e - 3.7, .36, .5, .7);
      // cylinders and slide bars
      for (const s of [-1, 1]) { P.rod('paint', '#3f463f', [s * .94, .62, e - 2.15], [s * .94, .62, e - 1.15], .27, .27, 16); P.rod('steel', '#5a5e60', [s * .94, .62, e - 1.15], [s * .94, .62, e - 1.1], .22, .2, 16); P.rod('paint', '#3f463f', [s * .94, 1.02, e - 2.2], [s * .94, 1.02, e - 1.1], .17, .17, 14); P.box('paint', '#3f463f', s * .74, .86, e - 1.65, .4, .5, .8); for (const q of [.76, .48]) P.box('bare', '#9da2a5', s * .94, q, e - 2.75, .1, .05, 1.2); P.box('steel', FRAME, s * .82, .64, e - 3.32, .36, .5, .07); }
      // cab
      const c0 = -e + .1, c1 = e - 7.35, W = 1.24, F = 1.36, E = 3.16; P.box('steel', DARK, 0, F - .05, (c0 + c1) / 2, W * 2, .1, c1 - c0 + .5); P.quad('inWood', '#5d5142', [-W, F + .012, c0 - .2], [W, F + .012, c0 - .2], [W, F + .012, c1], [-W, F + .012, c1], V(0, 1, 0));
      for (const s of [-1, 1]) { const D0 = c0 + .08, D1 = c0 + .74; P.box('paint', HULL, s * W, (F + F + .86) / 2, (D1 + c1) / 2, .05, .86, c1 - D1); P.box('paint', HULL, s * W, (2.92 + E) / 2, (c0 + c1) / 2, .05, E - 2.92, c1 - c0); for (const z of [c0 + .05, D1, (D1 + c1) / 2, c1 - .03]) P.box('paint', HULL, s * W, (F + E) / 2, z, .06, E - F, .08); P.box('glass', '#2b373d', s * W, 2.57, (D1 + c1) / 2 + .38, .02, .7, (c1 - D1) / 2 - .06); P.box('paint', DARK, s * (W + .06), F + .88, (D1 + c1) / 2, .16, .05, c1 - D1); P.box('steel', '#33373a', s * 1.12, .72, c0 + .4, .3, .05, .5); P.box('steel', '#33373a', s * 1.18, 1.02, c0 + .4, .26, .05, .5); for (const z of [c0 + .02, c0 + .8]) P.rod('bare', '#a9adb0', [s * (W + .07), F - .3, z], [s * (W + .07), F + 1.3, z], .018, .018, 6);
        P.box('paint', HULL, s * 1.04, (F + E) / 2, c1, .4, E - F, .05); P.rod('glass', '#2b373d', [s * .98, 2.62, c1 + .02], [s * .98, 2.62, c1 + .04], .16, .16, 14); P.box('inWood', '#4b3b2c', s * .92, F + .55, c1 - .75, .4, .08, .4); }
      P.box('paint', HULL, 0, B + 1.02, c1, 2.4, .32, .05); P.prism('paint', '#444a46', roofArc(W * 2 + .22, E, .4), c0 - .35, c1 + .14, { open: true, ends: false, smooth: true }); P.prism('inPaint', '#555a50', roofArc(W * 2, E - .02, .36).reverse(), c0 - .3, c1 + .1, { open: true, ends: false }); P.prism('paint', HULL, roofArc(W * 2, E - .02, .36), c1 - .02, c1 + .03); P.box('steel', '#26282a', 0, B - .1, c1 - .08, 1.4, 1.35, .14); for (let i = 0; i < 6; i++) P.rod('bare', i % 2 ? '#b08d4a' : '#c9ccd0', [-.45 + i * .18, B + .42 + (i % 2) * .12, c1 - .16], [-.45 + i * .18, B + .42 + (i % 2) * .12, c1 - .2], .07, .07, 10); P.rod('lamp', '#ff7a2c', [0, B - .42, c1 - .16], [0, B - .42, c1 - .165], .13, .13, 10); P.path('steel', '#8e2c22', [[-.3, B + .2, c1 - .2], [-.3, B + .1, c1 - .55], [.25, B + .1, c1 - .55]], .025, 6);
      // lamps: hooded, as in wartime
      for (const [x, h] of [[-.8, 1.44], [.8, 1.44], [0, B + .92]]) { const z = h > 2 ? e - 1.18 : e - .38; P.rod('paint', DARK, [x, h, z - .16], [x, h, z + .08], .15, .16, 14); P.rod('lamp', '#ffe2a8', [x, h, z + .085], [x, h, z + .09], .115, .115, 14); P.box('paint', DARK, x, h + .13, z + .16, .32, .03, .2, [.2, 0, 0]); }
      // coupled wheels and rods are set in motion by the train
      return { len, a, gap: .3, wheels: 'engine', cyl: e - 1.65, chimney: V(0, 3.5, Zc), cocks: e - 1.2, doors: Object.fromEntries([['left', 1], ['right', -1]].map(([n, s]) => { const q = new Parts(); q.box('paint', '#535b51', 0, .46, .3 * 1, .04, .9, .62); q.box('paint', '#434a43', s * .025, .86, .3, .03, .08, .6); return [n, { part: q, hinge: [s * (W + .01), F, c0 + .1, 0, s * 1.7] }]; })),
        points: { cab: pt(.8, F + .02, c0 + .95, PI / 2), cabRight: pt(-.8, F + .02, c0 + .95, -PI / 2), running: pt(1.08, 1.39, e - 2.75), front: pt(0, 1.24, e - .5) } };
    },
  };
  function rail(P, s, z0, z1, y = 2.36) { P.rod('steel', '#8b9092', [s * 1.39, y, z0], [s * 1.39, y, z1], .02, .02, 6); const n = max(1, round((z1 - z0) / 1.3)); for (let i = 0; i <= n; i++) { const z = mix(z0, z1, i / n); P.rod('steel', '#6d7274', [s * 1.24, y, z], [s * 1.39, y, z], .016, .016, 5); } }

  // ---------- wheels: every axle of the train in one draw, every bogie frame in another
  const WHEEL = .37, DRIVER = .53;
  function wheelset(r, spokes, throwR) { const P = new Parts(), n = 26; P.rod('moving', '#3a3d40', [-.62, 0, 0], [.62, 0, 0], .06, .06, 8); for (const s of [-1, 1]) { const x = s * .5; P.rod('moving', '#b9bdc0', [x - .05, 0, 0], [x + .05, 0, 0], r, r, n, false); P.rod('moving', '#6d7174', [x - s * .06, 0, 0], [x - s * .045, 0, 0], r + .03, r + .03, n); for (const f of [-1, 1]) { const X = x + f * .05; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = (t, R) => V(X, cos(t) * R, sin(t) * R); P.quad('moving', '#5f6366', q(a, r * .8), q(b, r * .8), q(b, r), q(a, r), V(f, 0, 0)); if (!spokes) P.quad('moving', i % 13 ? '#33363a' : '#3d4145', q(a, .1), q(b, .1), q(b, r * .8), q(a, r * .8), V(f, 0, 0)); } }
      P.rod('moving', '#4a4e52', [x - .08, 0, 0], [x + .08, 0, 0], .11, .11, 12); if (spokes) { for (let i = 0; i < spokes; i++) { const t = i / spokes * TAU; P.rod('moving', '#6f2c25', [x, cos(t) * .08, sin(t) * .08], [x, cos(t) * r * .84, sin(t) * r * .84], .03, .022, 5, false); } const c = s > 0 ? 0 : PI / 2; P.rod('moving', '#8b9093', [x + s * .02, cos(c) * throwR, sin(c) * throwR], [x + s * .2, cos(c) * throwR, sin(c) * throwR], .05, .05, 8); for (let i = -3; i <= 3; i++) { const t = c + PI + i * .22; P.rod('moving', '#6f2c25', [x - .035, cos(t) * r * .68, sin(t) * r * .68], [x + .035, cos(t) * r * .68, sin(t) * r * .68], .1, .1, 6); } } } return P.geometry('moving'); }
  function bogieFrame() { const P = new Parts(); for (const s of [-1, 1]) { P.box('steel', '#25282a', s * .66, .44, 0, .09, .16, 1.9); P.box('steel', '#2d3032', s * .7, .32, 0, .08, .12, .8); for (const z of [-.65, .65]) { P.box('steel', '#35393b', s * .7, WHEEL, z, .14, .24, .26); P.rod('steel', '#4a4e50', [s * .7, WHEEL, z], [s * .8, WHEEL, z], .08, .07, 8); P.rod('steel', '#5b4b40', [s * .7, .5, z * .62], [s * .7, .66, z * .62], .07, .07, 7); } for (const z of [-.3, .3]) P.rod('steel', '#5b4b40', [s * .72, .38, z], [s * .72, .6, z], .08, .08, 7); for (const z of [-1.08, -.24, .24, 1.08]) P.box('steel', '#40372f', s * .5, .36, z, .1, .26, .06, [z > 0 ? -.2 : .2, 0, 0]); } P.box('steel', '#25282a', 0, .56, 0, 1.36, .16, .36); return P.geometry('steel'); }

  // ---------- soft puffs: steam, and snow blown up by the wheels. Each one is written once and left to drift.
  function puffs(S, { n, colour, colour2, light = 1, name }) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); const A = (k, w) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * w), w); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }, a0 = A('a0', 4), a1 = A('a1', 4), a2 = A('a2', 4); for (let i = 0; i < n; i++) a0.setW(i, -1e6);
    g.boundingSphere = new T.Sphere(V(), 1e9);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { time: { value: 0 }, map: { value: K.smokeTex }, c1: { value: C(colour) }, c2: { value: C(colour2 || colour) }, wind: { value: V(1.1, 0, .5) } },
      // a0: where, when   a1: speed, how long it lasts   a2: size, growth, strength, turn
      vertexShader: `#include <common>
        #include <logdepthbuf_pars_vertex>
        uniform float time; uniform vec3 wind; attribute vec4 a0, a1, a2; varying vec2 vU; varying float vA, vK, vD;
        void main() { float t = time - a0.w, k = t / a1.w; vK = k; vU = position.xy * .5 + .5;
          if ( k < 0. || k > 1. ) { gl_Position = vec4( 2., 2., 2., 1. ); vA = 0.; return; }
          float d = ( 1. - exp( - 1.6 * t ) ) / 1.6; vec3 p = a0.xyz + a1.xyz * d + wind * ( t - d );
          float r = a2.x + a2.y * sqrt( t ), c = cos( a2.w + t * .3 ), s = sin( a2.w + t * .3 ); vec2 o = mat2( c, s, - s, c ) * position.xy * r; vU = position.xy * .5 + .5;
          vec4 mvPosition = viewMatrix * vec4( p, 1. ); vD = - mvPosition.z; mvPosition.xy += o; gl_Position = projectionMatrix * mvPosition; vA = a2.z * smoothstep( 0., .06, k ) * pow( 1. - k, 1.4 ) * smoothstep( r * .3, r * 1.6, vD );
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `#include <common>
        #include <logdepthbuf_pars_fragment>
        uniform sampler2D map; uniform vec3 c1, c2; varying vec2 vU; varying float vA, vK, vD;
        void main() {
          #include <logdepthbuf_fragment>
          float a = texture2D( map, vU ).a * vA; if ( a < .004 ) discard;
          gl_FragColor = vec4( mix( c1, c2, clamp( vK * 2.2, 0., 1. ) ) * ${light.toFixed(2)} * ( .82 + .3 * vU.y ), a );
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const mesh = new T.Mesh(g, m); mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = 60; mesh.userData.noContact = mesh.userData.keep = true; S.add(mesh); let i = 0;
    return { mesh, rate: 1, put(p, v, life, t, size, grow, strong, turn) { a0.setXYZW(i, p.x, p.y, p.z, t); a1.setXYZW(i, v.x, v.y, v.z, life); a2.setXYZW(i, size, grow, strong, turn); a0.needsUpdate = a1.needsUpdate = a2.needsUpdate = true; i = (i + 1) % n; }, time(t) { m.uniforms.time.value = t; } };
  }

  // ---------- the train
  function train(S, line, { cars = ['engine', 'tender', 'van', 'van', 'flat', 'crates', 'tank', 'van', 'guard'], s: s0 = 0, speed = 13, seed = 7 } = {}) {
    const M = mats(S), R = rng(seed), list = [], root = new T.Group(); root.name = 'Train'; root.userData.keep = true; S.add(root); let off = 0, nW = 0, nD = 0, nB = 0;
    cars.forEach((c, i) => {
      const o = typeof c === 'string' ? { kind: c } : c, P = new Parts(), g = new T.Group(); g.name = o.kind; g.userData.noContact = true; if (!BUILD[o.kind]) throw new RangeError('Unknown vehicle ' + o.kind);
      const d = BUILD[o.kind](P, { S, seed: 3 + i * 5, no: { van: 2204, flat: 3117, crates: 3340, tank: 5061, guard: 71 }[o.kind] + i * 3, ...o }, g); P.into(g, M, o.kind); root.add(g);
      const car = { kind: o.kind, group: g, len: d.len, a: d.a, d, _d: {}, _p: {}, offset: off + d.len / 2 }; off += d.len + d.gap; list.push(car);
      for (const n in d.doors || {}) { const q = d.doors[n], h = new T.Group(); h.name = n + ' door'; if (q.slide) h.position.set(q.slide[0], q.slide[1], q.slide[2]); else { h.position.set(q.hinge[0], q.hinge[1], q.hinge[2]); h.rotation.y = q.hinge[3]; } q.part.into(h, M, n + ' door'); g.add(h); car._d[n] = { v: 0, h, q, to: null }; }
      for (const n in d.points || {}) { const q = d.points[n], h = new T.Object3D(); h.name = n; h.position.set(q.x, q.y, q.z); h.rotation.y = q.ry; g.add(h); car._p[n] = h; }
      Object.assign(car, {
        doors: Object.keys(car._d), points: Object.keys(car._p), point(n) { const p = car._p[n]; if (!p) throw new RangeError(`${o.kind} has no point ${n} (${car.points.join(', ')})`); return p; },
        door(n, v) { const e = car._d[n]; if (!e) throw new RangeError(`${o.kind} has no door ${n} (${car.doors.join(', ') || 'none'})`); if (v === undefined) return e.v; e.v = clamp(v, 0, 1); if (e.q.slide) e.h.position.set(e.q.slide[0] + e.q.slide[3] * e.v, e.q.slide[1], e.q.slide[2] + e.q.slide[5] * e.v); else e.h.rotation.y = e.q.hinge[3] - e.q.hinge[4] * e.v; return car; },
        swing(n, v, secs = 1) { car.door(n); car._d[n].to = { a: car._d[n].v, b: clamp(v, 0, 1), t: 0, secs }; return car; },
        attach(n, obj, { x = 0, y = 0, z = 0, ry = 0, hang = 0 } = {}) { car.point(n).add(obj); obj.position.set(x, y - hang, z); obj.rotation.set(0, ry, 0); return obj; },
        detach(obj) { S.scene.attach(obj); return obj; } });
      if (d.wheels === 'bogie') { nW += 4; nB += 2; } else { nW += (d.pilots || PILOT).length; nD += (d.axles || AX).length; }
    });
    const inst = (g, m, n, name) => { const q = new T.InstancedMesh(g, m, max(1, n)); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.name = name; q.userData.keep = q.userData.noContact = true; q.instanceMatrix.setUsage(T.DynamicDrawUsage); root.add(q); return q; };
    const TH = .24, wheels = inst(wheelset(WHEEL), M.moving, nW, 'Wheels'), drivers = inst(wheelset(DRIVER, 11, TH), M.moving, nD, 'Coupled wheels'), bogies = inst(bogieFrame(), M.moving, nB, 'Bogies');
    // side rods, connecting rods and pistons
    const eng = list.filter(c => c.kind === 'engine').map(c => { const rods = [1, -1].map(s => { const a = new Parts(), b = new Parts(), p = new Parts(), x = s * .74, X = s * .94; a.box('bare', '#a9aeb2', x, 0, 0, .05, .1, 3.9); for (const z of AX) a.rod('bare', '#8d9296', [x - .04, 0, z], [x + .04, 0, z], .1, .1, 12); const l = 2.05; b.box('bare', '#a9aeb2', 0, 0, l / 2, .05, .1, l); b.rod('bare', '#8d9296', [-.04, 0, 0], [.04, 0, 0], .11, .11, 12); b.rod('bare', '#8d9296', [-.05, 0, l], [.05, 0, l], .09, .09, 10); p.box('bare', '#83888c', X, .62, 0, .14, .3, .26); p.rod('bare', '#c5c9cc', [X, .62, .1], [X, .62, 1.2], .035, .035, 8); return [a, b, p].map((q, i) => { const g = new T.Group(); q.into(g, M, 'Rod'); c.group.add(g); return g; }).concat([s, l]); }); return { c, rods }; });
    const steam = puffs(S, { n: lite() ? 160 : 420, colour: '#8f9296', colour2: '#e6eaee', name: 'Steam' }), powder = puffs(S, { n: lite() ? 160 : 420, colour: '#e9eef3', name: 'Blown snow' });
    const m = new T.Matrix4(), m2 = new T.Matrix4(), m3 = new T.Matrix4(), P1 = V(), dir = V(), v = V(), u = V();
    const api = { list, root, line, speed, steam, powder, s: s0, length: off, clock: 0, car: (k, n = 0) => typeof k === 'number' ? list[k] : list.filter(c => c.kind === k)[n], place(s) { api.s = s; pose(); return api; }, velocity: (o = V()) => { const a = line.at(api.s - off / 2); return o.copy(a.t).multiplyScalar(api.speed); } };
    function pose() {
      let w = 0, dr = 0, b = 0;
      for (const c of list) {
        const s = api.s - c.offset, A = line.at(s + c.a), B = line.at(s - c.a); dir.subVectors(A.p, B.p).normalize(); P1.addVectors(A.p, B.p).multiplyScalar(.5);
        // a little life in the springs
        const k = api.speed / 13, t = api.s, sway = .006 * sin(t * .21 + c.offset) * k; P1.y += .008 * sin(t * .62 + c.offset * 2) * k; line.basis(P1, dir, (A.cant + B.cant) / 2 + sway, m); c.group.matrixAutoUpdate = false; c.group.matrix.copy(m); c.group.matrixWorldNeedsUpdate = true; c.vel = api.speed;
        const roll = r => m3.makeRotationX(api.s / r);
        if (c.d.wheels === 'bogie') for (const e of [c.a, -c.a]) { line.frame(s + e, m2); bogies.setMatrixAt(b++, m2); for (const z of [.65, -.65]) { line.frame(s + e + z, m2); m2.multiply(m3.makeTranslation(0, WHEEL, 0)).multiply(roll(WHEEL)); wheels.setMatrixAt(w++, m2); } }
        else { for (const z of c.d.pilots || PILOT) { line.frame(s + z, m2); m2.multiply(m3.makeTranslation(0, WHEEL, 0)).multiply(roll(WHEEL)); wheels.setMatrixAt(w++, m2); } for (const z of c.d.axles || AX) { m2.copy(m).multiply(m3.makeTranslation(0, DRIVER, z)).multiply(roll(DRIVER)); drivers.setMatrixAt(dr++, m2); } }
      }
      for (const { c, rods } of eng) for (const [side, conn, pist, s, l] of rods) { const a = api.s / DRIVER + (s > 0 ? 0 : PI / 2), y = DRIVER + cos(a) * TH, z = sin(a) * TH; side.position.set(0, y, z); const cz = AX[1] + z, cy = .62 - y, far = sqrt(l * l - cy * cy); conn.position.set(s * .84, y, cz); conn.rotation.x = -atan2(cy, far); pist.position.z = cz + far; }
      wheels.instanceMatrix.needsUpdate = drivers.instanceMatrix.needsUpdate = bogies.instanceMatrix.needsUpdate = true;
    }
    let puffAt = 0, snowAt = 0;
    function run(dt) {
      if (dt > 0) { api.clock += dt; api.s += api.speed * dt; }
      const t = api.clock; pose();
      for (const c of list) for (const n in c._d) { const e = c._d[n]; if (e.to && dt > 0) { e.to.t += dt; const k = min(1, e.to.t / e.to.secs), to = e.to; c.door(n, mix(to.a, to.b, ease(k))); if (k >= 1) e.to = null; } }
      steam.time(t); powder.time(t); if (!(dt > 0)) return;
      // four beats to a turn of the wheels; a stopped engine breathes slowly
      const E = eng[0], mv = line.at(api.s).t; if (E && steam.rate > 0) { puffAt += dt * (6 + min(26, abs(api.speed) * 2.2)) * steam.rate; while (puffAt > 1) { puffAt--; u.copy(E.c.d.chimney).applyMatrix4(E.c.group.matrix); v.copy(mv).multiplyScalar(api.speed * .8); v.y += 5.5 + R() * 2.5; v.x += (R() - .5) * 1.2; v.z += (R() - .5) * 1.2; steam.put(u, v, 4.2 + R() * 3, t, .3, .95 + R() * .6, .72 + R() * .25, R() * 6); if (R() < .22) { const sd = R() < .5 ? -1 : 1; u.set(sd * 1.1, .5, E.c.d.cocks).applyMatrix4(E.c.group.matrix); v.copy(mv).multiplyScalar(api.speed * .5).add(P1.set(sd * 3, .6, 0).transformDirection(E.c.group.matrix).multiplyScalar(2.4)); steam.put(u, v, 1.4, t, .16, .8, .4, R() * 6); } } }
      if (powder.rate > 0 && abs(api.speed) > 2) { snowAt += dt * abs(api.speed) * 5 * powder.rate; while (snowAt > 1) { snowAt--; const c = list[R() < .3 ? 0 : floor(R() * list.length)], sd = R() < .5 ? -1 : 1, lead = c === list[0], z = lead ? c.len / 2 : (R() - .5) * c.len; u.set(sd * (1 + R() * .4), .05 + R() * .3, z).applyMatrix4(c.group.matrix); v.set(sd * (1 + R() * 1.5), 1 + R() * 1.2, 0).applyMatrix4(m2.extractRotation(c.group.matrix)).addScaledVector(mv, api.speed * .45); powder.put(u, v, .8 + R() * 1.4, t, .16, .75 + R() * .5, lead ? .5 : .3, R() * 6); } }
    }
    pose(); S.up((t, dt) => run(dt)); api.run = run; return api;
  }
  const AX = [1.72, .57, -.58, -1.73], PILOT = [3.75];

  // ---------- falling
  // The whole fall is a formula of time, so any moment of it can be shown and a still always catches the same one.
  function fall(S, obj, { velocity = V(), ground = () => -1e4, wind = V(1.4, 0, .5), spin = [1.5, .5, .8], pivot = 1, delay = 0, powder = true, drag = .42, terminal = 46 } = {}) {
    const home = { parent: obj.parent, p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone() }, G = 9.81, ax = V(...spin), rate = ax.length() || 0; if (rate) ax.divideScalar(rate);
    const P0 = V(), Q0 = new T.Quaternion(), v0 = V(), q = new T.Quaternion(), p = V(), o = V(), tr = V(); let live = false, wait = 0, land = null, trail = 0; const R = rng(83);
    const dust = powder ? puffs(S, { n: lite() ? 90 : 220, colour: '#eef2f6', name: 'Powder' }) : null;
    const body = t => { const k = (1 - exp(-drag * t)) / drag, x = v0.x * k + wind.x * (t - k), z = v0.z * k + wind.z * (t - k), a = G * t / terminal; return p.set(P0.x + x, P0.y + v0.y * k - terminal * terminal / G * (a > 20 ? a - Math.LN2 : Math.log(Math.cosh(a))), P0.z + z); };
    const api = { obj, t: 0, done: false, onLand: null, speed: 0,
      at(t) {
        api.t = max(0, t); api.done = land != null && api.t >= land; const e = api.done ? land : api.t; body(e); const w = rate * (e - (1 - exp(-1.3 * e)) / 1.3); q.setFromAxisAngle(ax, w).multiply(Q0); o.set(0, -pivot, 0).applyQuaternion(q);
        obj.position.copy(p).add(o); obj.quaternion.copy(q); if (api.done) obj.position.y -= min(.8, (api.t - land) * 4); obj.updateMatrixWorld(true); obj.userData.flail?.(e); api.speed = api.done ? 0 : terminal * Math.tanh(G * e / terminal); return api;
      },
      // let go: from wherever the object is now, at the speed given (a vector, or a function that says it)
      release() { obj.updateWorldMatrix(true, false); S.scene.attach(obj); Q0.copy(obj.quaternion); P0.copy(o.set(0, pivot, 0).applyQuaternion(Q0)).add(obj.position); v0.copy(typeof velocity === 'function' ? velocity() : velocity); land = null; for (let t = 0; t < 30; t += .02) { body(t); if (p.y - .35 <= ground(p.x, p.z)) { land = t; break; } } api.lands = land; api.t = 0; api.done = false; return api; },
      play() { wait = delay; live = true; api.started = false; return api; },
      stop() { live = false; return api; },
      reset() { live = false; api.started = false; home.parent?.add(obj); obj.position.copy(home.p); obj.quaternion.copy(home.q); obj.scale.copy(home.s); obj.userData.flail?.(0); api.t = 0; api.done = false; land = null; return api; } };
    let clock = 0; S.up((t, dt) => { clock += dt; dust?.time(clock); if (!live || !(dt > 0)) return; if (wait > 0) { wait -= dt; return; } if (!api.started) { api.started = true; api.release(); } const was = api.done; api.at(api.t + dt);
      if (dust && !api.done) { trail += dt * 26; while (trail > 1) { trail--; tr.set((R() - .5) * 1.2, (R() - .5) * 1.2, (R() - .5) * 1.2); dust.put(p.clone().add(tr), V((R() - .5) * 1.5, -api.speed * .35, (R() - .5) * 1.5), 1.2 + R(), clock, .1, .42, .34, R() * 6); } }
      if (api.done && !was) { if (dust) for (let i = 0; i < 90; i++) { const a = R() * TAU, r = R(); dust.put(p.clone().add(V(cos(a) * r, .2, sin(a) * r)), V(cos(a) * (2 + 7 * r), 3 + R() * 9 * (1 - r * .5), sin(a) * (2 + 7 * r)), 1.8 + R() * 2.6, clock, .5, 1.5, .5, R() * 6); } api.onLand?.(p.clone()); }
      if (api.done && api.t > land + 6) live = false; });
    return api;
  }

  // A canvas dummy of the kind used to test harnesses: sewn limbs, a quartered disc on the chest and back.
  function dummy({ colour = '#c9b68e', mark = '#d8702a' } = {}) {
    const root = new T.Group(); root.name = 'Test dummy'; root.userData.keep = true; const std = c => new T.MeshStandardMaterial({ color: c, roughness: .95 }), skin = std(colour), seam = std('#6f6146'), hot = std(mark), blk = std('#1d1d1f');
    const add = (on, g, m, x, y, z, s) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); if (s) q.scale.set(...s); q.castShadow = q.receiveShadow = true; on.add(q); return q; }, ball = new T.SphereGeometry(1, 18, 14), joint = (on, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); on.add(g); return g; }, bag = (on, r0, r1, l) => { add(on, new T.CylinderGeometry(r0, r1, l, 14), skin, 0, -l / 2, 0); add(on, ball, skin, 0, 0, 0, [r0, r0, r0]); add(on, ball, skin, 0, -l, 0, [r1, r1, r1]); add(on, new T.TorusGeometry(r1 * 1.02, .009, 6, 16), seam, 0, -l + .03, 0).rotation.x = PI / 2; };
    const trunk = joint(root, 0, .92, 0); add(trunk, new T.CylinderGeometry(.2, .15, .52, 18), skin, 0, .28, 0, [1, 1, .72]); add(trunk, ball, skin, 0, .54, 0, [.2, .11, .144]); add(trunk, ball, skin, 0, .02, 0, [.16, .13, .13]); add(trunk, ball, skin, 0, .75, 0, [.105, .135, .115]); add(trunk, new T.CylinderGeometry(.05, .06, .12, 10), skin, 0, .63, 0); add(trunk, new T.TorusGeometry(.185, .012, 6, 24), hot, 0, .12, 0, [.94, .7, 1]).rotation.x = PI / 2;
    for (const f of [-1, 1]) for (let i = 0; i < 4; i++) { const d = add(trunk, new T.CircleGeometry(.085, 8, i * PI / 2, PI / 2), i % 2 ? hot : blk, 0, .36, f * .148); if (f < 0) d.rotation.y = PI; }
    const J = []; for (const s of [-1, 1]) { const sh = joint(trunk, s * .235, .5, 0); bag(sh, .062, .05, .29); const el = joint(sh, 0, -.29, 0); bag(el, .05, .042, .27); add(el, ball, hot, 0, -.31, 0, [.048, .06, .04]); const hp = joint(trunk, s * .095, -.03, 0); bag(hp, .085, .065, .42); const kn = joint(hp, 0, -.42, 0); bag(kn, .064, .048, .4); add(kn, ball, blk, 0, -.42, .05, [.055, .045, .12]); J.push([s, sh, el, hp, kn]); }
    const pose = (arm, out, el, hip, knee) => J.forEach(([s, a, b, c, d]) => { a.rotation.set(-arm, 0, s * out); b.rotation.x = -el; c.rotation.set(-hip, 0, s * .06); d.rotation.x = knee; });
    root.userData.pose = (n = 'stand') => { root.userData.at = n; if (n === 'hang') pose(PI * .97, .06, .1, .12, .25); else if (n === 'sit') pose(.5, .1, .5, PI / 2, PI / 2); else if (n === 'crouch') pose(.9, .25, .7, 1.7, 2.2); else pose(.06, .1, .15, 0, .04); trunk.position.y = n === 'crouch' ? .41 : .92; return root; }; root.userData.pose();
    root.userData.flail = t => { if (!(t > 0)) return root.userData.pose(root.userData.at); trunk.position.y = .92; const k = min(1, t * 2); J.forEach(([s, a, b, c, d]) => { const f = s * 1.3; a.rotation.set(-mix(2.9, 1.7 + .9 * sin(t * 5.3 + f), k), 0, s * (.2 + k * (.7 + .4 * sin(t * 4.1 + f * 2)))); b.rotation.x = -.5 - .4 * sin(t * 6 + f); c.rotation.set(-k * (.5 + .7 * sin(t * 4.4 + f * 1.7)), 0, s * .25 * k); d.rotation.x = .5 + .45 * sin(t * 5 + f); }); };
    return root;
  }

  return { GAUGE, Parts, line, track, viaduct, trestle, gallery, poles, train, fall, dummy, puffs, sweep, materials: mats, within: (l, s, a, b) => within(l, s, a, b), get kinds() { return Object.keys(BUILD); },
    // for a file that adds vehicles: vehicles.name = (P, options, group) => ({ len, a, gap, wheels, doors, points }), and what the ones here are made with
    vehicles: BUILD, kit: { under, roofArc, letter, pt } };
})();
