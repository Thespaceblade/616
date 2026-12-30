// 616 | A mountain railway in the Alps, 1944: a freight train on a narrow line round a mountain, in light snow.
//
// This is a set, with no event staged on it. The place, the Kaltenjoch railway (KJB), the engine, the wagons and their livery are
// original designs for this site, not a copy of any film's train, and nobody is on board. `hydraTrain` is only the key kept for it.
// It is not on the map or the timeline; dev/hydra-train.html opens it. What an event needs is here to be filled: every wagon's
// attachment points are empty, and RAILWAY.fall takes any object.
//
//   const set = await ALPINE.set(S, { cars, speed, at });      the mountains, the line, its bridges and the train
//     set.line, set.train (core/railway.js)    set.ground(x, z) the height of the snow    set.at(degrees) -> how far along the line that is
//     set.bridges [{ s0, s1, kind }]
//   ALPINE.aim(S, set, camera) puts a camera of CAMS on it; in the running loop the camera travels with the train.
//   ALPINE.spot, ALPINE.demo    what the development page asks for: a camera by name, and the test dummy
//
// The line runs round the mountain at about one height; where a ravine cuts the slope the ground falls away and a bridge is built.
(() => {
  'use strict';
  const T = THREE, { rng, cv, tex, C } = K, { PI, sin, cos, min, max, abs, hypot, atan2, sqrt, exp, floor, round } = Math, TAU = PI * 2;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const LIGHT = { day: { tod: 'morning', weather: 'flurry', sky: { top: '#5f87b4', mid: '#c4d2de', bot: '#a3adb6', sun: [.3, .5, .7], sunCol: '#fff1d8', fog: '#bccbd8', near: 260, far: 5600 }, li: { sky: '#cfdef0', ground: '#7f8896', hemi: 1.1, sunCol: '#ffedd0', sun: 2.7, dir: [.3, .5, .7] }, lit: .1, exp: 1 } };

  // ---------- the shape of the ground
  const H = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(H(i, j), H(i + 1, j), a), mix(H(i, j + 1), H(i + 1, j + 1), a), b) * 2 - 1; };
  const fbm = (x, y, n) => { let s = 0, a = .5; for (let k = 0; k < n; k++) { s += a * noise(x, y); a *= .5; const q = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6 + 7.3; x = q + 3.1; } return s; };
  const ridge = (x, y, n) => { let s = 0, a = .5, w = 1; for (let k = 0; k < n; k++) { const r = (1 - abs(noise(x, y))) ** 2; s += a * r * w; w = clamp(r * 1.6, 0, 1); a *= .5; const q = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6 + 11.7; x = q + 5.3; } return s; };
  const R0 = 300, bendR = t => 34 * sin(3 * t + .6) + 20 * sin(5 * t + 2.1) + 4 * sin(8 * t), rOf = t => R0 + bendR(t), yOf = t => 6 * sin(t + 1) + 3 * sin(2 * t);
  // ravines: where (radians round the mountain), half their width and their depth under the line
  const RAVINES = [[1.42, 37, 64], [2.72, 40, 58], [4.2, 30, 46], [5.42, 36, 60]], turn = a => atan2(sin(a), cos(a));
  function natural(r, t, x, z) {
    const d = r - rOf(t) * (1 - ss(700, 1500, r)) - R0 * ss(700, 1500, r); let y;
    if (d <= 0) { const k = -d, top = 178 + 62 * cos(t - 4.9); y = k < 6 ? k * .5 : 3 + (k - 6) * 1.5; y = top * (1 - exp(-y / top)) * 1.15 + ss(12, 120, k) * (ridge(x / 90, z / 90, 5) - .45) * 95 + ss(5, 40, k) * fbm(x / 21, z / 21, 4) * 13; }
    else { y = -d * .74 - ss(0, 60, d) * 9; y = -165 * (1 - exp(y / 165)); y += ss(8, 90, d) * (ridge(x / 105, z / 105, 5) - .42) * 62 * (1 - ss(330, 560, r)) + ss(4, 30, d) * fbm(x / 19, z / 19, 4) * 9; }
    if (r > 480) { // the ranges across the valley
      const e = ss(560, 1500, r), far = ss(1500, 4200, r), m = ridge(x / 1050 + 3.1, z / 1050 - 1.7, 7), big = ridge(x / 2600 - 4, z / 2600 + 9, 4); y = mix(y, -168 + fbm(x / 160, z / 160, 4) * 26 + e * (m * (560 + 620 * far) + big * 420 * far - 130), ss(480, 700, r)); }
    for (const [a, w, h] of RAVINES) { const u = abs(turn(t - a)) * min(r, 420) / w + fbm(x / 26, z / 26, 3) * .3 * ss(3, 30, abs(d)); if (u < 1.5) { const cut = 1 - ss(.22, 1.12, u), deep = h * (d < 0 ? 1 - ss(0, 190, -d) * .8 : 1 + .25 * ss(0, 120, d)) * (1 - ss(520, 700, r)); y -= cut * deep + cut * fbm(x / 9, z / 9, 3) * 5; } }
    return y;
  }
  // the natural slope with the railway's ledge cut into it, and banked up where it falls a little short
  function height(r, t, x, z) {
    let n = natural(r, t, x, z); const d = r - rOf(t); if (abs(d) > 60) return n;
    const slope = (rOf(t + .002) - rOf(t - .002)) / .004, R = rOf(t), k = R / hypot(R, slope), D = abs(d) * k, bed = yOf(t) - .98;
    const wall = bed + max(0, D - (d < 0 ? 3.1 : 3.4)) * (d < 0 ? 2.6 : .8); if (n > wall) n = mix(n, wall, d < 0 ? .97 : 1);
    const low = bed - n; if (low > 0) n = mix(n, max(n, bed - max(0, D - 3.2) * 1.05), 1 - ss(4.5, 8.5, bed - natural(R, t, R * cos(t), R * sin(t)))); return n;
  }
  const ground = (x, z) => { const r = hypot(x, z), t = atan2(z, x); return height(r, t, x, z); };

  // ---------- rock and snow
  // One tile: r crags, g soft noise, b and a the slope of the crags along x and y, so the shader can tilt the surface by it.
  const rockTex = () => rockTex.t ||= K.shared((() => {
    const w = 512, h = new Float32Array(w * w), s2 = new Float32Array(w * w), d = new Uint8Array(w * w * 4), n = (x, y, s) => { const f = w / s, i = floor(x / s), j = floor(y / s), u = x / s - i, v = y / s - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (i, j) => H((i % f + f) % f + s * 17, (j % f + f) % f); return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b); }, rid = (x, y, s) => 1 - abs(n(x, y, s) * 2 - 1);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const X = x + n(x, y, 64) * 60, Y = y + n(y, x, 64) * 46 + n(x, y, 32) * 18, i = y * w + x; h[i] = .16 * n(X, Y, 128) + .34 * rid(X, Y, 64) + .24 * rid(X, Y, 32) + .13 * rid(X, Y, 16) + .08 * n(X, Y, 8) + .05 * n(X, Y, 4); s2[i] = n(x, y, 64) * .4 + n(x, y, 32) * .3 + n(x, y, 16) * .3; }
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = y * w + x, dx = h[y * w + (x + 1) % w] - h[y * w + (x + w - 1) % w], dy = h[(y + 1) % w * w + x] - h[(y + w - 1) % w * w + x]; d.set([h[i] * 255, s2[i] * 255, clamp(.5 + dx * 3.2, 0, 1) * 255, clamp(.5 + dy * 3.2, 0, 1) * 255], i * 4); }
    const t = new T.DataTexture(d, w, w, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; })());
  function alpMat() {
    const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    m.onBeforeCompile = sh => {
      sh.uniforms.rk = { value: rockTex() };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp, vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vWn = objectNormal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWp, vWn; uniform sampler2D rk; vec3 gTilt;
        // the tile laid on from three sides; t gathers its slope in the scene's axes
        vec2 tri( vec3 p, vec3 w, float s, float k, inout vec3 t ) { p *= s; vec4 x = texture2D( rk, p.zy ), y = texture2D( rk, p.xz ), z = texture2D( rk, p.xy );
          t += k * ( w.x * vec3( 0., x.a - .5, x.b - .5 ) + w.y * vec3( y.b - .5, 0., y.a - .5 ) + w.z * vec3( z.b - .5, z.a - .5, 0. ) ); return x.rg * w.x + y.rg * w.y + z.rg * w.z; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 n = normalize( vWn ), w = pow( abs( n ), vec3( 5. ) ), none = vec3( 0. ), tr = vec3( 0. ), ts = vec3( 0. ); w /= w.x + w.y + w.z; float far = length( vWp - cameraPosition ), near = 1. - smoothstep( 50., 260., far ), mid = 1. - smoothstep( 400., 1800., far );
          vec2 big = tri( vWp, w, .0019, 1.5, tr ), a = tri( vWp, w, .0093, 2.4, tr ), b = tri( vWp + 7., w, .043, 1.9 * mid, tr ), c = tri( vWp, w, .23, 1.1 * near, tr ); tri( vWp + 3., w, .017, .95 * mid, ts ); tri( vWp, w, .09, .42 * near, ts );
          b = mix( vec2( .55, .5 ), b, mid ); c = mix( vec2( .55, .5 ), c, near );
          // snow keeps to the ledges: whatever is flatter than about 50 degrees once the crags have tilted it
          float up = n.y + ( big.g - .5 ) * .22 + ( a.g - .5 ) * .3 - tr.y * .1 + ( .55 - b.r ) * .42 + ( .55 - a.r ) * .3 + ( c.g - .5 ) * .12, snow = smoothstep( .58, .7, up );
          float crag = clamp( ( a.r * .45 + b.r * .35 + c.r * .2 - .34 ) * 2.6, 0., 1. );
          vec3 rock = mix( vec3( .035, .038, .046 ), vec3( .15, .148, .15 ), crag ); rock *= mix( vec3( 1. ), vec3( 1.2, 1.02, .84 ), smoothstep( .5, .7, big.g * .5 + a.g * .5 ) ); rock = mix( rock, vec3( .5, .55, .62 ), .3 * smoothstep( .28, .58, up ) );
          // woods on the far, lower slopes: a dark nap
          float wood = smoothstep( 330., 800., far ) * smoothstep( 60., - 50., vWp.y + ( a.g - .5 ) * 160. ) * smoothstep( .42, .6, n.y ) * smoothstep( .46, .56, b.g * .5 + a.g * .5 ) * .85;
          diffuseColor.rgb = mix( mix( rock, vec3( .62, .675, .75 ) * ( .88 + .24 * a.g ) * ( .94 + .12 * b.g ), snow ), vec3( .06, .08, .085 ), wood );
          gTilt = mix( tr, ts, snow ); gTilt -= n * dot( gTilt, n ); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize( normal - ( viewMatrix * vec4( gTilt, 0. ) ).xyz );`);
    };
    m.customProgramCacheKey = () => 'alp-2'; m.userData.keep = true; return m;
  }

  async function mountains(S, lite) {
    const NT = lite ? 576 : 864, SEC = 12, D = []; let d = -286; while (d < -17) { D.push(d); d += clamp(-d * .062, 1.7, 9); } for (d = -17; d < 17; d += lite ? 2 : 1.55) D.push(d); while (d < 5200) { D.push(d); d += clamp(d * (lite ? .062 : .046), 1.9, 130); } D.push(5400);
    const N = D.length, P = new Float32Array((NT + 1) * N * 3), Q = new Float32Array(P.length), at = (i, j) => (j * (NT + 1) + i) * 3;
    for (let j = 0; j < N; j++) { for (let i = 0; i <= NT; i++) { const t = (i % NT) / NT * TAU, r = max(2, R0 + D[j] + bendR(t) * (D[j] < 0 ? 1 - ss(-60, -250, D[j]) : 1 - ss(200, 700, D[j]))), x = r * cos(t), z = r * sin(t), k = at(i, j); P[k] = x; P[k + 1] = height(r, t, x, z); P[k + 2] = z; } if (j % 6 === 0) await K.slice?.(); }
    const a = V(), b = V(), n = V(); for (let j = 0; j < N; j++) for (let i = 0; i <= NT; i++) { const l = at((i + NT - 1) % NT, j), r = at((i + 1) % NT, j), u = at(i, max(0, j - 1)), o = at(i, min(N - 1, j + 1)), k = at(i, j); a.set(P[r] - P[l], P[r + 1] - P[l + 1], P[r + 2] - P[l + 2]); b.set(P[o] - P[u], P[o + 1] - P[u + 1], P[o + 2] - P[u + 2]); n.crossVectors(a, b).normalize(); if (n.y < 0) n.negate(); Q.set([n.x, n.y, n.z], k); }
    const pos = new T.BufferAttribute(P, 3), nor = new T.BufferAttribute(Q, 3), m = alpMat(), cut = [0, D.findIndex(q => q > -95), D.findIndex(q => q > 95), D.findIndex(q => q > 620), N - 1], W = NT / SEC;
    for (let s = 0; s < SEC; s++) for (let q = 0; q < 4; q++) { const ix = [], box = new T.Box3(), v = V(); for (let j = cut[q]; j < cut[q + 1]; j++) for (let i = s * W; i < (s + 1) * W; i++) { const o = at(i, j) / 3, w = o + NT + 1; ix.push(o, o + 1, w, o + 1, w + 1, w); box.expandByPoint(v.fromArray(P, o * 3)); box.expandByPoint(v.fromArray(P, (w + 1) * 3)); }
      const g = new T.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setIndex(ix); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new T.Sphere()); const e = new T.Mesh(g, m); e.name = 'Mountains'; e.receiveShadow = true; e.castShadow = q === 1 || q === 0; e.userData.keep = e.userData.noContact = true; S.add(e); }
    await K.slice?.();
  }

  // ---------- spruces, loaded with snow. Near ones are boughs on a trunk, far ones two crossed pictures of a whole tree.
  const bough = () => bough.t ||= K.shared(tex(cv(256, 256, c => { const R = rng(12); c.lineCap = 'round';
    const twig = (x, y, a, l, d) => { const n = d ? 26 : 13, X = x + cos(a) * l, Y = y + sin(a) * l; for (let i = 0; i < n; i++) { const k = i / n, px = mix(x, X, k), py = mix(y, Y, k), q = (13 - 5 * k) * (.7 + R() * .5); for (const s of [-1, 1]) { const g = 34 + R() * 36 | 0; c.strokeStyle = `rgb(${g * .62 | 0},${g},${g * .8 | 0})`; c.lineWidth = 2.6; c.beginPath(); c.moveTo(px, py); c.lineTo(px + cos(a + s * .8) * q, py + sin(a + s * .8) * q); c.stroke(); } } };
    for (let i = 0; i < 11; i++) { const y = 20 + i * 20, l = (1 - (y / 256) ** 1.5) * 112 + 14; for (const s of [-1, 1]) twig(128, y, PI / 2 + s * -1.05, l * (.85 + R() * .25), 0); } twig(128, 0, PI / 2, 240, 1);
    // the load of snow, along the middle of each spray
    for (let i = 0; i < 260; i++) { const y = R() ** .8 * 225, w = (1 - (y / 250) ** 1.5) * 84, x = 128 + (R() + R() - 1) * w, r = 3 + R() * 9, v = 214 + R() * 34 | 0; c.fillStyle = `rgba(${v - 8},${v - 3},${v + 6 > 255 ? 255 : v + 6},.92)`; c.beginPath(); c.ellipse(x, y + abs(x - 128) * .5, r * .8, r * 1.3, (x - 128) * -.012, 0, 7); c.fill(); } })));
  const whole = () => whole.t ||= K.shared(tex(cv(256, 512, c => { const R = rng(13); c.fillStyle = '#2c2520'; c.fillRect(123, 440, 10, 72);
    c.lineCap = 'round'; for (let i = 0; i < 4200; i++) { const k = i / 4200, y = 6 + k * 470, w = (4 + k * 108) * (.72 + .28 * sin(k * 74)), x = 128 + (R() * 2 - 1) * w, l = 5 + k * 11, s = x < 128 ? -1 : 1, g = 26 + R() * 34 | 0; c.strokeStyle = R() < .43 ? `rgb(${196 + R() * 40 | 0},${204 + R() * 36 | 0},${214 + R() * 34 | 0})` : `rgb(${g * .66 | 0},${g},${g * .84 | 0})`; c.lineWidth = 1.6 + R() * 2.4; c.beginPath(); c.moveTo(x - s * l * .4, y - l * .18); c.lineTo(x + s * l * .5, y + l * .42); c.stroke(); } })));
  function spruce(seed, tiers) {
    const p = [], n = [], u = [], c = [], R = rng(seed), quad = (A, m, U, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...A[i]); n.push(...m[i]); u.push(...U[i]); c.push(k, k, k); } };
    if (!tiers) { for (const a of [.3, .3 + PI / 2]) { const x = cos(a) * .3, z = sin(a) * .3; quad([[-x, -.03, -z], [x, -.03, z], [x, 1, z], [-x, 1, -z]], [[-x, .7, -z], [x, .7, z], [0, 1, 0], [0, 1, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], 1); } }
    else for (let t = 0; t < tiers; t++) { const f = t / tiers, y = .1 + f * .86, l = .3 * (1 - f) ** .8 + .035, m = max(4, round(8 - f * 3)), off = R() * 6; for (let i = 0; i < m; i++) { const a = off + (i + R() * .5) / m * TAU, L = l * (.8 + R() * .4), w = L * .36, dr = L * (.42 + R() * .2) * (1 - f * .5), cx = cos(a), cz = sin(a), S = s => [[0, y, 0], [cx * L, y - dr, cz * L], [cx * L * .9 - cz * w * s, y - dr - w * .42, cz * L * .9 + cx * w * s], [-cz * w * s * .9, y - w * .42, cx * w * s * .9]], N = q => { const h = hypot(q[0], q[2]) || 1; return [q[0] / h * .5, .86, q[2] / h * .5]; }, k = .58 + .42 * f + R() * .12; for (const s of [-1, 1]) { const A = S(s); quad(A, A.map(N), [[.5, 1], [.5, 0], [.5 + s * .42, .06], [.5 + s * .42, .94]], k); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeBoundingSphere(); return g;
  }
  const leafy = map => { const m = new T.MeshStandardMaterial({ map: map(), alphaTest: .42, vertexColors: true, roughness: 1, side: T.DoubleSide }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif ( ! gl_FrontFacing ) normal = - normal;'); }; m.customProgramCacheKey = () => 'spruce'; m.userData.keep = true; return m; };
  async function forest(S, line, lite, eye, sight) {
    const loop = !K.still, R = rng(4711), near = [], far = [], up = V();
    const want = lite ? 1500 : 3800; for (let i = 0; i < want * 6 && near.length + far.length < want; i++) {
      const t = R() * TAU, k = R(), d = k < .3 ? -mix(7, 120, R() ** 1.4) : mix(6, 420, R() ** 1.7), r = rOf(t) + d, x = r * cos(t), z = r * sin(t); if (fbm(x / 60 + 40, z / 60, 3) < -.06 + (d < 0 ? .1 : -.05) || RAVINES.some(q => abs(turn(t - q[0])) * r < q[1] * .8 && abs(d) < 60)) continue;
      const y = ground(x, z), sx = ground(x + 1.5, z) - ground(x - 1.5, z), sz = ground(x, z + 1.5) - ground(x, z - 1.5); up.set(-sx, 3, -sz).normalize(); if (up.y < .6 || y > 95 || abs(d) < 5.4 || sight(x, y, z)) continue; let h = (6 + R() * R() * 13) * (d < 0 ? .82 : 1);
      // below the line, tops stay under the wagons' sills as far out as the cameras travel
      if (d > 0 && d < 52) { h = min(h, yOf(t) + 1.2 - y); if (h < 3.4) continue; } ((loop ? d > -34 && d < 78 : abs(d) < 75 && hypot(x - eye[0], z - eye[2]) < 230) ? near : far).push([x, y - .3, z, h, h * (.8 + R() * .4), R() * TAU]); if (i % 300 === 0) await K.slice?.(); }
    const nearM = leafy(bough), farM = leafy(whole), trunk = new T.CylinderGeometry(.004, .024, .95, 6, 1, true).translate(0, .43, 0), bark = new T.MeshStandardMaterial({ color: '#3b3029', roughness: 1 }); const m = new T.Matrix4(), q = new T.Quaternion(), Y = V(0, 1, 0);
    const plant = (list, geos, name, cast, mat) => { const cells = new Map(); list.forEach((t, i) => { const k = floor((atan2(t[2], t[0]) + PI) / TAU * 11.999) + '|' + i % geos.length; (cells.get(k) || cells.set(k, []).get(k)).push(t); }); for (const [k, L] of cells) { const g = geos[+k.split('|')[1]].clone(), box = new T.Box3(), o = new T.InstancedMesh(g, mat, L.length), col = new T.Color(); L.forEach(([x, y, z, h, w, a], i) => { o.setMatrixAt(i, m.compose(V(x, y, z), q.setFromAxisAngle(Y, a), V(w, h, w))); o.setColorAt(i, col.setScalar(.82 + (i * 37 % 10) / 26)); box.expandByPoint(V(x, y, z)); box.expandByPoint(V(x, y + h, z)); }); box.getBoundingSphere(g.boundingSphere = new T.Sphere()); g.boundingSphere.radius += 6; o.castShadow = cast; o.receiveShadow = true; o.name = name; o.userData.keep = o.userData.noContact = true; S.add(o); } };
    plant(near, [spruce(5, 13), spruce(9, 11)], 'Spruces', true, nearM); plant(near, [trunk], 'Spruce trunks', false, bark); plant(far, [spruce(3)], 'Spruces, far', false, farM);
    // boulders beside the line, capped with snow
    const rock = new T.IcosahedronGeometry(1, 2), pa = rock.attributes.position; for (let i = 0; i < pa.count; i++) { const v = V().fromBufferAttribute(pa, i), k = .72 + .5 * fbm(v.x * 1.3 + 5, v.y * 1.3 + v.z * 1.9, 3) + .2 * H(round(v.x * 9), round(v.y * 9 + v.z * 31)); pa.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } rock.computeVertexNormals();
    const cg = new Float32Array(pa.count * 3).fill(1), stone = RAILWAY.materials(S).stone.clone(); { const c = C('#8b8a88'); for (let i = 0; i < pa.count; i++) cg.set([c.r, c.g, c.b], i * 3); } rock.setAttribute('color', new T.BufferAttribute(cg, 3)); stone.map = null; stone.bumpMap = null; stone.onBeforeCompile = RAILWAY.materials(S).stone.onBeforeCompile; stone.customProgramCacheKey = RAILWAY.materials(S).stone.customProgramCacheKey;
    const L = []; for (let i = 0; i < 900 && L.length < 240; i++) { const t = R() * TAU, d = R() < .3 ? -3.2 - R() * .5 : 4 + R() * R() * 34, r = rOf(t) + d, x = r * cos(t), z = r * sin(t); if (RAVINES.some(q => abs(turn(t - q[0])) * r < q[1])) continue; const s = (d < 0 ? .25 : .4) + R() * R() * (abs(d) < 6 ? .7 : 2.6); L.push([x, ground(x, z) + s * .1, z, s]); }
    const o = new T.InstancedMesh(rock, stone, L.length); L.forEach(([x, y, z, s], i) => o.setMatrixAt(i, m.compose(V(x, y, z), q.setFromEuler(new T.Euler(0, i, .2 * sin(i))), V(s * 1.2, s, s)))); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.name = 'Boulders'; o.userData.keep = o.userData.noContact = true; S.add(o);
  }

  // cloud lying in the valley, and scarves of it across the far faces: sheets that turn to the eye
  function mist(S, lite) {
    const R = rng(88), m = new T.SpriteMaterial({ map: K.smokeTex, color: '#dbe5ee', transparent: true, opacity: .3, depthWrite: false, fog: false }), n = lite ? 34 : 80; for (let i = 0; i < n; i++) { const t = i / n * TAU + R() * .1, r = i % 3 ? 470 + R() * 420 : 1100 + R() * 1500, s = i % 3 ? 130 + R() * 150 : 420 + R() * 520, q = new T.Sprite(m); q.position.set(r * cos(t), i % 3 ? -138 + R() * 46 : -40 + R() * 260, r * sin(t)); q.scale.set(s * 2.1, s * .5, 1); q.renderOrder = 40; q.userData.keep = true; S.add(q); }
  }

  async function set(S, { cars, speed = 13, at = 0, eye = [0, 0, 300], sight = () => null, lite = !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full') } = {}) {
    const step = async f => { const r = await f(); await K.slice?.(); return r; }, pts = []; for (let i = 0; i < 120; i++) { const t = i / 120 * TAU; pts.push([rOf(t) * cos(t), yOf(t), rOf(t) * sin(t)]); }
    const line = RAILWAY.line(pts), where = deg => { const t = deg * PI / 180; let b = 0, e = 1e9; for (let s = 0; s < line.length; s += 1) { const p = line.at(s).p, q = abs(turn(atan2(p.z, p.x) - t)); if (q < e) { e = q; b = s; } } return b; };
    // a bridge wherever the ground lies more than 4.5 m under the line
    const gaps = []; let from = null; for (let s = 0; s <= line.length; s += .5) { const p = line.at(s).p, low = p.y - ground(p.x, p.z) > 4.5; if (low && from == null) from = s; if (!low && from != null) { if (s - from > 6) gaps.push([from - 4, s + 4]); from = null; } }
    await step(() => mountains(S, lite)); const bridges = []; for (const g of gaps) { const q = line.at((g[0] + g[1]) / 2).p, a = atan2(q.z, q.x), r = RAVINES.findIndex(v => abs(turn(v[0] - a)) < .12); bridges.push(await step(() => r % 2 === 1 ? RAILWAY.trestle(S, line, ...g, { ground }) : RAILWAY.viaduct(S, line, ...g, { ground }))); }
    await step(() => RAILWAY.track(S, line, { gaps })); const G = where(118); await step(() => RAILWAY.gallery(S, line, G, G + 40, { side: line.point(G, 6, 0).length() > line.point(G, -6, 0).length() ? 1 : -1 }));
    const inner = line.point(0, 6, 0).setY(0).length() < line.point(0, -6, 0).setY(0).length() ? 1 : -1; await step(() => RAILWAY.poles(S, line, { side: inner, off: 3.5, skip: [...gaps, [G - 6, G + 46]] }));
    const tr = await step(() => RAILWAY.train(S, line, { cars, speed, s: at })), all = S.alps = { line, train: tr, ground, at: where, bridges, gaps, outer: -inner };
    // no tree between the camera and the train, nor in the way of a camera that travels
    const see = sight(all); await step(() => forest(S, line, lite, eye, (x, y, z) => { if (!see) return false; const [a, b] = see, ux = b.x - a.x, uz = b.z - a.z, l = ux * ux + uz * uz, k = clamp(((x - a.x) * ux + (z - a.z) * uz) / l, -.15, 1); return hypot(x - a.x - ux * k, z - a.z - uz * k) < 5 + 9 * k && y + 14 > mix(a.y, b.y, k) - 6; })); mist(S, lite); return all;
  }

  // ---------- cameras. car: the vehicle it rides with; p and t in that vehicle's frame (x outward from the mountain, y up, z ahead).
  // deg: where on the mountain the front of the train is when the picture is taken.
  const CAMS = {
    main: { name: 'On the viaduct', deg: 88, car: 1, p: [32, 4.5, 31], t: [0, -1.5, -9], fov: 46 }, tall: { deg: 87, car: 1, p: [23, 5, 36], t: [0, -1, 2.5], fov: 60 },
    engine: { name: 'The engine', deg: 92, car: 0, p: [8.2, 2.9, 11.5], t: [0, 2.1, .4], fov: 46 },
    trestle: { name: 'The steel trestle', deg: 163, car: 3, p: [46, -9, 44], t: [0, -9, -4], fov: 50 },
    roof: { name: 'Along the roofs', deg: 60, car: 4, p: [.9, 6.6, -5.5], t: [.2, 3.7, 9], fov: 62 },
    side: { name: 'Beside a van', deg: 66, car: 3, p: [9.5, 3.2, 6.8], t: [0, 2.2, .2], fov: 50, doors: true },
    inside: { name: 'Inside a van', deg: 96, car: 3, p: [-.72, 2.62, -1.7], t: [1.1, 2.0, 1.1], fov: 76, doors: true, indoors: true },
    guard: { name: "The guard's van", deg: 78, car: 8, p: [5.8, 3.6, -11.5], t: [0, 2, -1], fov: 50 },
    points: { name: 'Attachment points', deg: 66, car: 3, p: [8.6, 4.2, 8.4], t: [0, 2.4, 0], fov: 52, doors: true, marks: true },
    fall: { name: 'The fall', deg: 89, car: 3, p: [31, 2, 20], t: [3, -8, -8], fov: 52, doors: true, drop: true },
    air: { name: 'From above', deg: 96, car: 3, p: [150, 105, 90], t: [0, -14, -30], fov: 44 },
  };
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches, STILL = 9;

  // The camera's place in the car's frame, turned into the scene's; the frame keeps level, so the picture does not roll with the cars.
  function rideFrame(set, car, out = { p: V(), yaw: 0 }) { const c = set.train.list[min(car, set.train.list.length - 1)], s = set.train.s - c.offset; let x = 0, z = 0; for (let k = -24; k <= 24; k += 6) { const a = set.line.at(s + k).t; x += a.x; z += a.z; } out.p.copy(set.line.at(s).p); out.yaw = atan2(x, z); return out; }
  const place = (set, f, a) => V(a[0] * set.outer, a[1], a[2]).applyAxisAngle(V(0, 1, 0), f.yaw).add(f.p);
  function view(set, cam) { const keep = set.train.s; set.train.s = K.still ? keep + set.train.speed * STILL : keep; const f = rideFrame(set, cam.car), p = place(set, f, cam.p), t = place(set, f, cam.t); set.train.s = keep; p.y = max(p.y, ground(p.x, p.z) + 1.2); return [p, t]; }
  function aim(S, set, cam) {
    const [p, t] = view(set, cam);
    S.cam = { p: p.toArray(), t: t.toArray(), fov: cam.fov }; if (K.still || REDUCE) return;
    // the loop: every view of the scene is carried along with the train, and can still be turned round it by hand
    let was = rideFrame(set, cam.car); const now = { p: V(), yaw: 0 }, Y = V(0, 1, 0); S.up((time, dt) => { if (!(dt > 0)) return; rideFrame(set, cam.car, now); const turnBy = turn(now.yaw - was.yaw); for (const v of window.NYC?.views || []) if (v.S === S && v.controls && !v.fly) for (const q of [v.cam.position, v.controls.target]) q.sub(was.p).applyAxisAngle(Y, turnBy).add(now.p); for (const v of window.NYC?.views || []) if (v.S === S && v.cam && !v.fly) v.cam.position.y = max(v.cam.position.y, ground(v.cam.position.x, v.cam.position.z) + 1); was = { p: now.p.clone(), yaw: now.yaw }; });
  }

  // ---------- what the development page shows off: doors at work, the points marked, the dummy
  function demo(S, set, cam) {
    const van = set.train.list[cam.car], out = set.outer > 0 ? 'L' : 'R', door = set.outer > 0 ? 'left' : 'right', still = K.still || REDUCE;
    if (cam.doors) { van.door(door, still ? .8 : 0); if (!still) { let t = 0, open = false; S.up((_, dt) => { t += dt; if (t > (open ? 6 : 1.5)) { t = 0; open = !open; van.swing(door, open ? 1 : 0, 1.4).swing('front', open ? 1 : 0, .9); } }); } else van.door('front', .7); }
    if (cam.marks) { const mats = [new T.MeshBasicMaterial({ color: '#ffb02e' }), new T.MeshBasicMaterial({ color: '#36c6ff' })], ball = new T.SphereGeometry(.09, 12, 8), cone = new T.ConeGeometry(.055, .3, 8).rotateX(PI / 2).translate(0, 0, .24); for (const c of set.train.list) for (const n of c.points) { const p = c.point(n); for (const [g, m] of [[ball, mats[0]], [cone, mats[1]]]) { const q = new T.Mesh(g, m); q.userData.keep = q.userData.noContact = true; p.add(q); } if (c === van) S.labelObj(n, p, .2); }
      for (const [n, pose, o] of [['roof', 'crouch', { ry: 1.2 }], ['sill' + out, 'stand', {}], ['rail' + out, 'hang', { hang: 2.02 }], ['interiorFront', 'sit', { y: -.35 }]]) { const d = RAILWAY.dummy(); d.userData.pose(pose); van.attach(n, d, o); } }
    if (cam.drop) { const d = RAILWAY.dummy(), stay = 3; d.userData.pose('crouch'); van.attach('roof', d, { x: set.outer * .5, ry: set.outer * PI / 2 });
      const push = V(), f = S.fall = RAILWAY.fall(S, d, { velocity: () => set.train.velocity().add(push.set(set.outer * 4.2, 1.2, 0).transformDirection(van.group.matrixWorld).multiplyScalar(4.4)), ground }); set.dummy = d;
      const go = () => { f.play(); }; if (still) { const t0 = STILL - 1.8; let gone = false; if (!REDUCE || K.still) S.up(t => { if (!gone && t >= t0) { gone = true; go(); } }); } else { let t = 0, off = false; const deep = () => { const s = set.train.s - van.offset, p = set.line.at(s + 8).p; return p.y - ground(p.x, p.z) > 32 && set.gaps.some(q => RAILWAY.within(set.line, s, ...q)); }; S.up((_, dt) => { t += dt; if (!off && t > stay && deep()) { off = true; t = 0; go(); } else if (off && t > 9) { off = false; t = 0; f.reset(); } }); } }
  }

  async function build(S) {
    S.year = 1944; S.anchors = S.anchors || {}; const p = LOOK.pick(S, 'day', LIGHT); K.sky(S, p.sky); K.lights(S, { ...p.li, size: 260 }); S.exposure = p.exp; S.near = .3; S.far = 9000;
    const spot = window.ALPINE.spot && CAMS[window.ALPINE.spot], tall = innerWidth < innerHeight * .8, cam = spot || (tall ? CAMS.tall : CAMS.main), t = cam.deg * PI / 180, speed = REDUCE && !K.still ? 0 : 13;
    const S1 = await set(S, { speed, eye: [rOf(t) * cos(t), 0, rOf(t) * sin(t)], sight: s => { s.train.place(s.at(cam.deg) - (K.still ? speed * STILL : 0)); return view(s, cam); } }); if (spot) demo(S, S1, cam);
    aim(S, S1, cam); S.camPlanned = true; S.still = STILL; S.swing = 0; S.spin = 1e-4; S.maxPolar = 2.2; S.camFloor = -400; S.orbit = { dist: [.35, 2.2], polar: [.4, 2.1] };
    if (cam.indoors) { const f = () => { for (const q of S._sky?.weather || []) q.visible = false; }; S.up(f); S.indoors = f; }    // flakes are drawn round the camera, roof or no roof
    // The still stops before the sky has had a frame to draw its clouds in: let it finish them once the picture is up (as dev/hydro.js does).
    S.onStill = () => { let n = 0; const go = () => { const u = S._sky?.sky?.material.uniforms.bake; if (++n > 400 || u && u.value.x >= 1) return; S.indoors?.(); if (u) { S._sky.update(.06); NYC.redraw(); } requestAnimationFrame(go); }; requestAnimationFrame(go); };
  }
  window.ALPINE = { set, aim, demo, CAMS, ground, spot: '' };
  SC.hydraTrain = { at: [46.6, 9.9], r: 900, sky: 0, build, bare: true, away: true, building: 'Laying the track' };
})();
