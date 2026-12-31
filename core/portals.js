// 616 | Openings between worlds: round views in the air, each showing another place, alone or stacked in a line; the air bent
// round them; and things that leave the ground where weight fails. For any scene. Load after look.js and lib.js; a scene lists
// 'core/portals.js' before its own file in NEED (engine.js). First used by scenes/greenwich-event.js; dev/greenwich.html shows it.
//
//   const p = PORTALS.open(S, { x, y, z, dir: [0, 0, 1], radius: 3, open: 1, view: 'waste' });
//   const a = PORTALS.align(S, { at: [x, y, z], dir: [0, 1, 0], list: [{ along: 0, radius: 60, view: 'green' }, { along: 90, ... }] });
//   const l = PORTALS.lens(S, { x, y, z, size: [40, 200], strength: 1 });
//   const d = PORTALS.adrift(S, { geo, mat, n: 80, area: [x, z, r], top: 60, amount: 1 });
//
// An opening
//   x, y, z     its middle, metres           dir   the way it faces (or ry, a turn about the vertical)     roll  a turn in its own plane
//   radius      metres, fully open           open  0 shut (nothing is drawn) to 1; a number, or a function of the scene's time
//   view        what is seen through it: a name in PORTALS.VIEWS, or a view of your own (below)
//   far         how far off that place lies, in radii (3): the more, the less it moves as the camera does
//   level       true: the other place is seen from standing height, with its horizon and sky. false: from above, as in the sky over Greenwich
//   edge        { width .1, rough .5, wisps .6, col, glow } the ring of torn cloud: its breadth in radii, how uneven, how far it frays
//   film        0 to 1: a clear skin stretched over the opening, creased and shining      push [x, y, depth]  where, in radii, someone presses it
//   bend        0 to 2 or so: how strongly it bends the picture round it (0 none)
//   air         0 to 1: how much of the scene's own haze lies in front of it              light  strength of a lamp in its middle (0 none)
//   seed, flow (how fast its edge turns, 1)
// What comes back: { group, set({ ...any of these }), at(t) }. set() is free, except view, level and light, which are fixed when it is made.
//
// A line of them (align): at and dir give the line; every entry of list is an opening with { along, side, up } in metres from it
//   instead of x, y, z. It faces back down the line unless it has a dir of its own. face: [x, y, z] turns them all to that point.
//   Returns { list, set(o), at(t) }; set({ open: .5 }) goes to them all.
//
// A view of your own: { ground, sky, haze, glsl }. glsl is the body of vec3 land(vec2 q, float t): the colour of the far ground at q
//   (radii), where nz(q) gives four tiling noises from 0 to 1 (two of cloud, one of ridges, one fine) and relief(q, k) a lit slope.
//
// Bent air (lens): x, y, z its middle; size [half width, half height]; strength 0 (nothing drawn) up to about 2; swirl; ripple (heat-like
//   shimmer); only what lies behind it is bent. Like all of LOOK.warp it is left out on phones and in the lightest looks.
//
// Things without weight (adrift): geo, mat (one of each: an InstancedMesh), n; area [x, z, r] or list [[x, z, size], ...] where they
//   lay; floor(x, z) the ground there; size [least, most]; top how high the highest goes; amount 0 (all on the ground) to 1; to [x, z]
//   and gather 0 to 1 draw them in toward a point as they climb; turn; tint [colours]; seed. PORTALS.drift(o) gives the same motion as
//   matrices, to move anything else by: d.at(i, t, amount, out).
//
// Everything is worked out from t and a seed, so a still (engine.js freeze) is always the same and ?still=0 runs it.
window.PORTALS = (() => {
  'use strict';
  const T = THREE, { rng, shared } = K, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp;
  const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, keep = o => { o.userData.keep = o.userData.noContact = true; return o; };

  // ---------- one small tiling picture of noise: two clouds, ridges, and a fine grain
  let tile = null;
  function noise() {
    if (tile) return tile; const N = 256, R = rng(5151), d = new Uint8Array(N * N * 4), f = t => t * t * (3 - 2 * t);
    const lat = p => { const a = new Float32Array(p * p); for (let i = 0; i < a.length; i++) a[i] = R(); return (x, y) => { x *= p; y *= p; const i = Math.floor(x), j = Math.floor(y), u = f(x - i), v = f(y - j), g = (m, n) => a[(n % p) * p + m % p]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }; };
    const oct = () => [4, 8, 16, 32, 64].map(lat), A = oct(), B = oct(), C = oct(), D = lat(128), W = [.46, .26, .15, .08, .05];
    for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) { const x = i / N, y = j / N; let a = 0, b = 0, c = 0; for (let k = 0; k < 5; k++) { a += A[k](x, y) * W[k]; b += B[k](x, y) * W[k]; c += (1 - Math.abs(C[k](x, y) * 2 - 1)) * W[k]; }
      d[o] = clamp((a - .5) * 1.7 + .5, 0, 1) * 255; d[o + 1] = clamp((b - .5) * 1.7 + .5, 0, 1) * 255; d[o + 2] = clamp(c, 0, 1) * 255; d[o + 3] = D(x, y) * 255; }
    tile = new T.DataTexture(d, N, N, T.RGBAFormat); tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.magFilter = T.LinearFilter; tile.minFilter = T.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.anisotropy = 8; tile.needsUpdate = true; return shared(tile);
  }

  // ---------- other places: simple country under a sky, in colour alone
  const VIEWS = {
    // green country from above: woods and pasture on rough ground, bare brown outcrops
    green: { sky: ['#7f94a0', '#c4ccc8'], haze: ['#a9b39c', .16], glsl: `
      vec4 a = nz(q * .13), b = nz(q * .41 + a.xy * .09), c = nz(q * 1.3 + b.xy * .05), d = nz(q * 4.1); float hill = relief(q * .13, 1.5) * .34 + relief(q * .41 + a.xy * .09, 1.3) * .36 + relief(q * 1.3, 1.) * .3, high = a.b * .5 + b.b * .35 + c.b * .15;
      vec3 g = mix(vec3(.082, .098, .034), vec3(.148, .162, .058), smoothstep(.34, .7, a.g * .5 + b.r * .5)) * (.78 + .44 * c.r); g = mix(g, vec3(.036, .05, .026), smoothstep(.56, .4, high) * .62); float rock = smoothstep(.735, .79, b.b * .6 + c.b * .4) * smoothstep(.45, .6, a.g);
      g = mix(g, vec3(.15, .102, .062) * (.45 + 1.1 * d.r), rock * .85); return g * (.3 + 1.4 * hill) * (.82 + .36 * d.a);` },
    // running fire between black crusts
    fire: { sky: ['#4a0f06', '#e0641c'], haze: ['#ff7a24', .1], glsl: `
      vec4 a = nz(q * .3 + vec2(0., t * .006)), b = nz(q * .8 + a.rg * .5 - vec2(t * .01, 0.)), c = nz(q * 2.3 + b.gr * .3); float f = clamp(b.b * .62 + a.r * .5 + c.b * .28 - .4, 0., 1.);
      f = smoothstep(.16, .8, f); vec3 h = mix(vec3(.05, .006, .003), vec3(1.05, .11, .012), smoothstep(0., .5, f)); h = mix(h, vec3(2.3, .8, .1), smoothstep(.45, .85, f)); return h + vec3(2.2, 1.5, .5) * smoothstep(.84, 1., f);` },
    // blue mountains under snow
    ice: { sky: ['#1d3f63', '#8fb4cc'], haze: ['#5f8fb4', .14], glsl: `
      vec4 a = nz(q * .24), b = nz(q * .7 + a.gr * .12), c = nz(q * 2.6); float h = a.b * .6 + b.b * .4, l = relief(q * .24, 1.5) * .55 + relief(q * .7, 1.1) * .45;
      vec3 g = mix(vec3(.02, .07, .14), vec3(.3, .5, .66), smoothstep(.3, .72, l)); g = mix(g, vec3(.62, .78, .9) * (.35 + l), smoothstep(.62, .82, h) * .75); return g * (.72 + .5 * c.r);` },
    // country by night: brown dark, with lights in lines and clusters
    night: { sky: ['#0b0c12', '#2a2320'], haze: ['#4b463e', .16], glsl: `
      vec4 a = nz(q * .28), b = nz(q * .9 + a.rg * .2); float l = relief(q * .5, 1.2); vec3 g = vec3(.06, .05, .04) * (.4 + a.r) * (.5 + l);
      float road = smoothstep(.93, .985, b.b), town = smoothstep(.6, .78, a.g); vec2 cel = floor(q * 26.), fr = fract(q * 26.) - .5; vec4 k = nz((cel + .5) / 64. * 1.37); float on = step(.55, k.a) * smoothstep(.34, .06, length(fr));
      return g + vec3(1.5, .72, .2) * (on * town * (.4 + 1.2 * k.r) + road * (.25 + on));` },
    // a dead grey plain under a low dark sky
    waste: { sky: ['#1b1c1f', '#8b8378'], haze: ['#6f685e', .2], glsl: `
      vec4 a = nz(q * .2), b = nz(q * .75 + a.rg * .1), c = nz(q * 3.1); float l = relief(q * .3, 1.3) * .5 + relief(q * 1.3, .9) * .5; vec3 g = mix(vec3(.045, .042, .04), vec3(.17, .15, .13), smoothstep(.25, .8, l)); return g * (.55 + .6 * a.r) * (.7 + .6 * c.a);` },
    // cloud tops, for a view that should name no place
    cloud: { sky: ['#6b8fb0', '#dfe6ea'], haze: ['#c9d3da', .2], glsl: `
      vec4 a = nz(q * .2 + t * .001), b = nz(q * .6 + a.rg * .3); float l = relief(q * .2 + a.rg * .1, 1.2) * .6 + relief(q * .7, .8) * .4; return mix(vec3(.3, .38, .46), vec3(.92, .93, .93), smoothstep(.3, .75, l * .7 + b.r * .4));` },
  };

  const NZ = `uniform sampler2D pN; vec4 nz(vec2 q) { return texture2D(pN, q); } vec4 nzr(vec2 q) { return texture2DLodEXT(pN, q, 0.); }      // nzr: round a ring, where the angle jumps
    float relief(vec2 q, float k) { vec2 e = vec2(.012, 0.); float h = nz(q).b * .7 + nz(q).r * .5, a = nz(q + e.xy).b * .7 + nz(q + e.xy).r * .5 - h, b = nz(q + e.yx).b * .7 + nz(q + e.yx).r * .5 - h; return clamp(.5 + k * (a * 2.4 - b * 3.4), 0., 1.); }`;
  const EXT = 1.62;     // how far past its radius the sheet of an opening reaches, for the wisps
  const VERT = `varying vec2 vP; varying vec3 vE; void main() { vP = position.xy * ${EXT}; vE = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * ${EXT}, 0., 1.); }`;
  const FRAG = (view, level) => `precision highp float; varying vec2 vP; varying vec3 vE; ${NZ}
    uniform float pT, pOpen, pFar, pWide, pRough, pWisp, pGlow, pFilm, pAir, pSeed, pFlow, pHz; uniform vec3 pCol, pHaze, pSky0, pSky1, pHzc, pPush; uniform mat3 pUp;
    vec3 land(vec2 q, float t) { ${view.glsl} }
    // the place itself, along a ray from the point o of the opening
    vec3 beyond(vec2 o, vec3 d) {
      ${level ? `vec3 w = pUp * d; float az = atan(w.x, -w.z), ridge = .012 + .075 * nz(vec2(az * .42 + pSeed, .37)).r + .02 * nz(vec2(az * 1.9 + pSeed, .11)).b;
      if (w.y < -.004) { float s = pFar * .42 / -w.y; vec2 q = o * vec2(1., 0.) + w.xz * s + pSeed * 3.; return mix(land(q * .8, pT), pHzc, 1. - exp(-s * .05)); }
      vec3 c = mix(pSky1, pSky0, smoothstep(0., .55, w.y)); vec4 cl = nz(vec2(az * .5, w.y * 1.6 - .1) + vec2(pT * .0012, 0.)); c *= .72 + .56 * cl.r; float m = smoothstep(ridge + .004, ridge - .004, w.y); return mix(c, mix(pHzc, pSky0, .42) * .72, m);`
      : `float s = pFar / max(-d.z, .16); vec2 q = o + d.xy * s; vec3 c = land(q * 1.9 + pSeed * 3., pT); vec4 m = nz(q * .22 + vec2(pT * .0016, 0.)); return mix(c, pHzc, clamp(pHz + .5 * smoothstep(.55, .85, m.g), 0., 1.));`}
    }
    void main() {
      vec2 p = vP; float r = length(p), a = atan(p.y, p.x), e = pOpen; vec3 E = vE; bool back = E.z < 0.; if (back) E.z = -E.z;
      // the rim: a ring of cloud that turns, torn on both sides
      vec2 ring = vec2(a / 6.2831853, r / max(e, .02)); float spin = pT * .008 * pFlow; vec4 n0 = nzr(vec2(ring.x * 2. + spin + pSeed, .13 + ring.y * .12)), n1 = nzr(vec2(ring.x * 6. - spin * 1.7 + pSeed, ring.y * .5 - pT * .01 * pFlow)), n2 = nz(p * 1.7 / max(e, .1) + vec2(spin * 4., pSeed));
      vec4 n3 = nz(p * 3.6 / max(e, .1) + vec2(pSeed, spin * 3.)), n4 = nz(p * 8.7 / max(e, .1) + n3.xy * .1); float lobe = abs(n3.r - .5) * .9 + abs(n4.g - .5) * .5, R = e * (1. + pRough * ((n0.r - .5) * .2 + (n1.r - .5) * .09 + (lobe - .22) * .16)), s = (r - R) / max(e, .02), w = pWide * (.65 + .7 * n0.g);
      float inn = smoothstep(-w * .25, -w * 1.15, s + (n1.g - .5) * w * .9), ringA = smoothstep(-w * 1.5, -w * .3, s) * smoothstep(w * 1.3 + .02, w * .1, s + (n1.r - .5) * w * 1.1);
      float wisp = pWisp * smoothstep(w + .5 * pWisp, 0., s) * step(0., s) * smoothstep(.42, .85, n1.r * .55 + n2.g * .55 + (.25 - s)) * .75;
      vec3 d = normalize(vec3(p, 0.) - E); vec3 col = vec3(0.); float al = 0.;
      if (inn > .001) {
        vec2 o = p; float shine = 0.;
        // a clear skin: creases that run in from the rim, and the dent of whoever leans on it
        if (pFilm > 0.) { vec2 g = p - pPush.xy; float dent = pPush.z * exp(-dot(g, g) * 5.); vec4 c0 = nz(p * .5 + pSeed), c1 = nzr(vec2(a * .95493 + dent, r * .22 + pT * .004)); vec2 N = -g * dent * 7. + (c0.rg - .5) * .22 + normalize(p + 1e-4) * (c1.b - .62) * .34 * smoothstep(.2, 1., r / e);
          o += N * .16 * pFilm; d = normalize(d + vec3(N * .045 * pFilm, 0.)); vec3 nn = normalize(vec3(N, 1.)); vec3 h = normalize(normalize(vec3(-.35, .8, .5)) - d); shine = pFilm * (pow(max(dot(nn, h), 0.), 46.) * .16 + .1 * pow(1. - max(dot(nn, -d), 0.), 3.) + .05 * smoothstep(.72, .95, c1.b) * smoothstep(.15, .7, r / e)); }
        d.z = min(d.z, -.02); col = beyond(o, normalize(d)) * smoothstep(0., .35, -s + .1); col = mix(col, pCol * .7, .45 * smoothstep(-w * 2.6, -w * .6, s)); col += vec3(.8, .9, 1.) * shine; al = inn;
      }
      float lit = .5 + .5 * (n1.r - .5) + .4 * (n2.r - .4) + .22 * p.y / max(e, .1) + .9 * (lobe - .24);      // heaped like the head of a cloud, dark in its folds
      vec3 rim = pCol * clamp(lit, .16, 1.25) + pGlow * pCol * pow(max(0., 1. - abs(s) / max(w, .01)), 3.);
      float k = max(ringA * .94, wisp); col = mix(col, rim, k / max(k + al * (1. - k), 1e-4)); al = k + al * (1. - k); al *= smoothstep(0., .12, e);
      col = mix(col, pHaze, pAir); if (al < .02) discard; gl_FragColor = vec4(col, al); ${K.OUT} }`;

  // The bent air round it: in its own plane, pushing the picture out from its middle, most at the rim.
  const WARP = { depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor };
  // How freely the picture may be bent here: 0 beside, or drawing on, anything that stands in front of the bent air (it would show twice), and at the picture's own edge.
  const DEEP = `uniform sampler2D tDepth; uniform vec2 wPx, wZ; float past(vec2 p, float d) { return smoothstep(d * .95, d * .985, wZ.x / (wZ.y - texture2D(tDepth, p).x)); }
    vec2 bent(vec2 off, float d, vec4 c4) { vec2 c = gl_FragCoord.xy * wPx, e = wPx * 1.6, q = c4.xy / c4.w * .5 + .5; float k = min(min(past(c + e, d), past(c - e, d)), min(past(c + vec2(e.x, -e.y), d), past(c + vec2(-e.x, e.y), d)));
      k = min(k, min(min(past(c + off * .5, d), past(c + off, d)), min(past(c + off * 1.5, d), past(c + off * 2.2, d)))); vec2 m = min(q, 1. - q); return clamp(q + off * k * smoothstep(0., .05, min(m.x, m.y)), .002, .998) - q; }`;
  const sheet = () => new T.PlaneGeometry(2, 2);
  const onlyWhileThere = (mesh, group, on) => { mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.onBeforeRender = () => { mesh.matrixWorld.copy(group.matrixWorld); let v = !!group.parent; for (let p = group; p; p = p.parent) v = v && p.visible; mesh.material.uniforms.pBend.value = v ? on() : 0; }; };
  function halo(S, group, U, st) {
    if (!window.LOOK?.warp) return null; const REACH = 1.42;
    const m = K.mat.shader({ ...WARP, side: T.DoubleSide, uniforms: { pN: U.pN, pT: U.pT, pOpen: U.pOpen, pSeed: U.pSeed, pBend: { value: 0 }, tDepth: { value: null }, wPx: { value: new T.Vector2() }, wZ: { value: new T.Vector2() } },
      vertexShader: `varying vec2 vP; varying vec4 vC, vM; varying float vZ; void main() { vP = position.xy * ${REACH}; vec4 mv = modelViewMatrix * vec4(vP, 0., 1.); vZ = -mv.z; gl_Position = vC = projectionMatrix * mv; vM = projectionMatrix * modelViewMatrix[3]; }`,
      fragmentShader: `${NZ} varying vec2 vP; varying vec4 vC, vM; varying float vZ; uniform float pT, pOpen, pSeed, pBend; ${DEEP}
      void main() { float e = max(pOpen, .02), r = length(vP) / e, z = wZ.x / (wZ.y - texture2D(tDepth, gl_FragCoord.xy * wPx).x); if (r < 1. || vM.w <= 0.) discard;
        float k = smoothstep(1., 1.22, r) * pow(max(0., 1. - (r - 1.) / .4), 1.3); vec4 n = nz(vP * .35 + vec2(pSeed, pT * .01)); k *= .75 + .7 * (n.r - .3); k *= smoothstep(vZ * .94, vZ * .985, z);
        vec2 off = (vC.xy / vC.w - vM.xy / vM.w) * .5 * k * pBend * .2 * smoothstep(0., .2, pOpen); gl_FragColor = vec4(bent(off, vZ, vC), 0., 0.); }` });
    m.name = 'Portal lens'; const h = new T.Mesh(sheet(), m); h.name = 'Bent air'; onlyWhileThere(h, group, () => st.bend); LOOK.warp(S, h); return h;
  }

  function open(S, o = {}) {
    const view = typeof o.view === 'object' && o.view ? { ...VIEWS.waste, ...o.view } : VIEWS[o.view || 'waste']; if (!view) { console.error('PORTALS: no view called ' + o.view + '; there are ' + Object.keys(VIEWS).join(', ')); return null; }
    const st = { x: 0, y: 0, z: 0, radius: 3, open: 1, far: 3, film: 0, bend: 1, air: 0, light: 0, seed: 1, flow: 1, roll: 0, push: [0, 0, 0], edge: {}, ...o }, u = v => ({ value: v }), C = c => new T.Color(c);
    const U = { pN: u(noise()), pT: u(0), pOpen: u(1), pFar: u(3), pWide: u(.1), pRough: u(.5), pWisp: u(.6), pGlow: u(0), pFilm: u(0), pAir: u(0), pSeed: u(0), pFlow: u(1), pHz: u(view.haze[1]), pCol: u(C('#dfe8ee')), pHaze: u(C('#b9c2c8')), pSky0: u(C(view.sky[0])), pSky1: u(C(view.sky[1])), pHzc: u(C(view.haze[0])), pPush: u(V()), pUp: u(new T.Matrix3()) };
    const g = keep(new T.Group()), m = K.mat.shader({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG(view, !!st.level), transparent: true, depthWrite: true, side: T.DoubleSide }), q = keep(new T.Mesh(sheet(), m)); m.name = 'Portal'; q.name = 'Portal'; q.frustumCulled = true; q.renderOrder = o.order ?? 2; g.name = 'Portal'; g.add(q); S.add(g);
    const lamp = st.light > 0 ? K.lamp('magic', C(o.lightCol || view.sky[1]), 0, 0, 1.8) : null; if (lamp) g.add(lamp); const bent = halo(S, g, U, st);
    const h = { group: g, state: st, time: 0,
      set(n = {}) {
        const edge = { ...st.edge, ...(n.edge || {}) }; Object.assign(st, n); st.edge = edge; g.position.set(st.x, st.y, st.z);
        const f = st.dir ? V(...st.dir).normalize() : V(Math.sin(st.ry || 0), 0, Math.cos(st.ry || 0)), up = Math.abs(f.y) > .97 ? V(0, 0, -1) : V(0, 1, 0), X = up.clone().cross(f).normalize(), Y = f.clone().cross(X); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, f)).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), st.roll)); g.scale.setScalar(st.radius);
        // the far country stands upright whatever way the opening leans
        const e = new T.Euler().setFromQuaternion(g.quaternion, 'YXZ'); U.pUp.value.setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(e.x, 0, e.z, 'YXZ')));
        U.pFar.value = st.far; U.pWide.value = edge.width ?? .1; U.pRough.value = edge.rough ?? .5; U.pWisp.value = edge.wisps ?? .6; U.pGlow.value = edge.glow ?? 0; if (edge.col) U.pCol.value.set(edge.col); U.pFilm.value = st.film; U.pPush.value.set(...st.push); U.pSeed.value = st.seed * .37 % 1; U.pFlow.value = st.flow; return h.at(h.time); },
      at(t) {
        h.time = t; U.pT.value = t + st.seed * 11; const k = clamp(typeof st.open === 'function' ? st.open(t) : st.open, 0, 1); U.pOpen.value = k; g.visible = k > .004; U.pAir.value = st.air; if (S.scene?.fog) U.pHaze.value.copy(S.scene.fog.color);
        if (lamp) { lamp.intensity = st.light * k; lamp.distance = st.radius * 7; lamp.position.set(0, 0, .35); } if (bent) bent.visible = g.visible && st.bend > 0; return h; } };
    h.set(); S.up(t => h.at(t)); return h;
  }

  function align(S, o = {}) {
    const d = V(...(o.dir || [0, 1, 0])).normalize(), at = V(...(o.at || [0, 0, 0])), up = Math.abs(d.y) > .97 ? V(0, 0, -1) : V(0, 1, 0), X = up.clone().cross(d).normalize(), Y = d.clone().cross(X), list = [];
    const { at: _a, dir: _d, list: L = [], face, ...all } = o;
    L.forEach((e, i) => { const { along = 0, side = 0, up: high = 0, ...own } = e, p = at.clone().addScaledVector(d, along).addScaledVector(X, side).addScaledVector(Y, high), f = own.dir || (face ? V(...face).sub(p).toArray() : d.clone().negate().toArray()); const q = open(S, { seed: i * 3 + 1, order: L.length - i + 2, ...all, ...own, x: p.x, y: p.y, z: p.z, dir: f, edge: { ...(all.edge || {}), ...(own.edge || {}) } }); if (q) list.push(q); });
    return { list, set(n) { for (const p of list) p.set(n); return this; }, at(t) { for (const p of list) p.at(t); return this; } };
  }

  // ---------- bent air by itself: a tall or a round patch that faces the camera
  function lens(S, o = {}) {
    const st = { x: 0, y: 0, z: 0, size: [10, 10], strength: 1, swirl: 0, ripple: .5, ...o }, u = v => ({ value: v }), g = keep(new T.Group()); g.name = 'Lens'; S.add(g); let mesh = null; const U = { pN: u(noise()), pT: u(0), pBend: u(0), pS: u(new T.Vector4()), tDepth: u(null), wPx: u(new T.Vector2()), wZ: u(new T.Vector2()) };
    if (window.LOOK?.warp) {
      const m = K.mat.shader({ ...WARP, uniforms: U, vertexShader: `uniform vec4 pS; varying vec2 vP; varying vec4 vC, vM; varying float vZ; void main() { vP = position.xy; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.), up = viewMatrix * vec4(0., 1., 0., 0.); vec2 y = normalize(up.xy + vec2(0., 1e-4)), x = vec2(y.y, -y.x); vec4 mv = c; mv.xyz += vec3(x, 0.) * position.x * pS.x + up.xyz * position.y * pS.y; vZ = -mv.z; gl_Position = vC = projectionMatrix * mv; vM = projectionMatrix * vec4(c.xyz + up.xyz * position.y * pS.y * .75, 1.); }`,
        fragmentShader: `${NZ} uniform vec4 pS; uniform float pT, pBend; ${DEEP} varying vec2 vP; varying vec4 vC, vM; varying float vZ;
        void main() { float r = length(vP), z = wZ.x / (wZ.y - texture2D(tDepth, gl_FragCoord.xy * wPx).x), k = pow(max(0., 1. - r), 1.6) * smoothstep(0., .4, r + .08) * smoothstep(vZ * .97, vZ * 1.03, z); if (vM.w <= 0. || k <= 0.) discard;
          vec2 d = vM.xy / vM.w - vC.xy / vC.w, q = vP * vec2(pS.x / max(pS.x, pS.y), pS.y / max(pS.x, pS.y)); vec4 n = nz(q * .9 + vec2(0., -pT * .012)), n2 = nz(q * 2.7 + vec2(.4, -pT * .03)); vec2 rp = (vec2(n.r + .5 * n2.g, n.g + .5 * n2.r) - .75);
          vec2 off = (d * -.16 + vec2(-d.y, d.x) * pS.z * .3 + rp * pS.w * .05) * k * pBend; gl_FragColor = vec4(bent(off, vZ, vC), 0., 0.); }` });
      m.name = 'Lens'; mesh = new T.Mesh(sheet(), m); mesh.name = 'Lens'; onlyWhileThere(mesh, g, () => st.strength); LOOK.warp(S, mesh);
    }
    const h = { group: g, state: st, set(n = {}) { Object.assign(st, n); g.position.set(st.x, st.y, st.z); g.updateMatrixWorld(true); U.pS.value.set(st.size[0], st.size[1], st.swirl, st.ripple); if (mesh) mesh.visible = st.strength > 0; return h; }, at(t) { U.pT.value = t; return h; } };
    h.set(); S.up(t => h.at(t)); return h;
  }

  // ---------- without weight: every piece has a place where it lay, and a height it is on its way to
  function drift(o = {}) {
    const R = rng(o.seed || 9), n = o.list ? o.list.length : o.n || 40, [ax, az, ar] = o.area || [0, 0, 10], [s0, s1] = o.size || [.3, 1.2], floor = o.floor || (() => 0), top = o.top ?? 20, P = [], e = new T.Euler(), q = new T.Quaternion(), p = V(), s = V();
    for (let i = 0; i < n; i++) { const L = o.list && o.list[i], a = R() * 2 * PI, r = ar * Math.sqrt(R()), x = L ? L[0] : ax + Math.cos(a) * r, z = L ? L[1] : az + Math.sin(a) * r, big = R(), size = L ? L[2] || 1 : s0 + (s1 - s0) * big ** 2.4, h = R(); P.push({ x, z, y: floor(x, z), size, h: h ** (o.spread ?? 1.6), w: [.75 + .5 * R(), .75 + .5 * R(), .75 + .5 * R()], r: [R() * 6, R() * 6, R() * 6], v: [(R() - .5) * .5, (R() - .5) * .5, (R() - .5) * .5], ph: R() * 6 }); }
    // a piece does not leave at once: the higher it is bound, the later the ones round it follow
    const at = (i, t, amount = 1, out = new T.Matrix4()) => { const b = P[i], k = clamp(amount * 1.25 - .25 * (1 - b.h), 0, 1) * clamp(amount * 4, 0, 1), up = k * (.6 + b.h * top) + k * Math.sin(t * .5 + b.ph) * Math.min(.5, .04 * top) * b.h, g = (o.gather ?? 0) * ss(0, 1, up / Math.max(top, .01)), to = o.to || [ax, az], sw = (o.turn ?? .3) * k * b.h * 1.4 + t * .02 * k;
      let dx = lerp(b.x, to[0], g) - to[0], dz = lerp(b.z, to[1], g) - to[1]; const c = Math.cos(sw), w = Math.sin(sw); p.set(to[0] + dx * c - dz * w, b.y + up + (o.sink ?? 0) * (1 - k) * b.size, to[1] + dx * w + dz * c);
      const f = Math.min(1, k * 3); e.set((o.flat ? 0 : b.r[0]) + f * (b.r[0] * (o.flat ? 1 : 0) + b.v[0] * t), b.r[1] + f * b.v[1] * t, (o.flat ? 0 : b.r[2]) + f * (b.r[2] * (o.flat ? 1 : 0) + b.v[2] * t)); return out.compose(p, q.setFromEuler(e), s.set(b.w[0], b.w[1], b.w[2]).multiplyScalar(b.size)); };
    return { n, pieces: P, at };
  }
  function adrift(S, o = {}) {
    const d = drift(o), m = keep(new T.InstancedMesh(o.geo, o.mat, d.n)), M = new T.Matrix4(), st = { amount: o.amount ?? 1 }, R = rng((o.seed || 9) + 77); m.name = o.name || 'Adrift'; m.castShadow = o.cast !== false; m.receiveShadow = true; m.frustumCulled = false;
    if (o.tint) for (let i = 0; i < d.n; i++) m.setColorAt(i, new T.Color(o.tint[Math.floor(R() * o.tint.length)]).multiplyScalar(.75 + .5 * R())); S.add(m);
    const h = { mesh: m, state: st, time: 0, at(t) { h.time = t; for (let i = 0; i < d.n; i++) m.setMatrixAt(i, d.at(i, t, st.amount, M)); m.instanceMatrix.needsUpdate = true; return h; }, set(n) { Object.assign(st, n); return h.at(h.time); } };
    h.at(0); S.up(t => h.at(t)); return h;
  }
  // A rough lump, for stone, earth or turf: round, cut flat on some sides. flat < 1 makes a sod or a slab of it.
  function lump(seed = 1, flat = 1, detail = 1) {
    const g = new T.IcosahedronGeometry(.5, detail), p = g.attributes.position, R = rng(seed * 131 + 7), cut = Array.from({ length: 7 }, () => [V(R() - .5, R() - .5, R() - .5).normalize(), .26 + .16 * R()]), v = V(), h = (a, b, c) => { const n = Math.sin(a * 12.99 + b * 78.23 + c * 37.72 + seed) * 43758.55; return n - Math.floor(n); };
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(.82 + .34 * h(+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3))); for (const [n, d] of cut) { const e = v.dot(n) - d; if (e > 0) v.addScaledVector(n, -e); } p.setXYZ(i, v.x, v.y * flat, v.z); }
    g.computeVertexNormals(); return g;
  }
  return { VIEWS, open, align, lens, drift, adrift, lump, noise };
})();
