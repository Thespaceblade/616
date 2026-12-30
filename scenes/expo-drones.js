// 616 | Hammer's drones at the Stark Expo (Iron Man 2), for scenes/expo2010.js. Load after core/armor.js and core/armor-expo.js, whose raised plate it uses.
//
//   EXPO_DRONES.geo(type, pose, part, near) -> { body, lit }     type: army | navy | air | marine      pose: hover (standing, forearms up) | fly
//                                 part: 'lo' or 'hi', the halves the laser leaves, cut at CUT metres; none: whole      near: all of its small parts
//   EXPO_DRONES.material()        the painted metal every body shares; lit parts take a plain bright material of the scene's own
//   Geometry is in metres round a middle 1.25 m above the soles, facing +z, about 2.35 m tall.
//
// As described by the film's makers: one common body for all four, and by service an anti-aircraft gun on the back (Army), rocket boxes on the
// shoulders (Navy), wings and jets (Air Force), camouflage and heavier plate (Marines). Not as in the film: plate shapes are judged from stills
// and simplified, hands have three fingers, and no numbers or insignia are drawn.
window.EXPO_DRONES = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, SIDES = [-1, 1], CUT = 1.52;
  const spow = (s, e) => Math.sign(s) * Math.pow(Math.abs(s), e), E = new T.Euler(), Q = new T.Quaternion();
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V(sx, sy, sz));
  const PAINT = {
    army: { a: '#737a52', b: '#4d5239', c: '#929775' }, navy: { a: '#566681', b: '#374357', c: '#7f8fa8' }, air: { a: '#aab2bb', b: '#6d7680', c: '#cfd5da' },
    marine: { a: '#7d7752', b: '#4b4836', c: '#9a936f', camo: ['#7f7853', '#57533a', '#968d69', '#454231', '#6b6c4b'] },
  };
  const JOINT = '#30343a', GUN = '#23262a', STEEL = '#9299a0', BLACK = '#0d0e10', made = new Map(), once = (k, f) => { if (!made.has(k)) made.set(k, f()); return made.get(k); };

  // ================================================================ shapes
  // sections: [y, x radius, z radius, z of the middle, squareness (2 = round)], from the bottom up
  function section(S, y) { let i = 0; while (i < S.length - 2 && y > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), q = k * k * (3 - 2 * k), f = n => lerp(a[n], b[n], n < 3 ? lerp(k, q, .5) : k); return [y, f(1), f(2), f(3), f(4)]; }
  const on = S => (a, y, off = 0) => { const s = section(S, y), e = 2 / s[4]; return [(s[1] + off) * spow(Math.sin(a), e), y, s[3] + (s[2] + off) * spow(Math.cos(a), e)]; };
  function loft(S, seg = 16, per = 2) {
    const at = on(S), ys = []; for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < per; k++) ys.push(lerp(S[i][0], S[i + 1][0], k / per)); ys.push(S[S.length - 1][0]);
    const P = [], U = [], I = [], w = seg + 1; ys.forEach(y => { for (let i = 0; i <= seg; i++) { const p = at(i / seg * TAU, y); P.push(...p); U.push(i / seg * 1.2, y); } });
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * w + i; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
    for (const [j, up] of [[0, 0], [ys.length - 1, 1]]) { const o = P.length / 3, s = section(S, ys[j]); P.push(0, ys[j], s[3]); U.push(0, 0); for (let i = 0; i <= seg; i++) { P.push(...P.slice((j * w + i) * 3, (j * w + i) * 3 + 3)); U.push(0, 0); } for (let i = 0; i < seg; i++) up ? I.push(o, o + 1 + i, o + 2 + i) : I.push(o, o + 2 + i, o + 1 + i); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const N = g.attributes.normal; for (let j = 0; j < ys.length; j++) { const a = j * w, b = a + seg, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } return g;
  }
  const box = (w, h, d, c = .012) => once(`b${[w, h, d, c]}`, () => { c = Math.min(c, w * .4, h * .4, d * .4); const s = new T.Shape(), x = w / 2 - c, y = h / 2 - c; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1 }); g.translate(0, 0, -d / 2 + c); return g; });
  const pipe = (r, L, n = 10, r2 = r) => once(`p${[r, L, n, r2]}`, () => { const g = new T.CylinderGeometry(r2, r, L, n); g.rotateX(PI / 2); return g; });      // along +z
  const ball = n => once('s' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * .7))), ring = (R, r, n) => once(`r${[R, r, n]}`, () => new T.TorusGeometry(R, r, 6, n));

  const vary = (x, y, z) => .93 + .07 * Math.sin(x * 23 + y * 9) * Math.sin(y * 17 - z * 19) + .04 * Math.sin(z * 41 + x * 31);
  // Everything in one mesh, painted at its corners: paint worn to a lighter tone on the cut edges, dirt towards the feet.
  function merge(list, plain) {
    const P = [], N = [], U = [], C = [], I = [], v = V(), n3 = new T.Matrix3(), c = new T.Color();
    for (const p of list) { const g = p.g, A = g.attributes, o = P.length / 3, face = g.userData.face ?? Infinity; n3.getNormalMatrix(p.m); c.set(p.c);
      for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(p.m); P.push(v.x, v.y, v.z); const k = plain ? 1 : (i >= face ? 1.5 : 1) * vary(v.x, v.y, v.z) * lerp(.72, 1, Math.min(1, Math.max(0, v.y / .7))); C.push(Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k)); v.fromBufferAttribute(A.normal, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); U.push(A.uv ? A.uv.getX(i) : 0, A.uv ? A.uv.getY(i) : 0); }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(o + g.index.getX(i)); else for (let i = 0; i < A.position.count; i++) I.push(o + i); }
    const g = new T.BufferGeometry(); for (const [k, a, w] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, w)); g.setIndex(I); return g;
  }

  // ================================================================ the drone
  function geo(type, pose, part, near = true) {
    const t = PAINT[type], heavy = type === 'marine', W = heavy ? 1.08 : type === 'air' ? .95 : 1, up = pose === 'hover', R = K.rng(type.length * 31 + 5), body = [], lit = [], seg = near ? 18 : 9, own = new Set([JOINT, GUN, STEEL, BLACK]);
    const tone = c => (t.camo && !own.has(c) ? t.camo[(R() * t.camo.length) | 0] : c), hold = (y, arm) => !part || ((arm || y >= CUT) ? part === 'hi' : part === 'lo'), mid = V(); let arm = false, frame = null;
    const add = (g, c, m = M(), glow) => { const w = frame ? frame.clone().multiply(m) : m; if (!g.boundingSphere) g.computeBoundingSphere(); mid.copy(g.boundingSphere.center).applyMatrix4(w); if (hold(mid.y, arm)) (glow ? lit : body).push({ g, m: w, c: glow ? c : tone(c) }); };
    const fine = (...a) => { if (near) add(...a); };
    // a plate over a surface at(angle, y, off)
    const plate = (at, c, [a0, a1, b0 = a0, b1 = a1], [y0, y1], off = .03, o = {}) => { const w = Math.abs(a1 - a0) * (o.r || .3), h = Math.abs(y1 - y0), nu = near ? Math.max(3, Math.ceil(Math.abs(a1 - a0) * 6)) : 3, nv = near ? 3 : 1, g = ARMOR.EXPO.slab((u, v, d) => at(lerp(lerp(a0, b0, v), lerp(a1, b1, v), u), lerp(y0, y1, v), d + (o.lift || 0)), { off, edge: o.edge || .016, w, h, nu, nv }); g.userData.face = nv * 2 * (nu + 1); add(g, c, M(), o.glow); };
    const both = (at, c, a, y, off, o) => { for (const s of SIDES) plate(at, c, s > 0 ? a : [-a[1], -a[0], ...(a.length > 2 ? [-a[3], -a[2]] : [])], y, off, o); };
    const round = S => { add(loft(S, seg, near ? 2 : 1), JOINT); return on(S); };
    // a frame at a with -y towards b, and +z as near `face` as it can be
    const limb = (a, b, face = [0, 0, 1]) => { const Y = V(...a).sub(V(...b)), L = Y.length(); Y.normalize(); const Z = V(...face); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); frame = new T.Matrix4().makeBasis(V().crossVectors(Y, Z), Y, Z).setPosition(...a); return L; };

    // trunk
    const chest = round([[1.38, .17 * W, .13, 0, 2.4], [1.48, .23 * W, .175, 0, 2.7], [1.62, .33 * W, .225, .01, 3], [1.78, .385 * W, .25, .01, 3], [1.9, .36 * W, .22, 0, 2.7], [1.99, .24 * W, .16, -.01, 2.3], [2.05, .13, .11, 0, 2]]), k = heavy ? 1.35 : 1;
    both(chest, t.a, [.2, 1.18, .1, 1.05], [1.66, 1.93], .042 * k, { edge: .026 }); both(chest, t.c, [.42, .98, .36, .88], [1.84, 1.905], .054 * k, { edge: .01 }); plate(chest, t.b, [-.62, .62, -.86, .86], [1.5, 1.64], .034); both(chest, t.a, [1.24, 1.95], [1.5, 1.86], .026); both(chest, t.a, [2.05, 3.0], [1.5, 1.95], .034, { edge: .024 }); both(chest, t.b, [.1, 1.3, .3, 1.2], [1.945, 2.01], .03);
    { const z = chest(0, 1.75)[2]; add(pipe(.1, .06, seg), GUN, M(0, 1.75, z + .02)); add(ring(.088, .016, seg), STEEL, M(0, 1.75, z + .052)); add(pipe(.066, .02, seg), '#eaf6ff', M(0, 1.75, z + .046), 1); if (near) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fine(box(.012, .03, .014, .003), GUN, M(Math.sin(a) * .05, 1.75 + Math.cos(a) * .05, z + .058, 0, 0, -a)); } }
    const waist = round([[1.08, .19 * W, .14, 0, 2.6], [1.2, .165 * W, .125, 0, 2.4], [1.42, .19 * W, .14, 0, 2.4]]); for (let i = 0; i < 3; i++) plate(waist, i % 2 ? t.c : t.a, [-.85, .85], [1.165 + i * .085, 1.24 + i * .085], .036, { edge: .012 }); both(waist, t.b, [1.1, 1.9], [1.17, 1.41], .022);
    if (near) for (const s of SIDES) { const c = new T.CatmullRomCurve3([V(s * .12, 1.1, -.12), V(s * .22, 1.25, -.15), V(s * .2, 1.42, -.17), V(s * .12, 1.55, -.22)]); fine(new T.TubeGeometry(c, 12, .018, 7), GUN); }
    const hips = round([[.94, .13 * W, .11, 0, 2.4], [1.02, .21 * W, .155, 0, 3], [1.13, .215 * W, .16, 0, 3]]); plate(hips, t.b, [-.5, .5, -.62, .62], [.93, 1.11], .04); both(hips, t.a, [.95, 2.1, .85, 2.2], [.96, 1.14], .038); plate(hips, t.a, [PI - .8, PI + .8], [.97, 1.13], .032);
    for (const s of SIDES) { add(box(.05, .24, .24, .016), t.a, M(s * .29 * W, .96, .01, 0, 0, s * .16)); fine(box(.02, .14, .15, .008), t.c, M(s * .318 * W, .96, .01, 0, 0, s * .16)); }
    // pack, with two slots of heat
    add(box(.42 * W, .46, .17, .03), t.b, M(0, 1.72, -.32, .05)); add(box(.16, .36, .05, .014), t.a, M(0, 1.73, -.415, .05)); for (const s of SIDES) { fine(box(.1, .3, .04, .012), GUN, M(s * .145 * W, 1.74, -.41, .05)); if (near) for (let i = 0; i < 4; i++) add(box(.075, .012, .008, .002), i ? STEEL : '#ff9a52', M(s * .145 * W, 1.64 + i * .06, -.434 + i * .003, .05), i ? 0 : 1); }

    // head: low between the shoulders, one slit across it
    add(pipe(.085, .12, seg), GUN, M(0, 2.06, 0, PI / 2)); const skull = [[2.05, .095, .11, .02, 2.4], [2.12, .135, .15, .02, 2.6], [2.21, .148, .168, .02, 2.6], [2.3, .13, .15, .01, 2.4], [2.355, .075, .095, 0, 2.2], [2.37, .02, .03, 0, 2]], head = on(skull); add(loft(skull, seg, near ? 2 : 1), t.a);
    plate(head, t.b, [-1.0, 1.0, -1.15, 1.15], [2.06, 2.185], .026, { r: .16, edge: .012 }); plate(head, t.c, [-1.05, 1.05, -.8, .8], [2.235, 2.3], .03, { r: .16, edge: .012 }); plate(head, BLACK, [-1.0, 1.0], [2.187, 2.234], .008, { r: .16, edge: .004 }); plate(head, '#ff3a1e', [-.62, .62], [2.2, 2.221], .007, { r: .16, edge: .003, lift: .009, glow: 1 });
    fine(box(.035, .03, .2, .008), t.b, M(0, 2.362, -.01, -.06)); for (const s of SIDES) { add(pipe(.045, .04, near ? 14 : 8), t.b, M(s * .16, 2.19, -.01, 0, PI / 2)); fine(pipe(.024, .05, 10), STEEL, M(s * .162, 2.19, -.01, 0, PI / 2)); } if (near) for (let i = -2; i <= 2; i++) fine(box(.012, .05, .012, .003), GUN, M(i * .03, 2.115, .02 + .152 + .028 - Math.abs(i) * .004));

    for (const s of SIDES) {
      const L = s > 0, sh = [s * .46 * W, 1.88, 0], el = up ? [s * .56 * W, 1.5, -.03] : [s * .56 * W, 1.48, -.03], wr = up ? [s * (L ? .44 : .5) * W, L ? 1.5 : 1.42, .42] : [s * .58 * W, 1.07, .04]; arm = true;
      add(ball(near ? 14 : 8), JOINT, M(...sh, 0, 0, 0, .145, .14, .145));
      // shoulder guard: a square plate bent over the joint, a second one under its edge
      frame = M(sh[0] + s * .012, sh[1] - .045, 0, 0, 0, -s * .55); const dome = (r, x, z, y0) => (a, v, d) => { const q = V(lerp(-x, x, a), y0, lerp(-z, z, v)).normalize().multiplyScalar(r + d); return [q.x * 1.08, q.y, q.z * 1.12]; };
      const cap = (r, x, z, y0, c, off, e) => { const n = near ? 6 : 3, g = ARMOR.EXPO.slab(dome(r, x, z, y0), { off, edge: e, w: r * 2, h: r * 2, nu: n, nv: n }); g.userData.face = n * 2 * (n + 1); add(g, c); }; cap(.17 * (heavy ? 1.1 : 1), 1.15, 1.05, .8, t.b, .02, .03); cap(.19 * (heavy ? 1.12 : 1), .95, .82, 1, t.a, .032, .035); fine(box(.05, .016, .24, .006), t.c, M(0, .23 * (heavy ? 1.1 : 1), 0)); frame = null;
      { const l = limb(sh, el), at = round([[-l, .07, .075, 0, 2.2], [-l * .5, .092, .096, 0, 2.3], [0, .08, .085, 0, 2]]); plate(at, t.a, [s * PI / 2 - 1.15, s * PI / 2 + 1.15], [-l * .84, -l * .3], .024, { r: .1 }); frame = null; }
      add(pipe(.082, .17, near ? 16 : 8), GUN, M(...el, 0, PI / 2)); fine(pipe(.05, .19, 12), STEEL, M(...el, 0, PI / 2));
      { const l = limb(el, wr, up ? [0, 1, 0] : [0, 0, 1]), at = round([[-l * 1.02, .062, .062, 0, 2.2], [-l * .8, .088, .092, 0, 2.5], [-l * .35, .102, .108, 0, 2.6], [-l * .05, .075, .08, 0, 2.2]]), o = s * PI / 2;
        plate(at, t.a, [o - 1.5, o + 1.5], [-l * .9, -l * .16], .032 * k, { r: .11, edge: .02 }); plate(at, t.b, [o + PI - 1.2, o + PI + 1.2], [-l * .84, -l * .24], .02, { r: .1 }); plate(at, t.c, [o - .4, o + .4], [-l * .72, -l * .42], .042 * k, { r: .11, edge: .01 });
        // the gun on the outside of the arm: housing, three barrels in a collar
        const gx = s * (.165 + (heavy ? .012 : 0)), G = (g, c, y, x = 0, z = 0, r = 0) => add(g, c, M(gx + x, y, z, PI / 2, 0, r)); G(box(.07, .1, .24, .014), GUN, -l * .5); G(box(.03, .06, .15, .008), t.b, -l * .45, s * .044); G(pipe(.036, .05, near ? 14 : 8), STEEL, -l * .5 - .14); for (let i = 0; i < (near ? 3 : 1); i++) { const a = i / 3 * TAU + .5, d = near ? .019 : 0; G(pipe(near ? .0115 : .028, .24, 8), GUN, -l * .5 - .25, Math.cos(a) * d, Math.sin(a) * d); } if (near) G(pipe(.034, .02, 14), GUN, -l * .5 - .33);
        // hand
        add(box(.075, .09, .075, .014), GUN, M(0, -l * 1.02 - .05, 0)); if (near) for (let i = 0; i < 3; i++) { const z = (i - 1) * .026; add(box(.022, .06, .022, .005), JOINT, M(-s * .012, -l * 1.02 - .115, z, 0, 0, s * .25)); add(box(.02, .045, .02, .005), JOINT, M(-s * .038, -l * 1.02 - .15, z, 0, 0, s * 1)); } fine(box(.022, .06, .024, .005), JOINT, M(-s * .045, -l * 1.02 - .06, .03, 0, 0, s * .7)); frame = null; }
      arm = false;

      // leg: standing with one foot a little ahead
      const fz = up ? (L ? .11 : -.07) : 0, hip = [s * .13 * W, 1.0, 0], kn = [s * (up ? .19 : .15) * W, .57, .05 + fz * .7], an = [s * (up ? .22 : .15) * W, .15, fz];
      { const l = limb(hip, kn), at = round([[-l, .085, .09, 0, 2.2], [-l * .5, .118 * W, .122, 0, 2.5], [0, .11 * W, .115, 0, 2.2]]); plate(at, t.a, [s * .3 - 1.15, s * .3 + 1.15], [-l * .84, -l * .22], .036 * k, { r: .13, edge: .022 }); plate(at, t.c, [s * .3 - .38, s * .3 + .38], [-l * .72, -l * .36], .046 * k, { r: .13, edge: .01 }); plate(at, t.b, [PI - .9, PI + .9], [-l * .8, -l * .3], .02, { r: .12 }); frame = null; }
      add(pipe(.092, .18, near ? 16 : 8), GUN, M(...kn, 0, PI / 2)); fine(pipe(.052, .2, 12), STEEL, M(...kn, 0, PI / 2));
      { const l = limb(kn, an), at = round([[-l, .065, .075, 0, 2.2], [-l * .7, .085, .1, -.01, 2.4], [-l * .35, .105 * W, .125, -.02, 2.5], [-l * .02, .085, .095, 0, 2.2]]), knee = on([[-.12, .09, .11, .01, 2.4], [.12, .085, .1, .01, 2.4]]); plate(knee, t.c, [-.8, .8, -.55, .55], [-.09, .1], .034, { r: .1, edge: .02 }); plate(at, t.a, [-1.25, 1.25, -1.1, 1.1], [-l * .96, -l * .27], .036 * k, { r: .11, edge: .022 }); plate(at, t.b, [-.22, .22], [-l * .84, -l * .4], .05 * k, { r: .11, edge: .01 }); plate(at, t.a, [PI - 1.0, PI + 1.0], [-l * .8, -l * .2], .03, { r: .11 }); if (near) for (const q of SIDES) { add(pipe(.012, l * .5, 8), STEEL, M(q * .098, -l * .62, -.03, PI / 2)); add(pipe(.019, l * .24, 8), GUN, M(q * .098, -l * .42, -.03, PI / 2)); } frame = null; }
      const [x, , z] = an; add(pipe(.07, .16, near ? 14 : 8), GUN, M(x, .15, z, 0, PI / 2)); add(box(.19 * W, .045, .42, .012), GUN, M(x, .0225, z + .055)); add(box(.18 * W, .09, .24, .03), t.b, M(x, .09, z - .01)); add(box(.175 * W, .075, .17, .028), t.a, M(x, .078, z + .17, .16)); fine(box(.1, .03, .13, .01), t.c, M(x, .128, z + .135, .34)); fine(box(.12, .1, .05, .014), t.a, M(x, .1, z - .14, -.12)); add(pipe(.05, .012, 10), '#ffffff', M(x, -.004, z + .02, PI / 2), 1);

      if (type === 'navy') { arm = true; add(box(.05, .1, .12, .01), GUN, M(s * .42 * W, 2.09, -.06)); add(box(.25, .25, .42, .022), t.b, M(s * .47 * W, 2.24, -.06)); add(box(.27, .04, .3, .01), t.a, M(s * .47 * W, 2.36, -.07)); for (let i = 0; i < 4; i++) { const px = s * .47 * W + ((i % 2) - .5) * .11, py = 2.24 + ((i >> 1) - .5) * .11; add(pipe(.044, .03, near ? 14 : 8), STEEL, M(px, py, .15)); add(pipe(.036, .014, near ? 14 : 8), BLACK, M(px, py, .16)); fine(pipe(.022, .03, 10, .002), '#a5432c', M(px, py, .162)); } arm = false; }
      if (type === 'air') { add(pipe(.095, .46, seg, .08), GUN, M(s * .15, 1.66, -.46, -PI / 2 + .1)); add(ring(.085, .014, near ? 16 : 8), STEEL, M(s * .15, 1.44, -.482, PI / 2)); add(pipe(.07, .014, 12), '#ffffff', M(s * .15, 1.425, -.484, PI / 2), 1); const wing = (c, x0, x1, w0, w1, th, y) => { const sh2 = new T.Shape(); sh2.moveTo(s * x0, w0 / 2); sh2.lineTo(s * x1, w1 / 2 - .12); sh2.lineTo(s * x1, -w1 / 2 - .12); sh2.lineTo(s * x0, -w0 / 2); sh2.closePath(); const g = new T.ExtrudeGeometry(sh2, { depth: th, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }); g.rotateX(PI / 2); add(g, c, M(0, y, -.44, 0, 0, s * .16)); }; wing(t.c, .1, .98, .34, .16, .022, 1.86); wing(t.b, .72, .99, .235, .15, .03, 1.864); }
      if (heavy) { both(chest, t.b, [.5, 1.15], [1.48, 1.63], .05, { edge: .014 }); add(box(.12, .1, .2, .02), t.c, M(s * .36 * W, 1.0, .0, 0, 0, s * .16)); }
    }
    if (type === 'army') {   // the anti-aircraft gun: a mount on the pack, twin barrels in jackets over the right shoulder, a drum of shells
      add(box(.3, .2, .3, .024), t.b, M(-.2, 2.05, -.4)); add(box(.22, .16, .34, .02), t.a, M(-.2, 2.2, -.36, -.5)); add(pipe(.12, .16, seg), t.b, M(.08, 2.08, -.42, 0, PI / 2)); fine(ring(.1, .012, 18), STEEL, M(.165, 2.08, -.42, 0, PI / 2));
      frame = M(-.2, 2.24, -.3, -.5); for (const x of [-.06, .06]) { add(pipe(.034, .5, near ? 12 : 7), GUN, M(x, .02, .34)); add(pipe(.02, .95, near ? 10 : 6), GUN, M(x, .02, .56)); add(pipe(.032, .09, near ? 12 : 7), STEEL, M(x, .02, 1.03)); if (near) for (let i = 0; i < 5; i++) add(ring(.034, .007, 12), t.b, M(x, .02, .16 + i * .09)); } fine(box(.16, .05, .05, .01), t.b, M(0, .02, .6)); frame = null;
    }
    const fix = up ? M(0, -1.25, 0) : M(0, 0, 0, 1.38).multiply(M(0, -1.25, 0)); for (const p of [...body, ...lit]) p.m = fix.clone().multiply(p.m);
    return { body: merge(body.map(p => p)), lit: lit.length ? merge(lit, true) : null };
  }

  // Painted metal: scratches and dull patches, no panel lines (the plates are real)
  function material() {
    return once('material', () => {
      const n = 512, R = K.rng(40), c = K.cv(n, n, g => { g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, n, n); for (let i = 0; i < 120; i++) { const x = R() * n, y = R() * n, r = 14 + R() * 70, d = R() < .6 ? 0 : 255, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${d},${d},${d},${.03 + R() * .09})`); q.addColorStop(1, `rgba(${d},${d},${d},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
        for (let i = 0; i < 420; i++) { const x = R() * n, y = R() * n, a = R() * PI, l = 4 + R() * R() * 60; g.strokeStyle = R() < .6 ? `rgba(255,255,255,${.1 + R() * .3})` : `rgba(20,18,14,${.08 + R() * .25})`; g.lineWidth = .5 + R() * 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
      const map = new T.CanvasTexture(c); map.wrapS = map.wrapT = T.RepeatWrapping; map.encoding = T.sRGBEncoding; map.anisotropy = 8; map.repeat.set(1.6, 1.6);
      const m = new T.MeshStandardMaterial({ vertexColors: true, map, metalness: .32, roughness: .46 }); m.envMapIntensity = 1.5; m.name = 'drone paint'; return K.shared ? K.shared(m) : m;
    });
  }
  return { geo, material, CUT };
})();
