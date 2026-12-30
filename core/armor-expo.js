// 616 | The three suits of the Stark Expo (Iron Man 2, 2010), as entries of the armor library. Load after core/armor.js, which it does not change:
//
//   mark6        Iron Man's Mark VI: the triangular reactor, a red breastplate in two halves, gold and steel under it
//   warmachine   the Mark II as Hammer armed it: gunmetal and bare steel, rotary gun on the right shoulder, pod on the left, two barrels on each forearm
//   whiplash2    the armour Vanko wears at the end: grey, hunched, the widest of the three, a cable from the back to each wrist
//
//   ARMOR.build(S, 'mark6', { x, y, z, ry, scale, pose })   and everything else core/armor.js does with a suit
//   ARMOR.EXPO.POSES           fly, hover, blast, fight, crouch, brace: pose objects for ARMOR.pose
//   ARMOR.EXPO.plant(fig)      bends the longer leg until both soles are on the ground, then puts the figure on it
//   ARMOR.EXPO.slab(at, o)     the raised plate they are made of, over any surface at(u, v, off) -> [x, y, z]
//   ARMOR.EXPO.still(fig)      a figure that will not move again: one mesh for each surface. Its nodes stay where they were
//   fig.userData.barrels       War Machine's barrels, to turn about their own z
//   ARMOR.EXPO.kit             the tools the suits are dressed with, for core/armor-mark42.js, armor-patriot.js and armor-party.js
//
// All three are the library's Mark III (its joints, limbs, helmet and boots), repainted, with plates of their own laid on it. Not as in the film: the
// helmet's shape is the Mark III's on all three, the plates are simplified and judged from stills and descriptions, and no markings are drawn.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, SIDES = [-1, 1], name = s => (s < 0 ? 'right' : 'left');
  const made = new Map(), once = (k, f) => { if (!made.has(k)) made.set(k, f()); return made.get(k); }, keep = m => (K.shared ? K.shared(m) : m);

  // [colour, roughness, metalness]: what the Mark III's red, gold and dark red become, and the plates of each suit
  const PAINT = {
    mark6: { red: ['#a30f18', .24, .74], gold: ['#cf9a42', .26, .82], deep: ['#6d0a11', .3, .74], steel: ['#b4bbc2', .24, .9], seam: ['#0f1012', .6, .5] },
    warmachine: { red: ['#3d4147', .36, .78], gold: ['#a3a9af', .3, .86], deep: ['#26292d', .42, .72], steel: ['#c0c5ca', .24, .92], seam: ['#0d0e10', .6, .5] },
    whiplash2: { red: ['#666b70', .4, .8], gold: ['#33373c', .46, .74], deep: ['#43474c', .44, .76], steel: ['#9ea4aa', .3, .88], seam: ['#0d0e10', .6, .5] },
  };
  const WAS = { a00f17: 'red', cf963a: 'gold', '7e0b12': 'deep' };
  const recolour = (m, suit, tag) => once(suit + tag + m.uuid, () => { const [c, r, s] = PAINT[suit][tag], q = m.clone(); q.defines = { ...m.defines }; q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; q.color.set(c); q.roughness = r; q.metalness = s; q.envMapIntensity = 1.3; q.name = suit + ' ' + tag; return keep(q); });
  const lamp = (suit, c, k) => once(suit + 'lamp', () => { const m = K.emis(c, k); m.name = suit + ' light'; return keep(m); });

  // ================================================================ plates
  const geom = (P, U, I) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  // A raised plate over a surface at(u, v, off): a face, and four cut edges with corners of their own, so that they catch the light.
  function slab(at, { off = .02, edge = .012, w = .2, h = .2, nu = 8, nv = 5 }) {
    const P = [], U = [], I = [], eu = Math.min(.3, edge / w), ev = Math.min(.3, edge / h), put = (u, v, o) => { const p = at(u, v, o); P.push(p[0], p[1], p[2]); U.push(u * w, v * h); return P.length / 3 - 1; };
    const quad = (n, f) => { let a = f(0); for (let i = 1; i <= n; i++) { const b = f(i); I.push(a[0], b[0], b[1], a[0], b[1], a[1]); a = b; } };
    const rows = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => put(lerp(eu, 1 - eu, i / nu), lerp(ev, 1 - ev, j / nv), off)));   // one skin, so a curved plate shades as a curve
    for (let j = 0; j < nv; j++) quad(nu, i => [rows[j][i], rows[j + 1][i]]);
    quad(nu, i => [put(i / nu, 0, 0), put(lerp(eu, 1 - eu, i / nu), ev, off)]); quad(nu, i => [put(lerp(eu, 1 - eu, i / nu), 1 - ev, off), put(i / nu, 1, 0)]);
    quad(nv, i => [put(1, i / nv, 0), put(1 - eu, lerp(ev, 1 - ev, i / nv), off)]); quad(nv, i => [put(eu, lerp(ev, 1 - ev, i / nv), off), put(0, i / nv, 0)]);
    let g = geom(P, U, I); const n = g.attributes.normal, c = at(.5, .5, off), o = at(.5, .5, 0), k = Math.floor(nu / 2);   // the right way out
    if (n.getX(k) * (c[0] - o[0]) + n.getY(k) * (c[1] - o[1]) + n.getZ(k) * (c[2] - o[2]) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g = geom(P, U, I); }
    return g;
  }
  const box = (w, h, d, c = .008) => once(`box${[w, h, d, c]}`, () => { const s = new T.Shape(), x = w / 2 - c, y = h / 2 - c; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1 }); g.translate(0, 0, -d / 2 + c); return g; });
  const tube = (r, r2, L, n = 14) => once(`tube${[r, r2, L, n]}`, () => { const g = new T.CylinderGeometry(r2, r, L, n); g.rotateX(PI / 2); return g; });   // along +z, r2 at the front

  function dresser(fig, suit) {
    const r = fig.rig; let sheet = null; fig.traverse(o => { if (o.isMesh && /shell sheet/.test(o.material.name || '')) sheet = o.material; });
    const base = sheet || K.mat(), mat = tag => (tag.isMaterial ? tag : recolour(base, suit, tag));
    const D = {
      r, mat,
      put(to, geo, tag, p = [0, 0, 0], rot = [0, 0, 0], s = [1, 1, 1]) { const o = new T.Mesh(geo, mat(tag)); o.position.set(...p); o.rotation.set(...rot); o.scale.set(...s); o.castShadow = o.receiveShadow = true; o.userData.dynamic = true; to.add(o); return o; },
      // on the trunk: angles at the foot [a0, a1] and the head [b0, b1] of the plate (0 in front, + the left), heights y0 to y1
      trunk(tag, [a0, a1, b0 = a0, b1 = a1], [y0, y1], off = .02, o = {}) { const at = (u, v, d) => { const p = CH.surface(fig, lerp(lerp(a0, b0, v), lerp(a1, b1, v), u), lerp(y0, y1, v) + (o.dip || 0) * Math.sin(u * PI), d + (o.lift || 0)); return [p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]]; }; return D.put(r.trunk, slab(at, { off, w: Math.abs(a1 - a0) * .17, h: y1 - y0, nu: Math.max(3, Math.ceil(Math.abs(a1 - a0) * 7)), nv: Math.max(2, Math.ceil((y1 - y0) / .035)), ...o }), tag); },
      pair(tag, a, y, off, o) { for (const s of SIDES) D.trunk(tag, s > 0 ? a : [-a[1], -a[0], ...(a.length > 2 ? [-a[3], -a[2]] : [])], y, off, o); },
      // a frame at a joint, -y along the limb to the next joint, +z forward as far as it can
      limb(j, to) { const d = j.worldToLocal(to.getWorldPosition(V())), L = d.length(), g = new T.Group(); g.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); j.add(g); g.L = L; return g; },
      // round a limb: radii [x, z] at the foot and the head of the plate
      wrap(g, tag, mid, half, [y0, y1], [x0, z0], [x1, z1], off = .015, o = {}) { const at = (u, v, d) => { const a = mid + (u * 2 - 1) * half * lerp(1, o.narrow ?? 1, v), x = lerp(x0, x1, v) + (o.belly || 0) * Math.sin(v * PI) + d, z = lerp(z0, z1, v) + (o.belly || 0) * Math.sin(v * PI) + d; return [Math.sin(a) * x, lerp(y0, y1, v), Math.cos(a) * z]; }; return D.put(g, slab(at, { off, w: half * 2 * x0, h: Math.abs(y1 - y0), nu: Math.max(4, Math.ceil(half * 6)), nv: 4, ...o }), tag); },
      // over the crown of the helmet, in the head's frame: half its width, and from a0 to a1 (a right angle is the top, less is the forehead)
      crown(tag, half, [a0, a1], off = .008, o = {}) { const R = [.157, .165, .16, .16, .162, .163, .173, .175, .164, .152, .145], at = (u, v, d) => { const a = lerp(a0, a1, v), x = (u * 2 - 1) * half, i = Math.min(9.999, Math.max(0, (a * 180 / PI - 30) / 15)), k = Math.floor(i), q = lerp(R[k], R[k + 1], i - k) - x * x * 3.4 + d; return [x, .005 + Math.sin(a) * q, -.005 + Math.cos(a) * q]; }; return D.put(r.head, slab(at, { off, w: half * 2, h: (a1 - a0) * .16, nu: 6, nv: Math.ceil((a1 - a0) * 7), edge: .006, ...o }), tag); },
      node(n, to, p, dir) { const o = new T.Group(); o.name = n; o.position.set(...p); o.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dir).normalize()); to.add(o); return o; },
    };
    fig.updateMatrixWorld(true); return D;
  }
  // by(mesh, tag): another colour than the one the Mark III's own stands for, part by part
  function start(S, pose, suit, by) {
    const fig = ARMOR.SUITS.mark3.make(S, pose), hex = m => (m.color ? m.color.getHexString() : '');
    fig.traverse(o => { if (!o.isMesh) return; const t = WAS[hex(o.material)]; if (t) o.material = recolour(o.material, suit, by ? by(o, t) : t); });
    // the Mark III's round light and its bezel go: each suit seats its own
    for (const o of [...fig.rig.trunk.children]) if (o.isMesh && (/^b8faf/.test(hex(o.material)) || /^b8faf/.test(o.material.emissive?.getHexString()) || /suit (bare|light)/.test(o.material.name || ''))) fig.rig.trunk.remove(o);
    return fig;
  }
  // by() for start(), from a table: for each joint, what its red, gold and dark red (deep) become; sheet, badge and trim are the same three on the Mark III's added plates
  function turn(TABLE) { let J; const at = o => { if (!J) { let f = o; while (!f.rig) f = f.parent; const r = f.rig; J = new Map([[r.body, 'body'], [r.trunk, 'trunk'], [r.head, 'head']]); r.arms.forEach(a => { J.set(a.shoulder, 'shoulder'); J.set(a.elbow, 'elbow'); J.set(a.hand, 'hand'); }); r.legs.forEach(l => J.set(l, 'thigh')); r.knees.forEach(k => J.set(k, 'knee')); r.feet.forEach(k => J.set(k, 'foot')); } let j = o.parent; while (j && !J.has(j)) j = j.parent; return J.get(j); }; return (o, tag) => TABLE[at(o)]?.[/sheet/.test(o.material.name || '') ? { red: 'sheet', gold: 'badge', deep: 'trim' }[tag] : tag] || tag; }
  const RY = .45, front = (fig, off = 0) => { const p = CH.surface(fig, 0, RY, off); return p.z ?? p[2]; };
  function roundLight(D, fig, suit, R, c, k) { const z = front(fig, .024); D.put(D.r.trunk, tube(R * 1.5, R * 1.34, .03, 28), 'seam', [0, RY, z - .008]); D.put(D.r.trunk, once('ring' + R, () => new T.TorusGeometry(R * 1.18, R * .2, 10, 32)), 'steel', [0, RY, z + .008]); D.put(D.r.trunk, tube(R, R * .92, .02, 28), lamp(suit, c, k), [0, RY, z + .004]).castShadow = false; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; D.put(D.r.trunk, box(.007, R * .42, .008, .002), 'seam', [Math.sin(a) * R * .78, RY + Math.cos(a) * R * .78, z + .015], [0, 0, -a]); } }

  // ================================================================ Mark VI
  function mark6(S, pose) {
    const fig = start(S, pose, 'mark6'), D = dresser(fig, 'mark6'), r = D.r;
    // breast: two halves that meet over the light, a dark gap under them, the collar plate above
    D.pair('red', [.3, 1.3, .1, 1.12], [.372, .53], .019); D.pair('deep', [.2, 1.22, .16, 1.0], [.542, .598], .015); D.trunk('red', [-.26, .26, -.16, .16], [.33, .372], .017); D.pair('seam', [.02, 1.36], [.352, .374], .004);
    // belly: gold plates that lap downwards, steel in the flanks
    for (let i = 0; i < 4; i++) D.trunk(i % 2 ? 'gold' : 'red', [-.5 + i * .03, .5 - i * .03], [.296 - i * .062, .35 - i * .062], .016, { dip: -.008 }); D.pair('steel', [.62, 1.15, .72, 1.3], [.1, .335], .012); D.pair('red', [1.3, 1.85], [.1, .33], .014);
    // back: shoulder blades, spine
    D.pair('red', [1.85, 2.95, 1.7, 2.9], [.35, .55], .02); for (let i = 0; i < 6; i++) D.trunk(i % 2 ? 'steel' : 'deep', [PI - .13, PI + .13], [.1 + i * .072, .16 + i * .072], .024); D.pair('deep', [2.1, 2.95], [.12, .33], .013);
    // the light: a triangle, point down, in a steel frame
    { const z = front(fig, .008), tri = (R, d, b) => once(`tri${R}`, () => { const s = new T.Shape(), p = [[-1, .62], [1, .62], [0, -1.02]].map(([x, y]) => [x * R, y * R]), q = .16; for (let i = 0; i < 3; i++) { const A = p[i], B = p[(i + 1) % 3], C = p[(i + 2) % 3]; if (!i) s.moveTo(lerp(A[0], B[0], q), lerp(A[1], B[1], q)); s.lineTo(lerp(A[0], B[0], 1 - q), lerp(A[1], B[1], 1 - q)); s.quadraticCurveTo(B[0], B[1], lerp(B[0], C[0], q), lerp(B[1], C[1], q)); } return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 }); });
      D.put(r.trunk, tri(.094, .012, .006), 'seam', [0, RY, z - .012]); D.put(r.trunk, tri(.084, .016, .006), 'steel', [0, RY, z - .006]); D.put(r.trunk, tri(.063, .012, .004), lamp('mark6', '#d3f3ff', 3), [0, RY, z + .008]).castShadow = false; for (const a of [0, 1, 2]) { const t = a / 3 * TAU + PI; D.put(r.trunk, box(.006, .036, .008, .002), 'seam', [Math.sin(t) * .024, RY + .006 + Math.cos(t) * .024, z + .022], [0, 0, -t]); } }
    r.arms.forEach((a, i) => { const s = SIDES[i], U = D.limb(a.shoulder, a.elbow), E = D.limb(a.elbow, a.hand), m = s * PI / 2;
      D.wrap(U, 'red', m, 1.25, [-.085, .062], [.128, .134], [.1, .108], .014, { narrow: .8, belly: .012 }); D.wrap(U, 'gold', m, 1.1, [-.125, -.092], [.112, .118], [.12, .126], .012); D.wrap(U, 'steel', m, .7, [-U.L * .82, -.142], [.084, .088], [.1, .104], .01);
      D.wrap(E, 'red', m, .62, [-.225, -.075], [.108, .102], [.104, .1], .014, { narrow: .7 }); D.wrap(E, 'steel', m, .24, [-.2, -.1], [.123, .117], [.119, .115], .008); });
    r.legs.forEach((l, i) => { const s = SIDES[i], G = D.limb(l, r.knees[i]), L = G.L; D.wrap(G, 'red', s * .35, .8, [-L * .8, -L * .28], [.09, .098], [.11, .116], .012); D.wrap(G, 'steel', s * 1.62, .34, [-L * .82, -L * .3], [.09, .096], [.111, .115], .008); });
    r.knees.forEach((n, i) => { const G = D.limb(n, r.feet[i]), L = G.L; D.wrap(G, 'red', 0, .62, [-L * .72, -L * .2], [.092, .1], [.1, .108], .014, { narrow: .8 }); D.wrap(G, 'gold', 0, .3, [-L * .56, -L * .24], [.108, .116], [.115, .123], .007); });
    return fig;
  }

  // ================================================================ War Machine
  function gun(D, fly) {
    const m = new T.Group(); m.name = 'shoulder gun'; m.position.set(-.235, .69, -.05); D.r.trunk.add(m); if (fly) m.rotation.x = -PI / 2;
    D.put(m, box(.07, .16, .1), 'seam', [.02, -.06, -.05]); D.put(m, box(.15, .15, .27, .016), 'red', [0, .085, -.05]); D.put(m, box(.1, .035, .2, .01), 'deep', [0, .175, -.06]); D.put(m, tube(.062, .056, .1, 20), 'deep', [0, .085, .125]); D.put(m, tube(.066, .066, .022, 20), 'steel', [0, .085, .1]);
    // the belt, from the pack up into the side of the gun
    const c = new T.CatmullRomCurve3([V(.03, -.08, -.2), V(-.07, .0, -.23), V(-.115, .08, -.15), V(-.08, .09, -.06)]); for (let i = 0; i < 15; i++) { const t = i / 14, o = D.put(m, box(.052, .02, .016, .004), i % 2 ? 'steel' : 'seam', c.getPoint(t).toArray()); o.quaternion.setFromUnitVectors(V(0, 1, 0), c.getTangent(t)); }
    const b = new T.Group(); b.name = 'barrels'; b.position.set(0, .085, .16); m.add(b);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = Math.cos(a) * .036, y = Math.sin(a) * .036; D.put(b, tube(.0125, .0125, .5, 10), 'deep', [x, y, .25]); D.put(b, tube(.0155, .0155, .03, 10), 'steel', [x, y, .49]); } for (const z of [.02, .2, .41]) D.put(b, tube(.056, .056, .02, 20), 'red', [0, 0, z]); D.put(b, tube(.013, .013, .4, 8), 'seam', [0, 0, .2]);
    D.node('gun_shoulder', b, [0, 0, .52], [0, 0, 1]); return b;
  }
  function pod(D, fly) {
    const m = new T.Group(); m.name = 'missile pod'; m.position.set(.235, .7, -.05); D.r.trunk.add(m); if (fly) m.rotation.x = -PI / 2;
    D.put(m, box(.07, .14, .1), 'seam', [-.02, -.06, -.02]); D.put(m, box(.17, .14, .27, .016), 'red', [0, .08, 0]); D.put(m, box(.175, .024, .2, .008), 'gold', [0, .15, -.01]); for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * .048, y = .08 + ((i / 3 | 0) - .5) * .056; D.put(m, tube(.021, .021, .02, 16), 'steel', [x, y, .13]); D.put(m, tube(.016, .016, .01, 14), 'seam', [x, y, .139]); D.put(m, tube(.011, .001, .02, 10), 'gold', [x, y, .14]); }
  }
  function warmachine(S, pose) {
    const fig = start(S, pose, 'warmachine'), D = dresser(fig, 'warmachine'), r = D.r, fly = !!pose?.lying;
    D.pair('red', [.24, 1.36, .1, 1.18], [.36, .54], .034, { edge: .02 }); D.pair('gold', [.34, .98, .3, .84], [.475, .52], .043, { edge: .008 }); D.trunk('deep', [-.3, .3, -.2, .2], [.318, .366], .03); D.pair('deep', [.12, 1.3, .12, 1.0], [.548, .606], .03); D.pair('seam', [.02, 1.4], [.34, .362], .006);
    for (let i = 0; i < 4; i++) D.trunk(i % 2 ? 'deep' : 'gold', [-.62 + i * .02, .62 - i * .02], [.27 - i * .062, .326 - i * .062], .023, { dip: -.01 }); D.pair('red', [.68, 1.5], [.1, .33], .022); for (const y of [.15, .21, .27]) D.pair('steel', [.86, 1.36], [y, y + .022], .03);
    D.pair('red', [1.7, 2.9], [.33, .56], .028); D.pair('deep', [1.6, 2.95], [.1, .32], .02);
    roundLight(D, fig, 'warmachine', .05, '#eaf7ff', 2.8);
    // the pack the gun is fed from
    { const z = -(front(fig) + .03); D.put(r.trunk, box(.32, .3, .13, .02), 'red', [0, .42, z - .02]); D.put(r.trunk, box(.13, .24, .06, .012), 'deep', [-.075, .43, z - .1]); D.put(r.trunk, box(.13, .24, .06, .012), 'gold', [.075, .43, z - .1]); for (let i = 0; i < 5; i++) D.put(r.trunk, box(.1, .014, .012, .003), 'seam', [.075, .35 + i * .04, z - .132]); }
    fig.userData.barrels = gun(D, fly); pod(D, fly);
    r.arms.forEach((a, i) => { const s = SIDES[i], U = D.limb(a.shoulder, a.elbow), E = D.limb(a.elbow, a.hand), m = s * PI / 2;
      D.wrap(U, 'red', m, 1.35, [-.1, .07], [.138, .146], [.108, .118], .024, { narrow: .75, belly: .014, edge: .016 }); D.wrap(U, 'gold', m, 1.2, [-.15, -.108], [.116, .122], [.128, .134], .018); D.wrap(U, 'deep', m, 1, [-U.L * .84, -.162], [.09, .094], [.108, .112], .016);
      D.wrap(E, 'red', m, 1.05, [-.245, -.05], [.112, .108], [.106, .104], .022, { edge: .016 });
      // two barrels on the back of each forearm
      const g = new T.Group(); g.rotation.x = PI / 2; g.position.set(s * .137, -.12, 0); E.add(g); D.put(g, box(.05, .085, .17, .01), 'deep', [0, 0, 0]); for (const y of [-.02, .02]) { D.put(g, tube(.012, .012, .2, 12), 'steel', [s * .004, y, .15]); D.put(g, tube(.016, .016, .03, 12), 'seam', [s * .004, y, .245]); } D.node('gun_' + name(s), g, [0, 0, .27], [0, 0, 1]); });
    r.legs.forEach((l, i) => { const s = SIDES[i], G = D.limb(l, r.knees[i]), L = G.L; D.wrap(G, 'red', s * .4, .95, [-L * .84, -L * .24], [.094, .102], [.114, .122], .024, { edge: .016 }); D.wrap(G, 'gold', s * 1.7, .3, [-L * .78, -L * .3], [.096, .1], [.116, .12], .02); });
    r.knees.forEach((n, i) => { const G = D.limb(n, r.feet[i]), L = G.L; D.wrap(G, 'red', 0, .85, [-L * .84, -L * .2], [.1, .108], [.108, .116], .022, { edge: .016 }); D.wrap(G, 'gold', 0, .34, [-L * .3, L * .1], [.122, .13], [.098, .118], .018, { narrow: .7 }); for (const q of SIDES) D.wrap(G, 'deep', q * 1.55, .4, [-L * .8, -L * .3], [.112, .118], [.122, .128], .018); });
    return fig;
  }

  // ================================================================ Whiplash's armour
  function whiplash2(S, pose) {
    const fig = start(S, pose, 'whiplash2'), D = dresser(fig, 'whiplash2'), r = D.r;
    D.pair('red', [.22, 1.4, .1, 1.24], [.33, .55], .05, { edge: .028 }); D.pair('deep', [.14, 1.35, .14, 1.05], [.556, .618], .05, { edge: .016 }); D.trunk('gold', [-.34, .34, -.22, .22], [.29, .35], .04); for (let i = 0; i < 4; i++) D.trunk(i % 2 ? 'red' : 'gold', [-.8, .8], [.235 - i * .06, .29 - i * .06], .032, { dip: -.012 }); D.pair('red', [.84, 1.7], [.08, .3], .034);
    D.pair('red', [1.6, 2.95], [.3, .57], .055, { edge: .024 }); for (let i = 0; i < 6; i++) D.trunk(i % 2 ? 'steel' : 'gold', [PI - .2, PI + .2], [.09 + i * .08, .16 + i * .08], .062); D.pair('deep', [1.7, 2.9], [.08, .29], .03);
    // a high collar the head sinks into
    { const at = (u, v, d) => { const a = lerp(1.05, TAU - 1.05, u), R = lerp(.132, .158, v) + d; return [Math.sin(a) * R * 1.12, lerp(.58, .735, v) - .03 * Math.abs(Math.cos(a / 2)), Math.cos(a) * R - .02]; }; D.put(r.trunk, slab(at, { off: .03, w: .8, h: .16, nu: 28, nv: 3 }), 'red'); const inn = new T.Mesh(slab(at, { off: .001, w: .8, h: .16, nu: 28, nv: 3 }), once('inside', () => keep(K.std('#101114', .7, .4, { side: T.BackSide })))); inn.userData.dynamic = true; r.trunk.add(inn); }
    roundLight(D, fig, 'whiplash2', .07, '#d9efff', 2.8);
    r.arms.forEach((a, i) => { const s = SIDES[i], U = D.limb(a.shoulder, a.elbow), E = D.limb(a.elbow, a.hand), m = s * PI / 2;
      for (const [y0, y1, R, k] of [[-.045, .1, .15, .62], [-.105, -.05, .15, .96], [-.165, -.11, .136, .96]]) D.wrap(U, y0 < -.1 ? 'gold' : 'red', m, 1.45, [y0, y1], [R, R * 1.05], [R * k, R * k * 1.08], .034, { edge: .016, belly: .01 });
      D.wrap(E, 'red', m, 1.6, [-.26, -.03], [.128, .124], [.108, .106], .03, { edge: .02 }); D.wrap(E, 'gold', m, .4, [-.23, -.07], [.156, .152], [.138, .134], .014); D.put(E, once('cuff', () => new T.TorusGeometry(.104, .017, 10, 32)), 'steel', [0, -.268, 0], [PI / 2, 0, 0]);
      // the cable that feeds the whip, and the socket it leaves by
      E.updateWorldMatrix(true, false); const w = q => E.worldToLocal(r.trunk.localToWorld(V(...q))), pts = [V(s * .12, .47, -.24), V(s * .3, .42, -.27), V(s * .4, .3, -.2)].map(p => w(p.toArray())); pts.push(V(s * .16, -.06, -.06), V(s * .15, -.2, -.02)); const ch = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 26, .018, 8), D.mat('seam')); ch.castShadow = true; ch.userData.dynamic = true; E.add(ch);
      D.put(E, tube(.026, .03, .09, 14), 'steel', [s * .15, -.255, 0], [PI / 2, 0, 0]); D.node('whip_' + name(s), E, [s * .15, -.31, 0], [0, -1, 0]); });
    r.legs.forEach((l, i) => { const s = SIDES[i], G = D.limb(l, r.knees[i]), L = G.L; D.wrap(G, 'red', s * .5, 1.2, [-L * .84, -L * .2], [.104, .112], [.126, .134], .032, { edge: .02 }); });
    r.knees.forEach((n, i) => { const G = D.limb(n, r.feet[i]), L = G.L; D.wrap(G, 'red', 0, 1.2, [-L * .86, -L * .16], [.118, .126], [.118, .126], .03, { edge: .02 }); D.wrap(G, 'gold', 0, .42, [-L * .2, L * .12], [.142, .148], [.108, .126], .022, { narrow: .7 }); });
    return fig;
  }

  // ================================================================ poses: [right, left]
  const FLAT = { foot: [0, 0] }, POSES = {
    fly: { lying: true, nod: -.95, hip: [[.02, .03], [-.04, .04]], knee: [.06, .12], foot: .9, hand: [.27, -.04, -.05], pole: [1, -.1, -.8], palm: [-.2, -.2, -1] },
    hover: { bend: .04, nod: .1, hip: [[-.2, .09], [.05, .07]], knee: [.42, .16], foot: .45, hand: [.43, .1, .14], pole: [1, .1, -.7], palm: [.3, -1, .12] },
    // the left palm locked on the target, the right fist drawn back by the hip, weight over the front leg
    blast: { ...FLAT, bend: .1, twist: -.34, nod: .04, look: .16, hip: [[.36, .13], [-.5, .12]], knee: [.22, .56], hand: [[.31, .24, -.1], [.3, .55, .58]], pole: [[1, -.3, -.9], [1, -.9, -.3]], palm: [[-1, 0, .2], [0, .14, 1]] },
    // both forearm guns up, feet apart
    fight: { ...FLAT, bend: .12, twist: .12, nod: .02, look: -.06, hip: [[-.42, .17], [.3, .17]], knee: [.5, .26], hand: [[.27, .4, .54], [.33, .3, .44]], pole: [[1, -.7, -.3], [1, -.7, -.3]], palm: [[-1, -.2, 0], [-1, -.2, 0]] },
    crouch: { ...FLAT, bend: .5, nod: .3, hip: [[-1.35, .16], [-.55, .12]], knee: [1.75, 1.75], hand: [[.34, .1, .4], [.4, .02, .3]], pole: [1, -.3, -.6], palm: [-1, 0, .2] },
    // arms out and low, as he stands to swing
    brace: { ...FLAT, bend: .16, twist: .06, nod: -.02, hip: [[-.34, .2], [.26, .2]], knee: [.42, .24], hand: [[.5, .24, .34], [.54, .1, .2]], pole: [[1, -.1, -.8], [1, 0, -.8]], palm: [[-.4, -.8, .4], [-.4, -.8, .4]] },
  };
  Object.assign(ARMOR.SUITS, {
    mark6: { label: 'Iron Man, Mark VI', family: 'articulated', make: mark6, poses: {} },
    warmachine: { label: 'War Machine', family: 'articulated', make: warmachine, poses: {} },
    whiplash2: { label: 'Whiplash, the Expo armour', family: 'articulated', make: whiplash2, poses: {} },
  });

  // Bends the leg that reaches lower (hip and knee together, so that the foot stays under it) until both soles are level.
  function plant(fig) {
    const r = fig.rig, a = V(), y = i => r.feet[i].getWorldPosition(a).y, flat = i => { r.feet[i].rotation.x = -r.legs[i].rotation.x - r.knees[i].rotation.x; }; fig.updateMatrixWorld(true); const i = y(0) < y(1) ? 0 : 1, h0 = r.legs[i].rotation.x, k0 = r.knees[i].rotation.x; let lo = 0, hi = .9;
    for (let n = 0; n < 16; n++) { const k = (lo + hi) / 2; r.knees[i].rotation.x = k0 + k; r.legs[i].rotation.x = h0 - k * .5; flat(i); fig.updateMatrixWorld(true); if (y(i) < y(1 - i)) lo = k; else hi = k; }
    flat(1 - i); return ARMOR.ground(fig);
  }
  // All of a figure's meshes in one for each surface, in the frame of `fig`. For a figure that keeps its pose.
  const still = fig => join(fig);
  // The same joint by joint, so that the figure can still be posed: what hangs from a joint, up to the next one.
  // With `one`, all that is painted on a joint is drawn in two: the figure's own shell with its panel lines, and the plates; the paint goes to the corners.
  const SKIN = {}, skin = m => { if (m.transparent || !m.color || (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0)) return null; const k = m.map && m.normalMap ? 'shell' : 'plate'; if (k === 'plate' && !SKIN.sheet) SKIN.sheet = m.bumpMap ? m : null; return once('skin ' + k, () => { const q = (k === 'plate' && SKIN.sheet || m).clone(); if (k === 'shell') { q.defines = { ...m.defines }; q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; } q.color.set('#ffffff'); q.vertexColors = true; q.roughness = .37; q.metalness = .74; q.envMapIntensity = 1.3; q.name = 'suit ' + k; return keep(q); }); };
  function pack(fig, one) { const r = fig.rig, J = new Set([r.body, r.trunk, r.head, ...r.legs, ...r.knees, ...r.feet, ...r.arms.flatMap(a => [a.shoulder, a.elbow, a.hand, a.palm])].filter(Boolean)); for (const j of J) join(j, o => { for (let p = o.parent; p; p = p.parent) if (J.has(p)) return p === j; return false; }, fig.name, one ? skin : null); return fig; }
  function join(fig, mine, called = fig.name, as = null) {
    const bins = new Map(), v = V(), m = new T.Matrix4(), n = new T.Matrix3(), all = []; fig.updateMatrixWorld(true); const inv = fig.matrixWorld.clone().invert();
    const seen = o => { for (let p = o; p && p !== fig; p = p.parent) if (!p.visible) return false; return true; };
    fig.traverse(o => { if (!o.isMesh || (mine && !mine(o))) return; all.push(o); if (!seen(o)) return; const w = as?.(o.material), k = (w || o.material).uuid + !!(w || o.geometry.attributes.color) + o.castShadow; if (!bins.has(k)) bins.set(k, { m: w || o.material, paint: !!w, cast: o.castShadow, color: !!(w || o.geometry.attributes.color), list: [] }); bins.get(k).list.push(o); });
    for (const b of bins.values()) {
      const P = [], N = [], U = [], C = [], I = [];
      for (const o of b.list) { const g = o.geometry, A = g.attributes, at = P.length / 3, c = g.index ? g.index.count : A.position.count, q = i => at + (g.index ? g.index.getX(i) : i); m.multiplyMatrices(inv, o.matrixWorld); n.getNormalMatrix(m); const turn = m.determinant() < 0;
        for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyMatrix3(n).normalize(); N.push(v.x, v.y, v.z); U.push(A.uv ? A.uv.getX(i) : 0, A.uv ? A.uv.getY(i) : 0); if (b.color) { const h = b.paint ? o.material.color : null, c = A.color && (!h || o.material.vertexColors); C.push((c ? A.color.getX(i) : 1) * (h ? h.r : 1), (c ? A.color.getY(i) : 1) * (h ? h.g : 1), (c ? A.color.getZ(i) : 1) * (h ? h.b : 1)); } }
        for (let i = 0; i < c; i += 3) I.push(q(i), q(i + (turn ? 2 : 1)), q(i + (turn ? 1 : 2))); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); if (b.color) g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I);
      const o = new T.Mesh(g, b.m); o.name = called + ' part'; o.castShadow = b.cast; o.receiveShadow = true; if (mine) o.userData.dynamic = true; b.mesh = o;
    }
    for (const o of all) o.parent.remove(o); for (const b of bins.values()) fig.add(b.mesh); return fig;
  }
  // what the suits of core/armor-mark42.js are made with too
  ARMOR.EXPO = { POSES, plant, still, slab, kit: { PAINT, start, turn, dresser, lamp, roundLight, front, gun, pod, box, tube, once, pack } };
})();
