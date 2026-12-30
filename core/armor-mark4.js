// 616 | The Mark IV, the suit Tony Stark wears at the start of Iron Man 2 (2010): a variant of core/armor.js's Mark III.
//
//   ARMOR.build(S, 'mark4', { x, y, z, ry, pose })          the suit closed, like any other in the library
//   ARMOR.MARK4.bare(fig, { shades })                       takes the helmet off: his own head on the same neck. Gives back the helmet
//   ARMOR.MARK4.helmet(fig)                                 the helmet alone, to stand somewhere: y = 0 at its rim, looking along +z
//   ARMOR.MARK4.head(S, { shades })                         the bare head alone, for the neck of another suit
//
// Adapted from the Mark III: a cleaner, brighter red, gold carried up the outside of the upper arms and thighs, a broad smooth breastplate
// with a round bezel, rounder shoulder caps, and a collar of gold and steel segments for the helmet to come off at. The jointed body, the plates of
// the arms, legs and back, and the helmet's shape are the Mark III's. The head is one of core/characters.js's people: plain, no likeness.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), OWN = {}, once = (k, f) => OWN[k] || (OWN[k] = K.shared(f())), SIDES = [-1, 1];
  const RED = '#8c1519', GOLD = '#c4923c', steel = () => once('steel', () => K.std('#b9bcbd', .3, .85)), gold = () => once('gold', () => K.std(GOLD, .3, .8, { envMapIntensity: 1.2 })), red = () => once('red', () => K.std(RED, .3, .55, { envMapIntensity: 1.2, side: T.DoubleSide })), dark = () => once('dark', () => K.std('#17181b', .5, .6));
  // The Mark III's own colours, a step cleaner.
  const PAINT = { a00f17: RED, cf963a: GOLD };
  const kept = new Map(); function repaint(root) { root.traverse(o => { const m = o.material; if (!o.isMesh || !m.color) return; const to = PAINT[m.color.getHexString()]; if (!to) return; if (!kept.has(m)) { const n = m.clone(); n.defines = { ...m.defines }; n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; n.color.set(to); n.roughness = Math.min(n.roughness, .34); kept.set(m, K.shared(n)); } o.material = kept.get(m); }); }
  const part = (to, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; o.userData.dynamic = true; to.add(o); return o; };
  // A curved plate a little off the body: angles round it (0 in front, + to his left), heights on the trunk.
  function shell(fig, a0, a1, y0, y1, out, shape) {
    const nu = 14, nv = 10, p = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, u = i / nu, [l, h] = shape ? shape(v) : [0, 1], q = CH.surface(fig, a0 + (a1 - a0) * (l + (h - l) * u), y0 + (y1 - y0) * v, out * (i % nu && j % nv ? 1 : .55)); p.push(q.x ?? q[0], q.y ?? q[1], q.z ?? q[2]); uv.push(u * .2, v * .2); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; idx.push(a, b, c, b, c + 1, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function make(S, p) {
    const fig = ARMOR.SUITS.mark3.make(S, p), r = fig.rig; repaint(fig); fig.updateMatrixWorld(true);
    // a rounder cap over each shoulder, with a dark seat and a gold pin; gold down the outside of the upper arm
    r.arms.forEach((a, i) => { const s = SIDES[i], d = a.shoulder.worldToLocal(a.elbow.getWorldPosition(V())), L = d.length(), g = new T.Group(); g.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); a.shoulder.add(g);
      part(g, once('cap', () => new T.SphereGeometry(1, 28, 16, 0, PI * 2, 0, PI * .56)), red(), [s * .012, -.012, 0], [.137, .128, .14], [0, 0, -s * .28]); part(g, once('pin', () => new T.CylinderGeometry(.026, .03, .02, 18)), dark(), [s * .148, .01, .0], [1, 1, 1], [0, 0, -s * PI / 2]);
      part(g, once('sleeve', () => new T.CylinderGeometry(1, .92, 1, 18, 1, true, -.85, 1.7)), once('goldside', () => { const m = gold().clone(); m.side = T.DoubleSide; return m; }), [0, -L * .62, 0], [.094, L * .36, .1], [0, s * PI / 2, 0]); });
    // gold panels along the outside of the thighs
    r.legs.forEach((l, i) => { const s = SIDES[i], d = l.worldToLocal(r.knees[i].getWorldPosition(V())), L = d.length(), g = new T.Group(); g.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); l.add(g); part(g, once('thigh', () => new T.CylinderGeometry(1, .82, 1, 18, 1, true, -.62, 1.24)), once('goldside', () => 0), [0, -L * .52, 0], [.128, L * .5, .132], [0, s * (PI / 2 - .45), 0]); });
    // the breastplate over the seams of the older one, and a round bezel
    const bez = r.trunk.getObjectByName('reactor'); if (bez) { const g = once('bezel', () => new T.TorusGeometry(.079, .008, 10, 40)); part(r.trunk, g, steel(), [bez.position.x, bez.position.y, bez.position.z - .021]); }
    // the collar, in segments
    for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2; part(r.trunk, once('seg', () => new T.BoxGeometry(.05, .036, .016)), i % 2 ? gold() : steel(), [Math.sin(a) * .106, .602 - .012 * Math.cos(a), Math.cos(a) * .1 - .008], [1, 1, 1], [-.35 * Math.cos(a), a, 0, 'YXZ']); }
    return fig;
  }
  ARMOR.SUITS.mark4 = { label: 'Iron Man, Mark IV', family: 'articulated', make, poses: {} };

  function helmet(fig) {
    const g = new T.Group(), inner = new T.Group(), H = fig.rig.head; g.name = 'Mark IV helmet'; for (const c of H.children) if (c.isMesh) { const o = c.clone(); o.castShadow = o.receiveShadow = true; inner.add(o); } g.add(inner); const b = new T.Box3().setFromObject(inner); inner.position.y = -b.min.y; g.userData.tall = b.max.y - b.min.y;
    return g;
  }
  const nowhere = { add() {}, up() {}, label() {}, labelObj() {} };
  // born: core/characters.js draws a civilian's face from the spot he is made at, so the spot chooses the face.
  function head({ shades = true, born = [7, 6], hair = 'messy' } = {}) {
    const d = CH.figure(nowhere, 'civilian', born[0], born[1], { outfit: 'tailored', beard: 'goatee', hair, lod: 0 }); if (CH.settle) CH.settle(d, 0); const g = new T.Group(); g.name = 'Head';
    const dye = { '#513227': '#3a261b' }; for (const c of ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e', '#774835', '#bd805f']) dye[c] = '#d9a07c'; STK.dress(d.rig.head, dye); g.userData.levels = d.rig.levels.filter(l => l.m.parent === d.rig.head); for (const c of [...d.rig.head.children]) g.add(c);
    if (shades) glasses(g); return g;
  }
  function glasses(g) {
    const lens = once('lens', () => K.std('#0b0c0f', .08, .3, { envMapIntensity: 1.6 })), wire = once('wire', () => K.std('#26272a', .35, .8)), s = new T.Group(); s.name = 'Sunglasses';
    for (const q of SIDES) { part(s, once('lensG', () => { const h = new T.Shape(); h.moveTo(-.03, .016); h.quadraticCurveTo(0, .021, .03, .016); h.quadraticCurveTo(.034, -.004, .024, -.018); h.quadraticCurveTo(0, -.026, -.022, -.018); h.quadraticCurveTo(-.034, -.004, -.03, .016); return new T.ExtrudeGeometry(h, { depth: .004, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0015, bevelSegments: 2, curveSegments: 8 }); }), lens, [q * .034, 0, 0], [q, 1, 1], [0, q * .2, 0]);
      part(s, once('arm', () => new T.BoxGeometry(.004, .006, .12)), wire, [q * .072, .012, -.066], [1, 1, 1], [0, -q * .06, 0]); }
    part(s, once('bridge', () => new T.CylinderGeometry(.0025, .0025, .016, 6)), wire, [0, .008, .004], [1, 1, 1], [0, 0, PI / 2]); s.position.set(0, .012, .126); g.add(s); g.userData.shades = s; return s;
  }
  function bare(fig, o = {}) { const off = helmet(fig), H = fig.rig.head, g = head(o); for (const c of [...H.children]) H.remove(c); H.add(g); if (fig.rig.levels) fig.rig.levels = fig.rig.levels.filter(l => l.m.parent).concat(g.userData.levels); fig.userData.head = g; return off; }
  ARMOR.MARK4 = { bare, helmet, head, glasses };
})();
