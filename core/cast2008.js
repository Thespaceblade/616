// 616 | People of The Incredible Hulk (2008), adapted from figures the site already has (core/characters.js). Load after core/army.js.
//
//   CAST08.hulk(into, x, z, o)        the 2008 Hulk, 9 ft (2.74 m), in the colours scenes/harlem.js gave him
//   CAST08.blonsky(into, x, z, o)     Emil Blonsky as a soldier: bare head, cropped fair hair, vest, grenade launcher
//   CAST08.ross(into, x, z, o)        General Ross: grey hair and moustache, field uniform, radio handset
//   CAST08.betty(into, x, z, o)       Betty Ross: long dark hair, pale trench coat
//   CAST08.soldier(into, x, z, o)     one of the General's men: woodland uniform, helmet, vest, rifle. o.look: a number, for another
//                                     face and height. o.gun: 'rifle' (default), 'launcher' or false
//   CAST08.student(into, x, z, o)     somebody on the campus. o.look: a number
//   CAST08.arm(figure, gun, stance)   puts a weapon in the hands: 'aim', 'ready', 'low'
// o is passed on to CH.figure (pose, phase, y, ry, lod...). Each returns the figure; its rig is the usual one, and figure.slots holds
// named empty objects: 'left' and 'right' in the fists, 'back'.
// To use a better model, change the one function: every scene asks here.
//
// Not as in the film: all are the kit's bodies and faces, no likenesses. The Hulk's hair and trousers are the kit's. The soldiers' helmet,
// vest and webbing are simple shapes without rank, names or flags. The kit has no actor's face, so
// General Ross and Betty are told by hair and clothes.
window.CAST08 = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, GEO = {}, MAT = new Map(), geo = (k, f) => GEO[k] || (GEO[k] = K.shared(f()));
  const mat = (c, rough = .85, metal = 0, o) => { const k = c + rough + metal + JSON.stringify(o || 0); if (!MAT.has(k)) MAT.set(k, K.shared(new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...o }))); return MAT.get(k); };
  const dyed = new Map(), dye = (m, c) => { if (c === 'camo') return ARMY.camo.wear(m, 1.6); const k = m.uuid + c; if (!dyed.has(k)) { const n = m.clone(); if (m.defines) n.defines = { ...m.defines }; n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; n.color.set(c); dyed.set(k, K.shared(n)); } return dyed.get(k); };
  const each = (o, f) => o.traverse(m => { if (m.isMesh && m.material?.color) f(m, '#' + m.material.color.getHexString()); }), paint = (o, map) => each(o, (m, c) => { if (map[c]) m.material = dye(m.material, map[c]); });
  const on = (parent, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = () => geo('box', () => new T.BoxGeometry(1, 1, 1)), ball = () => geo('ball', () => new T.SphereGeometry(1, 14, 10)), rod = () => geo('rod', () => new T.CylinderGeometry(1, 1, 1, 10)), tube = (P, r, n = 12) => new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), n, r, 6);
  // a pouch with its edges taken off
  const pouch = () => geo('pouch', () => { const g = new T.BoxGeometry(1, 1, 1, 3, 3, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], far = v.filter(q => Math.abs(q) > .49).length; const k = far > 2 ? .84 : far > 1 ? .93 : 1; p.setXYZ(i, v[0] * k, v[1] * k, v[2] * (far > 1 ? .9 : 1.05)); } g.computeVertexNormals(); return g; });
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skin = c => Object.fromEntries(SKINS.map(s => [s, c])), SHIRT = '#645e48', LEGS = '#161922', SHOE = '#2a211c', HAIR = '#af8049', BROW = '#8a5a34', OLIVE = '#4b4f38', WEB = '#3e4230';
  const mark = f => { f.slots = {}; const r = f.rig; for (const [n, p, at] of [['left', r.hands?.[1], [0, 0, 0]], ['right', r.hands?.[0], [0, 0, 0]], ['back', r.trunk, [0, .4, -.2]]]) if (p) { const q = new T.Object3D(); q.name = n; q.position.set(...at); p.add(q); f.slots[n] = q; } return f; };

  function hulk(into, x, z, o = {}) { const f = CH.figure(into, 'hulk', x, z, { scale: 1.046, ...o }); paint(f, { '#304a22': '#52692b', '#392745': '#40304c', '#5e5d38': '#8a8556' }); f.name = 'Hulk'; return mark(f); }

  // the uniform: woodland shirt and trousers over black boots
  const camo = f => { paint(f, { [SHIRT]: 'camo', [LEGS]: 'camo', [SHOE]: '#121110' }); return f; };
  function vest(f, col = 'camo') {
    const c = col === 'camo' ? ARMY.camo.wear(mat('#fffffe')) : mat(col, .95), w = mat(WEB, .95); CH.layer(f, c, .1, .53, .024, { rows: 6 }); CH.layer(f, w, .045, .1, .03);
    const at = (a, y, off) => CH.surface(f, a, y, off); for (const [a, y, s] of [[-.95, .075, [.075, .125, .05]], [-.42, .08, [.085, .13, .055]], [.42, .08, [.085, .13, .055]], [.95, .075, [.075, .125, .05]], [2.5, .07, [.12, .11, .07]], [-2.5, .07, [.12, .11, .07]]]) on(f.rig.trunk, pouch(), w, at(a, y, .055), s, [0, a, 0]);
    for (const s of [-1, 1]) { on(f.rig.trunk, tube([at(s * .5, .1, .034), at(s * .5, .32, .036), at(s * .62, .5, .034), [s * .1, .585, .0], at(PI - s * .5, .48, .034), at(PI - s * .35, .3, .034), at(PI - s * .3, .1, .034)], .013, 20), w); } on(f.rig.trunk, pouch(), w, at(.34, .4, .05), [.06, .11, .04], [0, .34, 0]); on(f.rig.trunk, rod(), mat('#1a1b1c', .6), at(.4, .5, .05), [.006, .16, .006], [0, 0, -.1]); return f;
  }
  const helmet = f => { // the helmet of those years, in its cloth cover: down over the ears and the nape, a short brim in front
    const g = geo('pot', () => { const nu = 24, nv = 8, P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * 2 * PI, c = Math.cos(a), t = Math.min(1, j / (nv - 1)), b = t * PI / 2, low = c > 0 ? .038 : -.045 - .03 * Math.max(0, -c - .3), side = Math.abs(Math.sin(a)) ** 3, edge = low * (1 - side) + -.042 * side, k = Math.sin(b) ** .84, lip = j === nv ? .012 : c > .35 && j === nv - 1 ? .018 * (c - .35) : 0; P.push(Math.sin(a) * (.137 * k + lip), edge + (.186 - edge) * Math.cos(b) ** .8 - (j === nv ? .004 : 0), -.014 + c * ((c > 0 ? .158 : .165) * k + lip)); if (i && j) { const q = j * (nu + 1) + i; I.push(q - nu - 2, q - 1, q - nu - 1, q - nu - 1, q - 1, q); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; });
    on(f.rig.head, g, ARMY.camo.wear(mat('#fffffd', .95, 0, { side: T.DoubleSide }), 1.4)); on(f.rig.head, geo('band', () => { const q = new T.TorusGeometry(1, .035, 4, 28); q.rotateX(PI / 2); return q; }), mat(WEB, .95), [0, .042, -.016], [.143, .28, .169], [.12, 0, 0]);
    for (const s of [-1, 1]) on(f.rig.head, tube([[s * .118, -.01, .02], [s * .1, -.085, .055], [s * .035, -.135, .085], [0, -.138, .088]], .005, 8), mat(WEB, .95)); return f;
  };

  function arm(f, gun = 'rifle', stance = 'ready') {
    if (!gun) return f; const r = f.rig, g = gun === 'launcher' ? ARMY.launcher() : ARMY.rifle(), far = gun === 'launcher' ? .3 : .3; if (f.gun) f.gun.parent.remove(f.gun); r.trunk.add(g); f.gun = g;
    f.hold = () => {
      if (stance === 'aim') { g.position.set(-.075, .545, .3); g.rotation.set(-r.trunk.rotation.x, .06, 0); }
      else if (stance === 'low') { g.position.set(-.13, .2, .2); g.rotation.set(.62, .55, .1); }
      else { g.position.set(-.13, .33, .2); g.rotation.set(.3, .62, .12); }
      g.updateMatrix(); const p = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(g.matrix), a = p(-.02, -.075, -.045), b = p(.02, -.045, far); r.arms[0].reach(a.x, a.y, a.z, -1, -.9, -.4); r.arms[1].reach(b.x, b.y, b.z, 1, -1, -.2); if (stance === 'aim') { r.head.rotation.z = .1; r.head.rotation.x = .06; }
    }; f.hold(); return f;
  }

  const held = (S, f) => { if (S.up && f.hold) S.up(() => f.hold()); return f; };      // the figure's own movement would take the hands off again

  function blonsky(into, x, z, o = {}) {
    const { gun = 'launcher', stance = 'low', ...rest } = o, f = camo(CH.figure(into, 'civilian', x, z, { scale: .96, ...rest, build: 'heroic', outfit: 'uniform', hair: 'crew', beard: '' })); paint(f, { ...skin('#dba27e'), [HAIR]: '#8a7253', [BROW]: '#6b563d' }); each(f, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, '#7d684c'); });
    vest(f, OLIVE); on(f.rig.head, tube([[-.134, .0, -.01], [-.13, -.05, .02], [-.08, -.095, .09]], .004, 8), mat('#17181a', .6)); f.name = 'Emil Blonsky'; return mark(held(into, arm(f, gun, stance)));
  }
  function ross(into, x, z, o = {}) {
    const { radio = true, ...rest } = o, f = camo(CH.figure(into, 'civilian', x, z, { scale: .985, ...rest, build: 'average', outfit: 'uniform', hair: 'side', beard: '' })); paint(f, { ...skin('#d6a080'), [HAIR]: '#b9b6ae', [BROW]: '#a5a199' }); each(f, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, '#b4b1aa'); }); CH.layer(f, mat(WEB, .95), .045, .1, .022);
    // the moustache: two halves that droop from under the nose
    const grey = mat('#8d877c', .98); for (const s of [-1, 1]) on(f.rig.head, ball(), grey, [s * .0165, -.0785, .1235], [.0195, .0062, .0085], [0, s * .34, -s * .3]);
    if (radio) { const h = f.rig.hands[0], g = new T.Group(); on(g, box(), mat('#1f2122', .6), [0, .03, 0], [.055, .17, .04]); on(g, rod(), mat('#1f2122', .6), [.015, .2, 0], [.006, .2, .006]); f.radio = g; f.rig.trunk.add(g); g.position.set(-.13, .68, .1); g.rotation.set(-.3, .5, -.3); f.rig.arms[0].reach(-.13, .67, .09, -1, -1, -.2); }
    f.name = 'General Ross'; return mark(f);
  }
  function betty(into, x, z, o = {}) {
    const { coat = true, ...rest } = o, f = CH.figure(into, 'civilian', x, z, { scale: .97, ...rest, build: 'female', outfit: 'mj', hair: 'long' }); paint(f, { ...skin('#e7b990'), '#282b39': '#2a2830', [LEGS]: '#23252b', [HAIR]: '#2b1e18', [BROW]: '#2b1e18' }); each(f, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, '#251a15'); });
    if (coat) { // a pale trench: body, collar, and a skirt that hangs open in front; the sleeves are the arms in its colour
      const CO = '#a08f70', c = mat(CO, .92, 0, { side: T.DoubleSide }); CH.layer(f, c, .06, .585, .022, { open: .4, rows: 9 }); CH.layer(f, mat('#8f7f62', .92), .1, .14, .028, { open: .36 }); for (const l of f.rig.laid || []) if (['upper', 'fore', 'cap', 'torso'].includes(l.k)) l.m.material = dye(l.m.material, CO);
      // what she wears under it, seen between the open fronts
      const G = new T.PlaneGeometry(1, 1, 8, 14), q = G.attributes.position; for (let i = 0; i < q.count; i++) { const v = CH.surface(f, q.getX(i) * 1.1, .07 + (q.getY(i) + .5) * .545, .013); q.setXYZ(i, ...(v.isVector3 ? v.toArray() : v)); } G.computeVertexNormals(); on(f.rig.trunk, G, mat('#33313b', .9, 0, { side: T.DoubleSide }));
      const g = new T.CylinderGeometry(.212, .285, .56, 26, 6, true, .36, 2 * PI - .72), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + (.28 - y) * .1 * Math.sin(a * 7); p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k * .94); } g.computeVertexNormals(); on(f.rig.trunk, g, c, [0, -.16, 0]);
      const P = []; for (let i = 0; i <= 14; i++) { const a = .55 + (2 * PI - 1.1) * i / 14; P.push(CH.surface(f, a, .6 - .05 * Math.cos(a), .022)); } on(f.rig.trunk, tube(P, .02, 30), c); }
    f.name = 'Betty Ross'; return mark(f);
  }
  const TONE = ['#dba27e', '#704634', '#d6956e', '#bf805d', '#e7b990'];
  function soldier(into, x, z, o = {}) {
    const { look = 0, gun = 'rifle', stance = 'aim', ...rest } = o, f = camo(CH.figure(into, 'civilian', x, z, { lod: 1, scale: .95 + .012 * (look * 5 % 6), build: ['average', 'heroic', 'average', 'slim'][look % 4], ...rest, outfit: 'uniform', hair: 'crew', beard: '' })); paint(f, { ...skin(TONE[look * 3 % 5]), [HAIR]: '#33261d' }); vest(f); helmet(f); f.name = 'Soldier'; return mark(held(into, arm(f, gun, stance)));
  }
  const WEAR = [['student', '#4a6d92'], ['casual', '#c9c4b6'], ['student', '#7d3b3b'], ['casual', '#5f7a5c'], ['student', '#8d8a80']];
  function student(into, x, z, o = {}) { const { look = 0, ...rest } = o, [outfit, col] = WEAR[look % WEAR.length], f = CH.figure(into, 'civilian', x, z, { lod: 1, scale: .96, build: look % 3 === 1 ? 'female' : 'slim', outfit, hair: look % 3 === 1 ? 'long' : ['messy', 'short', 'side'][look % 3], beard: '', ...rest }); paint(f, { ...skin(TONE[(look * 2 + 1) % 5]), '#747b89': col, '#e4e0d8': col }); f.name = 'Student'; return mark(f); }
  return { hulk, blonsky, ross, betty, soldier, student, arm, helmet, vest };
})();
