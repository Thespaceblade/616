// 616 | The buildings, trees and bridges of Xandar: shapes in metres, foot at the origin. Every one is drawn as instances, many times over, each time in
// another colour and size. Nothing stands in the scene from here: scenes/xandar.js places them.
//   XANDAR_FORMS.make({ lite }) -> { name: BufferGeometry, ... }     XANDAR_FORMS.material()   their one finish: colour by part and by instance, storeys of glass
//   XANDAR_FORMS.headquarters(seed) -> { stone, glass, metal }     the headquarters, on its own ground; front to +z
//   XANDAR_FORMS.star(r) -> geometry    the great metal star
// SOURCED (published concept art by O. Pron and C. Kesler; docs/guardians-2014.md): the headquarters of leaning slabs of stone with veins of lit windows between
// them and long pointed stars of metal on its corners; sails, shells, cages, studded domes, stepped flats, globes of plants in golden cages, spires in the water,
// platforms on leaning trunks. JUDGED: each one's exact form and size.
window.XANDAR_FORMS = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, tan, min, max, abs, hypot, floor, sqrt, atan2, pow } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  // ---------- a heap of triangles: place, flat normal, colour, and how much of it is glass (aW)
  function heap() {
    const p = [], c = [], w = [], n = [], a = V(), b = V(), d = V(), q = new T.Matrix4(), e = new T.Euler(), col = new T.Color();
    const tri = (A, B, C, k, g = 0, N = null) => { a.set(...B).sub(d.set(...A)); b.set(...C).sub(d); a.cross(b); const L = a.length(); if (L < 1e-7) return; a.divideScalar(L); for (const v of [A, B, C]) { p.push(...v); c.push(k.r, k.g, k.b); w.push(g); } if (N) for (const v of N) n.push(...v); else for (let i = 0; i < 3; i++) n.push(a.x, a.y, a.z); };
    const h = {
      tri: (A, B, C, k, g) => tri(A, B, C, col.set(k).clone(), g), quad(A, B, C, D, k, g) { const K0 = col.set(k).clone(); tri(A, B, C, K0, g); tri(A, C, D, K0, g); return h; },
      add(geo, k, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = [1, 1, 1], g = 0, smooth = false } = {}) {
        const G = geo.index ? geo.toNonIndexed() : geo, P = G.attributes.position, Q = G.attributes.normal, K0 = col.set(k).clone(), m = q.compose(V(x, y, z), new T.Quaternion().setFromEuler(e.set(rx, ry, rz, 'YXZ')), V(...s)).clone(), nm = new T.Matrix3().getNormalMatrix(m), t = V();
        for (let i = 0; i < P.count; i += 3) { const v = [0, 1, 2].map(j => t.fromBufferAttribute(P, i + j).applyMatrix4(m).toArray()), N = smooth ? [0, 1, 2].map(j => t.fromBufferAttribute(Q, i + j).applyMatrix3(nm).normalize().toArray()) : null; tri(...v, K0, g, N); } return h;
      },
      box(k, x, y, z, W, H, D, o = {}) { return h.add(new T.BoxGeometry(W, H, D), k, { x, y: y + H / 2, z, ...o }); }, drum(k, x, y, z, r, H, o = {}) { return h.add(new T.CylinderGeometry(o.top ?? r, r, H, o.n || 12, 1), k, { x, y: y + H / 2, z, ...o }); },
      rod(k, A, B, r, r2 = r, n = 5) { const u = V(...B).sub(V(...A)), L = u.length(), g = new T.CylinderGeometry(r2, r, L, n, 1); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.normalize())); const M = V(...A).lerp(V(...B), .5); return h.add(g, k, { x: M.x, y: M.y, z: M.z }); },
      // a long prism along a list of outlines: [[x, y, z] ...] rings of equal count, joined
      skin(R, k, g = 0, close = true) { const K0 = col.set(k).clone(); for (let j = 0; j + 1 < R.length; j++) { const m = R[j].length; for (let i = 0; i < (close ? m : m - 1); i++) { const i2 = (i + 1) % m; tri(R[j][i], R[j + 1][i], R[j][i2], K0, g); tri(R[j][i2], R[j + 1][i], R[j + 1][i2], K0, g); } } return h; },
      geometry() { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G.setAttribute('aW', new T.Float32BufferAttribute(w, 1)); G.computeBoundingSphere(); return G; }, get size() { return p.length / 9; },
    }; return h;
  }
  const W0 = '#e8e4dc', W1 = '#c9c4ba', GL = '#5a7078', DK = '#5c5a58', GOLD = '#c79a4a', LEAF = '#56783c';

  // ---------- the forms
  const FORMS = {
    house(h) { h.box(W0, 0, 0, 0, 11, 6, 9, { g: .5 }); h.box(W1, 3, 6, 1, 5, 2.6, 5, { g: .3 }); h.box(W1, -7.2, 0, 1, 4, 3.4, 6); },
    row(h) { for (let i = 0; i < 4; i++) h.box(i % 2 ? W0 : W1, -13.5 + i * 9, 0, (i % 3) * 1.6, 8.4, 9 + (i * 5 % 4) * 2.2, 10, { g: .6 }); },
    old(h) { for (const [x, z, w, y, d] of [[-8, 0, 13, 8, 11], [5, 2, 11, 11, 12], [2, -11, 15, 6.5, 9], [-7, 12, 9, 6, 9]]) { h.box('#d2b48c', x, 0, z, w, y, d, { g: .22 }); h.add(new T.ConeGeometry(.72, 1, 4, 1).rotateY(PI / 4), '#a8694a', { x, y: y + 1.6, z, s: [w * 1.02, 3.2, d * 1.02] }); } h.drum('#c8a67c', 12, 0, -8, 2.6, 17, { n: 8 }); h.add(new T.ConeGeometry(3, 4, 8), '#8f5a44', { x: 12, y: 19, z: -8 }); },
    steps(h) { for (let i = 0; i < 9; i++) h.box(i % 2 ? W0 : W1, 5 * sin(i * 1.9), i * 4.6, 7 * cos(i * 1.3), 46 - i * 2.4, 4.4, 24, { g: .7 }); for (const x of [-14, 8]) h.box(W1, x, 0, -6, 6, 46, 7, { g: .2 }); for (let i = 0; i < 6; i++) h.box(LEAF, 17 + 4 * sin(i * 2), i * 9 + 4.5, 6, 9, 1.4, 6); },
    stack(h) { for (let i = 0; i < 16; i++) { const a = i * .16; h.box(i % 3 ? W0 : W1, 0, i * 5.2, 0, 30 - i * .7, 4.8, 21, { ry: a, g: .75 }); } h.drum(DK, 0, 0, 0, 7, 88, { n: 8 }); },
    shard(h) { const f = (y, k, x) => [[-13 * k + x, y, -10 * k], [11 * k + x, y, -13 * k], [15 * k + x, y, 7 * k], [-2 * k + x, y, 14 * k], [-15 * k + x, y, 5 * k]]; h.skin([f(0, 1, 0), f(70, .92, 3), f(128, .56, 7), f(168, .05, 12)], W1, .95); h.skin([f(0, 1.25, 0), f(12, 1.05, 0)], W0, .1); for (const [i, r] of [[0, .9], [2, .8]]) { const a = f(0, 1.02, 0)[i], b = f(168, .06, 12)[i]; h.rod(W0, a, b, 1.6 * r, .5); } },
    sail(h) { const S = [], L = []; for (let j = 0; j <= 14; j++) { const u = j / 14, y = 132 * u, k = pow(1 - u, .7), b = 26 * sin(u * 1.5) - 8; S.push([[-26 * k + 2, y, b - 9 * k], [0, y, b + 5 * k + 1], [26 * k - 2 + 6 * u, y, b - 7 * k]]); L.push([[-26 * k + 2, y, b - 9 * k], [0, y, b - 12 * k - 1.5], [26 * k - 2 + 6 * u, y, b - 7 * k]]); } h.skin(S, W0, .35, false); h.skin(L.reverse(), W1, .8, false); for (let i = 0; i < 6; i++) h.add(new T.SphereGeometry(1, 10, 5, 0, TAU, 0, PI / 2), i % 2 ? W0 : '#c9563c', { x: -30 + i * 12, y: 0, z: 10 + 6 * sin(i * 2), s: [11, 8, 13] }); },
    shell(h) { for (let i = 0; i < 9; i++) { const g = new T.SphereGeometry(1, 14, 5, -PI * .5, PI, .06, PI * .40); h.add(g, i % 2 ? W0 : W1, { x: 0, y: 0, z: 44 - i * 11, rx: .5, s: [30 + 9 * sin(i / 8 * PI), 30 + 16 * sin(i / 8 * PI), 26], smooth: true }); } h.box(GL, 0, 0, 0, 46, 12, 84, { g: 1 }); h.box(W1, 0, -.4, 2, 74, 2, 104); },
    cage(h) { const g = new T.IcosahedronGeometry(1, 1), P = g.attributes.position, s = [38, 34, 33], y = 25; h.add(new T.IcosahedronGeometry(.93, 1), GL, { y, s, g: 1 }); for (let i = 0; i < P.count; i += 3) { const v = [0, 1, 2].map(j => [P.getX(i + j) * s[0], P.getY(i + j) * s[1] + y, P.getZ(i + j) * s[2]]), m = [0, 1, 2].map(q => (v[0][q] + v[1][q] + v[2][q]) / 3), k = .52, n = v.map(q => q.map((e, j) => e + (m[j] - e) * (1 - k))); for (let j = 0; j < 3; j++) { const l = (j + 1) % 3; h.quad(v[j], v[l], n[l], n[j], (i / 3) % 5 < 2 ? '#d0483a' : W0); } } h.box(W1, 0, -.4, 0, 52, 3, 46); },
    studs(h) { h.add(new T.SphereGeometry(1, 16, 7, 0, TAU, 0, PI / 2), GL, { s: [27, 23, 27], g: 1, smooth: true }); for (let i = 0; i < 74; i++) { const y = (i + .5) / 74, r = sqrt(1 - y * y), a = i * 2.39996; h.add(new T.BoxGeometry(6, 5, 6), i % 3 ? GOLD : '#dfc488', { x: cos(a) * r * 27, y: y * 23, z: sin(a) * r * 27, ry: a * 3, rx: y * 1.7, rz: sin(i) * .5 }); } h.drum(W1, 0, -.4, 0, 31, 2, { n: 20 }); },
    slats(h) { for (let i = 0; i < 30; i++) { const z = -72 + i * 5, a = i / 29 * PI; for (const s of [-1, 1]) h.box(i % 4 === 0 ? W1 : i % 3 ? '#d9913c' : '#e6b56a', s * (11 + 3 * sin(i * 1.7)), 15 + 9 * sin(a) + (i % 2) * 1.3, z, 25, 1, 4.7, { rz: -s * .30, ry: (i % 5 - 2) * .02 }); } h.box(DK, 0, 0, 0, 40, 13, 146, { g: .8 }); h.box(W1, 0, -.4, 0, 56, 2, 156); },
    ring(h) { for (let l = 0; l < 6; l++) for (let i = 0; i < 28; i++) { if (i > 24 - l) continue; const a = i / 28 * TAU, r = 48 - l * 2.4; h.box(l % 2 ? W0 : W1, sin(a) * r, l * 5, cos(a) * r, 11, 4.7, 15 - l, { ry: a, g: .7 }); } h.drum(LEAF, 0, 0, 0, 33, 1, { n: 20 }); },
    platforms(h) { for (const [x, l, y] of [[-24, .16, 150], [22, -.12, 190]]) { const T0 = u => [x + l * u, u, 12 * sin(u / 60)]; for (let j = 0; j < 8; j++) h.rod(j % 2 ? W1 : '#b08a64', T0(j * y / 8), T0((j + 1) * y / 8), 10 - j * .45, 9.6 - j * .45, 7); for (let i = 0; i < 6; i++) { const u = y * (.55 + i * .085), p = T0(u), r = 24 + 11 * sin(i * 2.1 + x); h.drum(i % 2 ? W0 : '#c9a878', p[0] + 9 * cos(i * 2.4), u, p[2] + 9 * sin(i * 2.4), r, 4.6, { n: 9, top: r * 1.07, g: .6 }); h.drum(LEAF, p[0] + 9 * cos(i * 2.4), u + 4.6, p[2] + 9 * sin(i * 2.4), r * .8, .8, { n: 9 }); } } },
    spire(h) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, r = 21, H = 190 + (i % 2) * 46, f = (u, k) => { const R0 = r * pow(1 - u, 1.5), w = 9 * (1 - u) * k + .4; return [[sin(a) * R0 + cos(a) * w, u * H, cos(a) * R0 - sin(a) * w], [sin(a) * (R0 + w), u * H, cos(a) * (R0 + w)], [sin(a) * R0 - cos(a) * w, u * H, cos(a) * R0 + sin(a) * w]]; }; h.skin([f(0, 1), f(.2, .8), f(.45, .7), f(1, .2)], i % 2 ? W0 : W1, .3); } h.drum(GL, 0, 0, 0, 14, 84, { n: 8, top: 5, g: 1 }); },
    globes(h) { for (const [x, z, y, r] of [[0, 0, 26, 15], [21, 9, 17, 11], [-14, 17, 14, 10]]) { h.rod('#8a6a42', [x * .3, 0, z * .3], [x, y - r * .7, z], 2.4, 1.6, 6); h.add(new T.IcosahedronGeometry(r * .93, 1), '#6fa048', { x, y, z }); const g = new T.DodecahedronGeometry(r * 1.04, 0), e = new T.EdgesGeometry(g, 1).attributes.position; for (let i = 0; i < e.count; i += 2) h.rod(GOLD, [x + e.getX(i), y + e.getY(i), z + e.getZ(i)], [x + e.getX(i + 1), y + e.getY(i + 1), z + e.getZ(i + 1)], .8, .8, 4); } },
    cubes(h) { let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const u = R(), a = R() * TAU, r = 25 * (1 - u) * R() + 3; h.box(i % 3 ? '#c23a34' : '#9c2f30', cos(a) * r, floor(u * 9) * 5.4, sin(a) * r, 7 + 6 * R(), 5.4, 7 + 6 * R(), { g: .4 }); } },
    block(h) { h.box(W0, 0, 0, 0, 62, 15, 26, { g: .8 }); h.box(W1, -14, 15, 2, 26, 9, 18, { g: .8 }); h.box(W1, 26, 0, 24, 14, 11, 30, { g: .8 }); h.box(LEAF, 12, 15, 0, 20, .8, 18); },
    arc(h) { for (let i = 0; i < 26; i++) { const u = i / 25, a = -1.1 + 2.2 * u, H = 12 + 24 * sin(u * PI); h.box(i % 2 ? W0 : W1, sin(a) * 62, 0, cos(a) * 62 - 44, 5.6, H, 15, { ry: a, g: .8 }); } },
  };
  function make({ lite = false } = {}) { const out = {}; for (const [k, f] of Object.entries(FORMS)) { const h = heap(); f(h); out[k] = h.geometry(); }
    // trees: a crown of broad leaf masses, one of a single mass for far ones, and a round-headed palm
    const crown = (d, n, rough) => { const h = heap(); if (n > 1) h.rod('#5d4a36', [0, 0, 0], [0, .5, 0], .05, .035, 4); for (let i = 0; i < n; i++) { const a = i * 2.4, r = n > 1 ? .26 : 0, g = new T.IcosahedronGeometry(1, d), P = g.attributes.position; for (let j = 0; j < P.count; j++) { const x = P.getX(j), y = P.getY(j), z = P.getZ(j), k = 1 + rough * sin(x * 9 + i) * sin(y * 8 + 2) * sin(z * 9 + 4); P.setXYZ(j, x * k, y * k, z * k); } h.add(g, i % 2 ? '#dcdcd0' : '#ffffff', { x: cos(a) * r, y: n > 1 ? .62 + .13 * sin(i * 2.1) : .42, z: sin(a) * r, s: n > 1 ? [.31, .27, .31] : [.5, .4, .5], smooth: true }); } return h.geometry(); };
    out.tree = crown(1, lite ? 2 : 3, .22); out.bush = crown(0, 1, 0);
    { const h = heap(); h.rod('#8c7455', [0, 0, 0], [.03, .5, .02], .034, .024, 6); h.rod('#8c7455', [.03, .5, .02], [.02, .92, .05], .024, .02, 6); for (let i = 0; i < 26; i++) { const a = i * 2.39996, e = 1.25 - i / 26 * 2.1, L = .36, P = [0, .5, 1].map(u => { const d = L * u, y = .94 + sin(e) * d - .16 * u * u; return [.02 + cos(a) * cos(e) * d, y, .05 + sin(a) * cos(e) * d]; }), w = .036, sx = -sin(a) * w, sz = cos(a) * w, q = (p, k, dy = 0) => [p[0] + sx * k, p[1] + dy, p[2] + sz * k], c = i % 2 ? '#ffffff' : '#d6dcc6'; for (const s of [-1, 1]) { const A = P[0], B = q(P[1], s, -.02), C = P[1], D = P[2]; h.tri(A, s > 0 ? B : C, s > 0 ? C : B, c); h.tri(A, s > 0 ? C : B, s > 0 ? B : C, c); h.tri(C, s > 0 ? B : D, s > 0 ? D : B, c); h.tri(C, s > 0 ? D : B, s > 0 ? B : D, c); } } out.palm = h.geometry(); }
    return out; }

  function material(o = {}, leaf = false) {
    const m = K.mat({ color: '#ffffff', vertexColors: true, roughness: .62, metalness: 0, ...o }), { NOISE, noise } = COSMOS.kit;
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, noise()); sh.vertexShader = 'attribute float aW; varying float vW; varying vec3 fP, fN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 q = vec4( transformed, 1. ); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; n = mat3( instanceMatrix ) * n;
        #endif
        fP = ( modelMatrix * q ).xyz; fN = normalize( mat3( modelMatrix ) * n ); vW = aW; }`);
      sh.fragmentShader = NOISE + 'varying float vW; varying vec3 fP, fN; float fG;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float d = length( vViewPosition ), k = 1. - smoothstep( 500., 2600., d ), side = smoothstep( .75, .4, abs( fN.y ) ), y = fP.y / 3.7, f = fract( y ), a = dot( fP.xz, vec2( - fN.z, fN.x ) ) / 2.9, w = fwidth( y ) * 1.2, b = smoothstep( .28 - w, .28 + w, f ) * smoothstep( .86 + w, .86 - w, f ), wa = fwidth( a ) * 1.2, mull = smoothstep( .06 - wa, .06 + wa, abs( fract( a ) - .5 ) * -1. + .5 ); vec4 n = n4( fP / 23. );
          float glass = vW * side * mix( .42, b * mix( .8, mull, 1. - smoothstep( .3, 1., wa ) ), k * ( 1. - smoothstep( .5, 1.4, w ) ) ); fG = glass; vec2 id = floor( vec2( a, y ) ); float r = fract( sin( dot( id, vec2( 12.99, 78.23 ) ) ) * 43758.5 );
          diffuseColor.rgb *= .86 + .24 * n.r; diffuseColor.rgb *= 1. - .16 * smoothstep( .4, .7, n.g ) * side; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .055, .085, .10 ) * ( .6 + .9 * r ), glass * .92 ); }`)
        .replace('#include <normal_fragment_maps>', leaf ? '#include <normal_fragment_maps>\n { float k = 1. - smoothstep( 60., 420., length( vViewPosition ) ); vec4 a = n4( fP / 2.1 ), b = n4( fP / .7 + 3. ); float hole = smoothstep( .38, .60, a.r * .6 + b.g * .4 ); diffuseColor.rgb *= mix( 1., .35 + .95 * hole, k ); normal = normalize( normal + ( viewMatrix * vec4( ( a.rgb - .5 ) * 2.2 * k + ( b.rgb - .5 ) * 2.6 * k * k, 0. ) ).xyz ); }' : '#include <normal_fragment_maps>')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, .14, fG );').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix( metalnessFactor, .25, fG );'); };
    m.customProgramCacheKey = () => 'xandar forms' + leaf; return m;
  }

  // ---------- the headquarters: a block of 150 by 130 and 250 m high, each face split by slanting cracks into slabs; behind the cracks, floors of lit windows
  function star(r = 60, up = 1.75) {
    const h = heap(), c = '#ffffff', arm = (a, L, w, off = 0) => { const dx = sin(a), dy = cos(a), nx = dy, ny = -dx, B = [[off * nx + nx * w, off * ny + ny * w, 0], [off * nx, off * ny, w * .8], [off * nx - nx * w, off * ny - ny * w, 0], [off * nx, off * ny, -w * .8]], e = .14, M = B.map(p => [p[0] * .8 + dx * L * .5 + off * nx * .2, p[1] * .8 + dy * L * .5 + off * ny * .2, p[2] * .72]), E = B.map(p => [(p[0] - off * nx) * e + dx * L + off * nx, (p[1] - off * ny) * e + dy * L + off * ny, p[2] * e]); h.skin([B, M, E].map(q => q.slice().reverse()), c); h.quad(E[3], E[2], E[1], E[0], c); };
    for (const s of [-1, 1]) { arm(0, r * up, r * .085, s * r * .13); arm(PI, r * 1.25, r * .085, s * r * .13); arm(s * .80, r * .82, r * .085); arm(s * 1.62, r * 1.12, r * .085); arm(s * 2.45, r * .62, r * .07); } h.add(new T.OctahedronGeometry(r * .2, 0), c, { s: [1, 1.3, .7] }); return h.geometry();
  }
  function headquarters(seed = 3) {
    const R = K.rng(seed * 101 + 7), stone = heap(), glass = heap(), metal = [], WX = 150, WZ = 128, H = 250, cut = (P, nx, ny, d) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = a[0] * nx + a[1] * ny - d, v = b[0] * nx + b[1] * ny - d; if (u >= 0) o.push(a); if (u * v < 0) { const k = u / (u - v); o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } } return o; };
    const area = P => { let s = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; }); return abs(s) / 2; };
    glass.box('#ffffff', 0, 0, 0, WX - 14, H - 26, WZ - 14, { g: 1 });
    for (let f = 0; f < 4; f++) {
      const w = f % 2 ? WZ : WX, half = (f % 2 ? WX : WZ) / 2, ry = f * PI / 2, C = cos(ry), S0 = sin(ry); let list = [[[-w / 2, 0], [w / 2, 0], [w / 2, H], [-w / 2, H]]];
      for (let n = 0; n < 15; n++) { list.sort((a, b) => area(b) - area(a)); const P = list.shift(), cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length, xs = P.map(p => p[0]), ys = P.map(p => p[1]), wide = max(...xs) - min(...xs), tall = max(...ys) - min(...ys), a = wide > 34 || R() < .25 && tall < 90 ? (R() - .5) * .62 : PI / 2 + (R() - .5) * 1.1, nx = cos(a), ny = sin(a), d = (cx + (R() - .5) * wide * .22) * nx + (cy + (R() - .5) * tall * .2) * ny, g = 1.5 + 1.8 * R(); for (const Q of [cut(P, nx, ny, d + g), cut(P, -nx, -ny, -d + g)]) if (Q.length > 2) list.push(Q); }
      for (let P of list) {
        if (area(P) < 60) continue; const top = max(...P.map(p => p[1])) > H - 2; if (top) { const a = (R() - .5) * .9; P = cut(P, sin(a), -cos(a), -(H - 34 * R()) * cos(a) + P[0][0] * sin(a)); if (P.length < 3) continue; }
        const e = 3 + 10 * R(), lean = (R() - .5) * 5, at = (p, z) => { const z1 = half - 7 + z + (z > 0 ? lean * (p[1] / H - .5) + 6 * pow(1 - p[1] / H, 2) * 1.4 : 0); return [p[0] * C + z1 * S0, p[1], -p[0] * S0 + z1 * C]; }, k = ['#b3a48e', '#a89a86', '#bdae98', '#9f917e'][R() * 4 | 0]; let s = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; }); if (s < 0) P = P.slice().reverse();
        for (let i = 1; i + 1 < P.length; i++) stone.tri(at(P[0], e), at(P[i], e), at(P[i + 1], e), k); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; stone.quad(at(a, -6), at(b, -6), at(b, e), at(a, e), k); }
      }
    }
    stone.box('#8f8270', 0, H - 26, 0, WX - 10, 5, WZ - 10); for (let i = 0; i < 34; i++) stone.box(['#a89a86', '#9f917e', '#b3a48e'][i % 3], (R() - .5) * 112, H - 23, (R() - .5) * 90, 14 + 24 * R(), 4 + 17 * R(), 12 + 20 * R(), { ry: (R() - .5) * .5, rz: (R() - .5) * .08 });
    // its foot: courses of stone on the rock, and a stair up to the front
    for (let i = 0; i < 4; i++) stone.box('#a4947c', 0, -14 + i * 4, 0, WX + 40 - i * 9, 4, WZ + 40 - i * 9); for (let i = 0; i < 12; i++) stone.box('#c2b299', 0, -12 + i * 1.1, WZ / 2 + 34 - i * 2, 44, 1.1, 2.4);
    metal.push({ x: 34, y: 118, z: WZ / 2 + 13, ry: .0, r: 66 }, { x: -WX / 2 - 9, y: 132, z: WZ / 2 - 6, ry: -.9, r: 56 }, { x: WX / 2 + 10, y: 112, z: -8, ry: PI / 2 - .1, r: 52 }, { x: -20, y: 124, z: -WZ / 2 - 12, ry: PI, r: 60 });
    return { stone: stone.geometry(), glass: glass.geometry(), stars: metal, H };
  }
  return { heap, make, material, headquarters, star, FORMS };
})();
