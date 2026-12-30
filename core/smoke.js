// 616 | smoke, dust, vapour and fire. Load after lib.js and pile.js.
//
//   SMOKE.air(S, puffs, sun, few)   puffs that stay where they are, in one draw, lit by the sun and shaded by the puffs between
//   SMOKE.plumes(S, { spots, wind, sun, few, seed, haze })     smoke and fire that rise from set places and drift, in one draw
//   SMOKE.falling(S, { spots, wind, few, seed })               pieces and sparks thrown from set places, in three draws
//     A spot: { from: Object3D or [x, y, z], at: [x, y, z] in its frame, size (metres), smoke, fire, debris, sparks (0 to 2 each), rise (metres),
//     tone (0 soot, 1 steam), out: [x, y, z] which way things are thrown, in its frame, floor: true where they come to rest }
//     Both give back { update(t), set({ wind, ... }), dispose() }. All motion is a function of t alone, so a still is the same every time.
//   SMOKE.bits()                    { chunk, plate, spark }: shapes for what is thrown about, to be instanced
window.SMOKE = (() => {
  'use strict';
  const T = THREE, { rng, C, cv, std } = K, { noise, fbm, once, V, lerp, clamp, sm } = PILE, TAU = Math.PI * 2;

  // Each puff is a card that faces the eye, with the shape of a billow painted on it: its slope in red and green, a pattern for the
  // heat in blue, how thick it is in alpha. The sun lights it by that slope, less what the puffs between it and the sun take away.
  const billows = () => once('billows', () => {
    const n = 256, c = cv(n * 2, n * 2, () => {}), g = c.getContext('2d'), im = g.createImageData(n * 2, n * 2), h = new Float32Array(n * n);
    for (let k = 0; k < 4; k++) {
      const ox = (k % 2) * n, oy = (k >> 1) * n, bill = (x, y, z, o = 5) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { const v = noise(x, y, z) * 2 - 1; s += a * Math.sqrt(v * v + .006); t += a; a *= .5; x = x * 2.05 + 3; y = y * 2.05 + 5; z += 7; } return s / t; };
      const den = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, r = Math.hypot(x, y), b = Math.min(1, bill(x * 2.3 + 9 + k * 17, y * 2.3 + 9, k * 5.3) * 1.9), e = 1 - r * 1.1 - (1 - b) * .6; den[j * n + i] = Math.pow(sm(-.2, .5, e), 1.25) * sm(1, .8, r); h[j * n + i] = Math.sqrt(Math.max(0, 1.05 - r * r)) * .6 + bill(x * 1.9 + 9 + k * 17, y * 1.9 + 9, k * 5.3, 3) * .5; }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = ((j + oy) * n * 2 + i + ox) * 4, a = h[j * n + Math.min(n - 1, i + 1)] - h[j * n + Math.max(0, i - 1)], b = h[Math.min(n - 1, j + 1) * n + i] - h[Math.max(0, j - 1) * n + i]; im.data[q] = clamp(128 - a * n * .5 * 40, 0, 255); im.data[q + 1] = clamp(128 + b * n * .5 * 40, 0, 255); im.data[q + 2] = 255 * clamp(fbm(i / 26 + k * 9, j / 26, k * 3) * 1.9 - .45, 0, 1); im.data[q + 3] = 255; h.d = 0; den[j * n + i] = den[j * n + i]; }
      // alpha goes in a second picture: a canvas would lose the colours where it is clear
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) (billows.a ??= new Uint8Array(n * n * 4))[(oy + j) * n * 2 + ox + i] = 255 * den[j * n + i];
    }
    const d = new Uint8Array(n * n * 16); for (let i = 0; i < n * n * 4; i++) { d[i * 4] = im.data[i * 4]; d[i * 4 + 1] = im.data[i * 4 + 1]; d[i * 4 + 2] = im.data[i * 4 + 2]; d[i * 4 + 3] = billows.a[i]; }
    const t = new T.DataTexture(d, n * 2, n * 2); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return K.shared(t);
  });
  // puffs: { p: [x, y, z], s: size, c: [r, g, b], a: thickness, heat: 0 to 1 }
  // live: the puffs will move; whoever moves them sets their lit, and calls o.fresh()
  function air(S, puffs, sun, few, live) {   // few: the share of the puffs a small screen keeps; each then stands for more
    const n = puffs.length, R = rng(8), q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    for (const e of puffs) { let t = 0; if (!live) for (const f of puffs) { if (f === e) continue; const x = f.p[0] - e.p[0], y = f.p[1] - e.p[1], z = f.p[2] - e.p[2], l = x * sun.x + y * sun.y + z * sun.z; if (l <= 0 || l > 170) continue; const d = x * x + y * y + z * z - l * l, r = f.s * .42; if (d < r * r) t += f.a * (1 - f.heat) * (1 - Math.sqrt(d) / r) * Math.min(1, l / (e.s * .4)); } e.lit = Math.exp(-t * .3 / few); e.k = [R(), R() * 4 | 0]; }
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = new Float32Array(n * 4), at = [A, B, D].map(a => new T.InstancedBufferAttribute(a, 4)); ['iP', 'iC', 'iD'].forEach((k, i) => g.setAttribute(k, at[i])); g.instanceCount = n;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { map: { value: billows() }, sun: { value: sun.clone() }, key: { value: C('#fff0dc').multiplyScalar(2.3) }, sky: { value: C('#b9c9dc').multiplyScalar(.95) }, low: { value: C('#6d6a5e').multiplyScalar(.5) } },
      vertexShader: `attribute vec4 iP, iC, iD; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vK; uniform vec3 sun;
        void main() { vec4 mv = modelViewMatrix * vec4(iP.xyz, 1.); float r = iD.x * 6.2832; mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r)); vec3 l = (viewMatrix * vec4(sun, 0.)).xyz, u = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vL = vec3(l.xy * m, l.z); vU = vec3(u.xy * m, u.z);
          vec4 near = mv; near.xyz *= 1. - min(.5, iP.w * .34 / max(1., length(mv.xyz))); mv.xy += m * position.xy * iP.w; near = projectionMatrix * near; gl_Position = projectionMatrix * mv; gl_Position.z = near.z / near.w * gl_Position.w;
          vUv = (uv + vec2(mod(iD.y, 2.), floor(iD.y / 2.))) * .5; vC = iC; vK = vec3(iD.z, iD.w, 0.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 key, sky, low; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vK;
        void main() { vec4 t = texture2D(map, vUv); vec2 q = (t.xy * 2. - 1.) * .58; vec3 n = normalize(vec3(q.x, -q.y, .85)); float a = t.a * vC.a, w = max(0., dot(n, vL) * .62 + .38);
          vec3 c = vC.rgb * (key * w * w * vK.y + mix(low, sky, dot(n, vU) * .5 + .5) * (.35 + .65 * vK.y));
          float h = clamp(vK.x * 1.5 - .75 + t.b * .95 * step(.01, vK.x) - (1. - t.a) * .25, 0., 1.); vec3 f = mix(mix(vec3(.5, .035, .004), vec3(3.4, .75, .07), smoothstep(.08, .45, h)), vec3(9., 4.6, 1.3), smoothstep(.45, .95, h)); float k = smoothstep(.03, .3, h);
          c = mix(c, f, k); gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          gl_FragColor.rgb *= a;
        }` });
    const o = new T.Mesh(g, m); o.name = 'Smoke and fire'; o.frustumCulled = false; o.renderOrder = 6; o.castShadow = o.receiveShadow = false; o.userData.noContact = true; S.add(o);
    // far to near, for wherever the eye is: again when it has moved
    const was = V(1e9), eye = V(), order = puffs.map((e, i) => i), dist = new Float32Array(n), sort = () => { for (let i = 0; i < n; i++) dist[i] = Math.hypot(puffs[i].p[0] - was.x, puffs[i].p[1] - was.y, puffs[i].p[2] - was.z); order.sort((i, j) => dist[j] - dist[i]); order.forEach((e, i) => { const f = puffs[e]; A.set([...f.p, f.s], i * 4); B.set([...f.c, f.a], i * 4); D.set([f.k[0], f.k[1], f.heat, f.lit], i * 4); }); at.forEach(a => { a.needsUpdate = true; }); };
    let moved = false, gone = false; o.fresh = () => { moved = true; }; o.end = () => { gone = true; o.parent?.remove(o); g.dispose(); m.dispose(); };
    const hook = S.scene.onBeforeRender; S.scene.onBeforeRender = function (r, sc, cam, rt) { hook?.call(this, r, sc, cam, rt); if (gone || !cam.isPerspectiveCamera || !(cam.layers.mask & 1)) return; eye.setFromMatrixPosition(cam.matrixWorld); if (moved || eye.distanceTo(was) > 6) { moved = false; was.copy(eye); sort(); } };
    return o;
  }

  // ------------------------------------------------------------------ smoke and fire that go on
  // Where a spot is now, and how its frame is turned.
  const m4 = new T.Matrix4(), v1 = V(), v2 = V(), q1 = new T.Quaternion(), e1 = new T.Euler(), sz = V(1, 1, 1), m4b = new T.Matrix4();
  const place = (s, o) => { if (s.from?.isObject3D) { s.from.updateWorldMatrix(true, false); m4.copy(s.from.matrixWorld); } else m4.makeTranslation(...(s.from || [0, 0, 0])); return o.set(...(s.at || [0, 0, 0])).applyMatrix4(m4); };
  const c1 = new T.Color(), grey = c => c1.setScalar(.2126 * c.r + .7152 * c.g + .0722 * c.b);
  const list = L => L.map(s => ({ size: 5, smoke: 1, fire: 1, debris: 1, sparks: 1, rise: 55, tone: 0, ...s }));
  function plumes(S, opts = {}) {
    const o = { spots: [], wind: [6, 0, 0], sun: null, few: 1, seed: 1, haze: null, ...opts }; let mesh = null, puffs = [], sun = V(0, 1), last = 0;
    const light = () => (o.sun ? sun.set(...o.sun) : S.sunLight ? sun.copy(S.sunLight.position).sub(S.sunLight.target.position) : sun.set(-.5, .7, .3)).normalize();
    // The puffs a set of spots asks for: each keeps its place in its column and its own small turns for good.
    function make() {
      mesh?.end(); puffs = []; const R = rng(o.seed * 977 + 5), add = (n, s, kind) => { n = Math.max(0, Math.round(n)); for (let i = 0; i < n; i++) puffs.push({ s: 1, p: [0, 0, 0], c: [0, 0, 0], a: 0, heat: 0, lit: 1, spot: s, kind, ph: (i + R()) / n, x: R() * 2 - 1, y: R() * 2 - 1, z: R() * 2 - 1, w: R() }); };
      for (const s of list(o.spots)) { const k = Math.sqrt(s.size / 5); add(84 * Math.min(1.5, Math.sqrt(s.smoke)) * k * o.few, s, 0); add(30 * Math.min(1.6, s.fire) * k * o.few, s, 1); }
      if (o.haze) add(o.haze.n * o.few, o.haze, 2);
      puffs = puffs.filter(e => e.kind !== 0 || e.spot.smoke > .02); if (!puffs.length) { mesh = null; return; }
      mesh = air(S, puffs, light(), o.few, true); mesh.name = 'Plumes'; update(last);
    }
    function update(t) {
      last = t; if (!mesh) return; const [wx, wy, wz] = o.wind, U = mesh.material.uniforms; U.sun.value.copy(light()); let was = null;
      if (S.sunLight) U.key.value.copy(S.sunLight.color).multiplyScalar(S.sunLight.intensity * .79).lerp(grey(U.key.value), .75); if (S.hemiLight) { U.sky.value.copy(S.hemiLight.color).multiplyScalar(S.hemiLight.intensity * 1.2); U.low.value.copy(S.hemiLight.groundColor).multiplyScalar(S.hemiLight.intensity * 1.4).lerp(grey(U.low.value), .85); }   // the hour's own light
      for (const e of puffs) {
        const s = e.spot; if (s !== was) { was = s; place(s, v1); }
        if (e.kind === 0) {   // smoke: up and away with the wind, opening as it goes
          const life = 7.5, u = (e.ph + t / life) % 1, r = lerp(s.size * .85, s.size * 4.4, Math.pow(u, .8)), up = s.rise * Math.pow(u, .8), blown = life * Math.pow(u, 1.25), b = r * .4, h = u * 6 - t * .25;
          e.p[0] = v1.x + wx * blown + e.x * b + (noise(h, 1, e.spot.size) - .5) * s.rise * .35 * u; e.p[1] = v1.y + up + wy * blown + e.y * b * .7; e.p[2] = v1.z + wz * blown + e.z * b + (noise(h, 5, 3) - .5) * s.rise * .35 * u;
          e.s = r * (.75 + e.w * .6); const c = lerp(lerp(.045, .62, s.tone), lerp(.13, .8, s.tone), u) * (.75 + e.w * .5); e.c[0] = c; e.c[1] = c * .985; e.c[2] = c * .97; e.a = Math.min(1, s.smoke) * .72 * sm(0, .05, u) * (1 - sm(.35, 1, u)); e.heat = 0;
        } else if (e.kind === 1) {   // fire: short lived, hottest low down
          const u = (e.ph + t / (.9 + s.size * .05)) % 1, g = s.size * .62 * (1 - u * .35), d = s.size * (.25 + u * 1.5) * (.6 + e.w * .7);
          e.p[0] = v1.x + e.x * g + wx * u * .32; e.p[1] = v1.y + d + e.y * g * .3; e.p[2] = v1.z + e.z * g + wz * u * .32; e.s = s.size * lerp(.62, 1.05, u) * (.55 + e.w * .75); e.c[0] = .12; e.c[1] = .11; e.c[2] = .1; e.a = .92 * Math.min(1, .4 + s.fire) * sm(0, .12, u) * (1 - sm(.6, 1, u)); e.heat = clamp(1.2 - u * .95 - e.w * .3, 0, 1);
        } else {   // haze: thin cloud torn past
          const [X, Y, Z] = s.box, l = Math.hypot(wx, wz) || 1, u = (e.ph + t * l / X / 2) % 1, a = (u - .5) * 2 * X, b = Math.sign(e.x) * (s.gap || 0) + e.x * Z, n = 1 - sm(.72, 1, Math.abs(u - .5) * 2);
          e.p[0] = v1.x + wx / l * a - wz / l * b; e.p[1] = v1.y + e.y * Y; e.p[2] = v1.z + wz / l * a + wx / l * b; e.s = s.size * (.6 + e.w * .9); e.c[0] = .62; e.c[1] = .64; e.c[2] = .67; e.a = s.thick * n * (.5 + e.z * .4); e.heat = 0;
        }
      }
      // smoke between a puff and the sun, counted within its own column
      for (let i = 0, j = 0; i < puffs.length; i = j) { const s = puffs[i].spot, k = puffs[i].kind; for (j = i; j < puffs.length && puffs[j].spot === s && puffs[j].kind === k; j++); if (k) { for (let q = i; q < j; q++) puffs[q].lit = k === 1 ? .7 : .95; continue; }
        for (let q = i; q < j; q++) { const e = puffs[q]; let d = 0; for (let w = i; w < j; w++) { const f = puffs[w]; if (w === q || f.a < .02) continue; const x = f.p[0] - e.p[0], y = f.p[1] - e.p[1], z = f.p[2] - e.p[2], l = x * sun.x + y * sun.y + z * sun.z; if (l <= 0 || l > 170) continue; const h = x * x + y * y + z * z - l * l, r = f.s * .42; if (h < r * r) d += f.a * (1 - Math.sqrt(h) / r) * Math.min(1, l / (e.s * .4)); } e.lit = Math.exp(-d * .3 / o.few); } }
      mesh.fresh();
    }
    make(); return { update, set(p) { Object.assign(o, p); if (p.spots || p.haze !== undefined || p.seed != null) make(); else update(last); }, dispose() { mesh?.end(); mesh = null; }, get puffs() { return puffs.length; }, get mesh() { return mesh; } };
  }

  // ------------------------------------------------------------------ what is in the air
  // Pieces and sparks thrown out of each spot again and again: up and out, then down with the wind behind them.
  const metal = once('bitMetal', () => K.shared(std('#ffffff', .5, .5))), hot = once('bitHot', () => K.shared(std('#000000', 1, 0, { emissive: C('#ff9a3c'), emissiveIntensity: 7 })));
  function falling(S, opts = {}) {
    const o = { spots: [], wind: [6, 0, 0], few: 1, seed: 1, ...opts }, dim = '#4d5257 #2c3034 #666a6e #3a3d40'.split(' '), X = V(1), d1 = V(); let sets = [], last = 0;
    const end = () => { for (const { o: m } of sets) { m.parent?.remove(m); m.dispose(); } sets = []; };
    function make() {
      end(); const R = rng(o.seed * 613 + 3), G = bits(), L = { plate: [], chunk: [], spark: [] };
      for (const s of list(o.spots)) { const k = s.size / 5, put = (kind, n) => { for (let i = 0; i < n; i++) L[kind].push({ spot: s, ph: R(), v: [R() * 2 - 1, R(), R() * 2 - 1], p: [R() - .5, R() - .5, R() - .5], w: [R() * 6, R() * 6, R() * 6], spin: [R() * 7 - 3.5, R() * 7 - 3.5], s: kind === 'spark' ? .5 + R() : (.22 + Math.pow(R(), 4) * 1.9) * Math.sqrt(k), f: [.7 + R() * .9, .35 + R() * .6, .6 + R() * .7] }); }; put('plate', Math.round(26 * s.debris * k * o.few)); put('chunk', Math.round(18 * s.debris * k * o.few)); put('spark', Math.round(44 * s.sparks * k * o.few)); }
      for (const k in L) { if (!L[k].length) continue; const m = new T.InstancedMesh(G[k], k === 'spark' ? hot : metal, L[k].length); if (k !== 'spark') L[k].forEach((e, i) => m.setColorAt(i, C(dim[e.w[0] * 3 % 4 | 0]))); m.name = k === 'spark' ? 'Sparks' : 'Falling pieces'; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; m.userData.noContact = m.userData.dynamic = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); S.add(m); sets.push({ o: m, L: L[k], k }); }
      update(last);
    }
    function update(t) {
      last = t; const [wx, wy, wz] = o.wind;
      for (const { o: m, L, k } of sets) { let was = null; L.forEach((e, i) => {
        const s = e.spot, life = k === 'spark' ? 1.1 : s.floor ? 6 : 5.2; if (s !== was) { was = s; place(s, v1); d1.set(...(s.out || [0, 1, 0])).transformDirection(m4); }
        const u = (e.ph + t / life) % 1, q = Math.pow(s.size / 5, .5), T0 = u * life, fast = k === 'spark' ? 15 : 9, up = (k === 'spark' ? 9 : 10) * (.45 + e.v[1]) * q; let a = T0; if (s.floor && k !== 'spark') a = Math.min(a, up / 4.9);
        const drag = k === 'spark' ? .5 : .22, blow = drag * a * a * .5, vx = d1.x * fast + e.v[0] * fast * .7, vz = d1.z * fast + e.v[2] * fast * .7;
        v2.set(v1.x + e.p[0] * s.size + vx * q * a + wx * blow, v1.y + e.p[1] * s.size * (s.floor ? 0 : .5) + up * a - 4.9 * a * a + wy * blow, v1.z + e.p[2] * s.size + vz * q * a + wz * blow);
        if (k === 'spark') { const y = up - 9.8 * a; const l = Math.hypot(vx, y, vz) || 1; q1.setFromUnitVectors(X, sz.set(vx / l, y / l, vz / l)); sz.set(l * .055 * e.s, .13, .13).multiplyScalar(sm(0, .08, u) * (1 - sm(.55, 1, u)) + 1e-4); }
        else { q1.setFromEuler(e1.set(e.w[0] + e.spin[0] * a, e.w[1] + e.spin[1] * a, e.w[2])); sz.set(...e.f).multiplyScalar(e.s * sm(0, .06, u) * (1 - sm(.93, 1, u)) + 1e-4); }
        m.setMatrixAt(i, m4b.compose(v2, q1, sz)); }); m.instanceMatrix.needsUpdate = true; }
    }
    make(); return { update, set(p) { Object.assign(o, p); if (p.spots || p.seed != null) make(); else update(last); }, dispose: end, get pieces() { return sets.reduce((n, q) => n + q.L.length, 0); } };
  }
  const bits = () => ({
    chunk: once('chunk', () => { const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .7 + noise(x * 3 + 9, y * 3 + 9, z * 3 + 9) * .7; p.setXYZ(i, x * k, y * k * .7, z * k * 1.2); } g.computeVertexNormals(); return K.shared(g); }),
    plate: once('plateBit', () => K.shared(new T.BoxGeometry(2, .12, 1.3))), spark: once('spark', () => K.shared(new T.BoxGeometry(1, 1, 1))),
  });

  return { air, plumes, falling, bits };
})();
