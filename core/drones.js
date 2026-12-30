// 616 | A swarm of armed projector drones: the machine Mysterio's illusions are made with in Spider-Man: Far From Home (2019).
// Nothing here belongs to one scene. Load after lib.js; an event scene lists 'core/drones.js' before its own file in NEED (engine.js).
// The pictures the drones throw are core/drones-hologram.js. dev/towerbridge.html shows both.
//
//   const w = DRONES.swarm(S, { count: 400, seed: 3, formation: { type: 'sphere', r: 20 }, at: [0, 40, 0], ... })
//     formation   how they stand to each other, in metres, about the middle of the swarm:
//                   { type: 'sphere', r, fill }          on a ball (fill 0), or all through it (1)
//                   { type: 'wall', w, h, d }            rows and columns, w wide, h high, d deep
//                   { type: 'ring', r, rows, gap }       rows of rings, gap apart, lying flat (turn stands them up)
//                   { type: 'stream', width }            one behind another along the path, up to width from its middle
//                   { type: 'loose', size: [x, y, z] }   no order, but none too near another
//                   { type: 'points', at: [[x, y, z], ...] }   places of your own; DRONES.within(mesh, n) makes a list from a model
//     at, turn    where the middle is, and how the formation is turned (radians x, y, z)
//     path        { points: [[x, y, z], ...], speed, loop, start }   what the middle flies along instead, m/s; start: metres already flown
//     keep        (x, y, z) => false where none of a loose swarm may stand (walls, a bridge); the others go where they are told
//     spacing     metres between one and the next in a stream; the least distance between two in a loose swarm
//     follow      true: the formation turns with the path
//     face        'path' (default with a path), 'out', 'in', a point [x, y, z], or an angle
//     drift       how far each wanders from its place, metres (.4)          bank  how far they lean into a turn (1)
//     scale       1 is 1.5 m from pod to pod, judged from the film            lights  0 to 1
//     fire        { share, at: [[x, y, z], ...], spread, kind: 'tracer' | 'laser', rate, burst, sound }   share of them shooting, at what,
//                 how far off, bursts a second, and how much of the time one lasts
//     damage      { hurt, down, over, floor }   hurt: share flying on, scorched, listing and trailing smoke; down: share shot down in the last
//                 `over` seconds and falling to floor (a height, or a function of x and z)
//     dead        a list of numbers of drones that are shot down whatever the share is
//     eyes        [[x, y, z], ...] where they are looked at from: near those they are drawn in full
//     clock       t => seconds: the swarm's own clock (default: the scene's)
//   w.at(t)                 everything at that second. All of it is worked out from t and the seed alone
//   w.pos(i, t, out)        where one is           w.state(i, t)  'fly' | 'hurt' | 'down'
//   w.set({ fire, damage, lights, drift, bank })    new settings, at once
//   w.group, w.count
//
//   DRONES.model(level)     the drone by itself: a geometry (0 full, 1, 2 for far away), facing +z; DRONES.material() goes with it
//   DRONES.clouds(S, list, o)    smoke, fire and dust, lit by the scene's own light: [{ p, r, shade, heat, alpha, v }] or columns
//   DRONES.streaks(S, n)    bright lines drawn end to end: tracers, sparks, arcs
window.DRONES = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, sqrt, floor, min, max, abs, hypot, pow } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rng = s => K.rng(s);
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, frac = x => x - floor(x);
  const lite = () => !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full');
  const own = (S, ...a) => { for (const x of a) S.own?.(x); };

  // ------------------------------------------------------------------ the machine
  // A pale armoured shell that narrows to a chin, with a slot of sensors in its face; a slab of a pod on each side with a dark intake and a
  // red strip; short launch tubes between them, two clusters of six barrels on each side, and a heavy three-barrelled gun slung under
  // each arm; projector lenses under the chin. Metres, 1.5 across. Every point carries [roughness, metalness, light].
  const SHELL = '#c6cbcd', DARK = '#3a3f44', STEEL = '#7b8288', BLACK = '#0d0f10';
  class Part {
    constructor() { this.p = []; this.c = []; this.s = []; this.sm = []; this.k = [1, 1, 1]; this.f = [.4, .3, 0]; this.soft = 0; }
    use(col, rough = .4, metal = .3, light = 0) { const c = new T.Color(col); this.k = [c.r, c.g, c.b]; this.f = [rough, metal, light]; return this; }
    tri(a, b, c) { for (const q of [a, b, c]) { this.p.push(...q); this.c.push(...this.k); this.s.push(...this.f); this.sm.push(this.soft); } }
    quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
    // the same outline (counter-clockwise from the front) drawn at each z, front first: [z, scale x, scale y, move y]
    loft(o, zs, mid = [0, 0]) {
      const R = zs.map(([z, a, b = a, dy = 0]) => o.map(([x, y]) => [mid[0] + (x - mid[0]) * a, mid[1] + (y - mid[1]) * b + dy, z])), n = o.length;
      for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.quad(R[j][i], R[j + 1][i], R[j + 1][k], R[j][k]); }
      const cap = (r, back) => { const m = [0, 0, r[0][2]]; for (const q of r) { m[0] += q[0] / n; m[1] += q[1] / n; } for (let i = 0; i < n; i++) { const k = (i + 1) % n; back ? this.tri(m, r[k], r[i]) : this.tri(m, r[i], r[k]); } };
      cap(R[0]); cap(R[R.length - 1], true); return this;
    }
    box(x0, y0, z0, x1, y1, z1) { return this.loft([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [[z1, 1], [z0, 1]]); }
    tube(a, b, r, n, r2 = r) {
      const A = V(...a), d = V(...b).sub(A), l = d.length(); d.normalize(); const u = abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0).cross(d).normalize(), v = d.clone().cross(u), P = (k, t, q) => A.clone().addScaledVector(d, k * l).addScaledVector(u, cos(t) * q).addScaledVector(v, sin(t) * q).toArray();
      for (let i = 0; i < n; i++) { const s = i / n * 2 * PI, t = (i + 1) / n * 2 * PI; this.quad(P(0, s, r), P(0, t, r), P(1, t, r2), P(1, s, r2)); this.tri(P(1, 0, 0), P(1, s, r2), P(1, t, r2)); this.tri(P(0, 0, 0), P(0, t, r), P(0, s, r)); } return this;
    }
    disc(x, y, z, r, n) { for (let i = 0; i < n; i++) { const s = i / n * 2 * PI, t = (i + 1) / n * 2 * PI; this.tri([x, y, z], [x + cos(s) * r, y + sin(s) * r, z], [x + cos(t) * r, y + sin(t) * r, z]); } return this; }
    geo() {
      const g = new T.BufferGeometry(), n = this.p.length / 3, N = new Float32Array(n * 3), at = new Map(), F = [], a = V(), b = V(), c = V();
      for (let i = 0; i < n; i += 3) { a.fromArray(this.p, i * 3); b.fromArray(this.p, i * 3 + 3); c.fromArray(this.p, i * 3 + 6); const q = b.sub(a).cross(c.sub(a)); F.push(q.clone()); q.normalize(); for (let j = 0; j < 3; j++) { const k = this.p.slice((i + j) * 3, (i + j) * 3 + 3).map(v => v.toFixed(3)).join() + this.soft; (at.get(k) || at.set(k, []).get(k)).push(i / 3); } }
      for (let i = 0; i < n; i++) { const f = F[i / 3 | 0], m = f.clone().normalize(); if (this.sm[i]) { const k = this.p.slice(i * 3, i * 3 + 3).map(v => v.toFixed(3)).join() + this.soft, s = V(); for (const j of at.get(k) || []) if (F[j].clone().normalize().dot(m) > this.sm[i]) s.add(F[j]); if (s.lengthSq() > 0) m.copy(s).normalize(); } m.toArray(N, i * 3); }
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aSurf', new T.Float32BufferAttribute(this.s, 3)); g.computeBoundingSphere(); return g;
    }
  }
  const mirror = o => [...o, ...o.slice().reverse().filter(([x]) => x > 1e-6).map(([x, y]) => [-x, y])];
  function build(level) {
    const m = new Part(), hi = level === 0, mid = level === 1, n = hi ? 12 : mid ? 6 : 4;
    // right side of the shell's outline, from the chin up; mirrored it runs counter-clockwise
    const half = level < 2 ? [[0, -.25], [.045, -.24], [.12, -.13], [.175, -.02], [.225, .11], [.355, .165], [.372, .225], [.3, .288], [.16, .342], [0, .36]] : [[0, -.25], [.17, 0], [.37, .2], [.16, .34]];
    m.soft = level < 2 ? .55 : 0; m.use(SHELL, .34, .28); m.loft(mirror(half), hi ? [[.36, .8, .82, .02], [.33, .93, .94, .01], [.2, 1], [-.2, 1], [-.42, .9, .84, .03], [-.58, .62, .5, .06]] : [[.34, .88], [.1, 1], [-.36, .92], [-.56, .6, .5, .06]], [0, .08]); m.soft = 0;
    for (const s of [-1, 1]) {
      const X = o => s > 0 ? o : o.map(([x, y]) => [-x, y]).reverse(), P = (x, y, z) => [s * x, y, z];
      // the pod
      m.use(SHELL, .3, .3); m.loft(X([[.415, -.05], [.51, -.06], [.535, -.125], [.62, -.138], [.7, -.1], [.75, .01], [.755, .185], [.735, .225], [.6, .245], [.4, .228]]), hi ? [[.33, .9, .88], [.29, 1], [-.22, 1], [-.32, .8, .82]] : [[.31, .95], [-.3, .88]], [s * .58, .06]);
      if (level < 2) { m.use(BLACK, .25, .4); const z = .334, w = X([[.665, .005], [.71, .02], [.715, .15], [.655, .16]]); m.quad(...w.map(([x, y]) => [x, y, z])); m.use('#ff1a20', .5, 0, 1.5); m.quad(...X([[.445, -.012], [.545, -.012], [.545, .012], [.44, .012]]).map(([x, y]) => [x, y, z])); }
      else { m.use(BLACK, .3, .4); m.quad(...X([[.66, .01], [.71, .02], [.71, .15], [.66, .15]]).map(([x, y]) => [x, y, .316])); }
      if (hi) { // markings and panel lines
        m.use('#23272b', .5, .1); const D = (x, y, r, z) => m.quad(P(x, y - r, z), ...(s > 0 ? [P(x + r * .8, y, z), P(x, y + r, z), P(x - r * .8, y, z)] : [P(x - r * .8, y, z), P(x, y + r, z), P(x + r * .8, y, z)])); D(.52, .1, .055, .3335); D(.585, .125, .018, .3335); D(.585, .07, .014, .3335);
        m.use(DARK, .6, .3); m.box(...(s > 0 ? [.4, .226, -.2, .74, .232, -.19] : [-.74, .226, -.2, -.4, .232, -.19])); m.box(...(s > 0 ? [.752, -.01, -.12, .775, .15, .16] : [-.775, -.01, -.12, -.752, .15, .16]));
      }
      // what joins them, the launch tubes, the clusters, the heavy gun on its arm
      m.use(DARK, .5, .4); m.box(...(s > 0 ? [.3, .0, -.24, .46, .16, .16] : [-.46, .0, -.24, -.3, .16, .16]));
      if (level < 2) for (const [x, y, z] of hi ? [[.375, .262, .3], [.425, .295, .27], [.47, .262, .28]] : [[.425, .28, .28]]) { m.use(STEEL, .3, .5); m.tube(P(x, y, z - .3), P(x, y, z), hi ? .029 : .05, hi ? 10 : 5); if (hi) { m.use(BLACK, .8, 0); m.disc(s * x, y, z + .002, .021, 8); } }
      for (const [x, y, z, r] of hi ? [[.345, .095, .36, .056], [.335, -.185, .3, .056]] : mid ? [[.34, -.04, .33, .075]] : []) { m.use(DARK, .35, .4); m.tube(P(x, y, z - .36), P(x, y, z), r, n); if (hi) { m.use('#000000', .9, 0); for (let i = 0; i < 6; i++) { const a = i * PI / 3; m.disc(s * x + cos(a) * .034, y + sin(a) * .034, z + .002, .013, 6); } m.use(STEEL, .3, .5); m.tube(P(x, y, z - .07), P(x, y, z - .05), r + .007, 12); } }
      m.use(DARK, .5, .4); if (hi) { m.tube(P(.22, -.13, -.05), P(.39, -.33, -.02), .032, 8); m.tube(P(.33, -.2, -.1), P(.4, -.3, .05), .022, 6); }
      m.use('#4a5056', .36, .5); m.tube(P(.39, -.36, -.18), P(.39, -.36, .17), level === 2 ? .09 : .1, n, level === 2 ? .06 : .092);
      if (hi) { m.use('#5b6268', .34, .5); m.tube(P(.39, -.36, .02), P(.39, -.36, .06), .11, 14); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + .5; m.use(STEEL, .28, .5); m.tube([s * .39 + cos(a) * .046, -.36 + sin(a) * .046, .1], [s * .39 + cos(a) * .046, -.36 + sin(a) * .046, .34], .02, 7); } }
      else if (mid) { m.use(STEEL, .3, .5); m.tube(P(.39, -.36, .15), P(.39, -.36, .33), .035, 5); }
      // lift: a jet in the back of each pod and one under it
      m.use('#8fd0f5', .5, 0, .8); if (level < 2) { const z = -.325; m.quad(...X([[.5, .0], [.5, .13], [.68, .13], [.68, .0]]).map(([x, y]) => [x, y, z])); m.quad(P(.6, -.139, .1), ...(s > 0 ? [P(.6, -.139, -.12), P(.665, -.125, -.12), P(.665, -.125, .1)] : [P(.665, -.125, .1), P(.665, -.125, -.12), P(.6, -.139, -.12)])); }
    }
    // the underside, the sensor slot, the lenses
    m.use(DARK, .55, .4); m.loft([[-.2, -.2], [.2, -.2], [.27, -.02], [-.27, -.02]], [[.16, 1], [-.36, .9]]);
    if (level < 2) { const z = hi ? .366 : .346; m.use(BLACK, .3, .3); m.box(-.03, -.04, .28, .03, .17, z); m.use('#ff1c22', .5, 0, 2.2); m.disc(0, .005, z + .002, .018, hi ? 10 : 5); }
    if (hi) {
      m.use('#36ff7a', .5, 0, 2); m.disc(-.012, .13, .368, .006, 6); m.disc(.012, .1, .368, .006, 6); m.use('#ffc24a', .5, 0, 2); m.disc(.01, .07, .368, .005, 6);
      m.use('#23272b', .5, .1); m.quad([-.06, -.1, .364], [0, -.15, .364], [.06, -.1, .364], [0, -.062, .364]); m.use(SHELL, .4, .3); m.disc(0, -.1, .366, .011, 8); m.use('#23272b', .5, .1); for (const s of [-1, 1]) m.quad(...(s > 0 ? [[.1, .34, .15], [.16, .334, .02], [.1, .347, -.1], [.045, .352, .02]] : [[-.045, .352, .02], [-.1, .347, -.1], [-.16, .334, .02], [-.1, .34, .15]]).map(([x, y, z]) => [x, y + .012, z]));
      m.use(DARK, .5, .4); m.box(-.0025, .1, -.5, .0025, .365, .3); m.use(STEEL, .35, .5); m.tube([0, .35, -.02], [0, .4, -.02], .03, 8); m.tube([0, .392, -.08], [0, .392, .1], .014, 6);
      m.use(DARK, .4, .4); for (const [x, y, r] of [[0, -.17, .036], [-.1, -.21, .034], [.1, -.21, .034]]) { m.tube([x, y, .1], [x, y, .3], r, 10); m.use('#cfe9ff', .2, 0, 1.5); m.disc(x, y, .302, r * .62, 9); m.use(DARK, .4, .4); }
    }
    return m.geo();
  }
  const models = []; const model = (level = 0) => models[level] || (models[level] = K.shared ? K.shared(build(level)) : build(level));
  // iState: how burnt, how bright its lamps, its own number, 0
  let steelM = null; function material() {
    if (steelM) return steelM; const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.1 }); m.name = 'Drone';
    m.onBeforeCompile = sh => {
      sh.vertexShader = `attribute vec3 aSurf;\n#ifdef USE_INSTANCING\nattribute vec4 iState;\n#endif\nvarying vec3 vSurf; varying vec4 vState; varying vec3 vOwn;\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvSurf = aSurf; vOwn = position;\n#ifdef USE_INSTANCING\nvState = iState;\n#else\nvState = vec4(0., 1., .5, 0.);\n#endif`);
      sh.fragmentShader = `varying vec3 vSurf; varying vec4 vState; varying vec3 vOwn;
        float dHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float dNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(dHash(i), dHash(i + vec3(1,0,0)), f.x), mix(dHash(i + vec3(0,1,0)), dHash(i + vec3(1,1,0)), f.x), f.y), mix(mix(dHash(i + vec3(0,0,1)), dHash(i + vec3(1,0,1)), f.x), mix(dHash(i + vec3(0,1,1)), dHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float w = dNoise(vOwn * 9. + vState.z * 60.) * .6 + dNoise(vOwn * 31. + vState.z * 17.) * .4, sc = dNoise(vOwn * vec3(24., 90., 38.) + vState.z * 31.) * .55 + dNoise(vOwn * vec3(70., 160., 70.)) * .25 + w * .2;     // chipped paint, and soot over it when it is hit
          diffuseColor.rgb *= mix(1., .36, smoothstep(.69, .76, sc) * step(vSurf.z, .01)) * (.8 + .32 * w); float so = smoothstep(.78, .3, w + .55 - vState.x); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.022, .02, .019), clamp(so * vState.x * 1.3, 0., .95)); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSurf.x + .35 * vState.x, 0., 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y * (1. - .6 * vState.x);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vSurf.z * vState.y;');
    };
    m.customProgramCacheKey = () => 'nyc-drone'; return steelM = K.shared ? K.shared(m) : m;
  }

  // ------------------------------------------------------------------ smoke, fire and dust
  // Puffs that face the eye, each with a round shape of its own under the scene's sun and sky, frayed by noise; heat is the fire inside.
  // list: puffs { p: [x, y, z], r, shade: 0 black to 1 white, alpha, heat: 0 to 1, v: [x, y, z] how it sways }, and columns
  // { at, h, r, n, shade, heat, alpha, wind: [x, z], rise } that climb for as long as the clock runs. o: { clock, order, seed, name, light, tint }
  let grain = null; function noise() {
    if (grain) return grain; const N = 256, h = new Float32Array(N * N), R = rng(4711), smooth = t => t * t * (3 - 2 * t);
    for (const [c, a] of [[6, .42], [12, .27], [24, .17], [48, .1], [96, .04]]) { const g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = R(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * c, v = y / N * c, i = u | 0, j = v | 0, p = smooth(u - i), q = smooth(v - j), G = (a, b) => g[b % c * c + a % c]; h[y * N + x] += a * lerp(lerp(G(i, j), G(i + 1, j), p), lerp(G(i, j + 1), G(i + 1, j + 1), p), q); } }
    const d = new Uint8Array(N * N * 4), at = (x, y) => h[(y & N - 1) * N + (x & N - 1)]; for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) { d[o] = clamp(.5 + (at(x + 1, y) - at(x - 1, y)) * 9) * 255; d[o + 1] = clamp(.5 + (at(x, y + 1) - at(x, y - 1)) * 9) * 255; d[o + 2] = clamp((at(x, y) - .5) * 1.7 + .5) * 255; d[o + 3] = 255; }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return grain = K.shared ? K.shared(t) : t;
  }
  const FOG = () => ({ fogColor: { value: new T.Color(0) }, fogNear: { value: 1e6 }, fogFar: { value: 2e6 }, fogDensity: { value: 0 } });
  const OVER = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true, fog: true };
  const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  function clouds(S, list = [], o = {}) {
    const puffs = list.filter(q => q.p), cols = list.filter(q => q.at), R = rng((o.seed || 1) * 97 + 13), parts = []; for (const c of cols) for (let i = 0, n = c.n || 16; i < n; i++) parts.push([c, (i + R() * .7) / n, R(), R(), R()]);
    const seeds = puffs.map(q => q.seed ?? R()), cap = puffs.length + parts.length + (o.room || 0), A = new Float32Array(cap * 4), B = new Float32Array(cap * 4), g = quad(), a = new T.InstancedBufferAttribute(A, 4), b = new T.InstancedBufferAttribute(B, 4); a.setUsage(T.DynamicDrawUsage); b.setUsage(T.DynamicDrawUsage); g.setAttribute('iAt', a); g.setAttribute('iLook', b);
    const U = { ...FOG(), cN: { value: noise() }, cT: { value: 0 }, cSun: { value: V(0, 1, 0) }, cSunC: { value: new T.Color(1, 1, 1) }, cSky: { value: new T.Color(1, 1, 1) }, cGnd: { value: new T.Color(.2, .2, .2) }, cTint: { value: new T.Color(o.tint || '#ffffff') }, cHot: { value: o.hot ?? 1 }, cNear: { value: o.near ?? 2 } };
    const m = new T.ShaderMaterial({ ...OVER, uniforms: U, vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      attribute vec4 iAt, iLook; uniform float cT; varying vec2 vQ; varying vec4 vL; varying float vFar; varying vec3 vX, vY, vZ;
      void main() { vQ = position.xy; vL = iLook; float a = iLook.w * 40. + ( fract( iLook.w * 7. ) - .5 ) * cT * .25, c = cos( a ), s = sin( a ); vec4 mv = viewMatrix * vec4( iAt.xyz, 1. ); vec2 q = position.xy * iAt.w; mv.xy += q;
        vQ = mat2( c, s, - s, c ) * position.xy; mat3 I = transpose( mat3( viewMatrix ) ); vX = I * vec3( c, - s, 0. ); vY = I * vec3( s, c, 0. ); vZ = I[ 2 ]; vFar = - mv.z; gl_Position = iLook.z > .002 ? projectionMatrix * mv : vec4( 2., 2., 2., 1. );
        #include <logdepthbuf_vertex>
      }`, fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D cN; uniform float cT, cHot, cNear, fogNear, fogFar; uniform vec3 cSun, cSunC, cSky, cGnd, cTint, fogColor; varying vec2 vQ; varying vec4 vL; varying float vFar; varying vec3 vX, vY, vZ;
      void main() {
        #include <logdepthbuf_fragment>
        float r = length( vQ ); if ( r > 1. ) discard; vec2 q = vQ * .21 + vec2( fract( vL.w * 13. ), fract( vL.w * 29. ) ), w = vec2( cT * .012, - cT * .02 );
        vec4 n1 = texture2D( cN, q + w ), n2 = texture2D( cN, q * 2.7 - w * 1.6 + .37 ); float n = n1.b * .64 + n2.b * .36;
        float d = smoothstep( 1., .28, r + ( .5 - n ) * 1.15 ) * smoothstep( 1., .72, r ); d *= vL.z * smoothstep( 0., cNear, vFar ); if ( d < .004 ) discard;
        vec2 e = vQ * .66 - ( n1.rg - .5 ) * 1.05 - ( n2.rg - .5 ) * .4; vec3 N = normalize( vX * e.x + vY * e.y + vZ * sqrt( max( .06, 1. - dot( e, e ) ) ) );
        float shade = vL.x * vL.x * .82 + .012, up = N.y * .5 + .5, hole = smoothstep( .3, .72, n );
        vec3 c = shade * cTint * ( mix( cGnd, cSky, up ) * ( .42 + .58 * hole ) + cSunC * max( dot( N, cSun ) * .8 + .2, 0. ) * ( .5 + .5 * hole ) );
        float t = vL.y * cHot, f = smoothstep( 1.02 - .62 * t, 1.25 - .5 * t, n + .42 * ( 1. - r ) + .12 * n2.b );      // where the fire shows through
        c = mix( c, vec3( 0. ), f * .7 ) + f * min( t, 1.3 ) * mix( vec3( 1.5, .16, .012 ), vec3( 3.4, 1.35, .22 ), smoothstep( .45, 1., f ) ) + vec3( .5, .075, .012 ) * t * t * smoothstep( .75, .1, r ) * ( 1. - n ) * .5;
        c = mix( c, fogColor, smoothstep( fogNear, fogFar, vFar ) ); gl_FragColor = vec4( c * d, d ); ${K.OUT}
      }` });
    m.name = o.name || 'Clouds'; const mesh = new T.Mesh(g, m); mesh.name = m.name; mesh.frustumCulled = false; mesh.renderOrder = o.order ?? 6; mesh.userData.keep = mesh.userData.noContact = true;
    const P = [], h = { mesh, uniforms: U, extra: [], list };      // extra: puffs a caller adds each time (the smoke behind a falling drone)
    const eye = V(), was = V(1e9), order = []; let fresh = true;
    h.at = t => {
      U.cT.value = t; P.length = 0;
      puffs.forEach((q, i) => { const s = seeds[i], v = q.v || [0, 0, 0], f = sin(t * .5 + s * 40); P.push(q.p[0] + v[0] * f, q.p[1] + v[1] * f, q.p[2] + v[2] * cos(t * .43 + s * 30), q.r, q.shade ?? .3, q.heat || 0, q.alpha ?? .7, s); });
      for (const [c, u0, a1, a2, a3] of parts) { const u = frac(u0 + t * (c.rise ?? .06)), w = c.wind || [.25, .1], r = c.r * (1 + u * (c.spread ?? 2.4)) * (.75 + .5 * a1), k = c.r * (.35 + u * 1.3);
        P.push(c.at[0] + w[0] * c.h * u * u + (a2 - .5) * k, c.at[1] + c.h * u, c.at[2] + w[1] * c.h * u * u + (a3 - .5) * k, r, clamp((c.shade ?? .2) + u * (c.fade ?? .2)), (c.heat || 0) * max(0, 1 - u * (c.cool ?? 4.5)), (c.alpha ?? .75) * ss(0, .06, u) * pow(1 - u, c.thin ?? .9), a1 * .77 + a2 * .2); }
      for (const q of h.extra) if (P.length < cap * 8) P.push(...q); g.instanceCount = min(cap, P.length / 8); fresh = true; return h;
    };
    // The far ones first, and lit by the light there is; worked out again only when the eye has moved.
    mesh.onBeforeRender = (r, scene, cam) => {
      const s = S.sunLight, l = S.hemiLight, bright = o.light ?? 1; if (s) { U.cSun.value.copy(s.position).sub(s.target.position).normalize(); U.cSunC.value.copy(s.color).multiplyScalar(s.intensity * .85 * bright); } if (l) { U.cSky.value.copy(l.color).multiplyScalar(l.intensity * 1.15 * bright); U.cGnd.value.copy(l.groundColor).multiplyScalar(l.intensity * bright); }
      eye.setFromMatrixPosition(cam.matrixWorld); if (!fresh && eye.distanceToSquared(was) < .25) return; fresh = false; was.copy(eye); const n = g.instanceCount; order.length = n;
      for (let i = 0; i < n; i++) order[i] = [(P[i * 8] - eye.x) ** 2 + (P[i * 8 + 1] - eye.y) ** 2 + (P[i * 8 + 2] - eye.z) ** 2, i]; order.sort((a, b) => b[0] - a[0]);
      order.forEach(([, j], i) => { for (let k = 0; k < 4; k++) { A[i * 4 + k] = P[j * 8 + k]; B[i * 4 + k] = P[j * 8 + 4 + k]; } }); a.needsUpdate = b.needsUpdate = true;
    };
    (o.parent || S).add(mesh); own(S, g, m); const clock = o.clock || (t => t); h.at(clock(S.t || 0)); if (!o.still) S.up(t => h.at(clock(t))); return h;
  }

  // ------------------------------------------------------------------ bright lines
  // h.put([[a, b, colour (light, may be over 1), width], ...]) draws those and no others
  function streaks(S, cap, o = {}) {
    const g = quad(), at = ['iA', 'iB', 'iC'].map((n, i) => { const a = new T.InstancedBufferAttribute(new Float32Array(cap * (i ? 4 : 3)), i ? 4 : 3); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    const m = new T.ShaderMaterial({ ...OVER, uniforms: { ...FOG(), sPx: { value: .0012 } }, vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      attribute vec3 iA; attribute vec4 iB, iC; uniform float sPx; varying vec2 vQ; varying vec4 vC;
      void main() { vec4 a = viewMatrix * vec4( iA, 1. ), b = viewMatrix * vec4( iB.xyz, 1. ); vec2 d = b.xy / max( - b.z, .1 ) - a.xy / max( - a.z, .1 ); float l = length( d ); d = l > 1e-6 ? d / l : vec2( 0., 1. );
        vec4 mv = mix( a, b, position.y * .5 + .5 ); float w = max( iB.w, - mv.z * sPx ); mv.xy += vec2( d.y, - d.x ) * position.x * w + d * position.y * w; vQ = position.xy; vC = vec4( iC.rgb * min( 1., iB.w / ( - mv.z * sPx ) + .35 ), iC.w );
        gl_Position = a.z < - .05 && b.z < - .05 ? projectionMatrix * mv : vec4( 2., 2., 2., 1. );
        #include <logdepthbuf_vertex>
      }`, fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec2 vQ; varying vec4 vC;
      void main() {
        #include <logdepthbuf_fragment>
        float x = 1. - abs( vQ.x ), k = x * x * ( .35 + 2.2 * x * x ) * smoothstep( 1., .8, abs( vQ.y ) ) * mix( 1., vQ.y * .5 + .5, vC.w ); gl_FragColor = vec4( vC.rgb * k, 0. ); ${K.OUT} }` });
    m.name = 'Streaks'; const mesh = new T.Mesh(g, m); mesh.name = o.name || 'Streaks'; mesh.frustumCulled = false; mesh.renderOrder = o.order ?? 7; mesh.userData.keep = mesh.userData.noContact = true; g.instanceCount = 0; (o.parent || S).add(mesh); own(S, g, m);
    // tail 1: brighter toward b
    return { mesh, cap, put(l) { const n = g.instanceCount = min(cap, l.length); for (let i = 0; i < n; i++) { const [a, b, c, w, tail = 0] = l[i]; at[0].array.set(a, i * 3); at[1].array.set([b[0], b[1], b[2], w], i * 4); at[2].array.set([c[0], c[1], c[2], tail], i * 4); } for (const a of at) a.needsUpdate = true; } };
  }

  // ------------------------------------------------------------------ formations: where number i of n stands
  const FORMATIONS = {
    sphere: (f, n, R) => { const r = f.r || 10, q = PI * (3 - sqrt(5)), off = R(); return Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, a = (i + off) * q, s = sqrt(1 - y * y), k = r * lerp(1, Math.cbrt(R()), f.fill || 0); return [cos(a) * s * k, y * k, sin(a) * s * k]; }); },
    wall: (f, n) => { const w = f.w || 30, h = f.h || 12, d = f.d || 0, deep = d ? max(1, f.layers || 2) : 1, m = Math.ceil(n / deep), nx = max(1, Math.round(sqrt(m * w / h))), ny = Math.ceil(m / nx); return Array.from({ length: n }, (_, i) => { const l = floor(i / m), j = i % m, c = j % nx, r = floor(j / nx); return [(nx > 1 ? (c + (r % 2) * .5) / (nx - .5) - .5 : 0) * w, (ny > 1 ? r / (ny - 1) - .5 : 0) * h, (deep > 1 ? l / (deep - 1) - .5 : 0) * d]; }); },
    ring: (f, n) => { const r = f.r || 14, rows = f.rows || 1, m = Math.ceil(n / rows); return Array.from({ length: n }, (_, i) => { const j = floor(i / m), a = (i % m + (j % 2) * .5) / m * 2 * PI, k = r + (f.step || 0) * j; return [cos(a) * k, (j - (rows - 1) / 2) * (f.gap || 3), sin(a) * k]; }); },
    stream: (f, n, R) => Array.from({ length: n }, () => { const a = R() * 2 * PI, k = sqrt(R()) * (f.width ?? 4); return [cos(a) * k, sin(a) * k * (f.flat ?? .6), 0]; }),
    loose: (f, n, R, gap, keep) => { const [x, y, z] = f.size || [40, 20, 40], out = []; for (let i = 0; i < n; i++) { let best = null, far = -1; for (let j = 0, no = 0; j < 7; j++) { let a, b, c; do { a = R() * 2 - 1; b = R() * 2 - 1; c = R() * 2 - 1; } while (a * a + b * b + c * c > 1); const p = [a * x / 2, b * y / 2, c * z / 2]; if (keep && !keep(p) && ++no < 60) { j--; continue; } let d = 1e9; for (const q of out) d = min(d, (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2); if (d > far) { far = d; best = p; } if (d > gap * gap * 4) break; } out.push(best); } return out; },
    points: (f, n) => Array.from({ length: n }, (_, i) => f.at[i % f.at.length].slice(0, 3)),
  };

  // Places inside a model: n points of its surface, moved in by inset metres, as far from each other as they will go.
  function within(mesh, n, o = {}) {
    mesh.updateWorldMatrix(true, false); const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, R = rng(o.seed || 5), nm = new T.Matrix3().getNormalMatrix(mesh.matrixWorld), all = [], v = V(), u = V();
    for (let i = 0, m = n * 9; i < m; i++) { const j = floor(R() * P.count); v.fromBufferAttribute(P, j); if (mesh.isSkinnedMesh && mesh.boneTransform) mesh.boneTransform(j, v); v.applyMatrix4(mesh.matrixWorld); u.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); v.addScaledVector(u, -(o.inset ?? 1) * (.4 + 1.2 * R())); if (o.keep && !o.keep(v.x, v.y, v.z)) continue; all.push([v.x, v.y, v.z]); }
    const out = []; let gap = o.gap ?? 3; while (out.length < n && gap > .3) { for (const p of all) { if (out.length >= n) break; if (out.every(q => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 > gap * gap)) out.push(p); } gap *= .8; } return out;
  }

  // ------------------------------------------------------------------ the swarm
  const Q = new T.Quaternion(), E = new T.Euler(), M = new T.Matrix4(), one = V(1, 1, 1);
  function swarm(S, o = {}) {
    const f = { type: 'loose', ...(o.formation || {}) }; if (!FORMATIONS[f.type]) { console.error('DRONES: no formation ' + f.type); return null; }
    if (f.type === 'points' && !(f.at && f.at.length)) { console.error('DRONES: a formation of points needs its list in at'); return null; }
    const seed = o.seed || 1, R = rng(seed * 131 + 7), n = max(0, floor((o.count ?? f.at?.length ?? 100) * (lite() ? o.lite ?? .5 : 1))), gap = o.spacing ?? 4, scale = o.scale ?? 1, turn = new T.Quaternion().setFromEuler(new T.Euler(...(o.turn || [0, 0, 0]))), c0 = V(...(o.at || [0, 0, 0])), fit = V(), spots = FORMATIONS[f.type](f, n, R, gap, o.keep && !o.path && (p => { fit.set(...p).applyQuaternion(turn).add(c0); return o.keep(fit.x, fit.y, fit.z); })), my = Array.from({ length: n }, () => [R(), R(), R(), R(), R(), R()]);
    const cfg = { drift: o.drift ?? .4, bank: o.bank ?? 1, lights: o.lights ?? 1, fire: { share: 0, at: [], spread: 2, kind: 'tracer', rate: .7, burst: .55, ...(o.fire || {}) }, damage: { hurt: 0, down: 0, over: 3.2, floor: null, ...(o.damage || {}) } }, dead = new Set(o.dead || []);
    let path = null, L = 0; if (o.path) { const p = o.path.points || []; if (p.length < 2) { console.error('DRONES: a path needs two points or more'); return null; } path = new T.CatmullRomCurve3(p.map(q => V(...q)), !!o.path.loop, 'centripetal'); path.arcLengthDivisions = 400; L = path.getLength(); }
    const speed = o.path?.speed ?? 14, start = o.path?.start || 0, along = (s, out) => { let u = s / L; if (o.path.loop || f.type === 'stream') u = frac(u); return path.getPointAt(clamp(u), out); }, a = V(), b = V(), c = V(), d = V(), X = V(), Y = V(0, 1, 0), F = V();

    // Where it would be if nothing had happened to it.
    function place(i, t, out) {
      const s = spots[i], r = my[i], w = cfg.drift;
      if (path) {
        const m = start + speed * t + (f.type === 'stream' ? -i * gap : 0); along(m, out);
        if (o.follow || f.type === 'stream') { along(m + .6, F).sub(out); if (F.lengthSq() < 1e-8) F.set(0, 0, 1); F.normalize(); X.crossVectors(Y, F).normalize(); const k = f.type === 'stream' ? .35 * t : 0, C = cos(k), D = sin(k), x = s[0] * C - s[1] * D, y = s[0] * D + s[1] * C; out.addScaledVector(X, x).addScaledVector(d.crossVectors(F, X), y).addScaledVector(F, s[2]); }
        else out.add(d.set(...s).applyQuaternion(turn));
      } else out.set(...s).applyQuaternion(turn).add(c0);
      out.x += w * (sin(t * (.5 + r[0] * .7) + r[1] * 40) + .4 * sin(t * (1.3 + r[2]) + r[3] * 40)); out.y += w * .7 * (sin(t * (.6 + r[1] * .6) + r[2] * 40) + .3 * sin(t * (1.7 + r[0]) + r[4] * 40)); out.z += w * (sin(t * (.45 + r[3] * .7) + r[5] * 40) + .4 * sin(t * (1.2 + r[4]) + r[0] * 40)); return out;
    }
    const lost = i => dead.has(i) || my[i][4] < cfg.damage.down, listing = i => !lost(i) && my[i][4] < cfg.damage.down + cfg.damage.hurt;
    // Shot down: thrown on the way it was going, then falling. Its end comes once in every `cycle`, so a scene whose clock runs stays full.
    const cycle = 9, gone = (i, t) => { const u = cfg.damage.over; return frac((t + my[i][3] * u) / cycle) * cycle; };
    const base = o.clock ? o.clock(S.still ?? 6) : S.still ?? 6;       // the moment the still shows: the falls are timed against it
    const since = (i, t) => gone(i, t - base), floorAt = (x, z) => typeof cfg.damage.floor === 'function' ? cfg.damage.floor(x, z) : cfg.damage.floor ?? -1e9;
    function pos(i, t, out = V()) {
      if (!lost(i)) { place(i, t, out); if (listing(i)) out.y += .5 * sin(t * 2.3 + my[i][0] * 30); return out; }
      const e = since(i, t), t0 = t - e; place(i, t0, out); place(i, t0 - .08, c); c.subVectors(out, c).multiplyScalar(1 / .08); if (c.length() > 16) c.setLength(16); const g = (1 - Math.exp(-.5 * e)) / .5; out.x += (c.x + (my[i][0] - .5) * 7) * g; out.z += (c.z + (my[i][1] - .5) * 7) * g; out.y += (c.y * .5 + 1.5) * e - 4.2 * e * e; out.y = max(out.y, floorAt(out.x, out.z) + .3); return out;
    }
    function facing(i, t, p) {       // which way it points, as an angle, and how it leans
      const e = .12; place(i, t - e, a); place(i, t + e, b); const v = b.clone().sub(a).multiplyScalar(.5 / e), acc = b.add(a).addScaledVector(place(i, t, c), -2).multiplyScalar(1 / e / e), k = o.face ?? (path ? 'path' : 0); let ry;
      if (k === 'path') ry = Math.atan2(v.x, v.z); else if (k === 'out' || k === 'in') { if (path) along(start + speed * t, d); else d.copy(c0); ry = Math.atan2(p.x - d.x, p.z - d.z) + (k === 'in' ? PI : 0); } else if (Array.isArray(k)) ry = Math.atan2(k[0] - p.x, k[2] - p.z); else ry = +k || 0;
      ry += (my[i][2] - .5) * .3; const side = v3(acc, cos(ry), -sin(ry)), front = v.x * sin(ry) + v.z * cos(ry), lift = k === 'path' ? Math.atan2(v.y, hypot(v.x, v.z)) * .6 : 0; return [clamp(front * .018, -.5, .5) - lift + .05 * sin(t + my[i][0] * 20), ry, clamp(-Math.atan(side / 9.81) * cfg.bank, -1.1, 1.1)];
    }
    const v3 = (v, x, z) => v.x * x + v.z * z;

    // How closely each is drawn, by where it is looked at from.
    const eyes = (o.eyes || []).map(e => V(...e)), group = new T.Group(); group.name = 'Drones'; group.userData.keep = true; const full = o.near ?? 34, half = o.far ?? 105, sets = [0, 1, 2].map(l => { const g = model(l).clone(), st = new T.InstancedBufferAttribute(new Float32Array(max(1, n) * 4), 4); st.setUsage(T.DynamicDrawUsage); g.setAttribute('iState', st); const m = new T.InstancedMesh(g, material(), max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.name = 'Drones ' + l; m.frustumCulled = false; m.userData.keep = m.userData.noContact = true; m.castShadow = l === 0; m.receiveShadow = l < 2; m.count = 0; group.add(m); own(S, g, m); return { m, st }; });
    const many = max(1, Math.ceil(n * max(.02, o.fireRoom ?? .3))), lines = streaks(S, min(900, many * 5 + 40), { parent: group, name: 'Drone fire', order: 7 }), smoke = clouds(S, [], { parent: group, room: min(900, 40 + n * 4), name: 'Drone smoke', still: true, seed });
    const h = { group, count: n, pos, facing, options: o, config: cfg, path, state: (i) => lost(i) ? 'down' : listing(i) ? 'hurt' : 'fly' };
    h.at = t => {
      const N = [0, 0, 0], shots = [], puffs = [], fire = cfg.fire, p = V(), q = V(), aim = V(); h.time = t;
      for (let i = 0; i < n; i++) {
        pos(i, t, p); const down = lost(i), hurt = listing(i), r = my[i], [rx, ry, rz] = facing(i, t, p); let burnt = 0, light = cfg.lights;
        if (down) { const e = since(i, t), rest = p.y <= floorAt(p.x, p.z) + .31; burnt = .55 + .4 * r[5]; light = e < .5 && frac(e * 9) < .5 ? 1 : 0; const k = rest ? 2 : e; E.set(rx + k * (2 + 3 * r[0]), ry + k * (r[1] - .5) * 6, rz + k * (r[2] - .5) * 7, 'YXZ'); }
        else if (hurt) { burnt = .35 + .4 * r[5]; light *= frac(t * 3 + r[0] * 9) < .6 ? .8 : .1; E.set(rx + .25 * (r[0] - .3), ry + .3 * sin(t * .8 + r[1] * 9), rz + (r[1] - .5) * 1.1 + .15 * sin(t * 4 + r[2] * 20), 'YXZ'); }
        else E.set(rx, ry, rz, 'YXZ');
        // shooting: turned on its mark, in bursts
        const guns = !down && fire.share > 0 && fire.at.length && r[3] < fire.share; if (guns) {
          const m = fire.at[floor(r[1] * fire.at.length) % fire.at.length], ph = t * fire.rate + r[0] * 13, b0 = floor(ph), W = k => (frac(sin((i * 17.3 + b0 * 7.1 + k * 3.7 + seed) * 12.9898) * 43758.5453) - .5) * 2 * fire.spread; aim.set(m[0] + W(1), m[1] + W(2) * .6, m[2] + W(3));
          const dx = aim.x - p.x, dz = aim.z - p.z; E.set(clamp(-Math.atan2(aim.y - p.y, hypot(dx, dz)), -.9, .9), Math.atan2(dx, dz), rz * .4, 'YXZ');
          if (frac(ph) < fire.burst) {
            Q.setFromEuler(E); const far = p.distanceTo(aim);
            if (fire.kind === 'laser') { q.set(0, -.17, .34).multiplyScalar(scale).applyQuaternion(Q).add(p); shots.push([q.toArray(), aim.toArray(), [5, .5, .35], .035]); shots.push([aim.toArray(), [aim.x + W(4) * .1, aim.y + .5, aim.z + W(5) * .1], [6, 3, 1.4], .16]); }
            else for (const s of [-1, 1]) { q.set(s * .39, -.36, .36).multiplyScalar(scale).applyQuaternion(Q).add(p); aim.sub(q).normalize(); const beat = frac(t * 11 + r[2] * 7 + (s > 0 ? .5 : 0)), step = 26, len = 3.2; for (let z = beat * step, c = 0; z < far && c < 2; z += step * 1.7, c++) shots.push([q.clone().addScaledVector(aim, z).toArray(), q.clone().addScaledVector(aim, min(far, z + len)).toArray(), [5, 2.6, .8], .03, 1]);
              if (beat < .6) shots.push([q.toArray(), q.clone().addScaledVector(aim, .75).toArray(), [7, 4, 1.4], .13]); aim.multiplyScalar(far).add(q); }
          }
        }
        Q.setFromEuler(E); let near = 1e9; for (const e of eyes) near = min(near, e.distanceTo(p)); if (!eyes.length) near = i < 40 ? 0 : 60; const l = near < full ? 0 : near < half ? 1 : 2, s = sets[l], j = N[l]++; M.compose(p, Q, one.setScalar(scale)); s.m.setMatrixAt(j, M); s.st.setXYZW(j, burnt, light, r[5], 0);
        if ((down || hurt) && puffs.length < 900) { const life = down ? min(1.5, since(i, t)) : 1.1, m = down ? 9 : 5; for (let k = 0; k < m; k++) { const age = (k + frac(t * 6)) / m * life; if (age > life) continue; pos(i, t - age, q); const u = age / life; puffs.push([q.x + (r[0] - .5) * u, q.y + age * .7, q.z + (r[1] - .5) * u, scale * (.35 + u * (down ? 1.5 : .9)), .16 + .2 * u, down ? max(0, 1 - u * 3) : 0, (down ? .8 : .5) * (1 - u) * ss(0, .1, u + .05), frac(r[2] + k * .37)]); } }
      }
      sets.forEach((s, l) => { s.m.count = N[l]; s.m.visible = N[l] > 0; s.m.instanceMatrix.needsUpdate = s.st.needsUpdate = true; }); lines.put(shots); smoke.extra = puffs; smoke.at(t); return h;
    };
    h.set = x => { for (const k in x) if (k === 'fire' || k === 'damage') Object.assign(cfg[k], x[k]); else if (k in cfg) cfg[k] = x[k]; else console.error('DRONES: no setting ' + k); h.at(h.time ?? 0); window.NYC?.redraw?.(); return h; };
    (o.parent || S).add(group); const clock = o.clock || (t => t); h.at(clock(S.t || 0)); S.up(t => h.at(clock(t))); return h;
  }

  return { swarm, model, material, clouds, streaks, within, formations: Object.keys(FORMATIONS) };
})();
