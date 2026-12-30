// 616 | smoke, dust, vapour and fire. Load after lib.js and pile.js.
//
//   SMOKE.air(S, puffs, sun, few)   every puff in one draw, lit by the sun and shaded by the puffs between
//   SMOKE.bits()                    { chunk, plate, spark }: shapes for what is thrown about, to be instanced
window.SMOKE = (() => {
  'use strict';
  const T = THREE, { rng, C, cv } = K, { noise, fbm, once, V, clamp, sm } = PILE;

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
  function air(S, puffs, sun, few) {   // few: the share of the puffs a small screen keeps; each then stands for more
    const n = puffs.length, R = rng(8), q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    for (const e of puffs) { let t = 0; for (const f of puffs) { if (f === e) continue; const x = f.p[0] - e.p[0], y = f.p[1] - e.p[1], z = f.p[2] - e.p[2], l = x * sun.x + y * sun.y + z * sun.z; if (l <= 0 || l > 170) continue; const d = x * x + y * y + z * z - l * l, r = f.s * .42; if (d < r * r) t += f.a * (1 - f.heat) * (1 - Math.sqrt(d) / r) * Math.min(1, l / (e.s * .4)); } e.lit = Math.exp(-t * .3 / few); e.k = [R(), R() * 4 | 0]; }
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
    const hook = S.scene.onBeforeRender; S.scene.onBeforeRender = function (r, sc, cam, rt) { hook?.call(this, r, sc, cam, rt); if (!cam.isPerspectiveCamera || !(cam.layers.mask & 1)) return; eye.setFromMatrixPosition(cam.matrixWorld); if (eye.distanceTo(was) > 6) { was.copy(eye); sort(); } };
    return o;
  }

  // ------------------------------------------------------------------ what is in the air
  const bits = () => ({
    chunk: once('chunk', () => { const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .7 + noise(x * 3 + 9, y * 3 + 9, z * 3 + 9) * .7; p.setXYZ(i, x * k, y * k * .7, z * k * 1.2); } g.computeVertexNormals(); return K.shared(g); }),
    plate: once('plateBit', () => K.shared(new T.BoxGeometry(2, .12, 1.3))), spark: once('spark', () => K.shared(new T.BoxGeometry(1, 1, 1))),
  });

  return { air, billows, bits };
})();
