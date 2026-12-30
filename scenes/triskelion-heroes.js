// 616 | The people of the Triskelion event (scenes/triskelion.js): Steve Rogers and the Winter Soldier in the glass bay under the
// helicarrier that hits the tower, and Sam Wilson on his way out of a window of that tower.
//   Captain America: The Winter Soldier (2014)
//
// What the film shows, and where it is here. The carrier that runs into the building is the one the two of them are still on. Under
// its hull is the targeting bay, a room walled and floored in glass. Steve has got Bucky out from under a fallen beam, has taken his
// helmet off, says he will not fight him and lets the shield drop through the broken floor into the river. In the tower Sam has
// been fighting Brock Rumlow. He sees the carrier coming, runs, and jumps from a window high up (the 41st floor by the film's
// dialogue). The Winter Soldier tore a wing off his flight suit earlier and he came down by parachute, so he has no wings now: a
// grey T-shirt and dark trousers. It is a dry, bright day with pale cloud.
// The film cuts between these within a minute or so; this holds them at one instant. Next in the film Nick Fury catches Sam with a
// helicopter some floors down. That is not shown: the site has no Fury.
//
//   K.dc.triskelion.slots     who stands where; change an entry, or its `figure`, before the scene is built
//     { on, x, y, z, ry, scale, pose, figure }
//     on      'bay': metres from the middle of the glass floor, +x to the bow, +z to starboard (the tower's side), y up from the glass
//             'tower': metres from the tower's middle in its own frame, as in scenes/triskelion.js, y from the sea
//     y       default 0; on the bay's floor the feet are put on the floor, which slopes with the ship
//     ry      which way it faces in that frame, 0: +z. scale: default 1
//     pose    f => {}: sets the joints of f.rig, if the figure has one (core/characters.js)
//     figure  o => an Object3D, metres, +y up, front +z, its origin on the ground between the feet; o.lod: 0 close, 2 far. null: empty
//   K.dc.triskelion.people    the three adapted figures: steve2014, winterSoldier2014, sam2014. A better model replaces one here
//   K.dc.triskelion.spot      one of `spots` before the scene is built opens it there (dev/dc.html#triskelion.bay and the like)
//
// The three are not the film's exact costumes; each function says what it starts from, what is changed and what still differs.
// The bay's and the room's shapes are judged by eye from the film's pictures, their sizes against the people in them.
(() => {
  'use strict';
  const T = THREE, { rng, std, C, tex, cv } = K, PI = Math.PI, TAU = PI * 2, RAD = PI / 180, TK = K.dc.triskelion, { Pile, noise, FRONT, RO, RI } = TK;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, u) => a + (b - a) * u, cached = {}, once = (k, f) => cached[k] ??= f();

  // ------------------------------------------------------------------ the three of them
  const each = (root, f) => root.traverse(o => { if (o.isMesh && o.material.color) f(o, '#' + o.material.color.getHexString(), o.material.defines || {}); });
  const aside = () => ({ add() {}, up: null, label() {}, labelObj() {} });      // somewhere to build a figure that is only taken apart
  const swap = (to, from) => { for (const o of [...to.children]) to.remove(o); for (const o of [...from.children]) to.add(o); };
  const tube = (parent, m, r, pts, seg = 16) => { const o = new T.Mesh(new T.TubeGeometry(K.curve(pts), seg, r, 6), m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const bit = (parent, m, p, s, rot = [0, 0, 0]) => { const o = new T.Mesh(once('cube', () => K.shared(new T.BoxGeometry(1, 1, 1))), m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const cloth = (k, c, r = .85, m = 0) => once(k, () => K.shared(std(c, r, m)));

  const people = {
    // Steve. From: 'cap-ww2' of core/characters.js, his uniform of 1943 (The First Avenger); in this film he takes that uniform from the
    // Smithsonian. Changed: helmet and cowl off, his own fair hair, no shield on the arm and no ends of its harness, a darker blue.
    // Still differs: no cuts or blood on the face; the film's cloth is dirtier and greyer, its collar higher; the face is the kit's.
    steve2014({ lod = 0 } = {}) {
      const f = CH.figure(aside(), 'cap-ww2', 0, 0, { lod, hair: 'side', hands: 'open' }), H = f.rig.head, skin = o => (o.material.defines || {}).NYC_SKIN || (o.material.defines || {}).NYC_HAIR;
      f.traverse(g => { if (g.isGroup && g.children[0]?.geometry?.type === 'LatheGeometry') g.visible = false; });
      for (const o of H.children) if (o.isMesh && !skin(o) && !o.material.map) o.visible = false;
      for (const o of f.rig.trunk.children) if (o.geometry?.type === 'TubeGeometry') o.visible = false;   // the ends of the shield's harness
      CIVILWAR.dye(f, { '#211e22': '#8a6238', '#1a3351': '#152940' }); f.name = 'Steve Rogers'; return f;
    },
    // The Winter Soldier. From: Bucky's head, long hair and steel arm of CIVILWAR.wintersoldier (Captain America: Civil War, 2016), on
    // the kit's body in a plate carrier, for the vest, belt, knee pads and laced boots of this film.
    // Changed: the 2016 jacket and dark red shirt are gone, everything he wears is black, three straps cross the vest.
    // Still differs: the film's vest is one piece of ribbed leather with a buckled strap harness; no cut on the brow; the face is the kit's.
    winterSoldier2014({ lod = 0 } = {}) {
      const f = CH.figure(aside(), 'civilian', 3, 7, { lod, scale: .99, build: 'heroic', outfit: 'tactical' }), b = CIVILWAR.wintersoldier(aside(), 3, 7, { lod }), r = f.rig, q = b.rig, arm = new Set(q.parts.arm);
      each(f, (o, c) => { const to = { '#22252a': '#15161a', '#2b2e33': '#17171b', '#1a1c20': '#0f1013', '#323541': '#15161a' }[c]; if (to) CIVILWAR.dye(o, { [c]: to }); });
      for (const part of ['upper', 'fore']) for (const o of r.arms[1][part].children) o.visible = false;   // no sleeve on the left
      swap(r.head, q.head); swap(r.hands[1], q.hands[1]); swap(r.hands[0], q.hands[0]);
      for (const part of ['upper', 'fore']) for (const o of [...q.arms[1][part].children]) if (arm.has(o)) r.arms[1][part].add(o);
      const strap = cloth('strap', '#0b0b0d', .5), buckle = cloth('buckle', '#5b6066', .4, .8), at = (a, y, off = .05) => CH.surface(f, a, y, off);
      for (const y of [.24, .34, .44]) { tube(r.trunk, strap, .0095, [at(-.72, y + .035), at(-.3, y), at(.3, y), at(.72, y + .035)]); bit(r.trunk, buckle, at(.16, y, .06), [.032, .03, .01]); }
      f.name = 'Winter Soldier'; return f;
    },
    // Sam. From: his own head and skin of 'falcon' (core/characters.js, his suit as Captain America, 2021), without the hood and the
    // goggles, on the kit's body in a T-shirt. Neither that suit nor its wings are in this moment.
    // Changed: grey T-shirt with short sleeves, bare arms, dark trousers and boots, a small beard.
    // Still differs: the film's trousers have knee pads, straps and pockets; the beard is a goatee without the line along the jaw.
    sam2014({ lod = 0 } = {}) {
      const f = CH.figure(aside(), 'civilian', 5, 2, { lod, build: 'heroic', outfit: 'casual', hair: 'crew', beard: '', hands: 'open', scale: 1.79 / 1.85 }), b = CIVILWAR.falcon(aside(), 5, 2, { lod, hood: false, hands: 'open', beard: 'goatee' }), r = f.rig;
      for (const o of [...b.rig.parts.goggles, ...b.rig.parts.hood]) o.removeFromParent(); swap(r.head, b.rig.head);
      let bare; each(r.head, (o, c, D) => { if (D.NYC_SKIN) bare ??= o.material; });
      CIVILWAR.dye(f, { ...Object.fromEntries(['#d6956e', '#704634', '#bf805d', '#e7b990'].map(c => [c, '#774835'])), '#161922': '#4d5258', '#e4e0d8': '#4d5258', '#3d5577': '#17191e', '#15171c': '#101114' });
      // the shirt's sleeves stop above the elbow: under them the arms are laid as skin, not as cloth
      const L = r.laid, tee = L.find(p => p.k === 'torso').m.material, wear = (p, m) => { p.m.material = p.m.userData.kit = m; }; r.spec = { ...r.spec, armForm: 'armSkin', sleeve: { fold: 0 } };
      for (const i of [0, 1]) { for (const p of L) if (p.i === i && /upper|fore/.test(p.k)) { p.skin = true; wear(p, bare); } const cap = L.find(p => p.k === 'cap' && p.i === i) || { m: new T.Mesh(new T.BufferGeometry()), k: 'cap', i }; if (!cap.m.parent) { cap.m.castShadow = cap.m.receiveShadow = true; r.arms[i].upper.add(cap.m); L.push(cap); } Object.assign(cap, { s1: .52, off: .014 }); wear(cap, tee); }
      f.name = 'Sam Wilson'; return f;
    },
  };

  const legs = (f, L) => L.forEach(([hip, splay, knee, foot], i) => { f.rig.legs[i].rotation.set(hip, 0, splay); f.rig.knees[i].rotation.x = knee; f.rig.feet[i].rotation.x = foot; });
  const LEAP = [Math.sin(33 * RAD) * (RO + 2.3), 126.6, Math.cos(33 * RAD) * (RO + 2.3)];   // where Sam's feet are, a stride out of the window
  // Who is where. Steve and Bucky: "I'm not gonna fight you", the shield just let go. Sam: a stride out of the window.
  const slots = {
    steve: { on: 'bay', x: -.82, z: -1.2, ry: -.1, figure: people.steve2014, pose: f => { const r = f.rig; r.trunk.rotation.set(.04, -.1, 0); r.head.rotation.set(.04, .12, 0); r.arms[0].reach(-.52, .1, .24, -1, -.3, -.8); r.arms[1].reach(.33, -.07, .04, .6, -.1, -1); legs(f, [[-.12, -.07, .1, 0], [.12, .09, .06, 0]]); } },
    winterSoldier: { on: 'bay', x: -.66, z: 1.2, ry: PI + .12, figure: people.winterSoldier2014, pose: f => { const r = f.rig; r.trunk.rotation.set(.2, .26, 0); r.head.rotation.set(-.14, -.22, 0); r.arms[1].reach(.42, .06, .24, 1, -.2, -.8); r.arms[0].reach(-.38, .03, .2, -1, -.1, -1); legs(f, [[.26, -.12, .16, 0], [-.42, .12, .4, 0]]); } },
    sam: { on: 'tower', x: LEAP[0], y: LEAP[1], z: LEAP[2], ry: 27 * RAD, figure: people.sam2014, pose: f => { const r = f.rig; f.rotation.x = .3; f.rotation.z = -.07; r.trunk.rotation.set(.14, .2, 0); r.head.rotation.set(-.1, -.1, 0); r.arms[0].reach(-.62, .62, .2, -1, -.6, -.6); r.arms[1].reach(.58, .34, .34, 1, -.5, -.6); legs(f, [[-1.15, -.14, 1.05, .25], [.42, .12, .75, .5]]); } },
  };

  // A posed figure as one mesh for each of its materials.
  function join(on, f) {
    on.updateWorldMatrix(true, true); const inv = on.matrixWorld.clone().invert(), by = new Map(), v = V(), out = [];
    f.traverseVisible(m => {
      if (!m.isMesh || !m.geometry.attributes.position?.count) return; if (!by.has(m.material)) by.set(m.material, { cast: false, d: [[], [], [], []] });
      const b = by.get(m.material), g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, M = inv.clone().multiply(m.matrixWorld), NM = new T.Matrix3().getNormalMatrix(M), flip = M.determinant() < 0, { position: p, normal: q, uv: u, color: c } = g.attributes; b.cast ||= m.castShadow;
      for (let i = 0; i < p.count; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; v.fromBufferAttribute(p, j).applyMatrix4(M); b.d[0].push(v.x, v.y, v.z); v.fromBufferAttribute(q, j).applyMatrix3(NM).normalize(); b.d[1].push(v.x, v.y, v.z); b.d[2].push(u ? u.getX(j) : 0, u ? u.getY(j) : 0); c ? b.d[3].push(c.getX(j), c.getY(j), c.getZ(j)) : b.d[3].push(1, 1, 1); }
    });
    for (const [m, b] of by) { const g = new T.BufferGeometry(); ['position', 'normal', 'uv', 'color'].forEach((a, i) => g.setAttribute(a, new T.Float32BufferAttribute(b.d[i], i === 2 ? 2 : 3))); const o = new T.Mesh(g, m); o.name = f.name; o.castShadow = b.cast; o.receiveShadow = true; o.userData.keep = true; if (m.transparent) o.renderOrder = 7; on.add(o); out.push(o); }
    f.removeFromParent(); return out;
  }
  // From the scene's own view a figure is a few pixels tall: one mesh, its colours in the vertices, its points drawn to a grid of 4 cm and
  // the triangles that vanish by it left out.
  function plain(on, L) {
    const d = [[], [], []]; for (const o of L) { const { position: p, normal: n, color: c } = o.geometry.attributes, m = o.material, D = m.defines || {}, k = D.NYC_SKIN ? .665 : D.NYC_HAIR ? .52 : 1, e = m.color; o.removeFromParent(); if (m.transparent) continue; const at = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v / .04) * .04), same = (a, b) => a.every((v, i) => v === b[i]);
      for (let t = 0; t < p.count; t += 3) { const q = [at(t), at(t + 1), at(t + 2)]; if (same(q[0], q[1]) || same(q[1], q[2]) || same(q[2], q[0])) continue; for (let i = t; i < t + 3; i++) { d[0].push(...q[i - t]); d[1].push(n.getX(i), n.getY(i), n.getZ(i)); d[2].push(c.getX(i) * e.r * k, c.getY(i) * e.g * k, c.getZ(i) * e.b * k); } } }
    const g = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach((a, i) => g.setAttribute(a, new T.Float32BufferAttribute(d[i], 3))); const o = new T.Mesh(g, once('plain', () => K.shared(std('#ffffff', .7, 0, { vertexColors: true })))); o.name = L[0]?.name; o.receiveShadow = true; on.add(o);
  }
  // Both feet on a sloping floor, soles along it: the lower foot sets the height, the other leg bends until its foot is up there too.
  // floor: p => height; n: the floor's normal.
  function plant(f, floor, n) {
    const r = f.rig, box = new T.Box3(), v = V(), q = new T.Quaternion(), flat = () => r.feet.forEach(o => { f.updateWorldMatrix(true, true); const z = V(0, 0, 1).transformDirection(o.matrixWorld); z.addScaledVector(n, -z.dot(n)).normalize(); q.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(n, z), n, z)); o.quaternion.copy(o.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q)); });
    const gap = o => { let g = -9; o.traverse(m => { const p = m.isMesh && m.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); g = Math.max(g, floor(v) - v.y); } }); return g; };
    const gaps = () => { flat(); f.updateWorldMatrix(true, true); return r.feet.map(gap); }, base = r.legs.map((l, i) => [l.rotation.x, r.knees[i].rotation.x]), first = gaps(), i = first[0] > first[1] ? 0 : 1; f.position.y += first[1 - i];
    let lo = 0, hi = 1.3; for (let k = 0; k < 12; k++) { const t = (lo + hi) / 2; r.legs[i].rotation.x = base[i][0] - t; r.knees[i].rotation.x = base[i][1] + t * 2; if (gaps()[i] > 0) lo = t; else hi = t; }
    f.position.y -= .006;
  }

  // ------------------------------------------------------------------ surfaces of the two rooms
  const paint = (w, h, draw, srgb = true) => K.shared(tex(cv(w, h, draw), srgb)), mats = M => ({ ...M, ...once('own', () => {
    const vc = (c, r, k, o) => std(c, r, k, { vertexColors: true, ...o }), grime = (g, R, w, h, n, a) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, q = 6 + R() * 60, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, `rgba(${R() < .6 ? '30,28,26' : '110,84,60'},${R() * a})`); k.addColorStop(1, 'rgba(40,36,32,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); } };
    // A painted girder, two metres to a tile along it and its whole width across: two rows of rivets, a worn edge.
    const girder = bump => (g, w, h) => { const R = rng(41); g.fillStyle = bump ? '#808080' : '#b9bfc2'; g.fillRect(0, 0, w, h); if (!bump) { grime(g, R, w, h, 60, .15); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${R() < .5 ? '50,48,46' : '226,230,232'},${R() * .3})`; g.fillRect(R() * w, R() * h, 3 + R() * 26, 1); } } for (const y of [.1, .9]) for (let i = 0; i < 16; i++) { const x = (i + .5) * w / 16; g.fillStyle = bump ? '#303030' : 'rgba(34,34,36,.6)'; g.beginPath(); g.arc(x, h * y + 1.5, 6.5, 0, TAU); g.fill(); g.fillStyle = bump ? '#ffffff' : '#ccd1d4'; g.beginPath(); g.arc(x, h * y, 5, 0, TAU); g.fill(); } g.fillStyle = bump ? '#404040' : 'rgba(40,40,42,.55)'; g.fillRect(0, h * .2, w, 2); g.fillRect(0, h * .8, w, 2); };
    // Deck plate with raised lozenges, a metre to a tile.
    const tread = bump => (g, n) => { const R = rng(9); g.fillStyle = bump ? '#707070' : '#6d7276'; g.fillRect(0, 0, n, n); if (!bump) grime(g, R, n, n, 70, .4); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { g.save(); g.translate((i + .5) * n / 16, (j + .5) * n / 16); g.rotate((i + j) % 2 ? .78 : -.78); g.fillStyle = bump ? '#ffffff' : 'rgba(178,184,188,.8)'; g.beginPath(); g.ellipse(0, 0, n / 44, n / 130, 0, 0, TAU); g.fill(); g.restore(); } };
    // A pane starred by blows: long cracks out of each, rings between them.
    const star = (g, n) => { const R = rng(77); g.clearRect(0, 0, n, n); for (const [x, y, k] of [[.36, .42, 1], [.72, .7, .6]]) { const S = 15 + (R() * 6 | 0), A = Array.from({ length: S }, (_, i) => (i + R() * .7) / S * TAU); for (const a of A) { let px = x * n, py = y * n, b = a; g.lineWidth = 2.4; for (let l = 0; l < n * k * (.3 + R() * .6); l += 16) { b += (R() - .5) * .28; const qx = px + Math.cos(b) * 16, qy = py + Math.sin(b) * 16; g.strokeStyle = `rgba(240,250,252,${.95 - l / n * .7})`; g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); px = qx; py = qy; g.lineWidth = Math.max(.7, g.lineWidth * .94); } } for (let r = 14; r < 150 * k; r *= 1.55) { g.strokeStyle = `rgba(235,247,250,${.8 - r / 260})`; g.lineWidth = 1.3; g.beginPath(); A.forEach((a, i) => { const q = r * (.8 + R() * .4), X = x * n + Math.cos(a) * q, Y = y * n + Math.sin(a) * q; if (R() < .22 || !i) g.moveTo(X, Y); else g.lineTo(X, Y); }); g.stroke(); } const w = g.createRadialGradient(x * n, y * n, 0, x * n, y * n, 34 * k); w.addColorStop(0, 'rgba(245,252,253,.9)'); w.addColorStop(1, 'rgba(245,252,253,0)'); g.fillStyle = w; g.fillRect(0, 0, n, n); } };
    const hazard = (g, w, h) => { const R = rng(3); g.fillStyle = '#c49a1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#17171a'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo((i + .5) * w / 4, 0); g.lineTo((i + 1) * w / 4, h); g.lineTo((i + .5) * w / 4, h); g.fill(); } grime(g, R, w, h, 30, .6); };
    // Stone tiles a metre and a half wide, polished; wall panels with a fine joint.
    const tiles = (g, n) => { const R = rng(21); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 78 + R() * 16 | 0; g.fillStyle = `rgb(${v},${v + 6},${v + 13})`; g.fillRect(i * n / 4, j * n / 4, n / 4, n / 4); } grime(g, R, n, n, 60, .16); g.fillStyle = 'rgba(28,32,38,.9)'; for (let i = 0; i < 4; i++) { g.fillRect(i * n / 4, 0, 2, n); g.fillRect(0, i * n / 4, n, 2); } };
    const deskTop = (g, n) => { const R = rng(4); g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(40,44,50,.7)'; for (let i = 5; i < 30; i++) if (i % 7) g.fillRect(n * .12, i * n / 34, n * (.3 + R() * .46), n / 90); g.fillStyle = '#2a3a55'; g.fillRect(n * .12, n * .06, n * .3, n * .035); };
    const t = (w, h, d, rx, ry, s = true) => { const q = paint(w, h, d, s); q.repeat.set(rx, ry); return q; };
    return {
      girder: vc('#c2c7ca', .58, .25, { map: t(512, 128, girder(0), .5, 1), bumpMap: t(512, 128, girder(1), .5, 1, false), bumpScale: .012 }), tread: vc('#a9aeb1', .62, .45, { map: t(512, 512, tread(0), 1, 1), bumpMap: t(512, 512, tread(1), 1, 1, false), bumpScale: .01 }), hazard: vc('#ffffff', .7, .1, { map: t(256, 64, hazard, .8, 1) }),
      pane: std('#a9c4cc', .05, 0, { transparent: true, opacity: .17, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.7 }), starred: std('#f2fbfd', .3, 0, { transparent: true, opacity: .95, side: T.DoubleSide, depthWrite: false, map: paint(512, 512, star) }), edge: std('#9fd0c8', .18, 0, { side: T.DoubleSide, emissive: C('#2b4a48'), emissiveIntensity: .35 }),
      shard: std('#a9c6cb', .06, .05, { transparent: true, opacity: .34, side: T.DoubleSide, envMapIntensity: 2 }), blue: std('#000000', 1, 0, { emissive: C('#4db4ff'), emissiveIntensity: 2.6 }), strip: std('#000000', 1, 0, { emissive: C('#e8f3ff'), emissiveIntensity: 2.2 }),
      floor: vc('#ffffff', .16, .05, { map: t(1024, 1024, tiles, 1 / 6, 1 / 6), envMapIntensity: 1.2 }), panel: vc('#b9bcbe', .82), oak: vc('#4b4640', .5), leather: vc('#1b1c1f', .55), sheet: std('#f4f4f1', .85, 0, { side: T.DoubleSide, map: paint(128, 128, deskTop) }), grit: std('#ffffff', .96, 0, { flatShading: false }),
    };
  }) });
  // A girder from a to b: w wide along `flat`, h deep.
  const beam = (P, m, a, b, w, h, up = [0, 1, 0], tint = 1) => {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); d.divideScalar(L); const s = V().crossVectors(d, V(...up)).normalize(), u = V().crossVectors(s, d), at = (o, i, j) => o.clone().addScaledVector(s, i * w / 2).addScaledVector(u, j * h / 2).toArray(), c = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    c.forEach((p, i) => { const q = c[(i + 1) % 4]; P.quad(m, [at(A, ...p), at(A, ...q), at(B, ...q), at(B, ...p)], tint * (i === 2 ? .8 : 1), [[0, 0], [0, 1], [L, 1], [L, 0]]); }); P.quad(m, c.map(p => at(B, ...p)), tint, [[0, 0], [.2, 0], [.2, 1], [0, 1]]); P.quad(m, [...c].reverse().map(p => at(A, ...p)), tint, [[0, 0], [.2, 0], [.2, 1], [0, 1]]);
  };
  // Glass in a frame of three or four corners. how: whole; starred; gone: only the teeth left in the frame.
  const glaze = (P, R, Q, how = 'whole') => {
    const n = Q.length, c = Q.reduce((s, p) => s.map((v, i) => v + p[i] / n), [0, 0, 0]), flat = (m, L, U) => { for (let i = 1; i + 1 < L.length; i++) P.tri(m, [L[0], L[i], L[i + 1]], U ? [U[0], U[i], U[i + 1]] : [[0, 0], [1, 0], [1, 1]]); };
    if (how !== 'gone') { flat('pane', Q); if (how === 'starred') flat('starred', Q.map(p => p.map((v, i) => v + (c[i] - v) * .01)), [[0, 0], [1, 0], [1, 1], [0, 1]]); return; }
    Q.forEach((p, i) => { const q = Q[(i + 1) % n], L = Math.hypot(...p.map((v, k) => v - q[k])), m = Math.max(3, Math.round(L / .24)); let was = null; for (let k = 0; k <= m; k++) { const u = Math.min(1, Math.max(0, (k + (k && k < m ? (R() - .5) * .7 : 0)) / m)), at = p.map((v, e) => lerp(v, q[e], u)), deep = (R() < .22 ? .3 + R() * .22 : .03 + R() * .15) * Math.min(1, 1.6 / Math.max(.8, L / 2)), tip = at.map((v, e) => v + (c[e] - v) * deep); if (was) { P.quad('pane', [was[0], at, tip, was[1]]); const thick = tip.map((v, e) => v + (c[e] - v) * .012), t0 = was[1].map((v, e) => v + (c[e] - v) * .012); P.quad('edge', [was[1], tip, thick, t0]); } was = [at, tip]; } });
  };
  const lay = (P, parent, M, name, near) => { for (const o of P.into(parent, M, name)) { const m = o.material; o.castShadow &&= near;   // from the scene's own view both stand in the shade of what they are part of
    if (m.transparent) { o.castShadow = o.receiveShadow = false; o.renderOrder = 5; o.userData.noContact = true; } } };
  // Many small pieces of one shape: f(i) gives { p, s, q?, c? }
  const E = new T.Euler(), many = (parent, geo, mat, n, f, name) => { if (!n) return null; const o = new T.InstancedMesh(geo, mat, n), M4 = new T.Matrix4(), Q = new T.Quaternion(); for (let i = 0; i < n; i++) { const { p, s, r, c } = f(i); o.setMatrixAt(i, M4.compose(V(...p), Q.setFromEuler(E.set(...r)), V(...(s.length ? s : [s, s, s])))); if (c) o.setColorAt(i, C(c)); } o.name = name; o.castShadow = !mat.transparent && n > 40; o.receiveShadow = true; o.frustumCulled = false; o.userData.noContact = true; if (mat.transparent) o.renderOrder = 6; parent.add(o); return o; };
  const splinter = () => once('splinter', () => { const L = [[-.5, -.42], [.62, -.3], [.1, .66], [-.34, .3]], s = new T.Shape(); L.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); return K.shared(new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false })); });
  const lump = near => once('lump' + near, () => { const g = new T.IcosahedronGeometry(1, near ? 2 : 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), k = .62 + noise(v.x * 1.7 + 9, v.y * 1.7 + 9, v.z * 1.7 + 9) * .62 + (noise(v.x * 6 + 20, v.y * 6 + 20, v.z * 6 + 20) - .5) * .16; for (const a of ['x', 'y', 'z']) v[a] = Math.max(-.72, Math.min(.72, v[a])); p.setXYZ(i, v.x * k, v.y * k * .8, v.z * k * 1.15); } g.computeVertexNormals(); return K.shared(g); });

  // ------------------------------------------------------------------ the targeting bay, in the ship's own metres
  // Its frame: the middle of the glass floor, y up from the glass. The hull's flat keel is HIGH over it.
  const BAY = [-20, -41.6, 3], HIGH = 9.6, SIDES = 16, RT = 13.7, RM = 12.7, RB = 9.2, MID = 4.3;
  const rim = (r, y, i) => { const a = (i + .5) / SIDES * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  function bay(ship, M, near) {
    const g = new T.Group(), P = new Pile(), R = rng(1945), ring = near ? 24 : 10; g.name = 'Targeting bay'; g.position.set(...BAY); ship.add(g);
    // the collar that joins it to the hull, the three ring girders, the ribs and the crossed bars between them
    P.arc('under', RT - .5, RT + .7, 0, TAU, 8.1, HIGH + 1.4, { step: TAU / 32, ends: false, under: true }); P.arc('steel', RT + .7, RT + 1, 0, TAU, 8.5, 9, { step: TAU / 32, ends: false, under: true });
    for (let i = 0; i < SIDES; i++) {
      const [a, b, c, d, e, f] = [[RT, 8], [RM, MID], [RB, 0]].flatMap(([r, y]) => [rim(r, y, i), rim(r, y, i + 1)]), out = [a[0], .4, a[2]], mid = (p, q) => p.map((v, k) => (v + q[k]) / 2);
      beam(P, 'girder', a, b, .5, .5); beam(P, 'girder', c, d, .42, .42); beam(P, 'girder', e, f, .5, .46); beam(P, 'girder', a, c, .3, .42, out); beam(P, 'girder', c, e, .3, .42, out);
      beam(P, 'girder', c, f, .13, .16, out, .9); beam(P, 'girder', d, e, .13, .16, out, .9);
      const low = [0, 9, 12].includes(i) ? 'gone' : [2, 5, 7, 10, 14].includes(i) ? 'starred' : 'whole'; glaze(P, R, [c, d, f, e], low); const m = mid(a, b), n = mid(c, d); beam(P, 'girder', m, n, .12, .14, out, .9); glaze(P, R, [a, m, n, c], i === 1 || i === 11 ? 'gone' : i % 5 === 3 ? 'starred' : 'whole'); glaze(P, R, [m, b, d, n], i === 8 ? 'gone' : 'whole');
    }
    // the floor: a plated walk across it from end to end, girders under it, glass between
    const wide = z => { const L = Array.from({ length: SIDES + 1 }, (_, i) => rim(RB, 0, i)); let x = 0; for (let i = 0; i < SIDES; i++) { const p = L[i], q = L[i + 1]; if ((p[2] - z) * (q[2] - z) <= 0 && p[2] !== q[2]) x = Math.max(x, Math.abs(lerp(p[0], q[0], (z - p[2]) / (q[2] - p[2])))); } return x; };
    P.box('tread', 0, -.1, 0, 2.5, .1, RB * 2 - .5); for (const s of [-1, 1]) { beam(P, 'girder', [s * 1.25, -.14, -RB + .2], [s * 1.25, -.14, RB - .2], .22, .42); beam(P, 'girder', [s * 4.7, -.12, -wide(4.7)], [s * 4.7, -.12, wide(4.7)], .2, .3); }
    const Z = [-8.7, -6, -3, 0, 3, 6, 8.7]; for (const z of Z.slice(1, -1)) beam(P, 'girder', [-wide(z), -.13, z], [wide(z), -.13, z], .2, .28);
    for (const s of [-1, 1]) for (let i = 0; i + 1 < Z.length; i++) { const z0 = Z[i], z1 = Z[i + 1], w0 = wide(z0), w1 = wide(z1), w = Math.min(w0, w1), how = s < 0 && (i === 2 || i === 3 || i === 1) ? 'gone' : s < 0 && i === 4 || s > 0 && [1, 3].includes(i) ? 'starred' : 'whole'; glaze(P, R, [[s * 1.36, 0, z0], [s * Math.min(4.6, w0), 0, z0], [s * Math.min(4.6, w1), 0, z1], [s * 1.36, 0, z1]], how); if (w > 5) glaze(P, R, [[s * 4.8, 0, z0], [s * w0, 0, z0], [s * w1, 0, z1], [s * 4.8, 0, z1]], s < 0 && i === 2 ? 'gone' : how === 'starred' ? 'whole' : i === 2 ? 'starred' : 'whole'); }
    // the stack that holds the ships' targeting blades: rings of steel about a core, lit from inside, with its pipes
    P.at(5.4, 0, -4.4, .4, () => {
      P.arc('steel', 0, .8, 0, TAU, 0, HIGH, { step: TAU / ring, ends: false, tint: .7 }); for (let i = 0; i < 15; i++) { const y = .2 + i * .63; P.arc(i % 4 === 1 ? 'craft' : 'steel', .7, i % 3 ? 1.02 : 1.2, 0, TAU, y, y + (i % 3 ? .34 : .2), { step: TAU / ring, ends: false, under: true, tint: .7 + R() * .35 }); if (i % 4 === 2) P.arc('blue', .8, .86, 0, TAU, y + .36, y + .46, { step: TAU / ring, ends: false }); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P.rod('steel', [Math.sin(a) * 1.3, .1, Math.cos(a) * 1.3], [Math.sin(a) * 1.3, HIGH, Math.cos(a) * 1.3], .05 + R() * .07, .6 + R() * .4, 8); } P.box('craft', 0, .02, 1.5, 1.4, 1.05, .6, .9); P.box('blue', 0, .84, 1.81, .9, .12, .02); for (let i = 0; i < 6; i++) P.box('steel', -.5 + i * .2, .2, 1.8, .12, .5, .03, .8);
    });
    // the walk round it half way up, on brackets, with rails. A stretch has come down
    const post = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], walk = (a0, a1) => { P.arc('tread', 10.4, 12, a0, a1, MID + .02, MID + .12, { step: 4 * RAD, under: true }); for (const r of [10.4, 12]) P.arc('girder', r - .08, r + .08, a0, a1, MID - .18, MID + .06, { step: 4 * RAD, under: true, tint: .85 }); for (let a = a0; near && a <= a1 + 1e-6; a += (a1 - a0) / Math.round((a1 - a0) * 10.4 / 1.5)) { P.rod('steel', post(10.42, a, MID), post(10.42, a, MID + 1.15), .028, 1, 6); } for (const h of near ? [.45, .8, 1.15] : []) P.arc('steel', 10.4, 10.44 + (h > 1 ? .02 : 0), a0, a1, MID + h - .02, MID + h + .025, { step: 4 * RAD, under: true }); };
    walk(-20 * RAD, 62 * RAD); walk(104 * RAD, 196 * RAD);
    const span = (a, b, f) => { const A = V(...a), B = V(...b), z = B.clone().sub(A), L = z.length(); z.divideScalar(L); const x = V().crossVectors(V(0, 1, 0), z).normalize(), was = P.M; P.M = was.clone().multiply(new T.Matrix4().makeBasis(x, V().crossVectors(z, x), z).setPosition(A)); f(L); P.M = was; };
    span([7, .1, .7], post(11.9, 83 * RAD, MID + .1), L => { P.box('tread', 0, 0, L / 2, 1.5, .1, L); for (const s of [-1, 1]) beam(P, 'girder', [s * .75, 0, 0], [s * .75, 0, L], .14, .22); for (const h of [.45, .8, 1.15]) P.rod('steel', [-.72, h, 1.3], [-.72 + (h > 1 ? .12 : 0), h, L], .025, 1, 6); for (let i = 0; i < 4; i++) P.rod('steel', [-.72, 0, 1.4 + i * 1.5], [-.7, 1.15, 1.4 + i * 1.5], .028, 1, 6); });
    // the black gimballed housings that hang about the walls on rails
    for (const [y, r, from, n] of [[2.2, 9.6, 34, 5], [6.5, 11.9, 40, 5], [6.5, 11.9, 190, 5]]) { P.arc('steel', r - .05, r + .05, from * RAD - .1, (from + n * 21) * RAD, y - .05, y + .05, { step: 4 * RAD, under: true }); for (let i = 0; i < n; i++) { const a = (from + i * 21) * RAD, p = post(r, a, y); if (y < 3 && i === 2) continue; P.ball('craft', ...p, .52, .8, near ? 20 : 6); P.at(p[0], p[1], p[2], a, () => { P.arc('steel', .5, .56, 0, TAU, -.06, .06, { step: TAU / ring, ends: false, under: true, tint: .7 }); P.arc('steel', .16, .3, 0, TAU, .46, .53, { step: TAU / ring, ends: false, tint: .8 }); P.box('craft', 0, .4, 0, .24, .24, .24, .6); }); } }
    // overhead: ribs under the hull, ducts, work lights
    for (let i = -4; i <= 4; i++) { const w = Math.sqrt(Math.max(0, 169 - i * i * 9)); beam(P, 'girder', [i * 3, 8.75, -w], [i * 3, 8.75, w], .3, .7, [0, 1, 0], .62); } for (const [z, r, t] of [[-7.5, .42, .5], [-6.4, .22, .7], [3.6, .5, .45], [7.8, .3, .6]]) P.rod('steel', [-Math.sqrt(169 - z * z), 7.9, z], [Math.sqrt(169 - z * z), 7.9, z], r, t, 12); for (const [x, z] of [[-4.5, -2], [4.5, 1], [-1.5, 6], [1.5, -8]]) { P.box('craft', x, 8.05, z, .34, .2, 2.4); P.box('strip', x, 8.02, z, .22, .04, 2.2); }
    // what has fallen: the truss Bucky was under, its braces, a striped strut, plates and pipes along the walk
    const L0 = [.95, .28, 3.6], L1 = [8.8, MID - .3, 8.6]; for (const s of [-.3, .3]) for (const h of [0, .55]) beam(P, 'girder', [L0[0] + s * .45, L0[1] + h, L0[2] - s], [L1[0] + s * .45, L1[1] + h, L1[2] - s], .13, .13, [0, 1, 0], .8); for (let i = 0; i < 9; i++) { const at = (u, s, h) => [lerp(L0[0], L1[0], u) + s * .45, lerp(L0[1], L1[1], u) + h, lerp(L0[2], L1[2], u) - s]; for (const s of [-.3, .3]) P.rod('girder', at(i / 9, s, i % 2 ? .55 : 0), at((i + 1) / 9, s, i % 2 ? 0 : .55), .035, .8, 6); }
    beam(P, 'hazard', [1.9, .12, -6.2], [4.45, 5.6, -3.55], .2, .2, [1, 0, 0]); beam(P, 'girder', [-.9, .16, 4.4], [1.6, .2, 5.6], .26, .3, [0, 1, 0], .8);
    for (let i = 0; i < 46; i++) { const z = lerp(-7.6, 7.6, R()), x = lerp(-1.15, 1.15, R()); if (Math.abs(z) < 2.3 && Math.abs(x) < .85) continue; P.at(x, .005, z, R() * TAU, () => P.box(['steel', 'craft', 'plate', 'under'][R() * 4 | 0], 0, 0, 0, .05 + R() * R() * .5, .01 + R() * R() * .12, .04 + R() * .16, .6 + R() * .5), 0, (R() - .5) * .3); }
    lay(P, g, M, 'Targeting bay', near);
    // glass: lying on the walk, and falling with the shield through the gap
    many(g, splinter(), M.shard, near ? 210 : 0, i => i < 130 ? { p: [lerp(-1.2, 1.2, R()), .012, lerp(-6, 6, R())], s: [.03 + R() ** 3 * .22, .03 + R() ** 3 * .2, .3], r: [PI / 2, 0, R() * TAU] } : (() => { const u = R(); return { p: [-3 + (R() - .5) * (3 + u), -.3 - u * 7, .1 + (R() - .5) * (5 + u)], s: [.04 + R() ** 3 * .34, .04 + R() ** 3 * .3, .16], r: [R() * 6, R() * 6, R() * 6] }; })(), 'Broken glass');
    many(g, lump(near), M.grit, near ? 60 : 0, i => ({ p: [lerp(-1.2, 1.2, R()), .02, (R() < .5 ? -1 : 1) * lerp(2.2, 7, R())], s: .015 + R() ** 4 * .1, r: [R() * 6, R() * 6, 0], c: ['#3c3e41', '#57595b', '#2a2b2e'][R() * 3 | 0] }), 'Grit');
    // the shield, on its way down to the river
    if (!near) return g; const s = CIVILWAR.cap(aside(), 0, 0, {}).rig.parts.shield[0]; s.position.set(0, 0, 0); s.rotation.set(0, 0, 0); const h = new T.Group(); h.add(s); h.position.set(-1.95, -.2, -.85); h.rotation.set(-.95, -.95, .25, 'YXZ'); g.add(h); join(g, h).forEach(o => { o.name = 'Shield'; });
    return g;
  }

  // ------------------------------------------------------------------ the room on the 41st floor, in the tower's own metres
  // WIN: the window's bearings, floor and ceiling; the wall in front of it is left out by scenes/triskelion.js.
  const WIN = TK.window;
  function room(hq, M, near) {
    const { a0, a1, y0, y1 } = WIN, g = new T.Group(), P = new Pile(), R = rng(41), at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], IN = RI + .6, OUT = RO - .15, s = 2 * RAD, b0 = a0 - s, b1 = a1 + s; g.name = '41st floor'; hq.add(g);
    P.arc('floor', IN, OUT, b0, b1, y0 - .3, y0, { ends: false, step: 1.2 * RAD }); P.arc('panel', IN, OUT, b0, b1, y1, y1 + .25, { ends: false, under: true, step: 1.2 * RAD, tint: .8 });
    P.arc('panel', IN - .2, IN, b0, b1, y0, y1, { ends: false, step: 1.2 * RAD }); for (let i = 1; i < 5; i++) { const a = lerp(b0, b1, i / 5); P.arc('dark', IN, IN + .015, a - .0004, a + .0004, y0, y1, { ends: false }); }
    // the side wall away from the wound stands; the other has been burst in
    { const w = [at(OUT, b0, y0), at(IN, b0, y0), at(IN, b0, y1), at(OUT, b0, y1)]; P.quad('panel', w, .9); P.quad('panel', [w[1], w[0], w[3], w[2]], .9); }
    const n = 12, m = 5, cell = (i, j) => at(lerp(IN, OUT, i / n), b1 + (i && i < n ? (noise(i * 2.3, j * 1.9) - .5) * .012 : 0), lerp(y0, y1, j / m) + (j && j < m ? (noise(i * 1.7, j * 2.9, 4) - .5) * .5 : 0)), hole = (i, j) => Math.hypot((i + .5 - 7.4) / 4.4, (j + .5 - 2) / 2.7) < .8 + noise(i * .8, j * .9, 8) * .4;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { if (hole(i, j)) continue; const q = [cell(i, j), cell(i + 1, j), cell(i + 1, j + 1), cell(i, j + 1)]; P.quad('panel', q, .85); P.quad('torn', [...q].reverse(), .7); const lip = (p, e) => { const o = v => { const r = Math.hypot(v[0], v[2]), a = Math.atan2(v[0], v[2]) + .007; return at(r, a, v[1]); }; P.quad('torn', [p, e, o(e), o(p)], .75); P.quad('torn', [o(p), o(e), e, p], .75); }; if (i + 1 < n && hole(i + 1, j)) lip(q[1], q[2]); if (i && hole(i - 1, j)) lip(q[3], q[0]); if (j + 1 < m && hole(i, j + 1)) lip(q[2], q[3]); if (j && hole(i, j - 1)) lip(q[0], q[1]); }
    for (let i = 0; i < 26; i++) { const r = lerp(IN + 3, OUT - .6, R()), y = lerp(y0 + .1, y1 - .4, R()), l = .3 + R() * .8; if (Math.hypot((r - IN) / (OUT - IN) - .62, (y - y0) / (y1 - y0) - .45) < .22) continue; const p = at(r, b1, y), t = b1 - l / r; P.rod('steel', p, at(r + (R() - .5) * .4, t, y - R() * .5), .012, .5, 4); }
    // the window: a frame round it, two posts, glass in the panes that still have some; the louvres in front are torn off
    const half = (a1 - a0) / 3; for (let i = 0; i < 4; i++) { const a = a0 + half * i, p = at(RO - .05, a, y0), q = at(RO - .05, a, y1); beam(P, 'panel', p, q, .16, .3, [Math.sin(a), 0, Math.cos(a)], .75); }
    for (const y of [y0 + .04, y1 - .04]) P.arc('panel', RO - .2, RO + .1, a0, a1, y - .06, y + .06, { ends: false, under: true, step: 1.2 * RAD, tint: .7 });
    ['starred', 'gone', 'gone'].forEach((how, i) => glaze(P, R, [at(RO - .05, a0 + half * i + .0015, y0 + .1), at(RO - .05, a0 + half * (i + 1) - .0015, y0 + .1), at(RO - .05, a0 + half * (i + 1) - .0015, y1 - .1), at(RO - .05, a0 + half * i + .0015, y1 - .1)], how));
    for (const [a, d] of [[a0 - .006, 1], [a1 + .004, -1]]) for (let i = 0; i < 5; i++) { const p = at(RO + .15 + i * .14, a, 128 + (R() - .5) * .3); P.rod('steel', p, at(RO + .15 + i * .14 + (R() - .5) * .1, a + d * (.2 + R() * .5) / RO, p[1] - R() * .35), .014, .5, 5); }   // what is left of the louvre: its bars
    // what was in it, thrown toward the glass: a long table, chairs, screens; ceiling panels hanging, lights still on
    const desk = (r, a, y, ry, rx, rz) => P.at(...at(r, a, y), ry, () => { P.box('oak', 0, .7, 0, 2.6, .07, 1.1); for (const u of [-1.1, 1.1]) P.box('steel', u, 0, 0, .06, .7, .9, .8); P.box('steel', 0, .62, 0, 2.2, .05, .06, .8); }, rx, rz), chair = (r, a, y, ry, rx, rz) => P.at(...at(r, a, y), ry, () => { P.box('leather', 0, .44, 0, .5, .09, .5); P.box('leather', 0, .55, -.24, .48, .62, .07); P.rod('steel', [0, .1, 0], [0, .44, 0], .03, 1, 8); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU; P.rod('steel', [0, .1, 0], [Math.sin(t) * .3, .04, Math.cos(t) * .3], .02, 1, 5); } }, rx, rz);
    const mid = (a0 + a1) / 2; desk(51.6, mid + 1.6 * RAD, y0 + .02, 1.2, 0, 0); desk(54, mid + 3.6 * RAD, y0 + .55, .5, .5, -.35); chair(52.7, mid - 2.6 * RAD, y0 + .28, 2.2, 1.35, .2); chair(RO + 1.6, mid + 3.9 * RAD, y0 - .9, 1.1, .9, .8); chair(RO + 4.4, mid + 1.4 * RAD, y0 - 3.4, 2.6, -1.4, .5); chair(53.6, mid - .2 * RAD, y0 + 1.3, .3, -.8, 1);
    for (let i = 0; i < 7; i++) { const a = lerp(b0, b1, (i + .5) / 7), r = 48 + (i * 37 % 6); P.at(...at(r, a, y1 - .04), a, () => { if (i % 3 === 1) P.box('strip', 0, -.02, 0, .16, .03, 2.6); else P.box('panel', 0, -.02, 0, 1.1, .03, 1.1, .7); }, i % 2 ? 0 : .35, i % 3 ? 0 : .25); }
    lay(P, g, M, '41st floor', near);
    // glass, paper and pieces of the wall going out with him
    const clear = p => { const q = V(...p), t = V(LEAP[0], LEAP[1] + .9, LEAP[2]); return !(q.distanceTo(t) < 1.15 || ['sam', 'window'].some(k => { const e = V(...spots[k].p), d = t.clone().sub(e), l = d.length(), u = q.clone().sub(e).dot(d) / l; return u > 0 && u < l && q.clone().sub(e).addScaledVector(d, -u / l).length() < .95 * u / l + .1; })); };
    const thrown = (u, side = R()) => { for (;;) { const p = toss(u, side); if (clear(p)) return p; side = R(); u = Math.min(1, u + .05); } }, toss = (u, side) => { const a = lerp(a0, a1, .3 + side * .7) + (R() - .5) * .05 * u, r = RO - 1.2 + u * 6.5, y = lerp(y0 + .2, y1 - .3, R()) - u * u * 3.4 + (R() - .5) * u; return at(r, a, y); };
    many(g, splinter(), M.shard, near ? 420 : 40, () => ({ p: thrown(R() ** 1.3), s: [.02 + R() ** 4 * .34, .02 + R() ** 4 * .3, .14], r: [R() * 6, R() * 6, R() * 6] }), 'Window glass'); many(g, splinter(), M.shard, near ? 90 : 0, () => ({ p: at(lerp(RO - 3, RO - .3, R()), lerp(a0, a1, R()), y0 + .012), s: [.03 + R() ** 3 * .2, .03 + R() ** 3 * .2, .3], r: [PI / 2, 0, R() * TAU] }), 'Window glass');
    const leaf = once('leaf', () => { const q = new T.PlaneGeometry(.21, .297, 3, 4), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9 + p.getY(i) * 7) * .03); q.computeVertexNormals(); return K.shared(q); }); many(g, leaf, M.sheet, near ? 46 : 26, i => ({ p: i < 14 ? at(lerp(47, 55, R()), lerp(a0, a1, R()), y0 + .02) : thrown(R() * .9), s: 1, r: i < 14 ? [-PI / 2, 0, R() * 6] : [R() * 6, R() * 6, R() * 6] }), 'Papers');
    many(g, lump(near), M.grit, near ? 150 : 14, i => { const inside = i < 80, u = R(); return { p: inside ? at(lerp(47.5, 55.4, R()), b1 - R() ** 1.8 * .14, y0 + (R() < .6 ? .03 : R() * 2.6)) : thrown(u, .55 + R() * .45), s: .025 + R() ** 5 * (inside ? .3 : .17), r: [R() * 6, R() * 6, R() * 6], c: ['#8b867c', '#a19c92', '#6f6a62'][R() * 3 | 0] }; }, 'Broken wall');
    return g;
  }

  // ------------------------------------------------------------------ where to stand
  // Each: its name, the frame it is given in, the eye, what it looks at, the field of view; for an upright screen its own (tall) and how
  // many times as far off the eye is (back).
  const spots = {
    bay: { name: 'In the glass bay', on: 'bay', p: [-4.75, 2.2, .55], t: [-.6, .62, -.02], low: .2, fov: 45, tall: 72, back: 1.5 },   // low: the height it looks at on a wide screen, where the map's strip would hide the shield
    glass: { name: 'Under its broken floor', on: 'bay', p: [-3.6, -1.52, -.05], t: [-.8, .95, -.15], fov: 56, tall: 76, back: 1.4 },
    sam: { name: 'Beside Sam Wilson', on: 'tower', p: [Math.sin(28.6 * RAD) * 61.6, 128, Math.cos(28.6 * RAD) * 61.6], t: [Math.sin(33.2 * RAD) * 58.4, 127.4, Math.cos(33.2 * RAD) * 58.4], fov: 46, tall: 60 },
    window: { name: 'Below the window', on: 'tower', p: [Math.sin(36.4 * RAD) * 63.4, 124.9, Math.cos(36.4 * RAD) * 63.4], t: [Math.sin(33 * RAD) * 57.8, 127.4, Math.cos(33 * RAD) * 57.8], fov: 46, tall: 60 },
  };

  // o: the ship's group, the tower's group, the scene's materials, whether the screen is small
  function stage(S, { ship, hq, M: M0 }) {
    const M = mats(M0), at = TK.spot && spots[TK.spot], b = bay(ship, M, !!at), h = room(hq, M, !!at), frames = { bay: b, tower: hq }, tall = innerWidth < innerHeight * .8, who = {}; S.scene.updateMatrixWorld(true);
    const world = (on, p) => V(...p).applyMatrix4(frames[on].matrixWorld), yaw = on => { const d = V(0, 0, 1).transformDirection(frames[on].matrixWorld); return Math.atan2(d.x, d.z); };
    const inv = b.matrixWorld.clone().invert(), n = V(0, 1, 0).transformDirection(b.matrixWorld), o = world('bay', [0, 0, 0]), floor = p => o.y - ((p.x - o.x) * n.x + (p.z - o.z) * n.z) / n.y;
    const eye = at && world(at.on, at.p.map((v, i) => at.t[i] + (v - at.t[i]) * (tall && at.back || 1))); if (at) TK.cam = { p: eye.toArray(), t: world(at.on, tall || at.low == null ? at.t : [at.t[0], at.low, at.t[2]]).toArray(), fov: tall ? at.tall : at.fov }; else TK.cam = null;
    const view = { cam: TK.cam };
    for (const [name, s] of Object.entries(TK.slots)) {
      if (!s || !s.figure) continue;
      try {
        if (!frames[s.on] || ![s.x, s.z].every(Number.isFinite)) throw new Error("needs on: 'bay' or 'tower', and numbers for x and z");
        const g = new T.Group(), f = s.figure({ lod: at ? 0 : 2 }); if (!f?.isObject3D) throw new Error('figure must return an Object3D'); g.name = name; S.add(g); g.add(f); f.position.copy(world(s.on, [s.x, s.y || 0, s.z])); f.rotation.order = 'YXZ'; if (s.scale) f.scale.multiplyScalar(s.scale); f.rotation.y = yaw(s.on) + (s.ry || 0);
        if (f.rig) { s.pose?.(f); if (s.on === 'bay' && !s.y) { plant(f, floor, n); } at ? CH.fit(S, f, { view }) : CH.settle(f, 2); }   // the two in the bay are far off from the tower, and he from them
        const head = f.rig ? f.rig.head.getWorldPosition(V()) : f.position.clone().add(V(0, 1.8, 0)); if (f.rig) { const L = join(g, f); if (!at) plain(g, L); } who[name] = head; head.ry = f.rotation.y;
      } catch (e) { console.error(`Triskelion slot "${name}": ${e.message}`); }
    }
    // light, for the close views alone: the river's under the bay, the fire's at the window
    if (at) for (const [c, i, r, k, on, p] of [['#cfe2f2', .9, 17, 1.4, 'bay', [-4.5, 1.2, -1]], ['#ffd6b4', .5, 16, 1.5, 'tower', [Math.sin(41 * RAD) * 62.5, 123.5, Math.cos(41 * RAD) * 62.5]]]) { const l = K.lamp('fill', c, i, r, k); l.position.copy(world(on, p)); S.add(l); }
    const sam = world('tower', LEAP); TK.near = (p, name) => { const q = V(...p), e = q.clone().applyMatrix4(inv); return Math.hypot(e.x, e.z) < 15 && e.y > -4 && e.y < 10 || q.distanceTo(sam) < 7 || !!eye && q.distanceTo(eye) < (name === 'Sparks' ? 70 : at.on === 'tower' ? 26 : 14); };
    TK.who = Object.fromEntries(Object.entries(who).map(([k, p]) => [k, { p, ry: p.ry }])); return who;
  }
  // Small dust and smoke of these two places. put(p, size, colour, thickness, heat) is the scene's own.
  function smoke(put, { ship, hq }) {
    const R = rng(616), a = (g, p) => V(...p).applyMatrix4(g.matrixWorld).toArray(), { a1, y0 } = WIN, b = a1 + 2 * RAD;
    for (let i = 0; i < 26; i++) { const u = R(), r = lerp(49, 55, R()), t = b - u * .1; put(a(hq, [Math.sin(t) * r, y0 + .4 + R() * 2.6, Math.cos(t) * r]), .9 + u * 1.6, .5 + R() * .14, .34 * (1 - u * .6), 0); }
    for (let i = 0; i < 16; i++) { const u = R(), r = RO + u * 5, t = lerp(WIN.a0 + .06, a1, R()); put(a(hq, [Math.sin(t) * r, y0 + 2.4 - u * 2 + R(), Math.cos(t) * r]), 1 + u * 2, .55, .16 * (1 - u * .6), 0); }
    for (let i = 0; i < 18; i++) { const u = i / 18, fire = i < 5; put(a(ship, [BAY[0] + 5.98 + (R() - .5) * .5 + u * .6, BAY[1] + 1.1 + u * 5.4, BAY[2] - 3.02 + (R() - .5) * .4]), fire ? .7 : .8 + u * 2, .2 + R() * .12, fire ? .8 : .3 * (1 - u * .6), fire ? .8 - i * .12 : 0); }
  }

  Object.assign(TK, { people, slots, spots, stage, smoke });
})();
