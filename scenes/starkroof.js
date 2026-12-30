// 616 — the roof of the arc reactor building at Stark Industries: the setting of the rooftop fight in Iron Man (2008).
//
// The Mark III and the Iron Monger are in the slots of scenes/starkroof-armor.js. dev/starkroof.html has every view.
//
// Metres. The roof deck is at y = RY, its front edge toward the camera (+z). It is one 16 s loop, act(t), and it rests at S.still in it;
// ?still=0 plays it. The roof, reactor, fires and arcs run with the slots empty. Beam, gunfire and thrusters start at the nodes of the
// armor that is there. Every light swells and fades over a third of a second or more: nothing flashes.
(() => {
  'use strict';
  const T = THREE, { rng, C, cv, tex, glowTex, smokeTex } = K, PI = Math.PI, TAU = PI * 2;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const DARK = '#2a2c30', IRON = '#6d7278';
  const RY = 18, LOOP = 16, HOLE = { x0: -13, x1: 13, z0: -20, z1: -1.5 }, CORE = V(0, RY - 2.9, -10.6);
  const glowOf = (c, k) => new T.MeshStandardMaterial({ color: '#000', emissive: C(c), emissiveIntensity: k });

  // ------------------------------------------------------------------ building: parts gathered by surface, one mesh each
  // Texture coordinates are metres, laid on along the part's own axes.
  const E = new T.Euler(), Q = new T.Quaternion();
  const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s));
  function bag() {
    const lays = new Map(), n3 = new T.Matrix3(), p = V(), n = V(), k = C('#fff');
    const B = {
      add(m, geo, mx, col = '#fff') {
        const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal; k.set(col); if (mx) n3.getNormalMatrix(mx);
        let l = lays.get(m); if (!l) lays.set(m, l = { p: [], n: [], u: [], c: [] });
        for (let i = 0; i < P.count; i++) {
          p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const a = Math.abs(n.x), b = Math.abs(n.y), c = Math.abs(n.z);
          let s = mx ? p.clone().setFromMatrixPosition(mx) : V(); s = p.clone(); if (mx) { s.x *= Math.hypot(mx.elements[0], mx.elements[1], mx.elements[2]); s.y *= Math.hypot(mx.elements[4], mx.elements[5], mx.elements[6]); s.z *= Math.hypot(mx.elements[8], mx.elements[9], mx.elements[10]); }
          l.u.push(...(a > b && a > c ? [s.z, s.y] : b > c ? [s.x, s.z] : [s.x, s.y]));
          if (mx) { p.applyMatrix4(mx); n.applyMatrix3(n3).normalize(); } l.p.push(p.x, p.y, p.z); l.n.push(n.x, n.y, n.z); l.c.push(k.r, k.g, k.b);
        } return B;
      },
      box(m, col, x, y, z, w, h, d, r = [0, 0, 0]) { return B.add(m, UNIT, at(x, y, z, ...r, [w, h, d]), col); },
      // a plate with its edges taken off
      plate(m, col, x, y, z, w, h, d, r = [0, 0, 0], c = .03) { return B.add(m, chamfer(w, h, d, c), at(x, y, z, ...r), col); },
      rod(m, col, a, b, r, seg = 8, r2 = r) { const u = V(...b).sub(V(...a)), L = u.length(); return B.add(m, new T.CylinderGeometry(r2, r, L, seg), new T.Matrix4().compose(V(...a).addScaledVector(u, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.normalize()), V(1, 1, 1)), col); },
      pipe(m, col, pts, r, seg = 8) { const c = new T.CurvePath(); for (let i = 0; i + 1 < pts.length; i++) B.rod(m, col, pts[i], pts[i + 1], r, seg); for (const q of pts.slice(1, -1)) B.add(m, new T.SphereGeometry(r * 1.12, seg, 6), at(...q), col); return B; },
      into(g, name, o = {}) { for (const [m, l] of lays) { const q = new T.BufferGeometry(); for (const [a, s, w] of [['position', l.p, 3], ['normal', l.n, 3], ['uv', l.u, 2], ['color', l.c, 3]]) q.setAttribute(a, new T.Float32BufferAttribute(s, w)); const e = new T.Mesh(q, m); e.name = name; e.castShadow = o.cast !== false && !m.transparent; e.receiveShadow = true; if (o.keep !== false) { e.userData.keep = true; e.userData.noContact = true; } g.add(e); } return g; },
    };
    return B;
  }
  const UNIT = new T.BoxGeometry(1, 1, 1);
  function chamfer(w, h, d, c) { c = Math.min(c, w * .3, h * .3, d * .3); const s = new T.Shape(), a = w / 2 - c, b = h / 2 - c; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * c, bevelEnabled: true, bevelSize: c, bevelThickness: c, bevelSegments: 1 }); g.translate(0, 0, -(d / 2 - c)); return g; }
  const lathe = (pts, seg = 16) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg);
  // a broken lump: a ball of few faces, knocked out of true
  const lumpOf = seed => { const g = new T.IcosahedronGeometry(1, 1), P = g.attributes.position, R = rng(seed), cut = [...Array(7)].map(() => [V(R() - .5, R() - .5, R() - .5).normalize(), .42 + R() * .36]), v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); for (const [n, d] of cut) { const k = v.dot(n) - d; if (k > 0) v.addScaledVector(n, -k); } P.setXYZ(i, v.x * 1.25, v.y, v.z); } g.computeVertexNormals(); return g; };
  // a flat outline with thickness
  const fin = (pts, d) => { const s = new T.Shape(pts.map(q => new T.Vector2(...q))), g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: Math.min(.045, d * .4), bevelThickness: Math.min(.045, d * .4), bevelSegments: 1 }); g.translate(0, 0, -d / 2); return g; };

  // ------------------------------------------------------------------ surfaces
  const grit = (W, base, n, seed, more) => tex(cv(W, W, g => { const R = rng(seed); g.fillStyle = base; g.fillRect(0, 0, W, W); for (let i = 0; i < n; i++) { const v = R() < .55 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${.03 + R() * .05})`; const s = 1 + R() * 3; g.fillRect(R() * W, R() * W, s, s); }
    for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * W, r = W * (.04 + R() * .16), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${R() * .2})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } more?.(g, W, R); }));
  function surfaces() {
    const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, ...o }), per = (t, m) => { t.repeat.set(1 / m, 1 / m); return t; };
    const deck = per(grit(1024, '#8c8b89', 26000, 3, (g, W, R) => { g.strokeStyle = 'rgba(20,20,22,.36)'; g.lineWidth = 2.5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * W / 4); g.lineTo(W, i * W / 4); g.moveTo(i * W / 4, 0); g.lineTo(i * W / 4, W); g.stroke(); } g.lineWidth = 1.4; for (let i = 0; i < 16; i++) { let x = R() * W, y = R() * W, a = R() * TAU; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 12; j++) { a += (R() - .5) * 1.2; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); } g.stroke(); } }), 10);
    const lump = per(grit(512, '#96948f', 16000, 19), 3);
    const paint = per(grit(512, '#e9e9e9', 7000, 8, (g, W, R) => { for (let i = 0; i < 90; i++) { g.strokeStyle = R() < .6 ? 'rgba(40,32,26,.5)' : 'rgba(255,255,255,.4)'; g.lineWidth = .6 + R() * 1.8; const x = R() * W, y = R() * W, a = R() * TAU, l = 6 + R() * 50; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(74,44,26,${.25 + R() * .5})`; const x = R() * W, y = R() * W; g.beginPath(); for (let j = 0; j < 8; j++) g.lineTo(x + Math.cos(j) * (3 + R() * 12), y + Math.sin(j) * (3 + R() * 9)); g.fill(); } }), 1.7);
    // four bays by four storeys, 16 x 15 m
    const face = (seed, lit, wall, hi) => { const R = rng(seed), on = [...Array(16)].map(() => R() < lit ? ['#ffd59a', '#ffe9c8', '#cfe2ff'][R() * 3 | 0] : null), dr = e => tex(cv(256, 256, g => { g.fillStyle = e ? '#37333f' : wall; g.fillRect(0, 0, 256, 256); if (!e) { const q = rng(seed + 1); for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(0,0,0,${q() * .16})`; g.fillRect(q() * 256, q() * 256, 5, 2); } } on.forEach((c, i) => { const x = (i % 4) * 64 + 8, y = (i >> 2) * 64 + (hi ? 8 : 18), h = hi ? 48 : 30; g.globalAlpha = e ? .5 + (i * 7 % 5) * .1 : 1; g.fillStyle = e ? c || '#000' : '#1b232c'; g.fillRect(x, y, 48, h); g.globalAlpha = 1; g.fillStyle = e ? '#000' : '#30343a'; for (let k = 1; k < 4; k++) g.fillRect(x + k * 12 - 1, y, 2, h); g.fillRect(x, y + h / 2, 48, 2); }); }), true); const a = dr(false), b = dr(true); for (const t of [a, b]) t.repeat.set(1 / 16, 1 / 15); return std({ map: a, emissiveMap: b, emissive: C('#ffffff'), emissiveIntensity: .9, roughness: .75 }); };
    return { deck: std({ map: deck, roughness: .9 }), conc: std({ map: lump, roughness: .95 }), paint: std({ map: paint, roughness: .46, metalness: .3 }), stone: new T.MeshStandardMaterial({ map: lump, color: '#8d8b88', roughness: .95 }), steel: std({ map: paint, roughness: .36, metalness: .8 }), dull: std({ map: paint, roughness: .78, metalness: .25 }), shell: std({ map: paint, roughness: .3, metalness: .08 }), 
      wallA: face(5, .5, '#5e4a40', true), wallB: face(9, .42, '#59606a', false), out: std({ map: lump, roughness: .95, emissive: C('#17120f') }), city: Object.assign(face(14, .34, '#20242b', false), { emissiveIntensity: .42 }),
      glass: new T.MeshStandardMaterial({ color: '#a9c6d4', roughness: .08, metalness: .5, transparent: true, opacity: .26, side: T.DoubleSide, depthWrite: false }),
      warm: glowOf('#ffd9a0', 2.4), red: glowOf('#ff2a1c', 2.6), core: glowOf('#8fd0ff', 3.2) };
  }

  // ------------------------------------------------------------------ the roof, the hall and the reactor
  function roof(S, M) {
    const g = new T.Group(); g.name = 'Hall'; S.add(g); const b = bag(), R = rng(41), W = 34, F = 14, N = -26;
    // the deck, with the glass roof's opening and two holes punched in it
    const s = new T.Shape(); { const p = [[-W, -F]]; for (let i = 0; i <= 12; i++) { const x = lerp(5.5, 13, i / 12); p.push([x, -F + Math.sin(i / 12 * PI) * 1.7 * (.7 + R() * .6)]); } p.push([W, -F], [W, -N], [-W, -N]); p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); }
    const cut = pts => { const h = new T.Path(); pts.forEach(([x, z], i) => i ? h.lineTo(x, -z) : h.moveTo(x, -z)); s.holes.push(h); };
    { const p = [[HOLE.x0, HOLE.z1], [HOLE.x0, HOLE.z0], [HOLE.x1, HOLE.z0], [HOLE.x1, HOLE.z1]]; for (let i = 1; i < 16; i++) { const x = lerp(HOLE.x1, HOLE.x0, i / 16); p.push([x, HOLE.z1 + (i > 3 && i < 12 ? R() * 1.5 : 0)]); } cut(p); }
    const pits = [[3.4, 7.6, 1.7], [-12.5, 8.2, 1.3]]; for (const [x, z, r] of pits) cut([...Array(15)].map((_, i) => { const a = i / 15 * TAU, q = r * (.72 + R() * .5); return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }));
    const dk = new T.ExtrudeGeometry(s, { depth: .55, bevelEnabled: false }); dk.rotateX(-PI / 2); dk.translate(0, RY - .55, 0); b.add(M.deck, dk, null, '#8b8d90');
    const bits = [], chunk = (x, y, z, k, c) => bits.push([x, y, z, k, c]);
    for (const [x, z, r] of pits) { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + R() * .3, q = r * (1.02 + R() * .16); b.plate(M.conc, '#77787a', x + Math.cos(a) * q, RY + .1 + R() * .12, z + Math.sin(a) * q, .5 + R() * .6, .14, .4 + R() * .5, [(R() - .5) * .3, -a, .3 + R() * .5], .02); } for (let i = 0; i < 9; i++) { const u = -r + 2 * r * (i + .5) / 9; b.rod(M.steel, '#6b4632', [x + u, RY - .22, z - r], [x + u + (R() - .5) * .2, RY - .3 - R() * .5, z + (R() - .5) * r], .018, 5); b.rod(M.steel, '#6b4632', [x - r, RY - .26, z + u], [x - r * .1 - R() * r * .5, RY - .4 - R() * .4, z + u], .018, 5); } for (let i = 0; i < 90; i++) { const a = R() * TAU, q = r * (1 + Math.pow(R(), 2) * 2.6); chunk(x + Math.cos(a) * q, RY, z + Math.sin(a) * q, .04 + Math.pow(R(), 5) * .3); } }
    for (let i = 0; i < 260; i++) chunk(lerp(-20, 20, R()), RY, lerp(-1, 13, R()), .025 + Math.pow(R(), 7) * .24); for (let i = 0; i < 90; i++) chunk(lerp(4, 14, R()), RY, 13.4 - R() * R() * 4, .06 + Math.pow(R(), 4) * .42);
    const scorch = new T.MeshBasicMaterial({ map: glowTex, color: '#000', transparent: true, opacity: .78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), sc = bag(); { const sg = (x, z, r) => { const p = new T.PlaneGeometry(r * 2, r * 2); p.rotateX(-PI / 2); p.translate(x, RY + .02, z); const m = new T.Mesh(p, scorch); m.userData.noContact = true; m.name = 'Scorch'; g.add(m); }; for (const [x, z, r] of pits) sg(x, z, r * 3.2); sg(9.5, 11, 5); sg(-19, -4, 6); sg(17, 3, 4.6); }

    // the hall's walls, outside and in; the floor far below
    const wall = (x, z, w, d) => { b.box(M.wallA, '#fff', x, RY / 2 - .3, z, w, RY - .5, d); };
    wall(0, F - .4, W * 2, .8); wall(0, N + .4, W * 2, .8); wall(-W + .4, (F + N) / 2, .8, F - N); wall(W - .4, (F + N) / 2, .8, F - N); for (let i = 0; i <= 12; i++) { const x = -W + i * W / 6; b.box(M.out, '#8a7466', x, RY / 2, F + .15, .9, RY, .5); }
    b.box(M.conc, '#565b61', 0, .2, (F + N) / 2, W * 2 - 2, .3, F - N - 2); const inner = '#5d666f'; for (const [x, z, w, d] of [[0, HOLE.z0 - 1.2, 30, .4], [HOLE.x0 - 1.4, -10.6, .4, 20], [HOLE.x1 + 1.4, -10.6, .4, 20]]) b.box(M.conc, inner, x, RY / 2, z, w, RY - 1.2, d); for (let i = 0; i < 9; i++) { b.box(M.steel, IRON, -12 + i * 3, RY / 2, HOLE.z0 - .85, .3, RY - 1.2, .4); if (i % 2) b.box(M.warm, '#fff', -12 + i * 3 + 1.5, RY - 3.2, HOLE.z0 - .9, 1.3, .14, .1); }
    // a walkway round the reactor
    for (const y of [RY - 6.4]) { b.box(M.dull, '#4b5157', 0, y, HOLE.z0 + .1, 27, .12, 1.4).box(M.dull, '#4b5157', HOLE.x0 - .4, y, -10.6, 1.4, .12, 18).box(M.dull, '#4b5157', HOLE.x1 + .4, y, -10.6, 1.4, .12, 18); for (let i = 0; i <= 14; i++) b.rod(M.paint, '#c98a1e', [-13 + i * 26 / 14, y, HOLE.z0 + .8], [-13 + i * 26 / 14, y + 1.1, HOLE.z0 + .8], .025, 6); for (const h of [.55, 1.1]) b.rod(M.paint, '#c98a1e', [-13, y + h, HOLE.z0 + .8], [13, y + h, HOLE.z0 + .8], .025, 6); }

    // the glass roof: kerb, ridged frames, panes; its middle is gone
    b.box(M.conc, '#6f7276', 0, RY + .22, HOLE.z0 - .2, 27, .45, .5).box(M.conc, '#6f7276', HOLE.x0 - .25, RY + .22, -10.7, .5, .45, 19).box(M.conc, '#6f7276', HOLE.x1 + .25, RY + .22, -10.7, .5, .45, 19).box(M.conc, '#6f7276', -11.2, RY + .22, HOLE.z1 + .2, 3.6, .45, .5).box(M.conc, '#6f7276', 11.4, RY + .22, HOLE.z1 + .2, 3.2, .45, .5);
    const pane = bag(), tri = (a, c, d) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([...a, ...c, ...d], 3)); q.computeVertexNormals(); pane.add(M.glass, q); };
    const zs = [-20, -15.4, -10.8, -6.2, -1.6]; for (let i = 0; i <= 13; i++) { const x = -13 + i * 2, broke = Math.abs(i - 6.5) < 4.6 ? 1 : 0; for (let j = 0; j < 4; j++) { const z0 = zs[j], z1 = zs[j + 1], zr = z0 + 1.2, H = 2.3, gone = broke && (j > 0 || R() < .35); if (!gone) { b.rod(M.steel, '#59636b', [x, RY + .45, z0], [x, RY + H, zr], .06, 6).rod(M.steel, '#59636b', [x, RY + H, zr], [x, RY + .45, z1], .06, 6); } else if (R() < .55 && j < 3) b.rod(M.steel, '#59636b', [x, RY + .45, z0], [x + (R() - .5) * 1.6, RY + .6 + R() * 1.1, z0 + .6 + R()], .055, 6);
      if (i < 13 && !gone && !(broke && Math.abs(i + .5 - 6.5) < 4.2)) { b.rod(M.steel, '#59636b', [x, RY + H, zr], [x + 2, RY + H, zr], .05, 6); for (let u = 0; u < 3; u++) if (R() < (Math.abs(i - 6) < 5 ? .5 : .82)) { const p = v => [RY + lerp(H, .45, v), lerp(zr, z1, v)], [y0, za] = p(u / 3 + .01), [y1, zb] = p((u + 1) / 3 - .01); tri([x + .07, y0, za], [x + .07, y1, zb], [x + 1.93, y1, zb]); if (R() < .7) tri([x + .07, y0, za], [x + 1.93, y1, zb], [x + 1.93, y0, za]); } if (R() < .8) { tri([x + .07, RY + .5, z0 + .02], [x + 1.93, RY + .5, z0 + .02], [x + 1.93, RY + H, zr - .02]); if (R() < .7) tri([x + .07, RY + .5, z0 + .02], [x + 1.93, RY + H, zr - .02], [x + .07, RY + H, zr - .02]); } } } }
    pane.into(g, 'Glass', { cast: false });

    // ---- plant along the back and the sides, clear of the camera's swing
    const chiller = (x, z, ry) => { const f = (a, c) => [x + a * Math.cos(ry) + c * Math.sin(ry), z - a * Math.sin(ry) + c * Math.cos(ry)]; b.plate(M.dull, '#8b9298', x, RY + 1.2, z, 5, 1.9, 2.4, [0, ry, 0], .05).plate(M.dull, DARK, x, RY + 1.15, z, 5.04, 1.3, 2.1, [0, ry, 0], .02); for (let i = 0; i < 16; i++) { const [a, c] = f(-2.35 + i * .313, 0); b.box(M.dull, '#777e84', a, RY + 1.15, c, .05, 1.3, 2.46, [0, ry, 0]); } for (const i of [-1.4, .0, 1.4]) { const [a, c] = f(i, 0); b.add(M.dull, new T.CylinderGeometry(.62, .66, .34, 20, 1, true), at(a, RY + 2.3, c), '#5d646a').add(M.dull, new T.CylinderGeometry(.6, .6, .03, 20), at(a, RY + 2.18, c), '#15181b'); for (let k = 0; k < 4; k++) b.box(M.steel, IRON, a, RY + 2.46, c, 1.24, .02, .03, [0, k * PI / 4, 0]); } for (const [p, q] of [[-2.2, -1], [2.2, -1], [-2.2, 1], [2.2, 1]]) { const [a, c] = f(p, q); b.box(M.conc, '#6f7276', a, RY + .13, c, .3, .26, .3); } };
    chiller(-22, -8, PI / 2); chiller(-22, -16, PI / 2); chiller(-28, -11, PI / 2); chiller(22, -7, PI / 2); chiller(28, -12, PI / 2); chiller(21.5, -15.5, PI / 2 - .3);
    const duct = (p, w = .9) => { for (let i = 0; i + 1 < p.length; i++) { const [x0, z0] = p[i], [x1, z1] = p[i + 1], L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); b.box(M.steel, '#8f979d', (x0 + x1) / 2, RY + .95, (z0 + z1) / 2, w, .8, L + w, [0, a, 0]); for (let d = 0; d < L; d += 1.6) b.box(M.steel, '#767e84', x0 + Math.sin(a) * d, RY + .95, z0 + Math.cos(a) * d, w + .1, .9, .07, [0, a, 0]).box(M.dull, DARK, x0 + Math.sin(a) * d, RY + .27, z0 + Math.cos(a) * d, w * .8, .54, .08, [0, a, 0]); } };
    duct([[-18.4, 4], [-18.4, -22.8], [6, -22.8]]); duct([[18.6, 2], [18.6, -23.8]], 1.1);
    for (let i = 0; i < 4; i++) b.pipe(M.paint, ['#8a9298', '#a24a2a', '#8a9298', '#4e7a80'][i], [[-15.4 - i * .42, RY + .4, 11], [-15.4 - i * .42, RY + .4, -21 + i * .4], [16 + i * .4, RY + .4, -21 + i * .4], [16 + i * .4, RY + .4, 8]], .13, 10); for (let i = 0; i < 9; i++) b.box(M.dull, DARK, -16, RY + .14, 10 - i * 3.6, 2, .28, .16).box(M.dull, DARK, 16.6, RY + .14, 7 - i * 3.4, 2, .28, .16);
    // stacks, a tank on legs, the stair head, two insulator masts that the arcs go to
    for (const [x, h] of [[-9, 9], [-5.5, 7.5]]) { b.add(M.steel, new T.CylinderGeometry(.62, .7, h, 20), at(x, RY + h / 2, -24), '#7c8388').add(M.steel, new T.CylinderGeometry(.9, .62, .5, 20), at(x, RY + h, -24), '#5a6166'); for (const k of [.35, .7]) b.add(M.dull, new T.TorusGeometry(.68, .06, 6, 20), at(x, RY + h * k, -24, PI / 2), DARK); b.box(M.red, '#fff', x, RY + h + .5, -24, .16, .3, .16); }
    b.add(M.dull, new T.CylinderGeometry(2.3, 2.3, 3.6, 28), at(11, RY + 4.6, -24.2), '#6e5a4a').add(M.dull, new T.ConeGeometry(2.5, 1.1, 28), at(11, RY + 6.95, -24.2), '#54453a'); for (const k of [3.1, 4, 4.9, 5.8]) b.add(M.dull, new T.TorusGeometry(2.32, .05, 6, 32), at(11, RY + k, -24.2, PI / 2), DARK); for (const [p, q] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.4], [1.6, 1.4]]) b.rod(M.dull, DARK, [11 + p, RY, -24.2 + q], [11 + p * .85, RY + 2.8, -24.2 + q * .85], .1, 8); b.rod(M.dull, DARK, [9.4, RY + .3, -22.9], [12.4, RY + 2.7, -22.9], .05).rod(M.dull, DARK, [12.6, RY + .3, -22.9], [9.6, RY + 2.7, -22.9], .05);
    b.plate(M.conc, '#6d6660', 28, RY + 1.5, 4, 4.4, 3, 3.6, [0, 0, 0], .04).plate(M.dull, '#3f4a50', 25.75, RY + 1.1, 4, .08, 2.1, 1, [0, 0, 0], .01).box(M.warm, '#fff', 25.7, RY + 2.5, 4, .1, .14, .6);
    const masts = [[-14.6, -3], [14.8, -4.4], [-14.6, -18], [14.8, -18]]; for (const [x, z] of masts) { b.plate(M.conc, '#6f7276', x, RY + .2, z, .9, .4, .9).rod(M.steel, IRON, [x, RY + .4, z], [x, RY + 2.6, z], .12, 10, .09); for (let i = 0; i < 9; i++) b.add(M.shell, new T.CylinderGeometry(i % 2 ? .16 : .26, i % 2 ? .16 : .3, .13, 16), at(x, RY + 2.65 + i * .13, z), '#7a3524'); b.add(M.steel, new T.SphereGeometry(.22, 16, 12), at(x, RY + 4, z), '#b9bfc4'); }
    // parapet and railings; along the front the rail is bent and a stretch of it is gone
    const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.6)); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); b.rod(M.paint, '#b9912e', [x, RY + .3, z], [x, RY + 1.25, z], .03, 6); } for (const h of [.78, 1.25]) b.rod(M.paint, '#b9912e', [x0, RY + h, z0], [x1, RY + h, z1], .03, 6); };
    const kerb = (x0, x1, z) => b.box(M.conc, '#6f7276', (x0 + x1) / 2, RY + .16, z, x1 - x0, .34, .5); kerb(-W, 5, F - .3); kerb(13.4, W, F - .3); kerb(-W, W, N + .3); for (const s of [-1, 1]) b.box(M.conc, '#6f7276', s * (W - .3), RY + .16, (F + N) / 2, .5, .34, F - N);
    rail(-W + .3, F - .3, 3.6, F - .3); rail(15, F - .3, W - .3, F - .3); rail(-W + .3, N + .3, W - .3, N + .3); for (const s of [-1, 1]) rail(s * (W - .3), F - .3, s * (W - .3), N + .3);
    b.pipe(M.paint, '#b9912e', [[3.6, RY + 1.25, F - .3], [4.6, RY + 1.0, F + .2], [5.6, RY + .1, F + 1], [5.9, RY - 1.2, F + 1.1]], .03, 6).pipe(M.paint, '#b9912e', [[15, RY + 1.25, F - .3], [13.9, RY + 1.35, F + .4], [12.9, RY + .7, F + 1.1]], .03, 6); for (let i = 0; i < 14; i++) { const x = 5.8 + i * .5; b.rod(M.steel, '#6b4632', [x, RY - .25, F - 1.4], [x + (R() - .5) * .4, RY - .3 - R() * .8, F - .4 + R() * .9], .02, 5); }
    // wreckage: girders of the glass roof, a torn duct, sheets
    for (const [x, z, l, ry, rz] of [[-9.5, 3.4, 5, .5, .06], [9.8, 2.6, 6, -.35, .05], [12, 8.6, 3.6, 1.1, .1], [-14, 11.6, 4, .2, 0], [.8, .2, 4.4, 1.35, -.22]]) { b.box(M.steel, '#59636b', x, RY + .3, z, l, .05, .3, [0, ry, rz]).box(M.steel, '#59636b', x, RY + .3 + .28, z, l, .05, .3, [0, ry, rz]).box(M.steel, '#59636b', x, RY + .44, z, l, .28, .04, [0, ry, rz]); }
    for (let i = 0; i < 26; i++) b.plate(M.dull, ['#8f979d', '#5d646a', '#59636b'][i % 3], lerp(-15, 15, R()), RY + .06 + R() * .1, lerp(0, 12.6, R()), .3 + R() * 1.1, .02, .3 + R() * .7, [(R() - .5) * .3, R() * 6, (R() - .5) * .3], .005);
    b.plate(M.steel, '#8f979d', 13.4, RY + .5, 11.2, 2.4, .9, .9, [.2, .9, .3], .02);
    b.into(g, 'Hall');

    // stones and slivers of glass, by the hundred
    const put = (geo, mat, L, f, name) => { const o = new T.InstancedMesh(geo, mat, L.length), m = new T.Matrix4(); L.forEach((q, i) => { o.setMatrixAt(i, f(q, m)); o.setColorAt(i, C(['#8a8b8c', '#6d6e70', '#a3a19c', '#57585a'][i % 4])); }); o.name = name; o.castShadow = name === 'Rubble'; o.receiveShadow = true; o.userData.keep = o.userData.noContact = true; g.add(o); };
    for (let v = 0; v < 3; v++) put(lumpOf(v + 5), M.stone, bits.filter((_, i) => i % 3 === v), ([x, y, z, k]) => at(x, y + k * .45, z, R() * 6, R() * 6, R() * 6, [k, k * .7, k * .85]), 'Rubble');
    const sl = [...Array(700)].map(() => [lerp(-14, 14, R()), lerp(-1, 9, R() * R()), .03 + R() * R() * .24]); put(new T.CylinderGeometry(1, 1, .06, 3), new T.MeshStandardMaterial({ color: '#cfe4ee', roughness: .06, metalness: .6 }), sl, ([x, z, k]) => at(x, RY + .02, z, (R() - .5) * .3, R() * 6, (R() - .5) * .3, [k, .2, k * .7]), 'Slivers');
    return { g, masts, pits };
  }

  // The arc reactor: a ring of blue-white plasma held in upright coils round a lit hub. Two coils are torn out of it.
  function reactor(S, M) {
    const g = new T.Group(); g.name = 'Arc reactor'; g.position.copy(CORE); S.add(g); const b = bag(), n = 24, R0 = 7.3;
    const ring = new T.TorusGeometry(1.75, .17, 8, 32); ring.scale(1, .86, 1.7); const wound = new T.TorusGeometry(1.62, .1, 6, 32); wound.scale(1, .86, 1.5);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, m = at(Math.cos(a) * R0, 0, -Math.sin(a) * R0, 0, a, 0); if (i === 17 || i === 18) { if (i === 18) b.add(M.steel, ring, at(Math.cos(a) * R0 + .8, .9, -Math.sin(a) * R0 + 1.3, .8, a, .6), '#7d5a3e'); continue; }
      b.add(M.steel, ring, m, '#8d959c'); for (const q of [-.42, .42]) b.add(M.steel, wound, m.clone().multiply(at(0, 0, q)), '#a8653a'); for (const s of [-1, 1]) b.add(M.dull, chamfer(.5, .7, .95, .06), m.clone().multiply(at(s * 1.86, 0, 0)), DARK);
      if (i % 3 === 0) b.rod(M.dull, '#3f454b', [Math.cos(a) * (R0 + 1.9), -14.6, -Math.sin(a) * (R0 + 1.9)], [Math.cos(a) * (R0 + 1.9), -1, -Math.sin(a) * (R0 + 1.9)], .2, 10); }
    for (const [r, y] of [[R0 + 2.3, -1.6], [R0 - 2.3, -1.5]]) b.add(M.paint, new T.TorusGeometry(r, .13, 8, 72), at(0, y, 0, PI / 2), '#8a9298');
    // the hub: a lit drum in a cage, on a pedestal, with an inner ring of light and conduits out to the coils
    b.add(M.dull, new T.CylinderGeometry(2.1, 2.6, 12, 28), at(0, -8.4, 0), '#4a5057').add(M.steel, new T.CylinderGeometry(1.7, 2.1, .9, 28), at(0, -1.95, 0), '#868d93').add(M.core, new T.CylinderGeometry(1.15, 1.15, 1.9, 32), at(0, -.55, 0)).add(M.steel, new T.CylinderGeometry(1.25, 1.55, .35, 32), at(0, .55, 0), '#868d93').add(M.core, new T.TorusGeometry(.75, .09, 8, 40), at(0, .74, 0, PI / 2)).add(M.core, new T.TorusGeometry(3.3, .11, 8, 72), at(0, -1.25, 0, PI / 2)).add(M.steel, new T.TorusGeometry(3.3, .26, 8, 72), at(0, -1.5, 0, PI / 2), '#6d7278');
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a); b.rod(M.steel, '#59636b', [c * 1.42, -1.6, s * 1.42], [c * 1.42, .45, s * 1.42], .07, 6); b.pipe(M.steel, i % 2 ? '#a8653a' : '#8d959c', [[c * 1.8, -1.8, s * 1.8], [c * 3.2, -1.9, s * 3.2], [c * 5.1, -1.2, s * 5.1]], .1, 8); }
    b.into(g, 'Arc reactor');
    // the plasma: hotter where it faces you squarely, drawn into threads along the ring
    const q = new T.TorusGeometry(R0, .98, 20, 200); q.rotateX(PI / 2);
    const u = { t: { value: 0 }, k: { value: 1 } }, m = fx(q, u, 'varying vec2 u; varying vec3 n, e; void main(){ u = uv; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }',
      `varying vec2 u; varying vec3 n, e; uniform float t, k; ${NOISE} void main(){ float f = abs(dot(normalize(n), normalize(e))), a = u.x * 6.28318, s = noise(vec2(u.y * 14. + sin(a * 2.) * 2., u.x * 34. - t * 1.6)) * .6 + noise(vec2(u.y * 30., u.x * 90. - t * 3.)) * .4;
        vec3 c = mix(vec3(.05, .26, .8), vec3(.36, .76, 1.), f); c = mix(c, vec3(.88, .97, 1.), smoothstep(.45, .95, f * (.45 + s))); gl_FragColor = vec4(c * k * (.2 + .62 * f) * (.35 + .8 * s), 1.);`, 'Plasma'); g.add(m);
    return { g, u };
  }
  const NOISE = `float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }`;
  // light that adds to what is behind it; main is closed here
  function fx(geo, uniforms, vs, fs, name, o = {}) { const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.AdditiveBlending, ...o, vertexShader: vs, fragmentShader: fs + '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' })); m.name = name; m.frustumCulled = false; m.userData.keep = m.userData.noContact = m.userData.nycFx = true; return m; }

  // ------------------------------------------------------------------ fire, smoke, steam, sparks, arcs
  // Every puff is a quad that faces the camera; each lives on its own clock, so the whole of it is one draw.
  const quads = (L, n) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = L.length; n.forEach((k, i) => g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(L.flatMap(e => e[i])), L[0][i].length))); return g; };
  function smoke(S, src, u) {
    const L = [], R = rng(12); for (const [x, y, z, r, h, n, c, a] of src) for (let i = 0, m = n * 2; i < m; i++) L.push([[x + (R() - .5) * r * 1.7, y, z + (R() - .5) * r, r], [(i + R() * .7) / m, h * (.75 + R() * .5), R() * TAU, a * (.55 + R() * .6)], C(c).toArray()]);
    const m = fx(quads(L, ['p', 'q', 'c']), { t: u.t, map: { value: smokeTex }, lit: u.k }, `attribute vec4 p, q; attribute vec3 c; uniform float t; varying vec2 w; varying vec4 col; varying float age; void main(){ float a = fract(q.x + t * .055); age = a; float s = p.w * (.55 + a * 3.1), r = q.z + a * 1.4; vec3 o = p.xyz + vec3(a * a * q.y * .42 + sin(q.z * 3. + a * 5.) * p.w * .5, a * q.y, -a * a * q.y * .2 + cos(q.z * 2. + a * 4.) * p.w * .4);
      vec4 v = modelViewMatrix * vec4(o, 1.); v.xy += mat2(cos(r), sin(r), -sin(r), cos(r)) * position.xy * s; w = position.xy * .5 + .5; col = vec4(c, q.w * smoothstep(0., .08, a) * pow(1. - a, 1.3)); gl_Position = projectionMatrix * v; }`,
      `uniform sampler2D map; uniform float lit; varying vec2 w; varying vec4 col; varying float age; void main(){ float a = texture2D(map, w).a * col.a; vec3 c = col.rgb + vec3(.5, .24, .08) * exp(-age * 16.) * .4 + vec3(.04, .042, .05) * age + vec3(.014, .032, .055) * lit * exp(-age * 3.); gl_FragColor = vec4(c, clamp(a * 1.9, 0., .94));`, 'Smoke', { blending: T.NormalBlending }); m.renderOrder = 3; S.add(m);
  }
  function fires(S, src, u) {
    const L = [], R = rng(5); for (const [x, z, r, h, y = RY] of src) for (let i = 0; i < 9; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r; L.push([[x + Math.cos(a) * d, y, z + Math.sin(a) * d], [r * (.5 + R() * .4), h * (.55 + R() * .6) * (1 - d / r * .4), R() * 40]]); }
    const m = fx(quads(L, ['p', 'q']), { t: u.t }, 'attribute vec3 p, q; varying vec3 w; void main(){ vec4 v = modelViewMatrix * vec4(p + vec3(0., (position.y * .5 + .5) * q.y, 0.), 1.); v.x += position.x * q.x; w = vec3(position.x, position.y * .5 + .5, q.z); gl_Position = projectionMatrix * v; }',
      `varying vec3 w; uniform float t; ${NOISE} void main(){ float y = w.y, a = noise(vec2(w.x * 1.7 + w.z, y * 2.2 - t * 1.7 + w.z)), b = noise(vec2(w.x * 4.6 + w.z * 3., y * 5. - t * 3.1)), x = w.x + (a - .5) * y * 1.5, body = 1. - abs(x) / (.62 * pow(1. - y, .65) + .02), f = smoothstep(.05, .75, body + (b - .5) * .8 - y * .35) * smoothstep(0., .07, y);
        gl_FragColor = vec4(mix(vec3(.9, .13, .015), mix(vec3(1., .42, .07), vec3(1., .8, .36), smoothstep(.55, 1., f)), smoothstep(.12, .7, f)) * f * .82, 1.);`, 'Fire'); m.renderOrder = 4; S.add(m);
  }
  // thin bright bodies: the segments of the arcs and the sparks. One draw each, moved on the CPU.
  const strands = (S, n, col, k, name) => { const m = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 5, 1, true), new T.MeshBasicMaterial({ color: C(col).multiplyScalar(k), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), n); m.name = name; m.frustumCulled = false; m.userData.keep = m.userData.dynamic = m.userData.noContact = m.userData.nycFx = true; m.renderOrder = 5; S.add(m); let i = 0; const q = new T.Quaternion(), up = V(0, 1, 0), d = V(), c = V(), s = V(), mx = new T.Matrix4(); return { start() { i = 0; }, seg(a, b, r) { if (i >= n) return; d.copy(b).sub(a); const L = d.length() || 1e-4; q.setFromUnitVectors(up, d.divideScalar(L)); m.setMatrixAt(i++, mx.compose(c.copy(a).lerp(b, .5), q, s.set(r, L, r))); }, end() { m.count = i; m.instanceMatrix.needsUpdate = true; } }; };
  // A bolt keeps one shape for .7 s, swelling and thinning, while the next grows in: it wanders, it does not flash.
  function bolt(str, a, b, t, id, r, wild = .16, forks = 2) {
    for (const o of [0, .5]) { const c = t / .7 + o + id * .37, n = Math.floor(c), w = Math.sin((c - n) * PI); if (w < .06) continue; const R = rng(n * 977 + id * 131 + o * 50), N = 14, L = a.distanceTo(b), dir = V().copy(b).sub(a).normalize(), e1 = V(dir.y, dir.z, -dir.x).cross(dir).normalize(), e2 = V().copy(dir).cross(e1), P = []; let x = 0, y = 0;
      for (let i = 0; i <= N; i++) { const u = i / N, k = Math.sin(u * PI) * L * wild; x = x * .55 + (R() - .5); y = y * .55 + (R() - .5); P.push(V().copy(a).lerp(b, u).addScaledVector(e1, x * k).addScaledVector(e2, y * k)); }
      for (let i = 0; i < N; i++) str.seg(P[i], P[i + 1], r * w); for (let f = 0; f < forks; f++) { let p = P[2 + R() * (N - 4) | 0].clone(), d = dir.clone().addScaledVector(e1, (R() - .5) * 3).addScaledVector(e2, (R() - .5) * 3).normalize(); for (let i = 0; i < 5; i++) { const q = p.clone().addScaledVector(d, L * .045).add(V(R() - .5, R() - .5, R() - .5).multiplyScalar(L * .035)); str.seg(p, q, r * w * .55 * (1 - i / 6)); p = q; } } }
  }

  // ------------------------------------------------------------------ the works, the freeway and the city
  function campus(S, M) {
    const g = new T.Group(); g.name = 'Works'; S.add(g); const b = bag(), R = rng(88);
    { const p = new T.PlaneGeometry(6000, 6000); p.rotateX(-PI / 2); const m = new T.Mesh(p, new T.MeshStandardMaterial({ color: '#3a3d43', emissive: C('#12141a'), roughness: .95 })); m.receiveShadow = true; m.userData.noContact = true; m.name = 'Ground'; S.add(m); }
    const hall = (x, z, w, d, h, saw) => { b.box(M.wallA, '#d8d0c8', x, h / 2, z, w, h, d).box(M.conc, '#3c3f43', x, h + .1, z, w + .5, .3, d + .5); if (saw) for (let i = 0, n = Math.round(d / 9); i < n; i++) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(9, 0); s.lineTo(0, 4); const q = new T.ExtrudeGeometry(s, { depth: w - 1, bevelEnabled: false }); b.add(M.dull, q, at(x + w / 2 - .5, h + .2, z - d / 2 + i * 9, 0, -PI / 2, 0), '#4b5258'); b.box(M.warm, '#fff', x, h + 2.1, z - d / 2 + i * 9 - .06, w - 3, 1.5, .06); } else for (let i = 0; i < 5; i++) b.box(M.dull, '#555c62', x + (R() - .5) * w * .8, h + 1.1, z + (R() - .5) * d * .7, 3 + R() * 4, 2, 2 + R() * 3); };
    const office = (x, z, w, d, h) => b.box(M.wallB, '#c8d0d8', x, h / 2, z, w, h, d).box(M.conc, '#3c3f43', x, h + .3, z, w + .6, .8, d + .6).box(M.dull, '#555c62', x, h + 2, z, w * .4, 3, d * .4);
    hall(-86, -34, 60, 54, 13, true); hall(-20, -88, 74, 45, 12, true); hall(88, -52, 62, 63, 14, true); hall(-92, -106, 56, 36, 11); hall(64, -122, 48, 36, 12, true); office(-66, 34, 30, 22, 17); office(74, 22, 36, 20, 24); office(-140, -20, 26, 44, 32); office(136, -8, 24, 40, 40); hall(150, -96, 44, 60, 12);
    for (const [x, z, h] of [[34, -66, 46], [44, -66, 46], [54, -66, 46]]) { b.add(M.out, new T.CylinderGeometry(1.9, 2.9, h, 24), at(x, h / 2, z), '#a3968c'); for (const k of [.72, .82, .92]) b.add(M.conc, new T.CylinderGeometry(2.13 - k * .1, 2.2 - k * .1, 1.6, 24), at(x, h * k, z), '#8a2f24'); for (const q of [-1, 1]) b.box(M.red, '#fff', x + q * 1.9, h + .2, z, .5, .5, .5); }
    for (let i = 0; i < 6; i++) { const x = -52 + (i % 3) * 13, z = -54 - (i / 3 | 0) * 0 - (i > 2 ? 13 : 0); if (i < 3) { b.add(M.dull, new T.SphereGeometry(5, 24, 16), at(x, 7.4, z), '#9aa1a6'); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.rod(M.dull, DARK, [x + Math.cos(a) * 4.8, 0, z + Math.sin(a) * 4.8], [x + Math.cos(a) * 4.6, 7.4, z + Math.sin(a) * 4.6], .2, 6); } b.add(M.warm, new T.SphereGeometry(.3, 8, 6), at(x, 13, z)); } }
    // pipe bridge from the hall, yard lamps, containers
    for (let i = 0; i < 12; i++) { const z = -28 - i * 8; b.rod(M.dull, '#4b5157', [-6, 0, z], [-6, 9, z], .2, 6).rod(M.dull, '#4b5157', [-1, 0, z], [-1, 9, z], .2, 6).box(M.dull, '#4b5157', -3.5, 9, z, 6, .3, .3); } for (let i = 0; i < 4; i++) b.rod(M.paint, ['#8a9298', '#a24a2a', '#4e7a80', '#8a9298'][i], [-5.4 + i * 1.3, 9.6, -27], [-5.4 + i * 1.3, 9.6, -122], .36, 8);
    const lamps = []; for (let i = 0; i < 64; i++) { const x = lerp(-150, 150, (i % 16) / 15) + R() * 6, z = [30, -30, -70, -132][i >> 4] + R() * 6; if (Math.abs(x) < 38 && z > -34) continue; b.rod(M.dull, DARK, [x, 0, z], [x, 9.4, z], .1, 5); b.box(M.warm, '#fff', x, 9.4, z, .9, .2, .5); lamps.push([x, z]); }
    for (let i = 0; i < 70; i++) b.box(M.dull, ['#8a3b2a', '#2f5b66', '#8f979d', '#a5782a', '#48604a'][R() * 5 | 0], 30 + (i % 10) * 7 + R(), 1.35 + (i % 3 ? 0 : 2.7), 44 + (i / 10 | 0) * 3.2, 6.1, 2.6, 2.44);
    b.into(g, 'Works', { cast: false });
    { const p = new T.PlaneGeometry(26, 26); p.rotateX(-PI / 2); const o = new T.InstancedMesh(p, new T.MeshBasicMaterial({ map: glowTex, color: '#6b4a26', transparent: true, blending: T.AdditiveBlending, depthWrite: false }), lamps.length); lamps.forEach(([x, z], i) => o.setMatrixAt(i, at(x, .06, z))); o.userData.keep = o.userData.noContact = true; o.name = 'Lamplight'; g.add(o); }

    // the freeway, on columns behind the works
    const f = bag(), FZ = -176, FY = 11; f.box(M.conc, '#5a5c5f', 0, FY - .6, FZ, 2600, 1.2, 30).box(M.conc, '#77797b', 0, FY + .5, FZ + 15, 2600, 1, .4).box(M.conc, '#77797b', 0, FY + .5, FZ, 2600, 1, .6).box(M.conc, '#77797b', 0, FY + .5, FZ - 15, 2600, 1, .4); for (let i = -30; i <= 30; i++) f.box(M.conc, '#5a5c5f', i * 40, FY / 2, FZ, 2.4, FY, 12).rod(M.dull, DARK, [i * 40 + 20, FY, FZ], [i * 40 + 20, FY + 10, FZ], .16, 5).box(M.warm, '#fff', i * 40 + 20, FY + 10, FZ + 2, .8, .2, 1.6).box(M.warm, '#fff', i * 40 + 20, FY + 10, FZ - 2, .8, .2, 1.6);
    // the city past it: low blocks, then downtown, then hills
    for (let i = 0; i < 900; i++) { const x = (R() - .5) * 2600, z = -230 - R() * 1300, h = 6 + R() * R() * 22; f.box(M.city, ['#8a8f98', '#a09488', '#77808a'][i % 3], x, h / 2, z, 16 + R() * 30, h, 14 + R() * 26); } for (let i = 0; i < 74; i++) { const a = (R() + R() + R()) / 3 - .5, x = 210 + a * 620, z = -900 - R() * 330, h = 60 + Math.pow(R(), 1.6) * 230 * (1 - Math.abs(a) * 1.3); f.box(M.city, ['#8a8f98', '#77808a', '#6f7f90'][i % 3], x, h / 2, z, 28 + R() * 26, h, 28 + R() * 22); if (h > 130) f.box(M.red, '#fff', x, h + 2, z, 2, 3, 2); }
    { const p = [], n = 90; for (let i = 0; i <= n; i++) { const x = -3200 + i * 6400 / n; p.push([x, 70 + 150 * Math.abs(Math.sin(i * .21) * .6 + Math.sin(i * .53 + 1) * .4) + R() * 16]); } const s = new T.Shape(); s.moveTo(-3200, 0); p.forEach(q => s.lineTo(...q)); s.lineTo(3200, 0); const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: '#10141c', fog: false })); m.position.z = -2300; m.name = 'Hills'; m.userData.noContact = true; S.add(m); }
    f.into(g, 'City', { cast: false }); { const L = [...Array(1500)].map(() => [(R() - .5) * 3000, 3 + R() * 9, -230 - R() * 1500]); const o = new T.InstancedMesh(new T.BoxGeometry(1.5, 1, 1.5), new T.MeshBasicMaterial({ color: '#d9a35c' }), L.length); L.forEach((q, i) => { o.setMatrixAt(i, at(...q)); o.setColorAt(i, C(i % 5 ? '#ffb765' : '#cfe0ff')); }); o.name = 'City lights'; o.userData.keep = o.userData.noContact = true; g.add(o); }
    // traffic
    const n = 260, cars = [...Array(n)].map((_, i) => ({ d: i % 2 ? 1 : -1, x: R() * 2400, z: 3.2 + (i % 8 >> 1) * 3.2, v: 17 + R() * 8 })), mk = (geo, mat, name) => { const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; o.name = name; o.userData.keep = o.userData.dynamic = o.userData.noContact = true; g.add(o); return o; };
    const body = mk(new T.BoxGeometry(4.5, 1.4, 1.9), new T.MeshStandardMaterial({ color: '#3b4046', roughness: .4, metalness: .5 }), 'Cars'), front = mk(new T.BoxGeometry(.3, .5, 1.7), new T.MeshBasicMaterial({ color: C('#fff1d0').multiplyScalar(1.8) }), 'Headlights'), rear = mk(new T.BoxGeometry(.3, .4, 1.7), new T.MeshBasicMaterial({ color: C('#ff2614').multiplyScalar(1.6) }), 'Tail lights');
    const mx = new T.Matrix4(); return t => { cars.forEach((c, i) => { const x = ((c.x + c.v * t) % 2400 - 1200) * c.d, z = FZ + c.d * c.z; body.setMatrixAt(i, mx.makeTranslation(x, FY + .8, z)); front.setMatrixAt(i, mx.makeTranslation(x + c.d * 2.3, FY + .75, z)); rear.setMatrixAt(i, mx.makeTranslation(x - c.d * 2.3, FY + .85, z)); }); for (const o of [body, front, rear]) o.instanceMatrix.needsUpdate = true; };
  }

  // ------------------------------------------------------------------ the loop
  // Tracks of [second, value]; values are numbers or lists, eased from one to the next and round the loop.
  const track = (t, K) => { let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const a = K[i], b = K[i + 1] || [LOOP, K[0][1]], u = sm(a[0], b[0], t); return Array.isArray(a[1]) ? a[1].map((v, j) => lerp(v, b[1][j], u)) : lerp(a[1], b[1], u); };
  // Where each slot stands (x, height of the feet over the deck, z) and how it leans (pitch, yaw, roll). Both are seen side by side from
  // every bearing the camera can be swung to. The gun fires (1.4 to 3), the repulsor answers (5 to 7), the reactor runs away (9 to 13).
  const PLAY = {
    mark: [[0, [4.6, .8, 3.3]], [2.4, [5.2, 1.3, 2.9]], [4.4, [4.3, 1.5, 3.3]], [5.2, [4.4, 1.5, 3.3]], [7, [4.7, 1.55, 3.2]], [9, [3.7, 2.6, 2.6]], [11.5, [3.9, 2.9, 2.6]], [14, [4.8, 1.2, 3.3]]],
    markLean: [[0, [.06, -1.0, 0]], [2.4, [-.05, -1.02, -.16]], [4.4, [.04, -1.05, 0]], [5.2, [-.08, -1.05, 0]], [7, [-.12, -1.05, 0]], [9, [.16, -1.1, .08]], [11.5, [.12, -1.0, -.06]], [14, [.05, -1.0, 0]]],
    // heavy steps: it settles after each. A push back while the beam is on it
    monger: [[0, [-7, 0, 7]], [.5, [-7, 0, 7]], [1.1, [-6.35, .08, 6.75]], [1.4, [-6.2, 0, 6.7]], [3.2, [-6.2, 0, 6.7]], [3.8, [-5.55, .08, 6.45]], [4.1, [-5.4, 0, 6.4]], [5, [-5.4, 0, 6.4]], [6.4, [-5.75, 0, 6.55]], [8, [-5.75, 0, 6.55]], [13, [-5.9, 0, 6.6]], [14.6, [-6.6, .06, 6.85]]],
    mongerLean: [[0, [0, 1.45, 0]], [1.1, [.04, 1.45, .04]], [1.4, [0, 1.45, 0]], [3.8, [.04, 1.45, -.04]], [4.1, [0, 1.45, 0]], [5, [0, 1.45, 0]], [6, [-.12, 1.42, .03]], [7.6, [0, 1.45, 0]], [10.5, [-.05, 1.4, -.03]], [13, [0, 1.45, 0]]],
    gun: [[0, 0], [1.2, 0], [1.6, 1], [2.8, 1], [3.3, 0]], beam: [[0, 0], [4.3, 0], [5, 1], [6.9, 1], [7.6, 0]], thrust: [[0, .6], [2, .8], [5, .75], [8.6, 1], [11.5, .85], [14, .6]], load: [[0, .55], [5, .8], [8, 1], [10.6, 1.9], [13.2, 1.9], [15, .8]],
  };
  function act(t, now) { const s = ((t % LOOP) + LOOP) % LOOP; now.s = s; for (const k in PLAY) now[k] = track(s, PLAY[k]); now.load *= 1 + .06 * Math.sin(t * 2.3); now.mark[1] += Math.sin(t * 1.9) * .05; now.markLean[2] += Math.sin(t * 1.3) * .02; return now; }

  // What an armor's nodes give off. Built only for a slot that is filled; one update a frame.
  function armorFx(S, u, halo, lamp, armors) {
    const { mark, monger } = armors, up = V(0, 1, 0), out = V(0, 0, 1), O = V(), H = V(), dir = V(), runs = [];
    // a flame out of a thruster, along its +z
    const cone = new T.CylinderGeometry(.5, 1, 1, 18, 6, true); cone.rotateX(PI / 2); cone.scale(1, 1, -1); cone.translate(0, 0, .5);
    const jet = () => { const k = { value: 0 }, m = fx(cone, { t: u.t, k }, 'varying vec2 w; varying vec3 n, e; varying float z; void main(){ w = uv; z = position.z; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }',
      `varying vec2 w; varying vec3 n, e; varying float z; uniform float t, k; ${NOISE} void main(){ float f = pow(abs(dot(normalize(n), normalize(e))), 1.4), s = .7 + .45 * noise(vec2(w.x * 9., z * 4. - t * 5.)); gl_FragColor = vec4(mix(vec3(1.2, 1.35, 1.5), vec3(.22, .5, 1.1), smoothstep(0., .5, z)) * f * s * pow(1. - z, 1.5) * k, 1.);`, 'Thruster'); m.renderOrder = 5; S.add(m); return { m, k }; };
    for (const a of [mark, monger]) { if (!a) continue; const big = a === mark ? 1 : 1.5;
      for (const e of a === mark ? a.ends('thruster') : []) { const j = jet(), h = halo('#a9d8ff', .8); runs.push(() => { const k = u.now.thrust; j.m.position.copy(e.p); j.m.quaternion.setFromUnitVectors(out, e.d); j.m.scale.set(.085, .085, .35 + .75 * k); j.k.value = 1.1 * k; h.position.copy(e.p).addScaledVector(e.d, .06); h.material.opacity = .55 * k; }); }
      for (const e of a.ends('reactor')) { const h = halo(a === mark ? '#bfe6ff' : '#cfe8ff', .75 * big); runs.push(() => { h.position.copy(e.p).addScaledVector(e.d, .06); h.material.opacity = .7; }); }
      for (const e of a.ends('repulsor')) { const h = halo('#bfe6ff', .5); runs.push(() => { h.position.copy(e.p).addScaledVector(e.d, .05); h.material.opacity = .3 + .5 * u.now.beam * (e === shot ? 1 : 0); }); } }
    const pads = mark?.ends('thruster') || [], under = pads.length ? lamp('#a9d4ff', 0, 9, 0, RY, 0) : null, palms = mark?.ends('repulsor') || [], shot = palms.find(e => /right/.test(e.name)) || palms[0], guns = monger?.ends('gun') || [];
    // where a shot along d ends: on the other armor if it is there and in reach of the pose, else on the deck, or 14 m out
    const chest = a => { const c = a.ends('reactor')[0]; return c ? O.copy(c.p) : O.copy(a.root.position).setY(a.root.position.y + a.tall * .68); };
    const aim = (e, foe, far) => { if (foe) { dir.copy(chest(foe)).sub(e.p).normalize(); if (dir.angleTo(e.d) < .6) return { on: true, p: H.copy(O) }; } const L = e.d.y < -.02 ? Math.min(far, (RY + .05 - e.p.y) / e.d.y) : far; return { on: L < far, p: H.copy(e.p).addScaledVector(e.d, L) }; };
    let ray, rk, gEnd, lEnd; if (shot) { const g = new T.CylinderGeometry(1, 1, 1, 14, 1, true); g.translate(0, .5, 0); rk = { value: 0 };
      ray = fx(g, { t: u.t, k: rk }, 'varying vec2 w; varying vec3 n, e; void main(){ w = uv; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }', `varying vec2 w; varying vec3 n, e; uniform float t, k; ${NOISE} void main(){ float f = abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4((vec3(.16, .42, 1.) * pow(f, 1.5) + vec3(1.1, 1.2, 1.3) * smoothstep(.72, 1., f)) * (.8 + .4 * noise(vec2(w.y * 22. - t * 9., 3.))) * k, 1.);`, 'Repulsor beam'); ray.renderOrder = 5; S.add(ray); gEnd = halo('#bfe2ff', 2.2); lEnd = lamp('#a8d2ff', 0, 14, 0, RY + 2, 4); }
    const flare = guns.map(() => halo('#ffc27a', 1)), lGun = guns.length ? lamp('#ffb468', 0, 10, 0, RY + 2, 5) : null;
    return { hit: { k: 0, p: V() }, chest: monger ? () => chest(monger) : null, run(t, strands) {
      const { now } = u; for (const a of [mark, monger]) if (a) { const k = a === mark ? 'mark' : 'monger', p = now[k], r = now[k + 'Lean']; a.root.position.set(p[0], RY + p[1], p[2]); a.root.rotation.set(r[0], r[1], r[2], 'YXZ'); a.pose(now, t); } for (const f of runs) f();
      if (under) { under.position.copy(pads[0].p).addScaledVector(pads[0].d, .5); under.intensity = 2.2 * now.thrust; }
      this.hit.k = 0; if (shot) { const { on, p } = aim(shot, monger, 14), L = p.distanceTo(shot.p), k = now.beam; ray.position.copy(shot.p); ray.quaternion.setFromUnitVectors(up, dir.copy(p).sub(shot.p).normalize()); ray.scale.set(.05 + .035 * k, L, .05 + .035 * k); rk.value = k * 1.5; ray.visible = k > .01; if (on) { this.hit.k = k; this.hit.p.copy(p).addScaledVector(dir, -.12); } gEnd.position.copy(this.hit.p); gEnd.material.opacity = .8 * this.hit.k; lEnd.position.copy(this.hit.p).addScaledVector(dir, -.7); lEnd.intensity = 3.6 * this.hit.k; }
      guns.forEach((e, i) => { const k = now.gun, { p } = aim(e, null, 26), L = p.distanceTo(e.p); flare[i].position.copy(e.p).addScaledVector(e.d, .12); flare[i].material.opacity = .85 * k; if (k > .02) for (let n = 0; n < 7; n++) { const a = ((n / 7 + t * 1.1) % 1) * L; if (a + 1.1 < L) strands.seg(O.copy(e.p).addScaledVector(e.d, a), H.copy(e.p).addScaledVector(e.d, a + 1.1), .02 * k); } });
      if (lGun) { lGun.position.copy(guns[0].p).addScaledVector(guns[0].d, .3); lGun.intensity = 2.4 * now.gun; }
    } };
  }

  // ------------------------------------------------------------------ places to stand: [eye], [looked at], field of view; heights from the deck
  const SPOTS = { '': [[-3.4, 6.6, 22], [-2.3, 2.5, 2.4], 42], low: [[5.2, 1.7, 13.2], [-1.6, 2.3, 2.2], 46], reactor: [[-2, 12.6, 9.6], [0, -2.2, -9.4], 50], works: [[34, 24, 58], [-4, -1, -12], 46], mark: [[.6, 3.1, 9.4], [4.4, 2.5, 3.2], 40], monger: [[.8, 2.6, 13], [-5.5, 1.7, 6.5], 40] };
  async function build(S) {
    S.key = 'starkroof'; S.year = 2008; S.anchors = S.anchors || {}; const q = new URLSearchParams(location.search), tall = innerWidth < innerHeight * .8, pause = SC._h.pause, D = SC.starkroof;
    const pre = { tod: 'night', weather: 'clear', sky: { top: '#0a1020', mid: '#26283a', bot: '#1b1c26', fog: '#23243a', stars: 1, near: 260, far: 3000 }, li: { sky: '#7f90b8', ground: '#3a3038', hemi: .9, sunCol: '#b4c1e4', sun: .6, dir: [.45, .75, .5] }, lit: 1, exp: 1.2 };
    const p = LOOK.pick(S, 'starkroof', { starkroof: pre }); S._pre = pre; K.sky(S, pre.sky); K.lights(S, { ...pre.li, size: 60, at: [0, RY, 0] }); S.exposure = p.exp || 1.2; await pause();
    const M = surfaces(); await pause(); const hall = roof(S, M); await pause(); const core = reactor(S, M); await pause(); const traffic = campus(S, M); await pause();
    const armors = { mark: await STARK_ARMOR.place(S, 'markIII'), monger: await STARK_ARMOR.place(S, 'ironMonger') }; await pause();
    const now = {}, u = { t: { value: 0 }, k: { value: 1 }, now };
    fires(S, [[9.8, 11, 1.5, 2.6], [-19, -3.6, 2, 4.2], [17, 2.8, 1.5, 3], [-12.6, 8.4, 1, 1.7], [12.4, -1.2, 1.1, 2.2], [24, -10, 1.6, 3.4], [-5, -19.6, 1.8, 3.6], [-86, -30, 5, 11, 15]], u);
    smoke(S, [[9.8, RY + 1.6, 10.8, 1.2, 15, 18, '#34333b', .5], [-19, RY + 2.6, -4, 2, 34, 40, '#302f38', .75], [17, RY + 1.8, 2.6, 1.6, 26, 28, '#34333b', .6], [24, RY + 2, -10, 1.8, 32, 30, '#302f38', .7], [-5, RY + 2, -20, 2, 32, 34, '#30333a', .65], [-86, 20, -30, 7, 90, 40, '#2c2c35', .75], [0, RY - 2, -9, 5, 22, 26, '#3d4f5e', .16], [34, 46, -66, 3, 40, 14, '#4a4c56', .32], [44, 46, -66, 3, 40, 14, '#4a4c56', .32]], u);
    // the plasma that gets out: a soft column over the ring
    const col = fx((() => { const g = new T.CylinderGeometry(6.4, 3.2, 74, 48, 1, true); g.translate(CORE.x, CORE.y + 36, CORE.z); return g; })(), u, 'varying vec2 w; varying vec3 n, e; void main(){ w = uv; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }',
      `varying vec2 w; varying vec3 n, e; uniform float t, k; ${NOISE} void main(){ float f = pow(abs(dot(normalize(n), normalize(e))), 2.2), s = noise(vec2(w.x * 20., w.y * 7. - t * .8)) * .6 + noise(vec2(w.x * 52., w.y * 20. - t * 1.7)) * .4; gl_FragColor = vec4(mix(vec3(.08, .3, .75), vec3(.55, .85, 1.), s) * f * (.3 + s) * pow(1. - w.y, 1.9) * max(0., k - .55) * .42, 1.);`, 'Vent'); col.renderOrder = 2; S.add(col);
    const arcs = strands(S, 900, '#9cc8ff', 2, 'Arcs'), sparks = strands(S, 440, '#ffb45e', 2.6, 'Sparks'), halo = (c, r) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: C(c), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(r); s.userData.keep = s.userData.noContact = s.userData.nycFx = true; s.renderOrder = 6; S.add(s); return s; };
    const gCore = halo('#4a90d8', 30); gCore.position.set(CORE.x, CORE.y + 1, CORE.z);
    const lamp = (c, i, r, x, y, z) => { const l = new T.PointLight(c, i, r, 1.5); l.position.set(x, y, z); S.add(l); return l; };
    const lCore = lamp('#9fd0ff', 6, 40, 0, RY + 1.4, -7.5), lFire = lamp('#ff8a3a', 3.4, 24, 9.8, RY + 1.8, 10.4), lFire2 = lamp('#ff8a3a', 4, 30, -17, RY + 2.4, -2), lKey = lamp('#ffe2bd', 3.6, 30, -3, RY + 7, 13), lKey2 = lamp('#dfe6ff', 3.4, 18, 7.5, RY + 6, 12.5);
    lamp('#ffcf9c', 5, 60, -6, 7, 34);   // yard floodlights on the front wall
    const bits = (() => { const R = rng(63); return { spark: [...Array(150)].map(() => ({ o: R(), v: V((R() - .5) * 7, 1 + R() * 5, (R() - .5) * 7), l: .5 + R() * .7 })), ember: [...Array(170)].map(() => ({ o: R(), x: (R() - .5) * 2, z: (R() - .5) * 2, w: R() * TAU, h: 4 + R() * 9, src: [[9.8, 11], [-19, -3.6], [17, 2.8], [12.4, -1.2], [-5, -19.6]][R() * 5 | 0] })) }; })();
    // glass and slabs falling out of the roof into the hall, turning as they go
    const fall = (() => { const R = rng(29), L = [...Array(190)].map((_, i) => ({ o: R(), x: lerp(-11, 11, R()), z: lerp(-18, -2, R()), h: 2 + R() * 4, k: .06 + R() * R() * .34, a: R() * 6, b: R() * 6 })), o = new T.InstancedMesh(new T.CylinderGeometry(1, 1, .08, 3), new T.MeshStandardMaterial({ color: '#d8e8f0', roughness: .1, metalness: .5 }), L.length); o.name = 'Falling glass'; o.frustumCulled = false; o.userData.keep = o.userData.dynamic = o.userData.noContact = true; S.add(o); return t => { L.forEach((e, i) => { const a = (e.o + t * .28) % 1, y = RY + e.h - a * a * 19; o.setMatrixAt(i, at(e.x, y, e.z, e.a + t * 2.2, e.b, t * 1.6 + e.a, [e.k, .3 * e.k + .04, e.k * .7])); }); o.instanceMatrix.needsUpdate = true; }; })();
    const AF = armorFx(S, u, halo, lamp, armors), A = V(), B = V(), dent = V(4.6, RY + .1, -1), stub = V(.32, RY + .95, 2.3), top = hall.masts.map(([x, z]) => V(x, RY + 4, z)), rim = [0, 1, 2, 3, 4].map(i => { const a = [2.4, .7, 4.0, 5.5, 4.75][i]; return V(CORE.x + Math.cos(a) * 9, CORE.y + 1.6, CORE.z - Math.sin(a) * 9); });
    S.up(t => {
      act(t, now); u.t.value = t; u.k.value = now.load; core.u.t.value = t; core.u.k.value = .55 + now.load * .5; traffic(t); fall(t);
      lCore.intensity = 1.9 + now.load * 1.7; gCore.material.opacity = .16 + .13 * now.load; const fl = .9 + .07 * Math.sin(t * 5.1) + .05 * Math.sin(t * 8.3); lFire.intensity = 3.4 * fl; lFire2.intensity = 4 * fl;
      arcs.start(); const r = .018 + .012 * now.load; bolt(arcs, rim[0], top[2], t, 1, r); bolt(arcs, rim[1], top[1], t, 2, r); bolt(arcs, rim[2], top[0], t, 3, r); bolt(arcs, rim[3], rim[4], t, 4, r * 1.2, .24, 3); bolt(arcs, A.set(CORE.x + 1, CORE.y + 1.7, CORE.z + 6.4), dent, t, 5, r); if (now.load > 1.2) { const k = sm(1.2, 1.7, now.load); bolt(arcs, rim[4], AF.chest ? AF.chest() : stub, t, 6, r * 1.3 * k, .14, 3); bolt(arcs, top[0], top[1], t, 7, r * k, .1, 4); } arcs.end();
      sparks.start(); AF.run(t, sparks);
      // sparks: where the reactor's arc strikes the deck, and where the beam lands
      const { hit } = AF; bits.spark.forEach((e, i) => { const on = hit.k > .05 && i % 3, o = on ? hit.p : dent, w = on ? hit.k : clamp(now.load * .6), a = (e.o + t / e.l * .7) % 1, k = a * e.l; A.copy(o).addScaledVector(e.v, k); A.y -= 4.9 * k * k; B.copy(A).addScaledVector(e.v, .035); B.y -= .34 * k; if (A.y > RY) sparks.seg(A, B, .012 * (1 - a) * w); });
      for (const e of bits.ember) { const a = (e.o + t * .16) % 1; A.set(e.src[0] + e.x + Math.sin(e.w + a * 7) * .7 + a * a * 4, RY + .6 + a * e.h, e.src[1] + e.z + Math.cos(e.w + a * 5) * .6); B.copy(A).add(V(.03, .07, 0)); sparks.seg(A, B, .016 * Math.sin(a * PI)); } sparks.end();
    });
    const [e, l, f] = SPOTS[D.spot || ''] || SPOTS['']; S.near = .2; S.far = 6000; S.camPlanned = true; S.swing = .35;   // running, the camera sways instead of circling the building
    S.cam = { p: [e[0], RY + e[1], e[2]], t: [l[0], RY + l[1], l[2]], fov: f }; if (tall && !D.spot) S.cam = { p: [1.6, RY + 8.6, 25.5], t: [-.7, RY + 1.6, 3], fov: 73 };
    // Both armors have to fit in what the event panel leaves open: its right edge is at 546 px, and up to 900 px wide it is a sheet at
    // the bottom. A squarer window takes a wider lens, up to 58 degrees, and from there the camera backs away.
    if (!tall && !D.spot) {
      const tan = d => Math.tan(d * PI / 360), open = innerWidth - (innerWidth > 900 ? 546 : 0), need = Math.max(tan(f), innerHeight / 2 * .77 / open), c = S.cam, back = Math.max(1, need / tan(58));
      c.fov = Math.atan(need / back) * 360 / PI; c.p = c.p.map((v, i) => c.t[i] + (v - c.t[i]) * back);
    }
    S.still = Number.isFinite(D.moment) ? D.moment : 5.75; S.stillFrom = S.still; S.maxPolar = 1.6; S.camFloor = RY + .4; S.solid = () => 0; S.orbit = { az: [-.8, .8], dist: [.5, 1.9], polar: [.6, 1.52] };
    S.label('Arc reactor', CORE.x, CORE.y + 2.4, CORE.z); S.label('Stark Industries', 88, 22, -52); S.label('Long Beach', 210, 300, -950);
    S.starkroof = { now, armors }; await pause(true); SC._h.batchScene(S);
  }
  SC.starkroof = { at: [33.77, -118.19], r: 900, sky: 0, bare: true, away: true, noClear: true, building: 'Building the rooftop', spots: Object.keys(SPOTS).slice(1), build };
})();
