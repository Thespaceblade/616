// 616 — London, how the light falls: water that mirrors what stands beside it, street lamps that light and shade what is
// round them, and sun shadows that reach the whole set. scenes/london.js says how much of each a view gets.
//   LONDON.mirror(k, mesh, o)   the water in this mesh reflects the scene (o.y its level)
//   LONDON.lampLight(k, list)   real light from lamp heads: [x, y, z, colour, strength, range, casts a shadow]
//   LONDON.sunReach(S, r)       sun shadows out to r metres from whoever is looking
//   LONDON.bounce(S, col, f)    the light that comes up off pale paving onto undersides, and the sky's fill times f
// Phones keep the plain water and lamps without shadows.
(() => {
  const T = THREE, L_ = LONDON, { max, min } = Math, plain = () => !window.LOOK || LOOK.state.tier !== 'full';
  const waters = new Set(); let inside = false;

  // The view from under the water: the camera turned over in the surface, everything below it cut away. Drawn only when the
  // water itself is about to be, into a picture of its own; the water then looks its reflections up in it.
  L_.mirror = (k, mesh, o) => {
    if (plain() || k.o.mirror === false) return false;
    const y = o.y, rt = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), eye = new T.PerspectiveCamera(), M = new T.Matrix4(), at = new T.Vector3(), to = new T.Vector3(), size = new T.Vector2(), plane = new T.Plane(), cut = new T.Vector4(), q = new T.Vector4(), box = new T.Box3().setFromObject(mesh);
    const waves = L_.ripples(), u = { uR: { value: rt.texture }, uMir: { value: M }, uW: { value: waves }, uT: { value: 0 }, uLvl: { value: y } };
    const mat = new T.MeshStandardMaterial({ color: o.col, roughness: 1, metalness: 0, envMapIntensity: 0 }); mat.userData.keepEnv = 1;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vGW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = `varying vec3 vGW; uniform sampler2D uR, uW; uniform mat4 uMir; uniform float uT;
        vec2 slope(vec2 p) { return ((texture2D(uW, p * ${o.f[0]} + uT * .011).xy - .5) * ${o.a[0]} + (texture2D(uW, p.yx * ${o.f[1]} - uT * .017).xy - .5) * ${o.a[1]} + (texture2D(uW, p * ${o.f[2]} + uT * .004).xy - .5) * ${o.a[2]}) * 2.; }
      ` + sh.fragmentShader.replace('#include <output_fragment>', `
        { vec3 V = normalize(cameraPosition - vGW), sum = vec3(0.); float F = 0., n1 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
          vec2 s0 = slope(vGW.xz);
          for (int i = 0; i < 14; i ++) { float t = (float(i) + n1) * 2.39996, r = sqrt((float(i) + .5) / 14.) * ${o.blur};
            vec3 N = normalize(vec3(s0.x + cos(t) * r, 1., s0.y + sin(t) * r)); float c = max(dot(V, N), .02); vec3 R = reflect(-V, N); R.y = max(R.y, .015);
            vec4 h = uMir * vec4(vGW + normalize(R) * ${o.reach}, 1.); vec2 uv = clamp(h.xy / h.w, .002, .998); float f = .02 + .98 * pow(1. - c, 5.);
            sum += min(texture2D(uR, uv).rgb, vec3(2.6)) * f; F += f; }
          outgoingLight = outgoingLight * (1. - F / 14.) + sum / 14.; }
        #include <output_fragment>`); };
    mat.customProgramCacheKey = () => 'london-mirror' + JSON.stringify([o.f, o.a, o.blur, o.reach]);
    if (mesh.material) mesh.material.dispose(); mesh.material = mat; mesh.name += ' mirror'; k.S.up(t => { u.uT.value = t; });
    waters.add(mesh); const reach = o.far || 1e9;
    mesh.onBeforeRender = (r, scene, cam) => {
      if (inside || !cam.isPerspectiveCamera) return; at.setFromMatrixPosition(cam.matrixWorld); if (at.y <= y + .05 || box.distanceToPoint(at) > reach) return;
      r.getDrawingBufferSize(size); const w = max(16, Math.round(size.x * (o.res || .6))), h = max(16, Math.round(size.y * (o.res || .6))); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      eye.position.set(at.x, 2 * y - at.y, at.z); to.set(0, 0, -1).transformDirection(cam.matrixWorld); to.y = -to.y; to.add(eye.position); eye.up.set(0, 1, 0).transformDirection(cam.matrixWorld); eye.up.y = -eye.up.y; eye.lookAt(to); eye.near = cam.near; eye.far = cam.far; eye.updateMatrixWorld(); eye.projectionMatrix.copy(cam.projectionMatrix);
      M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      // the near plane laid along the water, so nothing under it shows (Lengyel's oblique clipping)
      plane.setFromNormalAndCoplanarPoint(eye.up.set(0, 1, 0), to.set(at.x, y - .02, at.z)); plane.applyMatrix4(eye.matrixWorldInverse); cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = eye.projectionMatrix.elements;
      q.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cut.multiplyScalar(2 / cut.dot(q)); e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1; e[14] = cut.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, clear = r.autoClear, hid = []; for (const m of waters) if (m.visible) { m.visible = false; hid.push(m); }
      for (const m of k.noMirror || []) if (m.visible) { m.visible = false; hid.push(m); }
      inside = true; r.shadowMap.autoUpdate = false; r.autoClear = true;
      try { r.setRenderTarget(rt); r.clear(); r.render(scene, eye); } finally { inside = false; r.shadowMap.autoUpdate = auto; r.autoClear = clear; for (const m of hid) m.visible = true; r.setRenderTarget(was); }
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

  // look.js sets the sky light with the hour, more than once as a scene settles; this goes over it at the last moment
  L_.bounce = (S, col, f) => { const prev = S.cull; let set = null; S.cull = cam => { if (prev) prev(cam); const h = S.hemiLight; if (h && h.intensity !== set) { set = h.intensity = h.intensity * f; h.groundColor.set(col); } }; };

  L_.sunReach = (S, r) => { const prev = S.cull; S.cull = cam => { if (prev) prev(cam); const f = S._fit; if (f && f.min !== r) { f.min = r; f.r = 0; } }; };
})();
