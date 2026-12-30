// 616 | Explosions, fires, smoke and buildings that break: one system for any scene.
//
//   const X = RUIN.effects(S, { seed, wind: [x, z], ground(x, z) -> y, cycle: 40, amount: 1, keep: [[x0, z0, x1, z1]] })
//                    keep: rooms under a roof, where nothing thrown by a blast may come down
//     X.fire({ at, size, height, spread, n, power, seed, light, when })         flames that burn all the time, `spread` metres across
//                    light: how far a lamp in it reaches (0: none). when(t): its strength from 0 to 1, for a fire that starts or dies
//     X.smoke({ at, size, top, rise, life, n, dark, thick, hot, seed })          a column: `size` at its foot, `top` across at its head
//     X.blast({ at, size, time, every, seed, to: [x, y, z], heat, dust, debris, sparks, light })
//                    one explosion of `size` metres, `time` seconds into the scene, thrown towards `to`; again `every` seconds
//                    (default: the cycle; 0: once). heat 0 is a burst of dust and stone without fire
//     X.embers({ at, spread, rise, n })                                          sparks that drift up from a fire
//     X.finish()                                                                 builds the meshes: call once, after the last of these
//     X.power(k)     every fire, smoke column and blast at k times its strength (0 to 1.5), at any time
//     X.at(t)        shows second t; S.up does this by itself. The same t always gives the same picture
//     X.blasts       the timetable, after two blasts closer than GAP seconds have been moved apart
//
//   const B = RUIN.structure(S, { name, hits: [{ at: [x, y, z], r }], seed, ground })
//     B.wall(mat, { a: [x, z], b: [x, z], y0, y1, thick, cell, hold, uv })       a wall in broken-edged pieces that fit exactly while it stands
//     B.panel(mat, corners, { thick, cell, hold, fall, uv })                     the same for any flat or slightly bent four-cornered piece (roofs)
//                                                                                uv: metres to one repeat of the picture, or [across, up]
//     B.part(mat, geometry, { hold, fall, out: [x, z], tint, dim })              one piece of any shape (a truss, a window)
//                                                                                dim: 0 to 1, how dark it goes once it is down (lit glass)
//     B.finish()     B.set(level)     B.level
//       level: 0 intact, .25 windows out and scorched, .5 breached, .75 partly collapsed, 1 collapsed (RUIN.LEVELS)
//       hits: where the damage starts and how far it reaches. hold: 0 (glass) to 1 (steel frame), how long a piece stays up
//       fall: 'out' thrown clear of the wall, 'down' straight down
//     B.play(t => level, loop) follows a function of the scene's time instead, and lets the pieces fall in between
//     B.pin(level)           holds one level while a play goes on; null lets the play have it back
//
//   RUIN.rubble(S, [{ at: [x, z], r, n, h }], { ground, seed })                 heaps that are there from the start
//
// Light and flashing. A blast's light rises over a fifth of a second and fades over seconds, no two blasts start within GAP
// seconds of each other, and flames never vary by more than a tenth at under 3 beats a second, so nothing here comes near three
// flashes a second. Keep GAP when adding blasts by hand. With reduced motion the engine stops the clock, and this with it.
//
// Draws: smoke and fireballs are one, flames one, sparks one, thrown pieces two, and a structure one for each of its materials.
window.RUIN = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, GAP = .7;
  const { rng } = K, C = h => new T.Color(h), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const mod = (a, n) => ((a % n) + n) % n, cached = {}, once = (k, f) => cached[k] ??= f();
  const small = () => window.LOOK ? LOOK.state.tier !== 'full' : innerWidth < 760;

  // ------------------------------------------------------------------ noise, for the pictures painted here
  const hash = (x, y, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function noise(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = q => q * q * (3 - 2 * q), u = f(x - i), v = f(y - j), w = f(z - k);
    const l = d => lerp(lerp(hash(i, j, k + d), hash(i + 1, j, k + d), u), lerp(hash(i, j + 1, k + d), hash(i + 1, j + 1, k + d), u), v);
    return lerp(l(0), l(1), w);
  }
  const fbm = (x, y, z, o = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); t += a; a *= .5; x *= 2.03; y *= 2.03; z += 9; } return s / t; };

  // ------------------------------------------------------------------ smoke and fireballs
  // Four billows on one sheet: the slope of the surface in red and green, a pattern for the heat in blue, thickness in alpha.
  const billows = () => once('billows', () => {
    const n = 192, d = new Uint8Array(n * n * 16), h = new Float32Array(n * n), den = new Float32Array(n * n);
    const bill = (x, y, z, o) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { const v = noise(x, y, z) * 2 - 1; s += a * Math.sqrt(v * v + .005); t += a; a *= .52; x = x * 2.05 + 3; y = y * 2.05 + 5; z += 7; } return s / t; };
    for (let k = 0; k < 4; k++) {
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, r = Math.hypot(x, y), b = Math.min(1, bill(x * 2.1 + 9 + k * 17, y * 2.1 + 9, k * 5.3, 5) * 1.95);
        den[j * n + i] = Math.pow(sm(-.22, .55, 1 - r * 1.12 - (1 - b) * .62), 1.2) * sm(1, .78, r); h[j * n + i] = Math.sqrt(Math.max(0, 1.05 - r * r)) * .6 + bill(x * 1.9 + 9 + k * 17, y * 1.9 + 9, k * 5.3, 4) * .5;
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const q = ((j + (k >> 1) * n) * n * 2 + i + (k % 2) * n) * 4, a = h[j * n + Math.min(n - 1, i + 1)] - h[j * n + Math.max(0, i - 1)], b = h[Math.min(n - 1, j + 1) * n + i] - h[Math.max(0, j - 1) * n + i];
        d[q] = clamp(128 - a * n * 20, 0, 255); d[q + 1] = clamp(128 - b * n * 20, 0, 255); d[q + 2] = 255 * clamp(fbm(i / 20 + k * 9, j / 20, k * 3) * 1.9 - .45, 0, 1); d[q + 3] = 255 * den[j * n + i];
      }
    }
    const t = new T.DataTexture(d, n * 2, n * 2); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return K.shared(t);
  });
  const OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
  const PREMUL = { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
  const stay = m => { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; Object.assign(m.userData, { keep: true, dynamic: true, noContact: true }); return m; };
  function quads(n, names) {
    const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n;
    return { g, a: names.map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }) };
  }
  // iP: place, size. iC: colour, thickness. iD: turn, which billow, heat, firelight on it.
  const puffMat = U => K.mat.shader({ ...PREMUL, uniforms: { map: { value: billows() }, ...U },
    vertexShader: `attribute vec4 iP, iC, iD; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vW; varying vec2 vK; uniform vec3 moon;
      void main() { vec4 mv = modelViewMatrix * vec4(iP.xyz, 1.); float r = iD.x; mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r)); vec3 l = (viewMatrix * vec4(moon, 0.)).xyz, u = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vL = vec3(l.xy * m, l.z); vU = vec3(u.xy * m, u.z);
        // drawn at the front of the ball it stands for, so that it does not end in a line where it meets a wall
        vec4 near = mv; near.xyz *= 1. - min(.5, iP.w * .3 / max(1., length(mv.xyz))); vec2 o = m * position.xy * iP.w; mv.xy += o; near = projectionMatrix * near; gl_Position = projectionMatrix * mv; gl_Position.z = near.z / near.w * gl_Position.w;
        vW = (inverse(viewMatrix) * mv).xyz; vUv = (uv + vec2(mod(iD.y, 2.), floor(iD.y / 2.))) * .5; vC = iC; vC.a *= smoothstep(.12, .9, length(mv.xyz) / max(1., iP.w)); vK = iD.zw; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 key, sky, low, fire; uniform float floorY; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vW; varying vec2 vK;
      void main() { vec4 t = texture2D(map, vUv); vec3 n = normalize(vec3((t.xy * 2. - 1.) * .75, .75)); float a = t.a * vC.a * smoothstep(-.1, 1.3, vW.y - floorY); if (a < .004) discard;
        float w = max(0., dot(n, vL) * .62 + .38), up = dot(n, vU) * .5 + .5; vec3 c = vC.rgb * (key * w * w + mix(low, sky, up) + fire * vK.y * (.16 + 1.25 * pow(1. - up, 1.6)));
        float h = clamp(vK.x * 1.55 - .8 + t.b * 1.05 * step(.01, vK.x) - (1. - t.a) * .25, 0., 1.); vec3 f = mix(mix(vec3(.42, .03, .003), vec3(2.6, .55, .05), smoothstep(.06, .45, h)), vec3(6.4, 3.1, .8), smoothstep(.45, .98, h));
        c = mix(c, f, smoothstep(.02, .3, h)); gl_FragColor = vec4(c, a);${OUT} gl_FragColor.rgb *= a; }` });

  // ------------------------------------------------------------------ flames: upright cards that turn to the eye, the fire drawn on them by noise
  // iP: foot, height. iD: width, seed, power, lean.
  const flameMat = U => K.mat.shader({ ...PREMUL, side: T.DoubleSide, uniforms: U,
    vertexShader: `attribute vec4 iP, iD; uniform float t; uniform vec2 wind; varying vec2 vUv; varying vec4 vD; varying float vH;
      void main() { vec3 c = (modelMatrix * vec4(iP.xyz, 1.)).xyz, e = cameraPosition - c; vec2 s = normalize(vec2(e.z, -e.x) + 1e-4); float y = uv.y, sway = sin(t * 1.7 + iD.y * 9.) * .06 * y * iP.w; vec3 p = c + vec3(s.x, 0., s.y) * (position.x * iD.x + sway) + vec3(wind.x, 0., wind.y) * y * y * iP.w * iD.w; p.y += y * iP.w - iP.w * .04;
        vUv = uv; vD = iD; vH = iP.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float t; uniform vec3 tint; varying vec2 vUv; varying vec4 vD; varying float vH;
      float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
      float fb(vec2 p) { return n2(p) * .55 + n2(p * 2.1 + 5.) * .3 + n2(p * 4.3 + 9.) * .15; }
      void main() { vec2 p = vUv * 2. - 1.; float y = vUv.y, v = t * 2.4 / sqrt(max(vH, .4)), s = vD.y * 37.; vec2 q = vec2(p.x * 1.5 * vD.x / vH * 1.6, y * 2.1 - v) + s;
        float wx = (fb(q * 1.3 + 3.) - .5) * (.35 + y * 1.1), body = fb(vec2(q.x * 1.6 + wx, q.y * .8 - v * .35)), x = abs(p.x + wx * .9);
        float shape = 1. - smoothstep(0., .92 - y * .62, x) - y * .55, f = clamp(shape * 1.35 + (body - .55) * 1.75, 0., 1.) * smoothstep(0., .09, y) * smoothstep(1., .74, y);
        f *= vD.z; vec3 c = mix(mix(vec3(.55, .05, .005), vec3(2.6, .6, .06), smoothstep(.08, .45, f)), vec3(5.2, 2.7, .75), smoothstep(.45, .95, f)) * tint; float a = smoothstep(.03, .3, f); if (a < .01) discard;
        gl_FragColor = vec4(c, a);${OUT} gl_FragColor.rgb *= a; gl_FragColor.a *= .62; }` });

  // ------------------------------------------------------------------ sparks: streaks along their own path, worked out on the card
  // iP: start, birth. iV: velocity, life. iD: weight (1 thrown, 0 drifting), width, how often again (0: once), spread
  const sparkMat = U => K.mat.shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: `attribute vec4 iP, iV, iD; uniform float t, k; uniform vec2 wind; varying float vA; varying vec2 vUv;
      vec3 at(float a) { float drag = (1. - exp(-a * .9)) / .9; vec3 p = iP.xyz + iV.xyz * (iD.x > .5 ? drag : a); p.y -= 4.9 * a * a * iD.x * .8; p.xz += wind * a * a * .4 * (1. - iD.x); p.xz += (1. - iD.x) * vec2(sin(a * 2.1 + iP.x * 7.), cos(a * 1.7 + iP.z * 5.)) * .35 * a; return p; }
      void main() { float a = t - iP.w; if (iD.z > 0.) a = mod(a, iD.z); vUv = uv; float u = a / iV.w; vA = u < 0. || u > 1. ? 0. : smoothstep(0., .06, u) * (1. - u * u) * k; if (vA <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vec3 A = (viewMatrix * vec4(at(a), 1.)).xyz, B = (viewMatrix * vec4(at(max(0., a - (iD.x > .5 ? .045 : .03))), 1.)).xyz, d = A - B; vec2 n = normalize(vec2(-d.y, d.x) + 1e-5); float w = max(iD.y, -A.z * .0013); vec3 p = mix(B, A, uv.y); p.xy += n * position.x * w * 2.; gl_Position = projectionMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying float vA; varying vec2 vUv; void main() { float e = 1. - abs(vUv.x * 2. - 1.); gl_FragColor = vec4(vec3(5., 1.9, .42) * e * vA, 1.);${OUT} }` });

  // Lumps and bent plates, for what is thrown.
  const lump = () => once('lump', () => { const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .62 + noise(x * 3 + 9, y * 3 + 9, z * 3 + 9) * .8; p.setXYZ(i, x * k, y * k * .7, z * k * 1.2); } g.computeVertexNormals(); return K.shared(g); });
  const sheet = () => once('sheet', () => { let g = new T.BoxGeometry(2, .07, 1.3, 3, 1, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .3 * Math.sin(p.getX(i) * 1.7 + p.getZ(i)) + .12 * p.getZ(i)); g = g.toNonIndexed(); g.computeVertexNormals(); return K.shared(g); });

  function effects(S, o = {}) {
    const cycle = o.cycle ?? 40, wind = o.wind || [.35, -.2], ground = o.ground || (() => 0), few = (o.amount ?? 1) * (small() ? .5 : 1), base = o.seed || 1;
    const puffs = [], flames = [], sparks = [], bits = [], glows = [], blasts = []; let power = 1, made = null, sweep = 0;
    const seedOf = (p, s) => rng((s ?? 0) * 7919 + base * 131 + Math.round(p[0] * 13 + p[1] * 3 + p[2] * 7));

    const api = {
      blasts, glows, get strength() { return Math.min(1.2, power); },
      fire({ at, size = 1, height = size * 1.9, spread = size, n = Math.ceil(3 + spread * 1.6), power: k = 1, lean = .22, light = 0, seed, when }) {
        const R = seedOf(at, seed);
        for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * spread * .5, h = height * (.55 + R() * .6) * (1 - r / spread * .5); flames.push([at[0] + Math.cos(a) * r, at[1], at[2] + Math.sin(a) * r, h, size * (.75 + R() * .6), R(), k, lean, when]); }
        glows.push({ p: V(at[0], at[1] + height * .35, at[2]), r: spread * .7 + height * 1.3, k: Math.min(1.6, .7 + size * .22) * k, light, when, w: R() * 9 }); return api;
      },
      smoke({ at, size = 2, top = size * 6, rise = 30, life = 14, n = 40, dark = .05, pale = .16, thick = .7, hot = 0, lean = 1, seed }) {
        const R = seedOf(at, seed); n = Math.max(4, n * few | 0);
        for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()), f = (i + R() * .8) / n, s = .75 + R() * .55, tone = .75 + R() * .5, turn = R() * TAU, spin = (R() - .5) * 1.2, w1 = R() * 6, w2 = R() * 6;
          puffs.push({ tile: R() * 4 | 0, run(e, t) { const u = mod(t / life + f, 1), z = lerp(size, top, Math.pow(u, .75)), b = z * .3 * r; const drift = rise * u * (.35 + u * .65) * lean;
            e.x = at[0] + Math.cos(a) * b + wind[0] * drift + Math.sin(w1 + u * 5) * z * .1; e.y = at[1] + rise * Math.pow(u, .9) + size * .2; e.z = at[2] + Math.sin(a) * b + wind[1] * drift + Math.cos(w2 + u * 5) * z * .1;
            e.s = z * s; e.c = lerp(dark, pale, u) * tone; e.a = thick * sm(0, .05, u) * (1 - sm(.4, 1, u)) * Math.min(1, power); e.heat = hot > 0 && u < .16 ? hot * (1 - u / .16) * power : 0; e.turn = turn + spin * u; } }); }
        return api;
      },
      blast({ at, size = 6, time = 0, every = cycle, to = [0, .35, 0], heat = 1, dust = at[1] - ground(at[0], at[2]) < size ? 1 : 0, debris = size * 6, sparks: ns = size * 14 * heat, light = 1, n = 26 + size * 4, seed }) {
        // two blasts never start together
        for (let again = true; again;) { again = false; for (const b of blasts) if (Math.abs(b.time - time) < GAP) { time = b.time + GAP; again = true; } }
        const R = seedOf(at, seed), Y = ground(at[0], at[2]), slow = .16 * Math.sqrt(size), hold = 1.1 * Math.sqrt(size / 4), life = 4.2 + size * .55; blasts.push({ at, size, time, every, heat, light, hold, slow }); const age = t => every ? mod(t - time, every) : t - time;
        const dir = () => { const v = V(R() - .5, R() - .5, R() - .5); while (v.lengthSq() < .01) v.set(R() - .5, R() - .5, R() - .5); return v.normalize(); };
        n = Math.max(6, n * few | 0);
        for (let i = 0; i < n; i++) { const v = dir().add(V(...to)), u0 = Math.pow(R(), .55), s = .7 + R() * .6, own = R(), turn = R() * TAU, spin = (R() - .5) * 2, tone = .7 + R() * .7, up = .5 + R() * .9;
          puffs.push({ tile: R() * 4 | 0, run(e, t) { const a = age(t); if (a < 0 || a > life) { e.a = 0; return; } const g = 1 - Math.exp(-a / slow * .8), q = a / life;
            e.x = at[0] + v.x * size * u0 * g + wind[0] * a * a * .5; e.y = Math.max(Y + .3, at[1] + v.y * size * u0 * g + up * size * .55 * (1 - Math.exp(-a * .55))); e.z = at[2] + v.z * size * u0 * g + wind[1] * a * a * .5;
            e.s = size * lerp(.3, .95 - u0 * .2, g) * s * (1 + q * .55); e.c = lerp(.05, .15, q) * tone; e.heat = heat * clamp(1.3 - u0 * .45 - own * .3 - a / hold * (.7 + u0 * .4), 0, 1) * Math.min(1.1, power); e.a = .92 * sm(0, .12, a) * (1 - sm(.35, 1, q)) * Math.min(1, power); e.turn = turn + spin * g; } }); }
        if (dust) for (let i = 0; i < 14 * few * Math.sqrt(size / 4); i++) { const a0 = R() * TAU, far = size * (1.1 + R() * 1.5), s = .8 + R() * .6, turn = R() * TAU, tone = .16 + R() * .1;
          puffs.push({ tile: R() * 4 | 0, run(e, t) { const a = age(t); if (a < 0 || a > life) { e.a = 0; return; } const g = 1 - Math.exp(-a / slow * .45), q = a / life; e.x = at[0] + Math.cos(a0) * far * g + to[0] * size * g * .5; e.z = at[2] + Math.sin(a0) * far * g + to[2] * size * g * .5; e.y = Y + size * (.12 + .2 * g + .2 * q); e.s = size * lerp(.3, .75, g) * s * (1 + q * .5); e.c = tone; e.heat = 0; e.a = .42 * sm(0, .3, a) * (1 - sm(.3, 1, q)) * Math.min(1, power); e.turn = turn + g; } }); }
        for (let i = 0; i < ns; i++) { const v = dir().add(V(to[0] * 1.2, to[1] * 1.2 + .25, to[2] * 1.2)).multiplyScalar((2.2 + R() * 3.4) * Math.sqrt(size) * 1.5); sparks.push([at[0] + v.x * .05, at[1], at[2] + v.z * .05, time + R() * .15, v.x, v.y, v.z, .7 + R() * 1.7, 1, .012 + R() * .014, every]); }
        for (let i = 0; i < debris * (small() ? .5 : 1); i++) { const v = dir().add(V(to[0] * 1.3, to[1] * 1.3 + .3, to[2] * 1.3)).multiplyScalar((1.2 + R() * 2.4) * Math.sqrt(size) * 1.6), p0 = V(at[0] + v.x * .06, Math.max(Y + .3, at[1] + v.y * .06), at[2] + v.z * .06), k = .07 + Math.pow(R(), 5) * .08 * size, flat = R() < .3;
          const h = p0.y - Y - k * .3, land = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 19.6 * h))) / 9.8, lx = p0.x + v.x * land, lz = p0.z + v.z * land; if ((o.keep || []).some(([a, b, c, d]) => lx > a && lx < c && lz > b && lz < d)) continue; bits.push({ age, every, p0, v, land, k, flat, spin: V(R() * 9 - 4.5, R() * 9 - 4.5, R() * 9 - 4.5), q: [R() * 6, R() * 6, R() * 6], c: flat ? ['#24272a', '#3a3029', '#1b1c1e'][R() * 3 | 0] : ['#6d6a64', '#57544f', '#7f7b73', '#3c3a37'][R() * 4 | 0] }); }
        return api;
      },
      embers({ at, spread = 3, rise = 7, n = 40 }) { const R = seedOf(at, 5); for (let i = 0; i < n * few; i++) { const a = R() * TAU, r = Math.sqrt(R()) * spread, life = 2.6 + R() * 3; sparks.push([at[0] + Math.cos(a) * r, at[1] + R() * .5, at[2] + Math.sin(a) * r, R() * life, (R() - .5) * .7, rise / life * (.6 + R() * .7), (R() - .5) * .7, life, 0, .011 + R() * .012, life]); } return api; },
      power(k) { power = clamp(k, 0, 1.5); if (made) { made.u.k.value = Math.min(1, power); sweep = -1; api.at(made.t); } return api; },
      refresh: () => made ? api.at(made.t) : api,
      // how much light the blasts give at second t, for a scene's own lamps
      flash(t, b) { const a = b.every ? mod(t - b.time, b.every) : t - b.time; return a < 0 ? 0 : sm(0, .2, a) * Math.exp(-Math.max(0, a - .2) / (b.hold * .75)) * b.light * power; },
      finish,
    };

    function finish() {
      const u = { t: { value: 0 }, k: { value: Math.min(1, power) }, wind: { value: new T.Vector2(...wind) } }, group = new T.Group(); group.name = 'Fire and smoke'; group.userData.keep = true; S.add(group);
      made = { u, t: 0 };
      const add = (g, m, name, order) => { const e = stay(new T.Mesh(g, m)); e.name = name; e.renderOrder = order; group.add(e); return e; };
      if (flames.length) { const n = flames.length, { g, a: [P, D] } = quads(n, ['iP', 'iD']); flames.forEach((f, i) => { P.setXYZW(i, f[0], f[1], f[2], f[3]); D.setXYZW(i, f[4], f[5], f[6], f[7]); }); made.flames = { D, n, vary: flames.some(f => f[8]) }; add(g, flameMat({ t: u.t, wind: u.wind, tint: { value: C(o.tint || '#ffffff') } }), 'Flames', 5); }
      if (sparks.length) { const n = sparks.length, { g, a: [P, W, D] } = quads(n, ['iP', 'iV', 'iD']); sparks.forEach((s, i) => { P.setXYZW(i, s[0], s[1], s[2], s[3]); W.setXYZW(i, s[4], s[5], s[6], s[7]); D.setXYZW(i, s[8], s[9], s[10], 0); }); add(g, sparkMat({ t: u.t, k: u.k, wind: u.wind }), 'Sparks', 7); }
      if (puffs.length) {
        const n = puffs.length, { g, a } = quads(n, ['iP', 'iC', 'iD']), L = o.light || {};
        const mesh = add(g, puffMat({ moon: { value: V(0, 1, 0) }, key: { value: C('#000') }, sky: { value: C('#000') }, low: { value: C('#000') }, fire: { value: C(L.fire || '#ff8a3a').multiplyScalar(L.fireK ?? 2.2) }, floorY: { value: L.floor ?? 0 } }), 'Smoke', 6);
        // lit by the scene's own sun or moon and sky, whatever its hour; light: { keyK, skyK } say how much of them
        mesh.material.onBeforeRender = function () { const d = S.sunLight, h = S.hemiLight, u = this.uniforms; if (!d || !h) return; u.moon.value.subVectors(d.position, d.target.position).normalize(); u.key.value.copy(d.color).multiplyScalar(d.intensity * (L.keyK ?? .9)); u.sky.value.copy(h.color).multiplyScalar(h.intensity * (L.skyK ?? 1)); u.low.value.copy(h.groundColor).multiplyScalar(h.intensity * .9); this.uniformsNeedUpdate = true; };
        made.puffs = { n, a, g, state: puffs.map(p => ({ tile: p.tile, a: 0, x: 0, y: 0, z: 0, s: 1, c: 0, heat: 0, turn: 0, glow: 0 })), order: new Uint32Array(n), dist: new Float32Array(n) };
        // far to near for wherever the eye is, again whenever it or the clock has moved
        const was = V(1e9), eye = V(); let shown = -1; const hook = S.scene.onBeforeRender;
        S.scene.onBeforeRender = function (r, sc, cam, rt) { hook?.call(this, r, sc, cam, rt); if (!cam.isPerspectiveCamera || !(cam.layers.mask & 1) || !mesh.visible) return; eye.setFromMatrixPosition(cam.matrixWorld); if (shown === sweep && eye.distanceTo(was) < .5) return; shown = sweep; was.copy(eye); sort(eye); };
      }
      for (const flat of [false, true]) { const L = bits.filter(b => b.flat === flat); if (!L.length) continue; const m = new T.InstancedMesh(flat ? sheet() : lump(), K.mat({ roughness: flat ? .5 : .95, metalness: flat ? .55 : 0 }), L.length); m.name = flat ? 'Thrown plates' : 'Thrown stone'; L.forEach((b, i) => m.setColorAt(i, C(b.c))); stay(m); m.castShadow = m.receiveShadow = true; group.add(m); (made.bits = made.bits || []).push({ m, L }); }
      // lamps: the steadiest few fires that ask for one, and two that go where the blasts are
      made.lamps = glows.filter(g => g.light).map(g => { const l = K.lamp('fire', '#ff8a3c', 1, g.light, 1.3); l.position.copy(g.p); l.position.y += .8; group.add(l); return { l, g }; });
      made.flash = blasts.some(b => b.light && b.heat) ? [0, 1].map(() => { const l = K.lamp('fire', '#ffa050', 0, 60, 1.2); group.add(l); return l; }) : [];
      S.up(t => api.at(t)); api.at(S.t || 0); api.group = group; return api;
    }
    function sort(eye) {
      const { n, a: [P, W, D], state, order, dist, g } = made.puffs; let live = 0;
      for (let i = 0; i < n; i++) { const e = state[i]; if (e.a > .004) { dist[i] = (e.x - eye.x) ** 2 + (e.y - eye.y) ** 2 + (e.z - eye.z) ** 2; order[live++] = i; } }
      order.subarray(0, live).sort((i, j) => dist[j] - dist[i]);
      for (let k = 0; k < live; k++) { const e = state[order[k]], q = k * 4; P.array[q] = e.x; P.array[q + 1] = e.y; P.array[q + 2] = e.z; P.array[q + 3] = e.s; W.array[q] = e.c; W.array[q + 1] = e.c * .97; W.array[q + 2] = e.c * .95; W.array[q + 3] = e.a; D.array[q] = e.turn; D.array[q + 1] = e.tile; D.array[q + 2] = e.heat; D.array[q + 3] = e.glow; }
      g.instanceCount = live; P.needsUpdate = W.needsUpdate = D.needsUpdate = true;
    }
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = V(), Z = V();
    api.at = t => {
      if (!made) return api; made.t = t; made.u.t.value = t; sweep++;
      const flash = blasts.map(b => api.flash(t, b) * b.heat), beat = g => 1 + .06 * Math.sin(t * 7.1 + g.w) + .04 * Math.sin(t * 11.3 + g.w * 3);
      if (made.puffs) { const st = made.puffs.state; for (let i = 0; i < st.length; i++) { const e = st[i]; puffs[i].run(e, t); if (e.a <= .004) continue; let k = 0; for (const g of glows) { const d2 = (e.x - g.p.x) ** 2 + (e.y - g.p.y) ** 2 + (e.z - g.p.z) ** 2, r = g.r; if (d2 < r * r * 9) k += g.k * (g.now ?? 1) * power / (1 + d2 / (r * r) * 3); } for (let q = 0; q < blasts.length; q++) if (flash[q] > .01) { const b = blasts[q], r = b.size * 1.6, d2 = (e.x - b.at[0]) ** 2 + (e.y - b.at[1]) ** 2 + (e.z - b.at[2]) ** 2; k += 1.8 * flash[q] / (1 + d2 / (r * r) * 2.4); } e.glow = Math.min(2.6, k); } }
      for (const g of glows) if (g.when) g.now = clamp(g.when(t), 0, 1);
      if (made.flames && (made.flames.k !== power || made.flames.vary)) { made.flames.k = power; flames.forEach((f, i) => made.flames.D.setZ(i, f[6] * Math.min(1.25, power) * (f[8] ? clamp(f[8](t), 0, 1) : 1))); made.flames.D.needsUpdate = true; }
      for (const { m, L } of made.bits || []) { L.forEach((b, i) => { const a = b.age(t), on = a >= 0 && power > .02; const f = Math.min(a, b.land), out = b.every ? sm(b.every - .1, b.every - 1.6, a) : 1; Z.setScalar(on ? b.k * out : 0); P.set(b.p0.x + b.v.x * f, b.p0.y + b.v.y * f - 4.9 * f * f, b.p0.z + b.v.z * f); E.set(b.q[0] + b.spin.x * f, b.q[1] + b.spin.y * f, b.q[2] + b.spin.z * f); if (b.flat) { const e = sm(b.land * .8, b.land, a); E.x *= 1 - e; E.z *= 1 - e; } m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), Z)); }); m.instanceMatrix.needsUpdate = true; }
      for (const { l, g } of made.lamps) l.intensity = 1.5 * g.k * (g.now ?? 1) * beat(g) * power;
      if (made.flash.length) { const top = flash.map((f, i) => [f * blasts[i].size, i]).sort((a, b) => b[0] - a[0]); made.flash.forEach((l, i) => { const [w, q] = top[i] || [0, 0]; if (w < .01) { l.intensity = 0; return; } const b = blasts[q]; l.position.set(b.at[0], b.at[1] + b.size * .4, b.at[2]); l.distance = b.size * 11; l.intensity = 5 * flash[q]; }); }
      return api;
    };
    return api;
  }

  // ------------------------------------------------------------------ buildings that break
  // Everything is one mesh a material. Each piece keeps its own run of vertices, and only the pieces that move are written again.
  const LEVELS = { intact: 0, damaged: .25, breached: .5, partial: .75, collapsed: 1 };
  function structure(S, o = {}) {
    const R = rng(o.seed || 7), hits = o.hits || [], ground = o.ground || (() => 0), lays = new Map(), parts = [], root = new T.Group(); root.name = o.name || 'Structure'; S.add(root);
    let level = -1, sooted = -1, pinned = null; const reach = p => { let d = 9; for (const h of hits) d = Math.min(d, Math.hypot(p.x - h.at[0], (p.y - h.at[1]) * .8, p.z - h.at[2]) / h.r); return hits.length ? d : R() * 2; };
    // The level at which a piece gives way: sooner near a hit, later the stronger it is. Everything but the footings goes by level 1.
    const yields = (c, hold) => clamp(.06 + hold * .3 + .3 * Math.pow(reach(c), .85) + (R() - .5) * .13, .05 + hold * .12, .94);
    const lay = m => { let l = lays.get(m); if (!l) lays.set(m, l = { p: [], n: [], u: [], c: [] }); return l; };
    // tris: flat list of { p: [9 numbers], n, u } gathered by the makers below
    function add(m, p, n, u, { hold = .4, fall = 'out', out = null, tint = 1, col, thr, settle, dim = 0 } = {}) {
      const l = lay(m), i0 = l.p.length / 3, cnt = p.length / 3, c = V(), box = new T.Box3(); for (let i = 0; i < cnt; i++) box.expandByPoint(P0.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); box.getCenter(c); const size = box.getSize(V());
      const t = Array.isArray(tint) ? tint : [tint, tint, tint], k = col ? C(col) : null; for (const q of p) l.p.push(q); for (const q of n) l.n.push(q); for (const q of u) l.u.push(q); for (let i = 0; i < cnt; i++) l.c.push(...(k ? [k.r * t[0], k.g * t[1], k.b * t[2]] : t));
      const e = { m, i0, cnt, c, size, hold, fall, out, thr: thr ?? yields(c, hold), r: [R(), R(), R(), R(), R()], u: -1, settle, dim }; parts.push(e); return e;
    }
    const P0 = V();
    const api = {
      root, parts, hits,
      part(m, geo, op = {}) { const g = geo.index ? geo.toNonIndexed() : geo, u = g.attributes.uv; return add(m, g.attributes.position.array, g.attributes.normal.array, u ? u.array : new Float32Array(g.attributes.position.count * 2), op); },
      // Four corners in order round the outer face; its front is the side they run counter-clockwise on.
      panel(m, [A, B, D, E], { thick = .3, cell = 1.8, hold = .4, fall = 'out', uv = 4, jag = .32, tint = 1, col, nx, ny, chain = true, back = true, dim = 0 } = {}) {
        const a = V(...A), b = V(...B), d = V(...D), e = V(...E), w = a.distanceTo(b), h = a.distanceTo(e), n = V().crossVectors(b.clone().sub(a), e.clone().sub(a)).normalize(), out = [n.x, n.z];
        nx = nx || Math.max(1, Math.round(w / cell)); ny = ny || Math.max(1, Math.round(h / cell)); const at = (u, v) => a.clone().lerp(b, u).lerp(e.clone().lerp(d, u), v), pts = [];
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = (i + (i && i < nx ? (R() - .5) * jag * 2 : 0)) / nx, v = (j + (j && j < ny ? (R() - .5) * jag * 2 : 0)) / ny; pts.push([at(u, v), u * w / (uv[0] || uv), v * h / (uv[1] || uv)]); }
        const made = [];
        for (let i = 0; i < nx; i++) { let below = null; for (let j = 0; j < ny; j++) {
          const q = [pts[j * (nx + 1) + i], pts[j * (nx + 1) + i + 1], pts[(j + 1) * (nx + 1) + i + 1], pts[(j + 1) * (nx + 1) + i]], F = q.map(z => z[0]), G = F.map(z => z.clone().addScaledVector(n, -thick)), p = [], N = [], U = [];
          const tri = (x, y, z, nn, ux, uy, uz) => { p.push(x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z); for (let s = 0; s < 3; s++) N.push(nn.x, nn.y, nn.z); U.push(...ux, ...uy, ...uz); }, uvs = q.map(z => [z[1], z[2]]), neg = n.clone().negate();
          tri(F[0], F[1], F[2], n, uvs[0], uvs[1], uvs[2]); tri(F[0], F[2], F[3], n, uvs[0], uvs[2], uvs[3]); if (back) { tri(G[0], G[2], G[1], neg, uvs[0], uvs[2], uvs[1]); tri(G[0], G[3], G[2], neg, uvs[0], uvs[3], uvs[2]); }
          for (let s = 0; s < 4; s++) { const x = F[s], y = F[(s + 1) % 4], x2 = G[s], y2 = G[(s + 1) % 4], sn = V().crossVectors(y.clone().sub(x), n).normalize(), r = thick / (uv[0] || uv); tri(x, x2, y2, sn, uvs[s], [uvs[s][0] + r, uvs[s][1] + r], [uvs[(s + 1) % 4][0] + r, uvs[(s + 1) % 4][1] + r]); tri(x, y2, y, sn, uvs[s], [uvs[(s + 1) % 4][0] + r, uvs[(s + 1) % 4][1] + r], uvs[(s + 1) % 4]); }
          const shade = .93 + R() * .1, t = Array.isArray(tint) ? tint.map(z => z * shade) : tint * shade, it = add(m, p, N, U, { hold, fall, out, tint: t, col, dim });
          if (chain && below) it.thr = Math.min(it.thr, below.thr + .1);   // little stays up once what carried it is gone
          below = it; made.push(it);
        } } return made;
      },
      wall(m, { a, b, y0 = 0, y1, thick = .4, ...op }) { return api.panel(m, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], { thick, ...op }); },
      finish() {
        for (const [m, l] of lays) { const g = new T.BufferGeometry(); for (const [k, s, n] of [['position', l.p, 3], ['normal', l.n, 3], ['uv', l.u, 2], ['color', l.c, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(s, n)); m.vertexColors = true;
          l.p = Float32Array.from(l.p); l.n = Float32Array.from(l.n); l.c = Float32Array.from(l.c); l.mesh = new T.Mesh(g, m); l.mesh.name = root.name + (m.name ? ' ' + m.name : ''); l.mesh.castShadow = l.mesh.receiveShadow = true; Object.assign(l.mesh.userData, { keep: true, dynamic: true, noContact: true }); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.15; root.add(l.mesh); }
        // where each piece comes to rest: in the order they give way, on what is already there
        const heap = new Map(), key = (x, z) => Math.round(x / 2.5) + ',' + Math.round(z / 2.5);
        for (const e of [...parts].sort((p, q) => p.thr - q.thr)) {
          const [r0, r1, r2, r3, r4] = e.r, s = e.size, big = Math.max(s.x, s.y, s.z), thin = Math.min(s.x, s.y, s.z), up = e.c.y - ground(e.c.x, e.c.z), go = e.fall === 'out' && e.out ? (r0 < .3 ? -1 : 1) * (.6 + r1 * r1 * (2 + up * .55)) : 0;
          e.to = V(e.c.x + (e.out ? e.out[0] * go : 0) + (r2 - .5) * (1.2 + up * .16), 0, e.c.z + (e.out ? e.out[1] * go : 0) + (r3 - .5) * (1.2 + up * .16)); const k = key(e.to.x, e.to.z), was = heap.get(k) || 0, y = ground(e.to.x, e.to.z); e.to.y = y + was + Math.min(1.1, thin * .5 + big * .12); heap.set(k, Math.min(3.4, was + thin * .55 + big * .05));
          // lie down on the broad side: a turn that takes the thinnest direction to upright, then some disorder
          const flat = s.y === thin || e.fall === 'down' && s.y < big * .4 ? V(0, 1, 0) : e.out ? V(e.out[0], 0, e.out[1]) : s.x < s.z ? V(1, 0, 0) : V(0, 0, 1); if (flat.lengthSq() < .1) flat.set(0, 1, 0); flat.normalize();
          e.q = new T.Quaternion().setFromUnitVectors(flat, V((r3 - .5) * .7, 1, (r4 - .5) * .7).normalize()).premultiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), (r2 - .5) * 2.4));
        }
        api.set(o.level ?? 0); return api;
      },
      get level() { return level; },
      // how(part): how far down a piece is, 0 to 1. Without it, whatever this level brings down has landed
      set(L, how) {
        L = clamp(L, 0, 1); if (L === level && !how) return api; const soot = Math.abs(L - sooted) > .04 || (L === 0) !== (sooted === 0); level = L; const M = new T.Matrix4(), Q = new T.Quaternion(), I = new T.Quaternion(), at = V(), v = V(), touched = new Map(), faded = [];
        for (const e of parts) {
          const u = how ? how(e) : L >= e.thr ? 1 : 0; if (u === e.u) continue; e.u = u; if (e.dim) faded.push(e); const l = lays.get(e.m), pos = l.mesh.geometry.attributes.position, nor = l.mesh.geometry.attributes.normal, f = u * u;
          at.set(lerp(e.c.x, e.to.x, u), lerp(e.c.y, e.to.y, f), lerp(e.c.z, e.to.z, u)); Q.copy(I).slerp(e.q, sm(0, 1, u)); M.makeRotationFromQuaternion(Q);
          for (let i = e.i0; i < e.i0 + e.cnt; i++) { const k = i * 3; v.set(l.p[k] - e.c.x, l.p[k + 1] - e.c.y, l.p[k + 2] - e.c.z).applyMatrix4(M).add(at); pos.array[k] = v.x; pos.array[k + 1] = v.y; pos.array[k + 2] = v.z; v.set(l.n[k], l.n[k + 1], l.n[k + 2]).applyMatrix4(M); nor.array[k] = v.x; nor.array[k + 1] = v.y; nor.array[k + 2] = v.z; }
          const w = touched.get(l) || [1e9, 0]; w[0] = Math.min(w[0], e.i0); w[1] = Math.max(w[1], e.i0 + e.cnt); touched.set(l, w);
        }
        for (const [l, [a, b]] of touched) for (const k of ['position', 'normal']) { const q = l.mesh.geometry.attributes[k], r = q.updateRange, on = r.count > 0, i0 = on ? Math.min(r.offset, a * 3) : a * 3, i1 = on ? Math.max(r.offset + r.count, b * 3) : b * 3; r.offset = i0; r.count = i1 - i0; q.needsUpdate = true; }   // with what still waits to be sent
        // soot round the hits, and lit glass that has gone out
        const K0 = sm(0, .3, L), shade = e => { const l = lays.get(e.m), c = l.mesh.geometry.attributes.color, off = 1 - e.dim * e.u; for (let i = e.i0; i < e.i0 + e.cnt; i++) { let k = 0; for (const h of hits) { const d2 = ((l.p[i * 3] - h.at[0]) ** 2 + ((l.p[i * 3 + 1] - h.at[1]) * .6) ** 2 + (l.p[i * 3 + 2] - h.at[2]) ** 2) / (h.r * h.r); if (d2 < 4) k = Math.max(k, Math.exp(-d2 * 2)); } const s = (1 - .6 * k * K0) * off; c.array[i * 3] = l.c[i * 3] * s; c.array[i * 3 + 1] = l.c[i * 3 + 1] * s; c.array[i * 3 + 2] = l.c[i * 3 + 2] * s; } c.needsUpdate = true; };
        if (soot) sooted = L; for (const e of soot ? parts : faded) shade(e);
        return api;
      },
      pin(L) { pinned = L; if (L != null) api.set(L); return api; },
      // The level as a function of the scene's own clock, for a loop of `loop` seconds in which it only rises. Each piece falls, as fast
      // as a stone does, from the moment its turn comes.
      play(f, loop = 60) {
        const n = Math.ceil(loop * 30), at = Float32Array.from({ length: n + 1 }, (_, i) => f(i / n * loop)); for (const e of parts) { let i = 0; while (i <= n && at[i] < e.thr) i++; e.t0 = i ? i > n ? Infinity : i / n * loop : -Infinity; e.dur = Math.sqrt(2 * Math.max(.4, e.c.y - e.to.y) / 9.8) * (1.05 + e.r[1] * .3); }
        S.up(t => { if (pinned != null) return; const s = mod(t, loop); api.set(f(s), e => clamp((s - e.t0) / e.dur, 0, 1)); }); return api;
      },
    };
    return api;
  }

  // Loose heaps of stone and slab that are part of the ground from the start.
  function rubble(S, heaps, o = {}) {
    const R = rng(o.seed || 3), ground = o.ground || (() => 0), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), L = [];
    for (const { at, r, n, h = r * .25, big = .5 } of heaps) for (let i = 0; i < n; i++) { const a = R() * TAU, d = Math.pow(R(), .7) * r, x = at[0] + Math.cos(a) * d, z = at[1] + Math.sin(a) * d, k = .05 + Math.pow(R(), 4) * big; L.push([M.compose(V(x, ground(x, z) + h * Math.pow(1 - d / r, 1.3) * R() + k * .25, z), Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6)), V(k * (.7 + R()), k * (.5 + R() * .6), k * (.7 + R()))).clone(), C((o.colours || ['#6d6a64', '#57544f', '#7f7b73', '#4a4743'])[R() * 4 | 0])]); }
    const m = new T.InstancedMesh(lump(), K.mat({ roughness: .95 }), L.length); L.forEach(([a, c], i) => { m.setMatrixAt(i, a); m.setColorAt(i, c); }); m.name = o.name || 'Rubble'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = m.userData.noContact = true; S.add(m); return m;
  }
  return { effects, structure, rubble, LEVELS, GAP };
})();
