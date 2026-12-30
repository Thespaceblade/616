// 616 | a mountain forest at night, for any scene: ground, wood, moon, fog, storm damage, and places to stand in it. Load after
// core/nature.js, core/sky.js, core/effects.js, core/effects-bolt.js, core/effects-ground.js and core/forest-trees.js; a scene lists
// those it does not have already before its own file in NEED (engine.js). dev/forest.html shows it.
//
//   const F = await FOREST.build(S, { seed: 3, clearing: { at: [0, 0], r: 18 }, moon: { dir: [-.5, .5, -.6] }, damage: [...] });
//
// Options (all have defaults; metres, and x east, y up, z south; the ground at the middle of the clearing is height 0)
//   seed       another number, another forest
//   size       radius within which every tree is a tree (240); cards and bare mountains go on from there to the horizon
//   density    how close the trees stand, .3 to 1.6 (1: about one to 30 square metres)
//   clearing   { at: [x, z], r }, or null for none      keep  [[x, z, r], ...]: other places without trees (a camera, a path)
//   relief     how high the mountains are (1)            ridge  bearing of the ridge in radians, 0 north (-z), clockwise
//   moon       { dir: [x, y, z] toward it, power (1), colour, disc: size in the sky (1) }       fill  light of the sky in the shade (1)
//   fog        { density (1), height: metres it reaches up (3.2), haze: what hides the distance (1), shafts: moonlight in it (1), drift (1) }
//   season     'summer' or 'winter': winter is snow everywhere      snow  height of the snow line in metres (420)      moss 0 to 1 (.8)
//   damage     [{ at: [x, z], r, dir, amount, scorch, mix }]: what happens to the trees within r of a point
//                dir     way they fall: [x, z], radians, or left out: away from the point      amount  share of them, 0 to 1 (.8)
//                scorch  0 to 1: burnt trees and ground      mix  { snap, lean, uproot, strip }: shares of each kind
//   ground     [{ at, r, depth } a crater, { from, to, w, depth } a ploughed trench, ...]: in the terrain and in heightAt
//   litter     branches, bark, splinters and stones in the damage, 0 to 2 (1)       undergrowth  0 to 2 (1)
//
// What comes back
//   heightAt(x, z)   the ground, with every crater and trench          normalAt(x, z)  its way up
//   effect(kind, o)  an effect of core/effects.js set on this ground (below)       place(what, o)  a figure set on it (below)
//   set({ any option })   fog and moon at once, the rest plants again, a second or less        trees  every tree near by: { x, y, z, h, state }
//   stats            { trees, far, tris }                             dispose()
//
// effect(kind, o): kind 'lightning', 'beam' (EFFECTS.plasma) or 'impact' (EFFECTS.shock); o takes their options too. at and from are [x, z] on the
//   ground, [x, y, z] in the scene, or a tree of F.trees; lift raises a place on the ground. lightning: at is what it strikes, from where it comes
//   from (default: 55 m up). beam: from, at. impact: at, r. light: how much of its light falls on the wood (LAMP). Their lights are real ones: trees, ground and fog all take them.
//
// place(what, o): what is any Object3D, or a key of CH (core/characters.js, which the scene then loads). o: { at: [x, z], face: radians or [x, z]
//   to look at, pose, lift, scale, tilt: 0 to 1, how far it leans with the slope, options: for CH.figure }. It stands by its lowest point, found from
//   its vertices once it is posed. Returns { object, set(o), dispose() }.
//   pose: a name of FOREST.POSES, or data in degrees: { body: [x, y, z], trunk, head, armL: { raise, out, twist, bend }, armR, legL: { raise, out, bend,
//   foot }, legR }. raise is forward and up, out away from the body, bend folds the elbow or the knee. L and R are the figure's own.
//   Joints: a figure of CH has its own (rig). Any other object says which of its parts are which: userData.joints = { body, trunk, head,
//   shoulderL, elbowL, hipL, kneeL, footL, ... R }, limbs hanging straight down and the front toward +z. Without joints it is set down as it is.
window.FOREST = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, { rng, cv, tex } = K, A = () => K.nature.conifer;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lite = () => !!window.LOOK && LOOK.state.tier !== 'full', u = value => ({ value }), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DEFAULTS = { seed: 1, size: 240, density: 1, clearing: { at: [0, 0], r: 16 }, keep: [], relief: 1, ridge: 0, moon: {}, fill: 1, fog: {}, season: 'summer', snow: 420, moss: .8, damage: [], ground: [], litter: 1, undergrowth: 1 };
  const MOON = { dir: [-.52, .5, -.62], power: 1, colour: '#b9c9ee', disc: 1 }, FOG = { density: 1, height: 3.2, haze: 1, shafts: 1, drift: 1 }, MIX = { snap: 1, lean: .8, uproot: .5, strip: .5 };

  // ------------------------------------------------------------------ the shape of the land
  // Gradient noise, -1 to 1.
  function noise2(seed) {
    const R = rng(seed * 7 + 19), P = Uint8Array.from({ length: 512 }, (_, i) => i & 255); for (let i = 255; i > 0; i--) { const j = R() * (i + 1) | 0, k = P[i]; P[i] = P[j]; P[j] = k; } P.copyWithin(256, 0, 256);
    const G = Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * TAU), Math.sin(i / 16 * TAU)]), f = t => t * t * t * (t * (t * 6 - 15) + 10), g = (i, j, x, y) => { const v = G[P[P[i & 255] + (j & 255)] & 15]; return v[0] * x + v[1] * y; };
    return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = f(a), t = f(b); return 1.5 * mix(mix(g(i, j, a, b), g(i + 1, j, a - 1, b), s), mix(g(i, j + 1, a, b - 1), g(i + 1, j + 1, a - 1, b - 1), s), t); };
  }
  const hash = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const angleOf = d => d == null ? null : Array.isArray(d) ? Math.atan2(d[1], d[0]) : d;   // in the plane: 0 along +x, turning toward +z
  function landOf(o) {
    const N = noise2(o.seed), C = o.clearing, [cx, cz] = C ? C.at : [0, 0], cr = C ? C.r : 14, sr = Math.sin(o.ridge), cr2 = Math.cos(o.ridge);
    const raw = (x, z) => {
      const d = Math.hypot(x, z), open = mix(.2, 1, ss(cr * .6, cr * 2.6, Math.hypot(x - cx, z - cz))), n = sr * x - cr2 * z, e = cr2 * x + sr * z;   // n: toward the ridge, e: along it
      let y = open * (3.1 * N(x / 43, z / 43) + 1.2 * N(x / 17 + 9, z / 17)); const near = 1 - ss(70, 170, d); if (near) y += near * (.2 * N(x / 4.3, z / 4.3) + .09 * N(x / 1.7, z / 1.7) + .5 * open * Math.max(0, N(x / 6.1 + 4, z / 6.1)) ** 2);
      y += .035 * n; const far = ss(50, 420, d); if (far) y += far * (34 * N(x / 390, z / 390) + 11 * N(x / 130 + 3, z / 130));
      const crest = 540 + 120 * N(e / 420, 7) + 40 * N(e / 130, 2), top = o.relief * (185 + 90 * N(e / 520, 11) + 38 * N(e / 170, 5)), w = n < crest ? 235 : 330, q = (n - crest) / w; y += top * Math.exp(-q * q) * ss(-40, 200, n) * (1 + .1 * N(x / 70, z / 70));
      y -= o.relief * 105 * ss(60, 900, -n);
      const m = ss(1100, 3600, d); if (m) { const r = p => { let s = 0, a = 1, w = 1; for (let i = 0, f = 1; i < 6; i++) { const v = (1 - Math.abs(N(p[0] * f + i * 7, p[1] * f))) ** 2 * w; s += v * a; w = clamp(v * 1.7); a *= .5; f *= 2.13; } return s; }; y += o.relief * m * 760 * (r([x / 2700 + 2, z / 2700]) - .35) * (.42 + .58 * clamp(n / Math.max(d, 1) * .8 + .5)); }
      return y;
    };
    const y0 = raw(cx, cz), base = (x, z) => raw(x, z) - y0;
    // What was dug: [change of height, fresh earth 0 to 1]
    const digs = []; let boxes = [];
    const dig = (x, z, out) => {
      let y = 0, soil = 0;
      for (const g of boxes) {
        if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) continue; let d, k = 1, w = g.r;
        if (g.from) { const vx = g.to[0] - g.from[0], vz = g.to[1] - g.from[1], L2 = vx * vx + vz * vz || 1, t = clamp(((x - g.from[0]) * vx + (z - g.from[1]) * vz) / L2), bend = Math.sqrt(L2) * .025 * Math.sin(t * 5 + g.from[0]); d = Math.hypot(x - g.from[0] - vx * t + vz / Math.sqrt(L2) * bend, z - g.from[1] - vz * t - vx / Math.sqrt(L2) * bend); k = ss(-.02, .16, t) * (1 - .55 * t) + .3 * ss(.86, 1, t); w = g.r * (.78 + .22 * k); }   // deep where it begins, a heap where it ends
        else d = Math.hypot(x - g.at[0], z - g.at[1]);
        const n = N(x * .55 + 31, z * .55) * .5 + N(x * 1.6, z * 1.6 + 17) * .25, q = d / w * (1 + n * .16); if (q > 1.9) continue;
        const bowl = q < 1 ? -((1 - q * q) ** 1.25) : 0, rim = Math.exp(-(((q - 1.12) / .24) ** 2)) * (.34 + .28 * n) + (g.from ? .12 * Math.exp(-(((q - 1.3) / .3) ** 2)) : 0);
        y += g.depth * k * (bowl + rim) + (q < 1.3 ? n * g.depth * .1 : 0); soil = Math.max(soil, (1 - ss(1.1, 1.75, q + n * .45)) * Math.min(1, k * 1.6 + .2));
      }
      if (out) { out[0] = y; out[1] = soil; } return y;
    };
    const setDigs = list => { digs.length = 0; digs.push(...list); boxes = digs.map(g => { const r = g.from ? (g.w ?? 2) / 2 * 1.15 : g.r ?? 3, depth = g.depth ?? r * .34, m = r * 2.1 + (g.from ? Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]) * .03 : 0), xs = g.from ? [g.from[0], g.to[0]] : [g.at[0]], zs = g.from ? [g.from[1], g.to[1]] : [g.at[1]]; return { ...g, r, depth, x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, z0: Math.min(...zs) - m, z1: Math.max(...zs) + m }; }); };
    const heightAt = (x, z) => base(x, z) + (boxes.length ? dig(x, z) : 0), normalAt = (x, z, r = .4) => V(heightAt(x - r, z) - heightAt(x + r, z), 2 * r, heightAt(x, z - r) - heightAt(x, z + r)).normalize();
    // How open the sky is over a point: 1 in the clearing, 0 under the trees.
    const openAt = (x, z) => { let k = C ? 1 - ss(C.r * .82, C.r * 1.22, Math.hypot(x - cx, z - cz) + C.r * .2 * N(x / 7, z / 7)) : 0; for (const [a, b, r] of o.keep) k = Math.max(k, 1 - ss(r * .7, r * 1.15, Math.hypot(x - a, z - b))); return k; };
    return { N, base, dig, setDigs, heightAt, normalAt, openAt, cx, cz, cr };
  }

  // ------------------------------------------------------------------ the ground
  // One sheet in rings round the clearing: steps of a hand's breadth there, of a hundred metres at the horizon.
  const litterTex = () => litterTex.t ??= (() => {
    const n = 1024, R = rng(203), a = cv(n, n, () => {}), b = cv(n, n, () => {}), g = a.getContext('2d'), h = b.getContext('2d'); g.fillStyle = '#5c4a38'; g.fillRect(0, 0, n, n); h.fillStyle = '#777'; h.fillRect(0, 0, n, n);
    const wrap = (x, y, r, f) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) if (x + dx > -r && x + dx < n + r && y + dy > -r && y + dy < n + r) f(x + dx, y + dy); };
    for (let i = 0; i < 520; i++) { const x = R() * n, y = R() * n, r = 14 + R() * 60, k = R(); wrap(x, y, r, (x, y) => { for (const [c, s] of [[g, k < .4 ? '58,42,28' : k < .75 ? '120,98,72' : '74,84,48'], [h, k < .5 ? '40,40,40' : '180,180,180']]) { const f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${s},.34)`); f.addColorStop(1, `rgba(${s},0)`); c.fillStyle = f; c.fillRect(x - r, y - r, 2 * r, 2 * r); } }); }
    // needles, thousands of them, then twigs, scales of cones and a few leaves
    for (let i = 0; i < 15000; i++) { const x = R() * n, y = R() * n, t = R() * TAU, l = 7 + R() * 11, q = R(), c = q < .25 ? '#3a2c20' : q < .6 ? '#8a6a48' : q < .9 ? '#a5825a' : '#c2a274'; wrap(x, y, 20, (x, y) => { g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); h.strokeStyle = q < .25 ? '#444' : '#bbb'; h.lineWidth = 1.6; h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); h.stroke(); }); }
    for (let i = 0; i < 190; i++) { const x = R() * n, y = R() * n, t = R() * TAU, l = 30 + R() * 90, w = 2 + R() * 4.5, bend = (R() - .5) * .9; wrap(x, y, 130, (x, y) => { for (const [c, s, ox] of [[g, '#2a2018', 2], [g, '#8d7a64', 0], [h, '#eee', 0]]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x + ox, y + ox); c.quadraticCurveTo(x + ox + Math.cos(t + bend) * l * .5, y + ox + Math.sin(t + bend) * l * .5, x + ox + Math.cos(t) * l, y + ox + Math.sin(t) * l); c.stroke(); } }); }
    for (let i = 0; i < 420; i++) { const x = R() * n, y = R() * n, r = 4 + R() * 7, t = R() * TAU, q = R(); wrap(x, y, 14, (x, y) => { g.fillStyle = q < .4 ? '#6b7440' : q < .7 ? '#9a7038' : '#4d3a28'; g.beginPath(); g.ellipse(x, y, r, r * .55, t, 0, TAU); g.fill(); h.fillStyle = '#ccc'; h.beginPath(); h.ellipse(x, y, r, r * .55, t, 0, TAU); h.fill(); }); }
    return { map: K.shared(tex(a)), bumpMap: K.shared(tex(b, false)) };
  })();
  function groundMat(U) {
    const m = K.mat({ color: '#fff', roughness: .97, map: litterTex().map, bumpMap: litterTex().bumpMap, bumpScale: .012 }); m.name = 'Forest floor';
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute vec4 aW; varying vec4 vWt; varying vec3 frW, frN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWt = aW; frW = ( modelMatrix * vec4( transformed, 1. ) ).xyz; frN = normal;');
      sh.fragmentShader = 'uniform float frSnow, frMoss; varying vec4 vWt; varying vec3 frW, frN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec4 t1 = texture2D( map, vUv ), t2 = texture2D( map, mat2( .8, -.6, .6, .8 ) * vUv * .37 + .3, 1.6 ), t3 = texture2D( map, mat2( .6, .8, -.8, .6 ) * vUv * .061, 4.2 ), t4 = texture2D( map, vec2( ( frW.x + frW.z ) * .11, frW.y * .23 ) );
        vec4 t5 = texture2D( map, mat2( .8, .6, -.6, .8 ) * vUv * .0083, .8 ), t6 = texture2D( map, mat2( .28, .96, -.96, .28 ) * vUv * .0019, 1.4 ); float far = smoothstep( 60., 420., length( vViewPosition ) ), big = dot( t3.rgb, vec3( .4 ) ), k2 = dot( t2.rgb, vec3( 2.3 ) ); vec3 floorC = t1.rgb * ( .45 + .75 * k2 ) * vec3( .8, .74, .7 );
        // moss in cushions and thin grass where light comes down, needles under the trees
        float green = clamp( vWt.y * 1.1 + frMoss * .85 * smoothstep( .1, .17, big + .3 * ( t2.g - .1 ) ) - .28, 0., 1. ) * ( 1. - vWt.x ); floorC = mix( floorC, vec3( .068, .072, .03 ) * ( .8 + 4.2 * t1.g + 5. * t3.g ), green * .88 );
        // earth just turned: dark, damp, stones in it
        vec3 earth = vec3( .052, .036, .024 ) * ( .5 + 6. * t2.r + 3.5 * t1.r ); floorC = mix( floorC, earth, vWt.x );
        floorC = mix( floorC, vec3( .012, .011, .01 ) * ( .5 + 5. * t1.r ), vWt.z * .88 );
        // a mountainside far off is a dark coat of trees, bare rock where it is steep
        vec3 coat = vec3( .034, .05, .034 ) * ( .55 + 5. * t3.r ); floorC = mix( floorC, coat, far * vWt.w );
        float steep = 1. - normalize( frN ).y, rock = smoothstep( .2, .36, steep + .12 * ( t4.r - .1 ) + .07 * ( big - .13 ) + far * ( 1.5 * ( t5.r - .11 ) + 1.4 * ( t6.g - .08 ) ) ) * ( 1. - vWt.x ); floorC = mix( floorC, vec3( .135, .135, .14 ) * ( .3 + 5.2 * mix( t4.g, t5.g, far ) ) * ( .7 + 2. * big ), rock );
        float sn = smoothstep( frSnow - 60., frSnow + 60., frW.y + 420. * ( big - .13 ) ) * ( 1. - .85 * smoothstep( .3, .5, steep + .25 * ( t4.g - .1 ) + far * ( 2.2 * ( t5.r - .11 ) + 2. * ( t6.r - .11 ) ) ) ) * ( 1. - .85 * vWt.x ) * ( 1. - .7 * vWt.z ); floorC = mix( floorC, vec3( .72, .77, .86 ), sn );
        diffuseColor.rgb *= floorC;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize( mix( normal, geometryNormal, max( sn * .7, far ) ) + far * ( viewMatrix * vec4( ( t5.r - t5.b * 1.6 ) * 2.6 + ( t6.r - t6.b * 1.6 ) * 3., 0., ( t5.g - .08 ) * 3. + ( t6.g - .08 ) * 3., 0. ) ).xyz );')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, .72, vWt.x * .6 );');
    };
    m.customProgramCacheKey = () => '616-forest-ground'; return m;
  }
  function groundMesh(L, o, canopy, U, old) {
    const rings = lite() ? 150 : 250, turns = lite() ? 220 : 400, R0 = Math.max(30, L.cr * 1.9), rad = [0]; for (let i = 1; i <= rings; i++) { const t = i / rings, k = .32; rad.push(t < k ? R0 * t / k : R0 * Math.pow(7600 / R0, ((t - k) / (1 - k)) ** 1.12)); }
    const n = 1 + rings * turns, P = new Float32Array(n * 3), W = new Float32Array(n * 4), UV = new Float32Array(n * 2), I = new Uint32Array((rings - 1) * turns * 6 + turns * 3), d = [0, 0], put = (i, x, z, r) => {
      const y = L.base(x, z) + L.dig(x, z, d); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; UV[i * 2] = x / 2.3; UV[i * 2 + 1] = z / 2.3; const op = r < 400 ? L.openAt(x, z) : 0;
      W[i * 4] = d[1]; W[i * 4 + 1] = op; W[i * 4 + 2] = canopy.burnt(x, z); W[i * 4 + 3] = 1;
    };
    put(0, L.cx, L.cz, 0); for (let i = 1; i <= rings; i++) for (let k = 0; k < turns; k++) { const a = (k + (i % 2) * .5) / turns * TAU; put(1 + (i - 1) * turns + k, L.cx + Math.cos(a) * rad[i], L.cz + Math.sin(a) * rad[i], rad[i]); }
    let e = 0; for (let k = 0; k < turns; k++) { I[e++] = 0; I[e++] = 1 + (k + 1) % turns; I[e++] = 1 + k; }
    for (let i = 1; i < rings; i++) for (let k = 0; k < turns; k++) { const a = 1 + (i - 1) * turns, b = a + turns, q = (k + 1) % turns, odd = i % 2; if (odd) { I[e++] = a + k; I[e++] = b + q; I[e++] = b + k; I[e++] = a + k; I[e++] = a + q; I[e++] = b + q; } else { I[e++] = a + k; I[e++] = a + q; I[e++] = b + k; I[e++] = a + q; I[e++] = b + q; I[e++] = b + k; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(UV, 2)); g.setAttribute('aW', new T.BufferAttribute(W, 4)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
    if (old) { old.geometry.dispose(); old.geometry = g; return old; }
    const m = new T.Mesh(g, groundMat(U)); m.name = 'Forest ground'; m.receiveShadow = true; m.castShadow = false; m.userData.keep = m.userData.noContact = true; return m;
  }

  // ------------------------------------------------------------------ the fog
  // Drawn as slices from the horizon to the lens, each adding up its own stretch of the way (as EFFECTS volumes are): a layer on the ground in
  // sheets, lit by the moon where the shadow map says it gets through, and by the lights that effects have on.
  const LAMPS = 4;
  function fogMesh(S, F, h) {
    const k = EFFECTS.kit, n = lite() ? 14 : 20, m = lite() ? 3 : 4, g = k.quad(); g.setAttribute('aK', new T.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => n - 1 - i), 1)); g.instanceCount = n;
    const U = F.fogU = { fgH: u(null), fgR: u(F.o.size * 1.1), fgD: u(1), fgT: u(3), fgS: u(1), fgM: u(new T.Color()), fgA: u(new T.Color()), fgL: u(V(0, 1, 0)), fgMap: u(null), fgMat: u(new T.Matrix4()), fgOn: u(0), fgP: u(Array.from({ length: LAMPS }, () => new T.Vector4())), fgC: u(Array.from({ length: LAMPS }, () => new T.Color())), fgW: u(1), fgC0: u(new T.Vector3(F.land.cx, F.land.cz, F.land.cr)) };
    const mat = k.shader(h, 'Forest fog', `attribute float aK; varying vec3 vRay; varying float vA, vB;
      void main() { float n = ${n.toFixed(1)}; vA = .7 * pow( 640., aK / n ); vB = .7 * pow( 640., ( aK + 1. ) / n ); if ( aK < .5 ) vA = .15;
        vec3 r = vec3( ( position.x + projectionMatrix[ 2 ][ 0 ] ) / projectionMatrix[ 0 ][ 0 ], ( position.y + projectionMatrix[ 2 ][ 1 ] ) / projectionMatrix[ 1 ][ 1 ], -1. ); vRay = r * mat3( viewMatrix ); vFar = 0.;
        gl_Position = projectionMatrix * vec4( r * max( vA, 1.02 ), 1. ); ${k.LOGV} }`,
      `varying vec3 vRay; varying float vA, vB; uniform sampler2D fgH, fgMap; uniform mat4 fgMat; uniform vec4 fgP[ ${LAMPS} ]; uniform vec3 fgC[ ${LAMPS} ], fgM, fgA, fgL, fgC0; uniform float fgR, fgD, fgT, fgS, fgOn, fgW;
      #include <packing>
      float lay( vec2 p ) { return texture2D( fgH, clamp( p / fgR * .5 + .5, .002, .998 ) ).r; }
      float open( vec3 p ) { vec4 c = fgMat * vec4( p, 1. ); if ( fgOn < .5 || min( min( c.x, c.y ), min( 1. - c.x, 1. - c.y ) ) < 0. ) return .3; float s = 0.; ${(lite() ? [[0, 0]] : [[0, 0], [.6, .3], [-.35, .55], [-.2, -.6]]).map(([x, y]) => `s += step( c.z - .0004, unpackRGBAToDepth( textureLod( fgMap, c.xy + vec2( ${x.toFixed(2)}, ${y.toFixed(2)} ) * .0016, 0. ) ) );`).join(' ')} return s / ${lite() ? '1.' : '4.'}; }
      void main() { ${k.TAIL}
        float len = length( vRay ); vec3 d = vRay / len, sum = vec3( 0. ); float a = vA * len, b = vB * len, dt = ( b - a ) / ${m.toFixed(1)}, left = 1., j = fract( sin( dot( floor( gl_FragCoord.xy ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        float mu = dot( d, fgL ), ph = .28 + 1.5 * pow( max( .5 + .5 * mu, 0. ), 5. );
        for ( int i = 0; i < ${m}; i++ ) { float t = a + dt * ( float( i ) + .22 + .56 * j ), tm = a + dt * ( float( i ) + .5 ); vec3 p = cameraPosition + d * t; float g0 = lay( cameraPosition.xz + d.xz * tm ), y = cameraPosition.y + d.y * tm - g0, h = abs( d.y ) * dt * .5; if ( y + h < - .4 || y - h > fgT * 9. + 26. ) continue;
          float y0 = max( y - h, 0. ), y1 = max( y + h, y0 + .01 ), part = clamp( ( y1 - y0 ) / max( 2. * h, .01 ), 0., 1. );   // the layer thins with height: its mean over this stretch, worked out, not sampled
          // sheets that lie level over rough ground, thick in the hollows, thinner under the open sky
          vec3 w = vec3( fxT * .16, 0., fxT * .07 ) * fgW; vec4 n = n3( ( p + w * 3. ) * vec3( .011, .055, .011 ) ), q = n3( ( p + w * 5. ) * vec3( .037, .16, .037 ) + n.r * .25 );
          float low = fgT * ( exp( - y0 / fgT ) - exp( - y1 / fgT ) ) / ( y1 - y0 ) * smoothstep( .18, .74, n.r * .62 + q.g * .38 ) * 1.75, sheet = smoothstep( .56, .82, n.b * .55 + n.g * .5 ) * fgT * 3.2 * ( exp( - y0 / ( fgT * 3.2 ) ) - exp( - y1 / ( fgT * 3.2 ) ) ) / ( y1 - y0 ) * .5, air = .085 * exp( - max( y, 0. ) / ( fgT * 7. ) ) * ( .7 + .6 * n.r );
          float f = part * fgD * .036 * ( low + sheet + air ) * smoothstep( 1.2, 5., t ) * ( 1. - smoothstep( 190., 440., t ) ); if ( f < 1e-5 ) continue;
          vec3 c = fgA * ( .55 + .5 * smoothstep( 0., fgT * 2., y ) ) + fgM * ph * open( p ) * fgS;
          for ( int l = 0; l < ${LAMPS}; l++ ) if ( fgP[ l ].w > 0. ) { float r = length( fgP[ l ].xyz - p ); if ( r < fgP[ l ].w ) { float e = 1. - r / fgP[ l ].w; c += fgC[ l ] * e * e / ( .6 + r * .22 ); } }
          float s = exp( - f * dt ); sum += left * c * ( 1. - s ); left *= s; }
        if ( left > .9985 ) discard; put( sum, 1. - left ); ${k.OUT} }`, U, { depthTest: true, side: T.DoubleSide });
    const mesh = k.part(h, new T.Mesh(g, mat), 4), px = mesh.onBeforeRender; mesh.frustumCulled = false; mesh.name = 'Forest fog';
    mesh.onBeforeRender = (r, s, cam) => {
      px(r, s, cam); const d = S.sunLight, sh = d?.shadow; U.fgOn.value = sh?.map ? 1 : 0; if (sh?.map) { U.fgMap.value = sh.map.texture; U.fgMat.value.copy(sh.matrix); }
      const L = S._fxLights || []; for (let i = 0; i < LAMPS; i++) { const l = L[i], on = l && l.intensity > 0; U.fgP.value[i].set(on ? l.position.x : 0, on ? l.position.y : 0, on ? l.position.z : 0, on ? l.distance : 0); if (on) U.fgC.value[i].copy(l.color).multiplyScalar(l.intensity * .075); }
      mat.uniformsNeedUpdate = true;
    };
    return mesh;
  }

  // ------------------------------------------------------------------ the far trees: one card each, turned to the eye, lit as a round thing
  function farMat(U, atlas) {
    const m = K.mat({ color: '#fff', roughness: .9, map: atlas.tex, alphaTest: .3 }); m.name = 'Far trees';
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute vec4 aP, aQ; attribute vec2 aN; varying float frUp, frT; varying vec3 frX; varying float frY;\n' + sh.vertexShader.replace('#include <uv_vertex>', `vUv = vec2( ( aQ.x + .5 + position.x * aQ.y ) / ${atlas.cols.toFixed(1)}, position.y );`)
        .replace('#include <beginnormal_vertex>', 'vec3 frE = cameraPosition - aP.xyz; frE.y = 0.; frE = normalize( frE + vec3( 1e-5, 0., 0. ) ); vec3 frS = vec3( frE.z, 0., - frE.x ); vec3 objectNormal = normalize( frS * position.x * 2.1 + frE * .45 + vec3( aN.x * 2.6, .75, aN.y * 2.6 ) ); float frB = dot( objectNormal, frE ); objectNormal = normalize( objectNormal + frE * max( 0., .3 - frB ) );')   // never the side the eye cannot see
        .replace('#include <begin_vertex>', `vec3 transformed = aP.xyz + frS * position.x * aP.w * ${atlas.span.toFixed(5)} + vec3( 0., position.y * aP.w, 0. ); frUp = position.y; frT = aQ.z; frY = transformed.y + 30. * ( aQ.w - .5 );`);
      sh.fragmentShader = 'uniform float frSnow; varying float frUp, frT, frY;\n' + sh.fragmentShader.replace('#include <map_fragment>', `vec4 tx = texture2D( map, vUv ); vec2 dx = dFdx( vUv ) * vec2( ${(192 * atlas.cols).toFixed(1)}, 512. ); tx.a *= 1. + .32 * max( 0., log2( max( length( dx ), 1e-3 ) ) ); diffuseColor.a = tx.a; tx.rgb /= max( min( tx.a, 1. ), .25 );
        diffuseColor.rgb = tx.rgb * frT * mix( .5, 1.6, smoothstep( .05, .85, frUp ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .7, .75, .84 ) * ( .3 + 4. * tx.g ), .5 * smoothstep( frSnow - 70., frSnow + 90., frY ) );`);
    };
    m.customProgramCacheKey = () => '616-forest-far'; return m;
  }
  const cardGeo = n => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aQ', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aN', new T.InstancedBufferAttribute(new Float32Array(n * 2), 2)); return g; };

  // ------------------------------------------------------------------ building it
  const clean = (o, was = DEFAULTS) => { const p = { ...was, ...o }; p.moon = { ...MOON, ...was.moon, ...o.moon }; p.fog = { ...FOG, ...was.fog, ...o.fog }; p.density = clamp(+p.density || 0, .05, 2.5); p.size = clamp(p.size, 60, 420); return p; };
  async function build(S, opts = {}) {
    const o = clean(opts), root = new T.Group(); root.name = 'Forest'; S.add(root);
    const F = { S, o, group: root, trees: [], stats: {}, effects: [], placed: [] }, U = { frSnow: u(0), frMoss: u(0) }, conifer = A(), M = conifer.mats(U); for (const k in M) { M[k].userData.keep = true; S.own?.(M[k]); }
    const Q = new T.Quaternion(), Q2 = new T.Quaternion(), P = V(), sc = V(), m4 = new T.Matrix4();

    // ---------- light. A scene that has called LOOK.start (core/look.js) keeps its own hour and weather, and the wood stands in them: fog, moss and snow
    // follow. On its own (dev/forest.html, with its knobs for the moon) the forest makes a night for itself (S.lookOwn).
    const given = !!S.sunLight; if (!given) { S.lookAs = S.lookAs || 'night'; S.lookOwn = true; } const moonDir = V(...o.moon.dir).normalize();
    if (!given) K.lights(S, { sky: '#5a6f9c', ground: '#1b1f1c', hemi: .5, sunCol: o.moon.colour, sun: 1, dir: moonDir.toArray(), size: 200 }); if (!given) { S.hemiLight.color.set('#5f77a8'); S.hemiLight.groundColor.set('#1a211d'); S.exposure = 1.3; } S.shadowSpan = S.shadowSpan || 52; S.shadowSoft = S.shadowSoft ?? .02;
    const skyOf = () => { const d = V(...o.moon.dir).normalize().toArray(), f = o.fog.haze; return { time: 'night', sunDir: d, moonDir: d, moonSize: 1.15 * o.moon.disc, moonPhase: 2.75, moon: Math.min(1.4, .55 + .5 * o.moon.power), nTop: '#040812', nMid: '#142036', glow: '#16243a', li: .2 + .16 * o.moon.power, clouds: { cover: .3, cirrus: .35 }, fog: { color: '#1f2c46', near: 60 / Math.max(f, .05), far: 4300 / Math.max(f, .05), haze: .0011 * f, height: 190, bank: 0, ground: -60, clear: .25, clearHeight: 500, tint: [1.25, 1.22, 1.15] } }; };
    if (!given) { S.scene.fog = null; S._sky = K.sky.apply(S, skyOf()); }
    const light = () => {
      const sun = S.sunLight, k = o.moon.power, dist = sun.position.distanceTo(sun.target.position), d = given ? sun.position.clone().sub(sun.target.position).normalize() : V(...o.moon.dir).normalize(); if (!given) { sun.color.set(o.moon.colour); sun.intensity = (o.season === 'winter' ? 1.35 : 1.9) * k; sun.position.copy(sun.target.position).addScaledVector(d, dist); if (S._fit) S._fit.dir.copy(d); }
      const snowy = o.season === 'winter' ? .62 : 1; const r = window.NYC?.renderer; if (!given) S.hemiLight.intensity = o.fill * snowy * (1.05 + .55 * Math.min(k, 1.5)); if (r && !given) S.scene.environment = S._sky.env(r); U.frSnow.value = o.season === 'winter' ? -900 : o.snow; U.frMoss.value = o.season === 'winter' ? .2 : o.moss;
      const f = F.fogU; if (f) { f.fgD.value = o.fog.density * (lite() ? .62 : 1); f.fgT.value = Math.max(.4, o.fog.height); f.fgS.value = o.fog.shafts; f.fgW.value = calm() ? 0 : o.fog.drift; f.fgL.value.copy(d); f.fgM.value.set(o.moon.colour).multiplyScalar(.52 * k); f.fgA.value.set('#5d74a6').multiplyScalar(.17 * o.fill * (.5 + .5 * Math.min(k, 1.5))); if (given) { f.fgM.value.copy(sun.color).multiplyScalar(.27 * sun.intensity); f.fgA.value.copy(S.hemiLight.color).multiplyScalar(.11 * S.hemiLight.intensity * o.fill); } }
    };

    // ---------- where the trees stand, and what became of them
    let L, T1 = [], far = [], canopy;
    const KIND = (x, z, op, r) => { const n = L.N(x / 60 + 40, z / 60), edge = op > .02 || L.openAt(x + 4, z) > .1 || L.openAt(x - 4, z) > .1 || L.openAt(x, z + 4) > .1 || L.openAt(x, z - 4) > .1; if (r < .035) return 'snag' + (1 + (r * 1e4 & 1)); const q = (r - .035) / .965, s = q * 997 | 0; if (edge) return q < .55 ? 'spruce' + (1 + s % 3) : q < .74 ? 'fir' + (1 + s % 2) : q < .84 ? 'sapling1' : q < .93 ? 'pine' + (1 + s % 2) : 'thin' + (1 + s % 3); if (n > .32) return q < .6 ? 'pine' + (1 + s % 2) : q < .85 ? 'thin' + (1 + s % 3) : 'spruce' + (1 + s % 3); return q < .5 ? 'thin' + (1 + s % 3) : q < .74 ? 'spruce' + (1 + s % 3) : q < .93 ? 'fir' + (1 + s % 2) : 'sapling1'; };
    function scatter() {
      L = F.land = landOf(o); L.setDigs(o.ground); const list = [], dug = [0, 0], step = 5.5 / Math.sqrt(o.density), n = Math.ceil(o.size / step), burns = o.damage.filter(d => d.scorch).map(d => ({ x: d.at[0], z: d.at[1], r: d.r * .8, k: d.scorch }));
      canopy = { burnt: (x, z) => { let b = 0; for (const s of burns) { const d = Math.hypot(x - s.x, z - s.z) / s.r; if (d < 1.4) b = Math.max(b, s.k * (1 - ss(.35, 1.15, d + .35 * L.N(x / 2.3, z / 2.3)))); } return b; } };
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        const h = k => hash(i, j, k + o.seed * 31), x = (i + .5 * (j & 1) + (h(1) - .5) * .86) * step, z = (j + (h(2) - .5) * .86) * step, d = Math.hypot(x, z); if (d > o.size) continue; L.dig(x, z, dug); if (dug[1] > .2) continue;   // what dug the ground up took the trees with it
        const op = L.openAt(x, z); if (h(3) < op * 1.4 + .06 + .16 * L.N(x / 24 + 7, z / 24)) continue; if (o.keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue; let kind = KIND(x, z, op, h(4)); if (/spruce|fir|sapling/.test(kind) && o.keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 5.5)) kind = 'thin' + (1 + (h(4) * 997 | 0) % 3); const size = (.72 + .5 * h(5)) * (kind[0] === 's' && kind[1] === 'a' ? .5 + 1.1 * h(6) : 1);
        list.push({ x, z, key: kind, size, ry: h(7) * TAU, lean: .025 + .05 * h(8) ** 3, la: h(9) * TAU, tint: .8 + .4 * h(10), warm: h(11), rnd: h(12), rnd2: h(13), state: 'standing', far: h(14) });
      }
      // what the damage does: the closer, the worse
      const pits = [], cuts = Object.keys(conifer.CUT);
      for (const D of o.damage) {
        const way = angleOf(D.dir), amount = D.amount ?? .8, w = { ...MIX, ...D.mix }, all = w.snap + w.lean + w.uproot + w.strip || 1;
        for (const t of list) {
          const dx = t.x - D.at[0], dz = t.z - D.at[1], q = Math.hypot(dx, dz) / D.r; if (q > 1 || t.state !== 'standing' || t.key === 'sapling1') continue; t.burn = Math.max(t.burn || 0, (D.scorch || 0) * (1 - ss(.45, 1.05, q + .3 * (t.rnd - .5)))); if (t.rnd > amount * (1.25 - .75 * q)) continue;
          t.fall = (way ?? Math.atan2(dz, dx)) + (t.rnd2 - .5) * (way == null ? .9 : .7); const r = (t.rnd / Math.max(amount * (1.25 - .75 * q), 1e-3) + q * .35) % 1 * all;
          t.state = r < w.snap ? 'snapped' : r < w.snap + w.uproot ? 'uprooted' : r < w.snap + w.uproot + w.lean ? 'leaning' : 'stripped';
          if (t.state === 'snapped' && !conifer.CUT[t.key]) t.key = cuts[t.rnd2 * cuts.length | 0]; if (t.state === 'uprooted') { if (/snag|pine/.test(t.key)) t.key = 'thin' + (1 + (t.rnd2 * 3 | 0)); pits.push({ at: [t.x - Math.cos(t.fall) * .4, t.z - Math.sin(t.fall) * .4], r: 1.15 + .7 * t.size, depth: .55 }); } if (t.state === 'stripped') t.key = 'snag' + (1 + (t.rnd2 * 2 | 0));
        }
      }
      L.setDigs([...o.ground, ...pits]); return list;
    }

    // ---------- the trees near by: each has its shape, its place, and a level of detail chosen by where the eye is
    const kinds = new Map(), kindOf = key => { let k = kinds.get(key); if (!k) { k = { key, L: [], sets: [] }; kinds.set(key, k); } return k; }, made = [];
    const col = new T.Color(), GREENS = ['#5b6f52', '#546d5c', '#667453', '#5c6a4a'].map(c => new T.Color(c)), DEAD = new T.Color('#5a3f24'), CHAR = new T.Color('#15100c');
    function stand(t) {
      const y = L.heightAt(t.x, t.z), info = conifer.shape(t.key, 0), s = t.size, put = (key, m, dead = 0) => { const k = kindOf(key), g = GREENS[(t.warm * 4) | 0]; col.copy(g).multiplyScalar(t.tint).lerp(DEAD, dead * .7).lerp(CHAR, (t.burn || 0) * .92); const b = (.8 + .4 * t.rnd2) * (1 - .82 * (t.burn || 0)); k.L.push({ m: m.clone(), x: P.x, y: P.y, z: P.z, leaf: [col.r, col.g, col.b], wood: [b, b * (1 - .04 * (t.burn || 0)), b], hurt: t.state !== 'standing', t }); };
      t.y = y; t.h = info.h * s; const L0 = t.h, spin = Q2.setFromAxisAngle(UP, t.ry).clone(), dir = V(Math.cos(t.fall || 0), 0, Math.sin(t.fall || 0));
      // The turn that lays +y along a line from a to b.
      const along = (a, b) => Q.setFromUnitVectors(UP, b.clone().sub(a).normalize()).clone().multiply(spin), on = (d, lift = 0) => { const x = t.x + dir.x * d, z = t.z + dir.z * d; return V(x, L.heightAt(x, z) + lift, z); };
      const at = (key, p, q) => { P.copy(p); put(key, m4.compose(p, q, sc.setScalar(s)), t.state === 'uprooted' ? .35 : t.state === 'snapped' ? .25 : 0); };
      if (t.state === 'snapped') {
        const c = conifer.CUT[t.key], hi = L0 * c, long = L0 * (1 - c), up = V(t.x, y, t.z); at(t.key + ':stump', up, spin.clone()); t.top = y + hi;
        if (t.rnd2 < .5) { const a = V(t.x, y + hi + .1, t.z).addScaledVector(dir, .2), reach = Math.sqrt(Math.max(1, long * long - hi * hi)); at(t.key + ':top', a, along(a, on(reach * .92, .2))); }     // still held by the stump
        else { const off = 1 + 3 * t.far, a = on(off, .24 * s); at(t.key + ':top', a, along(a, on(off + long * .8, .35))); }
      } else if (t.state === 'uprooted') { const r = (1.05 + .55 * t.rnd2) * s, a = on(-.1, r * .42); at(t.key, a, along(a, on(L0 * .8, .5))); m4.compose(a, Q, sc.set(r * 1.25, r, r * 1.25)); (F.plates = F.plates || []).push({ m: m4.clone(), c: 1 - .6 * (t.burn || 0) }); t.top = y + r; }
      else { const tip = V(Math.cos(t.la) * t.lean, 1, Math.sin(t.la) * t.lean); if (t.state === 'leaning') { const a = .3 + .62 * t.rnd2; tip.set(dir.x * Math.sin(a), Math.cos(a), dir.z * Math.sin(a)); } const a = V(t.x, y - .08, t.z); at(t.key, a, along(a, a.clone().add(tip))); t.top = y + L0 * tip.y / tip.length(); t.tip = a.clone().addScaledVector(tip.normalize(), L0 * .96); }
    }
    const instanced = (g, m, n, shadow, name) => { const im = new T.InstancedMesh(g, m, Math.max(1, n)); im.name = name; im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; im.userData.keep = im.userData.noContact = true; im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3); root.add(im); made.push(im); return im; };
    const drop = list => { for (const m of list) { m.parent?.remove(m); if (!m.isInstancedMesh) m.geometry.dispose(); m.dispose?.(); } list.length = 0; };
    // Levels by distance in metres; the last is the card. A phone goes down a level sooner.
    const REACH = () => lite() ? [13, 34, 62] : [24, 58, 118];
    const sparse = []; let near = null, atlas = null;
    async function plant() {
      drop(made); kinds.clear(); F.plates = []; sparse.length = 0; T1 = scatter(); await K.slice(); let n = 0; for (const t of T1) { stand(t); if (++n % 400 === 0) await K.slice(); } F.trees = T1;
      const r = window.NYC?.renderer; atlas = atlas || (r ? conifer.atlas(r) : null); await K.slice();
      for (const k of kinds.values()) for (let lod = 0; lod < 3; lod++) { const g = conifer.shape(k.key, lod), pine = k.key.startsWith('pine'), cap = k.L.length, w = instanced(g.wood, M.wood, cap, lod < 2, 'Trunks'), f = g.leaf && instanced(g.leaf, pine ? M.tuft : lod ? M.far : M.needles, cap, lod < 2, 'Needles'); if (f) f.instanceMatrix = w.instanceMatrix; k.sets[lod] = { w, f }; if (!lod) await K.slice(); }
      if (atlas) { near = new T.Mesh(cardGeo(T1.length), F.farM = F.farM || farMat(U, atlas)); near.name = 'Far trees'; near.frustumCulled = false; near.userData.keep = near.userData.noContact = true; root.add(near); made.push(near); }
      cover(); litter(); await K.slice(); eyeAt.set(1e9, 0, 0); F.stats.trees = T1.length;
    }
    // Everything small: planted once, drawn where the eye is close enough to see it.
    function small(name, part, mat, list, reach, shadow) { if (!list.length) return; const im = instanced(conifer.prop(name)[part], mat, list.length, !!shadow, 'Forest ' + name); sparse.push({ im, L: list, reach }); }
    const lay = (x, z, s, ry, sink = 0, flat = .6, c = [1, 1, 1], sy = 1) => { const n = L.normalAt(x, z), q = new T.Quaternion().setFromUnitVectors(UP, n.lerp(UP, 1 - flat).normalize()).multiply(Q2.setFromAxisAngle(UP, ry)), y = L.heightAt(x, z) - sink; return { x, y, z, m: new T.Matrix4().compose(V(x, y, z), q, V(s, s * sy, s)), c }; };
    function cover() {
      const R = rng(o.seed * 53 + 7), k = o.undergrowth, r = Math.min(o.size, lite() ? 60 : 84), fern = [], grass = [], rock = [], rock2 = [], log = [], soil = [0, 0], bush = [], d = [0, 0];
      const scatterIn = (n, f) => { for (let i = 0; i < n; i++) { const a = R() * TAU, q = Math.pow(R(), .55) * r, x = L.cx + Math.cos(a) * q, z = L.cz + Math.sin(a) * q; L.dig(x, z, d); if (d[1] > .25) { R(); R(); continue; } f(x, z, L.openAt(x, z), canopy.burnt(x, z)); } }, white = s => { const v = .75 + .5 * R(); return [s[0] * v, s[1] * v, s[2] * v]; };
      if (o.season !== 'winter' || k > 1) scatterIn(11000 * k * (lite() ? .5 : 1), (x, z, op, b) => { const n = L.N(x / 9 + 3, z / 9); if (b > .3 || n < .06 + op * .16) return; fern.push(lay(x, z, .7 + .65 * R(), R() * TAU, .03, .5, white([.22, .29, .14]))); });
      scatterIn(21000 * k * (lite() ? .4 : 1), (x, z, op, b) => { if (b > .3 || op < .25 && R() > .06 || L.N(x / 6 + 11, z / 6) < -.42 + .4 * R()) return; grass.push(lay(x, z, .5 + .75 * R() ** 2, R() * TAU, 0, .7, white([.36, .4, .25]))); });
      scatterIn(1500 * k, (x, z, op, b) => { if (b > .3 || L.N(x / 14 + 21, z / 14) < .1) return; bush.push(lay(x, z, .7 + .8 * R(), R() * TAU, .02, .5, white([.17, .19, .12]))); });
      scatterIn(260, (x, z) => { const s = .16 + .95 * R() ** 5; (R() < .5 ? rock : rock2).push(lay(x, z, s, R() * TAU, s * .28, .6, white([1.1, 1.1, 1.1]))); });
      scatterIn(46 * k, (x, z, op) => { if (op > .4) return; log.push(lay(x, z, .8 + .5 * R(), R() * TAU, .02, .95, white([.8, .85, .8]))); });
      small('fern', 'leaf', M.fern, fern, lite() ? 24 : 46); small('grass', 'leaf', M.grass, grass, lite() ? 20 : 40); small('rock', 'stone', M.stone, rock, 90, 1); small('rock2', 'stone', M.stone, rock2, 90, 1); small('log', 'wood', M.wood, log, 80, 1);
      small('shrub', 'leaf', M.far, bush, 48);
      if (F.plates.length) { const im = instanced(conifer.prop('rootplate').wood, M.wood, F.plates.length, true, 'Root plates'); F.plates.forEach((p, i) => { im.setMatrixAt(i, p.m); im.setColorAt(i, col.setScalar(p.c)); }); }
    }
    function litter() {
      const R = rng(o.seed * 59 + 5), B = [], Sh = [], Bk = [], St = [], k = o.litter * (lite() ? .55 : 1), c = (b, v = 1) => { const q = (.75 + .5 * R()) * v * (1 - .85 * b); return [q, q, q]; };
      const at = (x, z, far) => { const b = canopy.burnt(x, z), r = R(), ry = R() * TAU; if (r < .34) Sh.push(lay(x, z, .5 + 1.3 * R() ** 2, ry, -.01, .9, c(b * .7))); else if (r < .6) B.push(lay(x, z, .55 + .9 * R(), ry, .01, .9, c(b))); else if (r < .78) Bk.push(lay(x, z, .5 + .9 * R(), ry, 0, .9, c(b))); else St.push(lay(x, z, .06 + .2 * R() ** 2, ry, .01, .5, c(b))); };
      for (const D of o.damage) for (let i = 0, n = D.r * D.r * .95 * (D.amount ?? .8) * k; i < n; i++) { const a = R() * TAU, q = Math.pow(R(), .7) * D.r; at(D.at[0] + Math.cos(a) * q, D.at[1] + Math.sin(a) * q); }
      for (const g of o.ground) for (let i = 0, r = g.from ? (g.w ?? 2) : g.r ?? 3, n = (g.from ? Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]) * 5 : r * r * 6) * k; i < n; i++) { const a = R() * TAU, q = r * (.5 + 1.3 * R()), t = R(), x = g.from ? mix(g.from[0], g.to[0], t) : g.at[0], z = g.from ? mix(g.from[1], g.to[1], t) : g.at[1]; St.push(lay(x + Math.cos(a) * q, z + Math.sin(a) * q, .05 + .24 * R() ** 3, R() * TAU, .01, .5, c(0, .55))); }
      for (const t of T1) if (t.state === 'snapped' || t.state === 'uprooted') for (let i = 0; i < 14 * k; i++) { const a = R() * TAU, q = .3 + 2.6 * R() ** 1.5; at(t.x + Math.cos(a) * q, t.z + Math.sin(a) * q); }
      // and the few dead branches any wood has
      for (let i = 0; i < 260 * k; i++) { const a = R() * TAU, q = Math.sqrt(R()) * 60, x = L.cx + Math.cos(a) * q, z = L.cz + Math.sin(a) * q; B.push(lay(x, z, .6 + .8 * R(), R() * TAU, .02, .9, c(0, .8))); }
      small('branch', 'wood', M.wood, B, 60, 1); small('branch', 'leaf', M.far, B.filter((_, i) => i % 3).map(b => ({ ...b, c: [.11, .15, .08] })), 45); small('shard', 'wood', M.wood, Sh, 48); small('bark', 'wood', M.wood, Bk, 48); small('stone', 'stone', M.stone, St, 40);
    }

    // The mountainsides: cards, planted once and split by bearing, so that what is behind the eye is not drawn.
    const farMade = [];
    async function plantFar() {
      drop(farMade); if (!atlas) return; const R = rng(o.seed * 61 + 3), P0 = 12, bins = Array.from({ length: P0 }, () => []), rows = []; let total = 0;
      for (let r = o.size - 2; r < (lite() ? 1500 : 2600);) { const s = (6.6 + (r - o.size) * .0062) / Math.sqrt(o.density) * (lite() ? 1.5 : 1), n = Math.floor(TAU * r / s); rows.push(r); for (let i = 0; i < n; i++) {
        const a = (i + R()) / n * TAU, q = r + (R() - .5) * s * 1.7, x = L.cx + Math.cos(a) * q, z = L.cz + Math.sin(a) * q, k = R(), y = L.base(x, z), top = o.relief * 330 + 60 * L.N(x / 210, z / 210); if (y > top || k < ss(top - 130, top, y) * .85) continue; const e = 6, gx = (L.base(x + e, z) - y) / e, gz = (L.base(x, z + e) - y) / e; if (gx * gx + gz * gz > 1.1 + .5 * L.N(x / 60, z / 60)) continue;
        const stand = L.N(x / 120 + 50, z / 120), gap = L.N(x / 75, z / 190 + 30); if (gap < -.44 + .1 * R()) continue; const c = stand > .3 && R() < .5 ? 7 : R() * 7 | 0, big = (.66 + .4 * R()) * (1 + .5 * stand) * (1 - .35 * ss(top - 160, top, y)); bins[a / TAU * P0 | 0].push(x, y - .4, z, c, big, (.7 + .4 * R()) * (1 + .35 * stand), R(), -gx, -gz); } r += s * .92; if (rows.length % 24 === 0) await K.slice(); }
      for (const b of bins) { const n = b.length / 9; if (!n) continue; const g = cardGeo(n), a = g.attributes.aP.array, q = g.attributes.aQ.array, box = new T.Box3(); for (let i = 0; i < n; i++) { const [x, y, z, c, big, tint, r, nx, nz] = b.slice(i * 9, i * 9 + 9), h = atlas.list[c].high * big; a.set([x, y, z, h], i * 4); q.set([c, r < .5 ? -1 : 1, tint, r], i * 4); g.attributes.aN.array.set([nx, nz], i * 2); box.expandByPoint(P.set(x, y, z)); } box.expandByScalar(35); g.boundingSphere = box.getBoundingSphere(new T.Sphere()); g.instanceCount = n; const m = new T.Mesh(g, F.farM); m.name = 'Mountain forest'; m.userData.keep = m.userData.noContact = true; root.add(m); farMade.push(m); total += n; await K.slice(); }
      F.stats.far = total;
    }

    // ---------- what is drawn from where the eye stands. Done again when it has moved or turned enough to matter.
    const eyeAt = V(1e9, 0, 0), eyeTo = V(), dirV = V();
    function look(cam) {
      cam.getWorldDirection(dirV); if (eyeAt.distanceToSquared(cam.position) < 9 && eyeTo.dot(dirV) > .9965) return; eyeAt.copy(cam.position); eyeTo.copy(dirV); if (!cam.isPerspectiveCamera) return;
      const e = cam.projectionMatrix.elements, half = Math.atan(Math.hypot((1 + Math.abs(e[8])) / e[0], (1 + Math.abs(e[9])) / e[5])) + .13, cosA = Math.cos(Math.min(half, PI)), [r0, r1, r2] = REACH(), ex = eyeAt.x, ey = eyeAt.y, ez = eyeAt.z; let cards = 0; const cp = near?.geometry.attributes.aP.array, cq = near?.geometry.attributes.aQ.array;
      const hidden = (x, y, z, d, R, near = 42) => { if (d < near) return false; const k = ((x - ex) * dirV.x + (y - ey) * dirV.y + (z - ez) * dirV.z) / d; return k < cosA && Math.acos(clamp(k, -1, 1)) - Math.asin(Math.min(1, R / d)) > half; };
      for (const k of kinds.values()) {
        const n = [0, 0, 0]; for (const t of k.L) {
          const d = Math.hypot(t.x - ex, t.y + 8 - ey, t.z - ez); if (hidden(t.x, t.y + 9, t.z, d, 16)) continue; let lod = d < r0 ? 0 : d < r1 ? 1 : d < r2 ? 2 : 3; if (t.hurt && lod > 1) lod = d < r2 * 1.5 ? 1 : 2;
          if (lod === 3 && near) { const key = t.t.key, i = conifer.far.indexOf(key), c = i >= 0 ? i : /sapling|snag/.test(key) ? -1 : key === 'pine2' ? 7 : 5; if (c < 0) continue; const h = atlas.list[c].high * t.t.size; cp.set([t.x, t.y - .1, t.z, h], cards * 4); cq.set([c, t.t.rnd < .5 ? -1 : 1, t.t.tint, t.t.rnd2], cards * 4); cards++; continue; }
          lod = Math.min(lod, 2); const s = k.sets[lod], i = n[lod]++; t.m.toArray(s.w.instanceMatrix.array, i * 16); s.w.instanceColor.array.set(t.wood, i * 3); if (s.f) s.f.instanceColor.array.set(t.leaf, i * 3);
        }
        k.sets.forEach((s, i) => { for (const m of [s.w, s.f]) if (m) { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } });
      }
      if (near) { const g = near.geometry; g.instanceCount = cards; near.visible = cards > 0; g.attributes.aP.needsUpdate = g.attributes.aQ.needsUpdate = true; }
      for (const s of sparse) { let n = 0; const a = s.im.instanceMatrix.array, c = s.im.instanceColor.array; for (const t of s.L) { const d = Math.hypot(t.x - ex, t.y - ey, t.z - ez); if (d > s.reach || hidden(t.x, t.y, t.z, d, 2, 6)) continue; t.m.toArray(a, n * 16); c.set(t.c, n * 3); n++; } s.im.count = n; s.im.visible = n > 0; s.im.instanceMatrix.needsUpdate = s.im.instanceColor.needsUpdate = true; }
    }
    { const was = S.scene.onBeforeRender; S.scene.onBeforeRender = function (r, sc, cam, rt) { if (cam?.isPerspectiveCamera && !S.warm) look(cam); was.call(this, r, sc, cam, rt); }; }

    // ---------- heights for the fog, as a picture
    function heights() { const n = 384, a = new Uint16Array(n * n), R = o.size + 230; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[i + j * n] = T.DataUtils.toHalfFloat(L.base((i + .5) / n * 2 * R - R, (j + .5) / n * 2 * R - R)); F.fogU.fgH.value?.dispose(); const t = new T.DataTexture(a, n, n, T.RedFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; F.fogU.fgH.value = t; F.fogU.fgR.value = R; F.fogU.fgC0.value.set(L.cx, L.cz, L.cr); S.own?.(t); }

    F.heightAt = (x, z) => L.heightAt(x, z); F.normalAt = (x, z, r) => L.normalAt(x, z, r); F.openAt = (x, z) => L.openAt(x, z);
    S.groundAt = (x, z, r = .4) => { const h = L.heightAt; return [h(x, z), (h(x + r, z) - h(x - r, z)) / (2 * r), (h(x, z + r) - h(x, z - r)) / (2 * r)]; };
    S.solid = (x, z) => L.heightAt(x, z) + .25; F.land = null; await plant(); F.ground = groundMesh(L, o, canopy, U); root.add(F.ground); S.own?.(F.ground.material); await K.slice(); await plantFar();
    F.fog = EFFECTS.kit.start(S, 'forest fog', { lights: 0, position: [0, 0, 0] }, { defaults: { colour: '#ffffff', scale: 1 }, loose: true, build(h) { fogMesh(S, F, h); }, run(h) { h.group.visible = o.fog.density > 0; } }); F.fog.group.name = 'Forest fog'; heights(); light();

    // ---------- the handle
    F.set = async (p = {}) => {
      const q = clean(p, o), only = Object.keys(p).every(k => ['fog', 'moon', 'fill', 'snow', 'moss', 'season'].includes(k)); Object.assign(o, q); if (!given && (p.moon || p.fog)) S._sky.set(skyOf(), false);
      if (!only) { await plant(); groundMesh(L, o, canopy, U, F.ground); if (['seed', 'size', 'density', 'relief', 'ridge', 'clearing'].some(k => k in p)) await plantFar(); heights(); } light(); F.fog.set({}); if (!only) for (const x of [...F.effects, ...F.placed]) x.again?.(); window.NYC?.redraw?.(3); return F;
    };
    F.effect = (kind, e = {}) => effect(F, kind, e); F.place = (what, e = {}) => place(F, what, e);
    F.dispose = () => { for (const x of [...F.effects, ...F.placed]) x.dispose(); drop(made); drop(farMade); F.fog.dispose(); F.fogU.fgH.value?.dispose(); F.ground.geometry.dispose(); F.farM?.dispose(); S.scene.remove(root); };
    Object.defineProperty(F.stats, 'tris', { enumerable: true, get() { let n = 0; root.traverse(m => { if (m.isMesh && m.visible) { const g = m.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : g.instanceCount ?? 1); } }); return Math.round(n); } });
    return F;
  }

  // ------------------------------------------------------------------ effects on this ground
  const LAMP = { lightning: .1, beam: .3, impact: .55 };   // their lights are made for a street at night; among pale fog and leaves this is enough
  function effect(F, kind, e) {
    const S = F.S, spot = (a, lift = 0) => a == null ? null : a.isVector3 ? a.clone() : a.state && a.x != null ? (a.tip || V(a.x, a.top ?? a.y, a.z)).clone() : a.length > 2 ? V(...a) : V(a[0], F.heightAt(a[0], a[1]) + lift, a[1]);
    const { at = [0, 0], from, lift = 0, r, light = LAMP[kind], ...rest } = e, normal = a => a.length === 2 ? F.normalAt(a[0], a[1], 1) : null;
    const make = () => {
      if (kind === 'lightning') { const to = spot(at, lift), s = from ? spot(from) : to.clone().add(V(-9, 55, -14)); return ['lightning', { colour: '#8fb4ff', lights: 2, rate: 1.2, width: .8, ...rest, position: s, to, ...(normal(at) && !lift ? { normal: normal(at) } : {}) }]; }
      if (kind === 'beam') { const s = spot(from || [at[0] - 12, at[1]], from ? 0 : 1.5), to = spot(at, lift); return ['plasma', { colour: '#9fd8ff', radius: .09, ...rest, position: s, to, ...(normal(at) && !lift ? { normal: normal(at) } : {}) }]; }
      if (kind === 'impact') return ['shock', { surface: '#2f2a1f', soil: '#1c140d', dustColour: '#9a8f7e', colour: '#ffb27a', glow: .7, scale: r ?? 9, ...rest, position: spot(at, 0), direction: normal(at) || UP, ground: F.heightAt }];
      throw new RangeError('FOREST.effect: lightning, beam or impact, not ' + kind);
    };
    const [name, o] = make(); if (!EFFECTS[name]) throw new Error(`FOREST.effect: ${kind} needs core/effects-${name === 'shock' ? 'ground' : 'bolt'}.js`);
    if (calm()) { delete o.every; if (o.mode === 'strike') o.mode = 'steady'; }   // nothing that flashes for who asked for less of it
    const h = EFFECTS[name](S, o), done = h.dispose, lamp = h.light; h.light = (i, p, k, reach, c) => lamp(i, p, k * light, reach, c); h.update(S.t || 0); h.again = () => { const p = make()[1]; h.set({ position: p.position, ...(p.to ? { to: p.to } : {}), ...(p.normal ? { normal: p.normal } : {}), ...(p.ground ? { ground: p.ground, direction: p.direction } : {}) }); }; h.dispose = () => { done(); const i = F.effects.indexOf(h); if (i >= 0) F.effects.splice(i, 1); }; F.effects.push(h); return h;
  }

  // ------------------------------------------------------------------ figures
  const POSES = {
    stand:  { armL: { raise: 4, out: 8, bend: 14 }, armR: { raise: 2, out: 8, bend: 12 }, legL: { out: 3 }, legR: { out: 3, raise: 4, bend: 4 } },
    brace:  { trunk: [16, 0, 0], head: [-12, 0, 0], armL: { raise: 52, out: 26, bend: 62 }, armR: { raise: 40, out: 34, bend: 72 }, legL: { raise: 38, out: 12, bend: 46, foot: -4 }, legR: { raise: -24, out: 14, bend: 22, foot: 30 } },
    kneel:  { body: [6, 0, 0], trunk: [10, 0, 0], head: [6, 0, 0], armL: { raise: 38, out: 10, bend: 46 }, armR: { raise: 12, out: 14, bend: 20 }, legL: { raise: 84, out: 6, bend: 92 }, legR: { raise: -4, out: 6, bend: 96, foot: 40 } },
    lunge:  { body: [14, 0, 0], trunk: [10, -14, 0], head: [-16, 10, 0], armL: { raise: 84, out: 12, bend: 12 }, armR: { raise: -34, out: 22, bend: 38 }, legL: { raise: 66, out: 6, bend: 58, foot: -6 }, legR: { raise: -46, out: 6, bend: 12, foot: 34 } },
    thrown: { body: [-58, 0, 8], trunk: [18, 0, 0], head: [24, 0, 0], armL: { raise: 74, out: 48, bend: 22 }, armR: { raise: 58, out: 62, bend: 34 }, legL: { raise: 46, out: 14, bend: 34 }, legR: { raise: 20, out: 18, bend: 58 } },
    hover:  { trunk: [4, 0, 0], head: [8, 0, 0], armL: { raise: -6, out: 26, bend: 18 }, armR: { raise: -6, out: 26, bend: 18 }, legL: { raise: 10, out: 4, bend: 26, foot: 34 }, legR: { raise: -4, out: 4, bend: 12, foot: 38 } },
  };
  const LIFT = { hover: 1.6, thrown: .9 }, rad = d => (d || 0) * PI / 180, X = V(1, 0, 0), Yx = V(0, 1, 0), Z = V(0, 0, 1);
  // Where a limb points once raised, taken out and twisted, from hanging straight down with the front toward +z. s: 1 the figure's left (+x), -1 its right.
  const swing = (l, s) => new T.Quaternion().setFromAxisAngle(Z, s * rad(l.out)).multiply(new T.Quaternion().setFromAxisAngle(X, -rad(l.raise))).multiply(new T.Quaternion().setFromAxisAngle(Yx, s * rad(l.twist)));
  function jointsOf(object) {
    const r = object.rig; if (r && r.arms && r.legs) return { rig: r, body: r.body, trunk: r.trunk, head: r.head, ...Object.fromEntries([1, 0].flatMap(i => { const s = i ? 'L' : 'R'; return [['arm' + s, r.arms[i]], ['hip' + s, r.legs[i]], ['knee' + s, r.knees[i]], ['foot' + s, r.feet[i]]]; })) };
    return object.userData.joints || null;
  }
  function applyPose(object, pose) {
    const J = jointsOf(object), p = typeof pose === 'string' ? POSES[pose] : pose; if (typeof pose === 'string' && !p) throw new RangeError('FOREST.place: no pose ' + pose); if (!J || !p) return false; let n = 0;
    // The rest each joint was built with is kept, and every pose starts from it: two poses in a row are the second, not both.
    const rest = object.userData.frRest || (object.userData.frRest = new Map()), base = j => { let q = rest.get(j); if (!q) rest.set(j, q = j.quaternion.clone()); return q; }, turn = (j, q) => { if (!j) return; j.quaternion.copy(base(j)).multiply(q); n++; }, e = a => new T.Quaternion().setFromEuler(new T.Euler(...(a || [0, 0, 0]).map(rad), 'YXZ'));
    turn(J.body, e(p.body)); turn(J.trunk, e(p.trunk)); turn(J.head, e(p.head));
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? 1 : -1, a = p['arm' + s] || {}, l = p['leg' + s] || {}, arm = J['arm' + s];
      if (arm?.reach) {   // a CH arm is led by its hand: the angles say where that is, and which way the elbow points
        const q = swing(a, k), up = V(0, -1, 0).applyQuaternion(q), axis = V(1, 0, 0).applyQuaternion(q), S0 = arm.shoulder.position, el = S0.clone().addScaledVector(up, .32), fore = up.clone().applyAxisAngle(axis, -rad(a.bend || 4)), hand = el.clone().addScaledVector(fore, .3), pole = el.clone().sub(S0.clone().lerp(hand, .5)).normalize(); arm.reach(hand.x, hand.y, hand.z, pole.x, pole.y, pole.z); n++;
      } else { turn(J['shoulder' + s], swing(a, k)); turn(J['elbow' + s], new T.Quaternion().setFromAxisAngle(X, -rad(a.bend))); }
      turn(J['hip' + s], swing(l, k)); turn(J['knee' + s], new T.Quaternion().setFromAxisAngle(X, rad(l.bend))); turn(J['foot' + s], new T.Quaternion().setFromAxisAngle(X, rad(l.foot)));
    }
    return n;
  }
  // How far an object's lowest vertex is above the ground under it. Parts that are only light (sprites, lines, unlit glows) do not count,
  // unless there is nothing else: a mark or a stain is one see-through sheet. sheet: measure those, and between their corners too,
  // where the ground may rise through them.
  const pt = V(), pa = V(), pb = V(), pc = V(), see = m => !!m.material && [].concat(m.material).every(a => a.transparent && !a.depthWrite);
  function lowest(object, heightAt, sheet) {
    object.updateWorldMatrix(true, true); let low = Infinity; const at = p => { const d = p.y - heightAt(p.x, p.z); if (d < low) low = d; };
    object.traverse(m => {
      const g = m.geometry, P = m.isMesh && g?.attributes.position; if (!P || m.userData.batch || see(m) !== sheet) return; for (let q = m; q && q !== object.parent; q = q.parent) if (!q.visible) return;
      const n = Math.min(P.count, g.drawRange.count), step = Math.max(1, Math.floor(n / 4000)); for (let i = 0; i < n; i += step) { if (m.isSkinnedMesh && m.boneTransform) m.boneTransform(i, pt); else pt.fromBufferAttribute(P, i); at(pt.applyMatrix4(m.matrixWorld)); }
      const I = g.index, c = I ? I.count : P.count; if (!sheet || c > 600) return;
      for (let i = 0; i + 2 < c; i += 3) { [pa, pb, pc].forEach((v, k) => v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)); for (let a = 0; a <= 8; a++) for (let b = 0; a + b <= 8; b++) at(pt.copy(pa).multiplyScalar(a / 8).addScaledVector(pb, b / 8).addScaledVector(pc, (8 - a - b) / 8)); }
    }); return low;
  }
  const clearance = (object, heightAt) => { const d = lowest(object, heightAt, false); return isFinite(d) ? d : lowest(object, heightAt, true); };
  function place(F, what, o) {
    const p = { at: [0, 0], face: 0, scale: 1, tilt: 0, ...o }; let object = what;
    if (typeof what === 'string') { if (!window.CH) throw new Error('FOREST.place: core/characters.js is not loaded'); object = CH.figure(F.S, what, p.at[0], p.at[1], p.options || {}); if (!object.isObject3D) object = object.group; } else if (!object?.isObject3D) throw new TypeError('FOREST.place: an Object3D or a key of CH'); else if (!object.parent) F.S.add(object);
    const size = object.scale.clone(), first = object.quaternion.clone(), flat = !isFinite(lowest(object, F.heightAt, false)) && isFinite(lowest(object, F.heightAt, true)), h = { object, flat };
    const put = () => {
      const [x, z] = p.at, ry = Array.isArray(p.face) ? Math.atan2(p.face[0] - x, p.face[1] - z) : p.face; if (p.pose) h.posed = applyPose(object, p.pose);
      object.scale.copy(size).multiplyScalar(p.scale); const n = F.normalAt(x, z, flat ? 1 : .6).lerp(UP, 1 - clamp(o?.tilt == null && flat ? 1 : p.tilt)).normalize(); object.quaternion.setFromUnitVectors(UP, n).multiply(new T.Quaternion().setFromAxisAngle(UP, ry)); if (typeof what !== 'string') object.quaternion.multiply(first); object.position.set(x, F.heightAt(x, z) + 3, z);
      const low = clearance(object, F.heightAt), lift = p.lift ?? LIFT[p.pose] ?? 0; if (isFinite(low)) object.position.y += lift - low + (flat ? .02 : lift ? 0 : -.02); else object.position.y = F.heightAt(x, z) + lift; object.updateWorldMatrix(true, true); window.NYC?.redraw?.();
    };
    h.set = q => { Object.assign(p, q); put(); return h; }; h.again = put; h.gap = () => clearance(object, F.heightAt); h.dispose = () => { object.parent?.remove(object); const i = F.placed.indexOf(h); if (i >= 0) F.placed.splice(i, 1); }; put(); F.placed.push(h); return h;
  }
  return { build, DEFAULTS, POSES, applyPose, clearance, jointsOf };
})();
