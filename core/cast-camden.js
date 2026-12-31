// 616 | Who meets in Camden in Eternals (2021): Sersi, Sprite, Dane Whitman, and Kro as he first appears.
//
//   CAMDEN.sersi(into, x, z, o)    her everyday clothes. o.does: 'touch' (low, a palm on the ground), 'cast' (standing, both arms out) or 'stand' (the default)
//   CAMDEN.sprite(into, x, z, o)   school clothes under a long dark coat, and a scarf
//   CAMDEN.dane(into, x, z, o)     o.does: 'back' (half turned, one arm out in front of the others) or 'stand' (the default)
//   CAMDEN.kro(o)                  the beast, before he takes a man's shape: a group in metres, +z forward, the origin on the ground under his chest.
//                                  o.pose: 'caught' (hands and feet in the ground, straining forward; the default) or 'stand'. o.light: a third of the strands.
//                                  userData.sunk: where his limbs meet the ground, for scenes/camden-event.js
//   CAMDEN.slot(name)              the function a slot of scenes/camden-event.js asks for
// o is passed on to CH.figure (pose, ry, y, lod...). The three people return the figure; its rig is the usual one. No face is a likeness.
//
// Seen in stills of the film: Sersi's knitted hat, green parka with its hood down, dark roll-neck and boots, the crouch and the open arms; Sprite's coat, scarf,
// shirt, blue tie and red hair; Dane's brown jacket with its collar up and dark shirt; Kro's strands, their colours, four eyes, gold teeth and claws, the ridge
// on his back and the red mark on his brow. Judged: every size (Kro's from the people near him), what is behind each, Kro's belly and the soles of his feet.
window.CAMDEN = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, max, min, sqrt, hypot } = Math, GEO = {}, MAT = {}, V = (...a) => new T.Vector3(...a), lerp = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const geo = (k, f) => GEO[k] || (GEO[k] = K.shared(f())), both = { side: T.DoubleSide };
  const mat = (c, r = .85, m = 0, o) => { const k = [c, r, m, JSON.stringify(o || 0)].join(); return MAT[k] || (MAT[k] = K.lend(K.mat({ color: c, roughness: r, metalness: m, ...both, ...o }))); };
  const hex = m => '#' + m.color.getHexString(), each = (o, f) => o.traverse(m => { if (m.isMesh && m.material && m.material.color) f(m, hex(m.material)); });
  const dyed = new Map(), dye = (m, c) => { const k = m.uuid + c; if (!dyed.has(k)) { const n = K.lend(K.twin(m)); n.color.set(c); if (!m.defines?.NYC_SKIN && !m.defines?.NYC_HAIR) n.roughness = .93; dyed.set(k, n); } return dyed.get(k); };
  const paint = (o, map) => each(o, (m, c) => { if (map[c]) m.material = dye(m.material, map[c]); }), hairs = (f, c) => each(f, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, c); });
  const on = (parent, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skin = c => Object.fromEntries(SKINS.map(s => [s, c]));
  // a surface by a function of u, v in 0..1, wound outwards from the axis
  const sheet = (nu, nv, f, seam) => { const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; let q = 0; for (let i = 0; i < N.count; i++) q += N.getX(i) * P[3 * i] + N.getZ(i) * P[3 * i + 2]; if (q < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); }
    if (seam) for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, n = V().fromBufferAttribute(N, a).add(V().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } return g; };
  const tube = (pts, r, n = 24, m = 5) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, m), front = a => abs(Math.atan2(sin(a), cos(a)));

  // ---------- poses the engine does not have
  // Both legs bent to put the ankles at given places ([x, y, z], metres of the figure), the hips at height h, the back leaning forward.
  function bend(f, h, lean, feet, knees) {
    const R = f.rig, up = V(); f.updateMatrixWorld(true); const inv = f.matrixWorld.clone().invert(), at = o => o.getWorldPosition(V()).applyMatrix4(inv), L = [0, 1].map(i => ({ p: at(R.legs[i]), k: at(R.knees[i]), a: at(R.feet[i]) })), dy = h - L[0].p.y, s = R.trunk.getWorldScale(V()).y;
    R.trunk.position.y += dy / R.trunk.parent.getWorldScale(up).y; R.trunk.rotation.x = lean;
    for (const i of [0, 1]) { const q = L[i], A = q.k.clone().sub(q.p), B = q.a.clone().sub(q.k), P = q.p.clone().setY(h), to = V(...feet[i]).sub(P), a = A.length(), b = B.length(), d = min(to.length(), (a + b) * .999), n = to.clone().normalize(), c = (a * a + d * d - b * b) / (2 * d), pole = V(...knees[i]); pole.addScaledVector(n, -pole.dot(n)).normalize();
      const K1 = n.clone().multiplyScalar(c).addScaledVector(pole, sqrt(max(0, a * a - c * c))), E = n.clone().multiplyScalar(d).sub(K1), Q = new T.Quaternion().setFromUnitVectors(A.normalize(), K1.normalize()), W = new T.Quaternion().setFromUnitVectors(B.normalize(), E.normalize());
      R.legs[i].parent.position.y += dy / R.legs[i].parent.parent.getWorldScale(up).y; R.legs[i].quaternion.copy(Q); R.knees[i].quaternion.copy(Q.clone().invert().multiply(W)); R.feet[i].quaternion.copy(W.clone().invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(feet[i][3] || 0, (i ? 1 : -1) * .25, 0)))); }
    f.updateMatrixWorld(true); return s;
  }
  // a hand to a place given in the figure's own metres; axis: where its fingers point
  function hand(f, i, p, pole, axis) { const a = f.rig.arms[i], M = f.rig.trunk; f.updateMatrixWorld(true); const q = M.worldToLocal(f.localToWorld(V(...p))), turn = v => { const o = M.worldToLocal(f.localToWorld(V(0, 0, 0))); return M.worldToLocal(f.localToWorld(V(...v))).sub(o).normalize().toArray(); }; a.reach(...q.toArray(), ...turn(pole)); if (axis) a.wrist.axis = turn(axis); a.orient?.(); }

  // ---------- clothes
  // a knitted hat, let out to the skull it goes on: a turned-up band and a crown that sits back a little
  function beanie(f, c, n = 56) {
    const H = CH.skull(f), M = mat(c, .95), brow = a => lerp(.07, -.014, step(.45, 1.75, front(a))), rib = a => .0016 * cos(a * 46), at = (a, y, o) => { const q = H(a, min(y, .125)), l = hypot(q[0], q[2] + .012), k = (l + o) / l; return [q[0] * k, y, (q[2] + .012) * k - .012]; }, G = new T.Group(); G.name = 'hat';
    on(G, sheet(n, 12, (u, v) => { const a = u * 2 * PI, t = v * PI / 2, y0 = brow(a) + .02, y = lerp(y0, .194, sin(t)), k = cos(t) ** .62, q = at(a, y0, .026 + .4 * rib(a)); return [q[0] * k, y - .012 * max(0, -cos(a)) * k * sin(t), (q[2] + .02) * k - .02 - .016 * sin(t)]; }, true), M);
    on(G, sheet(n, 5, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, y = brow(a) + .024 - .024 * cos(b); return at(a, y, .022 + .009 * sin(b) + rib(a)); }, true), M); G.traverse(m => { m.userData.keepSmall = true; }); f.rig.head.add(G); f.helm = G; return G;
  }
  // a hood lying on the back, wide over the shoulders and coming round to the throat
  const hoodDown = (f, m, c = 1) => on(f.rig.trunk, sheet(34, 12, (u, v) => { const a = lerp(.42, 2 * PI - .42, u), w = step(.5, 2.7, front(a)), b = v * 2 * PI, q = CH.surface(f, a, .575, .02 + .034 * w * c), r = .017 + .03 * w * c, l = hypot(q[0], q[2]); return [q[0] * (1 + r * cos(b) / l), .578 + .012 * w + (sin(b) > 0 ? .8 : 1.25 + 1.1 * w * w) * r * sin(b), q[2] * (1 + r * cos(b) / l) - .02 * w * max(0, -sin(b))]; }), m);
  // a flat piece on the body between two angles and two heights
  const patch = (f, m, a0, a1, y0, y1, off, nu = 6, nv = 6) => on(f.rig.trunk, sheet(nu, nv, (u, v) => CH.surface(f, lerp(a0, a1, u), lerp(y0, y1, v), typeof off === 'function' ? off(u, v) : off)), m);
  const hips = (f, m, a0, off = .034, low = -.07, high = .13) => patch(f, m, a0, 2 * PI - a0, low, high, (u, v) => off * (.55 + .45 * step(1, .55, v)), 34, 7), drop = (f, c) => each(f, (m, h) => { if (h === c) m.visible = false; });
  const cord = (f, m, pts, r, off) => on(f.rig.trunk, tube(pts.map(([a, y]) => CH.surface(f, a, y, off)), r, 40), m), boots = (f, c, r = .6) => { for (const q of f.rig.feet) each(q, m => { m.material = mat(c, r); }); };

  // the skirt of a coat on somebody crouching: from the hips over the thighs, and down to the ground behind
  const fall = (f, m) => { f.updateMatrixWorld(true); const w = f.rig.trunk, inv = f.matrixWorld.clone().invert(), k = f.matrixWorld, H = f.rig.legs.map(l => l.getWorldPosition(V()).applyMatrix4(inv)), N = f.rig.knees.map(l => l.getWorldPosition(V()).applyMatrix4(inv)); return on(f, sheet(44, 12, (u, v) => { const a = lerp(.5, 2 * PI - .5, u), top = w.localToWorld(V(...CH.surface(f, a, .03, .03))).applyMatrix4(inv), s = Math.sign(sin(a)) > 0 ? 1 : 0, side = step(2.5, 1.2, front(a)), c = H[s].clone().lerp(N[s], .15 + .6 * v), back = V(top.x * (1.1 + .5 * v), lerp(top.y, .035 + .02 * sin(u * 40), min(1, v * 1.15) ** 1.3), top.z - .1 * sin(v * PI * .6) - .02 * v), lap = V(c.x + (s ? 1 : -1) * .105 * sin(min(PI, v * 2 + .8)), c.y + .1 - .2 * step(.75, 0, front(a) - .5) * v, c.z + .03), p = back.lerp(lap, side * step(0, .25, v)); p.x += .008 * sin(u * 52) * v; return p.toArray(); }), m); };

  // hair that comes out from under a hat close to the head: what stands off at the sides is drawn in. Kept for every level the engine makes.
  const near = new WeakMap(), close = g => { if (!g.attributes.position?.count) return g; if (!near.has(g)) { const c = K.shared(g.clone()), P = c.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), lim = .094 + .034 * step(.02, -.16, y); if (abs(x) > lim) P.setX(i, Math.sign(x) * (lim + (abs(x) - lim) * .22)); } near.set(g, c); near.set(c, c); } return near.get(g); };
  const tuck = f => { for (const l of f.rig.levels) if (l.hair) { const make = l.make; l.make = () => close(make()); l.m.geometry = close(l.m.geometry); } };

  function sersi(into, x, z, o = {}) {
    const { does = 'stand', ...rest } = o, f = CH.figure(into, 'civilian', x, z, { scale: 1.0, lod: 0, hands: 'open', ...rest, pose: 'stand', build: 'female', outfit: 'longcoat', hair: 'wavy', hatted: true, head: 'sersi', coat: { len: .34, open: .5, flare: .16 } }), R = f.rig;
    f.name = 'sersi'; const green = '#424a34', M = () => R.laid.find(l => l.k === 'skirt').m.material;
    paint(f, { '#17171a': green, '#0c0c0e': '#262c42', '#161922': '#24262c', ...skin('#d9a47f') }); hairs(f, '#3a2620'); tuck(f); boots(f, '#26262a');
    // the parka hangs open: its two edges with their storm flap, the cord at the waist, pockets, and the hood lying down
    const cloth = M(), dark = mat('#363d29', .9); for (const s of [-1, 1]) { patch(f, cloth, s * .3, s * .52, -.05, .555, (u, v) => .034 + .004 * sin(u * PI) - .012 * step(.3, 1, v), 5, 16); patch(f, cloth, s * .72, s * 1.32, -.03, .1, (u, v) => .042 + .008 * sin(v * PI), 6, 4); patch(f, dark, s * .7, s * 1.34, .085, .12, .05, 6, 2); } hips(f, cloth, .3);
    cord(f, dark, Array.from({ length: 19 }, (_, i) => { const a = lerp(.4, 2 * PI - .4, i / 18); return [a, .235 + .003 * sin(a * 9)]; }), .0045, .02); hoodDown(f, cloth); beanie(f, '#4b4f59');
    if (does === 'touch') { bend(f, .4, 1.08, [[-.2, .09, -.2, .5], [.24, .09, .16]], [[-.5, -.2, 1], [.7, .1, 1]]); hand(f, 1, [.1, .06, .6], [1, .2, -.3], [-.1, -.45, 1]); R.laid.find(l => l.k === 'skirt').m.visible = false; fall(f, cloth); hand(f, 0, [-.42, .52, .28], [-1, -.2, -.6], [-.3, -.2, 1]); R.head.rotation.x = -.86; }
    else if (does === 'cast') { bend(f, .84, .12, [[-.33, .09, -.14], [.33, .09, .14]], [[-.3, 0, 1], [.3, 0, 1]]); hand(f, 0, [-.66, 1.04, .26], [-.4, -1, -.3], [-1, -.3, .5]); hand(f, 1, [.64, 1.0, .34], [.4, -1, -.3], [1, -.3, .6]); }
    return f;
  }

  // Fair Isle bands, for the scarf
  const isle = () => MAT.isle || (MAT.isle = K.shared(K.tex(K.cv(64, 256, (g, W, H) => { const C = ['#23303a', '#a59b86', '#4c3b34', '#6d7f86', '#c9c0aa', '#2b2a30']; for (let y = 0; y < H; y += 4) { const b = y / 4 | 0, k = b % 16, bg = C[(b / 16 | 0) % 2 ? 0 : 2]; for (let x = 0; x < W; x += 4) { const i = x / 4 % 8, d = abs(i - 4); g.fillStyle = k < 2 ? C[4] : k < 4 ? C[3] : k < 11 ? (abs(k - 7) + d === 3 || abs(k - 7) + d < 2 ? C[1] : bg) : k < 13 ? C[5] : (i + k) % 2 ? C[3] : bg; g.fillRect(x, y, 4, 4); } } }))));
  // Sprite's hair in the stills: thick, a fringe to one side, over the ears and down to the nape. CH.figure takes only the styles it knows, so her figure asks for
  // 'lank' and is given this one while it is made.
  if (window.PEOPLE?.STYLES) PEOPLE.STYLES.sprite ||= { ...PEOPLE.STYLES.lank, line: 'low', part: 0, len: [.125, .1, .07], lift: .4, fall: .4, pile: .017, clump: .5,
    flow: p => { const t = step(.035, .085, p[1]), z = step(.01, .07, p[2]), t2 = t * (p[0] > .055 ? .35 : 1); return [lerp(.1 * Math.sign(p[0]), -lerp(.45, .8, z), t2), lerp(-1, -.1, t2), lerp(-.2, lerp(-.7, .55, z), t2)]; } };
  const grown = (style, make) => { const P = window.PEOPLE, h = P && P.hair; if (!h || !P.STYLES[style]) return make(); P.hair = o => h({ ...o, style }); try { const f = make(); for (const l of f.rig.levels) if (l.hair === 'lank') l.hair = style; return f; } finally { P.hair = h; } };
  // 1.51 m: her hair comes up to Sersi's chin
  function sprite(into, x, z, o = {}) {
    const f = grown('sprite', () => CH.figure(into, 'civilian', x, z, { lod: 0, scale: .83, ...o, build: 'child', outfit: 'tailored', hair: 'lank', beard: '', head: 'sprite', coat: { len: .52, open: .3, flare: .12 } })), R = f.rig; f.name = 'sprite';
    paint(f, { '#323541': '#1f3037', '#e9e7e1': '#c8ced2', '#5a1d24': '#2a5c76', '#161922': '#27292f', ...skin('#e6b596') }); hairs(f, '#c4713a'); boots(f, '#25211f', .45); f.scale.x *= .92; f.scale.z *= .94; R.head.scale.set(R.head.scale.x * 1.09 / .92, R.head.scale.y * 1.09, R.head.scale.z * 1.09 / .94); R.head.position.y -= .022; f.updateMatrixWorld(true);
    // under the strands, so that no scalp shows between them: a close cap of the same red
    { const H = CH.skull(f), low = a => lerp(.092, .004, step(.55, 1.5, front(a))); on(R.head, sheet(32, 9, (u, v) => { const a = u * 2 * PI, y = lerp(low(a), .128, sin(v * PI / 2)), q = H(a, min(y, .125)), l = hypot(q[0], q[2] + .012), k = (l + .0035) / l * sqrt(max(0, 1 - max(0, v - .6) ** 2 / .16)); return [q[0] * k, y + .004 * v, (q[2] + .012) * k - .012]; }, true), mat('#a4582b', .8)).castShadow = false; }
    // the cardigan under the coat, and the scarf: once round the neck, its two ends hanging in front
    const knit = mat('#6a5a50', .95); for (const s of [-1, 1]) patch(f, knit, s * .15, s * .42, .1, .43, .013, 4, 6); hips(f, R.laid.find(l => l.k === 'skirt').m.material, .22, .03, -.05, .12);
    const wool = MAT.wool || (MAT.wool = K.lend(K.mat({ color: '#d8d8d8', roughness: .97, map: isle(), ...both }))), scarf = (g, m) => { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * m[0], U.getY(i) * m[1]); return g; };
    on(R.trunk, scarf(sheet(40, 10, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, w = front(a) / PI, q = CH.surface(f, a, .6, .014), l = hypot(q[0], q[2]), r = .017 + .004 * sin(a * 5); return [q[0] * (1 + r * cos(b) / l), .606 + .02 * w + 1.8 * r * sin(b), q[2] * (1 + r * cos(b) / l)]; }, true), [6, 1]), wool);
    for (const s of [-1, 1]) on(R.trunk, scarf(sheet(6, 22, (u, v) => { const y = lerp(.6, s < 0 ? .06 : .12, v), a = s * lerp(.62, .5, v) + (u - .5) * .36, q = CH.surface(f, a, max(.02, y), .03 + .005 * sin(u * PI) + .006 * sin(v * 9 + s)); return [q[0], y, q[2]]; }), [1, 2.4]), wool);
    return f;
  }

  function dane(into, x, z, o = {}) {
    const { does = 'stand', ...rest } = o, f = CH.figure(into, 'civilian', x, z, { lod: 0, scale: .985, hands: does === 'back' ? 'open' : '', ...rest, build: 'average', outfit: 'tailored', hair: 'messy', beard: 'short', head: 'dane', coat: { len: .07, open: .3, flare: .03 } }), R = f.rig; f.name = 'dane';
    paint(f, { '#323541': '#59462f', '#e9e7e1': '#2a2f42', '#161922': '#2a2c34', ...skin('#d3a07e') }); hairs(f, '#38271f'); boots(f, '#33271e');
    drop(f, '#5a1d24'); const cloth = R.laid.find(l => l.k === 'skirt').m.material, rib = mat('#3e2f20', .95), brass = mat('#6b5a3a', .4, .7);
    // open at the throat; the jacket's zip edges, its four pockets and its collar of corduroy, turned up
    patch(f, mat('#c99574', .6), -.24, .24, .53, .605, (u, v) => .013 - .004 * v, 8, 5); hips(f, cloth, .28, .026, -.045, .12); for (const s of [-1, 1]) { patch(f, cloth, s * .28, s * .4, -.04, .55, (u, v) => .03 - .012 * step(.25, .6, v), 4, 14); patch(f, cloth, s * .62, s * 1.12, .0, .12, (u, v) => .033 + .007 * sin(v * PI), 6, 4); patch(f, cloth, s * .6, s * 1.14, .11, .155, .041, 6, 2); on(R.trunk, geo('stud', () => new T.SphereGeometry(.007, 8, 6)), brass, CH.surface(f, s * .87, .128, .044)); }
    on(R.trunk, sheet(30, 4, (u, v) => { const a = lerp(.52, 2 * PI - .52, u), q = CH.surface(f, a, .6, .016 + .022 * v), k = .058 + .022 * step(.6, 1.7, front(a)); return [q[0], .578 + k * v, q[2]]; }), rib);
    if (does === 'back') { hand(f, 0, [-.44, 1.02, .4], [-.7, -1, -.2], [-.5, .3, 1]); hand(f, 1, [.52, .98, .02], [.7, -.8, -.6], [.8, -.6, .5]); }
    return f;
  }

  // ---------- Kro. Dark cores with strands laid along them, as in the film: they start on his back, run over the shoulders and down into the fingers.
  const LINES = {
    caught: { spine: [[0, 1.02, -1.62], [0, 1.34, -1.2], [0, 1.78, -.5], [0, 2.02, .25], [0, 1.95, .8], [0, 1.78, 1.3]], arm: [[.12, 1.98, -.25], [.42, 2.03, .3], [.72, 1.6, .55], [.86, 1.02, .62], [.8, .42, .95], [.78, -.12, 1.08]], leg: [[.1, 1.5, -.85], [.34, 1.28, -1.2], [.56, .86, -.86], [.56, .5, -1.3], [.55, .14, -1.42], [.55, -.14, -1.32]], head: [[0, 1.66, 1.3], .16], jaw: .3 },
    stand: { spine: [[0, 1.32, -1.6], [0, 1.62, -1.15], [0, 2.05, -.5], [0, 2.3, .2], [0, 2.24, .72], [0, 2.06, 1.2]], arm: [[.12, 2.25, -.25], [.45, 2.3, .28], [.8, 1.8, .4], [.92, 1.15, .32], [.84, .5, .62], [.82, .07, .86]], leg: [[.1, 1.8, -.8], [.34, 1.55, -1.15], [.56, 1.05, -.75], [.52, .58, -1.25], [.5, .16, -1.3], [.5, .05, -1.05]], head: [[0, 1.95, 1.22], .22], jaw: .2 },
  };
  const THICK = { spine: [.02, .3, .4, .52, .46, .3], arm: [.1, .27, .25, .17, .15, .1], leg: [.12, .27, .23, .13, .1, .09] };
  const TONES = [['#2c4443', 5], ['#3f615d', 4], ['#4f3239', 2.6], ['#433850', 2.4], ['#63382f', 1.2], ['#66776f', 2.4], ['#33393c', 3]], GOLD = [.8, .54, .2];
  // One growing mesh with colours: every strand, claw and core goes into it, so that he is few things to draw
  class Skein {
    constructor() { this.p = []; this.c = []; this.i = []; }
    // rows of points round a path, joined; f(s, t) => [centre, across, up, half width, half height], col(s, t) => rgb
    loft(n, m, f, col) { const o = this.p.length / 3; for (let j = 0; j <= n; j++) { const t = j / n, [c, a, b, w, h] = f(t); for (let i = 0; i < m; i++) { const q = i / m * 2 * PI, x = cos(q) * w, y = sin(q) * h; this.p.push(c.x + a.x * x + b.x * y, c.y + a.y * x + b.y * y, c.z + a.z * x + b.z * y); this.c.push(...col(q, t)); } }
      for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = o + j * m + i, b = o + j * m + (i + 1) % m, c = a + m, d = b + m; this.i.push(a, b, c, b, d, c); } }
    geometry() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
  }
  const rgb = c => new T.Color(c).toArray(), knots = (a, t) => { const q = t * (a.length - 1), i = min(a.length - 2, q | 0); return lerp(a[i], a[i + 1], step(0, 1, q - i)); };
  // a path with a frame that does not spin: [point, side, up] at t
  function rail(pts, n = 48) { const c = new T.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), F = c.computeFrenetFrames(n, false), P = Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n)); return t => { const q = min(n - 1e-6, max(0, t * n)), i = q | 0, k = q - i; return [P[i].clone().lerp(P[i + 1], k), F.normals[i].clone().lerp(F.normals[i + 1], k).normalize(), F.binormals[i].clone().lerp(F.binormals[i + 1], k).normalize(), F.tangents[i]]; }; }
  function kro(o = {}) {
    const { pose = 'caught', light = false } = o, D = LINES[pose] || LINES.caught, R = K.rng(1021), G = new T.Group(), S = new Skein(), Core = new Skein(), pal = TONES.flatMap(([c, w]) => Array(w * 2 | 0).fill(rgb(c))), dark = rgb('#1c2526'), k = light ? .34 : 1; G.name = 'kro';
    const core = (at, th, a0 = 0, a1 = 1, wide = 1) => Core.loft(light ? 12 : 22, light ? 8 : 12, t => { const u = lerp(a0, a1, t), [c, a, b] = at(u), r = knots(th, u) * .86; return [c, a, b, r, r * wide]; }, () => dark);
    // a strand: along a rail from t0 to t1 at an angle that drifts; it dives into the body at both ends. gold: how much of its edge is gold
    const strand = (at, th, t0, t1, ang, twist, w, col, gold, lift = 0) => { const n = light ? 8 : 11, ph = R() * 6, wob = .05 + .06 * R(); const P = j => { const u = lerp(t0, t1, j), [c, a, b] = at(u), q = ang + twist * j + wob * sin(j * 9 + ph), e = min(1, min(j, 1 - j) * 6), r = knots(th, u) * lerp(.72, 1.0 + lift * sin(j * PI), e); return [c.addScaledVector(a, cos(q) * r).addScaledVector(b, sin(q) * r), a.multiplyScalar(cos(q)).addScaledVector(b, sin(q)).normalize()]; };
      S.loft(n, light ? 4 : 5, t => { const [c, out] = P(t), d = P(min(1, t + .02))[0].sub(P(max(0, t - .02))[0]).normalize(), s = V().crossVectors(d, out).normalize(), v = w * (.35 + .65 * sin(PI * min(1, max(0, .06 + t * .9))) ** .5); return [c, s, out, v, v * .8]; }, (q, t) => { const g = gold * step(.55, 1, abs(cos(q))) * step(.05, .4, t), s = .75 + .5 * step(-.2, 1, sin(q)); return col.map((v, i) => lerp(v * s, GOLD[i], g)); }); };
    const tone = () => pal[R() * pal.length | 0], side = (pts, s) => pts.map(p => [p[0] * s, p[1], p[2]]);
    // trunk: strands from the neck to the tail end, sweeping down round the ribs
    const spine = rail(D.spine); core(spine, THICK.spine); for (let i = 0; i < 96 * k; i++) { const t0 = .02 + .45 * R(), a = R() * 2 * PI; strand(spine, THICK.spine, t0, min(.99, t0 + .35 + .3 * R()), a, (R() - .5) * 1.1, .02 + .028 * R(), tone(), R() < .16 ? .5 : .04, .06); }
    for (let i = 0; i < 40 * k; i++) { const t0 = .55 + .22 * R(); strand(spine, THICK.spine, t0, min(1, t0 + .3 + .15 * R()), R() * 2 * PI, (R() - .5) * .8, .02 + .024 * R(), tone(), R() < .16 ? .5 : .04, .05); }   // the neck, up to the skull
    const sunk = []; for (const s of [-1, 1]) {
      const arm = rail(side(D.arm, s)), leg = rail(side(D.leg, s)); core(arm, THICK.arm); core(leg, THICK.leg);
      for (let i = 0; i < 46 * k; i++) { const t0 = R() ** 1.6 * .5; strand(arm, THICK.arm, t0, min(1, t0 + .5 + .5 * R()), R() * 2 * PI, (R() - .5) * 1.5, .02 + .024 * R(), tone(), R() < .3 ? .55 : .05, .2 * R()); }
      for (let i = 0; i < 34 * k; i++) { const t0 = R() ** 1.4 * .5; strand(leg, THICK.leg, t0, min(1, t0 + .5 + .5 * R()), R() * 2 * PI, (R() - .5) * 1.4, .018 + .022 * R(), tone(), R() < .22 ? .5 : .04, .12 * R()); }
      // fingers and toes, each ending in a gold claw
      for (const [L, n, len, r] of [[D.arm, 4, .42, .05], [D.leg, 3, .3, .045]]) { const e = L[L.length - 1], X = e[0] * s, y = e[1]; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 1.5 + s * .12, d = V(sin(a), 0, cos(a)), q = rail([[X, y + .1, e[2]], [X + d.x * len * .45, y + .13, e[2] + d.z * len * .45], [X + d.x * len * .8, y + .06, e[2] + d.z * len * .8], [X + d.x * len * 1.15, y - .06, e[2] + d.z * len * 1.15]], 12), c = tone(); S.loft(8, 6, t => { const [p, u, v] = q(t), w = r * (t < .62 ? 1 - .25 * t : .84 * (1 - t) / .38 + .02); return [p, u, v, w, w]; }, (u, t) => t > .6 ? GOLD : c); }
        sunk.push([X, e[2], .24, max(.06, .1 - y)]); }
    }
    // the ridge down his back
    for (let i = 0; i < 17; i++) { const t = .2 + .74 * i / 16, [c] = spine(t), r = knots(THICK.spine, t), h = .1 + .13 * sin(PI * (i + 1) / 18), f = V(0, 0, 1); c.y += r * .9; S.loft(3, 4, v => [c.clone().add(V(0, h * v, -.1 * v * v)), f, V(1, 0, 0), .06 * (1 - v) + .004, .018 * (1 - v) + .002], (q, v) => [.12 + .14 * v, .17 + .13 * v, .15 + .07 * v]); }
    // the loose ones, from the shoulders and the back of the neck, curling with gold at the tips
    for (let i = 0; i < (light ? 9 : 18); i++) { const s = i % 2 ? 1 : -1, t0 = .36 + .5 * R(), [c] = spine(t0), r0 = knots(THICK.spine, t0), a0 = s * (.15 + 1.15 * R()), d = V(sin(a0), cos(a0) * .9, (R() - .5) * .9).normalize(), p = [c.clone().addScaledVector(d, r0 * .7)], w = .024 + .02 * R(), col = tone(), n = 6, l = (.75 + 1.0 * R()) / n; let q = p[0].clone(), v = d.clone(); const sway = V(s * (.1 + .3 * R()), -.32 - .3 * R(), (R() - .45) * .55), curl = (R() - .5) * 1.1, ax = V(R() - .5, R() - .5, R() - .5).normalize();
      for (let j = 0; j < n; j++) { v.addScaledVector(sway, .55).applyAxisAngle(ax, curl * (j > 2 ? 1.2 : .25)).normalize(); q = q.clone().addScaledVector(v, l); p.push(q); }
      const at = rail(p.map(v => v.toArray()), 40); S.loft(light ? 14 : 28, 5, t => { const [v, x, y] = at(t), r = w * (1.15 - .95 * t) + .003; return [v, x, y, r, r]; }, (u, t) => col.map((v, i) => lerp(v * 1.1, GOLD[i], step(.78, .97, t)))); }
    const hide = MAT.kro || (MAT.kro = K.lend(K.mat({ color: '#ffffff', roughness: .4, metalness: .12, vertexColors: true, ...both }))); on(G, S.geometry(), hide).userData.noShadow = true; on(G, Core.geometry(), hide);
    // the head: a short blunt block, heavy over the brows, with a jaw of its own
    const H = new T.Group(); H.position.set(...D.head[0]); H.rotation.x = D.head[1]; G.add(H); const N = light ? .5 : 1, len = .6;
    const noise = (x, y, z) => .5 + .25 * sin(x * 61 + 4 * sin(z * 23)) * sin(z * 53 + y * 40) + .25 * sin(x * 131 + y * 97) * sin(z * 117 + 2), hue = (n, y) => { const v = .55 + .75 * n; return [lerp(.05, .15, y) * v, lerp(.085, .155, y) * v, lerp(.088, .135, y) * v]; };
    const face = (nu, nv, f, c) => { const g = sheet(nu, nv, f, true), P = g.attributes.position, C = []; for (let i = 0; i < P.count; i++) C.push(...c(P.getX(i), P.getY(i), P.getZ(i))); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; }, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), sq = (v, p) => Math.sign(v) * abs(v) ** p;
    const wide = [.25, .33, .35, .335, .3, .27, .245], top = [.27, .35, .37, .37, .35, .32, .29], low = [.26, .22, .1, .03, .0, -.01, -.02];
    // u round it from the crown, v from the neck to the front. Brows stand out over the eyes; ridges run up between them
    const skull = (u, w) => { const v = w < .75 ? w * 1.2 : lerp(.9, 1, (w - .75) / .25), a = u * 2 * PI, x = sin(a), y = cos(a), e = min(v, .9) / .9, end = max(0, v - .9) / .1, k = end < .35 ? sqrt(1 - (end / .35 * .6) ** 2) : .8 * (1 - (end - .35) / .65), W = knots(wide, e) * k, t = y > 0 ? knots(top, e) : knots(low, e), brow = bump(v, .73, .07) * bump(abs(x), .62, .24) * step(.1, .5, y), pit = bump(v, .85, .06) * bump(abs(x), .6, .2) * step(.1, .5, y), cheek = bump(v, .6, .16) * bump(y, .12, .25); let px = sq(x, .78) * W * (1 + .1 * cheek), py = sq(y, .74) * t, pz = -.14 + len * e + .07 * sin(min(1, end / .35) * PI / 2); if (end > 0) py = .13 + (py - .13) * k;
      const ridge = .014 * sin(abs(x) * 24 + 1.5 * sin(v * 14)) * step(.25, .7, y) * step(0, .2, v) * (1 - end) + .007 * sin(v * 70 + 7 * abs(x)) * step(.1, .4, abs(x)) * (1 - end); py += .055 * brow - .03 * pit + ridge + .008 * (noise(px, py, pz) - .5); pz += .05 * brow - .02 * pit; px += sq(x, 1) * .01 * noise(pz, px, py); if (end > 0) { const w = min(1, end * 4) * step(1, .6, end); pz += w * (.012 * sin(px * 62) * step(.24, .06, py) - .055 * bump(abs(px), .055, .022) * bump(py, .165, .02) + .03 * bump(px, 0, .05) * bump(py, .19, .05)); } if (v > .99) { px *= .04; py = .1 + (py - .1) * .04; } return [px, py, pz]; };
    const mark = (x, y, z) => y < .16 ? 0 : max(step(.03, .012, abs(abs(x) - .05 - .07 * step(.1, .32, z))) * step(-.02, .05, z) * step(.42, .34, z), step(.022, .01, abs(x)) * step(.3, .36, z) * step(.52, .46, z));
    on(H, face(72 * N, 48 * N, skull, (x, y, z) => { const c = hue(noise(x, y, z), step(.02, .34, y)), m = .85 * mark(x, y, z), n = .7 + .6 * noise(z, x, y); return [lerp(c[0], .34 * n, m), lerp(c[1], .06 * n, m), lerp(c[2], .045 * n, m)]; }), hide);
    const J = new T.Group(); J.position.set(0, -.04, -.02); J.rotation.x = D.jaw; H.add(J); on(J, face(44 * N, 20 * N, (u, v) => { const shut = v > .99 ? .04 : 1; const a = u * 2 * PI, x = sin(a), y = cos(a), end = max(0, v - .88) / .12, k = sqrt(max(0, 1 - end * end * .98)), W = lerp(.3, .235, v) * lerp(.6, 1, k), h = y > 0 ? .02 * (1 - bump(x, 0, .5)) : lerp(.2, .165, v) * lerp(.55, 1, k); return [sq(x, .75) * W * shut, (sq(y, .75) * h + .06) * shut - .07 + (y < 0 ? .009 * sin(v * 40 + x * 6) + .008 * noise(x, y, v) : 0), -.08 + .54 * min(v, .88) / .88 + .06 * sin(end * PI / 2)]; }, (x, y, z) => y > -.012 ? [.13, .022, .024] : hue(noise(x, y, z), .55)), hide);
    const B = new Skein(), C = new Skein(), tooth = (g, x, y, z, h, r, d) => g.loft(3, 5, t => [V(x, y + d * h * t, z + .02 * t * t), V(1, 0, 0), V(0, 0, 1), r * (1 - t) + .001, r * (1 - t) + .001], () => [.6, .42, .18]);
    // teeth: along the sides and across the front, a longer one near each corner
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const q = i / 8, x = q < .55 ? lerp(.285, .235, q / .55) : lerp(.235, .025, (q - .55) / .45), z = q < .55 ? lerp(.08, .4, q / .55) : lerp(.43, .485, (q - .55) / .45), big = i === 5 ? .045 : 0; tooth(B, s * x, .0, z, .035 + .035 * R() + big, .015, -1); tooth(C, s * (x - .012), -.012, z - .035, .035 + .035 * R() + (i === 6 ? .045 : 0), .014, 1); } on(H, B.geometry(), hide); on(J, C.geometry(), hide);
    // four eyes, two on each side, lit from inside
    const glow = MAT.eye || (MAT.eye = K.lend(K.mat({ color: '#3a1604', roughness: .25, emissive: '#ff8a2a', emissiveIntensity: 2.6 }))), ball = geo('eye', () => new T.SphereGeometry(1, 14, 10)); for (const s of [-1, 1]) for (const [u, v, r] of [[.085, .7, .038], [.15, .658, .031]]) { const [x, y, z] = skull(u, v); on(H, ball, glow, [s * x, y, z], [r * 1.2, r * .62, r], [-.3, s * .6, s * -.4]); }
    G.userData.sunk = sunk; return G;
  }

  // who a slot of the Camden event asks for
  const POSE = { sersi: { does: 'touch' }, dane: { does: 'back' } }, slot = name => ({ S }) => { if (name === 'kro') return kro({ light: !!(window.LOOK && LOOK.state.tier !== 'full') }); const G = new T.Group(), f = CAMDEN[name](Object.assign(G, { up: S && S.up ? S.up.bind(S) : undefined }), 0, 0, POSE[name] || {}); f.position.set(0, 0, 0);
    // Hair would be drawn into the sun's map a second time for a shadow the head already casts. The three stand far enough back for the middle level (heads under 80 px high), and a scene draws what is in view about three times a frame.
    each(f, m => { if (m.material.defines?.NYC_HAIR) m.userData.noShadow = true; }); if (window.LOOK && LOOK.state.tier === 'full') { f.rig.mid = 1; CH.settle(f, 0); } return G; };
  return { sersi, sprite, dane, kro, slot };
})();
