// 616 | People of Thor: The Dark World (2013), adapted from figures the site already has (core/characters.js). Load after core/people*.js.
//
//   CASTDW.malekith(into, x, z, o)   ivory breastplate with a black star, long black coat, plaited white hair, the right half of his face burnt.
//                                    o.mask: true puts on the white mask he wears at the start. o.arms: 'wide' stands him with his arms raised
//   CASTDW.elf(into, x, z, o)        a Dark Elf soldier: bone mask with round black eyes, ivory armour on a dark suit. o.gun: false leaves the
//                                    rifle off. o.stance: 'ready' (across the body), 'aim', 'low'. o.far: true is a light one for a crowd,
//                                    o.fine: true has the finest mask, for a close view
//   CASTDW.kurse(into, x, z, o)      the soldier Algrim after the Kursed stone has changed him: 2.25 m of cracked hide, horns, tusks and shoulder spikes
//   CASTDW.jane(into, x, z, o)       Jane Foster: long brown hair, dark jacket over a dark top, dark trousers
//   CASTDW.selvig(into, x, z, o)     Erik Selvig: grey hair, brown jacket over a shirt, with an instrument in his hands. o.device: false leaves it out
//   CASTDW.rifle()                   their long gun, as an object that points along +z
// o is passed on to CH.figure (pose, phase, y, ry, lod...). Each returns the figure; its rig is the usual one.
// To use a better model, change the one function: every scene asks here.
//
// Drawn from the studio's stills of the three characters together on Svartalfheim and of Malekith on location at Greenwich. Judged, because no
// still shows them: the backs of the armour, the boots and the soles, and the shape of the rifle's stock. Jane's jacket is the one she wears on the
// way to Svartalfheim; what she has on at Greenwich was not found. Selvig's clothes and his instrument are judged. Kurse is known from the waist
// up only: his legs are the plain hide of the rest. No face is a likeness.
window.CASTDW = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, SIDES = [-1, 1], V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, bump = (v, w) => Math.exp(-(v / w) * (v / w));
  const GEO = {}, geo = (k, f) => GEO[k] || (GEO[k] = K.shared(f())), MAT = {}, made = (k, f) => MAT[k] || (MAT[k] = K.shared(f()));
  const plain = (c, r = .8, m = 0, o) => made([c, r, m, JSON.stringify(o || 0)].join(), () => K.mat({ color: c, roughness: r, metalness: m, ...o }));
  const dyed = new Map(), dye = (m, c) => { const k = m.uuid + c; if (!dyed.has(k)) { const n = m.clone(); if (m.defines) n.defines = { ...m.defines }; n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; n.color.set(c); dyed.set(k, n); } return dyed.get(k); };
  const hex = m => '#' + m.color.getHexString(), each = (o, f) => o.traverse(m => { if (m.isMesh && m.material?.color) f(m, hex(m.material)); }), wear = (f, map) => { for (const l of f.rig.laid) if (map[l.k]) l.m.material = dye(l.m.material, map[l.k]); };
  const on = (parent, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], paint = (o, map) => each(o, (m, c) => { if (map[c]) m.material = dye(m.material, map[c]); }), skin = c => Object.fromEntries(SKINS.map(s => [s, c]));

  // ---------- what the armour is made of: old ivory, worn at the edges, with fine cut lines; and black hide
  const ivory = (c = '#b8b09e') => made('ivory' + c, () => { const n = 512, R = K.rng(17), draw = (g, bumps) => {
      g.fillStyle = bumps ? '#9a9a9a' : '#e2dccb'; g.fillRect(0, 0, n, n); const line = (a, w) => { g.strokeStyle = bumps ? `rgba(20,20,20,${a})` : `rgba(74,62,48,${a})`; g.lineWidth = w; };
      for (let i = 0; i < 420; i++) { const r = R(), v = R(); g.fillStyle = bumps ? `rgba(${v < .5 ? '60,60,60' : '210,210,210'},.07)` : v < .55 ? `rgba(122,104,78,${.05 + .07 * r})` : `rgba(255,252,240,${.06 + .06 * r})`; g.beginPath(); g.ellipse(R() * n, R() * n, 3 + R() * 40, 2 + R() * 18, R() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 9; i++) { line(.12 + .16 * R(), .7 + R()); const y = i / 9 * n, a = 4 + R() * 7, p = R() * 6; g.beginPath(); for (let x = 0; x <= n; x += 16) g[x ? 'lineTo' : 'moveTo'](x, y + a * Math.sin(x / n * 2 * PI * 2 + p)); g.stroke(); }
      for (let i = 0; i < 60; i++) { line(.12 + .22 * R(), .6 + R() * .8); let x = R() * n, y = R() * n, a = R() * 6; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { a += (R() - .5) * 1.4; g.lineTo(x += Math.cos(a) * 14, y += Math.sin(a) * 14); } g.stroke(); }
    }, t = q => { const x = K.tex(K.cv(n, n, g => draw(g, q)), !q); x.wrapS = x.wrapT = T.RepeatWrapping; return x; }, m = K.mat({ color: c, map: t(false), bumpMap: t(true), bumpScale: .0016, roughness: .52, metalness: .12, side: T.DoubleSide }); m.name = 'ivory armour'; return m; });
  const hide = () => plain('#232428', .55, .1), cloth = () => plain('#1b1c20', .9, 0, { side: T.DoubleSide }), black = () => plain('#040405', .3, .2), iron = () => plain('#1c1d20', .42, .6);

  // ---------- pieces cut to a body
  // The point of the chest at (x, y), or of the back; off is how far it stands out.
  const lie = (f, x, y, off, back) => { let a = 0, b = PI / 2; for (let i = 0; i < 16; i++) { const c = (a + b) / 2; if (CH.surface(f, back ? PI - c : c, y, off)[0] < Math.abs(x)) a = c; else b = c; } const p = CH.surface(f, back ? PI - a : a, y, off); return [Math.sign(x) * Math.min(Math.abs(x), p[0]), y, p[2]]; };
  // A plate: an outline round a middle, both in metres on the chest, that rises from its edge in a curve. edge(angle) gives [x, y] from the middle.
  function plate(f, key, m, mid, edge, { off = .012, high = .012, back = false, n = 40, rings = 7, ridge } = {}) {
    return on(f.rig.trunk, geo(`plate/${key}/${f.rig.build.key}`, () => {
      const pos = [], uv = [], idx = [], put = (x, y, h) => { pos.push(...lie(f, x, y, off + h, back)); uv.push(x * 4, y * 4); }; put(...mid, high + (ridge ? ridge(...mid) : 0));
      for (let j = 1; j <= rings + 1; j++) { const r = Math.min(1, j / rings); for (let i = 0; i < n; i++) { const e = edge(i / n * 2 * PI), x = mid[0] + e[0] * r, y = mid[1] + e[1] * r; put(x, y, j > rings ? -off + .002 : high * (1 - r ** 5) + (ridge && r < 1 ? ridge(x, y) * (1 - r ** 6) : 0)); } }
      for (let i = 0; i < n; i++) { const q = (i + 1) % n; idx.push(0, 1 + i, 1 + q); for (let j = 0; j < rings; j++) { const a = 1 + j * n; idx.push(a + i, a + n + i, a + q, a + q, a + n + i, a + n + q); } }
      if (back) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }), m);
  }
  // A frame along a limb: -y runs from one joint to the next, L is its length, +x points away from the body on the left side.
  const limb = (f, from, to) => { f.updateMatrixWorld(true); const e = from.worldToLocal(to.getWorldPosition(V())), g = new T.Group(); g.quaternion.setFromUnitVectors(V(0, -1, 0), e.clone().normalize()); from.add(g); g.L = e.length(); return g; };
  // A guard on a limb: from t0 to t1 of its length, turned to `turn`, reaching `half` radians either way; r(t) its distance from the bone; tip: how far its ends come to a point.
  function guard(G, key, m, { t0, t1, r, turn = 0, half = PI, tip = [0, 0], lift = 0, n = 14, rows = 8, thick = .006 }) {
    return on(G, geo('guard/' + key + G.L.toFixed(3), () => {
      const full = half >= PI - .01, pos = [], uv = [], idx = [], ring = n + 1; for (const inside of [0, 1]) for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, w = 1 - u * u, v = j / rows, t = t0 - tip[0] * w + (t1 + tip[1] * w - t0 + tip[0] * w) * v, a = turn + u * half, q = r(clamp(v, 0, 1), u) + lift * w - inside * thick; pos.push(Math.sin(a) * q, -G.L * t, Math.cos(a) * q); uv.push(u * half * .3, t * G.L * 4); }
      const S = ring * (rows + 1), quad = (a, b, c, d) => idx.push(a, b, c, c, b, d); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * ring + i; quad(a, a + ring, a + 1, a + ring + 1); quad(S + a + 1, S + a + ring + 1, S + a, S + a + ring); }
      for (let i = 0; i < n; i++) { quad(S + i, i, S + i + 1, i + 1); const a = rows * ring + i; quad(a, S + a, a + 1, S + a + 1); } if (!full) for (let j = 0; j < rows; j++) { const a = j * ring; quad(a + ring, a, S + a + ring, S + a); quad(a + n, a + n + ring, S + a + n, S + a + n + ring); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }), m);
  }
  // A horn, fin or spike: a tapering tube through points; flat squeezes it across `side`.
  function horn(parent, key, m, P, r, { flat = 1, seg = 14, n = 9, fall = .85, knots = 0 } = {}) {
    return on(parent, geo('horn/' + key, () => {
      const c = new T.CatmullRomCurve3(P.map(p => V(...p))), pos = [], uv = [], idx = []; let N = null; const A = V(), B = V(), X = V();
      for (let j = 0; j <= seg; j++) { const t = j / seg, p = c.getPoint(t), d = c.getTangent(t); if (!N) N = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0); A.copy(N).addScaledVector(d, -N.dot(d)).normalize(); N = A.clone(); B.crossVectors(d, A); const q = r * Math.max(.001, 1 - t ** 1.25 * .999) ** fall * (knots ? (.72 + .4 * Math.abs(Math.sin(t * knots * PI))) * smooth(-.004, .03, t) : 1); for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI; X.copy(p).addScaledVector(A, Math.cos(a) * q).addScaledVector(B, Math.sin(a) * q * flat); pos.push(X.x, X.y, X.z); uv.push(i / n, t * 2); } if (j) for (let i = 0; i < n; i++) { const a = (j - 1) * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }), m);
  }
  // Something worn on the head, cut from the head itself (PEOPLE.shell); places are those of the undistorted head: eyes at y 7.3, x .31, ears at x .7, chin 6.15.
  const cap = (f, face, name, m, field, o = {}) => { const s = f.rig.head.scale.toArray(); return on(f.rig.head, PEOPLE.shell({ recipe: PEOPLE.face(face).r, field, name: 'dw' + name, scale: s, wide: [f.rig.body.scale.x, f.rig.body.scale.z], lod: 1, ...o }), m); };
  // under a mask the head stays as a black hood, and its eyes, brows and lashes go
  const hood = f => each(f.rig.head, (m, c) => { if (SKINS.includes(c) || m.name === 'skin') m.material = hide(); else m.visible = false; });

  // ---------- the white mask: round black eyes, a small nose and mouth, and plates over the skull with dark gaps between them
  const eyeAt = (x, y, z = 1) => Math.hypot(Math.abs(x) - .315, y - 7.3) + (z < .3 ? 1 : 0), neckline = (y, z) => y - (6.2 + .55 * smooth(.5, -.1, z));
  function mask(f, face, { fins = true, far = false, fine = false } = {}) {
    const bone = ivory(), o = { lod: far ? 2 : fine ? 0 : 1 };
    cap(f, face, 'mask' + far + fine, bone, (x, y, z) => {
      const a = Math.abs(x), brow = 7.8 - .3 * smooth(.2, .7, a) + .05 * bump(a, .1), gaps = !fine ? 1 : Math.min(Math.abs(y - brow) + (z < -.1 ? 1 : 0) - .028, y > brow ? Math.abs(a - .23) - .026 : 1, y < brow && y > 6.75 ? Math.hypot(z - .3 - .25 * (7.3 - y) * .4) - .03 : 1);
      return Math.min(neckline(y, z), eyeAt(x, y, z) - .175, gaps); },
      { off: .0065, rim: .004, soft: 5, puff: (x, y, z) => .004 * bump(eyeAt(x, y) - .25, .06) - .0035 * bump(y - 6.76, .025) * bump(x, .2) * smooth(.9, 1.1, z) + .003 * bump(x, .05) * smooth(7.5, 7.8, y), ...o });
    for (const s of SIDES) on(f.rig.head, geo('eye', () => new T.SphereGeometry(1, 14, 9)), black(), [s * .044, .002, .146], [.027, .026, .017]);
    if (fins) for (const s of SIDES) { horn(f.rig.head, 'fin' + s, bone, [[s * .082, -.05, -.01], [s * .118, -.022, -.03], [s * .15, .012, -.05], [s * .163, .058, -.055], [s * .152, .1, -.045]], .026, { flat: .45, seg: far ? 5 : 12, n: far ? 5 : 9 }); horn(f.rig.head, 'fin2' + s, hide(), [[s * .085, .01, -.03], [s * .125, .035, -.06], [s * .15, .085, -.075]], .017, { flat: .5, seg: far ? 4 : 9, n: far ? 5 : 7 }); }
  }
  // the suit under the armour, for all of them
  const suit = f => { wear(f, { torso: '#26282c', upper: '#26282c', fore: '#26282c', seat: '#232428', thigh: '#232428', shin: '#232428', skirt: '#1b1c20' }); for (const h of f.rig.hands) each(h, m => { m.material = hide(); }); };
  // the legs: long plates in front and outside, dark boots to the knee
  function legs(f, { rows = 8 } = {}) { const r = f.rig, bone = ivory(); r.legs.forEach((l, i) => { const s = SIDES[i], U = limb(f, l, r.knees[i]), D = limb(f, r.knees[i], r.feet[i]);
    guard(U, 'thigh' + s, bone, { t0: .14, t1: .8, r: v => .122 - .03 * v, turn: s * .75, half: 1.05, tip: [.05, .1], lift: .008, rows }); guard(D, 'boot' + s, hide(), { t0: .06, t1: 1.02, r: v => .09 - .022 * v + .012 * bump(v - .32, .2), rows, thick: .01 }); guard(D, 'knee' + s, bone, { t0: -.06, t1: .16, r: v => .1 - .004 * v, half: .85, tip: [.06, .1], lift: .01, rows: 5 }); }); }

  // ---------- their gun: a long dark blade of a thing, with a fin that rises behind the muzzle
  function rifle(far) {
    const g = new T.Group(), side = P => { const s = new T.Shape(); P.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); return s; }, slab = (k, P, w, b) => geo('gun' + k + !!far, () => { const q = new T.ExtrudeGeometry(side(P), { depth: w, bevelEnabled: !far, bevelThickness: b, bevelSize: b, bevelSegments: 1, steps: 1 }); q.translate(0, 0, -w / 2); q.rotateY(-PI / 2); return q; });
    on(g, slab('body', [[-.42, -.09], [-.36, .02], [-.2, .035], [.05, .055], [.4, .045], [.86, .012], [.84, -.012], [.42, -.03], [.2, -.045], [.02, -.05], [-.18, -.03], [-.32, -.1]], .034, .008), iron());
    on(g, slab('fin', [[.28, .045], [.44, .1], [.7, .125], [.6, .07], [.62, .03]], .012, .004), hide()); on(g, slab('keel', [[.16, -.04], [.3, -.1], [.58, -.09], [.44, -.055], [.5, -.02]], .014, .004), hide()); on(g, slab('grip', [[-.05, -.04], [-.09, -.15], [-.045, -.155], [0, -.045]], .026, .005), hide());
    return g;
  }
  function arm(f, stance = 'ready', far) {
    const r = f.rig, g = rifle(far); r.trunk.add(g); f.gun = g;
    if (stance === 'aim') { g.position.set(-.08, .5, .22); r.arms[0].reach(-.08, .4, .2, -1, -1, -.4); r.arms[1].reach(.0, .45, .52, 1, -1, -.2); g.rotation.set(0, .06, 0); }
    else if (stance === 'low') { g.position.set(-.05, .16, .22); g.rotation.set(.5, .75, 0); r.arms[0].reach(-.12, .08, .17, -1, -.6, -.6); r.arms[1].reach(.16, .1, .35, 1, -.8, -.4); }
    else { g.position.set(-.03, .27, .23); g.rotation.set(-.2, 1.05, 0); r.arms[0].reach(-.12, .17, .19, -1, -1, -.3); r.arms[1].reach(.2, .32, .32, 1, -1, -.3); }
    return f;
  }

  // ---------- a soldier
  function elf(into, x, z, o = {}) {
    const { gun = true, stance = 'ready', far = false, fine = false, ...rest } = o, f = CH.figure(into, 'civilian', x, z, { lod: far ? 1 : 0, ...rest, build: 'heroic', outfit: 'longcoat', coat: null, hair: 'bald', beard: '', head: 'darkelf', hands: gun ? 'grip' : 'relaxed' }), r = f.rig, bone = ivory();
    suit(f); hood(f); mask(f, 'darkelf', { far, fine }); for (const l of r.laid) if (l.k === 'skirt') l.m.visible = false; if (gun) arm(f, stance, far); const n = far ? 18 : 40, rings = far ? 3 : 7, rows = far ? 3 : 8;
    // the breast: one plate that dips at the neck, ribbed from a ridge down the middle; two more under it for the belly
    const ribs = (x, y) => .004 * bump(x, .012) + .0034 * Math.sin((y + Math.abs(x) * .55) * 150) * smooth(.02, .05, Math.abs(x));
    plate(f, 'elf1' + far, bone, [0, .42], a => { const s = Math.sin(a), c = Math.cos(a); return [c * .158 * (1 + .1 * Math.max(0, s)) * (s < 0 ? 1 + .18 * s : 1), s > 0 ? s * (.112 + .05 * Math.abs(c)) : s * .15]; }, { off: .012, high: .016, n, rings, ridge: far ? null : ribs });
    plate(f, 'elf2' + far, bone, [0, .235], a => [Math.cos(a) * .118, Math.sin(a) * .055], { off: .01, high: .01, n, rings: far ? 2 : 5, ridge: far ? null : ribs }); plate(f, 'elf3' + far, bone, [0, .13], a => [Math.cos(a) * .1, Math.sin(a) * .052 - .02 * (1 - Math.abs(Math.cos(a)))], { off: .016, high: .01, n, rings: far ? 2 : 5, ridge: far ? null : ribs });
    plate(f, 'elfback' + far, bone, [0, .42], a => { const s = Math.sin(a), c = Math.cos(a); return [c * .15 * (s < 0 ? 1 + .35 * s : 1), s * (s > 0 ? .13 : .2)]; }, { off: .012, high: .012, back: true, n, rings, ridge: far ? null : ribs });
    CH.layer(f, hide(), .0, .1, .024);
    // the arms: three plates one under the other from the shoulder, and a guard on the forearm that stands out at the elbow
    r.arms.forEach((a, i) => { const s = SIDES[i], U = limb(f, a.shoulder, a.elbow), D = limb(f, a.elbow, a.hand);
      guard(U, 'pau' + s + far, bone, { t0: -.2, t1: .3, r: v => .098 + .02 * Math.sin(v * PI), turn: s * PI / 2, half: 1.35, tip: [.17, .06], lift: .016, rows }); guard(U, 'pau2' + s + far, bone, { t0: .26, t1: .52, r: v => .094 + .008 * v, turn: s * PI / 2, half: 1.2, tip: [0, .06], lift: .012, rows: far ? 2 : 5 }); guard(U, 'pau3' + s + far, bone, { t0: .5, t1: .74, r: v => .086 + .008 * v, turn: s * PI / 2, half: 1.1, tip: [0, .07], lift: .01, rows: far ? 2 : 5 });
      guard(D, 'fore' + s + far, bone, { t0: .12, t1: .9, r: v => .077 - .022 * v, turn: s * PI / 2, half: 2.3, tip: [.16, .03], lift: .008, rows }); });
    legs(f, { rows }); return f;
  }

  // ---------- Malekith
  function malekith(into, x, z, o = {}) {
    const { mask: on1 = false, arms = '', ...rest } = o, f = CH.figure(into, 'civilian', x, z, { lod: 0, scale: 1.005, ...rest, build: 'heroic', outfit: 'longcoat', coat: { len: .86, open: .85, flare: .2 }, hair: 'bald', beard: '', head: 'malekith', hands: arms === 'wide' ? 'open' : 'relaxed' }), r = f.rig, bone = ivory('#c0b8a8'), pale = '#b3a498';
    paint(r.head, skin(pale)); each(r.head, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, '#7d7369'); }); suit(f); if (arms === 'wide') for (let i = 0; i < 2; i++) { const s = SIDES[i]; r.arms[i].reach(s * .55, .86, .1, s, -.5, -.6); }
    if (on1) { hood(f); mask(f, 'malekith', { fins: false, fine: true }); }
    else {
      // plaited back from the brow: ridges over the skull, and the burnt half of the face
      const hair = (x, y, z) => { const a = Math.abs(x); return Math.max(Math.min(y - 7.86 + .3 * smooth(.3, .62, a) + .06 * bump(a, .12), 1), Math.min(y - 7.0 + .5 * smooth(.1, -.5, z), .22 - z, Math.hypot((z - .42) / .3, (y - 7.12) / .36) - 1)); };
      const under = cap(f, 'malekith', 'scalp', plain('#57514a', .85), hair, { lod: 1, off: .003, rim: 0, soft: 2 }), wool = made('plaits', () => { const m = K.mat({ color: '#8f897f', roughness: .7 }); m.name = 'white hair'; return m; });
      // each plait runs from the hairline over the skull to the nape: found by looking out from the middle of the head for the scalp
      const lanes = geo('lanes', () => { const ray = new T.Raycaster(), M = new T.Mesh(under.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide })), L = []; for (let i = -7; i <= 7; i++) { const w = i * .195, P = []; for (let q = .1; q < PI * 1.02; q += .16) { ray.set(V(0, -.005, -.02), V(Math.sin(w) * Math.sin(q), Math.cos(w) * Math.sin(q), Math.cos(q))); const h = ray.intersectObject(M)[0]; if (h) P.push(h.point.toArray()); else if (P.length > 2) break; } if (P.length > 3) L.push(P); } const g = new T.BufferGeometry(); g.lanes = L; return g; }).lanes;
      lanes.forEach((P, i) => horn(r.head, 'plait' + i, wool, P, .0098, { seg: P.length * 4, n: 6, fall: .12, knots: P.length * 1.6 }));
      cap(f, 'malekith', 'burn', made('burn', () => { const R = K.rng(5), n = 512, m = K.mat({ map: K.tex(K.cv(n, n, g => { g.fillStyle = '#5b4a43'; g.fillRect(0, 0, n, n); for (let i = 0; i < 500; i++) { g.fillStyle = R() < .5 ? `rgba(28,20,18,${.1 + .2 * R()})` : `rgba(140,112,98,${.06 + .14 * R()})`; g.beginPath(); g.ellipse(R() * n, R() * n, 2 + R() * 16, 1 + R() * 8, R() * 3, 0, 7); g.fill(); } for (let i = 0; i < 110; i++) { g.strokeStyle = `rgba(14,9,8,${.35 + .4 * R()})`; g.lineWidth = .8 + R() * 1.4; let x = R() * n, y = R() * n, a = R() * 6; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { a += (R() - .5) * 1.2; g.lineTo(x += Math.cos(a) * 12, y += Math.sin(a) * 12); } g.stroke(); } }), true), roughness: .7 }); m.name = 'burnt skin'; return m; }),
        (x, y, z) => Math.min(-x - .04 - .07 * Math.sin(y * 13) - .04 * Math.sin(y * 31 + 1), y - 6.45 - .1 * Math.sin(x * 17), z - .1 - .08 * Math.sin(y * 9), Math.hypot(Math.abs(x) - .315, (y - 7.3) * 2.2) + (z < .3 ? 1 : 0) - .125), { lod: 1, off: .0012, rim: 0 });
      for (const s of SIDES) horn(r.head, 'ear' + s, dye(plain('#ffffff', .6), s < 0 ? '#5b4a43' : pale), [[s * .088, -.012, -.03], [s * .1, .022, -.042], [s * .108, .058, -.056]], .017, { flat: .4, seg: 7, n: 7 });
      horn(r.head, 'tail', wool, [[0, .0, -.105], [0, -.06, -.135], [0, -.14, -.135], [.01, -.25, -.145], [.01, -.36, -.15]], .024, { seg: 44, n: 7, fall: .35, knots: 13 });
    }
    // the breast: one broad piece in three lobes, two above and one below, parted by grooves that meet at a black star
    const G0 = [[-PI / 2, .185], [-1.15, .178], [-.8, .158], [-.45, .128], [-.22, .125], [.05, .152], [.4, .176], [.75, .178], [1.05, .165], [1.35, .125], [PI / 2, .092]], reach = a => { const s = Math.asin(Math.sin(a)); let i = 1; while (i < G0.length - 1 && s > G0[i][0]) i++; const [p, q] = [G0[i - 1], G0[i]]; return p[1] + (q[1] - p[1]) * smooth(p[0], q[0], s); };
    plate(f, 'breast', bone, [0, .39], a => { const q = reach(a); return [Math.cos(a) * q, Math.sin(a) * q]; }, { off: .012, high: .02, n: 96, rings: 16, ridge: (x, y) => { const u = Math.abs(x), v = y - .39; return -.013 * bump(u, .009) * smooth(-.01, .02, v) - .013 * bump(v + .02 * smooth(0, .12, u) + .004, .009) + .012 * bump(u - .08, .06) * bump(v - .085, .06) + .01 * bump(u, .08) * bump(v + .1, .06); } });
    plate(f, 'waist', bone, [0, .135], a => [Math.cos(a) * .1 * (1 - .2 * Math.max(0, -Math.sin(a))), Math.sin(a) * .045 - .012 * Math.cos(a) ** 2], { off: .02, high: .012, ridge: (x, y) => .004 * Math.sin(y * 210 + 30 * x * x) });
    plate(f, 'star', black(), [0, .39], a => { const k = a / (PI / 4), d = Math.abs(k - Math.round(k)) * 2, long = Math.round(k) % 2 ? .034 : .062, r = .009 + (long - .009) * (1 - d) ** 2.4; return [Math.cos(a) * r, Math.sin(a) * r]; }, { off: .03, high: .01, n: 96, rings: 3 });
    // the coat: open wide, a deep collar that stands and runs down into the lapels, short wide sleeves; a belt and a strap across
    CH.layer(f, cloth(), .06, .6, .03, { open: .78, rows: 12, flare: .006 }); CH.layer(f, hide(), .17, .205, .018); CH.layer(f, hide(), .0, .095, .03);
    on(r.trunk, geo('lapel' + r.build.key, () => { const pos = [], idx = [], n = 60, w = 5; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, a = Math.abs(u), s = Math.sign(u) || 1, down = smooth(.32, 1, a), ang = PI - a / .4 * (PI - .95), y = a < .4 ? .625 + .012 * Math.cos(a * 4) : .625 - (a - .4) / .6 * .53, th = a < .4 ? ang : .95 - .2 * smooth(.4, .6, a); for (let j = 0; j <= w; j++) { const v = j / w, wide = .075 * (1 - .55 * down), p = CH.surface(f, s * th + s * v * wide * 5.2 * smooth(.3, .5, a), y + (a < .5 ? (1 - v) * .05 * smooth(.55, .3, a) : 0), .035 + .014 * Math.sin(v * PI) + (1 - v) * .012); pos.push(...p); } if (i) for (let j = 0; j < w; j++) { const q = (i - 1) * (w + 1) + j; idx.push(q, q + 1, q + w + 1, q + w + 1, q + 1, q + w + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }), cloth());
    r.arms.forEach((a, i) => { const s = SIDES[i], U = limb(f, a.shoulder, a.elbow), D = limb(f, a.elbow, a.hand); guard(U, 'sleeve' + s, cloth(), { t0: -.24, t1: .84, r: (v, u) => (.03 + .068 * Math.sin(Math.min(1, v / .24) * PI / 2)) + .036 * smooth(.2, 1, v) + .006 * Math.sin(u * 14) * v, rows: 16, n: 28, thick: .004 });
      guard(D, 'mfore' + s, bone, { t0: .1, t1: .92, r: v => .075 - .022 * v, turn: s * PI / 2, half: 2.4, tip: [.1, .05], lift: .006 }); });
    legs(f); return f;
  }

  // ---------- Kurse: the site's biggest human body at 2.25 m, in cracked hide, with the head of a bull
  const stone = (c, big = 1, side = T.FrontSide) => made('stone' + c + big + side, () => { const n = 512, draw = (g, q) => { const R = K.rng(31); g.fillStyle = q ? '#888' : '#d6cabb'; g.fillRect(0, 0, n, n); const P = Array.from({ length: 210 }, () => [R() * n, R() * n, R()]);
      const im = g.getImageData(0, 0, n, n), d = im.data; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 1e9, b = 1e9, w = 0; for (const [u, v, k] of P) { let e = Math.abs(u - x), f = Math.abs(v - y); if (e > n / 2) e = n - e; if (f > n / 2) f = n - f; const l = e * e + f * f; if (l < a) { b = a; a = l; w = k; } else if (l < b) b = l; } const edge = smooth(0, 7, Math.sqrt(b) - Math.sqrt(a)), k = (q ? .15 + .75 * edge : (.66 + .3 * edge) * (.84 + .22 * w)) * (.94 + .1 * (R() - .5)), i = (y * n + x) * 4; d[i] = 235 * k; d[i + 1] = (q ? 235 : 226) * k; d[i + 2] = (q ? 235 : 212) * k; } g.putImageData(im, 0, 0); };
    const t = q => { const x = K.tex(K.cv(n, n, g => draw(g, q)), !q); x.wrapS = x.wrapT = T.RepeatWrapping; x.repeat.set(big, big); return x; }, m = K.mat({ color: c, map: t(false), bumpMap: t(true), bumpScale: .004, roughness: .72, metalness: .06, side }); m.name = 'cracked hide'; return m; });
  function kurse(into, x, z, o = {}) {
    const f = CH.figure(into, 'hulk', x, z, { scale: .84, hands: 'fist', head: 'kurse', ...o }), r = f.rig, H = r.head, rock = stone('#776a5c', 9), plates = stone('#6a5d50', 2), dark = stone('#453d35', 5), bone = ivory('#85785f'), pit = plain('#0b0908', .5);
    each(f, (m, c) => { if (m.parent === H || ['#fefefe', '#1b1412', '#e8dfcf'].includes(c)) m.visible = false; else if (c === '#392745') m.material = dark; else m.material = rock; });
    // the head: a heavy brow, a broad muzzle, and a jaw that carries two tusks
    on(H, geo('bull' + r.body.scale.x.toFixed(3), () => {
      const at = [], s0 = H.scale.toArray(), g = PEOPLE.shell({ recipe: PEOPLE.face('kurse').r, name: 'dwbull', scale: s0, wide: [r.body.scale.x, r.body.scale.z], big: 1.15, lod: 0, off: .008, rim: .006, soft: 3, field: (x, y, z) => Math.min(neckline(y, z), Math.hypot((Math.abs(x) - .3) / 1.5, y - 7.28) + (z < .3 ? 1 : 0) - .075),
        puff: (x, y, z) => { at.push([x, y, z]); const a = Math.abs(x), F = smooth(.3, .8, z); return F * (.026 * bump(y - 7.5, .09) * smooth(.6, .42, a) - .012 * bump(a, .05) * bump(y - 7.5, .1) + .014 * bump(y - 6.7, .2) * bump(a - .42, .12)) + .009 * bump(a, .08) * smooth(7.6, 7.9, y) + .006 * Math.abs(Math.sin(y * 17)) * bump(a - .5, .2); } }).clone(), P = g.attributes.position, k = .115 / s0[2] / r.body.scale.z;
      // the muzzle: the face between the eyes and the chin laid on one broad curve, with nostrils, a heavy lip and a mouth that turns down
      let zc = 0, n = 0; at.forEach(([x, y, z], i) => { if (Math.abs(Math.abs(x) - .45) < .05 && Math.abs(y - 6.95) < .08 && z > .4) { zc += P.getZ(i); n++; } }); zc /= n || 1;
      at.forEach(([x, y, z], i) => { const a = Math.abs(x), w = smooth(.62, .42, a) * smooth(6.25, 6.42, y) * smooth(7.3, 7.12, y) * smooth(.45, .65, z); if (!w) return; const lip = 6.78 - .5 * x * x;
        const t = .36 * (1 - (a / .56) ** 2) + .1 * bump(y - 6.95, .16) - .14 * bump(Math.hypot(a - .15, (y - 6.99) * 1.3), .06) + .05 * bump(y - 7.14, .03) + .06 * bump(y - lip - .09, .06) - .15 * bump(y - lip, .03) + .04 * bump(y - lip + .1, .06); P.setZ(i, P.getZ(i) * (1 - w) + (zc + k * t) * w); });
      g.computeVertexNormals(); return g; }), stone('#776a5c', 3, T.DoubleSide));
    for (const s of SIDES) { on(H, geo('ball', () => new T.SphereGeometry(1, 12, 8)), pit, [s * .034, 0, .07], [.02, .012, .02]);
      horn(H, 'tusk' + s, bone, [[s * .062, -.135, .1], [s * .088, -.15, .155], [s * .108, -.105, .185], [s * .112, -.04, .18]], .026);
      horn(H, 'horn1' + s, bone, [[s * .07, .1, .01], [s * .14, .135, -.01], [s * .235, .15, -.03], [s * .33, .11, -.05]], .046, { flat: .7 }); horn(H, 'horn2' + s, bone, [[s * .09, .045, .02], [s * .16, .05, .0], [s * .255, .035, -.03]], .032, { flat: .7 }); horn(H, 'horn3' + s, bone, [[s * .092, -.005, .02], [s * .16, -.012, .0], [s * .25, -.03, -.02]], .03, { flat: .7 }); }
    // bone that grows over the collar and down the chest; spikes on the shoulders, one of them far larger on his left
    const at = (a, y, off) => CH.surface(f, a, y, off); for (const s of SIDES) { horn(r.trunk, 'rib' + s, bone, [at(s * 2.3, .6, .03), at(s * 1.35, .6, .045), at(s * .7, .555, .045), at(s * .42, .47, .04), at(s * .5, .385, .035), at(s * .58, .3, .03)], .032, { flat: .7, seg: 24 }); horn(r.trunk, 'rib2' + s, bone, [at(s * .7, .55, .03), at(s * .95, .5, .045), at(s * 1.0, .43, .04)], .02, { flat: .7 }); }
    r.arms.forEach((a, i) => { const s = SIDES[i], U = limb(f, a.shoulder, a.elbow); guard(U, 'kpad' + s, plates, { t0: -.3, t1: .42, r: v => .06 + .115 * Math.sin(Math.min(1, v * 1.7) * PI / 2), turn: s * PI / 2, half: 1.7, tip: [.04, .1], lift: .012, n: 18, rows: 10, thick: .012 });
      const R = K.rng(9 + i); for (let k = 0; k < 13; k++) { const t = -.2 + .56 * (k % 5) / 4 + .04 * R(), an = s * PI / 2 + (R() - .5) * 2.6, q = .06 + .115 * Math.sin(clamp((t + .3) / .72 * 1.7, 0, 1) * PI / 2), l = .07 + .06 * R(), d = [Math.sin(an), .55, Math.cos(an)], p = [Math.sin(an) * q * .9, -U.L * t, Math.cos(an) * q * .9]; horn(U, 'spike' + i + k, bone, [p, p.map((v, j) => v + d[j] * l * .5), p.map((v, j) => v + d[j] * l + (j === 1 ? l * .2 : 0))], .02, { seg: 5, n: 6 }); }
      if (s > 0) horn(U, 'great', bone, [[.06, .05, -.02], [.13, .12, -.03], [.16, .24, -.04], [.145, .4, -.05]], .055, { flat: .7 }); });
    // from the knee down he is shod in the same dark hide, over the trousers' torn ends
    r.knees.forEach((k, i) => { const s = SIDES[i], D = limb(f, k, r.feet[i]); guard(D, 'kshin' + s, dark, { t0: .02, t1: 1.04, r: v => .148 - .05 * v + .018 * bump(v - .3, .2), n: 18, thick: .012 }); guard(D, 'kknee' + s, plates, { t0: -.12, t1: .3, r: v => .16 - .01 * v, half: .9, tip: [.1, .14], lift: .02, thick: .012 });
      on(r.feet[i], geo('ball2', () => new T.SphereGeometry(1, 18, 12)), dark, [0, -.04, .1], [.092, .085, .23]); }); return f;
  }

  // ---------- Jane Foster and Erik Selvig
  const locks = (f, c) => each(f, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, c); });
  const r0 = (f, k) => f.rig.laid.find(l => l.k === k).m.material;
  // Their faces, builds and hair are those of Puente Antiguo in 2011 (core/cast2011.js); only the clothes are this film's.
  function jane(into, x, z, o = {}) {
    const f = CH.figure(into, 'civilian', x, z, { lod: 0, scale: .935, ...o, build: 'female', outfit: 'longcoat', coat: { len: .2, open: .16, flare: .05 }, hair: 'long', beard: '', head: 'jane' });
    paint(f, { ...skin('#e2b08e'), '#17171a': '#3a2f28', '#0c0c0e': '#15161a' }); locks(f, '#4a3022'); wear(f, { seat: '#20242c', thigh: '#20242c', shin: '#20242c' }); CH.layer(f, r0(f, 'upper'), -.05, .14, .036, { open: .1 }); return f;
  }
  // o.device: false leaves out the instrument he reads the field with
  function selvig(into, x, z, o = {}) {
    const { device = true, ...rest } = o, f = CH.figure(into, 'civilian', x, z, { lod: 0, scale: 1.03, ...rest, build: 'stocky', outfit: 'uniform', hair: 'short', beard: '', head: 'selvig', hands: device ? 'grip' : 'relaxed' }), r = f.rig, coat = '#5a4c3c';
    for (const a of r.arms) for (const j of [a.shoulder, a.elbow, a.hand]) paint(j, { '#645e48': coat }); paint(f, { ...skin('#dca684'), '#645e48': '#7e8894' }); locks(f, '#8d8272'); wear(f, { seat: '#3b3a3a', thigh: '#3b3a3a', shin: '#3b3a3a' }); const L = r0(f, 'upper'); CH.layer(f, L, .02, .6, .026, { open: .36, rows: 12 });
    const ball = geo('ball', () => new T.SphereGeometry(1, 12, 8)); for (const s of SIDES) { on(r.trunk, ball, L, [s * .178, .495, -.002], [.085, .1, .108]); on(r.trunk, ball, L, [s * .115, .562, -.02], [.085, .042, .072], [0, 0, -s * .42]); }
    on(r.trunk, geo('collar' + r.build.key, () => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => { const a = .5 + (2 * PI - 1) * i / 16; return V(...CH.surface(f, a, .612 - .035 * Math.cos(a), .022)); })), 40, .017, 7)), L);
    if (device) { r.arms[0].reach(-.12, .3, .3, -1, -1, -.2); r.arms[1].reach(.1, .3, .31, 1, -1, -.2); const g = new T.Group(); g.position.set(0, .34, .33); g.rotation.x = -.6; r.trunk.add(g); const box = geo('box', () => new T.BoxGeometry(1, 1, 1)); on(g, box, plain('#2a2d30', .5, .4), [0, 0, 0], [.17, .035, .11]); on(g, box, made('screen', () => K.mat({ color: '#0c1a1c', emissive: '#4fc3a8', emissiveIntensity: .9, roughness: .2 })), [0, .019, .005], [.12, .003, .07]); on(g, geo('aerial', () => new T.CylinderGeometry(.003, .004, .2, 6)), plain('#8f9498', .3, .8), [.07, .1, -.05]); f.device = g; }
    return f;
  }
  return { malekith, elf, kurse, jane, selvig, rifle, arm };
})();
