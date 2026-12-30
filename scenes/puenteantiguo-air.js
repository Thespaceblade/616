// 616 — fire, smoke, dust and flying debris for the desert town (scenes/puenteantiguo.js). Each is a prop with a place:
//
//   fire    { strength 0..2, scale, w, d, wind: [x, z] }                       flames over an area w by d metres
//   smoke   { strength 0..2, scale, height, wind: [x, z], tone 0..1, hot }      a column; tone 0 is black, 1 white; wind is its drift at the top, in metres
//   dust    { strength 0..2, scale, w, d, wind: [x, z] }                        low tan cloud
//   debris  { strength 0..2, scale, dir: [x, y, z], speed, spread 0..1, wind: [x, z], kind, moment, every }
//             kind: 'masonry' | 'timber' | 'sheet' | 'paper' | 'mixed'; moment: how old the blast is in the still (seconds); every: how often it repeats when the scene runs
//
// Everything is worked out from the scene's clock and a seed made of the prop's id, so a moment always looks the same.
//   const A = PUENTE.air(S, still);  A.add(type, id, [x, y, z], options);  A.finish(sunDirection)
window.PUENTE = window.PUENTE || {};
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, C = c => new T.Color(c), { rng, std, cv, tex } = K, held = {}, once = (k, f) => held[k] ??= f();
  const { noise, sm, clamp, lerp, seedOf } = PUENTE, fr = x => x - Math.floor(x), r2 = R => (R() - .5) * 2;

  // Four billows in one picture: red and green lean, blue thickness, alpha edge.
  const billows = () => once('billows', () => {
    const n = 256, c = cv(n * 2, n * 2, g => {
      const d = g.createImageData(n * 2, n * 2);
      for (let k = 0; k < 4; k++) {
        const h = new Float32Array(n * n), R = rng(k * 71 + 5), lobes = Array.from({ length: 13 }, () => { const a = R() * PI * 2, r = R() ** .6 * .52; return [Math.cos(a) * r, Math.sin(a) * r, .2 + R() * .26]; });
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          let u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1; const wu = noise(u * 2.6 + 9, v * 2.6, k * 5) - .5, wv = noise(u * 2.6, v * 2.6 + 9, k * 5 + 2) - .5; let q = 0, p = 0;
          for (const [a, b, r] of lobes) { const e = 1 - ((u + wu * .3 - a) ** 2 + (v + wv * .3 - b) ** 2) / (r * r); if (e > 0) { const s = Math.sqrt(e) * r * 1.9; if (s > p) p = s; q += e * .16; } }
          let f = 5, a = .16, t = 0; for (let o = 0; o < 4; o++, f *= 2.1, a *= .55) t += a * (1 - Math.abs(noise(u * f + 20 + k * 9, v * f + 20, o + k * 7) * 2 - 1));
          h[y * n + x] = Math.max(0, (p * .75 + q * .3 + (t - .2) * .75) * sm(1, .7, Math.hypot(u, v)));
        }
        const at = (x, y) => h[clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)];
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = ((y + (k >> 1) * n) * n * 2 + x + (k & 1) * n) * 4, v = at(x, y); d.data[o] = clamp(128 - (at(x + 2, y) - at(x - 2, y)) * 700, 0, 255); d.data[o + 1] = clamp(128 - (at(x, y + 2) - at(x, y - 2)) * 700, 0, 255); d.data[o + 2] = clamp(v * 230, 0, 255); d.data[o + 3] = Math.max(1, 255 * sm(.02, .8, v)); }
      }
      g.putImageData(d, 0, 0);
    });
    const t = tex(c, false); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return K.shared(t);
  });

  function air(S, still = 4) {
    const few = innerWidth < 760 ? .6 : 1, puffs = [], tongues = [], blasts = [], lamps = [];
    const pre = (n, R, f) => Array.from({ length: Math.max(1, Math.round(n * few)) }, (_, i) => f(R, i, n));

    const MAKE = {
      smoke(id, p, o) {
        const R = rng(seedOf(id)), { strength = 1, scale = 1, height = 26, wind = [8, 4], tone = .12, hot = 0, life = 16 } = o, n = Math.round(135 * Math.min(1.6, .45 + strength * .55));
        const q = pre(n, R, (R, i, n) => ({ u: (i + R()) / n, x: r2(R), y: r2(R), z: r2(R), s: .7 + R() * .65, c: .8 + R() * .45, r: R(), k: R() * 4 | 0, w: r2(R) }));
        for (const e of q) puffs.push((s, t) => {
          const u = Math.pow(fr(e.u + t / life), 1.1), size = lerp(1.5, 8.5, u ** .75) * scale, b = size * .4, sway = Math.sin(u * 6 - t * .4 + p[0]) * height * .03 * u;
          s.p[0] = p[0] + wind[0] * u ** 1.5 + e.x * b + sway; s.p[1] = p[1] + height * scale * u ** .82 + e.y * b * .7; s.p[2] = p[2] + wind[1] * u ** 1.5 + e.z * b + sway * .6;
          s.s = size * e.s; s.a = Math.min(.9, .42 + strength * .3) * sm(0, .04, u) * (1 - sm(.45, 1, u)); s.heat = hot && u < .1 ? (1 - u / .1) * hot : 0; s.lit = clamp(.62 - e.x * .3 + u * .25, .2, 1);
          const c = lerp(tone, Math.max(tone, .42), u * .8) * e.c; s.c[0] = c; s.c[1] = c * .97; s.c[2] = c * .94; s.r = e.r + t * .015 * e.w; s.k = e.k;
        });
      },
      dust(id, p, o) {
        const R = rng(seedOf(id)), { strength = 1, scale = 1, w = 8, d = 8, wind = [2, 0], tone = .62 } = o;
        for (const e of pre(26 * Math.min(2, strength + .3), R, R => ({ x: r2(R), y: R() ** 1.6, z: r2(R), s: .7 + R() * .7, r: R(), k: R() * 4 | 0, c: .85 + R() * .3, u: R() }))) puffs.push((s, t) => {
          const u = fr(e.u + t / 20); s.p[0] = p[0] + e.x * w * .5 + wind[0] * (u - .5); s.p[1] = p[1] + .5 + e.y * 2.6 * scale; s.p[2] = p[2] + e.z * d * .5 + wind[1] * (u - .5); s.s = (2 + e.y * 2.4) * scale * e.s; s.a = .2 * strength * Math.sin(u * PI) ** .5; s.heat = 0; s.lit = .8; const c = tone * e.c; s.c[0] = c; s.c[1] = c * .84; s.c[2] = c * .66; s.r = e.r; s.k = e.k;
        });
      },
      fire(id, p, o) {
        const R = rng(seedOf(id)), { strength = 1, scale = 1, w = 2, d = 2, wind = [.4, .2] } = o, k = Math.sqrt(Math.max(.05, strength)) * scale;
        for (const e of pre(clamp(5 + w * d * 1.7 * strength, 5, 42), R, R => ({ x: r2(R), z: r2(R), s: .6 + R() * .75, r: R() * 40, v: .8 + R() * .5 }))) { const edge = 1 - .55 * Math.max(Math.abs(e.x), Math.abs(e.z)); tongues.push({ p: [p[0] + e.x * w / 2, p[1] - .12 * k, p[2] + e.z * d / 2], h: 2.5 * k * e.s * edge, r: e.r, v: e.v, l: [wind[0], wind[1]] }); }
        // embers rising with the heat
        blasts.push({ kind: 'ember', n: 34 * strength, R, p, w, d, k, wind });
        if (lamps.length < 4 && strength * scale > .5) { const l = new T.PointLight('#ff9a55', .85 * k, 7 * k, 1.8); l.position.set(p[0] + wind[0], p[1] + 1.1 * k, p[2] + wind[1]); lamps.push(l); S.add(l); const i0 = l.intensity; S.up(t => { l.intensity = i0 * (1 + .1 * Math.sin(t * 13 + p[0]) + .08 * Math.sin(t * 7.7 + p[2])); }); }
      },
      debris(id, p, o) {
        const R = rng(seedOf(id)), { strength = 1, scale = 1, dir = [0, 1, 0], speed = 11, spread = .5, wind = [0, 0], kind = 'mixed', moment = .75, every = 6, col = '#a58362', dust = 1 } = o, D = new T.Vector3(...dir).normalize();
        const shares = { mixed: { masonry: 230, timber: 34, sheet: 9, paper: 14 }, masonry: { masonry: 300 }, timber: { timber: 70 }, sheet: { sheet: 34 }, paper: { paper: 60 } }[kind]; if (!shares) throw Error(`debris kind "${kind}" is not one of masonry, timber, sheet, paper, mixed`);
        const age = t => ((t - still + moment) % every + every) % every;
        for (const k in shares) blasts.push({ kind: k, n: shares[k] * strength, R, p, D, speed, spread, wind, scale, age, every, col });
        // the cloud it trails
        for (const e of pre(34 * strength * dust, R, R => ({ v: dirOf(R, D, spread * 1.15), u: R() ** .7, s: .7 + R() * .6, r: R(), k: R() * 4 | 0, c: .8 + R() * .4 }))) puffs.push((s, t) => { const x = age(t), g = 1 - Math.exp(-x * 1.9), reach = speed * .42 * e.u * g * scale; for (let i = 0; i < 3; i++) s.p[i] = p[i] + e.v[i] * reach; s.p[1] = Math.max(.35, s.p[1] - x * x * .25 * e.u); s.p[0] += wind[0] * x * .5; s.p[2] += wind[1] * x * .5; s.s = (.7 + 2.3 * g * (.6 + e.u * .6)) * e.s * scale; s.a = .62 * sm(0, .06, x) * (1 - sm(every * .25, every * .9, x)) * (1 - e.u * .35); s.heat = 0; s.lit = clamp(.7 + e.v[1] * .2 - e.v[0] * .2, .2, 1); const c = .5 * e.c; s.c[0] = c; s.c[1] = c * .82; s.c[2] = c * .64; s.r = e.r + x * .04; s.k = e.k; });
      },
    };
    const dirOf = (R, D, spread) => { const v = new T.Vector3(r2(R), r2(R), r2(R)).multiplyScalar(spread * 1.25).add(D).normalize(); return [v.x, v.y, v.z]; };

    // ---- one mesh of cards facing the eye, far ones first
    function smokeMesh(sun) {
      const n = puffs.length; if (!n) return;
      const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n;
      const A = [0, 1, 2].map(() => new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); A.forEach((a, i) => { a.setUsage(T.DynamicDrawUsage); g.setAttribute('i' + 'PCD'[i], a); });
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
        uniforms: { map: { value: billows() }, sun: { value: sun }, key: { value: C('#ffe9cf').multiplyScalar(2.3) }, sky: { value: C('#b7c6da').multiplyScalar(.95) }, low: { value: C('#9a7a58').multiplyScalar(.55) } },
        vertexShader: `attribute vec4 iP, iC, iD; varying vec2 vUv, vQ; varying vec4 vC; varying vec3 vL, vU, vK; uniform vec3 sun;
          void main() { vec4 mv = modelViewMatrix * vec4(iP.xyz, 1.); float r = iD.x * 6.2832; mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r)); vec3 l = (viewMatrix * vec4(sun, 0.)).xyz, u = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vL = vec3(l.xy * m, l.z); vU = vec3(u.xy * m, u.z);
            float far = length(mv.xyz); vec4 near = mv; near.xyz *= 1. - min(.3, iP.w * .3 / max(1., far)); mv.xy += m * position.xy * iP.w; near = projectionMatrix * near; gl_Position = projectionMatrix * mv; gl_Position.z = near.z / near.w * gl_Position.w;
            vUv = (uv + vec2(mod(iD.y, 2.), floor(iD.y / 2.))) * .5; vQ = uv * 3. + iD.x * 40.; vC = iC; vC.a *= smoothstep(iP.w * .35, iP.w * 1.1 + .8, far); vK = vec3(iD.z, iD.w, 0.); }`,
        fragmentShader: `uniform sampler2D map; uniform vec3 key, sky, low; varying vec2 vUv, vQ; varying vec4 vC; varying vec3 vL, vU, vK;
          float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + 1.), f.x), f.y); }
          void main() { vec4 t = texture2D(map, vUv); float fray = nn(vQ) * .6 + nn(vQ * 2.7) * .4, a = smoothstep(.06, 1.02, t.a + (fray - .5) * .55 * (1. - t.a * .5)) * step(.01, t.a) * vC.a; if (a < .003) discard;
            vec2 q = (t.xy * 2. - 1.) * .75; vec3 n = normalize(vec3(q.x, -q.y, .75)); float w = max(0., dot(n, vL) * .6 + .4);
            vec3 c = vC.rgb * (key * w * w * vK.y * (.55 + .45 * t.b) + mix(low, sky, dot(n, vU) * .5 + .5) * (.4 + .6 * vK.y));
            float h = clamp(vK.x * 1.4 - .7 + t.b, 0., 1.) * step(.01, vK.x); c = mix(c, mix(vec3(1.3, .22, .02), vec3(4., 1.7, .3), h), smoothstep(.05, .5, h));
            gl_FragColor = vec4(c, a);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
            gl_FragColor.rgb *= a; }` });
      const o = new T.Mesh(g, m); o.name = 'Smoke and dust'; o.frustumCulled = false; o.renderOrder = 6; o.userData.keep = o.userData.noContact = true; S.add(o);
      const st = puffs.map(() => ({ p: [0, 0, 0], c: [0, 0, 0], s: 0, a: 0, heat: 0, lit: 1, r: 0, k: 0 })), order = puffs.map((_, i) => i), dist = new Float32Array(n), eye = new T.Vector3(), was = new T.Vector3(1e9, 0, 0); let stale = true;
      S.up(t => { puffs.forEach((f, i) => f(st[i], t)); stale = true; });
      const hook = S.scene.onBeforeRender; S.scene.onBeforeRender = function (r, sc, cam, rt) {
        hook?.call(this, r, sc, cam, rt); if (!cam.isPerspectiveCamera) return; eye.setFromMatrixPosition(cam.matrixWorld); if (!stale && eye.distanceTo(was) < .5) return; stale = false; was.copy(eye);
        for (let i = 0; i < n; i++) { const p = st[i].p; dist[i] = Math.hypot(p[0] - eye.x, p[1] - eye.y, p[2] - eye.z); } order.sort((a, b) => dist[b] - dist[a] || a - b);
        order.forEach((e, i) => { const f = st[e], x = i * 4; A[0].array.set([f.p[0], f.p[1], f.p[2], f.s], x); A[1].array.set([f.c[0], f.c[1], f.c[2], f.a], x); A[2].array.set([f.r, f.k, f.heat, f.lit], x); }); A.forEach(a => { a.needsUpdate = true; });
      };
    }

    // ---- flames: upright cards that turn to the eye; the tongues are noise pulled upward
    function flameMesh() {
      const n = tongues.length; if (!n) return;
      const q = new T.PlaneGeometry(1, 1, 1, 6); q.translate(0, .5, 0); const g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n;
      const A = new Float32Array(n * 4), B = new Float32Array(n * 4); tongues.forEach((f, i) => { A.set([...f.p, f.h], i * 4); B.set([f.r, f.v, f.l[0], f.l[1]], i * 4); }); g.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(B, 4));
      const time = { value: 0 }, m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { time },
        vertexShader: `attribute vec4 iA, iB; varying vec2 vP; varying vec2 vS; uniform float time;
          void main() { vec3 c = (modelMatrix * vec4(iA.xyz, 1.)).xyz, d = cameraPosition - c; vec2 s = normalize(vec2(d.z, -d.x) + 1e-5); float y = position.y, h = iA.w; vec3 p = c + vec3(s.x, 0., s.y) * position.x * h * .82; p.y += y * h; p.xz += iB.zw * y * y * h * .32; p.xz += s * sin(time * 2.3 * iB.y + iB.x + y * 3.) * .07 * h * y;
            vP = vec2(position.x * 2., y); vS = iB.xy; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
        fragmentShader: `uniform float time; varying vec2 vP, vS;
          float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + 1.), f.x), f.y); }
          void main() { float y = vP.y, t = time * vS.y; vec2 q = vec2(vP.x * 1.5 + vS.x, y * 1.7 - t * 1.7 + vS.x * 3.);
            float w = (nn(q * vec2(1., .8)) - .5) * 1.1 * (.15 + y), x = vP.x + w * .8, f = nn(q * vec2(1.9, 1.4) + w) * .55 + nn(q * vec2(4.3, 2.7) + 7.) * .3 + nn(q * vec2(9., 5.)) * .15;
            float body = (1. - pow(abs(x) / (.88 - .72 * y * y + .05), 1.6)) * smoothstep(0., .07, y), e = body * .95 + (f - .56) * (1.05 + y * 1.5) - y * .52; float a = smoothstep(.02, .24, e) * smoothstep(1., .82, y) * smoothstep(1., .86, abs(vP.x));
            if (a < .004) discard; float h = clamp(e * 1.15 + (1. - y) * .16, 0., 1.);
            vec3 c = mix(vec3(.75, .07, .006), vec3(2.3, .46, .03), smoothstep(.08, .45, h)); c = mix(c, vec3(3.4, 1.5, .24), smoothstep(.5, .95, h)); a *= .86;
            gl_FragColor = vec4(c, a);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
            gl_FragColor.rgb *= a; gl_FragColor.a *= .85; }` });
      const o = new T.Mesh(g, m); o.name = 'Flames'; o.frustumCulled = false; o.renderOrder = 7; o.userData.keep = o.userData.noContact = true; S.add(o); S.up(t => { time.value = t; });
    }

    // ---- pieces on their arcs
    function pieces() {
      const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
      const lump = () => { const g = new T.IcosahedronGeometry(.6, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = .55 + noise(x * 2.9 + 5, y * 2.9 + 5, z * 2.9 + 5) * .95; a.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
      const plate = () => { const g = new T.PlaneGeometry(1, 1, 4, 3), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 3) * .12 + a.getX(i) * a.getY(i) * .4); g.computeVertexNormals(); return g; };
      const KIND = {
        masonry: { geo: lump, mat: () => std('#fff', .96, 0, { map: PUENTE.SURF.of('adobe').map }), make: (R, b) => { const k = (.035 + R() * .05 + R() ** 7 * .42) * b.scale; return { s: [k * (1 + R()), k * (.45 + R() * .5), k], c: C(b.col).multiplyScalar(.6 + R() * .6) }; }, drag: .06 },
        timber: { geo: () => new T.BoxGeometry(1, 1, 1), mat: () => std('#fff', .85, 0, { map: PUENTE.SURF.of('wood').map }), make: (R, b) => ({ s: [(.25 + R() ** 2 * 1.5) * b.scale, .025 + R() * .06, .05 + R() * .1], c: C(['#8a6545', '#6d4e35', '#a78a64'][R() * 3 | 0]) }), drag: .16 },
        sheet: { geo: plate, mat: () => std('#fff', .5, .5, { side: T.DoubleSide, map: PUENTE.SURF.of('metal').map }), make: (R, b) => ({ s: [(.4 + R() * 1.1) * b.scale, (.3 + R() * .6) * b.scale, 1], c: C(['#a59c8c', '#8c6f55', '#b3b4ae'][R() * 3 | 0]) }), drag: .5 },
        paper: { geo: plate, mat: () => std('#fff', .9, 0, { side: T.DoubleSide }), make: (R, b) => ({ s: [.2 * b.scale, .28 * b.scale, .5], c: C(['#ece7d8', '#ddd2b6', '#e4e6e2'][R() * 3 | 0]) }), drag: 1.3 },
        ember: { geo: () => new T.OctahedronGeometry(1, 0), mat: () => std('#000', 1, 0, { emissive: '#ff8a2c', emissiveIntensity: 6 }), make: R => ({ s: Array(3).fill(.008 + R() * .014), c: C('#fff') }) },
      };
      for (const kind in KIND) {
        const J = KIND[kind], L = []; for (const b of blasts) if (b.kind === kind) for (let i = 0, n = Math.round(b.n * few); i < n; i++) { const R = b.R, o = { b, ...J.make(R, b), w: [r2(R) * 8, r2(R) * 6, r2(R) * 8], u: R(), a: R() * 9 }; if (kind === 'ember') o.o = [b.p[0] + r2(R) * b.w / 2, b.p[1], b.p[2] + r2(R) * b.d / 2]; else { const v = dirOf(R, b.D, b.spread), k = b.speed * (.3 + R() * .85); o.v = v.map(x => x * k); o.o = b.p.map(x => x + r2(R) * .7 * b.scale); } L.push(o); }
        if (!L.length) continue;
        const im = new T.InstancedMesh(J.geo(), J.mat(), L.length); im.name = 'Flying ' + kind; im.frustumCulled = false; im.castShadow = kind !== 'ember'; im.receiveShadow = true; im.userData.keep = im.userData.noContact = true; im.instanceMatrix.setUsage(T.DynamicDrawUsage); L.forEach((o, i) => im.setColorAt(i, o.c)); S.add(im);
        S.up(t => { L.forEach((e, i) => { const b = e.b;
          if (kind === 'ember') { const u = fr(e.u + t * (.12 + e.a * .012)), k = 1 - u * .8; p.set(e.o[0] + Math.sin(t * .9 + e.a + u * 7) * .7 * u * b.k + b.wind[0] * u * 3, e.o[1] + u * 6.5 * b.k, e.o[2] + Math.cos(t * .8 + e.a + u * 6) * .7 * u * b.k + b.wind[1] * u * 3); s.set(e.s[0] * k, e.s[1] * k, e.s[2] * k); Q.identity(); }
          else { const x = b.age(t), d = J.drag, go = z => (1 - Math.exp(-d * z)) / d, g = 9.8 / (1 + d * 2.2), y = z => e.o[1] + e.v[1] * go(z) - g * z * z / 2; let z = x; if (y(x) < e.s[1] * .4) { let lo = 0, hi = x; for (let j = 0; j < 12; j++) { const m = (lo + hi) / 2; y(m) < e.s[1] * .4 && m > .05 ? hi = m : lo = m; } z = lo; } p.set(e.o[0] + e.v[0] * go(z) + b.wind[0] * z * (.3 + d), Math.max(e.s[1] * .4, y(z)), e.o[2] + e.v[2] * go(z) + b.wind[1] * z * (.3 + d)); Q.setFromEuler(E.set(e.a + e.w[0] * z, e.w[1] * z, e.w[2] * z)); const k = 1 - sm(b.every * .85, b.every, x); s.set(e.s[0] * k, e.s[1] * k, e.s[2] * k); }
          im.setMatrixAt(i, M.compose(p, Q, s)); }); im.instanceMatrix.needsUpdate = true; });
      }
    }
    return { types: Object.keys(MAKE), add(type, id, p, o = {}) { MAKE[type](id, p, o); }, finish(sun) { smokeMesh(sun); flameMesh(); pieces(); return { puffs: puffs.length, flames: tongues.length }; } };
  }
  PUENTE.air = air;
})();
