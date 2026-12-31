// 616 | Mysterio, as Quentin Beck shows himself in Spider-Man: Far From Home (2019): shared by the scenes he is in.
// Load after core/characters.js; an event scene lists 'core/mysterio.js' before its own file in NEED (engine.js).
//   MYSTERIO.figure(S, p, ry, o)      him, at p, turned by ry: green suit, gold plates, dark red cape, the bowl of vapour for a head
//   MYSTERIO.bolt(S, a, b, seed)      a jet of green fire between two points
//   MYSTERIO.puffs(S, list, col, add) puffs of coloured vapour or light: [point, size, alpha]
//   MYSTERIO.pose(on, kind, o, dress) any figure of core/characters.js, posed, dressed, and joined into one mesh for each material
window.MYSTERIO = (() => {
  'use strict';
  const T = THREE, { PI, sin } = Math, { std, C, rng } = K, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

  // A posed figure as one mesh for each of its materials; dress: changes made before it is joined. Gives back where its hands are.
  // o.view: { cam, orbit } of the scene it is for: he is then only as fine as that view shows (CH.fit).
  function pose(on, kind, o, dress) {
    const ups = [], f = CH.figure({ add: q => on.add(q), up: u => ups.push(u), label() {}, labelObj() {} }, kind, 0, 0, o); f.position.set(0, 0, 0); ups.forEach(u => u(1, 0)); CH.fit(null, f, { lod: o.lod, view: o.view }); dress?.(f); on.updateWorldMatrix(true, true);
    const hands = f.rig.hands.map(h => h.getWorldPosition(V())), inv = on.matrixWorld.clone().invert(), by = new Map(), N = ['position', 'normal', 'uv', 'color'], v = V();
    f.traverseVisible(m => { if (!m.isMesh || !m.geometry.attributes.position?.count) return; if (!by.has(m.material)) by.set(m.material, { cast: 0, d: N.map(() => []) }); const b = by.get(m.material), g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, M = inv.clone().multiply(m.matrixWorld), NM = new T.Matrix3().getNormalMatrix(M), n = g.attributes.position.count, flip = M.determinant() < 0; b.cast ||= m.castShadow;
      for (let i = 0; i < n; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; v.fromBufferAttribute(g.attributes.position, j).applyMatrix4(M); b.d[0].push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, j).applyMatrix3(NM).normalize(); b.d[1].push(v.x, v.y, v.z); const u = g.attributes.uv, c = g.attributes.color; b.d[2].push(u ? u.getX(j) : 0, u ? u.getY(j) : 0); c ? b.d[3].push(c.getX(j), c.getY(j), c.getZ(j)) : b.d[3].push(1, 1, 1); } });
    on.remove(f); for (const [m, b] of by) { const g = new T.BufferGeometry(); N.forEach((a, i) => g.setAttribute(a, new T.Float32BufferAttribute(b.d[i], i === 2 ? 2 : 3))); const q = new T.Mesh(g, m); q.name = kind; q.castShadow = !!b.cast; q.receiveShadow = true; q.userData.keep = true; if (m.transparent) q.renderOrder = 7; on.add(q); } return hands;
  }

  // Mysterio: a figure of core/characters.js in his green suit, with gold plates on the chest, shoulders and forearms, a dark red cape,
  // and a bowl of glass over the head with vapour in it.
  // o: { lean, tilt } how far he leans forward and to a side, { pose, phase } a pose of core/characters.js, group: true to be given the
  // figure itself, with where its hands are in .userData.hands. Without it, where his hands are comes back.
  function figure(S, p, ry, o = {}) {
    const h = new T.Group(); h.position.copy(p); h.rotation.set(o.lean ?? .3, ry, o.tilt ?? -.08, 'YXZ'); S.add(h);
    const gold = std('#b98a3c', .34, .8), swap = new Map(), DYE = { '152e4a': '#24523f', '1a2233': '#1d4234', '971427': '#561a2c' }, GREEN = '#46ff9a';
    const dye = f => f.traverse(o => { if (!o.isMesh || !o.material.color) return; const m = o.material; if (!swap.has(m)) { const x = m.color.getHexString(), k = Object.keys(DYE).find(k => C('#' + k).getHexString() === x); if (k) { const d = m.clone(); d.color.copy(C(DYE[k])); swap.set(m, d); } else swap.set(m, m); } o.material = swap.get(m); });
    const add = (on, g, m, x, y, z, s = [1, 1, 1], rot = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(...s); o.rotation.set(...rot); o.castShadow = m === gold; on.add(o); return o; }, ball = new T.SphereGeometry(1, 28, 20);
    const hands = pose(h, 'strange', { pose: o.pose || 'cast', phase: o.phase ?? .4, view: o.view }, f => {
      dye(f); const { trunk, head, hands } = f.rig; CH.layer(f, gold, .3, .56, .022);
      for (const s of [-1, 1]) { add(trunk, ball, gold, s * .235, .56, -.01, [.115, .085, .12]); add(trunk, new T.TorusGeometry(.055, .012, 8, 20), std('#2b2118', .5, .5), s * .13, .47, .185); add(trunk, ball, K.mat.basic({ color: C('#7dffb0').multiplyScalar(1.6) }), s * .13, .47, .18, [.036, .036, .014]); }
      head.visible = false; const y = head.position.y + .02; add(trunk, new T.TorusGeometry(.16, .035, 10, 28), gold, 0, y - .19, .02, [1, 1, 1], [PI / 2, 0, 0]);
      add(trunk, ball, std('#8fb7a4', .9, 0, { emissive: C('#3f7d62'), emissiveIntensity: .5 }), 0, y + .02, .02, [.165, .18, .165]);
      add(trunk, ball, K.mat({ color: '#cfeee2', roughness: .04, metalness: .1, transparent: true, opacity: .34, envMapIntensity: 1.6, depthWrite: false }), 0, y + .02, .02, [.222, .236, .222]).renderOrder = 7;
      const beam = K.mat.basic({ color: C(GREEN).multiplyScalar(1.7), transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }); for (const q of hands) add(q, ball, beam, 0, -.02, .03, [.12, .12, .12]);
      f.traverse(o => { const m = o.material; if (o.isMesh && m && !m.isMeshStandardMaterial && m !== beam && m.color && m.color.r > m.color.g && m.color.g > m.color.b) { o.material = m.clone(); o.material.color.set('#3dff96').multiplyScalar(1.4); } else if (o.isMesh && m.emissive && m.emissive.r > m.emissive.g * 1.3 && m.emissiveIntensity > .5) { o.material = m.clone(); o.material.emissive.set('#3dff96'); o.material.color.set('#0c3a22'); } }); });
    const l = K.lamp('magic', GREEN, .8, 5, 1.6); l.position.copy(p).add(V(0, 1.2, 0)); S.add(l); h.userData.lamp = l; h.userData.hands = hands; return o.group ? h : hands;
  }

  // Puffs of coloured light or smoke that face the eye: [point, size, alpha]
  let blot = null; const soft = () => blot || (blot = K.shared(K.tex(K.cv(128, 128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.4, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }))));
  // Vapour is one mesh of quads turned to the eye, so that a trail of sixty costs one draw (and one more in a canal that mirrors it). Light stays sprites: look.js lifts those.
  function vapour(S, list, col) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), box = new T.Box3(), mid = V(); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]);
    for (const [p] of list) box.expandByPoint(p); box.getCenter(mid); g.instanceCount = list.length; g.boundingSphere = new T.Sphere(V(), Math.max(...list.map(([p, s]) => p.distanceTo(mid) + s))); g.boundingBox = box.clone().translate(mid.clone().negate()).expandByScalar(Math.max(...list.map(l => l[1])));
    g.setAttribute('puff', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(([p, s]) => [p.x - mid.x, p.y - mid.y, p.z - mid.z, s])), 4)); g.setAttribute('thick', new T.InstancedBufferAttribute(new Float32Array(list.map(l => l[2])), 1));
    const m = K.mat.basic({ map: soft(), color: col, transparent: true, depthWrite: false, side: T.DoubleSide }), prev = m.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) { prev && prev.call(this, sh, r);
      sh.vertexShader = 'attribute vec4 puff; attribute float thick; varying float vThick;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vThick = thick; vec4 mvPosition = modelViewMatrix * vec4(puff.xyz, 1.); mvPosition.xy += position.xy * puff.w; gl_Position = projectionMatrix * mvPosition;');
      sh.fragmentShader = 'varying float vThick;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vThick;'); };
    m.customProgramCacheKey = () => 'vapour';
    const o = new T.Mesh(g, m); o.position.copy(mid); o.renderOrder = 8; o.name = 'Vapour'; o.userData.keep = o.userData.noContact = true; S.add(o); return o;
  }
  const puffs = (S, list, col, add) => { if (!add) return vapour(S, list, col); for (const [p, s, a] of list) { const q = new T.Sprite(K.fx.sprite('magic', { map: soft(), color: col, transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending })); q.position.copy(p); q.scale.setScalar(s); q.renderOrder = 8; S.add(q); } };
  function bolt(S, a, b, seed) {     // a jet of green fire, a hot core in a wider glow, wavering on its way
    const R = rng(seed), pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, w = sin(t * PI) * .35; pts.push(a.clone().lerp(b, t).add(V((R() - .5) * w, (R() - .5) * w, (R() - .5) * w))); } const c = new T.CatmullRomCurve3(pts);
    for (const [r, col, o] of [[.035, '#b8ffd6', .9], [.1, '#35f08c', .4], [.24, '#1fc970', .16]]) { const m = new T.Mesh(new T.TubeGeometry(c, 40, r, 8), K.mat.basic({ color: C(col).multiplyScalar(.8), transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); m.renderOrder = 8; m.userData.noContact = true; S.add(m); }
  }

  return { figure, bolt, puffs, pose };
})();
