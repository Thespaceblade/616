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
  const dyed = new Map(), dye = (m, c) => { const k = m.uuid + c; if (!dyed.has(k)) { const n = K.lend(K.twin(m)); n.color.set(c); dyed.set(k, n); } return dyed.get(k); };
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
    const H = CH.skull(f), M = mat(c, .95), brow = a => lerp(.072, -.012, step(.5, 2.6, front(a))), rib = a => .0016 * cos(a * 46), at = (a, y, o) => { const q = H(a, min(y, .125)), l = hypot(q[0], q[2] + .012), k = (l + o) / l; return [q[0] * k, y, (q[2] + .012) * k - .012]; }, G = new T.Group(); G.name = 'hat';
    on(G, sheet(n, 12, (u, v) => { const a = u * 2 * PI, t = v * PI / 2, y0 = brow(a) + .02, y = lerp(y0, .186, sin(t)), k = cos(t) ** .62, q = at(a, y0, .02 + .4 * rib(a)); return [q[0] * k, y - .012 * max(0, -cos(a)) * k * sin(t), (q[2] + .02) * k - .02 - .016 * sin(t)]; }, true), M);
    on(G, sheet(n, 5, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, y = brow(a) + .024 - .024 * cos(b); return at(a, y, .017 + .009 * sin(b) + rib(a)); }, true), M); G.traverse(m => { m.userData.keepSmall = true; }); f.rig.head.add(G); f.helm = G; return G;
  }
  // a hood lying on the back, wide over the shoulders and coming round to the throat
  const hoodDown = (f, m, c = 1) => on(f.rig.trunk, sheet(34, 12, (u, v) => { const a = lerp(.42, 2 * PI - .42, u), w = step(.5, 2.7, front(a)), b = v * 2 * PI, q = CH.surface(f, a, .575, .02 + .034 * w * c), r = .017 + .03 * w * c, l = hypot(q[0], q[2]); return [q[0] * (1 + r * cos(b) / l), .578 + .012 * w + (sin(b) > 0 ? .8 : 1.25 + 1.1 * w * w) * r * sin(b), q[2] * (1 + r * cos(b) / l) - .02 * w * max(0, -sin(b))]; }), m);
  // a flat piece on the body between two angles and two heights
  const patch = (f, m, a0, a1, y0, y1, off, nu = 6, nv = 6) => on(f.rig.trunk, sheet(nu, nv, (u, v) => CH.surface(f, lerp(a0, a1, u), lerp(y0, y1, v), typeof off === 'function' ? off(u, v) : off)), m);
  const hips = (f, m, a0, off = .034, low = -.07, high = .13) => patch(f, m, a0, 2 * PI - a0, low, high, (u, v) => off * (.55 + .45 * step(1, .55, v)), 34, 7), drop = (f, c) => each(f, (m, h) => { if (h === c) m.visible = false; });
  const cord = (f, m, pts, r, off) => on(f.rig.trunk, tube(pts.map(([a, y]) => CH.surface(f, a, y, off)), r, 40), m), boots = (f, c, r = .6) => { for (const q of f.rig.feet) each(q, m => { m.material = mat(c, r); }); };

  function sersi(into, x, z, o = {}) {
    const { does = 'stand', ...rest } = o, f = CH.figure(into, 'civilian', x, z, { scale: 1.0, lod: 0, hands: 'open', ...rest, pose: does === 'cast' ? 'fight' : 'stand', build: 'female', outfit: 'longcoat', hair: 'long', hatted: true, head: 'sersi', coat: { len: .34, open: .5, flare: .16 } }), R = f.rig;
    f.name = 'sersi'; const green = '#2f3a20', M = () => R.laid.find(l => l.k === 'skirt').m.material;
    paint(f, { '#17171a': green, '#0c0c0e': '#10131d', '#161922': '#0d0e11', ...skin('#d9a47f') }); hairs(f, '#1c120f'); boots(f, '#0f0f10');
    // the parka hangs open: its two edges with their storm flap, the cord at the waist, pockets, and the hood lying down
    const cloth = M(), dark = mat('#20271a', .8); for (const s of [-1, 1]) { patch(f, cloth, s * .3, s * .52, -.05, .555, (u, v) => .034 + .004 * sin(u * PI) - .012 * step(.3, 1, v), 5, 16); patch(f, cloth, s * .72, s * 1.32, -.03, .1, (u, v) => .042 + .008 * sin(v * PI), 6, 4); patch(f, dark, s * .7, s * 1.34, .085, .12, .05, 6, 2); } hips(f, cloth, .3);
    cord(f, dark, Array.from({ length: 19 }, (_, i) => { const a = lerp(.4, 2 * PI - .4, i / 18); return [a, .235 + .003 * sin(a * 9)]; }), .0045, .02); hoodDown(f, cloth); beanie(f, '#33363d');
    if (does === 'touch') { bend(f, .4, 1.08, [[-.2, .09, -.2, .5], [.24, .09, .16]], [[-.5, -.2, 1], [.7, .1, 1]]); hand(f, 1, [.1, .06, .6], [1, .2, -.3], [-.1, -.45, 1]); hand(f, 0, [-.42, .52, .28], [-1, -.2, -.6], [-.3, -.2, 1]); R.head.rotation.x = -.86; }
    else if (does === 'cast') { hand(f, 0, [-.66, 1.12, .24], [-.4, -1, -.3], [-1, -.3, .5]); hand(f, 1, [.64, 1.08, .3], [.4, -1, -.3], [1, -.3, .6]); }
    return f;
  }

  // Fair Isle bands, for the scarf
  const isle = () => MAT.isle || (MAT.isle = K.shared(K.tex(K.cv(64, 256, (g, W, H) => { const C = ['#23303a', '#a59b86', '#4c3b34', '#6d7f86', '#c9c0aa', '#2b2a30']; for (let y = 0; y < H; y += 4) { const b = y / 4 | 0, k = b % 16, bg = C[(b / 16 | 0) % 2 ? 0 : 2]; for (let x = 0; x < W; x += 4) { const i = x / 4 % 8, d = abs(i - 4); g.fillStyle = k < 2 ? C[4] : k < 4 ? C[3] : k < 11 ? (abs(k - 7) + d === 3 || abs(k - 7) + d < 2 ? C[1] : bg) : k < 13 ? C[5] : (i + k) % 2 ? C[3] : bg; g.fillRect(x, y, 4, 4); } } }))));
  function sprite(into, x, z, o = {}) {
    const f = CH.figure(into, 'civilian', x, z, { lod: 0, scale: .845, ...o, build: 'child', outfit: 'tailored', hair: 'swept', beard: '', head: 'sprite', coat: { len: .52, open: .3, flare: .12 } }), R = f.rig; f.name = 'sprite';
    paint(f, { '#323541': '#131c20', '#e9e7e1': '#a9afb3', '#5a1d24': '#1c4256', '#161922': '#101114', ...skin('#e6b596') }); hairs(f, '#8c4520'); boots(f, '#0f0d0c', .45);
    // the cardigan under the coat, and the scarf: once round the neck, its two ends hanging in front
    const knit = mat('#3a302b', .95); for (const s of [-1, 1]) patch(f, knit, s * .15, s * .42, .1, .43, .013, 4, 6); hips(f, R.laid.find(l => l.k === 'skirt').m.material, .22, .03, -.05, .12);
    const wool = MAT.wool || (MAT.wool = K.lend(K.mat({ color: '#8f8f8f', roughness: .97, map: isle(), ...both }))), scarf = (g, m) => { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * m[0], U.getY(i) * m[1]); return g; };
    on(R.trunk, scarf(sheet(40, 10, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, w = front(a) / PI, q = CH.surface(f, a, .6, .014), l = hypot(q[0], q[2]), r = .017 + .004 * sin(a * 5); return [q[0] * (1 + r * cos(b) / l), .606 + .02 * w + 1.8 * r * sin(b), q[2] * (1 + r * cos(b) / l)]; }, true), [6, 1]), wool);
    for (const s of [-1, 1]) on(R.trunk, scarf(sheet(6, 22, (u, v) => { const y = lerp(.6, s < 0 ? .06 : .12, v), a = s * lerp(.62, .5, v) + (u - .5) * .36, q = CH.surface(f, a, max(.02, y), .03 + .005 * sin(u * PI) + .006 * sin(v * 9 + s)); return [q[0], y, q[2]]; }), [1, 2.4]), wool);
    return f;
  }

  function dane(into, x, z, o = {}) {
    const { does = 'stand', ...rest } = o, f = CH.figure(into, 'civilian', x, z, { lod: 0, scale: .985, hands: does === 'back' ? 'open' : '', ...rest, build: 'average', outfit: 'tailored', hair: 'messy', beard: 'short', head: 'dane', coat: { len: .07, open: .3, flare: .03 } }), R = f.rig; f.name = 'dane';
    paint(f, { '#323541': '#3d2f1e', '#e9e7e1': '#12141c', '#161922': '#121317', ...skin('#d3a07e') }); hairs(f, '#1d1411'); boots(f, '#17110d');
    drop(f, '#5a1d24'); const cloth = R.laid.find(l => l.k === 'skirt').m.material, rib = mat('#2a1d13', .95), brass = mat('#6b5a3a', .4, .7);
    // open at the throat; the jacket's zip edges, its four pockets and its collar of corduroy, turned up
    patch(f, mat('#c99574', .6), -.24, .24, .53, .605, (u, v) => .013 - .004 * v, 8, 5); hips(f, cloth, .28, .026, -.045, .12); for (const s of [-1, 1]) { patch(f, cloth, s * .28, s * .4, -.04, .55, (u, v) => .03 - .012 * step(.25, .6, v), 4, 14); patch(f, cloth, s * .62, s * 1.12, .0, .12, (u, v) => .033 + .007 * sin(v * PI), 6, 4); patch(f, cloth, s * .6, s * 1.14, .11, .155, .041, 6, 2); on(R.trunk, geo('stud', () => new T.SphereGeometry(.007, 8, 6)), brass, CH.surface(f, s * .87, .128, .044)); }
    on(R.trunk, sheet(30, 4, (u, v) => { const a = lerp(.52, 2 * PI - .52, u), q = CH.surface(f, a, .6, .016 + .022 * v), k = .058 + .022 * step(.6, 1.7, front(a)); return [q[0], .578 + k * v, q[2]]; }), rib);
    if (does === 'back') { hand(f, 0, [-.44, 1.02, .4], [-.7, -1, -.2], [-.5, .3, 1]); hand(f, 1, [.52, .98, .02], [.7, -.8, -.6], [.8, -.6, .5]); }
    return f;
  }

  // ---------- Kro. Dark cores with strands laid along them, as in the film: they start on his back, run over the shoulders and down into the fingers.
  const LINES = {
    caught: { spine: [[0, .82, -1.75], [0, 1.3, -1.25], [0, 1.78, -.5], [0, 2.02, .25], [0, 1.9, .82], [0, 1.72, 1.2]], arm: [[.12, 1.98, -.25], [.42, 2.03, .3], [.72, 1.6, .55], [.86, 1.02, .62], [.8, .42, .95], [.78, -.12, 1.08]], leg: [[.1, 1.5, -.85], [.34, 1.28, -1.2], [.56, .86, -.86], [.56, .5, -1.3], [.55, .14, -1.42], [.55, -.14, -1.32]], head: [[0, 1.66, 1.3], .16], jaw: .5 },
    stand: { spine: [[0, 1.15, -1.7], [0, 1.6, -1.2], [0, 2.05, -.5], [0, 2.3, .2], [0, 2.2, .75], [0, 2.02, 1.12]], arm: [[.12, 2.25, -.25], [.45, 2.3, .28], [.8, 1.8, .4], [.92, 1.15, .32], [.84, .5, .62], [.82, .07, .86]], leg: [[.1, 1.8, -.8], [.34, 1.55, -1.15], [.56, 1.05, -.75], [.52, .58, -1.25], [.5, .16, -1.3], [.5, .05, -1.05]], head: [[0, 1.95, 1.22], .22], jaw: .3 },
  };
  const THICK = { spine: [.1, .33, .4, .5, .4, .27], arm: [.1, .27, .25, .17, .15, .1], leg: [.12, .27, .23, .13, .1, .09] };
  const TONES = [['#0f1c1b', 5], ['#1d3230', 4], ['#33191f', 3], ['#241a2c', 2], ['#4a1d1c', 1.3], ['#3b4a45', 1.5]], GOLD = [.62, .4, .13];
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
    const { pose = 'caught', light = false } = o, D = LINES[pose] || LINES.caught, R = K.rng(1021), G = new T.Group(), S = new Skein(), pal = TONES.flatMap(([c, w]) => Array(w * 2 | 0).fill(rgb(c))), dark = rgb('#0b0f10'), k = light ? .34 : 1; G.name = 'kro';
    const core = (at, th, a0 = 0, a1 = 1, wide = 1) => S.loft(light ? 12 : 22, light ? 8 : 12, t => { const u = lerp(a0, a1, t), [c, a, b] = at(u), r = knots(th, u) * .86; return [c, a, b, r, r * wide]; }, () => dark);
    // a strand: along a rail from t0 to t1 at an angle that drifts; it dives into the body at both ends. gold: how much of its edge is gold
    const strand = (at, th, t0, t1, ang, twist, w, col, gold, lift = 0) => { const n = light ? 8 : 15, ph = R() * 6, wob = .05 + .06 * R(); const P = j => { const u = lerp(t0, t1, j), [c, a, b] = at(u), q = ang + twist * j + wob * sin(j * 9 + ph), e = min(1, min(j, 1 - j) * 6), r = knots(th, u) * lerp(.72, 1.0 + lift * sin(j * PI), e); return [c.addScaledVector(a, cos(q) * r).addScaledVector(b, sin(q) * r), a.multiplyScalar(cos(q)).addScaledVector(b, sin(q)).normalize()]; };
      S.loft(n, light ? 4 : 5, t => { const [c, out] = P(t), d = P(min(1, t + .02))[0].sub(P(max(0, t - .02))[0]).normalize(), s = V().crossVectors(d, out).normalize(), v = w * (.35 + .65 * sin(PI * min(1, max(0, .06 + t * .9))) ** .5); return [c, s, out, v, v * .8]; }, (q, t) => { const g = gold * step(.55, 1, abs(cos(q))) * step(.05, .4, t), s = .75 + .5 * step(-.2, 1, sin(q)); return col.map((v, i) => lerp(v * s, GOLD[i], g)); }); };
    const tone = () => pal[R() * pal.length | 0], side = (pts, s) => pts.map(p => [p[0] * s, p[1], p[2]]);
    // trunk: strands from the neck to the tail end, sweeping down round the ribs
    const spine = rail(D.spine); core(spine, THICK.spine); for (let i = 0; i < 74 * k; i++) { const t0 = .02 + .45 * R(), a = R() * 2 * PI; strand(spine, THICK.spine, t0, min(.99, t0 + .35 + .3 * R()), a, (R() - .5) * 1.1, .026 + .03 * R(), tone(), R() < .3 ? .7 : .12, .06); }
    const sunk = []; for (const s of [-1, 1]) {
      const arm = rail(side(D.arm, s)), leg = rail(side(D.leg, s)); core(arm, THICK.arm); core(leg, THICK.leg);
      for (let i = 0; i < 46 * k; i++) { const t0 = R() ** 1.6 * .5; strand(arm, THICK.arm, t0, min(1, t0 + .5 + .5 * R()), R() * 2 * PI, (R() - .5) * 1.5, .02 + .024 * R(), tone(), R() < .35 ? .8 : .15, .2 * R()); }
      for (let i = 0; i < 34 * k; i++) { const t0 = R() ** 1.4 * .5; strand(leg, THICK.leg, t0, min(1, t0 + .5 + .5 * R()), R() * 2 * PI, (R() - .5) * 1.4, .018 + .022 * R(), tone(), R() < .3 ? .7 : .12, .12 * R()); }
      // fingers and toes, each ending in a gold claw
      for (const [L, n, len, r] of [[D.arm, 4, .42, .05], [D.leg, 3, .3, .045]]) { const e = L[L.length - 1], X = e[0] * s, y = e[1]; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 1.5 + s * .12, d = V(sin(a), 0, cos(a)), q = rail([[X, y + .1, e[2]], [X + d.x * len * .45, y + .13, e[2] + d.z * len * .45], [X + d.x * len * .8, y + .06, e[2] + d.z * len * .8], [X + d.x * len * 1.15, y - .06, e[2] + d.z * len * 1.15]], 12), c = tone(); S.loft(8, 6, t => { const [p, u, v] = q(t), w = r * (t < .62 ? 1 - .25 * t : .84 * (1 - t) / .38 + .02); return [p, u, v, w, w]; }, (u, t) => t > .6 ? GOLD : c); }
        sunk.push([X, e[2], .24, max(.06, .1 - y)]); }
    }
    // the ridge down his back
    for (let i = 0; i < 17; i++) { const t = .2 + .74 * i / 16, [c] = spine(t), r = knots(THICK.spine, t), h = .1 + .13 * sin(PI * (i + 1) / 18), f = V(0, 0, 1); c.y += r * .9; S.loft(3, 4, v => [c.clone().add(V(0, h * v, -.1 * v * v)), f, V(1, 0, 0), .06 * (1 - v) + .004, .018 * (1 - v) + .002], (q, v) => [.05 + .1 * v, .08 + .1 * v, .07 + .05 * v]); }
    // the loose ones, from the shoulders and the back of the neck, curling with gold at the tips
    for (let i = 0; i < (light ? 9 : 17); i++) { const s = i % 2 ? 1 : -1, [c] = spine(.42 + .42 * R()), l = 1.0 + .9 * R(), a = s * (.25 + 1.1 * R()), h = .55 + .75 * R(), b = (R() - .5) * 1.4, curl = .25 + .3 * R(), p = [c.clone().add(V(s * .22, .2, 0)), c.clone().add(V(sin(a) * l * .3, .3 + h * .55, b * .25)), c.clone().add(V(sin(a) * l * .72, .28 + h, b * .6)), c.clone().add(V(sin(a) * l * 1.05, .15 + h * .8, b)), c.clone().add(V(sin(a) * l * 1.05 + s * curl * .6, .1 + h * .62 - curl * .3, b + curl * .4)), c.clone().add(V(sin(a) * l * 1.1 + s * curl, .1 + h * .75, b + curl * .7))], q = rail(p.map(v => v.toArray()), 40), col = tone(), w = .024 + .014 * R(); S.loft(light ? 14 : 26, 5, t => { const [v, x, y] = q(t), r = w * (1 - .8 * t) + .003; return [v, x, y, r, r]; }, (u, t) => col.map((v, i) => lerp(v * 1.1, GOLD[i], step(.72, .95, t)))); }
    const hide = MAT.kro || (MAT.kro = K.lend(K.mat({ color: '#ffffff', roughness: .36, metalness: .3, vertexColors: true, ...both }))); on(G, S.geometry(), hide);
    // the head: a blunt reptile's, broad at the brow, with a jaw of its own
    const H = new T.Group(); H.position.set(...D.head[0]); H.rotation.x = D.head[1]; G.add(H); const hue = (n, y, red) => { const v = .75 + .5 * n; return red ? [.2 * v, .035 * v, .025 * v] : [lerp(.03, .11, y) * v, lerp(.05, .1, y) * v, lerp(.052, .085, y) * v]; };
    const noise = (x, y, z) => .5 + .25 * sin(x * 61 + 4 * sin(z * 23)) * sin(z * 53 + y * 40) + .25 * sin(x * 131 + y * 97) * sin(z * 117 + 2);
    const face = (nu, nv, f, c) => { const g = sheet(nu, nv, f, true), P = g.attributes.position, C = []; for (let i = 0; i < P.count; i++) C.push(...c(P.getX(i), P.getY(i), P.getZ(i))); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; };
    const wide = [.2, .27, .285, .25, .205, .17, .1], top = [.18, .27, .27, .2, .14, .1, .03], low = [.2, .14, .06, .02, .0, -.01, -.0], len = .74, N = light ? .5 : 1;
    on(H, face(56 * N, 34 * N, (u, v) => { const a = u * 2 * PI, x = sin(a), y = cos(a), W = knots(wide, v), t = y > 0 ? knots(top, v) : knots(low, v), sx = Math.sign(x) * abs(x) ** .8, sy = Math.sign(y) * abs(y) ** .8; let px = sx * W, py = sy * t, pz = -.12 + len * (v < .97 ? v : .97 + (v - .97) * .4); const b = Math.exp(-(((v - .46) / .1) ** 2)) * Math.exp(-(((abs(x) - .62) / .28) ** 2)) * step(0, .3, y), r = .012 * sin(v * 64 + 5 * abs(x)) * step(.1, .5, y) * step(.98, .8, v); px *= 1 + .1 * b; py += .035 * b + r * .5 + .008 * noise(px, py, pz); return v > .985 ? [px * .2, py * .3, pz] : [px, py, pz]; }, (x, y, z) => hue(noise(x, y, z), step(.0, .3, y), y > .1 && z > .02 && z < .42 && abs(abs(x) - .055 - .05 * sin(z * 13)) < .022)), hide);
    const J = new T.Group(); J.position.set(0, -.03, .02); J.rotation.x = D.jaw; H.add(J); on(J, face(40 * N, 18 * N, (u, v) => { const a = u * 2 * PI, x = sin(a), y = cos(a), W = lerp(.215, .13, v ** 1.4) * (v > .97 ? .3 : 1), h = y > 0 ? .012 : lerp(.13, .085, v) * (v > .97 ? .4 : 1); return [Math.sign(x) * abs(x) ** .8 * W, Math.sign(y) * abs(y) ** .8 * h - .02 + .006 * noise(x, y, v), -.06 + .6 * v]; }, (x, y, z) => y > -.018 ? [.09, .015, .015] : hue(noise(x, y, z), .7, false)), hide);
    const B = new Skein(), tooth = (g, x, y, z, h, r, d) => g.loft(3, 5, t => [V(x, y + d * h * t, z + .015 * t * t), V(1, 0, 0), V(0, 0, 1), r * (1 - t) + .001, r * (1 - t) + .001], () => [.68, .47, .2]), C = new Skein(); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const v = i / 8, z = .16 + .42 * v; tooth(B, s * lerp(.2, .07, v ** 2.2), .0, z, .05 + .05 * R() + (i === 6 ? .04 : 0), .015, -1); tooth(C, s * lerp(.17, .06, v ** 2.2), -.02, z - .06, .045 + .045 * R() + (i === 7 ? .045 : 0), .014, 1); } on(H, B.geometry(), hide); on(J, C.geometry(), hide);
    // four eyes, two on each side, lit from inside
    const glow = MAT.eye || (MAT.eye = K.lend(K.mat({ color: '#3a1604', roughness: .25, emissive: '#ff8a2a', emissiveIntensity: 2.6 }))), ball = geo('eye', () => new T.SphereGeometry(1, 14, 10)); for (const s of [-1, 1]) for (const [x, y, z, r] of [[.158, .168, .285, .027], [.232, .085, .2, .023]]) on(H, ball, glow, [s * x, y, z], [r * 1.15, r * .72, r], [0, s * .7, s * -.35]);
    G.userData.sunk = sunk; return G;
  }

  // who a slot of the Camden event asks for
  const POSE = { sersi: { does: 'touch' }, dane: { does: 'back' } }, slot = name => ({ S }) => { if (name === 'kro') return kro(); const G = new T.Group(), f = CAMDEN[name](Object.assign(G, { up: S && S.up ? S.up.bind(S) : undefined }), 0, 0, POSE[name] || {}); f.position.set(0, 0, 0); return G; };
  return { sersi, sprite, dane, kro, slot };
})();
