// 616 | a whip with a current running down it, sparks, and the line it scores in the ground. Load after core/effects.js, which
// describes the options every effect takes (intensity, seed, colour, time, lights, parent, set, update, dispose). dev/wreck.html shows them.
// Points here are in the scene's own metres, not in the effect's frame.
//
// EFFECTS.whip(S, { points, ... })       a braided cable along points [[x, y, z], ...], from the hand to the tip, a smooth curve through them
//   thickness  of the cable in metres (.028)       cable  its colour, '' for none          colour  of the light round it (the core is white)
//   charge     u => 0..1 how strongly the current shows at u (0 the hand, 1 the tip); default: more toward the tip
//   flare      size of the light at the tip, in metres (.5; 0 none)                         arcs    threads that jump along and off the cable (14)
//   ground     height of the ground: arcs reach down to it from where the cable is low      sway    metres the cable moves about (0)
//   flow       how fast the light runs down it (1)                                          rate    new ways the arcs take a second (2, at most 3)
//   The handle has at(u, t): the point of the cable there, to hang sparks or a hand on.
//
// EFFECTS.sparks(S, { position, direction, ... })      hot metal thrown off: streaks that fall, bounce once and die
//   n (90)  speed (6 m/s)  spread (.6: 0 a jet, 1 every way)  life (.9 s)  floor  the ground's height  width (.006)
//   mode    'stream' (default) goes on for ever; 'burst' throws all of them at the start, and arranges itself so that the still shows it
//   drops   how many of them are heavy, slow drops of molten metal, 0 to 1 (.15)
//
// EFFECTS.score(S, { points, y, ... })   a molten line cut into the ground along points [[x, z], ...], the last one the newest
//   width (.05)   heat  1 fresh, 0 cold and black           lay  height above y (.02)
//
// All of it is worked out from t and the seed, so a still, a loop and a slider agree. Nothing flashes: lights waver by a tenth.
(() => {
  'use strict';
  const { T, PI, V, clamp, mix, ss, lite, u, OUT, ribbon, flares, start, jagged, flat, part, TAIL } = EFFECTS.kit, a = V(), b = V(), c = V();
  const vec = p => p.isVector3 ? p.clone() : V(...p);
  const LINE = {
    fpars: 'uniform float fxK, fxGo;',
    frag: `float d = abs( vR.x ), k = vR.w * fxK; if ( k < .002 ) discard; vec3 c; float al;
      if ( vK.x > .5 ) { float g = 1. - d; g = g * g * g; float n = .6 + .8 * n3( vec3( vR.z * 2.3 - fxGo * .6, fxSeed, fxT * .25 ) ).r; k *= n; c = fxC * g * k * mix( .5, .85, fxDay ); al = g * min( k, 1. ) * .55 * fxDay; }
      else { float n = n3( vec3( vR.z * 5. - fxGo * 1.6, fxSeed * 1.7, vK.y * .37 ) ).r, run = .45 + 1.1 * smoothstep( .35, .75, n ); k *= vK.y > .5 ? 1. : run; float core = 1. - smoothstep( .12, .5, d ), sh = exp( - d * d * 5. ) * ( 1. - d );
        c = ( vec3( 1. ) * core * 4. + hotC( fxC, .4 ) * core * 1.6 + fxC * sh * 1.7 ) * k; al = ( core + sh * mix( .15, .9, fxDay ) ) * min( k, 1. ); }
      put( c, al ); ${OUT}`,
  };

  EFFECTS.whip = (S, opts = {}) => start(S, 'whip', { lights: 1, ...opts }, {
    defaults: { colour: '#ffbe4d', thickness: .028, cable: '#d9d4c6', flare: .5, arcs: 14, sway: 0, flow: 1, rate: 2 }, made: ['points', 'thickness', 'cable', 'arcs', 'ground'], loose: true,
    build(h) {
      const o = h.options; h.curve = new T.CatmullRomCurve3(o.points.map(vec), false, 'centripetal'); h.len = h.curve.getLength(); h.N = Math.round(clamp(h.len * (lite() ? 16 : 30), 24, lite() ? 90 : 200));
      h.rest = h.curve.getSpacedPoints(h.N); h.charge = o.charge || (x => .35 + .65 * x * x);
      const fr = h.curve.computeFrenetFrames(h.N, false); h.nor = fr.normals; h.bin = fr.binormals;
      h.at = (x, t = h.clock(h.t)) => { const i = clamp(x, 0, 1) * h.N, j = Math.min(h.N - 1, Math.floor(i)), f = i - j; return point(h, j, t, V()).lerp(point(h, j + 1, t, b), f); };
      if (o.cable) {                                                                        // three strands laid round one another, with a collar every so often
        const m = new T.MeshStandardMaterial({ color: o.cable, roughness: .42, metalness: .35 }); m.name = 'Whip cable'; const K5 = 5, n = (h.N + 1) * K5 * 3, g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage));
        for (let s = 0; s < 3; s++) for (let i = 0; i < h.N; i++) for (let j = 0; j < K5; j++) { const q = (x, y) => (s * (h.N + 1) + x) * K5 + y % K5; I.push(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i, j), q(i + 1, j + 1), q(i + 1, j)); } g.setIndex(I);
        h.cable = part(h, new T.Mesh(g, m), 0); h.cable.castShadow = true; h.cable.frustumCulled = false; h.cable.onBeforeRender = () => {};
      } else h.cable = null;
      h.lines = ribbon(h, 'Whip light', { ...LINE, min: 1.8, order: 7, uniforms: { fxK: u(1), fxGo: u(0) } });
      h.flare = flares(h, 6, 9); h.drawn = null;
    },
    run(h, t) {
      const o = h.options, I = h.U.fxI.value, N = h.N, r = o.thickness / 2, P = []; for (let i = 0; i <= N; i++) P.push(point(h, i, t, V()));
      if (h.cable && !(h.drawn != null && !o.sway)) {
        const p = h.cable.geometry.attributes.position, n = h.cable.geometry.attributes.normal, per = o.thickness * 5.5; let v = 0;
        for (let s = 0; s < 3; s++) for (let i = 0; i <= N; i++) { const w = i / N * h.len / per * 2 * PI + s * 2.094, taper = 1 - .45 * ss(.7, 1, i / N), R = r * .56 * taper, q = r * .52 * taper; a.copy(P[i]).addScaledVector(h.nor[i], Math.cos(w) * q).addScaledVector(h.bin[i], Math.sin(w) * q); for (let j = 0; j < 5; j++) { const e = j / 5 * 2 * PI; c.set(0, 0, 0).addScaledVector(h.nor[i], Math.cos(e)).addScaledVector(h.bin[i], Math.sin(e)); p.setXYZ(v, a.x + c.x * R, a.y + c.y * R, a.z + c.z * R); n.setXYZ(v++, c.x, c.y, c.z); } }
        p.needsUpdate = n.needsUpdate = true; h.drawn = t;
      }
      const L = [], way = flat(P), s = r * 1.5; h.lines.material.uniforms.fxK.value = Math.min(I, 1.5); h.lines.material.uniforms.fxGo.value = t * o.flow;
      L.push({ p: way, w: x => s * (.8 + .5 * h.charge(x)), k: x => h.charge(x) }, { p: way, w: x => .06 + .16 * h.charge(x), k: x => h.charge(x) * .8, kind: 1 });
      // arcs: each jumps from one place on the cable to another, or to the ground under it, and takes a new way in its own time
      const rate = clamp(o.rate, .1, 3), low = o.ground != null; for (let i = 0; i < o.arcs * (lite() ? .6 : 1); i++) { const x = t * rate + i * .381, g = Math.floor(x), f = x - g, R = K.rng(o.seed * 7919 + i * 131 + g * 17), at = Math.pow(R(), .6), n = Math.min(N, Math.floor(at * N)), A = P[n], k = Math.sin(PI * clamp(f * 1.02)) * (.35 + .65 * h.charge(at)); let B;
        if (low && A.y - o.ground < .75 && R() < .6) B = a.set(A.x + (R() - .5) * .7, o.ground + .01, A.z + (R() - .5) * .7).clone(); else { B = P[clamp(n + Math.round((R() < .5 ? -1 : 1) * (.08 + .22 * R()) * N / h.len), 0, N)].clone(); B.x += (R() - .5) * .1; B.y += (R() - .5) * .1; B.z += (R() - .5) * .1; }
        L.push({ p: flat(jagged(A, B, 16, .34, R)), w: s * .34, k: x_ => k * (1 - .5 * x_), id: 1 }); }
      h.lines.fill(L); const wav = .95 + .05 * Math.sin(t * 5.1 + o.seed), F = []; if (o.flare > 0) F.push({ at: P[N], size: o.flare, k: 1.15 * wav * I, hot: .95, rays: .8, seed: 2 + o.seed });
      for (let i = 0; i < 3; i++) { const x = ((t * .55 * o.flow + i / 3 + o.seed * .17) % 1 + 1) % 1, n = Math.round(x * N); F.push({ at: P[n], size: .07 + .05 * h.charge(x), k: .8 * h.charge(x) * Math.min(1, 6 * x, 6 * (1 - x)) * I, hot: .8, rays: .4, seed: 5 + i }); }
      h.flare.put(F); a.copy(P[N]); a.y += .12; h.light(0, a, 2.6 * wav * I * Math.min(1, o.flare * 2), 3.2);
    },
  });
  // Where point i of the cable is at second t: the way it was given, and a slow wave running down it that leaves both ends where they are.
  function point(h, i, t, out) { const o = h.options, x = i / h.N; out.copy(h.rest[i]); if (o.sway) { const e = Math.sin(PI * x) * o.sway, w = x * 7 - t * 2.4 + o.seed; out.addScaledVector(h.nor[i], Math.sin(w) * e).addScaledVector(h.bin[i], Math.cos(w * .8 + 1) * e * .7); if (o.ground != null) out.y = Math.max(out.y, o.ground + o.thickness * .6); } return out; }

  EFFECTS.sparks = (S, opts = {}) => start(S, 'sparks', { lights: 0, ...opts }, {
    defaults: { colour: '#ffb347', n: 90, speed: 6, spread: .6, life: .9, width: .006, mode: 'stream', drops: .15 }, made: ['n', 'speed', 'spread', 'life', 'drops', 'mode'], loose: true, peak: h => h.options.mode === 'burst' ? h.options.life * .35 : (S.still ?? 6),
    build(h) {
      const o = h.options, R = K.rng(o.seed * 577 + 31), n = Math.round(o.n * (lite() ? .5 : 1)), d = o.direction, q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d); h.s = [];
      for (let i = 0; i < n; i++) { const w = R() * 2 * PI, e = Math.acos(1 - 2 * R() * clamp(o.spread * .5, 0, 1)), drop = R() < o.drops, v = V(Math.sin(e) * Math.cos(w), Math.cos(e), Math.sin(e) * Math.sin(w)).applyQuaternion(q).multiplyScalar(o.speed * (drop ? .2 + .25 * R() : .35 + .65 * R())); h.s.push({ v, drop, life: o.life * (.45 + .55 * R()) * (drop ? 1.4 : 1), ph: R(), w: o.width * (drop ? 2 : .6 + .7 * R()), kick: .2 + .3 * R(), j: [(R() - .5) * .06, (R() - .5) * .06, (R() - .5) * .06] }); }
      h.lines = ribbon(h, 'Sparks', { min: 1.3, order: 8, fpars: 'uniform float fxK;', frag: `float d = abs( vR.x ), k = vR.w * fxK; if ( k < .004 ) discard; float g = 1. - smoothstep( .3, 1., d ), heat = clamp( k, 0., 1. ); vec3 c = mix( vec3( 1., .2, .02 ), hotC( fxC, heat ), heat ) * g * ( .7 + 1.4 * heat ); put( c * mix( .7, 1., vK.z ), g * mix( .35, .95, fxDay ) * smoothstep( 0., .25, k ) ); ${OUT}`, uniforms: { fxK: u(1) } });
    },
    run(h, t) {
      const o = h.options, L = [], P = o.position, G = 9.81, fl = o.floor; h.lines.material.uniforms.fxK.value = h.U.fxI.value;
      const where = (s, x, out) => { const y0 = P.y + s.j[1]; let y = y0 + s.v.y * x - G * x * x / 2, k = x; if (fl != null && y < fl) { const th = (s.v.y + Math.sqrt(Math.max(0, s.v.y * s.v.y + 2 * G * (y0 - fl)))) / G, up = (G * th - s.v.y) * s.kick, e = Math.min(x - th, 2 * up / G); y = fl + .008 + Math.max(0, up * e - G * e * e / 2); k = th + (x - th) * .55; } return out.set(P.x + s.j[0] + s.v.x * k, y, P.z + s.j[2] + s.v.z * k); };
      for (const s of h.s) { let x; if (o.mode === 'burst') { x = t; if (x < 0 || x > s.life) continue; } else x = ((t / s.life + s.ph) % 1 + 1) % 1 * s.life; const k = Math.pow(1 - x / s.life, .7), p = []; for (const e of [0, .5, 1]) { where(s, Math.max(0, x - e * (s.drop ? .012 : .028)), a); p.push(a.x, a.y, a.z); } L.push({ p, w: s.w, k: q => k * (1 - .8 * q) }); }
      h.lines.fill(L); if (h.lights.length) { a.copy(P); h.light(0, a, 1.8 * h.U.fxI.value * (o.mode === 'burst' ? clamp(1 - t / o.life) * (t >= 0 ? 1 : 0) : 1), 2.5); }
    },
  });

  EFFECTS.score = (S, opts = {}) => start(S, 'score', { lights: 0, ...opts }, {
    defaults: { colour: '#ff8a2a', width: .05, heat: 1, y: 0, lay: .02 }, made: ['points', 'width', 'y', 'lay'], loose: true,
    build(h) {
      const o = h.options, R = K.rng(o.seed * 31 + 3), C = new T.CatmullRomCurve3(o.points.map(p => V(p[0], o.y + o.lay, p[1]))), n = Math.max(12, Math.round(C.getLength() / .07)), P = [], D = [];
      const J = Array.from({ length: Math.ceil(n / 4) + 3 }, () => [(R() - .5) * o.width * .8, .6 + .7 * R()]), j = Array.from({ length: n + 1 }, (_, i) => { const k = i / 4, m = Math.floor(k), e = ss(0, 1, k - m); return [0, 1].map(q => mix(J[m][q], J[m + 1][q], e)); }); for (let i = 0; i < n; i++) { const q = [i, i + 1].map(k => { const x = k / n, p = C.getPoint(x), t = C.getTangent(x), w = o.width * 2.6 * j[k][1] * Math.min(1, 10 * x + .2, 10 * (1 - x) + .35), m = j[k][0]; return [-1, 1].map(s => [p.x - t.z * (s * w + m), p.y, p.z + t.x * (s * w + m), s, x]); }); for (const v of [q[0][0], q[0][1], q[1][1], q[0][0], q[1][1], q[1][0]]) { P.push(v[0], v[1], v[2]); D.push(v[3], v[4]); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new T.Float32BufferAttribute(D, 2)); h.heat = u(1);
      const m = EFFECTS.kit.shader(h, 'Score', `attribute vec2 aD; varying vec2 vD; varying vec3 vP; void main() { vD = aD; vP = position; vec4 mv = modelViewMatrix * vec4( position, 1. ); vFar = - mv.z; mv.xyz *= .998; gl_Position = projectionMatrix * mv; ${EFFECTS.kit.LOGV} }`,
        `varying vec2 vD; varying vec3 vP; uniform float fxHeat; void main() { ${TAIL} float d = abs( vD.x ), n = n3( vP * 1.9 ).r, f = n3( vP * 7. ).a, hot = fxHeat * smoothstep( .1, 1., vD.y + .35 * ( n - .5 ) ) * fxI, core = 1. - smoothstep( .1, .3 + .15 * f, d ), char = ( 1. - smoothstep( .3, 1., d + .5 * ( f - .5 ) ) ) * .82;
          vec3 c = vec3( .012 ) * char + mix( vec3( .8, .07, .01 ), hotC( fxC, .7 ), hot ) * core * hot * 1.6; put( c, max( char, core ) ); ${OUT} }`, { fxHeat: h.heat }, { side: T.DoubleSide }); part(h, new T.Mesh(g, m), 4);
    },
    apply(h) { h.heat.value = h.options.heat; }, run() {},
  });
})();
