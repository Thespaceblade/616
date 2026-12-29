// 616 | Water for every scene, from one place: the harbour, a river, the open sea, a pool. Change it here and it changes everywhere.
//
//   K.water(S, { kind, y, ... }) -> the mesh
//     kind     harbour (the city's own, the default), river, sea, surf, pool, or map (the whole city from far above: no ripples of its own)
//     y, x, z  where its surface lies; w, d its size, or geometry: its own outline, laid flat (a pool); material: that of an earlier one, to share it
//     col      its own colour in place of the kind's; rough, chop: its own numbers in place of the kind's
//     night, rain    the time and the weather: a faint sheen so ripples read in the dark, a rougher surface in rain
//     like     for a pool: the river or harbour beside it, whose mirrored picture it shows too (their levels are within a metre or two)
//     shore    { map, span }: a picture of the land round the scene's middle (white land, black water, soft at the edge, span metres across):
//              the water is paler by the bank and laps at it. K.water.shore(rings, span) draws one from outlines [[x, z], ...] with holes
//     mirror   false: the sky alone shows in it. Else what stands over it shows in it: { land(x, z), near, least, size, chop }
//              land(x, z) -> true where the surface is hidden by ground: nothing is drawn twice while only hidden water is in view
//     patch(material)   the caller's own additions to the material, before the ripples are put in (lib.js: tide colours, mist at the edge)
//   K.water.kinds     the numbers of each kind      K.water.normals()   the ripple texture      K.water.mirror(S, mesh, y, o)   as K.nature.mirror was
//
// Every kind but map and pool has the same ripples, laid out by place in the world (four sizes, the small ones near the eye only),
// and shows what the second camera drew by its angle, broken by the ripples. Phones draw that picture small (512 across).
(() => {
  'use strict';
  const T = THREE, { rng, cv, tex } = K, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), small = () => innerWidth < 760;
  //                colour     rough  metal  coat  sky   spec  chop
  const KINDS = {
    harbour: ['#172e39', .215, .08, .22, .72, 1, .3],
    sea:     ['#12283a', .215, .08, .22, .72, 1, .38],
    surf:    ['#172e39', .215, .08, .22, .72, 1, .38],
    river:   ['#2f3b2c', .28, 0, 0, .8, .6, .2],
    pool:    ['#3a4c50', .22, 0, 0, 1, .6, .06],
    map:     ['#172e39', .215, .08, .22, .72, 1, 0],
  };
  // ripples: a texture of slopes that repeats at its edges
  let wn;
  function normals() {
    if (wn) return wn;
    const N=256, r=rng(438);
    // Periodic crossing wave trains. Integer frequencies keep the edges
    // seamless while varying direction and phase breaks up parallel stripes.
    const waves=Array.from({length:17},(_,i)=>{
      const freq=2+i*1.31, angle=.53+(r()-.5)*1.8;
      return [Math.round(freq*Math.cos(angle)),Math.round(freq*Math.sin(angle)),r()*6.28,.38/freq];
    });
    const hgt=(x,y)=>{
      const a=2*Math.PI/N;
      let h=0;
      for(const [u,v,phase,amp] of waves)
        h+=amp*Math.sin((u*x+v*y)*a+phase+.78*Math.sin((2*y-x)*a+phase));
      return h;
    };
    // every height once: the slopes read their neighbours, and the pattern repeats at the edges
    const H=new Float64Array(N*N); for(let y=0;y<N;y++)for(let x=0;x<N;x++)H[y*N+x]=hgt(x,y);
    const at=(x,y)=>H[(y&N-1)*N+(x&N-1)];
    wn = tex(cv(N, N, g => { const d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1); const v = new T.Vector3(-dx * 2.2, -dy * 2.2, 1).normalize(); const i = (y * N + x) * 4; d.data[i] = (v.x * .5 + .5) * 255; d.data[i + 1] = (v.y * .5 + .5) * 255; d.data[i + 2] = (v.z * .5 + .5) * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }), false);
    return K.shared(wn);
  }
  function water(S, o = {}) {
    const kind = o.kind || 'harbour', k = KINDS[kind]; if (!k) throw new Error(`K.water: no kind "${kind}" (${Object.keys(KINDS).join(', ')})`);
    const plain = kind === 'map' || kind === 'pool' && !o.like, n = normals().clone(); n.needsUpdate = true; n.repeat.set(o.rep || 90, o.rep || 90);
    if (o.material) { const m = new T.Mesh(o.geometry, o.material); m.rotation.x = -Math.PI / 2; m.position.set(o.x || 0, o.y ?? -.6, o.z || 0); m.receiveShadow = true; m.userData.dry = !!o.material.userData.mirrored; S.add(m); return m; }   // one more of the same (dry: not drawn into the picture it shows)
    const mat = K.mat.physical({ color: o.col || k[0], roughness: (o.rough ?? k[1]) + (o.rain && !plain ? .08 : 0), metalness: k[2], normalMap: n, normalScale: kind === 'pool' ? new T.Vector2(.12, .1) : new T.Vector2(.69, .56), clearcoat: k[3], envMapIntensity: k[4], specularIntensity: k[5] });
    const m = new T.Mesh(o.geometry || new T.PlaneGeometry(o.w || 8000, o.d || 8000), mat);
    m.rotation.x = -Math.PI / 2; m.position.set(o.x || 0, o.y ?? -.6, o.z || 0); m.receiveShadow = true;
    S.add(m); S.up(t => { n.offset.set(t * .006, t * .01); });
    o.patch?.(mat);
    if (kind === 'pool' && o.like) surface(S, m, m.position.y, { chop: o.chop ?? .06, share: o.like.userData.water });   // still water beside a river: the river's picture serves, their levels are close
    else if (!plain) surface(S, m, m.position.y, { chop: (o.chop ?? k[6]) * (o.rain ? 1.3 : 1), night: o.night, shore: o.shore, ...(o.mirror === true ? {} : o.mirror || {}), still: o.mirror === false });
    return m;
  }
  // The ripples, and what stands over the water in it. A second camera, mirrored in the surface, draws the scene before each picture;
  // the water shows that by its angle, broken by ripples. userData.dry: left out of the reflection (grass, small far things).
  // o: chop (how rough), size (pixels across), land(x, z), near, least, night; still: no second camera, the sky alone shows in it.
  function surface(S, mesh, y, o = {}) {
    const mat = mesh.material, cam = new T.PerspectiveCamera(), rt = o.still || o.share ? null : new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType }), tm = new T.Matrix4(), size = new T.Vector2(), u = o.share || { natRT: { value: rt ? rt.texture : null }, natTM: { value: tm }, natT: { value: 0 }, natOn: { value: 0 }, natY: { value: y } };
    let busy = false; cam.layers.set(1);
    if (rt || o.share) { mat.userData.mirrored = true; mat.userData.gloss = 0; }   // look.js: it has its reflection, the screen pass adds none
    if (o.shore) u.natShore = { value: o.shore.map };
    const before = mat.onBeforeCompile, key = mat.customProgramCacheKey(), chop = (o.chop ?? .17).toFixed(3), sheen = (o.night ? .03 : 0).toFixed(3);
    mat.onBeforeCompile = function (sh, ren) { before?.call(this, sh, ren);
      Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 natW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nnatW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = 'varying vec3 natW; uniform sampler2D natRT; uniform mat4 natTM; uniform float natT, natOn, natY;' + (o.shore ? ' uniform sampler2D natShore;' : '') + '\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `
        float natD = length(vViewPosition), natF = 1. / (1. + natD * natD / 1600.), natG = 1. / (1. + natD * natD / 360000.); vec2 natQ = natW.xz;
        vec2 natN = (texture2D(normalMap, natQ / 61. + natT * vec2(.004, .003)).xy * 2. - 1.) * .55 * natG + (texture2D(normalMap, natQ.yx / 17. + natT * vec2(-.013, .01)).xy * 2. - 1.) * .5 * natG + (texture2D(normalMap, natQ / 4.3 + natT * vec2(.03, -.04)).xy * 2. - 1.) * .55 * natF + (texture2D(normalMap, natQ.yx / 1.3 + natT * vec2(.07, .05)).xy * 2. - 1.) * .3 * natF;
        vec3 natUp = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); normal = normalize((viewMatrix * vec4(natN.x * ${chop}, 1., natN.y * ${chop}, 0.)).xyz);
        ${o.shore ? `{ vec2 su = natW.xz / ${o.shore.span.toFixed(1)} + .5; float sh = texture2D(natShore, su).r * step(abs(su.x - .5), .5) * step(abs(su.y - .5), .5), near = smoothstep(.15, .5, sh);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.7 + vec3(.018, .03, .026), near * .55);   // shallows by the bank: paler, the bed showing
          float lap = texture2D(normalMap, natQ / 9. + natT * vec2(.011, .017)).x + texture2D(normalMap, natQ.yx / 3.1 - natT * vec2(.02, .013)).y - 1.;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .82, .8), smoothstep(.3, .5, sh + lap * .22) * (.35 + .65 * smoothstep(-.1, .25, lap)) * .55); }` : ''}`)
        // natY: the level the picture was mirrored in (a pool beside a river lies a little off it)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec4 q = natTM * vec4(natW.x, 2. * natY - natW.y, natW.z, 1.); vec2 uv = q.xy / q.w + (normal - natUp).xy * vec2(.35, .8); float e = max(0., dot(normal, normalize(vViewPosition)));
          vec2 st = vec2(0., .004 + .012 * (1. - natF)); vec3 r = texture2D(natRT, clamp(uv, .002, .998)).rgb * .4 + (texture2D(natRT, clamp(uv + st, .002, .998)).rgb + texture2D(natRT, clamp(uv - st, .002, .998)).rgb) * .3;
          float l = dot(r, vec3(.2126, .7152, .0722)); r *= min(1., (1.8 + log(1. + max(0., l - 1.8))) / max(l, 1e-4));   // the low sun in it glows, it does not burn out the water round it
          l = dot(reflectedLight.directSpecular, vec3(.2126, .7152, .0722)); reflectedLight.directSpecular *= min(1., (1.8 + log(1. + max(0., l - 1.8))) / max(l, 1e-4));   // nor does its glitter
          reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, r * (.03 + .97 * pow(1. - e, 4.2)) * .94, natOn) + vec3(.55, .7, 1.) * ${sheen} * pow(1. - e, 3.); }`);
    };
    mat.customProgramCacheKey = () => key + '616-water' + chop + sheen + (o.shore ? 's' + o.shore.span : ''); mat.needsUpdate = true; mesh.userData.dry = true; mesh.userData.water = u; if (!o.share) S.up(t => { u.natT.value = t; });
    if (!rt) return u;
    const eye = V(), look = V(), up = V(), q = new T.Vector4(), pl = new T.Plane(), cp = new T.Vector4();
    // Is open water on the screen? A grid of sight lines meets the surface; the answer holds until the camera moves.
    const seen = new T.Matrix4(), ray = V(); let wet = !o.land;
    const inView = main => {
      if (!o.land) return true; if (seen.equals(main.matrixWorld)) return wet; seen.copy(main.matrixWorld); wet = false; let n = 0; const near = o.near || 900;
      for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { ray.set(i / 11 * 2 - 1, j / 8 * 2 - 1, .5).unproject(main).sub(eye).normalize(); if (ray.y > -.002) continue; const t = (y - eye.y) / ray.y; if (t > near) continue; if (!o.land(eye.x + ray.x * t, eye.z + ray.z * t)) n++; }
      return wet = n >= (o.least ?? 3);
    };
    // The picture is kept until the camera, its lens, the window or what stands in the scene changes; small street fittings are left out of it.
    // Moves too small to see do not count, but they add up against the last picture. While only the lens moves (the engine eases a
    // scene's zoom and slides its view into the open part of the page), what is mirrored stays true: the next picture waits for it to stop.
    let last = null, was = null, tick = null, easing = false;   // the engine draws a scene more than once a frame: the lens is judged once in each
    const same = (r, scene, main) => {
      if (!S.frozen) return false; let n = 0; scene.traverse(m => { if (m.isMesh) n++; }); r.getDrawingBufferSize(size);
      const P = main.projectionMatrix.elements, k = { n, w: size.x, h: size.y, at: [...main.matrixWorld.elements], lens: [P[0], P[5], P[8], P[9]] }, px = 1 / size.x;
      const off = (a, b, by) => a.some((e, i) => Math.abs(e - b[i]) > by);
      if (S.frame !== tick || S.frame == null) { easing = !!was && off(k.lens, was.lens, 1.2 * px); was = k; tick = S.frame; }
      if (last && n === last.n && k.w === last.w && k.h === last.h && !off(k.at, last.at, .001) && (easing || !off(k.lens, last.lens, 3 * px))) return true;
      last = k; return false;
    };
    const fitting = m => m.userData.dry || m.name.startsWith('NYC ') && !m.name.includes('~');
    const draw = (r, scene, main) => {
      eye.setFromMatrixPosition(main.matrixWorld); if (eye.y < y + .02 || !inView(main)) { u.natOn.value = 0; return; } u.natOn.value = 1; if (same(r, scene, main)) return;
      scene.traverse(m => { if (!m.isMesh && !m.isLight && !m.isPoints) return; const k = m.layers; if (k.mask & 1) fitting(m) ? k.disable(1) : k.enable(1); });
      r.getDrawingBufferSize(size); const w = Math.min(o.size || (small() ? 512 : 1280), Math.ceil(size.x / 2)), h = Math.ceil(w * size.y / size.x); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      look.set(0, 0, -1).transformDirection(main.matrixWorld).multiplyScalar(100).add(eye); up.set(0, 1, 0).transformDirection(main.matrixWorld); up.y *= -1; look.y = 2 * y - look.y; cam.position.set(eye.x, 2 * y - eye.y, eye.z); cam.up.copy(up); cam.lookAt(look); cam.near = main.near; cam.far = main.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(main.projectionMatrix); cam.projectionMatrix.elements[8] *= -1;   // its picture is the other way round: so is a lens moved off centre (engine.js lens)
      tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // nothing under the water's surface is drawn: the near plane is laid on it (Lengyel)
      pl.set(V(0, 1, 0), -y + .02).applyMatrix4(cam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = cam.projectionMatrix.elements; q.set((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const sm = r.shadowMap, was = [r.getRenderTarget(), r.toneMapping, sm.autoUpdate, sm.needsUpdate, r.outputEncoding, r.autoClear, r.getActiveCubeFace(), r.getActiveMipmapLevel()]; sm.autoUpdate = sm.needsUpdate = false; r.toneMapping = T.NoToneMapping; r.outputEncoding = T.LinearEncoding; r.autoClear = true;
      try { r.setRenderTarget(rt); r.render(scene, cam); } finally { [, r.toneMapping, sm.autoUpdate, sm.needsUpdate, r.outputEncoding, r.autoClear] = was; r.setRenderTarget(was[0], was[6], was[7]); }
    };
    S.scene.onBeforeRender = (r, scene, main) => { if (busy || !main.isPerspectiveCamera || main === cam) return; busy = true; try { draw(r, scene, main); } finally { busy = false; } };
    return u;
  }
  // The land as a picture for shore: polygons [outer ring, hole, ...] of [x, z], drawn large and brought down so the edge is a few metres soft.
  function shore(polys, span = 1536) {
    const big = cv(1024, 1024, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; const k = 1024 / span;
      for (const P of polys) { g.beginPath(); for (const r of P) { r.forEach(([x, z], i) => { const a = (x / span + .5) * 1024, b = (z / span + .5) * 1024; i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); } g.fill('evenodd'); } });
    const map = tex(cv(256, 256, g => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, 256, 256); }), false); map.flipY = false; map.wrapS = map.wrapT = T.ClampToEdgeWrapping; map.needsUpdate = true;
    return { map, span };
  }
  K.water = Object.assign(water, { kinds: KINDS, normals, mirror: surface, shore });
  K.nature.mirror = surface;   // its old name
})();
