// 616 | People of Ant-Man (2015), adapted from figures the site already has. Load after core/people*.js, core/characters.js and core/stillkit.js.
//
//   ANTMAN.antman(into, x, z, o)       Scott Lang in the suit. o.size: his height in metres, 1.79 unless said; ANTMAN.SMALL (.015) is Ant-Man small.
//                                      o.helmet: false takes the helmet off (a bare head, no likeness)
//   ANTMAN.scott(into, x, z, o)        Scott in his own clothes: dark jacket, T-shirt, jeans
//   ANTMAN.falcon(into, x, z, o)       Sam Wilson in the flight suit. o.wings: true (default) or false, folded away into the pack
//   ANTMAN.yellowjacket(into, x, z, o) an empty slot: gives null and says so once in the console. So do hank, hope, cross and cassie
//   ANTMAN.slots                       what is missing: { name: { who, size, why, figure } }. Set `figure` to a function (into, x, z, o) -> THREE.Object3D
//                                      (metres, +y up, facing +z, the origin on the ground between the feet, 1:1) and every scene that asks has it
//   ANTMAN.resize(figure, size)        sets the height of a figure made here, about its feet
// o is passed on to CH.figure (pose, y, ry, lod, hands...). Each returns the figure; its rig is the usual one, and rig.parts holds helmet and pack, or wings and pack.
// To use a better model, change the one function: every scene asks here.
//
// Drawn from the film's published stills (the duel at the compound; the ants at the tube in the vault). What is still not as in the film:
//   antman        The kit's body under a suit made here: red and near-black leather, silver piping, belt with regulator, gauntlets, pack, helmet. Its designer
//                 Sammy Sheldon Differ made it of leather after the biker suits of the 1960s, worn, as it had been Hank Pym's (motionpictures.org,
//                 December 2015). Judged: the back, the soles, the seams. The helmet has the main plates only (the real one had 54 parts) and does not open.
//                 The suit of Civil War stays CIVILWAR.antman
//   scott         The kit's civilian. The clothes are judged, not taken from one scene
//   falcon        The kit's body and face under the updated suit of 2015: new wings, visor and pack (fxguide, "Ant-Man: Marvel's heist film"). The colours are
//                 read off the stills; the front of the chest and the belt are judged, as no clear picture was found. The pistols are not made: one is holstered
//   No face is a likeness.
window.ANTMAN = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, FULL = 1.79, SMALL = .015;
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skinTo = c => Object.fromEntries(SKINS.map(s => [s, c]));
  const nowhere = { add() {}, up() {}, label() {} };

  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, RAD = PI / 180, SIDES = [-1, 1];
  const GEO = {}, geo = (k, f) => GEO[k] || (GEO[k] = K.shared(f())), MAT = {}, made = (k, f) => MAT[k] || (MAT[k] = K.shared(f()));
  const on = (parent, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const mesh = (pos, uv, idx) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  // The height is a factor on the figure's own scale, kept so that it can be set again.
  // three.js takes the height of a bump map in metres of the scene, so on a small man the leather would be 100 times too rough: his relief
  // shrinks with him, on materials of his own (core/scale.js does the same for a figure that changes while it is watched).
  function relief(f) {
    const own = new Map(), twin = m => { if (!m?.bumpMap) return m; if (!own.has(m)) own.set(m, { w: K.twin(m), b: m.bumpScale }); return own.get(m).w; };
    f.traverse(o => { if (o.isMesh && o.material) { o.material = Array.isArray(o.material) ? o.material.map(twin) : twin(o.material); if (o.userData.kit?.bumpMap) o.userData.kit = twin(o.userData.kit); } });
    return k => { for (const { w, b } of own.values()) w.bumpScale = b * k; };
  }
  function resize(f, size) { const k = f.userData.k0 ??= f.scale.x; f.userData.size = size; f.scale.setScalar(k * size / FULL); if (f.userData.relief || size !== FULL) (f.userData.relief ??= relief(f))(size / FULL); return f; }
  // The kit takes nobody for nearer than 40 cm and would give a small man a coarse body: he gets the finest, unless o.lod says otherwise.
  const fine = (o, size) => size < .4 && o.lod == null ? { ...o, lod: 0 } : o;
  const done = (f, name, o) => { f.name = name; return o.size ? resize(f, o.size) : f; };

  // ---------- what the suits are made of
  const paint = (k, w, h, draw) => made('map ' + k, () => { const t = K.tex(K.cv(w, h, draw), 1); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.LinearEncoding; return t; });
  // Hide: a fine grain, creases, scuffs. Red hide is pressed with small six-sided cells, like an insect's eye.
  const grain = cells => paint('grain' + cells, 512, 512, g => {
    const R = K.rng(cells ? 9 : 4); g.fillStyle = '#909090'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) { const v = R() < .5 ? 40 : 215; g.fillStyle = `rgba(${v},${v},${v},${.05 + .1 * R()})`; g.beginPath(); g.ellipse(R() * 512, R() * 512, 1 + R() * 3.4, 1 + R() * 2, R() * 3, 0, 7); g.fill(); }
    if (cells) { const n = 16, w = 512 / n, h = w * .866; g.strokeStyle = 'rgba(16,16,16,.75)'; g.lineWidth = 3; for (let j = -1; j < 512 / h + 1; j++) for (let i = -1; i <= n; i++) { const x = (i + (j & 1) * .5) * w, y = j * 512 / Math.round(512 / h); g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k + .5) * PI / 3; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * w * .5, y + Math.sin(a) * w * .5); } g.closePath(); g.stroke(); } }
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(30,30,30,${.15 + .3 * R()})`; g.lineWidth = .6 + R(); let x = R() * 512, y = R() * 512, a = R() * 6; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { a += (R() - .5) * 1.2; g.lineTo(x += Math.cos(a) * 14, y += Math.sin(a) * 14); } g.stroke(); }
  });
  const scuff = metal => paint('scuff' + metal, 512, 512, g => {
    const R = K.rng(metal ? 21 : 13); g.fillStyle = metal ? '#7c7c7c' : '#b4b4b4'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) { const v = R() < .5 ? 70 : 235, x = R() * 512, y = R() * 512, r = 8 + R() * 46, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${v},${v},${v},${.06 + .1 * R()})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < (metal ? 420 : 90); i++) { const v = R() < .3 ? 60 : 245, x = R() * 512, y = R() * 512, a = metal ? (R() - .5) * .5 : R() * 6, l = 6 + R() * (metal ? 90 : 30); g.strokeStyle = `rgba(${v},${v},${v},${.08 + .25 * R() * R()})`; g.lineWidth = .5 + R() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  });
  const hide = (c, cells = 0, r = .74) => made('hide' + c + cells + r, () => { const m = K.mat({ color: c, roughness: r, metalness: .02, bumpMap: grain(cells), bumpScale: .0011, roughnessMap: scuff(0), side: T.DoubleSide }); m.name = 'worn hide'; return m; });
  const metal = (c = '#b9bcc0', r = .5, k = .92) => made('metal' + c + r, () => { const m = K.mat({ color: c, roughness: r, metalness: k, roughnessMap: scuff(1), side: T.DoubleSide }); m.name = 'worn metal'; return m; });
  const plain = (c, r = .6, k = 0) => made('plain' + c + r + k, () => K.mat({ color: c, roughness: r, metalness: k, side: T.DoubleSide }));
  const lamp = (c, k) => made('lamp' + c + k, () => K.mat({ color: '#1a0203', emissive: c, emissiveIntensity: k, roughness: .16 }));
  const lens = () => made('lens', () => { const m = K.mat({ color: '#6d060c', emissive: '#c20c12', emissiveIntensity: .3, roughness: .1, metalness: .25, bumpMap: grain(1), bumpScale: .0005 }); m.name = 'lens'; return m; });

  // ---------- pieces cut to a surface. at(u, v) gives a place, skin(place, off) the point there `off` metres out. Every edge is rounded and turned in,
  // so that a piece reads as a thing with a thickness.
  function cut(skin, at, { off = .008, deep = .006, nu = 16, nv = 16, h, scale = [1, 1], round = 0 } = {}) {
    const pos = [], uv = [], idx = [], U = [[0, -deep], [0, off * .55], [.02, off * .92]], us = [...U.map(([u, d]) => [u, d]), ...Array.from({ length: nu - 1 }, (_, i) => [(i + 1) / nu, off]), ...U.map(([u, d]) => [1 - u, d]).reverse()];
    const vs = [...U.map(([u, d]) => [u, d]), ...Array.from({ length: nv - 1 }, (_, i) => [(i + 1) / nv, off]), ...U.map(([u, d]) => [1 - u, d]).reverse()], W = us.length, H = vs.length;
    for (const [v, dv] of vs) for (const [u, du] of us) {
      let x = u, y = v; if (round) { const a = 2 * u - 1, b = 2 * v - 1, q = lerp(1, Math.sqrt(1 - b * b / 2), round), w = lerp(1, Math.sqrt(1 - a * a / 2), round); x = (a * q + 1) / 2; y = (b * w + 1) / 2; }
      const d = Math.min(du, dv); pos.push(...skin(at(x, y), d + (h && d > 0 ? h(x, y) : 0))); uv.push(x * scale[0], y * scale[1]);
    }
    const p = k => V(...pos.slice(k * 3, k * 3 + 3)), m = (H >> 1) * W + (W >> 1), n = p(m + 1).sub(p(m)).cross(p(m + W).sub(p(m))), out = n.dot(V(...skin(at(.5, .5), .02)).sub(V(...skin(at(.5, .5), 0)))) > 0;
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const q = j * W + i; out ? idx.push(q, q + 1, q + W, q + 1, q + W + 1, q + W) : idx.push(q, q + W, q + 1, q + 1, q + W, q + W + 1); }
    return mesh(pos, uv, idx);
  }
  // On the trunk: at gives [angle round it (0 the front), height].
  const piece = (f, key, m, at, o) => on(f.rig.trunk, geo('piece' + key + f.rig.build.key, () => cut(([a, y], d) => CH.surface(f, a, y, d), at, o)), m);
  const edge = P => y => { let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++; const [a, x] = P[i], [b, z] = P[i + 1], u = clamp((y - a) / (b - a), 0, 1); return lerp(x, z, u * u * (3 - 2 * u)); };
  const cord = (f, key, m, r, pts, off = .012, seg = 40) => on(f.rig.trunk, geo('cord' + key + f.rig.build.key, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([a, y]) => V(...CH.surface(f, a, y, off)))), seg, r, 7)), m);
  // Round a limb, laid on it in the pose it ends in: from s0 to s1 (0 the root, 1 elbow or knee, 2 wrist or ankle); arc: only between two angles. See core/characters.js.
  function wrap(f, m, part, i, s0, s1, off = .004, o = {}) {
    const r = f.rig, leg = part === 'leg', to = leg ? (s0 < 1 ? r.legs[i].children[0] : r.knees[i]) : s0 < 1 ? r.arms[i].upper : r.arms[i].fore, q = new T.Mesh(new T.BufferGeometry(), m);
    q.castShadow = q.receiveShadow = true; q.userData.kit = m; to.add(q); r.laid.push({ m: q, k: 'cuff', limb: part, i, s0, s1, off, ...o }); return q;
  }
  const shoulder = (f, m, i, s1, off, o = {}) => { const q = new T.Mesh(new T.BufferGeometry(), m); q.castShadow = q.receiveShadow = true; q.userData.kit = m; f.rig.arms[i].upper.add(q); f.rig.laid.push({ m: q, k: 'cap', i, s1, off, ...o }); return q; };
  // The body of a figure of the kit with everything that was pinned on it taken off: only the garment that is laid on it stays.
  function strip(f) {
    const stay = new Set([...f.rig.laid.filter(l => !/cuff|cap/.test(l.k)).map(l => l.m), ...f.rig.levels.map(l => l.m)]), parts = [f.rig.trunk, ...f.rig.arms.flatMap(a => [a.upper, a.fore]), ...f.rig.legs.map(l => l.children[0]), ...f.rig.knees, ...f.rig.legs, ];
    f.rig.laid = f.rig.laid.filter(l => { if (!/cuff|cap/.test(l.k)) return true; l.m.parent?.remove(l.m); return false; });
    for (const p of parts) for (const c of [...p.children]) if (c.isMesh && !stay.has(c)) p.remove(c); else if (p === f.rig.trunk && c.isGroup && Math.abs(c.position.y - .319) < .002 && Math.abs(c.position.z + .219) < .002) p.remove(c);
    return f;
  }
  const garment = (f, table) => { for (const l of f.rig.laid) { const m = table[l.k + (l.i ?? '')] || table[l.k] || table.all; if (m) { l.m.material = m; l.m.userData.kit = m; } } };

  // ---------- Ant-Man's helmet: one closed skull, with silver plates lying on it and gaps between them
  const PROFILE = [[-.152, .036, .078, .03], [-.128, .064, .108, .066], [-.09, .086, .122, .098], [-.045, .103, .128, .122], [.005, .117, .134, .14], [.055, .122, .132, .147], [.1, .115, .12, .138], [.142, .092, .093, .11], [.17, .057, .057, .068], [.184, .012, .012, .014]];
  const outline = y => { let i = 0; while (i < PROFILE.length - 2 && y > PROFILE[i + 1][0]) i++; const A = PROFILE[Math.max(0, i - 1)], B = PROFILE[i], C = PROFILE[i + 1], D = PROFILE[Math.min(PROFILE.length - 1, i + 2)], u = clamp((y - B[0]) / (C[0] - B[0]), 0, 1); return [1, 2, 3].map(k => Math.max(.004, B[k] + .5 * u * (C[k] - A[k] + u * (2 * A[k] - 5 * B[k] + 4 * C[k] - D[k] + u * (3 * (B[k] - C[k]) + D[k] - A[k]))))); };
  // The skull in a direction: side (angle from the middle plane) and up (0 straight ahead, 90 the crown, 180 the back), in degrees.
  const toward = (side, up) => V(Math.sin(side * RAD), Math.cos(side * RAD) * Math.sin(up * RAD), Math.cos(side * RAD) * Math.cos(up * RAD));
  function skullAt(d) {
    let a = 0, b = .3; for (let i = 0; i < 22; i++) { const t = (a + b) / 2, y = d.y * t; let inside = y > -.152 && y < .184; if (inside) { const [w, front, back] = outline(y); inside = (Math.abs(d.x * t) / w) ** 2.15 + (Math.abs(d.z * t) / (d.z > 0 ? front : back)) ** 2.15 < 1; } inside ? a = t : b = t; } return d.clone().multiplyScalar(a);
  }
  const skull = ([side, up], off) => { const p = skullAt(toward(side, up)), e = 1.2, n = skullAt(toward(side + e, up)).sub(skullAt(toward(side - e, up))).cross(skullAt(toward(side, up + e)).sub(skullAt(toward(side, up - e)))).normalize(); if (n.dot(p) < 0) n.negate(); return p.addScaledVector(n, off).toArray(); };
  const flip = (s, at) => (u, v) => { const [a, b] = at(u, v); return [s * a, b]; };
  function helmet(f) {
    const H = f.rig.head, G = new T.Group(); for (const c of [...H.children]) c.visible = false; H.add(G); G.name = 'helmet'; G.position.set(0, .004, .002);
    const silver = metal('#c3c6ca', .46), steel = metal('#6f7378', .52), dark = plain('#16171a', .5, .35), put = (k, m, at, o) => on(G, geo('helmet ' + k, () => cut(skull, at, o)), m);
    on(G, geo('skull', () => { const pos = [], uv = [], idx = [], nu = 48, nv = 40; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv * PI, a = i / nu * 2 * PI, p = skullAt(V(Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t))); pos.push(p.x, p.y, p.z); uv.push(i / nu * 3, j / nv * 2); if (i && j) { const q = j * (nu + 1) + i, r = q - nu - 1; idx.push(r - 1, q - 1, r, r, q - 1, q); } } return mesh(pos, uv, idx); }), dark);
    for (const s of SIDES) {
      const k = s > 0 ? 'l' : 'r';
      // over the forehead and the crown, with a dark line left open in the middle; the brow comes down towards the nose
      put('crown' + k, silver, flip(s, (u, v) => { const side = lerp(4.5 + 2.5 * v, 47 - 9 * v, u); return [side, lerp(17 + 11 * u * u + (1 - u) * -3, 148, v)]; }), { off: .0085, nu: 14, nv: 30, scale: [.8, 1.6] });
      // the temple, from the crown down to the hinge
      put('temple' + k, steel, flip(s, (u, v) => [lerp(51 - 8 * v, 76, u), lerp(24, 150, v)]), { off: .0055, nu: 8, nv: 24, scale: [.5, 1.4] });
      // round the outer end of the eye and in under it, down to the jaw
      put('cheek' + k, silver, flip(s, (u, v) => { const q = lerp(11, 73, u), rim = -18.5 + 4 * (q - 6.5) / 42.5, w = clamp((q - 49) / 9, 0, 1); return [q, lerp(-36 + 8 * u, lerp(rim, 19, w * w * (3 - 2 * w)), v)]; }), { off: .0085, nu: 34, nv: 14, scale: [.9, .6] });
      put('eye rim' + k, plain('#0b0b0d', .32, .4), flip(s, (u, v) => [lerp(6.5, 49, u), lerp(-17 + 4 * u, 14 + 12 * u, v)]), { off: .004, round: .7, nu: 18, nv: 12 });
      put('eye' + k, lens(), flip(s, (u, v) => [lerp(9.5, 45, u), lerp(-13.5 + 4 * u, 10.5 + 11.5 * u, v)]), { off: .0062, deep: 0, round: .82, nu: 20, nv: 14, h: (u, v) => .0062 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2), scale: [2.4, 1.6] });
      put('jaw' + k, steel, flip(s, (u, v) => [lerp(34, 78, u), lerp(-62, -41 + 5 * u, v)]), { off: .0055, nu: 12, nv: 8, scale: [.7, .4] });
      put('nape' + k, silver, flip(s, (u, v) => [lerp(5, 66, u), lerp(154, 214 - 12 * u, v)]), { off: .0065, nu: 14, nv: 16, scale: [.9, .9] });
      // the mouthpiece's outer guards, which hang like jaws
      put('guard' + k, silver, flip(s, (u, v) => [lerp(14 + 3 * v, 31, u), lerp(-66 + 7 * u, -31 - 3 * u, v)]), { off: .017, deep: .004, round: .35, nu: 8, nv: 12, scale: [.3, .5] });
      // hinge, hose to the mouth, feeler
      const ear = V(...skull([84, 60], .006)); ear.set(Math.abs(ear.x), .012, -.006); const E = new T.Group(); E.position.set(s * ear.x, ear.y, ear.z); E.rotation.z = -s * PI / 2; G.add(E);
      on(E, geo('hub', () => new T.LatheGeometry([[0, .017], [.012, .017], [.0135, .0155], [.0135, .012], [.021, .012], [.0235, .0095], [.0235, .004], [.031, .004], [.033, .002], [.033, -.014]].map(p => new T.Vector2(...p)), 36)), silver);
      on(E, geo('hub core', () => new T.CylinderGeometry(.0085, .0085, .004, 24)), plain('#5a0c10', .3, .3), [0, .0175, 0]);
      on(G, geo('hose' + k, () => { const a = skull([s * 80, 0], .008), g = new T.TubeGeometry(new T.CatmullRomCurve3([V(s * .124, .004, .006), V(s * .13, -.032, .02), V(s * .118, -.07, .05), V(s * .09, -.096, .082), V(...skull([s * 30, -48], .02))]), 70, .0088, 12); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const r = Math.floor(i / 13), d = r % 3 === 0 ? -.0018 : 0; p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d); } return g; }), steel);
      on(G, geo('feeler' + k, () => new T.TubeGeometry(new T.CatmullRomCurve3([V(s * .128, .02, -.012), V(s * .134, .07, -.03), V(s * .13, .13, -.05), V(s * .124, .205, -.058)]), 26, .0024, 7)), steel); on(G, geo('knob', () => new T.SphereGeometry(.0042, 12, 8)), silver, [s * .124, .206, -.058]);
    }
    put('nose', silver, (u, v) => [lerp(-1, 1, u) * lerp(9, 3.6, v), lerp(-29, 21, v)], { off: .0095, nu: 6, nv: 14, scale: [.2, .5] });
    put('mouth', dark, (u, v) => [lerp(-17, 17, u), lerp(-68, -30, v)], { off: .009, nu: 10, nv: 10 });
    for (let i = -2; i <= 2; i++) put('slat' + i, steel, (u, v) => [i * 5.1 + (u - .5) * 3, lerp(-63 + Math.abs(i) * 1.5, -34, v)], { off: .0145, deep: 0, nu: 3, nv: 10, scale: [.1, .4] });
    put('chin', silver, (u, v) => [lerp(-22, 22, u), lerp(-86, -70, v)], { off: .01, nu: 12, nv: 6, scale: [.5, .2] });
    return G;
  }

  // A bare head from the kit's own people, as scenes/heist-team.js does it for the same man: the spot he is made at chooses the face.
  function bareHead(f) {
    const d = CH.figure(nowhere, 'civilian', 4, 2, { outfit: 'tailored', beard: '', hair: 'messy', lod: 0 }), H = f.rig.head;
    STK.dress(d.rig.head, { ...skinTo('#dba27e'), '#513227': '#2a1c15' });
    for (const c of [...H.children]) H.remove(c);
    // the suit's own leather neck goes: this head brings its neck with it, and the collar stays
    for (const l of f.rig.levels) if (l.m.parent === f.rig.trunk && l.m.geometry) { l.m.geometry.computeBoundingBox(); const b = l.m.geometry.boundingBox; if (b.min.y > .45 && b.max.y > .64) f.rig.trunk.remove(l.m); }
    f.rig.levels = f.rig.levels.filter(l => l.m.parent).concat(d.rig.levels.filter(l => l.m.parent === d.rig.head));
    for (const c of [...d.rig.head.children]) H.add(c);
  }

  // ---------- Ant-Man
  function antman(S, x, z, { size, helmet: shut = true, ...o } = {}) {
    const f = strip(CH.figure(S, 'bullseye', x, z, { scale: .99, ...fine(o, size) })), T0 = f.rig.trunk, parts = f.rig.parts = {};
    const body = hide('#23262b'), black = hide('#17181b', 0, .82), red = hide('#5e1416', 1, .66), pipe = metal('#aeb2b7', .42), steel = metal('#8d9196', .5), gun = metal('#3a3d42', .55);
    garment(f, { all: body });
    // The chest: two red halves from the collarbones to the belt, narrower at the waist, either side of the silver fastening
    const side = edge([[.09, .5], [.2, .52], [.33, .72], [.45, .86], [.53, .74], [.575, .5]]);
    for (const s of SIDES) {
      const k = s > 0 ? 'l' : 'r';
      piece(f, 'chest' + k, red, (u, v) => { const y = lerp(.105, .572 - .02 * u, v); return [s * lerp(.055, side(y), u), y]; }, { off: .012, nu: 14, nv: 30, scale: [1.1, 3] });
      piece(f, 'flank' + k, black, (u, v) => { const y = lerp(.1, .47, v); return [s * lerp(side(y) + .06, 1.55, u), y]; }, { off: .008, nu: 12, nv: 24, scale: [1.4, 2.4] });
      piece(f, 'back' + k, red, (u, v) => { const y = lerp(.3, .55, v); return [s * lerp(PI - .12, PI - 1.02 + .18 * v, u), y]; }, { off: .01, nu: 14, nv: 18, scale: [1.2, 1.6] });
      piece(f, 'loin' + k, black, (u, v) => { const y = lerp(.1, .275, v); return [s * lerp(PI - .08, PI - 1.15, u), y]; }, { off: .008, nu: 14, nv: 12, scale: [1.4, 1.2] });
      cord(f, 'rim' + k, pipe, .0042, [.1, .16, .22, .28, .34, .4, .46, .52, .565].map(y => [s * (side(y) + .03), y]), .0135, 60);
      cord(f, 'spine' + k, pipe, .0036, [.12, .2, .28, .36, .44, .53].map(y => [s * (PI - .075), y]), .0125, 40);
      cord(f, 'rib' + k, pipe, .0034, [[side(.3) + .04, .3], [.95, .325], [1.2, .345], [1.45, .35]].map(([a, y]) => [s * a, y]), .0125);
    }
    // the fastening: a dark strip with a silver chain of small teeth
    piece(f, 'placket', black, (u, v) => [lerp(-.045, .045, u), lerp(.1, .575, v)], { off: .013, nu: 4, nv: 30, scale: [.2, 3] });
    cord(f, 'zip', pipe, .0046, [.105, .2, .3, .4, .5, .572].map(y => [0, y]), .0158, 60);
    CH.layer(f, black, .575, .632, .012); CH.layer(f, pipe, .57, .578, .0165);
    // the belt: dark band, silver plates, the regulator with its red glass in the middle
    CH.layer(f, black, .035, .1, .02);
    for (let i = -3; i <= 3; i++) if (i) piece(f, 'belt' + i, Math.abs(i) % 2 ? pipe : steel, (u, v) => [i * .3 + (u - .5) * .25, lerp(.042, .094, v)], { off: .034, deep: -.012, nu: 5, nv: 4, scale: [.3, .3] });
    const reg = new T.Group(); reg.position.set(...CH.surface(f, 0, .067, .026)); reg.rotation.x = PI / 2; T0.add(reg);
    on(reg, geo('regulator', () => new T.LatheGeometry([[0, .01], [.019, .01], [.021, .014], [.0255, .014], [.028, .011], [.036, .009], [.04, .005], [.04, -.012]].map(p => new T.Vector2(...p)), 40)), pipe); on(reg, geo('glass', () => new T.SphereGeometry(.0195, 24, 8, 0, 2 * PI, 0, 1.2).scale(1, .5, 1).translate(0, .007, 0)), lamp('#e8261c', .9));
    for (const i of [0, 1]) {
      const s = SIDES[i], out = -s * PI / 2;
      // shoulder: dark leather over the joint, red below it on the outer side of the arm, silver lines between
      shoulder(f, pipe, i, .262, .0035); shoulder(f, black, i, .245, .0065);
      wrap(f, red, 'arm', i, .27, .84, .0065, { arc: [out - .95, out + .95] }); wrap(f, pipe, 'arm', i, .84, .858, .008, { arc: [out - 1, out + 1] });
      for (const d of [-1, 1]) wrap(f, pipe, 'arm', i, .27, .85, .0085, { arc: [out + d * .95 - .045, out + d * .95 + .045] });
      wrap(f, black, 'arm', i, .93, .999, .007); wrap(f, black, 'arm', i, 1.02, 1.14, .007);
      // gauntlet: dark, with a silver plate over the outer side and bands at both ends
      wrap(f, gun, 'arm', i, 1.42, 1.93, .007); wrap(f, pipe, 'arm', i, 1.5, 1.84, .0115, { arc: [out - .8, out + .8], pad: 2 }); wrap(f, pipe, 'arm', i, 1.4, 1.425, .01); wrap(f, pipe, 'arm', i, 1.91, 1.935, .0105); wrap(f, pipe, 'arm', i, 1.14, 1.41, .006, { arc: [out - .05, out + .05] });
      // legs: one silver line down the outside, dark straps at the thigh, a guard over knee and shin
      wrap(f, pipe, 'leg', i, .16, .985, .0055, { arc: [out - .028, out + .028] }); wrap(f, black, 'leg', i, .16, .97, .0035, { arc: [out - .42, out + .42] });
      wrap(f, black, 'leg', i, .4, .47, .009); wrap(f, steel, 'leg', i, .405, .465, .013, { arc: [out - .22, out + .22], pad: 2 });
      wrap(f, black, 'leg', i, .84, 1.17, .012, { arc: [-.95, .95], pad: 1 }); wrap(f, pipe, 'leg', i, 1.18, 1.42, .0055, { arc: [out - .03, out + .03] });
      wrap(f, black, 'leg', i, 1.42, 2, .008); wrap(f, gun, 'leg', i, 1.46, 1.86, .0135, { arc: [-.75, .75], pad: 1 }); wrap(f, pipe, 'leg', i, 1.4, 1.425, .011); wrap(f, red, 'leg', i, 1.43, 1.46, .0105);
      // the button at the side of the forefinger that sets it all going
      const palm = f.rig.arms[i].palm; if (palm) { const b = on(palm, geo('button', () => new T.CylinderGeometry(.0065, .0075, .006, 20)), lamp('#e8261c', .8), [-s * .012, -.062, .026], [1, 1, 1], [PI / 2, 0, 0]); b.userData.keepSmall = true; }
    }
    // the pack: two flat silver cases side by side, hoses up to the collar
    const pack = [piece(f, 'pack', gun, (u, v) => [PI + lerp(-.34, .34, u), lerp(.3, .52, v)], { off: .045, deep: 0, nu: 12, nv: 10, scale: [.6, .6] })];
    for (const s of SIDES) { pack.push(piece(f, 'case' + s, steel, (u, v) => [PI + s * lerp(.04, .29, u), lerp(.325, .5, v)], { off: .062, deep: -.03, nu: 8, nv: 10, round: .25, scale: [.4, .6] }), on(T0, geo('packhose' + s + f.rig.build.key, () => new T.TubeGeometry(new T.CatmullRomCurve3([V(...CH.surface(f, PI + s * .16, .49, .06)), V(...CH.surface(f, PI + s * .2, .545, .05)), V(...CH.surface(f, PI + s * .5, .6, .02))]), 20, .0075, 10)), black)); }
    parts.pack = pack; if (shut) parts.helmet = [helmet(f)]; else bareHead(f);
    return done(f, 'Ant-Man', { size });
  }

  function scott(S, x, z, { size, ...o } = {}) {
    const f = CH.figure(S, 'civilian', x, z, { lod: 0, ...o, build: 'average', outfit: 'casual', hair: 'messy', beard: '' });
    STK.dress(f, { ...skinTo('#dba27e'), '#e4e0d8': '#3b3f45', '#3d5577': '#2c3747', '#af8049': '#2a1c15', '#513227': '#2a1c15' });
    return done(f, 'Scott Lang', { size });
  }

  // ---------- Falcon. A wing lies in the plane of the kit's: x out from the spine, y up along it, bent to its curve; it turns with rig.wings[i], a group.
  const bow = x => -.18 - .48 * Math.min(1, x / 1.07) + .15 * Math.max(0, x - 1.07);
  function vane(key, s, pts, depth, z0, smooth, lie = bow) {   // lie: how far back it lies at x; a feather is stiff and keeps to one plane
    return geo('vane' + key + s, () => {
      const c = smooth ? new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1])), true, 'catmullrom', .5).getPoints(44).slice(0, -1) : pts.map(p => V(p[0], p[1])), S = new T.Shape(c.map(p => new T.Vector2(s * p.x, p.y)));
      const g = new T.ExtrudeGeometry(S, { depth, bevelEnabled: true, bevelSize: .005, bevelThickness: .004, bevelSegments: 1, curveSegments: 1 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - depth / 2 + z0 + lie(Math.abs(p.getX(i)))); g.computeVertexNormals(); return g;
    });
  }
  function wing(w, s) {
    const g = w.children[0], grey = metal('#777c82', .6, .6), pale = metal('#989da2', .55, .6), dark = metal('#34383d', .55, .7), arm = metal('#4b5056', .48, .8), red = plain('#6a1012', .5, .2), put = (k, m, P, d, z = 0, smooth, lie) => on(g, vane(k, s, P, d, z, smooth, lie), m);
    for (const c of [...g.children]) g.remove(c);
    // near the body: three broad grey panels, one lapping over the next
    put('in0', grey, [[.06, .5], [.42, .66], [.46, .1], [.4, -.06], [.12, .06]], .02, .012); put('in1', pale, [[.36, .64], [.7, .74], [.72, .02], [.62, -.12], [.38, -.05]], .02, -.004); put('in2', grey, [[.62, .72], [.95, .8], [.92, .1], [.84, -.13], [.6, -.1]], .02, -.02);
    // five long feathers: a grey leaf with a red one let into it, seen from both sides
    const at = (P, u) => { const x = u * (P.length - 1), i = Math.min(P.length - 2, x | 0); return [0, 1].map(k => lerp(P[i][k], P[i + 1][k], x - i)); };
    for (let i = 0; i < 6; i++) {
      const u = i / 5, a = at([[.86, .7], [1.2, .8], [1.62, .78]], u), b = at([[.98, -.16], [1.42, -.06], [1.78, .16], [2.02, .4]], u), d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), t = [d[0] / L, d[1] / L], n = [t[1], -t[0]], za = bow(a[0]), zb = bow(b[0]), lie = x => za + (zb - za) * (x - a[0]) / (b[0] - a[0]);
      const leaf = (w, e0, e1) => [[0, -.35], [.2, -.8], [.55, -1], [.85, -.86], [1, -.2], [1, .2], [.85, .86], [.55, 1], [.2, .8], [0, .35]].map(([q, h]) => { const l = lerp(e0, L - e1, q); return [a[0] + t[0] * l + n[0] * h * w, a[1] + t[1] * l + n[1] * h * w]; });
      put('leaf' + i, i % 2 ? grey : pale, leaf(.1 - .016 * u, -.02, 0), .014, -.02 - .024 * i, 1, lie); put('red' + i, red, leaf(.068 - .012 * u, .1, .05), .024, -.02 - .024 * i, 1, lie);
      put('rib' + i, dark, [[-.009, 0], [.009, 0], [.006, L * .8], [-.006, L * .8]].map(([h, l]) => [a[0] + t[0] * l + n[0] * h + n[0] * -.09, a[1] + t[1] * l + n[1] * h + n[1] * -.09]), .03, -.022 - .024 * i, 0, lie);
    }
    // the tip: a grey blade, and a red one along its front edge
    put('tip', grey, [[1.42, .93], [1.9, .97], [2.42, .86], [2.22, .62], [1.98, .5], [1.5, .72]], .02, -.075); put('blade', red, [[1.6, .955], [1.95, .975], [2.4, .868], [2.08, .83], [1.7, .87]], .03, -.075); put('tip2', dark, [[1.9, .54], [2.3, .7], [2.44, .72], [2.2, .5], [2.02, .42]], .016, -.09);
    // the arm that carries it: thick jointed pieces along the front, with rods and pivots
    put('arm0', arm, [[.05, .56], [.12, .64], [.5, .8], [.58, .76], [.55, .67], [.14, .5]], .09, -.03); put('arm1', dark, [[.52, .79], [.98, .97], [1.1, .93], [1.06, .82], [.6, .68]], .075, -.045); put('arm2', arm, [[1.02, .96], [1.5, .99], [1.72, .93], [1.55, .84], [1.08, .83]], .06, -.06);
    for (const [x, y, r] of [[.54, .735, .052], [1.05, .895, .046], [1.52, .92, .032]]) for (const q of [-1, 1]) { on(g, geo('pivot', () => new T.CylinderGeometry(1, 1.1, .5, 26).rotateX(PI / 2)), arm, [s * x, y, bow(x) - .045 + q * .05], [r, r, r * .7]); on(g, geo('pivot'), dark, [s * x, y, bow(x) - .045 + q * .066], [r * .5, r * .5, r * .4]); }
    for (const [x0, y0, x1, y1] of [[.16, .47, .5, .62], [.6, .63, 1, .78]]) on(g, geo(`rod${s}${x0}`, () => new T.TubeGeometry(new T.LineCurve3(V(s * x0, y0, bow(x0) + .03), V(s * x1, y1, bow(x1) + .03)), 4, .011, 8)), pale);
  }
  function falcon(S, x, z, { size, wings = true, ...o } = {}) {
    const f = strip(CH.figure(S, 'falcon', x, z, { ...fine(o, size), hood: false })), T0 = f.rig.trunk, char = hide('#24262a'), plate = metal('#3b3f45', .62, .45), red = metal('#5c1416', .55, .35), grey = metal('#7b8085', .55, .6), cloth = hide('#3b403a', 0, .9), black = hide('#151619', 0, .68);
    const shield = []; f.traverse(g => { if (g.isGroup && g.children[0]?.geometry?.type === 'LatheGeometry') shield.push(g); }); shield.forEach(g => g.visible = false);
    garment(f, { all: char, seat: cloth, thigh: cloth, shin: cloth, seat0: cloth, thigh0: cloth, thigh1: cloth, shin0: cloth, shin1: cloth });
    for (const s of SIDES) {
      const k = s > 0 ? 'l' : 'r';
      piece(f, 'fbreast' + k, plate, (u, v) => { const y = lerp(.375 - .03 * u, .545 - .03 * u, v); return [s * lerp(.05, .95, u), y]; }, { off: .016, nu: 16, nv: 12, scale: [.8, .6] });
      piece(f, 'fcollar' + k, red, (u, v) => [s * lerp(.12, 1.0, u), lerp(.548 - .024 * u, .585 - .03 * u, v)], { off: .017, nu: 12, nv: 4, scale: [.8, .2] });
      for (let i = 0; i < 3; i++) piece(f, 'frib' + k + i, plate, (u, v) => [s * lerp(.05, .62 - .03 * i, u), lerp(.285 - i * .075, .35 - i * .075, v) - .012 * u], { off: .012, nu: 10, nv: 5, scale: [.6, .25] });
      piece(f, 'fflank' + k, red, (u, v) => { const y = lerp(.12, .37, v); return [s * lerp(.72, 1.25, u), y - .01 * u]; }, { off: .011, nu: 10, nv: 16, scale: [.6, 1] });
      piece(f, 'fback' + k, plate, (u, v) => [s * lerp(PI - .2, PI - 1.2, u), lerp(.14, .54, v)], { off: .01, nu: 14, nv: 20, scale: [1, 1.4] });
    }
    CH.layer(f, black, .035, .095, .02); piece(f, 'fclasp', grey, (u, v) => [lerp(-.24, .24, u), lerp(.04, .09, v)], { off: .03, deep: -.016, nu: 6, nv: 4 }); CH.layer(f, black, .582, .626, .013);
    for (const i of [0, 1]) {
      const s = SIDES[i], out = -s * PI / 2;
      shoulder(f, plate, i, .3, .013); shoulder(f, red, i, .16, .0175); wrap(f, red, 'arm', i, .42, .6, .008); wrap(f, plate, 'arm', i, .62, .86, .008, { arc: [out - 1.1, out + 1.1] });
      wrap(f, red, 'arm', i, 1.2, 1.86, .0105, { arc: [out - 1.15, out + 1.15] }); wrap(f, black, 'arm', i, 1.16, 1.92, .006); wrap(f, grey, 'arm', i, 1.3, 1.7, .015, { arc: [out - .45, out + .45], pad: 2 });
      wrap(f, black, 'leg', i, .36, .42, .009); wrap(f, red, 'leg', i, .8, .87, .009); wrap(f, grey, 'leg', i, .87, 1.16, .015, { arc: [-.95, .95], pad: 1 }); wrap(f, red, 'leg', i, 1.17, 1.22, .01);
      wrap(f, black, 'leg', i, 1.32, 2, .007); wrap(f, grey, 'leg', i, 1.28, 1.84, .015, { arc: [-.95, .95], pad: 1 }); wrap(f, red, 'leg', i, 1.86, 1.93, .0115);
    }
    // a holster on the right thigh
    const h = new T.Group(); h.position.set(-.215, -.17, .02); h.rotation.z = -.07; f.rig.legs[0].children[0].add(h); on(h, geo('holster', () => new T.BoxGeometry(.034, .17, .075, 1, 3, 2)), black); on(h, geo('grip', () => new T.BoxGeometry(.026, .075, .036)), plain('#1d1f22', .5, .4), [-.002, .105, -.014], [1, 1, 1], [.28, 0, 0]);
    // the pack: narrow, silver grey and dark red, with small red lights
    const pack = [piece(f, 'fpack', grey, (u, v) => [PI + lerp(-.4, .4, u) * (1 - .25 * (1 - v)), lerp(.16, .56, v)], { off: .085, deep: 0, nu: 12, nv: 16, round: .2, scale: [.6, 1] }), piece(f, 'fpack2', red, (u, v) => [PI + lerp(-.2, .2, u), lerp(.24, .53, v)], { off: .112, deep: -.07, nu: 8, nv: 12, round: .3 }), piece(f, 'fpack3', plate, (u, v) => [PI + lerp(-.12, .12, u), lerp(.18, .35, v)], { off: .122, deep: -.08, nu: 6, nv: 8, round: .2 })];
    for (const [a, y] of [[-.26, .235], [.26, .235], [.1, .5]]) { const b = on(T0, geo('light', () => new T.SphereGeometry(.0125, 14, 10)), lamp('#ff2a1e', 3.2), CH.surface(f, PI + a, y, y > .4 ? .114 : .09)); pack.push(b); }
    f.rig.wings.forEach((w, i) => { const s = SIDES[i]; wing(w, s); w.visible = wings; });
    f.rig.parts = { wings: f.rig.wings, pack, shield };
    return done(f, 'Falcon', { size });
  }

  // ---------- who is missing. Never a stand-in: the place stays empty until there is a model.
  const slots = {
    yellowjacket: { who: 'Darren Cross in the Yellowjacket suit', size: 1.83, why: 'No model of the suit on the site, and none supplied.', figure: null },
    cross: { who: 'Darren Cross', size: 1.83, why: 'No model.', figure: null }, hank: { who: 'Hank Pym', size: 1.78, why: 'No model.', figure: null },
    hope: { who: 'Hope van Dyne', size: 1.7, why: 'No model.', figure: null }, cassie: { who: 'Cassie Lang, a child', size: 1.15, why: 'No model.', figure: null },
  };
  const said = new Set();
  const slot = name => (S, x, z, o = {}) => {
    const s = slots[name]; if (!s.figure) { if (!said.has(name)) { said.add(name); console.info(`Ant-Man: ${s.who} is an empty slot (core/cast-antman.js). ${s.why}`); } return null; }
    const f = s.figure(S, x, z, o); if (o.size) { const k = f.userData.k0 ??= f.scale.x; f.scale.setScalar(k * o.size / s.size); } return f;
  };
  return { FULL, SMALL, antman, scott, falcon, resize, slots, ...Object.fromEntries(Object.keys(slots).map(n => [n, slot(n)])) };
})();
