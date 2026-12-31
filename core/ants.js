// 616 | Ants, at their true size in metres, for the scenes of Ant-Man. Load after core/lib.js and core/kit.js.
//
//   ANTS.ant(into, x, z, o)          one ant, facing +z, its feet at o.y (0). Returns a THREE.Group; also with into = null, not put anywhere
//     o.kind     'carpenter' (default), 'bullet', 'crazy' or 'fire'      o.winged   four wings (the ones Ant-Man rides)
//     o.size     body length in metres; unsaid, the kind's own           o.pose     'stand', 'walk' (o.phase 0..1 of a stride) or 'fly' (legs hang, wings beat)
//     o.ry       turn, as everywhere                                     o.fine     false: a lighter one, for more than about 6 cm away
//     o.coat     0..1: the silvery bloom of the film's ants            o.saddle   true: the metal plate on the back that Ant-Man rides on
//     group.userData.saddle: where a rider sits, [x, y, z] in the ant's own metres, on the back behind the head
//   ANTS.swarm(into, places, o)      many of one kind in a few draws. places: [{ x, y?, z, ry?, up?, size? }]; up: [x, y, z], the way its back points, for
//                                    ants on a wall or a cable (ry then turns it about that). They walk in four phases of the stride
//   ANTS.KINDS                       size and build of each
//
// Three legs are down at a time, front and hind of one side with the middle one of the other, as ants walk. Sizes are those of workers of each kind:
// carpenter about 12 mm, bullet 24, crazy 3, fire 4. The film draws them larger beside its 15 mm man: about 27, 30 and 10 (fire), by eye from a still; pass size. A flying carpenter ant is a queen or a male in life; in the film they are workers with wings.
// Shapes are simplified by eye: no species' key would accept them. The film's own ants were not copied.
window.ANTS = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, { cos, sin, max, min, abs, hypot } = Math, SIDES = [-1, 1], V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  // Everything below is in body lengths, from the jaws at z = .5 to the tail at z = -.5.
  //   head: [half width, half height, half length]   waist: how many nodes   tail: [half width, half height, half length]
  //   leg: length against the plain build   feeler: likewise   thin: how slim the middle of the body is   hair: how many bristles
  const KINDS = {
    carpenter: { size: .012, head: [.098, .078, .108], tail: [.122, .108, .19], nodes: 1, leg: 1, feeler: 1, thin: 1, hair: 90, col: ['#4a3a30', '#523a2c', '#382c26'], legs: '#8a4f2c', gloss: .42 },
    bullet: { size: .024, head: [.092, .076, .104], tail: [.1, .098, .18], nodes: 1, leg: 1.08, feeler: 1.05, thin: 1.12, hair: 210, col: ['#5c4236', '#5e4337', '#44332c'], legs: '#8b6448', gloss: .5, horns: true },
    crazy: { size: .003, head: [.076, .064, .1], tail: [.105, .096, .17], nodes: 1, leg: 1.36, feeler: 1.6, thin: .78, hair: 60, col: ['#57504a', '#5c544d', '#453f3b'], legs: '#8a7460', gloss: .36 },
    fire: { size: .004, head: [.1, .08, .105], tail: [.105, .1, .165], nodes: 2, leg: .95, feeler: .92, thin: .95, hair: 110, col: ['#9a4a24', '#a04f28', '#5e2816'], legs: '#a8602f', gloss: .3 },
  };
  const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, K.shared(f())); return cache.get(k); };
  const pits = () => once('pits', () => { const t = K.tex(K.cv(256, 256, g => { const R = K.rng(3); g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { const v = R() < .6 ? 50 : 230; g.fillStyle = `rgba(${v},${v},${v},${.1 + .2 * R()})`; const x = R() * 256, y = R() * 256, r = .8 + R() * 2.6; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 2.4, 0, 0, 7); g.fill(); } } }), 1); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.LinearEncoding; return t; });
  // coat: the silvery bloom of fine hairs the film's ants have, 0 to 1 (bare hide to steel)
  // Its relief is in metres of the scene, whatever the ant's scale: so there is one finish for each size, to two figures.
  const shell = (g, coat, size) => { const L = +size.toPrecision(2); return once(['shell', g, coat, L].join(), () => { const m = K.mat({ color: new T.Color('#ffffff').lerp(new T.Color('#d8dde2'), coat).multiplyScalar(1 + coat * 2.2), vertexColors: true, roughness: g + coat * .06, metalness: coat * .72, roughnessMap: pits(), bumpMap: pits(), bumpScale: .0006 * L }); m.name = 'ant'; return m; }); };

  // ---------- one body out of closed pieces, in one mesh with its colours in the corners
  function sculpt(R) {
    const pos = [], col = [], uv = [], idx = [], c = new T.Color();
    const put = (p, k, shade, u, v) => { pos.push(p.x, p.y, p.z); uv.push(u, v); col.push(c.r * shade * k, c.g * shade * k, c.b * shade * k); return pos.length / 3 - 1; };
    const weave = (base, rows, cols) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = base + j * (cols + 1) + i, b = a + 1, d = a + cols + 1, e = d + 1; idx.push(a, d, b, b, d, e); } };
    // An egg along z: shape(u, a) -> how far out, u from the tail end (0) to the front (1), a round it from the top.
    function egg(at, r, colour, nu, na, { tilt = 0, shape = () => 1, shade = () => 1 } = {}) {
      c.set(colour).convertSRGBToLinear?.(); const base = pos.length / 3, q = new T.Quaternion().setFromAxisAngle(V(1), tilt);
      for (let j = 0; j <= nu; j++) for (let i = 0; i <= na; i++) {
        const u = j / nu, t = u * PI, a = PI + i / na * 2 * PI, k = shape(u, a), p = V(sin(a) * sin(t) * r[0] * k, cos(a) * sin(t) * r[1] * k, -cos(t) * r[2]).applyQuaternion(q);
        put(p.add(V(...at)), 1, shade(u, a), i / na * Math.round(r[0] * 60), u * r[2] * 22);
      }
      weave(base, nu, na);
    }
    // A limb through points, a radius at each, closed at both ends.
    function limb(pts, rad, colour, na) {
      c.set(colour).convertSRGBToLinear?.(); const base = pos.length / 3, P = pts.map(p => V(...p)), n = P.length;
      // a thick end is a dome, not a flat cut: every joint shows one
      const cap = (i, o) => { const p = P[i], d = V().subVectors(p, P[i + o]).normalize(), r = rad[i], out = k => p.clone().addScaledVector(d, r * k); return r < .005 ? [[p, 0, i]] : [[out(.8), 0, i], [out(.68), r * .55, i], [out(.38), r * .88, i]]; };
      const rows = [...cap(0, 1)]; P.forEach((p, i) => rows.push([p, rad[i], i])); rows.push(...cap(n - 1, -1).reverse());
      for (const [p, r, i] of rows) {
        const d = P[min(n - 1, i + 1)].clone().sub(P[max(0, i - 1)]).normalize(), s = V().crossVectors(d, abs(d.y) > .9 ? V(1) : V(0, 1)).normalize(), t = V().crossVectors(s, d);
        for (let k = 0; k <= na; k++) { const a = -k / na * 2 * PI; put(p.clone().addScaledVector(s, cos(a) * r).addScaledVector(t, sin(a) * r), 1, 1, k / na, i * .35); }
      }
      weave(base, rows.length - 1, na);
    }
    function done() {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      // no seam where a piece closes: corners at one place share one normal
      const N = g.attributes.normal, at = new Map(); for (let i = 0; i < N.count; i++) { const k = [0, 1, 2].map(q => Math.round(pos[i * 3 + q] * 1e5)).join(); const v = at.get(k); if (!v) at.set(k, [i]); else v.push(i); }
      for (const v of at.values()) if (v.length > 1) { let x = 0, y = 0, z = 0; for (const i of v) { x += N.getX(i); y += N.getY(i); z += N.getZ(i); } const l = hypot(x, y, z) || 1; for (const i of v) N.setXYZ(i, x / l, y / l, z / l); }
      g.computeBoundingSphere(); return g;
    }
    return { egg, limb, done, pos };
  }

  const H = .2;                       // how high the middle of the body is carried
  const HIPS = [.15, .06, -.03], FEET = [[.27, .43], [.4, .05], [.34, -.42]], KNEES = [[.2, .3], [.27, .1], [.24, -.2]];
  function body(kind, pose, step, fine) {
    const B = KINDS[kind], R = K.rng(kind.length * 31 + 7), M = sculpt(R), [cHead, cMid, cTail] = B.col, n = fine ? 1 : .5, N = k => max(5, Math.round(k * n)), w = B.thin;
    const zh = .5 - .035 - B.head[2], yh = H + .012, flies = pose === 'fly';
    // Head: broad behind, narrower at the jaws, a shallow notch at the back.
    M.egg([0, yh, zh], B.head, cHead, N(22), N(26), { tilt: .42, shape: (u, a) => (1.06 - .3 * u * u) * (1 - .1 * max(0, cos(a)) * max(0, .3 - u)), shade: u => .85 + .3 * u });
    for (const s of SIDES) {
      M.egg([s * B.head[0] * .84, yh + .022, zh + .02], [.017, .021, .025], '#050506', N(10), N(12), { tilt: .42 });
      // jaws: two curved blades that meet in front
      M.limb([[s * .045, yh - .05, zh + .075], [s * .056, yh - .066, zh + .11], [s * .034, yh - .076, zh + .142], [s * .006, yh - .08, zh + .15]], [.017, .016, .011, .003], B.legs, N(9));
      // feelers: a long first joint up and out, then the bend, then a chain of small ones forward
      const f = B.feeler, r = .0085, k = [s * (.045 + .1 * f), yh + .05 + .05 * f, zh + .06 + .05 * f];
      M.limb([[s * .026, yh + .012, zh + .088], [s * .06, yh + .05, zh + .09], k], [r, r * .85, r * 1.05], B.legs, N(8));
      const tip = [], rad = [], J = fine ? 22 : 8; for (let i = 0; i <= J; i++) { const u = i / J; tip.push([k[0] + s * .05 * f * sin(u * 2.2), k[1] - .075 * f * u * u - .01 * u, k[2] + .2 * f * u]); rad.push((i % 2 ? .0076 : .0069) * (1 + .3 * u) * (i === J ? .55 : 1)); }
      M.limb(tip, rad, B.legs, N(8));
    }
    // Middle: neck, the high front plate, and the lower part that runs down to the waist.
    M.limb([[0, H - .002, zh - .07], [0, H, .2]], [.028, .036], cMid, N(12));
    M.egg([0, H + .02, .125], [.07 * w, .074 * w, .098], cMid, N(16), N(20), { shade: (u, a) => .9 + .2 * max(0, cos(a)) });
    M.egg([0, H + .008, .025], [.056 * w, .064 * w, .092], cMid, N(14), N(18), { tilt: .16 });
    M.egg([0, H - .004, -.055], [.05 * w, .058 * w, .066], cMid, N(12), N(16), { tilt: .3 });
    if (B.horns) for (const s of SIDES) { M.limb([[s * .045, H + .06, .16], [s * .075, H + .105, .165], [s * .092, H + .15, .15]], [.02, .011, .001], cMid, N(10)); M.limb([[s * .03, yh + .055, zh - .075], [s * .05, yh + .1, zh - .1]], [.018, .001], cHead, N(9)); }
    // Waist: a stalk with one upright scale on it, or two knobs.
    M.limb([[0, H - .022, -.09], [0, H - .03, -.14], [0, H - .022, -.185]], [.022, .016, .024], cMid, N(10));
    for (let i = 0; i < B.nodes; i++) M.egg([0, H + .004, -.128 - i * .038], [.036, B.nodes > 1 ? .03 : .046, B.nodes > 1 ? .018 : .017], cMid, N(10), N(14));
    // Tail: rings, each a little under the one before it, with a paler rim.
    const zt = -.5 + B.tail[2], rings = 5, ring = u => { const p = (1 - u) * rings; return p - Math.floor(p); };
    M.egg([0, H + .012, zt], B.tail, cTail, N(56), N(28), { tilt: -.1, shape: u => (1 - .16 * (1 - u) ** 3) * (1 - .035 * ring(u)), shade: u => ring(u) > .88 ? 2.1 : 1 });
    M.limb([[0, H - .012, -.485], [0, H - .024, -.515]], [.012, .002], cTail, N(8));
    // Legs: hip, thigh up to a high knee, shin down, a foot of small joints with two claws.
    for (let i = 0; i < 3; i++) for (const s of SIDES) {
      const L = B.leg, air = !flies && pose === 'walk', tri = (i + (s > 0 ? 1 : 0)) % 2, ph = ((step || 0) + tri * .5) % 1, swing = air ? (ph < .5 ? cos(ph * 2 * PI) : -cos((ph - .5) * 2 * PI)) * .07 : 0, lift = air && ph >= .5 ? sin((ph - .5) * 2 * PI) * .05 : 0;
      const hip = [s * .038 * w, H - .05, HIPS[i]], root = [s * .062 * w, H - .074, HIPS[i] + (i - 1) * -.012];
      let foot = [s * (.06 + (FEET[i][0] - .06) * L), lift, FEET[i][1] * (.55 + .45 * L) + swing], knee = [s * (.05 + (KNEES[i][0] - .05) * L), H + .1 * L + lift * .5, KNEES[i][1] + swing * .4];
      if (flies) { knee = [s * .17 * L, H - .05, HIPS[i] + (1 - i) * .09]; foot = [s * .15 * L, H - .3 * L, HIPS[i] + (.6 - i) * .22]; }
      const heel = [foot[0] * .86 + knee[0] * .14, foot[1] + (flies ? .07 : .034), foot[2] * .86 + knee[2] * .14], mix = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u);
      M.limb([hip, root], [.024, .017], B.legs, N(10));
      M.limb([root, mix(root, knee, .35), mix(root, knee, .85), knee], [.013, .019, .013, .0125], B.legs, N(10));
      M.limb([knee, mix(knee, heel, .2), mix(knee, heel, .8), heel], [.0125, .0105, .0115, .008], B.legs, N(9));
      const toes = [], rad = [], J = fine ? 8 : 3; for (let j = 0; j <= J; j++) { const u = j / J, p = mix(heel, [foot[0], foot[1] + .006, foot[2]], u); toes.push(p); rad.push(j % 2 ? .0068 : .0052); } M.limb(toes, rad, B.legs, N(7));
      if (fine) {
        for (const e of SIDES) M.limb([[foot[0], foot[1] + .007, foot[2]], [foot[0] + s * .014, foot[1] + .01, foot[2] + e * .008], [foot[0] + s * .024, foot[1] + .001, foot[2] + e * .012]], [.0035, .0028, .0006], B.legs, 5);
        M.limb([heel, mix(heel, foot, .35).map((v, k) => v + (k === 1 ? .004 : 0))], [.003, .0006], B.legs, 4);      // the spur at the shin's end
        for (let j = 0; j < 9; j++) { const p = mix(knee, heel, .15 + .08 * j), q = R() * 6; M.limb([p, [p[0] + cos(q) * .022, p[1] - .012, p[2] + sin(q) * .022]], [.0014, .0004], '#6b5138', 3); }
      }
    }
    // Bristles, standing on the tail, the back and the head, leaning backwards.
    if (fine) for (let i = 0; i < B.hair; i++) {
      const t = R(), [o, r, z0] = t < .62 ? [B.tail, B.tail, zt] : t < .84 ? [[.066 * w, .07 * w, .09], 0, .1] : [B.head, 0, zh], a = (R() - .5) * 3.4, u = .12 + .76 * R(), k = sin(u * PI), y0 = t < .62 ? H + .012 : t < .84 ? H + .018 : yh;
      const p = [sin(a) * k * o[0] * .97, y0 + cos(a) * k * o[1] * .97, z0 - cos(u * PI) * o[2]], len = .028 + .026 * R(), d = V(sin(a) * k, cos(a) * k, -cos(u * PI) * .4 - .45).normalize().multiplyScalar(len);
      M.limb([p, [p[0] + d.x, p[1] + d.y, p[2] + d.z]], [.0017, .0004], '#8a6c48', 3);
    }
    return M.done();
  }

  // The metal plate a rider sits on: laid over the back, in three parts, with a rim at the front.
  const PLATE = () => once('plate', () => K.mat({ color: '#c9c3bd', roughness: .34, metalness: .9, side: T.DoubleSide }));
  const saddle = () => once('saddle', () => {
    const pos = [], idx = [], add = (z0, z1, wide, lift) => { const base = pos.length / 3, nu = 6, nv = 20; for (let j = -1; j <= nu + 1; j++) for (let i = 0; i <= nv; i++) { const e = j < 0 || j > nu, u = min(1, max(0, j / nu)), z = z0 + (z1 - z0) * u, a = (i / nv * 2 - 1) * wide * (1 - .25 * (1 - u)), k = Math.sqrt(max(0, 1 - ((z - .115) / .12) ** 2 * .8)), r = (e ? -.004 : lift) + (j === nu ? .006 : 0); pos.push(sin(a) * (.074 * k + r), H + .02 + cos(a) * (.079 * k + r), z); if (i && j >= 0) { const q = base + (j + 1) * (nv + 1) + i, p = q - nv - 1; idx.push(p - 1, q - 1, p, p, q - 1, q); } } };
    add(.03, .1, 1.15, .012); add(.085, .15, 1.3, .017); add(.14, .19, 1.05, .014); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });

  // ---------- wings: clear skin with dark veins. In flight each is drawn a few times over its beat, fainter: the eye never sees one still.
  const skin = (o, k) => once(['wing', o, k].join(), () => {
    const paint = K.cv(512, 192, g => {
      g.clearRect(0, 0, 512, 192); g.fillStyle = 'rgba(150,128,96,.24)'; g.fillRect(0, 0, 512, 192); g.lineCap = 'round';
      const vein = (w, ...p) => { g.strokeStyle = 'rgba(64,40,20,.95)'; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); g.stroke(); };
      vein(7, 0, 90, 200, 22, 380, 18, 470, 26, 508, 70); vein(5, 0, 96, 180, 62, 300, 60); vein(4, 300, 60, 380, 52, 420, 20); vein(4, 0, 104, 180, 120, 330, 132); vein(3, 210, 66, 226, 96, 214, 122); vein(3, 300, 60, 316, 90, 420, 104); vein(3, 330, 60, 330, 100, 322, 131);
      g.fillStyle = 'rgba(52,32,18,.9)'; g.beginPath(); g.ellipse(322, 25, 30, 8, -.04, 0, 7); g.fill();
    });
    const m = K.mat({ color: '#ffffff', map: K.tex(paint), roughness: .12, metalness: .3, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false }); m.name = 'ant wing'; return m;
  });
  const sheet = (len, wide) => once(['sheet', len, wide].join(), () => {
    const nu = 18, nv = 5, pos = [], uv = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, lead = -.1 * sin(u * PI * .5), back = wide * sin(min(1, u * 1.18 + .06) * PI * .62) * (u > .86 ? Math.sqrt(max(0, 1 - ((u - .86) / .14) ** 2)) : 1);
      pos.push(u * len, .012 * sin(v * PI * 4) * u * (1 - u), (lead * wide + back * v) * -1); uv.push(u, 1 - v);
      if (i && j) { const a = i * (nv + 1) + j, b = a - nv - 1; idx.push(a, a - 1, b, b, a - 1, b - 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
  function wings(flies) {
    const out = new T.Group(); out.name = 'wings';
    for (const s of SIDES) for (const [len, wide, z, y, back] of [[.92, .27, .085, .088, .1], [.6, .2, .03, .08, .42]]) {
      const beats = flies ? [-.5, -.12, .3, .72] : [.1];
      for (const b of beats) {
        const root = new T.Group(), w = new T.Mesh(sheet(len, wide), skin(flies ? .4 : .92, 0)); root.position.set(s * .03, H + y, z);
        root.scale.x = s; root.rotation.set(0, 0, 0); w.rotation.order = 'ZYX'; w.rotation.z = flies ? b : .1; w.rotation.y = flies ? back * .8 : 1.22 + back * .2;      // at rest they lie back over the tail
        w.castShadow = false; w.receiveShadow = false; w.renderOrder = 2; root.add(w); out.add(root);
      }
    }
    return out;
  }

  const geom = (kind, pose, step, fine) => once(['body', kind, pose, pose === 'walk' ? Math.round((step || 0) * 8) % 8 : 0, !!fine].join(), () => body(kind, pose, Math.round((step || 0) * 8) % 8 / 8, fine));
  function ant(S, x = 0, z = 0, { kind = 'carpenter', winged = false, size, y = 0, ry = 0, pose = 'stand', phase = 0, fine = true, coat = 0, saddle: plate = false } = {}) {
    if (!KINDS[kind]) throw new Error('no such ant: ' + kind);
    const g = new T.Group(), L = size || KINDS[kind].size, m = new T.Mesh(geom(kind, pose, phase, fine), shell(KINDS[kind].gloss, coat, L)); m.castShadow = m.receiveShadow = true;
    g.add(m); if (plate) { const q = new T.Mesh(saddle(), PLATE()); q.castShadow = q.receiveShadow = true; g.add(q); } if (winged || pose === 'fly') g.add(wings(pose === 'fly')); g.scale.setScalar(L); g.position.set(x, y, z); g.rotation.y = ry; g.name = kind + ' ant'; g.userData.size = L; g.userData.saddle = [0, (H + .094) * L, .1 * L]; g.userData.keepSmall = m.userData.keepSmall = true;
    S?.add(g); return g;
  }
  function swarm(S, places, { kind = 'crazy', size, fine = false, coat = 0 } = {}) {
    const out = new T.Group(), L = size || KINDS[kind].size, R = K.rng(places.length + 5), sets = [[], [], [], []]; places.forEach((p, i) => sets[i % 4].push(p));
    const M = new T.Matrix4(), q = new T.Quaternion(), t = new T.Quaternion(), UP = V(0, 1);
    sets.forEach((set, k) => {
      if (!set.length) return; const I = new T.InstancedMesh(geom(kind, 'walk', k / 4, fine), shell(KINDS[kind].gloss, coat, L), set.length); I.castShadow = I.receiveShadow = true; I.userData.keepSmall = true;
      set.forEach((p, i) => { q.setFromUnitVectors(UP, p.up ? V(...p.up).normalize() : UP); t.setFromAxisAngle(UP, p.ry || 0); const s = (p.size || L) * (p.size ? 1 : .92 + .16 * R()); I.setMatrixAt(i, M.compose(V(p.x, p.y || 0, p.z), q.multiply(t), V(s, s, s))); });
      I.instanceMatrix.needsUpdate = true; I.frustumCulled = false; out.add(I);
    });
    out.name = kind + ' ants'; S?.add(out); return out;
  }
  return { KINDS, ant, swarm };
})();
