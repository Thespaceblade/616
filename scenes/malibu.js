// 616 | The Malibu coast at night: a headland over the Pacific, a curved house on the cliff, the coast road and the lights up the hills.
// The first flight of the Mark II in Iron Man (2008). The armor is in the slot of scenes/malibu-armor.js. dev/malibu.html has every view.
//
// Modelled by hand, not from a survey. The headland and the house are this scene's own designs; the house is not the one in the film.
//
// The land, the sea and the house are laid out in the site's own axes, with the sea toward -z. build() then turns the whole site half round, so in
// the scene the sea is to the south (+z), as in Malibu, and west is -x. KEYS, SHOTS and all that flies are in the scene's axes: turned() goes
// from one to the other, either way.
//
//   coast    foot(x) the shoreline, land(x, z) the ground, groundMat: rock beds and chaparral per pixel      spray   surf on the rocks
//   heavens  cloud, glow and stars      sea   swell, surf, foam, the moon and the lamps in it      far   streets, homes and the town
//   house    a crescent round a terrace, in rings about C       SHOTS    the places to stand; ?shot=name, or MALIBU.shot
// With the slot filled, core/flight.js flies KEYS: ?at=<seconds> holds a moment of it, ?still=0 runs it, cut from shot to shot (&loop=1: one shot).
window.MALIBU = (() => {
  const T = THREE, PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = c => new T.Color(c), { rng } = K;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lerp = (a, b, u) => a + (b - a) * u;
  const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g); };
  const fbm = (x, y, n = 4) => { let s = 0, a = .5, k = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y); k += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s / k; };

  // ================================================================ the coast
  const TOP = 34, MOON = V(.3, .6, -.5).normalize(), turned = ([x, y, z]) => [-x, y, -z];   // MOON: in the site's axes, over the water
  // The line where the cliff meets the water: a headland under the house, coves either side, and far off the bay's two arms.
  const foot = x => 24 - 58 * Math.exp(-((x / 66) ** 2)) + (fbm(x * .02 + 40, 3.1) - .5) * 26 * ss(30, 90, Math.abs(x)) + (fbm(x * .11, 8.2, 3) - .5) * 7 - 34 * Math.exp(-(((x - 330) / 70) ** 2)) - 30 * Math.exp(-(((x + 300) / 90) ** 2)) - 820 * ss(700, 2700, Math.abs(x)) + 90 * ss(0, 700, Math.abs(x));
  const brow = x => lerp(20 + (fbm(x * .012, 5.5) - .5) * 16, TOP, Math.exp(-((x / 90) ** 4)));   // how high the bluff stands
  const ROAD = x => 118 + 26 * Math.sin(x * .0075 + .6) + 90 * ss(0, 700, Math.abs(x)) - 700 * ss(900, 2800, Math.abs(x));
  function land(x, z) {
    const d = z - foot(x), h = brow(x), w = 11 + 5 * fbm(x * .05, 1.7, 2); if (d <= 0) return Math.max(-9, d * .35);
    const u = clamp(d / w), rock = h * (u * .92 + .08 * Math.sin(u * PI * 4) * .5 + .08 * u * u), flat = Math.max(0, d - w), near = Math.exp(-((x / 90) ** 4)) * ss(96, 60, z), rd = Math.abs(z - ROAD(x));
    let y = Math.min(rock, h) + (1 - near) * (flat * .035 + (fbm(x * .03, z * .03) - .5) * 5 * ss(0, 30, flat));
    const up = z - ROAD(x) - 12;
    if (up > 0) {   // spurs and gullies that run down to the road, and small washes between them
      const r = fbm(x * .0032 + 9, z * .0032, 5), wx = x + 90 * (fbm(x * .006, z * .006 + 4, 3) - .5), spur = 1 - Math.abs(fbm(wx * .0062, z * .0024 + 30, 4) * 2 - 1), gully = Math.pow(Math.abs(fbm(wx * .024 + 3, z * .0065, 3) * 2 - 1), .6);
      y += up * .21 * ss(0, 60, up) * (.5 + r) + Math.pow(spur, 1.6) * 112 * ss(30, 500, up) + (gully - .5) * 26 * ss(16, 190, up) + (fbm(x * .05, z * .05, 3) - .5) * 9 * ss(8, 70, up) + 60 * ss(500, 1500, up) * r;
    }
    return lerp(y, h + 1.2 + (1 - near) * ss(30, 120, flat) * 3, ss(16, 7, rd));   // the road is cut level
  }
  const axis = (n, a, b, p) => Array.from({ length: n }, (_, i) => { const s = i / (n - 1) * 2 - 1; return a * s + b * Math.sign(s) * Math.pow(Math.abs(s), p); });
  function grid(xs, ds, f) {   // f(x, d, out) -> position and colour
    const nx = xs.length, nd = ds.length, p = new Float32Array(nx * nd * 3), c = new Float32Array(nx * nd * 3), i = [], o = { x: 0, y: 0, z: 0, c: new T.Color() };
    for (let k = 0; k < nd; k++) for (let j = 0; j < nx; j++) { const a = (k * nx + j) * 3; f(xs[j], ds[k], o); p[a] = o.x; p[a + 1] = o.y; p[a + 2] = o.z; c[a] = o.c.r; c[a + 1] = o.c.g; c[a + 2] = o.c.b; if (j && k) { const q = k * nx + j; i.push(q - nx - 1, q - 1, q, q - nx - 1, q, q - nx); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(i); g.computeVertexNormals(); const uv = new Float32Array(nx * nd * 2); for (let k = 0; k < nx * nd; k++) { uv[k * 2] = (p[k * 3] + p[k * 3 + 2] * .35) * .09; uv[k * 2 + 1] = (p[k * 3 + 1] * 1.25 + p[k * 3 + 2] * .8) * .09; } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
  }
  const grain = () => K.tex(K.cv(256, 256, g => { const d = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const w = x / 256, f = (a, b) => lerp(fbm(a, b, 5), fbm(a - 24, b, 5), w), v = f(x * 24 / 256, y * 24 / 256) * .7 + f(x * 24 / 256 + 60, y * .5) * .3, i = (y * 256 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }), false);
  const GN = `float gh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gh(i), gh(i + vec3(1., 0., 0.)), f.x), mix(gh(i + vec3(0., 1., 0.)), gh(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(gh(i + vec3(0., 0., 1.)), gh(i + vec3(1., 0., 1.)), f.x), mix(gh(i + vec3(0., 1., 1.)), gh(i + vec3(1.)), f.x), f.y), f.z); }
    float gf(vec3 p){ return gn(p) * .5 + gn(p * 2.03 + 7.1) * .25 + gn(p * 4.1 + 3.7) * .15 + gn(p * 8.3 + 1.9) * .1; }\n`;
  function groundMat(rock) {   // rock: a stone that stands alone, bare all over
    const m = new T.MeshStandardMaterial({ roughness: .95 });
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec3 gW, gU;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 q = vec4(transformed, 1.); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
        #endif
        gW = (modelMatrix * q).xyz; gU = normalize(mat3(modelMatrix) * n); }`);
      sh.fragmentShader = 'varying vec3 gW, gU;\n' + GN + sh.fragmentShader.replace('#include <color_fragment>', `
        vec3 gP = vec3(-gW.x, gW.y, -gW.z); float gD = length(vViewPosition), gFar = smoothstep(900., 200., gD), gS = ${rock ? '1.' : 'smoothstep(.86, .6, normalize(gU).y + (gn(gP * .13) - .5) * .22)'}, gBig = gf(gP * .045), gFine = gf(gP * 1.3);
        // sandstone and shale: tilted beds of uneven thickness, joints across them, darker partings
        float s = gP.y * .3 + gP.x * .021 + gBig * 2.4, b = floor(s), k = fract(s), hb = gh(vec3(b, 3., 7.)), part = smoothstep(.0, .2, k + (gFine - .5) * .16) * smoothstep(1., .9, k), lam = gn(vec3(gP.x * .3, gP.y * 2.6 + gBig * 4., gP.z * .3)), chunk = gn(vec3(gP.x * .23 + b * 3., gP.y * .16, gP.z * .23));
        float joint = smoothstep(.0, .13, abs(gn(vec3(gP.x * .42, gP.y * .07 + b * 5., gP.z * .42)) - .5)), seep = smoothstep(.55, .75, gn(vec3(gP.x * .16, gP.y * .02, gP.z * .16)));
        vec3 rk = mix(vec3(.30, .215, .14), vec3(.53, .43, .31), hb); rk = mix(rk, vec3(.27, .22, .18), smoothstep(.7, .8, hb) * .6) * (.78 + .22 * lam) * (.62 + .62 * chunk) * (.5 + .95 * gFine) * mix(.62, 1., part) * mix(.8, 1., joint) * mix(1., .62, seep);
        // what grows: sage and chamise in clumps on dry grass, bare soil between, thicker in the hollows
        float cl = gn(gP * vec3(.42, .1, .42)) * .55 + gn(gP * vec3(1.15, .3, 1.15) + 9.) * .45, dens = gf(gP * vec3(.021, .0, .021) + 40.), veg = smoothstep(.0, .13, cl - .78 + dens * .62);
        vec3 so = mix(vec3(.34, .275, .185), vec3(.47, .40, .25), gf(gP * .3)) * (.6 + .7 * gFine), gr = mix(vec3(.085, .115, .055), vec3(.19, .205, .11), gn(gP * .9 + 5.)) * (.55 + .9 * gFine); so = mix(so, gr, veg);
        float wet = smoothstep(3.6, .4, gP.y + (gFine - .5) * 2.); vec3 gc = mix(so, rk, gS) * mix(1., .34, wet); diffuseColor.rgb = gc * mix(.5, .74, gS);
        #ifdef USE_INSTANCING_COLOR
          diffuseColor.rgb *= vColor;
        #endif
        float gH = mix(veg * (.34 + .5 * gFine) + gFine * .12, (part * .2 + joint * .16 + lam * .1 + chunk * .5 + gFine * .62 + gn(gP * 5.) * .07), gS) * gFar;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .34, wet);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 X = dFdx(vViewPosition), Y = dFdy(vViewPosition), a = cross(Y, normal), c = cross(normal, X); float dt = dot(X, a); vec3 g = sign(dt) * (dFdx(gH) * a + dFdy(gH) * c); float q = max(1e-6, abs(dt)); g /= q; g *= min(1., 1.7 / max(1e-4, length(g))); normal = normalize(normal + g); }`);
    };
    m.customProgramCacheKey = () => 'malibu ground' + (rock ? 1 : 0); return m;
  }
  // A boulder: a ball cut by planes, so it has faces and edges, then worn a little.
  function boulder(seed, detail) {
    const R = rng(seed), cuts = Array.from({ length: 17 }, () => { const a = R() * TAU, y = R() * 2 - 1, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q, .62 + R() * .3]; }), g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, d = V();
    for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); let r = 1.05; for (const c of cuts) { const k = d.x * c[0] + d.y * c[1] + d.z * c[2]; if (k > .05) r = Math.min(r, c[3] / k); } r *= .93 + .16 * fbm(d.x * 3 + seed, d.y * 3 + d.z * 2.3 + 9, 3); p.setXYZ(i, d.x * r, d.y * r, d.z * r); }
    g.computeVertexNormals(); return g;
  }
  const STACKS = [[46, 20, 5, 11], [54, 27, 3, 5], [-58, 26, 6, 15], [-66, 33, 3.4, 6], [-49, 36, 2.4, 3.4], [118, 46, 7, 13], [-168, 52, 9, 19], [-181, 44, 4, 8], [230, 40, 6, 9]];   // [x, metres off the shore, half width, height]
  function coast(S, lite) {
    const xs = axis(lite ? 300 : 520, 250, 3700, 4.2), ds = []; for (let d = -14; d < -1; d += 3) ds.push(d); for (let d = 0; d <= 17.5; d += lite ? .7 : .38) ds.push(d); { const n = lite ? 60 : 118; for (let i = 1; i <= n; i++) ds.push(17.5 + i / n * 190 + Math.pow(i / n, 2.3) * 1440); }
    const g = grid(xs, ds, (x, d, o) => {
      const z0 = foot(x), z = z0 + d; let y = land(x, z), zz = z; const u = clamp(d / 14), face = ss(0, .08, u) * ss(1.05, .8, u);
      if (face > 0) {   // each bed stands out or is eaten back by its own amount; gullies and buttresses cut across them
        const s = y * .3 + x * .021 + fbm(x * .03, 7, 3) * 2.4, b = Math.floor(s), k = s - b, step = lerp(hash(b, 11), hash(b + 1, 11), ss(.72, 1, k)) - .5, gully = Math.pow(Math.abs(fbm(x * .06, 4 + y * .012, 4) * 2 - 1), .62) - .42, crag = fbm(x * .33, y * .3 + 20, 3) - .5;
        zz += face * (step * 3.6 - gully * 8.5 + crag * 2.6);
      }
      o.x = x; o.y = y; o.z = zz; o.c.setRGB(1, 1, 1);
    }); g.deleteAttribute('color'); g.deleteAttribute('uv');
    const e = new T.Mesh(g, groundMat()); e.name = 'Coast'; e.receiveShadow = e.castShadow = true; e.userData.noContact = true; S.add(e);
    // fallen blocks along the foot of the cliff, and stacks standing off it
    const R = rng(411), small = [], big = [], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), q = new T.Color(), turn = () => Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6));
    for (let i = 0; i < (lite ? 520 : 1300); i++) { const x = (R() - .5) * (i % 3 ? 230 : 900), s = .4 + Math.pow(R(), 4) * 3.8, z = foot(x) + (R() - .66) * 10 - Math.pow(R(), 5) * 12; (s > 1.7 ? big : small).push([M.compose(V(x, -.5 + s * .2 + R() * .4, z), turn(), V(s * (.8 + R() * .5), s * (.65 + R() * .4), s)).clone(), .6 + R() * .5]); }
    for (const [x, d, s, h] of STACKS) { const z = foot(x) - d; big.push([M.compose(V(x, h * .28, z), Q.setFromEuler(E.set(R() * .2, R() * 6, R() * .2)), V(s * 1.1, h * .92, s * .9)).clone(), .9], [M.compose(V(x + s * .5, h * .1, z + s * .3), turn(), V(s * .9, h * .55, s * .8)).clone(), .8]); for (let k = 0; k < 9; k++) { const a = R() * 6.3, w = s * (.2 + R() * .4); big.push([M.compose(V(x + Math.cos(a) * s * 1.15, -.2, z + Math.sin(a) * s * 1.1), turn(), V(w, w, w)).clone(), .75]); } }
    const mat = groundMat(true); [[small, 1, 'Rocks'], [big, lite ? 3 : 4, 'Boulders']].forEach(([L, detail, name]) => [0, 1].forEach(v => { const l = L.filter((_, i) => i % 2 === v), im = new T.InstancedMesh(boulder(v * 7 + detail, detail), mat, l.length); l.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, q.setScalar(c)); }); im.name = name; im.castShadow = name === 'Boulders'; im.receiveShadow = true; im.frustumCulled = false; im.userData.noContact = true; S.add(im); }));
  }
  // White water thrown up where a swell meets rock: puffs that rise and fall with the surf (the same swell as the sea's shader).
  function spray(S, lite) {
    const R = rng(77), n = lite ? 260 : 700, p = new Float32Array(n * 3), a = new Float32Array(n * 4), put = (i, x, z, sh, k) => { p.set([x, .2, z], i * 3); a.set([R(), sh * .105 + Math.sin(x * .017) * 2.4, k, R()], i * 4); };
    for (let i = 0; i < n; i++) { if (i % 3) { const x = (R() - .5) * (i % 2 ? 190 : 620); put(i, x, foot(x) - 1 - R() * 4, 3, 1); } else { const [x, d, s] = STACKS[R() * STACKS.length | 0], t = PI + (R() - .5) * 2.4; put(i, x + Math.sin(t) * s * 1.25, foot(x) - d + Math.cos(t) * s * 1.15, d, 1.15); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(a, 4)); const u = { time: { value: 0 }, px: { value: 900 } };
    const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec4 a; uniform float time, px; varying float k, sd; void main(){ float ph = fract((a.y + time * .42) / 6.2832 + a.x * .13), t = clamp(ph * 2.6, 0., 1.); vec3 q = position; float up = 4. * t * (1. - t); q.y += up * (1.6 + 4.2 * a.w * a.w) * a.z; q.x += (a.x - .5) * 5. * t; q.z += (a.w - .6) * 3. * t; k = up * smoothstep(1., .6, t) * step(ph, .385); sd = a.x * 40.; vec4 v = modelViewMatrix * vec4(q, 1.); gl_PointSize = min(220., (1. + 2.6 * t) * a.z * px / max(1., -v.z)); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying float k, sd; ${GN} void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = length(q), n = gf(vec3(q * 2.6 + sd, sd)); float al = smoothstep(1., .1, r + (n - .5) * 1.1) * k * .5 * smoothstep(.3, .62, n); gl_FragColor = vec4(vec3(.2, .245, .32), al);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
    const o = new T.Points(g, m); o.name = 'Spray'; o.frustumCulled = false; o.renderOrder = 4; o.userData.noContact = o.userData.keep = true; o.onBeforeRender = (r, sc, cam) => { u.px.value = r.getDrawingBufferSize(new T.Vector2()).y * .5 * cam.projectionMatrix.elements[5]; m.uniformsNeedUpdate = true; }; S.add(o); S.up(t => { u.time.value = t; });
  }

  // ================================================================ the night: high cloud lit by the moon, the glow of the coast on the haze, more stars
  // A dome of this scene's own over the engine's sky, since core/look.js gives every clear night the same few clouds.
  function heavens(S) {
    // not marked transparent, or it would be drawn after the ground and over it; its own blending works all the same
    const m = new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, fog: false, uniforms: { moon: { value: MOON } }, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      vertexShader: 'varying vec3 v; void main(){ v = position; vec4 q = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = q.xyww; }',
      fragmentShader: `uniform vec3 moon; varying vec3 v; ${GN}
        float cloud(vec2 p){ vec2 w = vec2(gf(vec3(p * .7, 2.)), gf(vec3(p * .7, 9.))) * 1.5; return gf(vec3(p * vec2(.75, 1.5) + w, 4.)) * .72 + gf(vec3(p * 3.1 + w * 2., 8.)) * .28; }
        void main(){ vec3 d = normalize(v); float y = max(d.y, 0.), coast = smoothstep(-.5, .9, d.z), side = pow(abs(d.x), 3.);
          vec3 glow = vec3(.105, .066, .042) * exp(-y * 9.) * (.25 + 1.05 * side + .35 * coast) + vec3(.022, .032, .058) * exp(-y * 3.2);
          vec2 p = d.xz / (d.y + .14) * 1.25; float c = cloud(p), mk = max(0., dot(d, moon)), cov = smoothstep(.47, .72, c) * smoothstep(.015, .16, d.y), thin = smoothstep(.36, .6, c) * smoothstep(.02, .2, d.y);
          float lit = clamp((c - cloud(p + normalize(moon.xz) * .16)) * 5. + .55, 0., 1.4);
          vec3 cl = vec3(.030, .040, .066) + vec3(.085, .105, .15) * lit * (.45 + 1.6 * pow(mk, 5.)) + vec3(.10, .062, .038) * exp(-y * 7.) * (.3 + side);
          float al = cov * .86; vec3 col = glow + vec3(.05, .062, .09) * thin * (.25 + 1.5 * pow(mk, 6.)) * (1. - cov) + cl * al;
          // the band of the Milky Way and fainter stars than the engine draws
          vec3 ax = normalize(vec3(.55, .35, .76)); float band = exp(-pow(dot(d, ax) * 3.4, 2.)), dust = gf(d * 7. + 3.); float ex = (1. - al) * smoothstep(.06, .45, d.y); col += vec3(.020, .024, .038) * band * smoothstep(.3, .75, dust) * ex;
          vec3 q = d * 330., i = floor(q); float h = gh(i), r = length(fract(q) - .5); col += vec3(.75, .83, 1.) * step(.988 - .02 * band, h) * smoothstep(.34, .0, r) * (.25 + 1.3 * gh(i + 5.)) * ex;
          gl_FragColor = vec4(col * smoothstep(-.03, .0, d.y), al * smoothstep(-.03, .0, d.y));
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const e = new T.Mesh(new T.SphereGeometry(1, 48, 32), m); e.name = 'Night sky'; e.frustumCulled = false; e.renderOrder = -999; e.userData.noContact = e.userData.keep = true; S.add(e);
  }

  // ================================================================ the sea
  function sea(S, lamps, lite) {
    const xs = axis(lite ? 220 : 360, 260, 6600, 4.6), ds = []; for (let i = 0; i <= (lite ? 80 : 130); i++) { const u = i / (lite ? 80 : 130); ds.push(9 - u * 170 - Math.pow(u, 5) * 7200); }
    const g = grid(xs, ds, (x, d, o) => { const f = foot(x), k = Math.exp(d * .004); o.x = x; o.y = 0; o.z = d > 0 ? f + d : lerp(-120, f, d > -170 ? 1 : k) + d; }), n = g.attributes.position.count, sh = new Float32Array(n), P = g.attributes.position;
    for (let i = 0; i < n; i++) { const x = P.getX(i), s = (foot(x + 3) - foot(x - 3)) / 6; sh[i] = (foot(x) - P.getZ(i)) / Math.sqrt(1 + Math.min(9, s * s)); } g.setAttribute('shore', new T.BufferAttribute(sh, 1)); g.deleteAttribute('color'); g.deleteAttribute('uv');
    const N = lamps.length + 1, u = { time: { value: 0 }, moon: { value: MOON }, rk: { value: STACKS.map(([x, d, s]) => V(x, s * 1.15, foot(x) - d)) }, lp: { value: [...lamps.map(l => V(...l.p)), V(0, -99, 0)] }, lc: { value: [...lamps.map(l => C(l.c).multiplyScalar(l.k)), C('#000')] } };
    const m = new T.ShaderMaterial({ uniforms: u, defines: { N, NR: STACKS.length }, side: T.DoubleSide, vertexShader: `attribute float shore; uniform float time; varying vec3 w; varying float sh;
        void main(){ vec3 p = position; float a = smoothstep(0., 30., shore), t = time; float w1 = .5 + .5 * sin(p.x * .021 + p.z * .083 + t * .8), w2 = .5 + .5 * sin(p.x * -.07 + p.z * .11 + t * 1.1), w3 = sin(p.x * .19 + p.z * .13 + t * 1.7); p.y = -.75 + a * (1.25 * w1 * w1 + .62 * w2 * w2 + .13 * w3) + (1. - a) * .55;
          float r = shore * .105 + t * .42 + sin(p.x * .017) * 2.4; p.y += pow(.5 + .5 * sin(r), 6.) * 1.35 * smoothstep(4., 14., shore) * smoothstep(78., 26., shore); sh = shore; w = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform float time; uniform vec3 moon, lp[N], lc[N], rk[NR]; varying vec3 w; varying float sh;
        float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
        float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
        float rdg(vec2 p){ return 1. - abs(n(p) * 2. - 1.); }
        float hgt(vec2 p){ vec2 s = p + vec2(n(p * .11 + time * .1), n(p * .13 + 4.)) * 5.; return fb(s * vec2(.13, .26) + vec2(time * .14, time * .25)) * 1.25 + rdg(s * vec2(.21, .42) + vec2(time * .12, time * .33)) * .42 + rdg(p * vec2(.62, 1.05) + vec2(-time * .3, time * .55)) * .2 + n(p * vec2(1.5, 2.3) + vec2(-time * .7, time * .6)) * .15; }
        void main(){ vec3 e = w - vec3(-cameraPosition.x, cameraPosition.y, -cameraPosition.z); float D = length(e); vec3 v = e / D; float fade = 1. / (1. + D * .0045), q = .18 + D * .0022;
          vec2 p = w.xz; float c = hgt(p); vec3 nn = normalize(vec3((c - hgt(p + vec2(q, 0.))) / q * fade * .85, 1., (c - hgt(p + vec2(0., q))) / q * fade * .85));
          float fr = .02 + .98 * pow(1. - max(0., dot(-v, nn)), 5.); fr = mix(fr, .34, smoothstep(300., 4000., D) * .5); vec3 r = reflect(v, nn); float up = max(0., r.y);
          vec3 sky = mix(vec3(.052, .058, .086), vec3(.008, .013, .03), pow(up, .45)) + vec3(.075, .044, .026) * exp(-up * 7.) * (.25 + .9 * smoothstep(-.3, .9, r.z)) + vec3(.02, .025, .036) * fb(r.xz / (up + .16) * 2.), deep = mix(vec3(.0015, .006, .012), vec3(.004, .02, .026), smoothstep(46., 2., sh)); vec3 col = mix(deep, sky, fr);
          float g = max(0., dot(r, moon)); vec3 mr = r, ml = moon; mr.y *= .3; ml.y *= .3; float gt = max(0., dot(normalize(mr), normalize(ml))); col += vec3(.72, .82, 1.) * (pow(g, 420.) * 5. + pow(g, 60.) * .16 + pow(gt, 150.) * .2 * (.3 + .7 * smoothstep(.02, .2, up)) + pow(gt, 16.) * .012);
          for (int i = 0; i < N; i++) { vec3 L = lp[i] - w; float d2 = dot(L, L), d = sqrt(d2); L /= d; vec3 rr = r; rr.y *= .42; vec3 LL = L; LL.y *= .42; float s = max(0., dot(normalize(rr), normalize(LL))); col += lc[i] * (pow(s, 190.) * 1.1 + pow(s, 26.) * .05) * fr * 9. / (1. + d2 * .00022) + lc[i] * .055 * max(0., L.y) / (1. + d2 * .012); }
          // surf: lines that come in and break up on the way, and the white water they leave along the rocks
          float ph = sh * .105 + time * .42 + sin(w.x * .017) * 2.4, br = fb(p * .22 + time * .05), line = smoothstep(.62, 1., sin(ph - .55) * .5 + .5) * smoothstep(80., 30., sh) * smoothstep(.36, .62, br + .12);
          float lace = smoothstep(.5, .72, fb(p * .55 + vec2(time * .08, -time * .11))), wash = smoothstep(17. + 9. * br, 1., sh + 2.5 * sin(time * .42 + w.x * .05)); float ring = 0.; for (int i = 0; i < NR; i++) { float q2 = length(w.xz - rk[i].xz) / rk[i].y; ring = max(ring, smoothstep(2.1 + .5 * br + .25 * sin(time * .42 + float(i)), 1., q2)); }
          float foam = clamp(ring * (.2 + .95 * lace) + line * (.5 + .7 * lace) + wash * (.25 + .9 * lace) + smoothstep(48., 6., sh) * lace * .22, 0., 1.);
          float lamp = 0.; vec3 fl = vec3(.0); for (int i = 0; i < N; i++) { vec3 L = lp[i] - w; float d2 = dot(L, L); fl += lc[i] * max(0., L.y / sqrt(d2)) / (1. + d2 * .006); }
          col = mix(col, vec3(.20, .245, .32) * (.4 + .5 * n(p * 2.3) + .45 * fb(p * 1.3 + 3.)) + fl * .5, foam);
          col = mix(col, vec3(.034, .038, .054), 1. - exp(-max(0., D - 260.) * .00034)); gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const e = new T.Mesh(g, m); e.name = 'Sea'; e.frustumCulled = false; e.userData.noContact = true; S.add(e); S.up(t => { u.time.value = t; });
    return { lamp(p, c, k) { u.lp.value[N - 1].copy(p); u.lc.value[N - 1].set(c).multiplyScalar(k); } };
  }

  // ================================================================ building in rings: everything of the house is an arc about C
  const CX = 0, CZ = -6, F1 = TOP + .45, at = (a, r, y = 0) => V(CX + Math.sin(a) * r, y, CZ + Math.cos(a) * r);   // a: 0 inland, + toward +x
  function works(S) {
    const B = new Map(), X = {
      raw(mat, p, uv) { if (!B.has(mat)) B.set(mat, { p: [], u: [] }); const b = B.get(mat); b.p.push(...p); b.u.push(...uv); },
      quad(mat, a, b, c, d, w = 1, h = 1, u0 = 0, v0 = 0) { X.raw(mat, [...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()], [u0, v0, u0 + w, v0, u0 + w, v0 + h, u0, v0, u0 + w, v0 + h, u0, v0 + h]); },
      geo(mat, g, m) { const q = (g.index ? g.toNonIndexed() : g).clone().applyMatrix4(m); X.raw(mat, Array.from(q.attributes.position.array), q.attributes.uv ? Array.from(q.attributes.uv.array) : new Array(q.attributes.position.count * 2).fill(0)); q.dispose(); },
      // an arc from angle a0 to a1, radius r0 to r1, height y0 to y1; heights and radii may be functions of the angle
      arc(mat, a0, a1, r0, r1, y0, y1, { n, faces = 'tbioe' } = {}) {
        const f = v => typeof v === 'function' ? v : () => v, R0 = f(r0), R1 = f(r1), Y0 = f(y0), Y1 = f(y1); n = n || Math.max(1, Math.ceil(Math.abs(a1 - a0) / .045)); const P = i => { const a = lerp(a0, a1, i / n); return [at(a, R0(a), Y0(a)), at(a, R1(a), Y0(a)), at(a, R1(a), Y1(a)), at(a, R0(a), Y1(a)), a]; };
        for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1), rm = mat.startsWith('room') ? .02 : .25, w = (q[4] - p[4]) * R1(p[4]) * rm, u = p[4] * R1(p[4]) * rm, h = rm < .1 ? 1 : (Y1(p[4]) - Y0(p[4])) * .25, d = (R1(p[4]) - R0(p[4])) * .25;
          if (faces.includes('t')) X.quad(mat, p[3], p[2], q[2], q[3], d, w, 0, u); if (faces.includes('b')) X.quad(mat, p[0], q[0], q[1], p[1], w, d, u); if (faces.includes('o')) X.quad(mat, p[1], q[1], q[2], p[2], w, h, u); if (faces.includes('i')) X.quad(mat, q[0], p[0], p[3], q[3], w, h, -u); }
        if (faces.includes('e')) { const p = P(0), q = P(n), d = (R1(a0) - R0(a0)) * .25, h = (Y1(a0) - Y0(a0)) * .25; X.quad(mat, p[0], p[1], p[2], p[3], d, h); X.quad(mat, q[1], q[0], q[3], q[2], d, h); }
      },
      box(mat, a, r, y, w, h, d, turn = 0) { X.geo(mat, new T.BoxGeometry(w, h, d), new T.Matrix4().compose(at(a, r, y + h / 2), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a + turn), V(1, 1, 1))); },
      place(mat, g, x, y, z, ry = 0, s = [1, 1, 1], rx = 0, rz = 0) { X.geo(mat, g, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(...s))); },
      finish(name, M, shadow = {}) { for (const [k, b] of B) { if (k === 'deck' || k === 'teak') for (let i = 0; i < b.u.length / 2; i++) { b.u[i * 2] = b.p[i * 3] * .16; b.u[i * 2 + 1] = b.p[i * 3 + 2] * .16 + b.p[i * 3 + 1] * .2; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.computeVertexNormals(); const e = new T.Mesh(g, M[k]); e.name = name + ' ' + k; e.castShadow = shadow[k] !== false && !M[k].transparent && !M[k].isMeshBasicMaterial; e.receiveShadow = true; e.userData.noContact = true; S.add(e); } B.clear(); },
    }; return X;
  }
  const lamp = (c, k) => new T.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: k, side: T.DoubleSide });
  function stuff() {
    const std = (color, roughness = .8, metalness = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide, ...o });
    const boards = K.tex(K.cv(256, 256, g => { g.fillStyle = '#e9e5dc'; g.fillRect(0, 0, 256, 256); const R = rng(5); for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(${R() < .5 ? '60,56,50' : '255,252,244'},${.03 + R() * .08})`; g.fillRect(0, i * 16, 256, 15); g.fillStyle = 'rgba(40,36,30,.3)'; g.fillRect(0, i * 16 + 15, 256, 1); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(70,64,56,${R() * .1})`; g.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1); } })), wood = K.tex(K.cv(256, 256, g => { const R = rng(8); for (let i = 0; i < 16; i++) { g.fillStyle = ['#8f5f38', '#9d6a40', '#83552f', '#a87548'][R() * 4 | 0]; g.fillRect(i * 16, 0, 16, 256); g.fillStyle = 'rgba(30,16,6,.6)'; g.fillRect(i * 16, 0, 1, 256); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(50,26,10,${R() * .16})`; g.fillRect(i * 16 + R() * 14, R() * 256, 1, 30 + R() * 120); } } }));
    const teak = K.tex(K.cv(256, 256, g => { const R = rng(21); for (let i = 0; i < 16; i++) { const v = R() * 26 | 0; g.fillStyle = `rgb(${142 + v},${116 + v},${88 + v})`; g.fillRect(0, i * 16, 256, 16); g.fillStyle = 'rgba(24,16,10,.85)'; g.fillRect(0, i * 16, 256, 1.4); g.fillRect(R() * 256, i * 16, 1.4, 16); for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(60,38,20,${R() * .13})`; g.fillRect(R() * 256, i * 16 + 1 + R() * 14, 30 + R() * 120, 1); } } }));
    const block = K.tex(K.cv(512, 512, g => { const R = rng(33); g.fillStyle = '#3c362f'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512;) { const h = [10, 16, 22, 32][R() * 4 | 0]; for (let x = -R() * 60; x < 512;) { const w = 30 + R() * 110, v = 118 + R() * 80 | 0; g.fillStyle = `rgb(${v},${v * .92 | 0},${v * .81 | 0})`; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = 'rgba(255,248,230,.13)'; g.fillRect(x + 1, y + 1, w - 2, 1.5); g.fillStyle = 'rgba(20,14,8,.25)'; g.fillRect(x + 1, y + h - 3, w - 2, 2); x += w; } y += h; } }));
    const slab = K.tex(K.cv(512, 512, g => { const R = rng(12); g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 196 + R() * 26 | 0, x = (i * 128 + (j % 2) * 64) % 512; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; for (const q of [x, x - 512]) g.fillRect(q + 1.5, j * 128 + 1.5, 125, 125); } for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${R() < .5 ? '70,62,52' : '255,252,246'},${R() * .13})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 2); } g.fillStyle = '#6d665b'; for (let j = 0; j < 4; j++) g.fillRect(0, j * 128 - 1, 512, 2.5); }));
    for (const t of [boards, wood, slab, teak, block]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; }
    // the back wall of the rooms, painted lit: shelves, pictures, a hearth, doorways, brighter under each ceiling lamp
    const room = K.tex(K.cv(2048, 256, g => { const R = rng(31); const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#ffd9a0'); l.addColorStop(.6, '#e2a866'); l.addColorStop(1, '#a87442'); g.fillStyle = l; g.fillRect(0, 0, 2048, 256); let x = 20; while (x < 2000) { const w = 60 + R() * 150, k = R(); if (k < .3) { g.fillStyle = '#5b3a20'; g.fillRect(x, 30, w, 226); for (let r = 0; r < 5; r++) { g.fillStyle = '#ffcf8c'; g.fillRect(x + 4, 38 + r * 42, w - 8, 34); let b = x + 6; while (b < x + w - 12) { const q = 3 + R() * 6, h = 16 + R() * 16; g.fillStyle = ['#7b3a2a', '#2f4d5c', '#c9b48a', '#46603c', '#30303a', '#b0763a'][R() * 6 | 0]; g.fillRect(b, 72 + r * 42 - h, q, h); b += q + (R() < .15 ? 14 : 1); } } } else if (k < .62) { const h = 70 + R() * 60; g.fillStyle = '#2c211a'; g.fillRect(x - 3, 57, w + 6, h + 6); g.fillStyle = ['#c8b79a', '#38546a', '#8a3b2a', '#d6c7a4'][R() * 4 | 0]; g.fillRect(x, 60, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = ['rgba(240,220,170,.6)', 'rgba(30,40,60,.6)', 'rgba(190,90,50,.55)'][R() * 3 | 0]; g.beginPath(); g.ellipse(x + R() * w, 60 + R() * h, 6 + R() * w * .24, 4 + R() * h * .2, R() * 3, 0, 7); g.save(); g.clip(); g.fillRect(x, 60, w, h); g.restore(); } } else if (k < .8) { g.fillStyle = '#4a2f1b'; g.fillRect(x, 40, w * .6, 216); g.fillStyle = '#ffe6ba'; g.fillRect(x + 4, 44, w * .6 - 8, 212); } x += w + 16 + R() * 60; } for (let i = 0; i < 34; i++) { const cx = 30 + i * 60, q = g.createRadialGradient(cx, 0, 2, cx, 40, 110); q.addColorStop(0, 'rgba(255,244,214,.75)'); q.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = q; g.fillRect(cx - 110, 0, 220, 160); } }));
    // light from below, netted by the ripples
    const ripples = K.tex(K.cv(256, 256, g => { const d = g.createImageData(256, 256), f = (x, y) => { const a = fbm(x * .045, y * .045, 3), b = fbm(x * .045 + 30, y * .045 + 9, 3); return 1 - Math.abs(noise(x * .07 + a * 5, y * .07 + b * 5) * 2 - 1); }; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 256, w = y / 256, v = lerp(lerp(f(x, y), f(x - 256, y), u), lerp(f(x, y - 256), f(x - 256, y - 256), u), w), i = (y * 256 + x) * 4, k = 70 + 185 * Math.pow(clamp(v), 5); d.data[i] = k * .8; d.data[i + 1] = d.data[i + 2] = k; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); })); ripples.wrapS = ripples.wrapT = T.RepeatWrapping; ripples.repeat.set(.14, .14); ripples.anisotropy = 8;
    const room2 = room.clone(); room2.offset.x = .43; room2.wrapS = T.RepeatWrapping; room.wrapS = T.RepeatWrapping; room2.needsUpdate = true;
    return { room2: new T.MeshBasicMaterial({ map: room2, side: T.DoubleSide }), plaster: std('#dcd7cb', .72, 0, { map: boards }), wood: std('#c79a6c', .55, 0, { map: wood }), roof: std('#8a5a3c', .36, .75), metal: std('#23262a', .45, .7), stone: std('#b7ab98', .92, 0, { map: block, bumpMap: block, bumpScale: .05 }), deck: std('#a39c8f', .74, 0, { map: slab }), teak: std('#d9b48c', .62, 0, { map: teak }), slat: std('#a8754a', .55, 0, { map: wood, emissive: '#6e3f1c', emissiveIntensity: .32 }), pave: std('#6e6960', .9), rail: std('#d9f0f4', .06, .1, { transparent: true, opacity: .13, depthWrite: false }), glass: std('#a9c4d2', .03, .75, { transparent: true, opacity: .2, depthWrite: false, envMapIntensity: 3.2 }), room: new T.MeshBasicMaterial({ map: room, color: C('#ffffff').multiplyScalar(.95), side: T.DoubleSide, toneMapped: true }), floor: std('#7d5231', .4, 0, { emissive: '#5a3414', emissiveIntensity: .5 }), ceil: std('#e8dcc6', .8, 0, { emissive: '#c98f4f', emissiveIntensity: .42 }), warm: lamp('#ffc98a', 3.4), cool: lamp('#bfe2ff', 3), amber: lamp('#ff9a3c', 4), pool: new T.MeshPhysicalMaterial({ color: '#04343a', roughness: .06, emissive: '#1c9c9c', emissiveIntensity: .62, emissiveMap: ripples, clearcoat: 1, side: T.DoubleSide }), sofa: std('#d9cbb4', .9), dark: std('#2b211b', .7), fabric: std('#8c3f2c', .9), road: std('#26272a', .93), paint: std('#cfc9b4', .8, 0, { emissive: '#3a3830', emissiveIntensity: .4 }) };
  }
  const PLANT = [-1.12, -.86, -.3, .3, .86, 1.12];   // where the terrace has planters, as angles
  const A0 = -1.34, A1 = 1.34, U0 = -.62, U1 = 1.12, RI = 19, RO = 30, PAD = { z: CZ - 13.5, r: 9.6 };
  function house(S, M) {
    const X = works(S), f2 = F1 + 4.1;
    // the lower floor: slab, deep eaves, rooms, a wall of glass toward the sea
    X.arc('plaster', A0 - .05, A1 + .05, 15.4, RO + 1.2, F1 - .45, F1); X.arc('floor', A0, A1, RI, RO - .3, F1 + .01, F1 + .04, { faces: 't' }); X.arc('ceil', A0, A1, RI, RO - .3, F1 + 3.5, F1 + 3.52, { faces: 'b' });
    X.arc('plaster', A0 - .07, A1 + .07, 16.4, RO + 1.1, F1 + 3.52, F1 + 4.05); X.arc('room', A0, A1, RO - .32, RO - .3, F1, F1 + 3.5, { faces: 'i' }); X.arc('plaster', A0, A1, RO - .28, RO, F1, F1 + 3.6, { faces: 'oe' });
    X.arc('glass', A0, A1, RI, RI + .05, F1, F1 + 3.5, { faces: 'o' }); for (const a of [A0, A1]) X.quad('glass', at(a, RI, F1), at(a, RO, F1), at(a, RO, F1 + 3.5), at(a, RI, F1 + 3.5));
    // the upper floor: a shorter arc set back, over it the roof
    X.arc('floor', U0, U1, RI + 2.4, RO + .2, f2 + .02, f2 + .05, { faces: 't' }); X.arc('room2', U0, U1, RO + .1, RO + .12, f2, f2 + 3.3, { faces: 'i' }); X.arc('plaster', U0, U1, RO + .14, RO + .42, f2 - .1, f2 + 3.6, { faces: 'oe' }); X.arc('glass', U0, U1, RI + 2.4, RI + 2.45, f2, f2 + 3.4, { faces: 'o' }); X.arc('ceil', U0, U1, RI + 2.4, RO + .1, f2 + 3.3, f2 + 3.32, { faces: 'b' }); for (const a of [U0, U1]) X.quad('glass', at(a, RI + 2.4, f2), at(a, RO, f2), at(a, RO, f2 + 3.4), at(a, RI + 2.4, f2 + 3.4));
    // a copper roof like a wing: it lifts from the hearth tower to a high free tip
    const rise = a => f2 + 3.5 + 3.4 * Math.pow(ss(U0 - .1, U1 + .3, a), 1.5), inn = a => 16.2 - 3.4 * ss(.1, 1.3, a), out = a => RO + 2.4 - 1.2 * ss(.4, 1.3, a); X.arc('roof', U0 - .1, U1 + .24, inn, out, rise, a => rise(a) + .34, { n: 60 }); X.arc('warm', U0, U1 + .1, a => inn(a) + .7, a => inn(a) + .8, a => rise(a) - .05, a => rise(a) - .01, { faces: 'b', n: 60 });
    X.arc('glass', U0, U1, RI + 2.4, RI + 2.45, f2 + 3.4, rise, { faces: 'o' }); X.arc('slat', U0, U1, RO + .1, RO + .12, f2 + 3.3, rise, { faces: 'i' });
    // walls between the rooms, slatted ceilings, columns, rugs: something to see at every depth behind the glass
    for (const a of [-1.02, -.44, .2, .6, .95]) X.box('plaster', a, 26.4, F1, .22, 3.5, 6.6); for (const a of [-.3, .34, .86]) X.box('plaster', a, 27, f2, .2, 3.3, 5.6);
    for (const [y, a0, a1, r0] of [[F1 + 3.36, A0 + .02, A1 - .02, RI + .3], [f2 + 3.16, U0 + .02, U1 - .02, RI + 2.7]]) for (let r = r0; r < RO - .6; r += .62) X.arc('slat', a0, a1, r, r + .16, y, y + .12, { faces: 'bio' });
    for (const [a, r, w, d, m] of [[-.08, 23, 6, 4.2, 'fabric'], [.42, 24.4, 5.4, 3.6, 'sofa'], [1.08, 24, 5, 3.6, 'fabric'], [-1.12, 24.6, 4.4, 3.4, 'sofa']]) X.box(m, a, r, F1 + .02, w, .03, d);
    for (const [a, r, y] of [[-.5, 22, F1], [.24, 21.6, F1], [.99, 21.8, F1], [-.36, 23.4, f2], [.52, 23.6, f2]]) { X.box('dark', a, r, y, .55, .6, .55); }
    for (const a of [.38, .42, .46]) { X.box('metal', a, 24.4, F1 + 2.2, .02, 1.2, .02); X.box('amber', a, 24.4, F1 + 2, .3, .2, .3); }
    // standing seams on the copper, and a thin bright edge to it
    for (let a = U0 - .08; a < U1 + .22; a += .036) { const r0 = inn(a) + .06, r1 = out(a) - .06, p = at(a, (r0 + r1) / 2, rise(a) + .37); X.place('roof', new T.BoxGeometry(.05, .07, r1 - r0), p.x, p.y, p.z, a); }
    // glazing bars, and slim posts out at the eaves
    for (let a = A0; a <= A1 + .001; a += .0893) { X.box('metal', a, RI, F1, .07, 3.5, .14); if (Math.abs(a % .35) < .05) X.box('metal', a, 17, F1, .13, 3.55, .13); } for (let a = U0; a <= U1; a += .087) X.box('metal', a, RI + 2.4, f2, .06, rise(a) - f2, .12); X.arc('metal', A0, A1, RI - .05, RI + .1, F1 + 2.72, F1 + 2.8); X.arc('metal', U0, U1, RI + 2.35, RI + 2.5, f2 + 2.7, f2 + 2.77);
    // lamps along the eaves, down the rooms
    X.arc('warm', A0, A1, 16.7, 16.76, F1 + 3.47, F1 + 3.51, { faces: 'b' }); for (let a = A0 + .06; a < A1; a += .125) X.box('warm', a, 23.5 + 2 * Math.sin(a * 9), F1 + 3.42, .22, .07, .22); for (let a = U0 + .08; a < U1; a += .14) X.box('warm', a, 25.6, f2 + 3.22, .22, .07, .22);
    // the hearth: a stone tower the two floors turn on
    X.arc('stone', -.86, -.64, 21, RO + 1.8, TOP - 1, f2 + 7.6); X.arc('metal', -.83, -.67, 22, RO + 1, f2 + 7.6, f2 + 8.2); X.box('dark', -.75, 20.94, F1 + .5, 2.9, 1.2, .2); X.box('amber', -.75, 20.82, F1 + .62, 2.3, .16, .08); for (const y of [2, 4.4, 6.8]) X.box('warm', -.75, 20.95, f2 + y - 1.2, .16, 1.5, .1);
    // the terrace of the upper floor, planted, with a glass rail
    X.arc('deck', A0, U0 - .02, 17, RO, F1 + 4.05, F1 + 4.12, { faces: 'ti' }); for (const [a, b] of [[A0, -.87], [U0, U1]]) X.arc('rail', a, b, 17.3, 17.34, F1 + 4.05, F1 + 5.1, { faces: 'o' });
    // what is in the rooms
    const seat = (a, r, y, w, turn = 0, m = 'sofa') => { X.box(m, a, r, y + .12, w, .34, .95, turn); X.box(m, a, r + (turn ? 0 : .42), y + .12, w, .78, .22, turn); }; seat(-.2, 24.6, F1, 3.4); seat(.02, 25.4, F1, 2.6); seat(-.09, 21.6, F1, 2.4, 0, 'fabric'); X.box('dark', -.1, 23, F1 + .05, 1.9, .34, 1.1); X.box('wood', .42, 24.4, F1 + .7, 3.6, .08, 1.2); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) X.box('dark', .42 + (i - 1.5) * .038, 24.4 + s * 1, F1, .46, .9, .46); X.box('dark', .78, 24.6, F1, 4.2, .95, 1.1); X.box('plaster', .78, 24.6, F1 + .95, 4.4, .06, 1.25); for (let i = 0; i < 3; i++) X.box('amber', .72 + i * .06, 24.6, F1 + 2.1, .2, .26, .2); seat(1.08, 25, F1, 2.8); X.box('dark', -1.1, 24.6, F1 + .4, 2.6, .5, 1.6); X.box('dark', -1.1, 24.6, F1, 2.2, .4, .4); seat(.3, 26, f2, 3); X.box('sofa', .7, 26.2, f2, 3.4, .55, 2.1); X.box('dark', .7, 27.6, f2, 3.6, 1.1, .16); X.box('wood', -.1, 25.4, f2 + .7, 2.4, .08, 1.1); for (const a of [-.32, .2, .62, 1.22]) { X.box('metal', a, 27.6, F1, .05, 1.5, .05); X.box('warm', a, 27.6, F1 + 1.45, .34, .36, .34); }
    // the terrace: paving between the wings, the ring out over the edge, a pool along the west side
    X.arc('deck', A0 - .05, A1 + .05, .2, 15.4, F1 - .5, F1 - .06, { faces: 'to' }); const ring = new T.CylinderGeometry(PAD.r, PAD.r - .5, .55, 72); X.place('teak', ring, CX, F1 - .3, PAD.z); X.place('plaster', new T.CylinderGeometry(PAD.r - .5, PAD.r - .9, .5, 72), CX, F1 - .86, PAD.z);
    for (let i = -4; i <= 4; i++) { const x = i * 2.1, w = Math.sqrt(Math.max(1, (PAD.r - .9) ** 2 - x * x)); X.place('metal', new T.BoxGeometry(.22, .8, w * 2), x, F1 - 1.45, PAD.z); } for (const x of [-6.3, -2.1, 2.1, 6.3]) { const a = V(x, F1 - 1.8, PAD.z - 3.2), b = V(x * .8, TOP - 9.5, PAD.z + 8), d = b.clone().sub(a), c = a.clone().add(b).multiplyScalar(.5); X.geo('metal', new T.CylinderGeometry(.2, .26, d.length(), 10), new T.Matrix4().compose(c, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); }
    X.quad('deck', V(-PAD.r + .4, F1 - .065, PAD.z), V(PAD.r - .4, F1 - .065, PAD.z), V(14, F1 - .065, CZ + 3.4), V(-14, F1 - .065, CZ + 3.4));
    const tor = (r, w, y, m) => X.place(m, new T.RingGeometry(r, r + w, 96), CX, y, PAD.z, 0, [1, 1, 1], -PI / 2); tor(PAD.r - .42, .05, F1 - .012, 'warm'); tor(PAD.r - .34, .2, F1 - .015, 'metal');
    { // a fire table with a curved sofa round it, a long table under the eaves, planters
      const seatRing = (x, z, r, a0, a1) => { for (let i = 0; i < 9; i++) { const a = lerp(a0, a1, (i + .5) / 9), w = r * (a1 - a0) / 9 + .06; X.place('dark', new T.BoxGeometry(w, .22, .95), x + Math.sin(a) * r, F1 + .06, z + Math.cos(a) * r, a); X.place('sofa', new T.BoxGeometry(w - .05, .2, .95), x + Math.sin(a) * r, F1 + .28, z + Math.cos(a) * r, a); X.place('sofa', new T.BoxGeometry(w - .05, .5, .2), x + Math.sin(a) * (r + .42), F1 + .52, z + Math.cos(a) * (r + .42), a); } };
      seatRing(9.4, -3.4, 2.7, -.5, 2.6); X.place('stone', new T.CylinderGeometry(1.05, .9, .5, 28), 9.4, F1 + .18, -3.4); X.place('dark', new T.CylinderGeometry(.72, .72, .06, 24), 9.4, F1 + .44, -3.4); for (let i = 0; i < 9; i++) { const a = i * .7; X.place('amber', new T.ConeGeometry(.05 + (i % 3) * .02, .16 + (i % 4) * .07, 5), 9.4 + Math.sin(a) * .36 * (i % 3 ? 1 : .3), F1 + .55, -3.4 + Math.cos(a) * .36 * (i % 3 ? 1 : .3), a); }
      X.place('wood', new T.BoxGeometry(4.6, .09, 1.15), -6.6, F1 + .7, 3.6, .35); for (const [x, z] of [[-8.2, 4.2], [-5, 3]]) X.place('metal', new T.BoxGeometry(.1, .72, .9), x, F1 + .32, z, .35); for (let i = 0; i < 5; i++) for (const o of [-1, 1]) { const u = (i - 2) * .88, x = -6.6 + Math.cos(.35) * u + Math.sin(.35) * o * .95, z = 3.6 - Math.sin(.35) * u + Math.cos(.35) * o * .95; X.place('dark', new T.BoxGeometry(.46, .06, .46), x, F1 + .4, z, .35); X.place('dark', new T.BoxGeometry(.46, .5, .05), x + Math.sin(.35) * o * .22, F1 + .66, z + Math.cos(.35) * o * .22, .35); X.place('metal', new T.BoxGeometry(.4, .42, .4), x, F1 + .16, z, .35); }
      for (const a of PLANT) { X.box('stone', a, 14.7, F1 - .06, 2.1, .62, .8); X.box('warm', a, 14.27, F1 - .02, 1.9, .03, .03); }
    }
    { const n = 60, rail = (i) => { const a = lerp(PI * .56, PI * 1.44, i / n); return V(CX + Math.sin(a) * (PAD.r - .16), F1 - .06, PAD.z + Math.cos(a) * (PAD.r - .16)); }; for (let i = 0; i < n; i++) {  const p = rail(i), q = rail(i + 1), h = V(0, 1.05, 0); X.quad('rail', p, q, q.clone().add(h), p.clone().add(h)); if (i % 5 === 0) X.place('metal', new T.BoxGeometry(.05, 1.08, .05), p.x, p.y + .54, p.z); } }
    // the pool, its far lip level with the terrace, its water lit from below
    { const g = new T.Shape(); g.moveTo(-26, 3); g.quadraticCurveTo(-25.5, -4.6, -17, -6.6); g.lineTo(-11.4, -7.4); g.quadraticCurveTo(-13.6, -1.5, -15.6, 2.6); g.quadraticCurveTo(-20, 5, -26, 3); X.place('pool', new T.ShapeGeometry(g, 20), 0, F1 - .02, 0, 0, [1, -1, 1], -PI / 2); X.place('plaster', new T.ExtrudeGeometry(g, { depth: 2.4, bevelEnabled: false, curveSegments: 20 }), 0, F1 - 2.46, 0, 0, [1.03, -1.06, 1], -PI / 2); }
    for (const [x, z, r] of [[14.5, -4.6, .5], [17, -2.6, .3], [20, -1, .1]]) { X.place('wood', new T.BoxGeometry(.75, .12, 2), x, F1 + .28, z, r); X.place('sofa', new T.BoxGeometry(.7, .1, 1.3), x, F1 + .38, z - .2, r); X.place('sofa', new T.BoxGeometry(.7, .1, .8), x, F1 + .55, z + .8, r, [1, 1, 1], -.6); }
    // the rooms under the terrace, in the face of the cliff: one long slot of light toward the sea
    { const y = TOP - 7.4, p = i => { const a = PI + lerp(-.92, .92, i / 36); return [Math.sin(a), Math.cos(a)]; }; for (let i = 0; i < 36; i++) { const a = p(i), b = p(i + 1), q = (n, r, h) => V(CX + n[0] * r, h, CZ - 1 + n[1] * r), wall = (m, r, y0, y1) => X.quad(m, q(a, r, y0), q(b, r, y0), q(b, r, y1), q(a, r, y1)); wall('plaster', 21.4, y - 1.7, y); wall('plaster', 21.4, y + 2.7, y + 3.7); wall('glass', 21.3, y, y + 2.7); X.quad('room', q(a, 18.4, y), q(b, 18.4, y), q(b, 18.4, y + 2.7), q(a, 18.4, y + 2.7), .028, 1, i * .028); X.quad('ceil', q(a, 18.4, y + 2.7), q(b, 18.4, y + 2.7), q(b, 21.6, y + 2.7), q(a, 21.6, y + 2.7)); X.quad('floor', q(a, 18.4, y), q(b, 18.4, y), q(b, 21.6, y), q(a, 21.6, y)); X.quad('deck', q(a, 12, y + 3.9), q(b, 12, y + 3.9), q(b, 21.4, y + 3.72), q(a, 21.4, y + 3.72)); X.quad('rail', q(a, 21.2, y + 3.7), q(b, 21.2, y + 3.7), q(b, 21.2, y + 4.75), q(a, 21.2, y + 4.75)); if (i % 2) X.box('dark', a[0] ? Math.atan2(a[0], a[1]) : PI, 19, y + 3.75, 1.5, .5, .7); X.quad('plaster', q(a, 14, y - 1.7), q(b, 14, y - 1.7), q(b, 21.4, y - 1.7), q(a, 21.4, y - 1.7)); if (i % 3 === 0) X.place('metal', new T.BoxGeometry(.08, 2.7, .12), CX + a[0] * 21.3, y + 1.35, CZ - 1 + a[1] * 21.3, Math.atan2(a[0], a[1])); } }
    X.finish('House', M, { floor: false, ceil: false, warm: false, amber: false, pool: false, room: false, room2: false, slat: false });
  }

  // ================================================================ the way in: coast road, drive, court, garden
  function strip(X, mat, pts, w, y) { for (let i = 0; i + 1 < pts.length; i++) { const n = j => { const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; }, p = pts[i], q = pts[i + 1], a = n(i), b = n(i + 1), e = (o, m, s) => V(o[0] + m[0] * s * w / 2, y(...o), o[1] + m[1] * s * w / 2); X.quad(mat, e(p, a, -1), e(p, a, 1), e(q, b, 1), e(q, b, -1)); } }
  function grounds(S, M, lite) {
    const X = works(S), R = rng(92), roadY = x => brow(x) + 1.2 + (1 - Math.exp(-((x / 90) ** 4))) * 3 + .18, main = [], drive = []; for (let x = -2300; x <= 2300; x += Math.abs(x) < 400 ? 8 : 40) main.push([x, ROAD(x)]); const ry = (x, z) => Math.max(roadY(x), land(x, ROAD(x)) + .18);
    strip(X, 'road', main, 11, ry); for (const o of [-.16, .16]) strip(X, 'paint', main.filter(p => Math.abs(p[0]) < 900).map(p => [p[0], p[1] + o]), .12, (x, z) => ry(x) + .04); for (const o of [-4.7, 4.7]) strip(X, 'paint', main.filter(p => Math.abs(p[0]) < 900).map(p => [p[0], p[1] + o]), .12, (x, z) => ry(x) + .04);
    const curve = new T.CatmullRomCurve3([V(74, 0, ROAD(74)), V(66, 0, 84), V(38, 0, 66), V(12, 0, 58), V(0, 0, 44)]).getPoints(40); curve.forEach(p => drive.push([p.x, p.z])); const dy = (x, z) => Math.max(land(x, z), TOP) + .12; strip(X, 'pave', drive, 5.2, dy); X.place('pave', new T.CircleGeometry(11.5, 48), 0, TOP + .14, 40, 0, [1.35, 1, 1], -PI / 2); X.place('deck', new T.CylinderGeometry(3.1, 3.1, .5, 40), 0, TOP + .3, 41); X.place('warm', new T.RingGeometry(3.12, 3.2, 48), 0, TOP + .2, 41, 0, [1, 1, 1], -PI / 2);
    // a front door under a canopy, garden walls, a gate, bollards
    X.box('wood', .02, RO + .1, F1, 3, 3.1, .2); X.box('warm', .02, RO + .2, F1 + 3.15, 3.4, .08, .1); X.arc('roof', -.14, .18, RO, RO + 3.4, F1 + 3.5, F1 + 3.7); for (const a of [-.12, .16]) X.box('metal', a, RO + 3, TOP, .14, 4, .14); for (const [a, b] of [[-1.08, -.24], [.34, 1.02]]) X.arc('stone', a, b, 52, 52.4, a => land(at(a, 52).x, at(a, 52).z) - .6, a => land(at(a, 52).x, at(a, 52).z) + 1.7); for (const s of [-1, 1]) { X.place('stone', new T.BoxGeometry(1.1, 2.6, 1.1), 69 + s * 4.2, TOP + 1.6, 97 + s * 1); X.place('warm', new T.BoxGeometry(.5, .3, .5), 69 + s * 4.2, TOP + 3.05, 97 + s * 1); }
    const pools = S.lampPools = [], glow = [], bol = (x, z) => { const y = Math.max(TOP, land(x, z)); X.place('metal', new T.BoxGeometry(.13, .72, .13), x, y + .36, z); X.place('warm', new T.BoxGeometry(.15, .1, .15), x, y + .74, z); glow.push([x, y + .8, z, .8, '#ffb368', .6]); pools.push([x, y + .1, z, 3, '#ffab60', .7]); }; for (let i = 2; i < 40; i += 3) for (const s of [-1, 1]) { const p = curve[i], q = curve[i + 1], d = Math.hypot(q.x - p.x, q.z - p.z); bol(p.x - (q.z - p.z) / d * 3.2 * s, p.z + (q.x - p.x) / d * 3.2 * s); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) bol(s * (31 + i * 1.8), -2 + i * 5.4);
    // street lamps and the guard rail of the coast road
    for (let x = -860; x < 880; x += 62) { const y = ry(x), z = ROAD(x) - 6.6; X.place('metal', new T.CylinderGeometry(.09, .14, 9, 6), x, y + 4.5, z); X.place('metal', new T.BoxGeometry(.1, .1, 2.4), x, y + 8.9, z + 1.1); X.place('amber', new T.BoxGeometry(.3, .1, .7), x, y + 8.8, z + 2.1); glow.push([x, y + 8.6, z + 2.1, 2.6, '#ffa85a', 1]); pools.push([x, y + .1, z + 5, 11, '#ff9d4a', .8]); }
    X.finish('Grounds', M, { road: false, pave: false, paint: false, warm: false, amber: false });

    // cars: three in the court, the rest on the road with their lamps lit
    const F = CARS.of(S), put = (t, x, z, a, o) => F.add(t, { x, y: Math.max(TOP + .16, land(x, z) + .1), z, ry: a, ...o }); put('compact', 11, 36, 2.3, { col: '#0f3d3a', lit: 0, dirt: 0 }); put('suv', -12.4, 39, -1.9, { col: '#c8c9c6', lit: 0, dirt: .05 }); put('old', 7.5, 49, 1.1, { col: '#7d2f22', lit: 0, dirt: 0 });
    for (let i = 0; i < 26; i++) { const x = -700 + i * 56 + R() * 30, s = R() < .5 ? 1 : -1, a = Math.atan2(8, ROAD(x + 8) - ROAD(x)); F.add(['sedan', 'suv', 'compact', 'pickup', 'van'][R() * 5 | 0], { x, y: ry(x), z: ROAD(x) - s * -2.6, ry: s > 0 ? a : a + PI, col: ['#20242a', '#d8d9d6', '#5c6670', '#6e2420', '#263a55'][R() * 5 | 0], lit: 1 }); const fx = Math.sin(s > 0 ? a : a + PI), fz = Math.cos(s > 0 ? a : a + PI); glow.push([x + fx * 2.6, ry(x) + .75, ROAD(x) + s * 2.6 + fz * 2.6, 1.7, '#ffeccb', 1], [x - fx * 2.5, ry(x) + .85, ROAD(x) + s * 2.6 - fz * 2.5, 1, '#ff2a16', .9]); for (const [d, r, k] of [[7, 3.4, 1.1], [13, 5, .7]]) pools.push([x + fx * d, ry(x) + .1, ROAD(x) + s * 2.6 + fz * d, r, '#ffe6c0', k]); }
    F.flush?.();

    // palms: a leaning trunk and a crown of arched fronds
    const frond = () => { const p = [], c = [], ix = [], n = 9, col = C('#3d4d25'), tip = C('#6d6b36'); for (let i = 0; i <= n; i++) { const u = i / n, y = Math.sin(u * 1.9) * .55 - u * u * .85, z = u * 2.9, w = .42 * Math.sin(PI * Math.min(1, u * .9 + .12)) + .02, q = col.clone().lerp(tip, u); for (const [s, dy] of [[-1, -.16], [0, .03], [1, -.16]]) { p.push(s * w, y + dy * (w * 2), z); c.push(q.r * (s ? .8 : 1.1), q.g * (s ? .8 : 1.1), q.b * (s ? .8 : 1.1)); } if (i) { const a = i * 3; ix.push(a - 3, a, a + 1, a - 3, a + 1, a - 2, a - 2, a + 1, a + 2, a - 2, a + 2, a - 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const palms = [[-34, 12, 11], [-31, 19, 8.5], [-37, 24, 12.5], [35, 10, 10], [38, 17, 13], [33, 25, 8], [22, 36, 9], [-22, 37, 10.5], [-27, 45, 12], [27, 46, 11], [48, 58, 12], [57, 72, 9.5], [30, 70, 13], [-6, 58, 9], [-40, 3, 7.5], [80, 88, 11], [-52, 34, 10], [-60, 52, 12], [54, 32, 11]]; for (let i = 0; i < 26; i++) { const x = (R() - .5) * 760; palms.push([x + Math.sign(x) * 100, ROAD(x + Math.sign(x) * 100) - 14 - R() * 26, 8 + R() * 6]); }
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), leaves = [], trunks = [], tg = new T.CylinderGeometry(.13, .22, 1, 7, 7); for (let i = 0, p = tg.attributes.position; i < p.count; i++) { const y = p.getY(i) + .5, k = 1 + .14 * (Math.round(y * 7) % 2); p.setX(i, p.getX(i) * k + .055 * y * y * 6 * .4); p.setZ(i, p.getZ(i) * k); } tg.computeVertexNormals();
    for (const [x, z, h] of palms) { const y = land(x, z) - .2, a = R() * TAU, w = 1 + R() * .4; trunks.push(M4.compose(V(x, y + h / 2, z), Q.setFromEuler(E.set(0, a, 0)), V(w, h, w)).clone()); const cx = x + Math.cos(a) * .132 * w, cz = z - Math.sin(a) * .132 * w; for (let i = 0; i < (lite ? 13 : 20); i++) { const s = .8 + R() * .35; leaves.push(M4.compose(V(cx, y + h, cz), Q.setFromEuler(E.set(-.75 + (i % 3) * .5 + R() * .2, i * 2.4 + R() * .4, 0)), V(s, s, s)).clone()); } }
    const inst = (g, m, L, name, col) => { const e = new T.InstancedMesh(g, m, L.length); L.forEach((q, i) => { e.setMatrixAt(i, q); if (col) e.setColorAt(i, col(i)); }); e.name = name; e.castShadow = e.receiveShadow = true; e.frustumCulled = false; e.userData.noContact = true; S.add(e); return e; };
    inst(tg, new T.MeshStandardMaterial({ color: '#6b5a45', roughness: .95 }), trunks, 'Palm trunks'); inst(frond(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }), leaves, 'Palm fronds');
    // agaves, hedges and scrub, then trees up the slope
    const spike = () => { const p = [], ix = [], n = 22; for (let i = 0; i < n; i++) { const a = i * 2.399, t = .35 + (i / n) * .95, d = [Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)], w = [Math.cos(a) * .07, 0, -Math.sin(a) * .07], o = p.length / 3; p.push(-w[0], .02, -w[2], w[0], .02, w[2], d[0] * .55 + w[0] * 1.3, d[1] * .5, d[2] * .55 + w[2] * 1.3, d[0] * .55 - w[0] * 1.3, d[1] * .5, d[2] * .55 - w[2] * 1.3, d[0], d[1] * 1.05, d[2]); ix.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 3, o + 2, o + 4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const ag = [], sc = [], free = (x, z) => { const a = Math.hypot(x - CX, z - CZ); return !(a < 33 && z > CZ - 9) && !(Math.hypot(x / 1.35, z - 40) < 13) && !drive.some(p => Math.hypot(p[0] - x, p[1] - z) < 4) && Math.abs(z - ROAD(x)) > 9 && z - foot(x) > 15 && !(Math.abs(x) < 27 && z < 4); };
    for (let i = 0; i < 520; i++) { const x = (R() - .5) * 120, z = -14 + R() * 100; if (free(x, z)) { const s = .5 + R() * .8; (i % 3 ? ag : sc).push(M4.compose(V(x, land(x, z) + (i % 3 ? 0 : .2), z), Q.setFromEuler(E.set(0, R() * 6, 0)), V(s, s * (i % 3 ? 1 : .7), s)).clone()); } } for (let i = 0; i < (lite ? 1800 : 7000); i++) { const x = (R() - .5) * (i % 3 ? 700 : 1500), z = foot(x) + 14 + Math.pow(R(), 1.5) * 420; if (free(x, z) && noise(x * .03, z * .03) + noise(x * .11, z * .11) * .5 > .52) { const s = .6 + R() * R() * 2.6; sc.push(M4.compose(V(x, land(x, z) + s * .2, z), Q.setFromEuler(E.set(0, R() * 6, 0)), V(s, s * .72, s)).clone()); } }
    for (const a of PLANT) for (let i = 0; i < 5; i++) { const p = at(a + (i - 2) * .028, 14.7), s = .42 + R() * .2; (i % 2 ? sc : ag).push(M4.compose(V(p.x, F1 + .56 + (i % 2) * .22, p.z), Q.setFromEuler(E.set(0, R() * 6, 0)), V(s, s * 1.1, s)).clone()); }
    const ac = [C('#5c7466'), C('#6b8272'), C('#4c6350')], bc = [C('#4a5a34'), C('#5d6038'), C('#3c4a2e'), C('#6d6842')]; inst(spike(), new T.MeshStandardMaterial({ roughness: .6, side: T.DoubleSide }), ag, 'Agaves', i => ac[i % 3]); inst(K.leaves.far, K.leaves.mat, sc, 'Scrub', i => bc[i % 4]).castShadow = false;
    const trees = []; for (let i = 0; i < 700 && trees.length < (lite ? 90 : 230); i++) { const x = (R() - .5) * (i % 2 ? 620 : 1300), z = ROAD(x) + (R() < .4 ? -12 - R() * 40 : 14 + R() * 150); if (free(x, z) && Math.hypot(x, z) > 46) trees.push({ x, z, y: land(x, z) - .2, h: 5 + R() * 6, kind: i % 4 ? 'oak' : 'holly', lod: 2, col: ['#46533a', '#535a38', '#3a4932'][i % 3] }); } for (const x of [-46, -43, -40, 43, 46.5]) trees.push({ x, z: 14 + Math.abs(x) * .3, y: TOP - .2, h: 9 + R() * 3, r: 1.3, kind: 'holly', lod: 1, col: '#33452f' }); K.nature.plant(S, trees, { eye: [0, 0], shadow: false });
    return glow;
  }

  // Light lying on the ground under lamps, all of it in one draw: soft discs laid along the slope.
  function lightPools(S, list) {
    const p = [], q = [], c = [], ix = [], col = new T.Color(); for (const [x, y, z, r, tint, k] of list) { const o = p.length / 3; col.set(tint).multiplyScalar(k); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + a * r, Z = z + b * r, on = Math.abs(land(X, Z) - y) < 6 ? land(X, Z) : y; p.push(X, Math.max(on + .35, y - 3), Z); q.push(a, b); c.push(col.r, col.g, col.b); } ix.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('q', new T.Float32BufferAttribute(q, 2)); g.setAttribute('col', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    const e = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -30, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: 'attribute vec2 q; attribute vec3 col; varying vec2 u; varying vec3 c; void main(){ u = q; c = col; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 u; varying vec3 c; void main(){ float r = length(u); gl_FragColor = vec4(c * .34 * pow(max(0., 1. - r), 2.) / (1. + r * 3.), 1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` })); e.name = 'Lamp light'; e.renderOrder = 3; e.frustumCulled = false; e.userData.noContact = e.userData.keep = true; S.add(e);
  }

  // ================================================================ far off: houses on the hills, the bay's lights, haze over the sea
  function far(S, glow, lite) {
    const R = rng(733);
    // streets that follow the hill, one above the other, with their lamps and the homes along them
    const homes = [[], [], []], X = works(S), pool = []; let lane = 0;
    for (const up of [70, 150, 240, 350, 470]) for (const side of [-1, 1]) {
      const from = 150 + R() * 120 + up * .3, to = 1500 + R() * 1500, pts = []; lane++; for (let x = from; x < to; x += 14) { const wx = x * side, z = ROAD(wx) + up + 26 * Math.sin(x * .013 + lane * 1.7) + 12 * Math.sin(x * .031 + lane); pts.push([wx, z]); }
      strip(X, 'road', pts, 6, (x, z) => land(x, z) + .5);
      pts.forEach(([x, z], i) => {
        if (i % 4 === lane % 4) { const y = land(x, z) + 6; glow.push([x, y, z - 3, 1.9, '#ffae5c', .85]); pool.push([x, y - 5.4, z - 2, 9, '#ff9d4a', .5]); }
        for (const o of [-1, 1]) if (R() < .5) { const hz = z + o * (13 + R() * 7), hx = x + (R() - .5) * 6, w = 11 + R() * 9; if (Math.hypot(hx, hz) < 130) continue; homes[R() * 3 | 0].push([hx, land(hx, hz), hz, w, 3.3 + R() * 1.2, 8 + R() * 5, (side > 0 ? 1 : -1) * .1 + (R() - .5) * .5]); }
        if (R() < .05) { glow.push([x, land(x, z) + 1.2, z - 1, 1.3, '#fff0d2', 1], [x + 3.5 * side, land(x, z) + 1.2, z - 1, 1, '#ff2a16', .8]); }
      });
    }
    for (let i = 0; i < 70; i++) { const x = (R() < .5 ? -1 : 1) * (130 + R() * 900), z = ROAD(x) - 15 - R() * 12; if (z - foot(x) > 24) homes[i % 3].push([x, land(x, z), z, 13 + R() * 9, 3.6 + R(), 9 + R() * 4, (R() - .5) * .3]); }
    X.finish('Hill streets', { road: new T.MeshStandardMaterial({ color: '#2b2b2e', roughness: .9 }) }, { road: false });
    // a home: a long lower floor, a shorter one over it, thin roofs, a wall of windows toward the sea; three kinds
    const wins = v => K.tex(K.cv(256, 128, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128); const Q = rng(4 + v * 9); for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) if (Q() < .56) { const x = 6 + i * 23, y = 14 + j * 62, w = 14 + Q() * 7, h = 34 + Q() * 12, c = ['#ffc27a', '#ffb060', '#ffdcae', '#ffcf94'][Q() * 4 | 0], l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, c); l.addColorStop(1, '#8a5a30'); g.fillStyle = l; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(30,18,8,.8)'; g.fillRect(x + w / 2, y, 1.5, h); if (Q() < .4) { g.fillStyle = 'rgba(60,34,16,.55)'; g.fillRect(x + Q() * w * .5, y + h * .45, w * .45, h * .55); } } }));
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), kind = v => { const p = [], n = [], u = [], c = [], put = (w, h, d, x, y, z, t, lit) => { const b = new T.BoxGeometry(w, h, d).toNonIndexed(); b.translate(x, y + h / 2, z); const P = b.attributes.position, N = b.attributes.normal, U = b.attributes.uv; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); const f = lit && Math.abs(N.getY(i)) < .5; u.push(f ? U.getX(i) * (N.getZ(i) < -.5 ? 1 : .4) : .002, f ? U.getY(i) * .5 + (lit - 1) * .5 : .002); c.push(t, t, t); } };
      put(1, .8, 1, 0, 0, 0, 1, 1); put(1.12, .06, 1.16, 0, .8, -.04, .55); put(.56, .72, .8, [-.2, .18, .22][v], .86, .06, .9, 2); put(.68, .06, .98, [-.2, .18, .22][v], 1.58, .02, .5); put(1.3, .5, 1.5, 0, -.5, -.1, .6); put(.1, 1.1, .16, [.36, -.38, -.34][v], .8, .2, .7);
      const g = new T.BufferGeometry(); for (const [k, a, w] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, w)); return g; };
    homes.forEach((L, v) => { const e = new T.InstancedMesh(kind(v), new T.MeshStandardMaterial({ color: '#a39a8c', vertexColors: true, roughness: .85, emissive: '#ffffff', emissiveMap: wins(v), emissiveIntensity: 1.5 }), L.length); L.forEach(([x, y, z, w, h, d, a], i) => { e.setMatrixAt(i, M4.compose(V(x, y + .5, z), Q.setFromAxisAngle(V(0, 1, 0), a), V(w, h, d))); e.setColorAt(i, C(['#d8d2c4', '#a99f8f', '#c8b9a0', '#77736c'][i % 4])); if (i % 3) pool.push([x, y + .8, z - d * .5 - 3, w * .55, '#ffb268', .32]); }); e.name = 'Homes'; e.frustumCulled = false; e.castShadow = false; e.userData.noContact = true; S.add(e); });
    // the town where the bay curves out: too far for shapes, close lamps low on the shore thinning up the hill
    for (let i = 0; i < (lite ? 600 : 1500); i++) { const s = R() < .5 ? -1 : 1, x = s * (900 + Math.pow(R(), .8) * 2300), k = Math.pow(R(), 2.6), z = foot(x) + 26 + k * 620; glow.push([x, land(x, z) + 4 + R() * 5, z, 2.4 + R() * 2.4, ['#ffb566', '#ffd9a0', '#ff9a48', '#ffcf94', '#ffe9c4'][R() * 5 | 0], .35 + R() * R() * .65]); }
    lightPools(S, [...pool, ...(S.lampPools || [])]);
    for (const [x, z] of [[-620, -1500], [410, -2100], [1300, -1700]]) glow.push([x, 7, z, 13, '#fff0d0', .9], [x + 16, 4, z, 7, '#ff5a30', .7]);   // boats
    const n = glow.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n), q = new T.Color(); glow.forEach(([x, y, z, r, col, k], i) => { p.set([x, y, z], i * 3); q.set(col).multiplyScalar(k); c.set([q.r, q.g, q.b], i * 3); s[i] = r; }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('col', new T.BufferAttribute(c, 3)); g.setAttribute('size', new T.BufferAttribute(s, 1));
    const m = new T.ShaderMaterial({ uniforms: { px: { value: 900 } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: 'attribute vec3 col; attribute float size; varying vec3 c; uniform float px; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); float d = -v.z, s = size * px / max(1., d); c = col * min(1., s / 2.) * (1.1 + 1.9 * smoothstep(300., 1500., d)); gl_PointSize = clamp(s, 2., 60.); v.xyz *= 1. - min(.02, 1.2 / max(1., d)); gl_Position = projectionMatrix * v; }', fragmentShader: `varying vec3 c; void main(){ float r = length(gl_PointCoord * 2. - 1.), k = pow(max(0., 1. - r), 2.6); gl_FragColor = vec4(c * (k * 1.1 + smoothstep(.34, 0., r) * 1.2), 1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` }), o = new T.Points(g, m); o.name = 'Lamps'; o.frustumCulled = false; o.renderOrder = 5; o.userData.noContact = o.userData.keep = true; o.onBeforeRender = (r, sc, cam) => { m.uniforms.px.value = r.getDrawingBufferSize(new T.Vector2()).y * .5 * cam.projectionMatrix.elements[5]; m.uniformsNeedUpdate = true; }; S.add(o);
  }

  // ================================================================ the flight
  const Y0 = F1 + 1.16, KEYS = [
    { t: 0, p: [0, Y0 + .35, PAD.z], still: 1 }, { t: 2, p: [0, Y0 + .75, PAD.z], still: 1 }, { t: 3.4, p: [0, Y0 + 7, PAD.z - 2] }, { t: 4.6, p: [-2, Y0 + 15, PAD.z - 15] }, { t: 6, p: [-20, Y0 + 14, -72] }, { t: 7.4, p: [-62, Y0 + 2, -118] }, { t: 9, p: [-122, 17, -170] }, { t: 10.6, p: [-122, 4.6, -238] }, { t: 12.4, p: [-44, 3.4, -262] }, { t: 14.2, p: [46, 9, -232] }, { t: 15.8, p: [104, 34, -166] }, { t: 17.4, p: [92, 58, -92] }, { t: 19, p: [50, 56, -52] }, { t: 20.8, p: [12, Y0 + 11, -30] }, { t: 22.6, p: [0, Y0 + 3.4, PAD.z] }, { t: 24.4, p: [0, Y0 + .35, PAD.z], still: 1 }];
  // The places to stand. at: the second of the flight it shows. from, to: an offset from the flier, where `on` is set, or a place.
  // Each view of the place stands still. fly: the same view when the armor slot is filled, following the flier: at, the second of the flight a
  // still shows; from, to: offsets from the flier (or places, where `on` is not set).
  const SHOTS = {
    shore: { name: 'Off the headland', from: [-78, 31, -92], to: [6, 29.5, -8], fov: 44, tall: { from: [-104, 34, -128], to: [2, 30, -8], fov: 50 }, note: 'The house on its cliff, from off the headland.', fly: { at: 5.45, on: 1, from: [-3.7, -.25, -2.5], to: [.9, -.72, 1.6], fov: 50, tall: { from: [-2.6, -.2, -5.6], to: [.5, -1, 3], fov: 64 } } },
    launch: { name: 'On the terrace', from: [-8.4, F1 + 1.75, PAD.z - 5.4], to: [3.4, F1 + 3.1, 8], fov: 58, note: 'The house, from the end of the deck.', fly: { at: 2.75, from: [-3.9, F1 + 1.5, PAD.z - 6.6], to: [.3, F1 + 3.4, PAD.z + 1], fov: 56 } },
    out: { name: 'From the upper terrace', from: [17.3, F1 + 5.7, -1.2], to: [-25, F1 - 3.4, -13], fov: 60, note: 'Over the terrace and the pool to the bay.', fly: { at: 6 } },
    skim: { name: 'Over the water', from: [47, 3.1, -92], to: [2, 21, -22], fov: 54, note: 'Up at the headland from low over the water.', fly: { at: 11.9, on: 1, from: [6.6, 1.1, -4.6], to: [-2.4, .1, 3.4], fov: 52 } },
    chase: { name: 'From the west', from: [122, 58, -122], to: [4, 27, -4], fov: 36, note: 'The headland from the west.', fly: { at: 16.7, on: 1, from: [5.6, 3.4, -8.2], to: [-2.4, -2.6, 6], fov: 54 } },
    land: { name: 'Over the terrace', from: [-31, F1 + 13, -47], to: [5, F1 + 1.4, 3], fov: 48, note: 'The terrace and the house from the air.', fly: { at: 21, on: 1, from: [-3.6, -.9, -5.4], to: [.2, -.2, 1.4], fov: 54 } },
    coast: { name: 'The whole coast', from: [-176, 92, -214], to: [22, 34, 20], fov: 46, note: 'The headland, the coast road and the bay.', fly: { at: 8.4 } },
  };
  for (const k of KEYS) k.p = turned(k.p);
  for (const s of Object.values(SHOTS)) for (const c of [s, s.tall, s.fly, s.fly.tall]) if (c && c.from) { c.from = turned(c.from); c.to = turned(c.to); }
  async function build(S) {
    const q = new URLSearchParams(location.search), pause = SC._h.pause, lite = innerWidth < 760, tall = innerWidth < innerHeight * .8; S.anchors = S.anchors || {};
    const pre = { tod: 'night', weather: 'clear', sky: { top: '#03050b', mid: '#1a2333', bot: '#0b0f16', stars: 1, fog: '#141c2b', near: 500, far: 5200 }, li: { sky: '#6076a4', ground: '#262430', hemi: .5, sunCol: '#b4c1e4', sun: .6, dir: turned(MOON.toArray()) }, lit: 1, exp: 1.1 };
    S._pre = pre; S.lookAs = 'night'; K.sky(S, pre.sky); K.lights(S, { ...pre.li, size: 90, at: [0, 30, 0] }); S.exposure = 1.1; await pause();
    // core/look.js gives every clear night one moon, one sky light and one haze, made for a lit city. This coast has only the moon, so it is
    // stronger here and comes from further round the side, which shows the shape of the cliffs. Set before each frame drawn (S.cull):
    // look.js sets its own when the scene is first drawn, after a still has run its S.up for the last time.
    // The night's low mist bank, made for streets, would lie over the hills as a grey sheet: left out. The clouds are heavens()'s.
    const side0 = V(-.66, .52, .5).normalize(), air = C('#222b42'), night = () => { const w = S._w; if (!w) return; if (w.sun) { w.sun.intensity = 1.25; w.sun.color.set('#a9bff0'); w.sun.position.copy(w.sun.target.position).addScaledVector(side0, w.dist); } S._fit?.dir.copy(side0); if (S._sky && S._sky.preset.fog && S._sky.preset.fog.bank) { S.scene.fog?.color.copy(air); S._sky.set(K.sky.fromWorld(w.state, { fog: { haze: .00011, height: 170, bank: 0 }, clouds: { cover: 0, cirrus: 0 } })); } w.hemi.intensity = .46; w.hemi.color.set('#5d72a4'); w.hemi.groundColor.set('#2b2a30'); if (S.scene.fog) { S.scene.fog.color.copy(air); S.scene.fog.near = 260; S.scene.fog.far = 5200; } }, seen = S.cull; S.cull = c => { seen?.(c); night(); };
    const before = new Set(S.scene.children); heavens(S); const M = stuff(); coast(S, lite); spray(S, lite); await pause(); house(S, M); await pause(); const glow = grounds(S, M, lite); await pause(); far(S, glow, lite); await pause();
    const water = sea(S, [{ p: [0, F1 + 3, 10], c: '#ffb870', k: 1.5 }, { p: [18, F1 + 7, 4], c: '#ffb870', k: 1.1 }, { p: [0, TOP - 6, -26], c: '#ffb870', k: 1.2 }, { p: [330, 26, 60], c: '#ff9d4a', k: .5 }, { p: [-300, 26, 60], c: '#ff9d4a', k: .5 }], lite); await pause();
    for (const [x, y, z, k, r] of [[0, F1 + 2.9, 12, 1.5, 30], [17, F1 + 6, 6, 1.1, 28], [-17, F1 + 2.8, 6, 1.1, 26], [0, TOP - 5.4, -30, 1, 26], [0, TOP + 5, 38, 1, 34]]) { const l = new T.PointLight('#ffbd7c', k, r, 1.3); l.position.set(x, y, z); S.add(l); }
    { const site = new T.Group(); site.name = 'Site'; site.rotation.y = PI; for (const o of S.scene.children.slice()) if (!before.has(o)) site.add(o); S.add(site); site.updateMatrixWorld(true); }   // the sea to the south

    // ---- the flight path, in the scene's axes from here on
    const path = FLIGHT.path(KEYS, { loop: true }), over = (X, Z, x = -X, z = -Z) => Math.hypot(x, z - PAD.z) < PAD.r || Math.hypot(x, z - CZ) < 15 && z > CZ - 9 ? F1 - .05 : z < foot(x) - 3 ? 0 : null;
    // Whoever flies comes from the armor slot (scenes/malibu-armor.js). While it is empty the path is too, and nothing below makes a flame or a light.
    const armor = window.MALIBU_ARMOR ? await MALIBU_ARMOR.place(S) : null, F = armor ? FLIGHT.flier(S, armor.fig, { path, face: [0, 1], ...(armor.jets ? { jets: armor.jets } : {}), trail: { life: 3, width: .11, wind: [-.5, .1, -.2] }, light: { strength: 4.2, range: 52, wash: .6 }, ground: over }) : null;
    // a soft light that goes with whoever flies, so they read against the night
    const key = new T.PointLight('#a9c2ff', 1.5, 22, 1.2); key.name = 'Flier moonlight'; if (F) S.add(key); const side = V(), p = V();
    const view = k => { const s = SHOTS[k] || SHOTS.shore; return F ? { ...s, ...(s.fly.from ? { tall: null } : {}), ...s.fly } : s; }, SP = view((window.MALIBU || {}).shot || q.get('shot')), place = (s, t) => { const c = tall && s.tall ? { ...s, ...s.tall } : s, o = s.on ? path.at(t) : V(); return { p: o.clone().add(V(...c.from)).toArray(), t: o.clone().add(V(...c.to)).toArray(), fov: tall && !s.tall ? c.fov + 14 : c.fov }; };
    const fly = t => { if (!F) return; F.at(t); path.at(t, p); water.lamp(V(...turned(p.toArray())), '#ff8a30', 1.6 * F.state.thrust); const c = place(SP, t); side.set(...c.p).sub(p).normalize(); key.position.copy(p).addScaledVector(side, 3.6).add(V(1.6, 3, 1.2)); };
    S.up(fly); const hold = q.has('at') ? +q.get('at') : SP.at || 2; S.still = hold; S.stillFrom = hold; S.flight = F;
    S.cam = place(SP, hold); S.camPlanned = true; S.swing = 0; S.near = .2; S.far = 9500; S.maxPolar = PI * .78; S.camFloor = 1; S.shadowSpan = 60;
    S.orbit = { az: [-.8, .8], dist: [.45, 2.2], polar: [.7, PI * .72] };
    S.solid = (X, Z) => { const x = -X, z = -Z, a = Math.atan2(x - CX, z - CZ), r = Math.hypot(x - CX, z - CZ); return r > RI && r < RO + 1 && Math.abs(a) < A1 + .05 ? F1 + 9 : land(x, z); };   // the camera stays out of the hill and the house
    const tag = (t, x, y, z) => S.label(t, -x, y, -z); tag('House on the cliff', 4, F1 + 12, 20); tag('Terrace', 0, F1 + 1, PAD.z + 6); tag('Pacific Coast Highway', 90, TOP + 6, ROAD(90)); tag('Rooms in the cliff', -10, TOP - 5, -26); tag('Pacific Ocean', -70, 4, -120);
    // the loop: the flight from its places in turn, cut from place to place
    if (!K.still) { const CUT = [[0, 'launch'], [4.3, 'shore'], [6.4, 'out'], [8.2, 'coast'], [10.7, 'skim'], [14.6, 'chase'], [20.2, 'land']], prev = S.cull, one = q.get('shot') || q.get('loop') && window.MALIBU.shot; S.swing = 1e-6;
      S.cull = c => { prev?.(c); const v = window.NYC?.views.find(v => v.cam === c && v.S === S); if (!v || !v.swing || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t = S.t % path.dur, e = place(view(one || CUT.filter(x => x[0] <= t).pop()[1]), t); v.controls.target.set(...e.t); c.position.set(...e.p); c.lookAt(...e.t); if (c.fov !== e.fov) { c.fov = e.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }; }
    await pause(true); SC._h.batchScene(S);
  }
  SC.malibuFlight = { at: [34.0031, -118.8068], r: 900, sky: 0, bare: true, away: true, noClear: true, build };
  return { SHOTS, KEYS, land, foot, shot: null };
})();
