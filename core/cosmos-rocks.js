// 616 | The cosmos kit: asteroids and other loose rock in space. Load after core/cosmos.js.
//
// COSMOS.asteroids(S, o)     a field of rock, lit by the scene's one sun, finer the nearer
//   n          600           how many (phones: a third)
//   at         [0, 0, 0]     the middle of the field
//   shape      { kind: 'shell', r: [300, 3000], flat: .25 }     round about, flat: how thin it is against its width (1: a ball)
//              { kind: 'belt', r: [800, 1200], thick: 80, tilt: [0, 0] }      a ring
//              { kind: 'box', size: [x, y, z] }
//              or a function (i, random) => [x, y, z]
//   size       [2, 60]       smallest and largest radius, metres; many small ones, few large
//   keep       (x, y, z, r) => true    false: not there (the way of a camera, the room round a station)
//   list       []            single rocks where you want them: [{ at: [x, y, z], r, turn: [x, y, z], spin, form: 0..5 }]
//   colour, colour2   '#4a4540', '#7a7068'    dark and light rock       tint  0..1  how far single rocks differ  (.35)
//   spin       .05           radians a second, at most; large ones turn slower
//   drift      [0, 0, 0]     metres a second, the whole field
//   seed       1             fill  .02   light on the dark side       shadow  false: true: the near ones cast and take the sun's shadow
//   levels     [26, 7]       how large on the screen, in degrees over 45, a rock must be for the finest and the middle shape: smaller is finer sooner
//   Handle: .count, .group, .stats() -> rocks drawn at each level
//   Cost: at most 18 draws (six shapes at three levels, empty ones left out). 5,120, 1,280 and 80 triangles a rock: 600 rocks are about 120,000.
//     COSMOS.asteroids(S, { n: 900, shape: { kind: 'shell', r: [600, 5000], flat: .2 }, size: [3, 90], keep: (x, y, z, r) => Math.hypot(x, y, z) > 500 + r });
// COSMOS.rock(seed, detail) -> geometry of one such rock, radius about 1 (detail 0 to 5)
(() => {
  'use strict';
  const T = THREE, { V, u, C, clamp, lerp, ss, lite, NOISE, noise, before, handle } = COSMOS.kit, { PI, sin, cos, min, max, abs, sqrt, hypot, pow, floor } = Math, lin = c => C(c).convertSRGBToLinear();

  // A ball knocked about: long in one direction, large pieces struck off it flat, craters with rims, and rough all over.
  const forms = new Map();
  function rock(seed = 1, detail = 3) {
    const key = seed + '/' + detail; if (forms.has(key)) return forms.get(key);
    const R = K.rng(seed * 7919 + 13), g = new T.IcosahedronGeometry(1, 1), v = V(), axis = V(R() - .5, R() - .5, R() - .5).normalize(), long = 1.15 + .75 * R(), flat = .62 + .3 * R(), side = V(R() - .5, R() - .5, R() - .5).cross(axis).normalize();
    const cuts = Array.from({ length: 9 }, () => [V(R() - .5, R() - .5, R() - .5).normalize(), .62 + .34 * R()]), pits = Array.from({ length: 14 }, (_, i) => [V(R() - .5, R() - .5, R() - .5).normalize(), i < 2 ? .5 + .25 * R() : .10 + .26 * R()]), rd = (p, f, o, c) => EFFECTS.kit.readNoise(p.x * f + o, p.y * f + o * .7, p.z * f + o * 1.3, c) - .5;
    const form = d => { let r = 1; for (const [n, k] of cuts) { const c = d.dot(n); if (c > k) r = min(r, k / c + .02); }
      r += rd(d, .23, seed * 1.7, 0) * .75 + rd(d, .61, seed * 2.3, 1) * .30 + rd(d, 1.5, seed * .9, 0) * .13 + rd(d, 1.1, seed * 3.1, 2) * .10;
      for (const [n, w] of pits) { const x = Math.acos(clamp(d.dot(n), -1, 1)) / w; if (x < 1.5) r += w * (x < 1 ? -.30 * (1 - x * x) : 0) + w * .10 * Math.exp(-(((x - 1) * 5) ** 2)); }
      const a = d.dot(axis), b = d.dot(side); return d.clone().multiplyScalar(r).addScaledVector(axis, a * r * (long - 1)).addScaledVector(side, b * r * (flat - 1)); };
    g.dispose(); const f = new T.IcosahedronGeometry(1, detail === 0 ? 1 : detail === 1 ? 3 : detail === 2 ? 7 : [15, 23, 31][min(2, detail - 3)]), P = f.attributes.position, N = new Float32Array(P.count * 3), e = .02 + .06 / (detail + 1), t1 = V(), t2 = V(), seen = new Map();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).normalize(); const id = v.x.toFixed(4) + v.y.toFixed(4) + v.z.toFixed(4); let q = seen.get(id);
      if (!q) { t1.set(-v.z, 0, v.x); if (t1.lengthSq() < .01) t1.set(0, v.z, -v.y); t1.normalize(); t2.crossVectors(v, t1); const p = form(v), a = form(t1.clone().multiplyScalar(e).add(v).normalize()).sub(form(t1.clone().multiplyScalar(-e).add(v).normalize())), b = form(t2.clone().multiplyScalar(e).add(v).normalize()).sub(form(t2.clone().multiplyScalar(-e).add(v).normalize())), n = a.cross(b).normalize(); if (n.dot(v) < 0) n.negate(); seen.set(id, q = [p, n]); }
      P.setXYZ(i, q[0].x, q[0].y, q[0].z); q[1].toArray(N, i * 3);
    }
    f.deleteAttribute('uv'); f.setAttribute('normal', new T.BufferAttribute(N, 3)); f.computeBoundingSphere(); forms.set(key, K.shared(f)); return f;
  }

  function asteroids(S, opts = {}) {
    const o = { n: 600, at: [0, 0, 0], shape: { kind: 'shell' }, size: [2, 60], keep: null, list: [], colour: '#4a4540', colour2: '#7a7068', tint: .35, spin: .05, drift: [0, 0, 0], seed: 1, fill: .02, shadow: false, levels: [26, 7], ...opts }, few = lite(), group = new T.Group(); group.name = 'Asteroids'; group.userData.keep = true;
    const U = { ...noise(), t: u(0), cA: u(C()), cB: u(C()), fl: u(.02) }, FORMS = 6, DET = few ? [2, 1, 0] : [3, 2, 0], mat = K.mat({ color: '#ffffff', roughness: .97, metalness: 0 }); mat.userData.keep = true;
    // A rock turns by itself: about its own axis, at its own speed, worked out by the graphics card from the scene's clock.
    const TURN = `attribute vec4 aAt, aQ, aW; attribute float aC; uniform float t; varying vec3 rkO, rkV; varying vec2 rkK;
      vec3 rkT( vec3 p, vec3 k, float a ) { float c = cos( a ), s = sin( a ); return p * c + cross( k, p ) * s + k * dot( k, p ) * ( 1. - c ); }
      vec3 rkQ( vec3 p ) { return rkT( p + 2. * cross( aQ.xyz, cross( aQ.xyz, p ) + aQ.w * p ), aW.xyz, aW.w * t ); }\n`;
    const turned = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = TURN + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = rkQ( normal );').replace('#include <begin_vertex>', 'vec3 transformed = rkQ( position ) * aAt.w + aAt.xyz; rkO = position; rkV = normal; rkK = vec2( aC, aAt.w );'); };
    mat.onBeforeCompile = sh => { turned(sh); sh.fragmentShader = NOISE + `varying vec3 rkO, rkV; varying vec2 rkK; uniform vec3 cA, cB; uniform float fl; vec3 rkG;\n` + sh.fragmentShader.replace('#include <map_fragment>', `
        { vec3 n = normalize( rkV ), p = rkO; float px = length( vViewPosition ) / rkK.y * .0009; vec3 g = vec3( 0. ); float cav = 0., f = .9; for ( int i = 0; i < ${few ? 2 : 4}; i ++ ) { float k = 1. - smoothstep( .05, .25, px * f * 7. ); if ( k > .03 ) { vec3 q = p * f + rkK.x * 9.; float e = .02; vec4 w = vec4( .4, 0., .45, .3 ); float a = dot( n4( q ), w ); g += k * ( vec3( dot( n4( q + vec3( e, 0., 0. ) ), w ), dot( n4( q + vec3( 0., e, 0. ) ), w ), dot( n4( q + vec3( 0., 0., e ) ), w ) ) - a ) / e * .20; cav += k * ( a - .57 ); } f *= 3.1; }
          g -= n * dot( g, n ); rkG = g; vec4 A = n4( p * .45 + rkK.x * 5. ), B = n4( p * 1.7 + rkK.x * 3. ); vec3 c = mix( cA, cB, clamp( smoothstep( .32, .68, A.r * .6 + B.g * .4 ) + ( rkK.x - .5 ) * ${o.tint.toFixed(2)} * 2., 0., 1. ) ); c *= clamp( 1. + cav * 2.1, .35, 1.6 ) * ( .85 + .3 * B.a ); diffuseColor.rgb = c; totalEmissiveRadiance += c * fl; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 g = rkG; vec3 vn = normalize( rkV ); vec3 Nn = normalize( normal ); vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ), o0 = dFdx( rkO ), o1 = dFdy( rkO ); float d0 = dot( g, o0 ), d1 = dot( g, o1 ); vec3 r1 = cross( q1, Nn ), r2 = cross( Nn, q0 ); float det = dot( q0, r1 ); normal = normalize( abs( det ) * Nn - sign( det ) * ( d0 * r1 + d1 * r2 ) * length( q0 ) / max( length( o0 ), 1e-9 ) ); }'); };
    mat.customProgramCacheKey = () => 'cosmos asteroid ' + few + o.tint; const deep = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); deep.onBeforeCompile = turned;
    let list = [], meshes = [], wants = null; const eye = V(1e9), last = V(1e9);
    function sow() {
      for (const m of meshes.flat()) { m.removeFromParent(); m.geometry.dispose(); } const R = K.rng(o.seed * 5381 + 7), n = few ? Math.ceil(o.n / 3) : o.n, sh = o.shape, [s0, s1] = o.size; list = [];
      const put = typeof sh === 'function' ? sh : sh.kind === 'box' ? () => sh.size.map(s => (R() - .5) * s) : sh.kind === 'belt' ? () => { const a = R() * PI * 2, [a0, a1] = sh.r || [800, 1200], r = lerp(a0, a1, .5 + (R() + R() - 1) * .5), y = (R() + R() - 1) * (sh.thick ?? 80), [tx, tz] = sh.tilt || [0, 0], x = cos(a) * r, z = sin(a) * r; return [x, y + x * Math.tan(tz) + z * Math.tan(tx), z]; } : () => { const z = R() * 2 - 1, a = R() * PI * 2, [a0, a1] = sh.r || [300, 3000], r = a0 + (a1 - a0) * pow(R(), .7), q = sqrt(1 - z * z); return [q * cos(a) * r, z * r * (sh.flat ?? .25), q * sin(a) * r]; };
      const add = (p, r, q = {}) => { const e = new T.Quaternion(); if (q.turn) e.setFromEuler(new T.Euler(...q.turn)); else e.set(R() - .5, R() - .5, R() - .5, R() - .5).normalize(); const w = V(R() - .5, R() - .5, R() - .5).normalize(); list.push({ p: V(p[0] + o.at[0], p[1] + o.at[1], p[2] + o.at[2]), r, q: e, w, s: q.spin ?? o.spin * (R() - .5) * 2 * pow(s0 / max(r, s0), .35), c: R(), f: (q.form ?? floor(R() * FORMS)) % FORMS }); };
      for (let i = 0, k = 0; i < n && k < n * 8; k++) { const p = put(i, R), r = s0 * pow(1 - R() * (1 - pow(s0 / s1, 1.5)), -1 / 1.5); if (o.keep && !o.keep(p[0], p[1], p[2], r)) continue; add(p, r); i++; } for (const q of o.list) add(q.at.map((v, i) => v - o.at[i]), q.r, q);
      const by = Array(FORMS).fill(0); for (const a of list) by[a.f]++;
      meshes = DET.map((d, l) => by.map((c, f) => { const s = rock(f + 1, d), g = new T.InstancedBufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, s.attributes[k].clone()); for (const [k, z] of [['aAt', 4], ['aQ', 4], ['aW', 4], ['aC', 1]]) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(max(1, c) * z), z).setUsage(T.DynamicDrawUsage)); g.instanceCount = 0; const m = new T.Mesh(g, mat); m.name = 'Asteroids'; m.frustumCulled = false; m.userData.keep = m.userData.noContact = m.userData.dynamic = true; m.castShadow = m.receiveShadow = o.shadow && l < 2; m.customDepthMaterial = deep; group.add(m); return m; })); last.set(1e9, 0, 0);
    }
    const look = V(), pp = V(); let was = 0;
    // Which rock is drawn how finely, and which are behind the eye: looked over again whenever the camera has moved or turned.
    function sort(cam) {
      eye.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(look); const t = U.t.value, key = eye.x + eye.y * 3.1 + eye.z * 7.7 + look.x * 911 + look.y * 577 + look.z * 337 + cam.fov * 5 + cam.aspect * 13 + (o.drift.some(Boolean) ? t : 0); if (abs(key - was) < 1e-4 && last.x < 1e8) return; was = key; last.copy(eye);
      const half = cam.fov * PI / 360, wide = Math.atan(Math.tan(half) * max(1, cam.aspect)) * 1.25, cw = cos(min(3, wide)), [L0, L1] = o.levels.map(q => q * PI / 180 * half / .3927 * .5); for (const m of meshes.flat()) m.geometry.instanceCount = 0; const dx = o.drift[0] * t, dy = o.drift[1] * t, dz = o.drift[2] * t;
      for (const a of list) { pp.set(a.p.x + dx, a.p.y + dy, a.p.z + dz); const X = pp.x - eye.x, Y = pp.y - eye.y, Z = pp.z - eye.z, d = hypot(X, Y, Z) || 1, ang = a.r / d; if (ang < 4e-4 * half / .39 || (!o.shadow && (X * look.x + Y * look.y + Z * look.z) / d < cw - ang * 1.6 && d > a.r * 2.5)) continue;
        const g = meshes[ang > L0 / 4 ? 0 : ang > L1 / 4 ? 1 : 2][a.f].geometry, i = g.instanceCount++, A = g.attributes; A.aAt.setXYZW(i, pp.x, pp.y, pp.z, a.r); A.aQ.setXYZW(i, a.q.x, a.q.y, a.q.z, a.q.w); A.aW.setXYZW(i, a.w.x, a.w.y, a.w.z, a.s); A.aC.setX(i, a.c); }
      for (const m of meshes.flat()) { const g = m.geometry; m.visible = g.instanceCount > 0; if (m.visible) for (const k of ['aAt', 'aQ', 'aW', 'aC']) g.attributes[k].needsUpdate = true; }
    }
    const undo = before(S, cam => { if (group.visible) sort(cam); }), paint = () => { U.cA.value.copy(lin(o.colour)); U.cB.value.copy(lin(o.colour2)); U.fl.value = o.fill; };
    const h = handle(S, o, { group, get count() { return list.length; }, stats: () => meshes.map(l => l.reduce((n, m) => n + m.geometry.instanceCount, 0)), set(p) { paint(); if (['n', 'at', 'shape', 'size', 'keep', 'list', 'spin', 'seed'].some(k => k in p)) sow(); last.set(1e9, 0, 0); }, update(t) { U.t.value = t; }, dispose() { undo(); group.removeFromParent(); for (const m of meshes.flat()) m.geometry.dispose(); mat.dispose(); deep.dispose(); } });
    paint(); sow(); S.add(group); return h;
  }
  Object.assign(COSMOS, { asteroids, rock });
})();
