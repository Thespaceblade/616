// 616 — London, how the light falls: water that mirrors what stands beside it, street lamps that light and shade what is
// round them, and sun shadows that reach the whole set. scenes/london.js says how much of each a view gets.
//   LONDON.mirror(k, mesh, o)   the water in this mesh reflects the scene (o.y its level)
//   LONDON.lampLight(k, list)   real light from lamp heads: [x, y, z, colour, strength, range, casts a shadow]
//   LONDON.nearLamps(S)         shadow-casting lamps cost nothing where their light does not reach
//   LONDON.keepShadow(S)        the sun's or moon's shadow drawn once for each place it covers, for sets where nothing moves
//   LONDON.sunReach(S, r)       sun shadows out to r metres from whoever is looking
//   LONDON.bounce(S, col, f)    the light that comes up off pale paving onto undersides, and the sky's fill times f
//   LONDON.closeSun(S)          a second, fine sun shadow round whoever is looking, so shadows start at the foot of things
//   LONDON.grounded(k, S)       soft dark where anything near the eye (k.eye) touches the ground or the paving
//   LONDON.turf()               the lawn's own picture: blades of grass, drawn, to repeat; .mean is its average
// Phones keep the plain water and lamps without shadows.
(() => {
  const T = THREE, L_ = LONDON, { max, min } = Math, plain = () => !window.LOOK || LOOK.state.tier !== 'full';
  const waters = new Set(); let inside = false;

  // The view from under the water: the camera turned over in the surface, everything below it cut away. Drawn only when the
  // water itself is about to be, into a picture of its own; the water then looks its reflections up in it.
  L_.mirror = (k, mesh, o) => {
    if (plain() || k.o.mirror === false) return false;
    const y = o.y, rt = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), eye = new T.PerspectiveCamera(), M = new T.Matrix4(), at = new T.Vector3(), to = new T.Vector3(), size = new T.Vector2(), plane = new T.Plane(), cut = new T.Vector4(), q = new T.Vector4(), box = new T.Box3().setFromObject(mesh);
    // The part of the picture this water takes up, in -1..1 (its triangles cut at the eye); nothing outside it need be mirrored.
    const V = []; { const a = mesh.geometry.attributes.position, ix = mesh.geometry.index, v = new T.Vector3(); mesh.updateMatrixWorld(); for (let i = 0; i < (ix ? ix.count : a.count); i++) { v.fromBufferAttribute(a, ix ? ix.getX(i) : i).applyMatrix4(mesh.matrixWorld); V.push(v.x, v.y, v.z); } }
    const pv = new T.Matrix4(), part = [0, 0, 0, 0], see = cam => {
      const e = pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, near = .05, c = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
      const put = (x, y, w) => { x /= w; y /= w; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); };
      for (let i = 0; i < V.length; i += 9) {
        for (let j = 0; j < 3; j++) { const x = V[i + 3 * j], y = V[i + 3 * j + 1], z = V[i + 3 * j + 2], q = c[j]; q[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[2] = e[3] * x + e[7] * y + e[11] * z + e[15]; }
        if (c.every(q => q[0] > q[2]) || c.every(q => q[0] < -q[2]) || c.every(q => q[1] > q[2]) || c.every(q => q[1] < -q[2])) continue;
        for (let j = 0; j < 3; j++) { const a = c[j], b = c[(j + 1) % 3]; if (a[2] > near) put(...a); if (a[2] > near !== b[2] > near) { const t = (near - a[2]) / (b[2] - a[2]); put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near); } }
      }
      part[0] = max(-1, x0); part[1] = max(-1, y0); part[2] = min(1, x1); part[3] = min(1, y1); return part[2] > part[0] && part[3] > part[1];
    };
    const waves = L_.ripples(), u = { uBox: { value: new T.Vector4(.002, .002, .998, .998) }, uR: { value: rt.texture }, uMir: { value: M }, uW: { value: waves }, uT: { value: 0 }, uLvl: { value: y } };
    const mat = new T.MeshStandardMaterial({ color: o.col, roughness: 1, metalness: 0, envMapIntensity: 0 }); mat.userData.keepEnv = 1;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vGW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = `varying vec3 vGW; uniform sampler2D uR, uW; uniform vec4 uBox; uniform mat4 uMir; uniform float uT;
        vec2 slope(vec2 p) { return ((texture2D(uW, p * ${o.f[0]} + uT * .011).xy - .5) * ${o.a[0]} + (texture2D(uW, p.yx * ${o.f[1]} - uT * .017).xy - .5) * ${o.a[1]} + (texture2D(uW, p * ${o.f[2]} + uT * .004).xy - .5) * ${o.a[2]}) * 2.; }
      ` + sh.fragmentShader.replace('#include <output_fragment>', `
        { vec3 V = normalize(cameraPosition - vGW), sum = vec3(0.); float F = 0., n1 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
          vec2 s0 = slope(vGW.xz);
          for (int i = 0; i < 14; i ++) { float t = (float(i) + n1) * 2.39996, r = sqrt((float(i) + .5) / 14.) * ${o.blur};
            vec3 N = normalize(vec3(s0.x + cos(t) * r, 1., s0.y + sin(t) * r)); float c = max(dot(V, N), .02); vec3 R = reflect(-V, N); R.y = max(R.y, .015);
            vec4 h = uMir * vec4(vGW + normalize(R) * ${o.reach}, 1.); vec2 uv = clamp(h.xy / h.w, uBox.xy, uBox.zw); float f = .02 + .98 * pow(1. - c, 5.);
            sum += min(texture2D(uR, uv).rgb, vec3(2.6)) * f; F += f; }
          outgoingLight = outgoingLight * (1. - F / 14.) + sum / 14.; }
        #include <output_fragment>`); };
    mat.customProgramCacheKey = () => 'london-mirror' + JSON.stringify([o.f, o.a, o.blur, o.reach]);
    if (mesh.material) mesh.material.dispose(); mesh.material = mat; mesh.name += ' mirror'; k.S.up(t => { u.uT.value = t; });
    waters.add(mesh); const reach = o.far || 1e9;
    mesh.onBeforeRender = (r, scene, cam) => {
      if (inside || !cam.isPerspectiveCamera) return; at.setFromMatrixPosition(cam.matrixWorld); if (at.y <= y + .05 || box.distanceToPoint(at) > reach || !see(cam)) return;
      r.getDrawingBufferSize(size); const w = max(16, Math.round(size.x * (o.res || .6))), h = max(16, Math.round(size.y * (o.res || .6))); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      // left and right change places in the mirror; the margin is for what the ripples pull in from beside the water
      { const m = .3, a = max(0, Math.floor((.5 - (part[2] + m) / 2) * w)), b = min(w, Math.ceil((.5 - (part[0] - m) / 2) * w)), c = max(0, Math.floor((.5 + (part[1] - m) / 2) * h)), d = min(h, Math.ceil((.5 + (part[3] + m) / 2) * h)); rt.scissorTest = true; rt.scissor.set(a, c, b - a, d - c); u.uBox.value.set((a + 1.5) / w, (c + 1.5) / h, (b - 1.5) / w, (d - 1.5) / h); }
      eye.position.set(at.x, 2 * y - at.y, at.z); to.set(0, 0, -1).transformDirection(cam.matrixWorld); to.y = -to.y; to.add(eye.position); eye.up.set(0, 1, 0).transformDirection(cam.matrixWorld); eye.up.y = -eye.up.y; eye.lookAt(to); eye.near = cam.near; eye.far = cam.far; eye.updateMatrixWorld(); eye.projectionMatrix.copy(cam.projectionMatrix);
      M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      // the near plane laid along the water, so nothing under it shows (Lengyel's oblique clipping)
      plane.setFromNormalAndCoplanarPoint(eye.up.set(0, 1, 0), to.set(at.x, y - .02, at.z)); plane.applyMatrix4(eye.matrixWorldInverse); cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = eye.projectionMatrix.elements;
      q.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cut.multiplyScalar(2 / cut.dot(q)); e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1; e[14] = cut.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, clear = r.autoClear, hid = []; for (const m of waters) if (m.visible) { m.visible = false; hid.push(m); }
      for (const m of k.noMirror || []) if (m.visible) { m.visible = false; hid.push(m); }
      inside = true; r.shadowMap.autoUpdate = false; r.autoClear = true;
      try { r.setRenderTarget(rt); r.clear(); r.render(scene, eye); } finally { inside = false; r.shadowMap.autoUpdate = auto; r.autoClear = clear; for (const m of hid) m.visible = true; r.setRenderTarget(was);
        // sky.js turns the haze on with the first thing drawn and off after the last: on again for the rest of this picture
        for (const m of scene.children) if (m.renderOrder === -1e9) m.onBeforeRender(r, scene, cam); }
    };
    return true;
  };

  L_.lampLight = (k, list) => {
    const S = k.S, own = []; for (const [x, y, z, col, i, d, shade] of list) {
      const l = new T.PointLight(col, i, d, 3); l.position.set(x, y, z);
      if (shade && !plain()) { l.castShadow = true; const s = l.shadow; s.mapSize.set(768, 768); s.camera.near = .7; s.camera.far = d; s.bias = -.004; s.normalBias = .05; s.radius = 2.2; s.autoUpdate = false; s.needsUpdate = true; own.push(s); }
      S.add(l); }
    // nothing here moves: each lamp's shadow is drawn while the scene settles, then kept
    let n = 0; const prev = S.cull; S.cull = cam => { if (prev) prev(cam); if (n < 3) { n++; for (const s of own) s.needsUpdate = true; } };
  };

  // The shared light loop passes over a lamp that is out of reach, but only one without a shadow. Ours read their shadows from plain
  // pictures with no smaller copies, so they can be passed over too: out of reach, or behind the surface, the light is nought anyway.
  L_.nearLamps = S => {
    const c = T.ShaderChunk.lights_fragment_begin, a = c.indexOf('pointLight = pointLights[ i ];'), b = c.indexOf('#pragma unroll_loop_end', a), only = '#if ( UNROLLED_LOOP_INDEX >= NUM_POINT_LIGHT_SHADOWS )', far = 'length( pointLight.position - geometry.position ) < pointLight.distance )';
    if (a < 0 || b < 0) return; const loop = c.slice(a, b); if (loop.split(only).length !== 3 || loop.split(far).length !== 2) return;
    const near = c.slice(0, a) + loop.split(only).join('#if 1').replace(far, far + ' && dot( geometry.normal, pointLight.position - geometry.position ) > 0.') + c.slice(b), done = new Set();
    S.scene.traverse(({ material: m }) => { if (!m || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || done.has(m)) return; done.add(m); patch(m, '-near', sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', near); }); });
  };

  // look.js has the shadow map drawn again every frame, for the scenes with traffic and people. Here it changes only when the light is
  // moved to cover another place, or while the set is still being put together.
  L_.keepShadow = S => {
    let on = null, was = '', n = 0; const prev = S.cull; S.cull = cam => { if (prev) prev(cam); const l = S._sun; if (!l || l === on) return; on = l; const s = l.shadow, a = l.position, b = l.target.position;
      Object.defineProperty(s, 'autoUpdate', { configurable: true, set() {}, get() { let k = 0; for (const o of S.scene.children) k += o.visible ? o.id : 0; const key = [a.x, a.y, a.z, b.x, b.y, b.z, s.camera.right, s.mapSize.x, k].join(); if (key !== was) { was = key; n = 4; } return n-- > 0; } }); };
  };

  // look.js sets the sky light with the hour, more than once as a scene settles; this goes over it at the last moment
  L_.bounce = (S, col, f) => { const prev = S.cull; let set = null; S.cull = cam => { if (prev) prev(cam); const h = S.hemiLight; if (h && h.intensity !== set) { set = h.intensity = h.intensity * f; h.groundColor.set(col); } }; };

  L_.sunReach = (S, r) => { const prev = S.cull; S.cull = cam => { if (prev) prev(cam); const f = S._fit; if (f && f.min !== r) { f.min = r; f.r = 0; } }; };

  // Everything of ours that can be drawn on by the two below: one more step in how its colour or its light is worked out.
  const mine = S => { const l = []; S.scene.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.userData.keep && m.material && m.material.isMeshStandardMaterial) l.push(m); }); return l; };
  const patch = (m, tag, f) => { const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); f(sh); }; m.customProgramCacheKey = () => key + tag; m.needsUpdate = true; };

  // The sun's one shadow map has to cover the whole set, so a dot of it is as wide as a bench leg. This lamp gives no light: its
  // map covers R metres round the eye in dots of 2 cm, and stands in for the other there. Drawn again only when the eye moves on.
  L_.closeSun = (S, R = 32) => {
    if (plain()) return; const l = new T.DirectionalLight('#ffffff', 0), s = l.shadow, c = s.camera; l.castShadow = true; l.name = 'Close shadow'; s.mapSize.set(4096, 4096); s.autoUpdate = false;
    c.left = c.bottom = -R; c.right = c.top = R; c.near = 5; c.far = 1300; c.updateProjectionMatrix(); const dot = 2 * R / 4096; s.normalBias = .012; s.bias = -.00002; S.scene.add(l, l.target);
    const line = /directLight\.color \*= all\( bvec2\( directLight\.visible, receiveShadow \) \) \? getShadow\( directionalShadowMap\[ i \][^;]*;/, done = new Set();
    for (const { material: m } of mine(S)) { if (done.has(m)) continue; done.add(m); patch(m, '-close', sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace(line, all => `
      #if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
        if (directLight.visible && receiveShadow) { vec4 cq = vDirectionalShadowCoord[ 1 ]; vec2 cp = cq.xy / cq.w, ce = min(cp, 1. - cp); float cw = smoothstep(.06, .16, min(ce.x, ce.y)), cs = 1.;
          if (cw < 1.) cs = getShadow( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] );
          if (cw > 0.) cs = mix(cs, getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, cq ), cw);
          directLight.color *= cs; }
      #else
        ${all}
      #endif`)); }); }
    let was = '', n = 0; const prev = S.cull, at = new T.Vector3(); S.cull = cam => { if (prev) prev(cam); const f = S._fit; if (!f || !S._look) return; l.intensity = 0; at.setFromMatrixPosition(cam.matrixWorld); at.set(Math.round(at.x / 4) * 4, Math.round(at.y / 4) * 4, Math.round(at.z / 4) * 4);
      const key = [at.x, at.y, at.z, f.dir.x, f.dir.y].join(); if (key !== was) { was = key; n = 3; l.target.position.copy(at); l.position.copy(at).addScaledVector(f.dir, 620); l.target.updateMatrixWorld(); l.updateMatrixWorld(); s.radius = 22 * 4096 + min(4095, Math.round(S._look.soft * (c.far - c.near) / dot / 16)); }
      if (n > 0) { n--; s.needsUpdate = true; } };
  };

  // Where legs, posts, plinths and walls meet the ground little light gets in. Everything solid that comes down to the ground (or to
  // the paving laid over it) near the eye is stamped on a plan, spread a little and a lot, and the ground is darkened by that.
  const FLOORS = { Ground: 1, Paving: 1, Road: 1, Grass: 1, Stone: 1 };
  L_.grounded = (k, S, R = 44) => {
    const [ex, ey, ez] = k.eye, x0 = ex - R, z0 = ez - R, N = innerWidth < 760 ? 1024 : 2048, F = 512, q = 2 * R / F, floor = new Float32Array(F * F), px = N / (2 * R); for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) floor[j * F + i] = k.H(x0 + (i + .5) * q, z0 + (j + .5) * q);
    const all = mine(S), tris = (m, f) => { const p = m.geometry.attributes.position.array; if (m.geometry.index) return; for (let i = 0; i < p.length; i += 9) { const a = min(p[i], p[i + 3], p[i + 6]), b = max(p[i], p[i + 3], p[i + 6]), c = min(p[i + 2], p[i + 5], p[i + 8]), d = max(p[i + 2], p[i + 5], p[i + 8]); if (b < x0 || a > x0 + 2 * R || d < z0 || c > z0 + 2 * R) continue; f(p, i, a, b, c, d, min(p[i + 1], p[i + 4], p[i + 7]), max(p[i + 1], p[i + 4], p[i + 7])); } };
    // what is walked on over the ground, paving or the top of a broad slab: its height, where it is below the eye
    const flat = (a, b, c, d, lo, hi) => hi - lo < .15 * max(b - a, d - c) && (b - a) * (d - c) > 12;
    for (const m of all) if (FLOORS[m.name]) tris(m, (p, i, a, b, c, d, lo, hi) => { if (hi > ey - .8 || !(m.name === 'Paving' || m.name === 'Road' || flat(a, b, c, d, lo, hi))) return; const X = [p[i], p[i + 3], p[i + 6]], Z = [p[i + 2], p[i + 5], p[i + 8]], A = (X[1] - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (Z[1] - Z[0]); if (Math.abs(A) < 1e-4) return;
      for (let v = max(0, Math.floor((c - z0) / q)); v <= min(F - 1, (d - z0) / q); v++) for (let u = max(0, Math.floor((a - x0) / q)); u <= min(F - 1, (b - x0) / q); u++) { const x = x0 + (u + .5) * q, z = z0 + (v + .5) * q, s = ((x - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (z - Z[0])) / A, t = ((X[1] - X[0]) * (z - Z[0]) - (x - X[0]) * (Z[1] - Z[0])) / A; if (s < -.02 || t < -.02 || s + t > 1.02) continue; const y = p[i + 1] + s * (p[i + 4] - p[i + 1]) + t * (p[i + 7] - p[i + 1]); if (y > floor[v * F + u]) floor[v * F + u] = y; } });
    const under = (x, z) => floor[max(0, min(F - 1, Math.floor((z - z0) / q))) * F + max(0, min(F - 1, Math.floor((x - x0) / q)))];
    const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = max(1.5, .05 * px); return g; }, foot = sheet(), seat = sheet();
    const stamp = (g, p, i) => { g.beginPath(); g.moveTo((p[i] - x0) * px, (p[i + 2] - z0) * px); g.lineTo((p[i + 3] - x0) * px, (p[i + 5] - z0) * px); g.lineTo((p[i + 6] - x0) * px, (p[i + 8] - z0) * px); g.closePath(); g.fill(); g.stroke(); };
    for (const m of all) if (!/^(Ground|Paving|Road|Grass|Willows)$/.test(m.name) && m.castShadow) tris(m, (p, i, a, b, c, d, lo, hi) => { if (flat(a, b, c, d, lo, hi)) return; const y = under((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3), h = lo - y; if (h < -4 || hi - y < .03 || h > 1.1) return; if (h < .14) stamp(foot, p, i); else if (hi - lo < .3 && (b - a) * (d - c) > .01) stamp(seat, p, i); });
    const read = g => { const d = g.getImageData(0, 0, N, N).data, o = new Float32Array(N * N); for (let i = 0; i < o.length; i++) o[i] = d[4 * i] / 255; return o; };
    const spread = (a, r) => { r = max(1, Math.round(r * px)); const w = 2 * r + 1; let b = new Float32Array(a), o = new Float32Array(N * N); for (let t = 0; t < 2; t++) for (const [s, e] of [[1, N], [N, 1]]) { for (let j = 0; j < N; j++) { let v = 0; const q0 = j * e; for (let i = -r; i < N; i++) { if (i + r < N) v += b[q0 + (i + r) * s]; if (i - r - 1 >= 0) v -= b[q0 + (i - r - 1) * s]; if (i >= 0) o[q0 + i * s] = v / w; } } [b, o] = [o, b]; } return b; };
    const f = read(foot), tight = spread(f, .05), wide = spread(f, .24), over = spread(read(seat), .16), out = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const n = j * N + i, rim = min(1, min(i, j, N - 1 - i, N - 1 - j) / (N * .08)), v = 1 - (1 - .62 * min(1, tight[n] * 1.7)) * (1 - .5 * min(1, wide[n] * 1.5)) * (1 - .42 * min(1, over[n] * 1.3)); out[4 * n] = 255 * v * rim; out[4 * n + 1] = 255 * max(0, min(1, (floor[Math.floor(j * F / N) * F + Math.floor(i * F / N)] - ey + 6) / 6)); out[4 * n + 3] = 255; }
    const t = new T.DataTexture(out, N, N, T.RGBAFormat); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    const done = new Set(); for (const { name, material: m } of all) { if (!FLOORS[name] || done.has(m)) continue; done.add(m); patch(m, '-foot', sh => { sh.uniforms.uFoot = { value: t }; sh.vertexShader = 'varying vec4 vFt;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{ vec3 fw = (modelMatrix * vec4(transformed, 1.)).xyz; vFt = vec4((fw.xz - vec2(${x0.toFixed(3)}, ${z0.toFixed(3)})) / ${(2 * R).toFixed(1)}, (fw.y - ${(ey - 6).toFixed(3)}) / 6., normal.y); }`);
      sh.fragmentShader = 'uniform sampler2D uFoot; varying vec4 vFt;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (vFt.x > 0. && vFt.y > 0. && vFt.x < 1. && vFt.y < 1.) { vec2 ft = texture2D(uFoot, vFt.xy).rg; if (vFt.w > .7 && abs(ft.g - vFt.z) < .01) diffuseColor.rgb *= 1. - ft.r; }'); }); }
  };

  let sward = null; L_.turf = () => {
    if (sward) return sward; const N = innerWidth < 760 ? 512 : 1024, R = K.rng(2207), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#35421f'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
    const COL = [['#2f3c1c', '#3a4722', '#37451f'], ['#4a5a2a', '#54632f', '#4d5a2e', '#5c6733'], ['#6a7a3b', '#74813f', '#7d8650', '#8a8a58']], n = N === 1024 ? 1 : .5;
    for (let L = 0; L < 3; L++) for (let i = 0, m = [16000, 17000, 6500][L]; i < m; i++) { const x = R() * N, y = R() * N, a = R() * 2 * Math.PI, l = (9 + 17 * R()) * n, b = (R() - .5) * 1.1, X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, mx = (x + X) / 2 - Math.sin(a) * l * b * .4, my = (y + Y) / 2 + Math.cos(a) * l * b * .4; g.strokeStyle = COL[L][Math.floor(R() * COL[L].length)]; g.lineWidth = (1.1 + 1.1 * R()) * n;
      for (const u of [0, X < 30 || x < 30 ? N : X > N - 30 || x > N - 30 ? -N : 0]) for (const v of [0, Y < 30 || y < 30 ? N : Y > N - 30 || y > N - 30 ? -N : 0]) { g.beginPath(); g.moveTo(x + u, y + v); g.quadraticCurveTo(mx + u, my + v, X + u, Y + v); g.stroke(); } }
    const d = g.getImageData(0, 0, N, N).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += (d[i + j] / 255) ** 2.2; const t = K.tex(c, true); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 16; return sward = { t, mean: s.map(v => v / (N * N)) };
  };
})();
