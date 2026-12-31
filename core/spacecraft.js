// 616 | The craft kit: anything that flies in space or over a city, alone or by the hundred. It knows no ship by name and models none:
// a hull is handed to it. Load after core/effects.js, core/cosmos.js and core/flight.js (whose paths it uses). In NEED (engine.js):
//   ['core/effects.js', 'core/flight.js', 'core/cosmos.js', 'core/spacecraft.js', 'core/spacecraft-shield.js', 'core/spacecraft-wreck.js']
// dev/spacecraft.html shows it with plain test hulls.
//
//   spacecraft.js          CRAFT.register  CRAFT.path  CRAFT.fleet  CRAFT.ship  CRAFT.trail
//   spacecraft-shield.js   CRAFT.shield  CRAFT.wall
//   spacecraft-wreck.js    CRAFT.wreck
//   spacecraft-file.js     CRAFT.file  CRAFT.model  CRAFT.credits     hulls from model files
//
// Metres. A hull's 0, 0, 0 is its middle, +z the way it flies, +y up. Every handle: update(t), set({ any option }), dispose(). All motion is a
// function of the scene's clock and nothing is remembered from frame to frame, so any moment can be shown at once.
//
// ------------------------------------------------------------------ CRAFT.register(name, o)      a hull, once for the whole site
//   make       detail => Object3D        detail 2: seen close, 1: from some way off, 0: a speck in a formation. Return the same for all if there is only
//              one. Meshes only; it is read once for each scene and level, its parts joined by material, and drawn instanced. Animated parts are lost: for a ship
//              whose parts move use CRAFT.ship. A figure or a model read by core/glb.js will do
//   length     metres, nose to tail (it decides when the next level is used, and the distances in a formation)       span  metres across (default: length)
//   engines    [{ at: [x, y, z], size: 1 (metres across), colour: '#8fd0ff', dir: [0, 0, -1] }]     where its drive burns, for trails and glow
//   levels     [.16, .045]    how much of the picture's height it must fill for level 2, and for level 1
//   lights     [{ at, colour, size, every: 0 (always on) or seconds, phase }]     running lights
//   shadow     true          level 2 and 1 throw and take the sun's shadow
//   Registering a name again replaces it for scenes built afterwards. CRAFT.has(name), CRAFT.hulls().
//   CRAFT.missing(name, why, { length })     a ship that has no model yet: said once in the console, and every slot, fleet or wall of it stays empty
//     CRAFT.register('milano', { make: d => MILANO.make(d), length: 24, engines: [{ at: [-3, 0, -9], size: 1.6 }, { at: [3, 0, -9], size: 1.6 }] });
//
// ------------------------------------------------------------------ CRAFT.path(points, o)       a way through space -> { dur, loop, at(t, out), vel(t, out), acc(t, out) }
//   points     [[x, y, z], ...] flown at o.speed (metres a second, default 120), or [{ t, p: [x, y, z] }, ...] with times of their own; loop: true closes it
//   What FLIGHT.path gives is taken as it is, and so is a function t => [x, y, z] (with o.dur).
//
// ------------------------------------------------------------------ CRAFT.fleet(S, o)            many of one hull, in formation
//   hull       a registered name           n   1 to a few hundred
//   path       a CRAFT.path, its points, or a function. Without one the formation stands at `at`, facing `heading` (degrees clockwise from -z)
//   start      0     seconds along the path at t = 0        rate  1    its pace        gone  true: not drawn before the start and after the end of a path that does not loop
//   formation  'vee' | 'line' | 'echelon' | 'column' | 'finger' | 'swarm' | 'grid' | 'sphere', or (i, n, random) => [x, y, z] in lengths: right, up, ahead of the leader
//   spacing    [2.2, .5, 2]      lengths between ships: across, up, along; or one number
//   bank       1       how hard they lean into a turn: 1 as an aircraft would, 0 level                   steep  1.25   most they lean, radians
//   wobble     1       how far each strays from its place          seed  1          scale  1
//   lead       (i, t, pose) => {}     last word on one ship: pose = { p, q, scale, show }, to break one out of line or hide it once it is a wreck
//   trail      {} or false         see below         glow  1    the light of the drives        tint  0..1  how far single hulls differ in tone (.12)
//   levels     as the hull's       far  true: ships too small to see as ships become points of light; nothing vanishes
//   Handle: .poseAt(i, t, out) -> { p, q, v } (place, attitude, speed), .count, .stats() -> ships drawn at each level
//   Cost: for each level in view, one draw a material of the hull; the trails one, glow and lights one. 200 ships take about .4 ms a frame.
//     CRAFT.fleet(S, { hull: 'test-dart', n: 24, path: [[0, 200, 900], [300, 260, 0], [-400, 180, -900]], formation: 'vee', trail: { life: .8 } });
//
// ------------------------------------------------------------------ CRAFT.ship(S, o)             one ship, kept whole
//   As a fleet of one, but `object` (an Object3D, animated or not) is carried about as it is. Also at, turn: [x, y, z] when it has no path.
//   Handle: .object, .group (hang things in it), .poseAt(t, out)
//
// ------------------------------------------------------------------ CRAFT.trail(S, o)            a line of light behind anything that moves
//   from       [{ at: t => [x, y, z] or (t, out) => {}, size, colour }]    life .7 seconds long    width 1    power 1    colour '#8fd0ff'    core '#ffffff'    steps 14
//   wave       0     how much it frays (smoke, not light)       smoke  false: true: grey vapour that hides what is behind it
//   Cost: 1 draw, 2 * steps triangles a nozzle.
window.CRAFT = (() => {
  'use strict';
  const T = THREE, { V, u, C, clamp, lerp, ss, lite, dirOf, redraw, NOISE, noise, OUT, before, handle } = COSMOS.kit, { PI, sin, cos, min, max, abs, sqrt, exp, hypot, floor, atan2 } = Math, HULLS = new Map(), lin = c => C(c).convertSRGBToLinear();
  const register = (name, o) => { if (typeof o?.make !== 'function') throw new Error(`CRAFT.register("${name}"): make(detail) is missing`); const h = { length: 20, engines: [], lights: [], levels: [.16, .045], shadow: true, ...o, name }; h.span ??= h.length; HULLS.set(name, h); return h; };
  // A ship that has no model yet, or whose file is not there: named once in the console; a slot or a fleet of it is empty and does no harm
  const LOST = new Map(), missing = (name, why = 'no model yet', o = {}) => { if (HULLS.has(name) || LOST.has(name)) return; console.warn(`CRAFT: no hull "${name}" (${why}). What asks for it stays empty`); LOST.set(name, { name, why, missing: true, make: () => new T.Group(), length: o.length || 20, span: o.span || o.length || 20, engines: [], lights: [], levels: [.16, .045], shadow: false }); };
  const hull = name => { const h = typeof name === 'object' ? name : HULLS.get(name) || LOST.get(name); if (!h) throw new Error(`No hull "${name}". Registered: ${[...HULLS.keys()].join(', ') || 'none'}`); return h; };

  // ------------------------------------------------------------------ a hull as parts: one geometry a material, in the hull's own frame
  function flatten(root) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map();
    root.traverse(m => {
      if (!m.isMesh || !m.geometry?.attributes.position || !m.visible) return; const mats = [].concat(m.material), geo = m.geometry, base = inv.clone().multiply(m.matrixWorld), n = m.isInstancedMesh ? m.count : 1, im = new T.Matrix4();
      for (let q = 0; q < n; q++) { const M = base.clone(); if (m.isInstancedMesh) { m.getMatrixAt(q, im); M.multiply(im); } const c = m.isInstancedMesh && m.instanceColor ? C().fromArray(m.instanceColor.array, q * 3) : null, count = geo.index ? geo.index.count : geo.attributes.position.count;
        for (const g of geo.groups.length && mats.length > 1 ? geo.groups : [{ start: 0, count, materialIndex: 0 }]) { const mat = mats[g.materialIndex || 0]; if (!mat) continue; if (!by.has(mat)) by.set(mat, []); by.get(mat).push({ geo, M, from: g.start, to: min(count, g.start + g.count), c }); } }
    });
    return [...by].map(([mat, L]) => {
      const n = L.reduce((s, p) => s + p.to - p.from, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = L.some(p => p.geo.attributes.uv) ? new Float32Array(n * 2) : null, Q = L.some(p => p.geo.attributes.color || p.c) ? new Float32Array(n * 3).fill(1) : null, v = V(), nm = new T.Matrix3(); let i = 0;
      for (const { geo, M, from, to, c } of L) { const a = geo.attributes, I = geo.index, flip = M.determinant() < 0; nm.getNormalMatrix(M); for (let k = from; k < to; k++) { let e = k; if (flip) { const r = (k - from) % 3; e = r === 1 ? k + 1 : r === 2 ? k - 1 : k; } const s = I ? I.getX(e) : e; v.fromBufferAttribute(a.position, s).applyMatrix4(M).toArray(P, i * 3); if (a.normal) v.fromBufferAttribute(a.normal, s).applyMatrix3(nm).normalize().toArray(N, i * 3); if (U && a.uv) { U[i * 2] = a.uv.getX(s); U[i * 2 + 1] = a.uv.getY(s); } if (Q) { if (a.color) for (let j = 0; j < 3; j++) Q[i * 3 + j] = a.color.array[s * a.color.itemSize + j]; if (c) { Q[i * 3] *= c.r; Q[i * 3 + 1] *= c.g; Q[i * 3 + 2] *= c.b; } } i++; } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); if (!L.every(p => p.geo.attributes.normal)) g.computeVertexNormals(); if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2)); if (Q) g.setAttribute('color', new T.BufferAttribute(Q, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); return { geometry: g, material: mat };
    });
  }
  // Read once a scene and level. A hull that gives the same object for two levels is read once for both.
  function parts(S, h, detail) { const all = S._craft ||= new Map(); let e = all.get(h); if (!e) all.set(h, e = { by: new Map(), lv: [] }); if (!e.lv[detail]) { const o = h.make(detail); let p = e.by.get(o); if (!p) { p = flatten(o); e.by.set(o, p); for (const q of p) { S.own?.(q.geometry); S.own?.(q.material); } } e.lv[detail] = p; } return e.lv[detail]; }

  // ------------------------------------------------------------------ the way
  function path(pts, o = {}) {
    if (pts?.at && pts.vel) return pts;
    if (typeof pts === 'function') { const f = pts, e = .05, a = V(), b = V(), c = V(), put = (t, out) => { const r = f(t, out); if (Array.isArray(r)) out.set(...r); else if (r?.isVector3 && r !== out) out.copy(r); return out; }; return { dur: o.dur ?? 1e9, loop: !!o.loop, at: (t, out = V()) => put(t, out), vel: (t, out = V()) => out.copy(put(t + e, a)).sub(put(t - e, b)).divideScalar(2 * e), acc: (t, out = V()) => { put(t + .3, a); put(t - .3, b); put(t, c); return out.copy(a).add(b).addScaledVector(c, -2).divideScalar(.09); } }; }
    let keys = pts; if (Array.isArray(pts[0])) { let t = 0; const L = o.loop ? [...pts, pts[0]] : pts; keys = L.map((p, i) => { if (i) t += hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1], p[2] - L[i - 1][2]) / (o.speed || 120); return { t, p }; }); }
    return FLIGHT.path(keys, { loop: !!o.loop });
  }

  // ------------------------------------------------------------------ places in a formation, in lengths: right, up, ahead
  const FORM = {
    vee: i => { const r = (i + 1) >> 1, s = i % 2 ? 1 : -1; return [i ? s * r : 0, 0, -r]; }, line: (i, n) => [i - (n - 1) / 2, 0, 0], column: i => [0, 0, -i], echelon: i => [i, 0, -i],
    finger: i => { const g = floor(i / 4), k = i % 4, r = (g + 1) >> 1, s = g % 2 ? 1 : -1; return [[0, 1, -1, 2][k] * .9 + s * r * 4.4, g * .4 % 1.2, [0, -1, -1, -2][k] - r * 3.2]; },
    swarm: (i, n, R) => { const r = Math.cbrt(R()) * Math.cbrt(n) * .8, z = R() * 2 - 1, a = R() * PI * 2, q = sqrt(1 - z * z); return [q * cos(a) * r, z * r * 1.4, q * sin(a) * r]; },
    grid: (i, n) => { const w = Math.ceil(sqrt(n)); return [i % w - (w - 1) / 2, 0, -floor(i / w)]; }, sphere: (i, n) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = sqrt(1 - y * y), r = sqrt(n) * .5; return [cos(a) * q * r, y * r, sin(a) * q * r]; },
  };
  const Y = V(0, 1, 0), Z = V(0, 0, 1);
  // The leader's pose at times a thirtieth of a second apart, worked out when asked for: the ships behind it and their trails read the same ones, later.
  function track(o) {
    const way = o.path ? path(o.path, { speed: o.speed, loop: o.loop, dur: o.dur }) : null, dt = 1 / 30, seen = new Map(), v = V(), a = V(), f = V(), r = V(), up = V(), M = new T.Matrix4(), still = !way && { p: V(...(o.at || [0, 0, 0])), q: new T.Quaternion().setFromEuler(o.turn ? new T.Euler(...o.turn) : new T.Euler(0, PI - (o.heading || 0) * PI / 180, 0)), v: V() };
    const wrap = t => way.loop ? ((t % way.dur) + way.dur) % way.dur : t;
    function key(i) {
      let e = seen.get(i); if (e) return e; if (seen.size > 6000) seen.clear(); const t = i * dt, end = way.loop ? t : clamp(t, 0, way.dur), p = way.at(end, V()); way.vel(way.loop ? t : clamp(t, .25, max(.25, way.dur - .25)), v); if (t !== end) p.addScaledVector(v, t - end);   // off the ends it flies straight on
      way.acc(way.loop ? t : clamp(t, .5, max(.5, way.dur - .5)), a); const sp = v.length() || 1; f.copy(v).divideScalar(sp); r.crossVectors(Y, f); if (r.lengthSq() < 1e-6) r.set(1, 0, 0); r.normalize();
      // it leans until its own up points along the pull it feels: what holds it up and what turns it
      const side = a.dot(r), lean = clamp(Math.atan2(side, 9.81 + sp * .06) * (o.bank ?? 1), -(o.steep ?? 1.25), o.steep ?? 1.25); up.crossVectors(f, r).normalize(); M.makeBasis(r, up, f); const q = new T.Quaternion().setFromRotationMatrix(M).multiply(new T.Quaternion().setFromAxisAngle(Z, -lean)); seen.set(i, e = { p, q, v: v.clone(), flat: new T.Quaternion().setFromRotationMatrix(M) }); return e;
    }
    return { way, still: !!still, speed: t => still ? 0 : key(floor(wrap(t) / dt)).v.length(), at(t, out) { if (still) { out.p.copy(still.p); out.q.copy(still.q); out.flat.copy(still.q); out.v.copy(still.v); return out; } t = wrap(t); const i = floor(t / dt), k = t / dt - i, A = key(i), B = key(i + 1); out.p.copy(A.p).lerp(B.p, k); if (way.loop && A.p.distanceToSquared(B.p) > 1e4 * dt * dt * (A.v.lengthSq() + 1)) out.p.copy(A.p); out.q.copy(A.q).slerp(B.q, k); out.flat.copy(A.flat).slerp(B.flat, k); out.v.copy(A.v); return out; } };
  }
  const blank = () => ({ p: V(), q: new T.Quaternion(), flat: new T.Quaternion(), v: V(), scale: 1, show: true });

  // ------------------------------------------------------------------ trails: ribbons that face the eye, thin and white at the nozzle, wide and faint behind
  const TR_V = `attribute vec3 aDir; attribute vec4 aR; attribute vec3 aC; varying vec4 vR; varying vec3 vC; uniform float px;
    void main() { vec4 mv = modelViewMatrix * vec4( position, 1. ); vec3 d = ( modelViewMatrix * vec4( aDir, 0. ) ).xyz, s = cross( d, mv.xyz ); float l = length( s ); s = l > 1e-5 ? s / l : vec3( 1., 0., 0. ); float w = max( aR.y, - mv.z * px * 1.1 ); vR = vec4( aR.x, aR.z, aR.w * min( 1., aR.y / max( w, 1e-6 ) ), - mv.z ); vC = aC; mv.xyz += s * aR.x * w; gl_Position = projectionMatrix * mv; }`;
  const TR_F = `varying vec4 vR; varying vec3 vC; uniform vec3 hot; uniform float smoke, wave, t; uniform vec3 fogC, fogR;
    void main() { float e = clamp( 1. - abs( vR.x ), 1e-4, 1. ), a = clamp( vR.y, 0., .9999 ), k = vR.z; if ( wave > 0. ) { vec4 n = n4( vec3( a * 3. - t * .9, vR.x * .3, vC.r * 9. ) ); k *= mix( 1., smoothstep( .30, .75, n.r * .6 + n.b * .4 ) * 1.5, wave * smoothstep( 0., .25, a ) ); }
      float f = smoothstep( fogR.x, fogR.y, vR.w ); if ( smoke > .5 ) { float al = smoothstep( 0., .8, e ) * k * pow( 1. - a, 1.3 ) * .8; gl_FragColor = vec4( mix( vC, fogC, f ) * al, al ); }
      else { float body = e * e * ( 3. - 2. * e ), core = pow( e, 7. ) * exp( - a * 7. ); vec3 c = ( vC * body * pow( 1. - a, 1.6 ) * .9 + hot * core * 2.6 ) * k * ( 1. - f ); gl_FragColor = vec4( c, clamp( core * k + body * .22 * ( 1. - a ) * k, 0., 1. ) * ( 1. - f ) ); }
      vec4 keep = gl_FragColor; gl_FragColor = vec4( keep.rgb / max( keep.a, 1e-4 ), 1. ); ${OUT} gl_FragColor = vec4( gl_FragColor.rgb * keep.a, keep.a ); }`;
  const FOG = S => ({ fogC: u(C()), fogR: u(V(1e8, 2e8, 0)) }), fogIn = (S, U) => { const f = S.scene.fog; if (!f) { U.fogR.value.set(1e8, 2e8, 0); return; } U.fogC.value.copy(f.color); if (lite()) U.fogC.value.convertSRGBToLinear(); U.fogR.value.set(f.near, f.far, 0); };
  const OVER = { transparent: true, depthWrite: false, fog: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
  const pixel = (cam, r, size) => 2 / (cam.projectionMatrix.elements[5] * max(1, r.getDrawingBufferSize(size).y));
  function trail(S, opts = {}) {
    const o = { from: [], life: .7, width: 1, power: 1, colour: '#8fd0ff', core: '#ffffff', steps: 14, wave: 0, smoke: false, ...opts }, few = lite(), U = { ...noise(), ...FOG(S), px: u(.001), hot: u(C()), smoke: u(0), wave: u(0), t: u(0) }, size = new T.Vector2(), p = V(), g = new T.BufferGeometry();
    const m = K.mat.shader({ ...OVER, uniforms: U, vertexShader: TR_V, fragmentShader: NOISE + TR_F, side: T.DoubleSide }), mesh = new T.Mesh(g, m); m.userData.nycFx = 1; mesh.name = 'Trails'; mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.userData.keep = mesh.userData.noContact = true; let A = null, n = 0, M = 0;
    function shape() { M = max(3, few ? Math.ceil(o.steps * .6) : o.steps); n = o.from.length; const N = n * M * 2; A = { p: new Float32Array(N * 3), d: new Float32Array(N * 3), r: new Float32Array(N * 4), c: new Float32Array(N * 3) }; const I = new Uint32Array(n * (M - 1) * 6); let k = 0; for (let i = 0; i < n; i++) for (let j = 0; j < M - 1; j++) { const a = (i * M + j) * 2; for (const x of [a, a + 1, a + 2, a + 1, a + 3, a + 2]) I[k++] = x; } g.dispose(); for (const [q, a, z] of [['position', A.p, 3], ['aDir', A.d, 3], ['aR', A.r, 4], ['aC', A.c, 3]]) g.setAttribute(q, new T.BufferAttribute(a, z).setUsage(T.DynamicDrawUsage)); g.setIndex(new T.BufferAttribute(I, 1)); look(); }
    const cols = []; function look() { U.hot.value.copy(lin(o.core)); U.smoke.value = o.smoke ? 1 : 0; U.wave.value = o.wave; o.from.forEach((f, i) => { cols[i] = lin(f.colour || o.colour); }); }
    function fill(t) {
      U.t.value = t % 1000; const pts = new Float32Array(M * 3);
      for (let i = 0; i < n; i++) { const f = o.from[i], on = f.on ? f.on(t) : 1; for (let j = 0; j < M; j++) { const a = j / (M - 1), age = o.life * a * a; const r = f.at(t - age, p); if (Array.isArray(r)) p.set(...r); p.toArray(pts, j * 3); }
        for (let j = 0; j < M; j++) { const a = j / (M - 1), x = max(0, j - 1) * 3, y = min(M - 1, j + 1) * 3; let dx = pts[y] - pts[x], dy = pts[y + 1] - pts[x + 1], dz = pts[y + 2] - pts[x + 2]; const l = hypot(dx, dy, dz) || 1, w = (f.size || 1) * .5 * o.width * (o.smoke ? .5 + 3.5 * sqrt(a) : 1 - .45 * a);
          for (const s of [0, 1]) { const q = (i * M + j) * 2 + s; A.p.set(pts.subarray(j * 3, j * 3 + 3), q * 3); A.d[q * 3] = dx / l; A.d[q * 3 + 1] = dy / l; A.d[q * 3 + 2] = dz / l; A.r[q * 4] = s * 2 - 1; A.r[q * 4 + 1] = w; A.r[q * 4 + 2] = a; A.r[q * 4 + 3] = o.power * on * (f.power ?? 1); cols[i].toArray(A.c, q * 3); } } }
      for (const k in g.attributes) g.attributes[k].needsUpdate = true;
    }
    const undo = before(S, (cam, r) => { U.px.value = pixel(cam, r, size); fogIn(S, U); }), h = handle(S, o, { mesh, set(q) { if (q.from || q.steps) shape(); else look(); }, update: fill, dispose() { undo(); mesh.removeFromParent(); g.dispose(); m.dispose(); } });
    shape(); fill(S.t || 0); S.add(mesh); return h;
  }

  // ------------------------------------------------------------------ drives, running lights and far ships: round lights, one draw
  const GL_V = `attribute vec4 aAt; attribute vec4 aG; varying vec2 vUv; varying vec4 vG; uniform float px; void main() { vec4 mv = modelViewMatrix * vec4( aAt.xyz, 1. ); float want = aAt.w, r = max( want, - mv.z * px * 1.6 ), k = min( 1., want * want / ( r * r ) * 3. ); mv.xyz *= 1. - min( .3, want * .4 / max( - mv.z, 1e-3 ) ); mv.xy += position.xy * r; vUv = position.xy; vG = vec4( aG.rgb, aG.a * k ); gl_Position = aG.a > 0. ? projectionMatrix * mv : vec4( 2., 2., 2., 1. ); }`;
  const GL_F = `varying vec2 vUv; varying vec4 vG; void main() { float r = length( vUv ); if ( r > 1. ) discard; float e = 1. - r, c = exp( - r * r * 26. ), b = e * e * e * .30; vec3 col = ( vG.rgb * ( b + c * .8 ) + vec3( 1. ) * c * 1.7 ) * vG.a; gl_FragColor = vec4( col, 1. ); ${OUT} gl_FragColor.a = 0.; }`;
  function lamps(S, n) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2), at = new Float32Array(max(1, n) * 4), c = new Float32Array(max(1, n) * 4), U = { px: u(.001) }, size = new T.Vector2(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('aAt', new T.InstancedBufferAttribute(at, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('aG', new T.InstancedBufferAttribute(c, 4).setUsage(T.DynamicDrawUsage)); g.instanceCount = 0;
    const m = K.mat.shader({ ...OVER, uniforms: U, vertexShader: GL_V, fragmentShader: GL_F }), mesh = new T.Mesh(g, m); m.userData.nycFx = 1; mesh.name = 'Craft lights'; mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.userData.keep = mesh.userData.noContact = true; S.add(mesh); let i = 0;
    const undo = before(S, (cam, r) => { U.px.value = pixel(cam, r, size); });
    return { mesh, begin() { i = 0; }, put(p, r, col, k) { if (i >= n || k <= 0) return; at[i * 4] = p.x; at[i * 4 + 1] = p.y; at[i * 4 + 2] = p.z; at[i * 4 + 3] = r; c[i * 4] = col.r; c[i * 4 + 1] = col.g; c[i * 4 + 2] = col.b; c[i * 4 + 3] = k; i++; }, end() { g.instanceCount = i; g.attributes.aAt.needsUpdate = g.attributes.aG.needsUpdate = true; }, dispose() { undo(); mesh.removeFromParent(); g.dispose(); m.dispose(); } };
  }

  // ------------------------------------------------------------------ a set of copies of one hull at three levels, sorted for the eye before each picture. poses: [{ p, q, scale, show }]
  function copies(S, h, n, o = {}) {
    const group = new T.Group(); group.name = 'Craft ' + h.name; group.userData.keep = true; const few = lite(), R = K.rng(77 + n), tone = Float32Array.from({ length: n }, () => 1 - (o.tint ?? .12) * R()), sets = [], used = [0, 0, 0], M = new T.Matrix4(), s = V(), eye = V(), c = C(), look = V(); let poses = [];
    const level = d => sets[d] ||= parts(S, h, d).map(({ geometry, material }) => { const m = new T.InstancedMesh(geometry, material, n); m.name = `${h.name} ${d}`; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, c.set('#fff')); m.instanceColor.setUsage(T.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = h.shadow !== false && d > 0 && !material.transparent; m.userData.keep = m.userData.noContact = m.userData.dynamic = true; group.add(m); return m; });
    const top = few ? 1 : 2; for (let d = 0; d <= top; d++) level(d); S.add(group);
    const undo = before(S, cam => {
      if (!group.visible) return; eye.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(look); const [a, b] = o.levels || h.levels, tan = Math.tan(cam.fov * PI / 360) * 2, cw = cos(min(2.6, Math.atan(tan / 2 * max(1, cam.aspect) * 1.25) + .1)); used[0] = used[1] = used[2] = 0; let seen = 0;
      for (let i = 0; i < poses.length; i++) { const P = poses[i]; if (!P.show) continue; const X = P.p.x - eye.x, Y_ = P.p.y - eye.y, Z_ = P.p.z - eye.z, d = hypot(X, Y_, Z_) || 1, L = h.length * P.scale, f = L / (d * tan); if (d > L * 1.5 && (X * look.x + Y_ * look.y + Z_ * look.z) / d < cw - L / d && !(h.shadow !== false && d < 600)) continue; if (f < .0009) continue; const l = min(top, f > a ? 2 : f > b ? 1 : 0), k = used[l]++; seen++; M.compose(P.p, P.q, s.setScalar(P.scale)); for (const m of sets[l]) { M.toArray(m.instanceMatrix.array, k * 16); c.setScalar(tone[i]).toArray(m.instanceColor.array, k * 3); } }
      sets.forEach((L, l) => { for (const m of L) { m.count = used[l]; m.visible = used[l] > 0; if (used[l]) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } });
    });
    return { group, used, put(L) { poses = L; }, dispose() { undo(); group.removeFromParent(); for (const m of sets.flat()) m.dispose(); } };
  }

  // ------------------------------------------------------------------ the fleet
  function fleet(S, opts = {}) {
    const o = { n: 1, start: 0, rate: 1, gone: true, formation: 'vee', spacing: [2.2, .5, 2], bank: 1, steep: 1.25, wobble: 1, seed: 1, scale: 1, trail: {}, glow: 1, tint: .12, lead: null, ...opts }, h0 = hull(o.hull); let tr, off, body, glow, tail, poses, jets, on = 1; const tmp = blank(), w = V(), pp = V();
    function plan() {
      tr = track(o); const R = K.rng(o.seed * 911 + 3), f = typeof o.formation === 'function' ? o.formation : FORM[o.formation] || FORM.vee, sp = typeof o.spacing === 'number' ? [o.spacing, o.spacing * .25, o.spacing] : o.spacing, L = h0.length * o.scale; off = Array.from({ length: o.n }, (_, i) => { const [x, y, z] = f(i, o.n, R); return { x: x * sp[0] * L, y: y * sp[1] * L, z: z * sp[2] * L, a: R() * 7, b: R() * 7, c: .6 + R() * .8 }; });
    }
    // Where ship i is at second t: at the leader's own pose of the moment when he was here, moved to its side; so a column snakes and a line wheels.
    function poseAt(i, t, out = blank()) {
      const q = off[i], sp = tr.speed(t * o.rate + o.start), tt = t * o.rate + o.start + (sp > 1 ? q.z / sp : 0); tr.at(tt, out); const s = h0.length * o.scale * .05 * o.wobble;
      w.set(q.x + s * sin(t * .53 * q.c + q.a), q.y + s * sin(t * .71 * q.c + q.b), (sp > 1 ? 0 : q.z) + s * .6 * sin(t * .39 * q.c + q.a * 2)).applyQuaternion(out.flat); out.p.add(w); out.q.multiply(rq.setFromEuler(re.set(.02 * o.wobble * sin(t * .8 * q.c + q.b), 0, .05 * o.wobble * sin(t * .53 * q.c + q.a + 1.2)))); out.scale = o.scale; out.show = !(o.gone && !tr.still && !tr.way.loop && (tt < 0 || tt > tr.way.dur)); o.lead?.(i, t, out); return out;
    }
    const rq = new T.Quaternion(), re = new T.Euler(), cE = h0.engines.map(e => lin(e.colour || '#8fd0ff')), cL = h0.lights.map(l => lin(l.colour || '#ffffff'));
    function build() {
      body?.dispose(); glow?.dispose(); tail?.dispose(); tail = null; plan(); poses = Array.from({ length: o.n }, blank); body = copies(S, h0, o.n, { tint: o.tint, levels: o.levels }); body.put(poses); glow = lamps(S, o.n * (h0.engines.length + h0.lights.length)); h.group = body.group;
      if (o.trail !== false && h0.engines.length) { const T_ = o.trail || {}, each = lite() ? h0.engines.slice(0, 1) : h0.engines, from = []; const scr = blank(); for (let i = 0; i < o.n; i++) for (const e of each) { const a = V(...e.at).multiplyScalar(o.scale); from.push({ size: (e.size || 1) * o.scale * (lite() ? 1.6 : 1), colour: T_.colour || e.colour, at: (t, out) => { poseAt(i, t, scr); return out.copy(a).applyQuaternion(scr.q).add(scr.p); }, on: t => poseAt(i, t, scr).show ? 1 : 0 }); } tail = trail(S, { life: .7, ...T_, from }); }
    }
    function update(t) {
      for (let i = 0; i < o.n; i++) poseAt(i, t, poses[i]); glow.begin();
      for (const P of poses) if (P.show) { h0.engines.forEach((e, k) => { const d = e.size || 1; glow.put(pp.set(...e.at).multiplyScalar(P.scale).applyQuaternion(P.q).add(P.p), d * 1.9 * P.scale, cE[k], o.glow * (.92 + .08 * sin(t * 9 + k * 2 + P.p.x))); }); h0.lights.forEach((l, k) => { const a = l.every ? ss(.0, .12, ((t + (l.phase || 0)) % l.every)) * (1 - ss(.14, .5, (t + (l.phase || 0)) % l.every)) : 1; glow.put(pp.set(...l.at).multiplyScalar(P.scale).applyQuaternion(P.q).add(P.p), (l.size || .5) * P.scale, cL[k], a * .8); }); } glow.end();
    }
    const h = handle(S, o, { poseAt, get count() { return o.n; }, stats: () => body.used.slice(), show(v) { body.group.visible = glow.mesh.visible = !!v; if (tail) tail.mesh.visible = !!v; }, set(p) { const live = ['bank', 'wobble', 'glow', 'lead', 'rate', 'start', 'gone', 'steep']; if (Object.keys(p).every(k => live.includes(k))) { if ('bank' in p || 'steep' in p) plan(); } else build(); }, update, dispose() { body.dispose(); glow.dispose(); tail?.dispose(); } });
    build(); update(S.t || 0); return h;
  }

  // ------------------------------------------------------------------ one ship, whole
  function ship(S, opts = {}) {
    const o = { start: 0, rate: 1, bank: 1, steep: 1.25, trail: {}, glow: 1, scale: 1, engines: null, ...opts }, h0 = o.hull ? hull(o.hull) : { engines: [], lights: [], length: 20 }, eng = o.engines || h0.engines, group = new T.Group(), object = o.object || h0.make(lite() ? 1 : 2); group.name = 'Craft'; group.userData.keep = group.userData.dynamic = true; group.add(object); object.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); S.add(group);
    let tr = track(o); const now = blank(), pp = V(), scr = blank(), glow = eng.length ? lamps(S, eng.length) : null, cE = eng.map(e => lin(e.colour || '#8fd0ff')), poseAt = (t, out = blank()) => { tr.at(t * o.rate + o.start, out); out.scale = o.scale; o.lead?.(0, t, out); return out; };
    const tail = o.trail !== false && eng.length && o.path ? trail(S, { ...o.trail, from: eng.map(e => { const a = V(...e.at).multiplyScalar(o.scale); return { size: (e.size || 1) * o.scale, colour: e.colour, at: (t, out) => { poseAt(t, scr); return out.copy(a).applyQuaternion(scr.q).add(scr.p); }, on: t => poseAt(t, scr).show ? 1 : 0 }; }) }) : null;
    const h = handle(S, o, { object, group, poseAt, trail: tail, set() { tr = track(o); }, update(t) { now.show = true; poseAt(t, now); group.position.copy(now.p); group.quaternion.copy(now.q); group.scale.setScalar(now.scale); group.visible = now.show; if (glow) { glow.begin(); if (now.show) eng.forEach((e, k) => glow.put(pp.set(...e.at).multiplyScalar(now.scale).applyQuaternion(now.q).add(now.p), (e.size || 1) * 1.9 * now.scale, cE[k], o.glow)); glow.end(); } }, dispose() { group.removeFromParent(); glow?.dispose(); tail?.dispose(); } }); h.update(S.t || 0); return h;
  }

  return { register, missing, has: n => HULLS.has(n), hulls: () => [...HULLS.keys()], hull, path, fleet, ship, trail, formations: FORM, kit: { V, u, lin, flatten, parts, track, copies, lamps, blank, OVER, FOG, fogIn, pixel } };
})();
