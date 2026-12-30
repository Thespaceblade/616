// 616 | The two of Captain America: Brave New World's last fight, for every scene that shows it. Both stand on the
// figure kit (core/characters.js): feet at y = 0, facing +z, metres, posed by the caller through fig.rig.
//
//   BNW.redHulk(S, x, z, { y, ry, pose, scale, roar })   Thaddeus Ross as the Red Hulk, 2.75 m tall at scale 1. roar: 0 shut to 1 wide open
//   BNW.sam(S, x, z, { y, ry, pose, wings: [negX, posX], shield })   Sam Wilson; false leaves a wing (or the shield) off
//   BNW.tornWing(side)   one of his wings on its own (side -1 or 1), its root at the origin
//   BNW.shield()         the shield on its own, face to +z, its middle at the origin
//   fig.rig: trunk, head, arms[i].reach(x, y, z, elbow hint x, y, z), legs[i], knees[i], feet[i], wings[i], shield; i = 0 is the -x side
//
// Sourced: the red skin, the torn dark trousers, bare chest and feet, Harrison Ford's own eyes and features in the face (Weta FX
// to Art of VFX, March 2025). Sam's suit is deep blue with red and white stripes across the middle, no cowl, red goggles, wings in
// blue and white, and the shield (JoBlo, Inverse and ComicBookMovie on the film's promotional art, 2024). Judged by eye: the
// height, the exact colours, how far the grey runs in the hair.
window.BNW = (() => {
  'use strict';
  const T = THREE, made = new WeakMap(), charges = new Map();   // recoloured copies by what they were copied from; charged wings by strength and finish (a handful)
  // Other colours on a figure: one copy of each material, kept, so that its parts still draw together.
  const dye = (fig, to) => fig.traverse(o => {
    const c = o.isMesh && o.material.color && to['#' + o.material.color.getHexString()]; if (!c) return;
    const was = o.material; if (!made.has(was)) made.set(was, new Map()); const of = made.get(was); if (!of.has(c)) { const m = was.clone(); m.defines = { ...was.defines }; m.color.set(c); of.set(c, K.lend(m)); } o.material = of.get(c); if (o.userData.kit) o.userData.kit = o.material;
  });

  // ------------------------------------------------------------------ the roar
  // The head is one closed skin. Everything under the line of the lips turns about the hinge of the jaw, the skin
  // between the lips is left out, and behind the gap stand the teeth, the tongue and the dark of the throat.
  const LIP = -.097, HINGE = [-.03, .0], jaws = new Map();
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const swing = (y, z, a) => { const c = Math.cos(a), s = Math.sin(a), Y = y - HINGE[0], Z = z - HINGE[1]; return [HINGE[0] + Y * c - Z * s, HINGE[1] + Y * s + Z * c]; };
  function openMouth(geo, a) {
    const key = geo.uuid + a.toFixed(3); if (jaws.has(key)) return jaws.get(key);
    const g = geo.clone(), P = g.attributes.position, G = geo.attributes.position, wide = .044;
    for (let i = 0; i < P.count; i++) {
      const x = G.getX(i), y = G.getY(i), z = G.getZ(i), side = Math.max(0, 1 - Math.pow(Math.abs(x) / wide, 4)), front = sm(.05, .085, z);
      const soft = sm(-.045, -.15, y), hard = y < LIP ? 1 : 0, w = (soft + (hard - soft) * side * front) * sm(-.1, .0, z), lift = hard ? 0 : .007 * a * side * front * sm(-.04, LIP, y);
      const [Y, Z] = swing(y, z, a * w); P.setXYZ(i, x * (1 - .07 * w * front), Y + lift, Z);
    }
    if (g.index) { const I = g.index.array, keep = []; for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]], up = t.filter(q => G.getY(q) >= LIP).length; if (up && up < 3 && t.every(q => Math.abs(G.getX(q)) < wide * .93 && G.getZ(q) > .07)) continue; keep.push(...t); } g.setIndex(keep); }
    g.computeVertexNormals(); if (K.shared) K.shared(g); jaws.set(key, g); return g;
  }
  function insides(head, a) {
    const gum = K.std('#3d0f0d', .45), tooth = K.std('#b9ae92', .4), at = (geo, m, x, y, z, sx, sy, sz, rx = 0, ry = 0) => { const e = new T.Mesh(geo, m); e.position.set(x, y, z); e.scale.set(sx, sy, sz); e.rotation.set(rx, ry, 0); e.userData.keepSmall = true; head.add(e); return e; };
    const ball = new T.SphereGeometry(1, 18, 12), box = new T.BoxGeometry(), low = (y, z) => swing(y, z, a);
    // the dark of the throat: a shell close behind the teeth, in front of the neck
    { const [y, z] = low(LIP, .085), throat = K.mat({ color: '#190504', roughness: .9, side: T.DoubleSide }); at(new T.SphereGeometry(1, 18, 8, 0, Math.PI), throat, 0, (LIP + y) / 2, .064, .05, (LIP - y) * .5 + .022, .022, a * .6); at(ball, gum, 0, y - .001, z + .004, .024, .008, .02, a); }
    // the teeth: eighteen of one finish, drawn as one (K.kit)
    const k = K.kit({ to: head, tint: false, weld: 99, cast: () => false, receive: () => false, each: e => { e.userData.keepSmall = true; e.name = 'Teeth'; } }), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    const bite = (x, y, z, sx, sy, sz, rx, ry) => k.part(box, tooth, null, M.compose(new T.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, 0)), new T.Vector3(sx, sy, sz)));
    for (let i = -4; i <= 4; i++) { const t = i * .155, x = Math.sin(t) * .062, z = .046 + Math.cos(t) * .062, eye = Math.abs(i) === 2 ? 1.35 : 1; bite(x, LIP + .001 - .0045 * eye, z, .0088, .0125 * eye, .006, 0, t); const [y, q] = low(LIP - .001, z - .003); bite(x * .95, y + .003 * eye, q, .0082, .011 * eye, .006, a, t); }
    k.finish(head, false);
  }

  function redHulk(S, x, z, { scale = 1, roar = 0, ...o } = {}) {
    // With the heads of core/people.js the roar is an expression, as wide as it is loud; the older head has its jaw opened by hand.
    const loud = roar && window.PEOPLE?.on && Object.fromEntries(Object.entries(PEOPLE.EXPRESSIONS.roar).map(([k, v]) => [k, v * roar]));
    const f = CH.figure(S, 'hulk', x, z, { head: 'ross', ...(loud ? { face: loud } : {}), ...o, scale: scale * 1.075, lod: 0 }), r = f.rig;
    dye(f, { '#304a22': '#6c0e09', '#392745': '#23252b', '#211e22': '#3a3634' });
    if (roar && !loud) {
      const a = .5 * roar, l = r.levels.find(q => q.m.parent === r.head && (q.m.material.defines || {}).NYC_SKIN), was = l.make;
      l.make = () => openMouth(was(), a); l.m.geometry = l.make(); insides(r.head, a);
    }
    f.name = 'Red Hulk'; return f;
  }

  // ------------------------------------------------------------------ Sam
  // The wings with the force of the blows in them: a violet light, brightest along a honeycomb of pale lines. The spars along
  // the front (everything above y = .44 on the wing) and the red trim keep their own colours.
  // The lit panels of a wing do not move against each other, so they are joined into one mesh a finish: their colours go into the
  // vertices, and bnwAt keeps where each point lay on its own panel, which the honeycomb is drawn from.
  function charged(wing, power) {
    const sets = new Map(), v = new T.Vector3(), n3 = new T.Matrix3(), M = new T.Matrix4();
    wing.traverse(o => {
      if (!o.isMesh || !o.material.isMeshStandardMaterial) return; const g = o.geometry, m = o.material; g.boundingBox || g.computeBoundingBox(); if (g.boundingBox.min.y > .44 || m.color.r > m.color.b * 1.5) return;
      const key = [m.roughness, m.metalness, m.side, m.envMapIntensity, JSON.stringify(m.defines), +o.castShadow, +o.receiveShadow].join('|'); if (!sets.has(key)) sets.set(key, { m, o, parts: [] }); sets.get(key).parts.push(o);
    });
    for (const [key, { m, o: first, parts }] of sets) {
      const P = [], N = [], C = [], A = [];
      for (const o of parts) {
        M.identity(); for (let p = o; p !== wing; p = p.parent) { p.updateMatrix(); M.premultiply(p.matrix); } n3.getNormalMatrix(M);
        const g = o.geometry, a = g.attributes, c = o.material.color, flip = M.determinant() < 0;
        for (let i = 0, n = g.index ? g.index.count : a.position.count; i < n; i++) {
          const j = flip ? i + [0, 1, -1][i % 3] : i, q = g.index ? g.index.getX(j) : j;
          v.fromBufferAttribute(a.position, q); A.push(v.x, v.y); v.applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, q).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b);
        }
        o.removeFromParent();
      }
      const g = new T.BufferGeometry(); for (const [name, L, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['bnwAt', A, 2]]) g.setAttribute(name, new T.Float32BufferAttribute(L, n));
      const e = new T.Mesh(g, lit(m, key, power)); e.castShadow = first.castShadow; e.receiveShadow = first.receiveShadow; e.name = 'Charged wing'; wing.add(e);
    }
  }
  function lit(from, finish, power) {
    const key = 'charge' + power.toFixed(2) + finish; if (charges.has(key)) return charges.get(key);
    const m = from.clone(), was = from.onBeforeCompile, k = from.customProgramCacheKey(); m.defines = { ...from.defines }; m.color.set('#ffffff'); m.vertexColors = true;
    m.onBeforeCompile = function (sh, r) { was.call(this, sh, r); sh.uniforms.bnwCharge = { value: power };
      sh.vertexShader = 'attribute vec2 bnwAt; varying vec2 vBnw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBnw = bnwAt;');
      sh.fragmentShader = 'varying vec2 vBnw; uniform float bnwCharge;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .02, .16), .92 * bnwCharge); vec2 q = vBnw * 15., s = vec2(1., 1.7320508), a = mod(q, s) - s * .5, b = mod(q - s * .5, s) - s * .5, h = abs(dot(a, a) < dot(b, b) ? a : b);
            float e = .5 - max(h.x, dot(h, s * .5)), line = 1. - smoothstep(.02, .09, e), root = exp(-abs(vBnw.x) * .55);
            totalEmissiveRadiance += bnwCharge * (vec3(.04, .016, .27) * (.25 + .75 * root) + vec3(.2, .15, .7) * line * (.15 + .85 * root)); }`); };
    m.customProgramCacheKey = () => k + '|bnw-charge'; charges.set(key, K.shared(m)); return m;
  }
  const isShield = g => g.isGroup && g.children.length > 4 && g.children[0].geometry?.type === 'LatheGeometry';
  function sam(S, x, z, { wings = [true, true], shield = true, charge = 0, ...o } = {}) {
    const f = CH.figure(S, 'falcon', x, z, { lod: 0, hood: false, ...o }), r = f.rig;
    f.traverse(g => { if (isShield(g)) r.shield = g; });
    const kept = r.shield.parent; kept.remove(r.shield);
    dye(f, { '#f2eee9': '#1c3767', '#182c49': '#13213c', '#c6cfd1': '#e9ecee', '#283645': '#1e3d78', '#15171c': '#191c24' });
    kept.add(r.shield); if (!shield) kept.remove(r.shield);
    r.wings.forEach((w, i) => { if (!wings[i]) w.removeFromParent(); else if (charge) charged(w, charge); });
    f.name = 'Sam Wilson'; return f;
  }
  const spare = () => sam({ add() {}, up: null }, 0, 0, { pose: 'hover' });
  function tornWing(side = 1) { const w = spare().rig.wings[side > 0 ? 1 : 0], g = new T.Group(); w.removeFromParent(); w.position.set(0, 0, 0); w.rotation.set(0, 0, 0); g.add(w); g.scale.setScalar(.97); g.name = 'Torn wing'; return g; }
  function shield() { const s = spare().rig.shield, g = new T.Group(); s.removeFromParent(); s.position.set(0, 0, 0); s.rotation.set(0, 0, 0); g.add(s); g.name = 'Shield'; return g; }
  return { redHulk, sam, tornWing, shield, dye };
})();
